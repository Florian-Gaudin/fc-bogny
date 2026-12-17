import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { Copy, Download, Share2 } from 'lucide-react'
import { Button, Card, Field, Notice, Page, PageHeader, Segmented, Spinner, TextArea } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { CLUB_ASSETS } from '../../config/club'
import { friendlyError } from '../../lib/errors'
import { copyText } from '../../lib/share'
import { plainText } from '../../lib/text'
import { RequireStaff } from '../auth/guards'
import { useClubIdentity } from '../club/api'
import { downloadBlob } from '../tactics/exportImage'
import { newsImageUrl, useNewsItem } from './api'
import { newsLink } from './link'
import { socialText, type News } from './logic'
import styles from './News.module.css'
import { renderSocialImage, type SocialFormat, type SocialStyle } from './socialImage'

export function Component() {
  return (
    <RequireStaff>
      <SocialRoute />
    </RequireStaff>
  )
}

function SocialRoute() {
  const { id = '' } = useParams()
  const { data, isPending, isError, error } = useNewsItem(id)
  if (isPending) return <Spinner />
  if (isError || !data) {
    return (
      <Page>
        <PageHeader title="Actu introuvable" back={{ to: '/admin/actus', label: 'Gérer les actus' }} />
        <Notice tone={isError ? 'error' : 'info'}>{isError ? friendlyError(error) : 'Cette actu a été supprimée.'}</Notice>
      </Page>
    )
  }
  return <Social news={data} />
}

/** Prépare l'image et le texte, puis ouvre le partage du téléphone (Facebook, Instagram, WhatsApp…). */
function Social({ news }: { news: News }) {
  const club = useClubIdentity()
  const [format, setFormat] = useState<SocialFormat>('publication')
  const [style, setStyle] = useState<SocialStyle>(news.category === 'evenement' && news.coverPath ? 'seule' : 'habillee')
  const [text, setText] = useState(() => socialText(news, club.shortName, news.isExample ? '' : newsLink(news.id)))
  const [focus, setFocus] = useState<'0' | '0.5' | '1'>('0.5')
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null)
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    let active = true
    let url = ''
    renderSocialImage({
      news,
      imageUrl: news.coverPath ? newsImageUrl(news.coverPath) : null,
      logoSrc: club.logoUrl ?? CLUB_ASSETS.logoScreen,
      clubName: club.shortName,
      format,
      style,
      focus: Number(focus),
    }).then(
      (blob) => {
        if (!active) return
        url = URL.createObjectURL(blob)
        setImage({ blob, url })
      },
      () => active && setMessage({ tone: 'error', text: 'L’image n’a pas pu être créée. Réessaie.' }),
    )
    return () => {
      active = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [news, club.logoUrl, club.shortName, format, style, focus])

  const fileName = `${plainText(news.title).replace(/[^a-z0-9]+/g, '-').slice(0, 50) || 'actu'}-${format}.jpg`

  async function copy() {
    const ok = await copyText(text)
    setMessage(ok ? { tone: 'success', text: 'Texte copié : colle-le dans ta publication.' } : { tone: 'error', text: 'Copie impossible sur cet appareil.' })
    return ok
  }

  async function share() {
    if (!image) return
    const file = new File([image.blob], fileName, { type: 'image/jpeg' })
    // Instagram et Facebook ignorent le texte joint à une image : on le copie d'abord
    const copied = await copyText(text)
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text })
        setMessage(copied ? { tone: 'success', text: 'Le texte est aussi copié : colle-le si le réseau ne l’a pas repris.' } : null)
        return
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
      }
    }
    downloadBlob(image.blob, fileName)
    setMessage({ tone: 'success', text: `Image téléchargée${copied ? ' et texte copié' : ''} : il reste à créer la publication.` })
  }

  return (
    <Page>
      <PageHeader title="Sur les réseaux" subtitle={news.title} back={{ to: `/actus/${news.id}`, label: 'Voir l’actu' }} />
      {news.isExample && <Notice>Exemple : pour essayer seulement, ne le publie pas.</Notice>}

      <Card title="L’image">
        <Segmented<SocialFormat>
          label="Format"
          value={format}
          onChange={setFormat}
          options={[
            { value: 'publication', label: 'Publication' },
            { value: 'story', label: 'Story' },
          ]}
        />
        {news.coverPath && (
          <Segmented<SocialStyle>
            label="Présentation"
            value={style}
            onChange={setStyle}
            options={[
              { value: 'habillee', label: 'Photo et titre' },
              { value: 'seule', label: 'Image seule' },
            ]}
          />
        )}
        {news.coverPath && style === 'habillee' && (
          <Segmented<'0' | '0.5' | '1'>
            label="Cadrage de la photo"
            value={focus}
            onChange={setFocus}
            options={[
              { value: '0', label: 'Gauche' },
              { value: '0.5', label: 'Centre' },
              { value: '1', label: 'Droite' },
            ]}
          />
        )}
        <div className={styles.socialPreview}>{image ? <img src={image.url} alt="Aperçu de l’image à publier" /> : <Spinner />}</div>
      </Card>

      <Card title="Le texte">
        <Field label="Texte de la publication" hint="Modifie-le librement : l’actu dans l’app ne change pas.">
          {(a) => <TextArea {...a} rows={9} value={text} onChange={(e) => setText(e.target.value)} />}
        </Field>
        <Button variant="secondary" block onClick={() => void copy()}>
          <Copy size={20} aria-hidden="true" />
          Copier le texte
        </Button>
      </Card>

      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      <Button block disabled={!image} onClick={() => void share()}>
        <Share2 size={20} aria-hidden="true" />
        Partager
      </Button>
      <Button block variant="ghost" disabled={!image} onClick={() => image && downloadBlob(image.blob, fileName)}>
        <Download size={20} aria-hidden="true" />
        Télécharger l’image
      </Button>
      <p className={uiStyles.hint}>« Partager » ouvre Facebook, Instagram, WhatsApp… Sur Instagram, choisis l’image, puis colle le texte : il est déjà copié.</p>
    </Page>
  )
}
