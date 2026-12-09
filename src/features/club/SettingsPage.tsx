import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ImageUp, Palette, RotateCcw, Wand2 } from 'lucide-react'
import { ClubLogo } from '../../components/ClubLogo'
import { Button, Card, Field, Input, Notice, Page, PageHeader, Spinner } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import { CLUB_ASSETS, CLUB_DEFAULTS } from '../../config/club'
import { colorWarnings, DEFAULT_COLORS, isHex, type ClubColors } from '../../lib/color'
import { friendlyError } from '../../lib/errors'
import type { Tables } from '../../lib/database.types'
import { useAuth } from '../auth/authContext'
import { RequireStaff } from '../auth/guards'
import { fetchClubSettings, logoPublicUrl, replaceLogo, resetLogo, updateClubSettings } from './api'
import { LOGO_TYPES, LogoError, prepareLogo, type PreparedLogo } from './logoImage'
import { setThemePreview } from './themePreview'
import styles from './SettingsPage.module.css'

export function Component() {
  return (
    <RequireStaff>
      <Settings />
    </RequireStaff>
  )
}

type Message = { tone: 'success' | 'error' | 'info'; text: string } | null

function Settings() {
  const { role } = useAuth()
  const canEdit = role === 'president'
  const settings = useQuery({ queryKey: ['club-settings', 'row'], queryFn: fetchClubSettings })

  if (settings.isPending) return <Spinner />
  if (settings.isError || !settings.data) {
    return <Notice tone="error">{settings.isError ? friendlyError(settings.error) : 'Réglages introuvables.'}</Notice>
  }
  return <SettingsForms row={settings.data} canEdit={canEdit} />
}

function SettingsForms({ row, canEdit }: { row: Tables<'club_settings'>; canEdit: boolean }) {
  return (
    <Page>
      <PageHeader title="Réglages du club" subtitle="Logo, couleurs et informations affichés dans toute l’app." back={{ to: '/plus', label: 'Plus' }} />
      {!canEdit && <Notice>Seul le président peut modifier ces réglages. Tu peux les consulter.</Notice>}
      <ColorsAndLogo row={row} canEdit={canEdit} />
      <InfoForm row={row} canEdit={canEdit} />
    </Page>
  )
}

/* ---------- Logo et couleurs (la palette du logo alimente les couleurs) ---------- */

function ColorsAndLogo({ row, canEdit }: { row: Tables<'club_settings'>; canEdit: boolean }) {
  const queryClient = useQueryClient()
  const saved: ClubColors = { primary: row.primary_color, secondary: row.secondary_color, accent: row.accent_color }
  const [colors, setColors] = useState<ClubColors>(saved)
  const [logo, setLogo] = useState<PreparedLogo | null>(null)
  const [busy, setBusy] = useState<'logo' | 'reset' | 'colors' | null>(null)
  const [logoMessage, setLogoMessage] = useState<Message>(null)
  const [colorMessage, setColorMessage] = useState<Message>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const valid = isHex(colors.primary) && isHex(colors.secondary) && isHex(colors.accent)
  const changed = (['primary', 'secondary', 'accent'] as const).some((k) => colors[k].toUpperCase() !== saved[k].toUpperCase())
  const warnings = valid ? colorWarnings(colors) : []

  // Aperçu en direct dans toute l'app ; on revient aux couleurs enregistrées en quittant la page
  useEffect(() => {
    setThemePreview(valid && changed ? colors : null)
  }, [colors, valid, changed])
  useEffect(() => () => setThemePreview(null), [])
  useEffect(() => () => (logo ? URL.revokeObjectURL(logo.previewUrl) : undefined), [logo])

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['club-settings'] })

  async function chooseFile(file: File | undefined) {
    if (!file) return
    setLogoMessage(null)
    try {
      setLogo(await prepareLogo(file))
    } catch (err) {
      setLogoMessage({ tone: 'error', text: err instanceof LogoError ? err.message : friendlyError(err) })
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function saveLogo() {
    if (!logo) return
    setBusy('logo')
    try {
      await replaceLogo(logo.blob, row.logo_path)
      await refresh()
      setLogo(null)
      setLogoMessage({ tone: 'success', text: 'Nouveau logo enregistré : il apparaît partout dans l’app.' })
    } catch (err) {
      setLogoMessage({ tone: 'error', text: friendlyError(err) })
    } finally {
      setBusy(null)
    }
  }

  async function backToOriginal() {
    setBusy('reset')
    try {
      await resetLogo(row.logo_path)
      await refresh()
      setLogoMessage({ tone: 'success', text: 'Logo d’origine rétabli.' })
    } catch (err) {
      setLogoMessage({ tone: 'error', text: friendlyError(err) })
    } finally {
      setBusy(null)
    }
  }

  async function saveColors(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    setBusy('colors')
    try {
      await updateClubSettings({ primary_color: colors.primary.toUpperCase(), secondary_color: colors.secondary.toUpperCase(), accent_color: colors.accent.toUpperCase() })
      await refresh()
      setColorMessage({ tone: 'success', text: 'Couleurs enregistrées pour tout le monde.' })
    } catch (err) {
      setColorMessage({ tone: 'error', text: friendlyError(err) })
    } finally {
      setBusy(null)
    }
  }

  function applyLogoColors(found: string[]) {
    setColors((c) => ({ ...c, primary: found[0] ?? c.primary, secondary: found[1] ?? c.secondary }))
    setColorMessage({ tone: 'info', text: 'Couleurs du logo appliquées en aperçu. Ajuste-les si besoin, puis enregistre.' })
  }

  const currentLogo = logoPublicUrl(row.logo_path)
  const shownLogo = logo?.previewUrl ?? currentLogo

  return (
    <>
      <Card title="Logo">
        <div className={styles.logoPreview}>
          <div className={styles.headerSample} aria-hidden="true">
            {shownLogo ? <img src={shownLogo} alt="" className={styles.sampleSmall} /> : <img src={CLUB_ASSETS.crest} alt="" className={styles.sampleSmall} />}
            <span>{CLUB_DEFAULTS.shortName}</span>
          </div>
          <div className={styles.bigSample}>
            {shownLogo ? <img src={shownLogo} alt="Aperçu du logo" className={styles.sampleBig} /> : <ClubLogo height={150} alt="Logo d’origine du club" />}
          </div>
        </div>
        {logo && <p className={uiStyles.hint}>Aperçu du nouveau logo : il n’est pas encore enregistré.</p>}
        {logoMessage && <Notice tone={logoMessage.tone}>{logoMessage.text}</Notice>}

        {canEdit && (
          <div className={styles.actions}>
            <input
              ref={fileRef}
              type="file"
              accept={LOGO_TYPES.join(',')}
              className="visually-hidden"
              tabIndex={-1}
              onChange={(e) => void chooseFile(e.target.files?.[0])}
            />
            {logo ? (
              <>
                <Button block loading={busy === 'logo'} disabled={busy !== null} onClick={() => void saveLogo()}>
                  Enregistrer ce logo
                </Button>
                {logo.colors.length > 0 && (
                  <Button block variant="secondary" disabled={busy !== null} onClick={() => applyLogoColors(logo.colors)}>
                    <Wand2 size={20} aria-hidden="true" />
                    Prendre ses couleurs
                  </Button>
                )}
                <Button block variant="ghost" disabled={busy !== null} onClick={() => setLogo(null)}>
                  Annuler
                </Button>
              </>
            ) : (
              <Button block variant="secondary" disabled={busy !== null} onClick={() => fileRef.current?.click()}>
                <ImageUp size={20} aria-hidden="true" />
                {currentLogo ? 'Changer le logo' : 'Choisir un nouveau logo'}
              </Button>
            )}
            {!logo && row.logo_path && (
              <Button block variant="ghost" loading={busy === 'reset'} disabled={busy !== null} onClick={() => void backToOriginal()}>
                <RotateCcw size={20} aria-hidden="true" />
                Revenir au logo d’origine
              </Button>
            )}
            <p className={uiStyles.hint}>
              Image PNG transparente conseillée (JPG et WebP acceptés). L’icône de l’app déjà installée sur les téléphones ne change pas :
              elle vient de la version publiée de l’app.
            </p>
          </div>
        )}
      </Card>

      <Card title="Couleurs">
        <form className={styles.form} onSubmit={(e) => void saveColors(e)}>
          <ColorField
            label="Couleur principale"
            hint="Faisceau des bandeaux, boutons (une version plus foncée est calculée pour qu’on lise le texte blanc)."
            value={colors.primary}
            onChange={(v) => setColors((c) => ({ ...c, primary: v }))}
            warning={warnings.find((w) => w.field === 'primary')?.message}
            disabled={!canEdit}
          />
          <ColorField
            label="Couleur secondaire"
            hint="Petites touches : date du match, avatar, accents. Texte noir dessus."
            value={colors.secondary}
            onChange={(v) => setColors((c) => ({ ...c, secondary: v }))}
            warning={warnings.find((w) => w.field === 'secondary')?.message}
            disabled={!canEdit}
          />
          <ColorField
            label="Couleur sombre"
            hint="En-tête et bandeaux « jour de match », texte blanc dessus."
            value={colors.accent}
            onChange={(v) => setColors((c) => ({ ...c, accent: v }))}
            warning={warnings.find((w) => w.field === 'accent')?.message}
            disabled={!canEdit}
          />
          {changed && valid && <p className={uiStyles.hint}>Aperçu en direct sur toute l’app ; rien n’est enregistré tant que tu n’as pas validé.</p>}
          {colorMessage && <Notice tone={colorMessage.tone}>{colorMessage.text}</Notice>}
          {canEdit && (
            <div className={styles.actions}>
              <Button type="submit" block loading={busy === 'colors'} disabled={!valid || !changed || busy !== null}>
                <Palette size={20} aria-hidden="true" />
                Enregistrer les couleurs
              </Button>
              <Button
                block
                variant="ghost"
                disabled={busy !== null}
                onClick={() => {
                  setColors(DEFAULT_COLORS)
                  setColorMessage(null)
                }}
              >
                <RotateCcw size={20} aria-hidden="true" />
                Couleurs d’origine du club
              </Button>
            </div>
          )}
        </form>
      </Card>
    </>
  )
}

function ColorField({
  label,
  hint,
  value,
  onChange,
  warning,
  disabled,
}: {
  label: string
  hint: string
  value: string
  onChange: (v: string) => void
  warning?: string
  disabled: boolean
}) {
  const pickerId = useId()
  const [text, setText] = useState(value)
  // Le texte suit les changements venus d'ailleurs (sélecteur, couleurs du logo, réinitialisation)
  const [lastValue, setLastValue] = useState(value)
  if (value !== lastValue) {
    setLastValue(value)
    setText(value)
  }
  return (
    <Field label={label} hint={hint} error={warning}>
      {(a) => (
        <div className={styles.colorRow}>
          <label htmlFor={pickerId} className={styles.swatch} style={{ background: isHex(value) ? value : 'transparent' }}>
            <input
              id={pickerId}
              type="color"
              className={styles.picker}
              value={isHex(value) ? value.toLowerCase() : '#000000'}
              onChange={(e) => onChange(e.target.value.toUpperCase())}
              disabled={disabled}
              aria-label={`${label} : sélecteur`}
            />
          </label>
          <Input
            {...a}
            value={text}
            maxLength={7}
            spellCheck={false}
            autoCapitalize="characters"
            disabled={disabled}
            onChange={(e) => {
              const v = e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`
              setText(v)
              if (isHex(v)) onChange(v.toUpperCase())
            }}
          />
        </div>
      )}
    </Field>
  )
}

/* ---------- Informations ---------- */

const INFO_FIELDS = [
  { key: 'name', label: 'Nom du club', max: 80 },
  { key: 'short_name', label: 'Nom court', max: 30, hint: 'En-tête de l’app et icône.' },
  { key: 'acronym', label: 'Sigle', max: 6 },
  { key: 'stadium_name', label: 'Stade', max: 120, hint: 'Lieu par défaut des matchs à domicile.' },
  { key: 'stadium_address', label: 'Adresse du stade', max: 200, hint: 'Pour les itinéraires (Maps, Waze).' },
  { key: 'first_team_name', label: 'Équipe première', max: 60, hint: 'Sa forme et son classement sont mis en avant sur l’accueil.' },
  { key: 'first_team_competition', label: 'Championnat de l’équipe première', max: 80 },
  { key: 'facebook_url', label: 'Page Facebook', max: 300, optional: true },
  { key: 'instagram_url', label: 'Compte Instagram', max: 300, optional: true },
] as const

type InfoKey = (typeof INFO_FIELDS)[number]['key'] | 'founded_year'

function InfoForm({ row, canEdit }: { row: Tables<'club_settings'>; canEdit: boolean }) {
  const queryClient = useQueryClient()
  const initial = Object.fromEntries([...INFO_FIELDS.map((f) => [f.key, row[f.key] ?? '']), ['founded_year', String(row.founded_year)]]) as Record<InfoKey, string>
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Partial<Record<InfoKey, string>>>({})
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<Message>(null)

  function validate(): Partial<Record<InfoKey, string>> {
    const e: Partial<Record<InfoKey, string>> = {}
    for (const f of INFO_FIELDS) {
      const v = values[f.key].trim()
      if (!('optional' in f) && !v && f.key !== 'first_team_competition') e[f.key] = 'À renseigner.'
      if (v.length > f.max) e[f.key] = `${f.max} caractères au plus.`
      if ((f.key === 'facebook_url' || f.key === 'instagram_url') && v && !/^https:\/\/\S+$/.test(v)) e[f.key] = 'Adresse complète, commençant par https://'
    }
    const year = Number(values.founded_year)
    if (!Number.isInteger(year) || year < 1850 || year > 2100) e.founded_year = 'Année entre 1850 et 2100.'
    return e
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) return
    setBusy(true)
    setMessage(null)
    try {
      const text = (k: InfoKey) => values[k].trim()
      await updateClubSettings({
        name: text('name'),
        short_name: text('short_name'),
        acronym: text('acronym'),
        founded_year: Number(values.founded_year),
        stadium_name: text('stadium_name'),
        stadium_address: text('stadium_address'),
        first_team_name: text('first_team_name'),
        first_team_competition: text('first_team_competition'),
        facebook_url: text('facebook_url') || null,
        instagram_url: text('instagram_url') || null,
      })
      await queryClient.invalidateQueries({ queryKey: ['club-settings'] })
      setMessage({ tone: 'success', text: 'Informations enregistrées.' })
    } catch (err) {
      setMessage({ tone: 'error', text: friendlyError(err) })
    } finally {
      setBusy(false)
    }
  }

  const set = (k: InfoKey, v: string) => {
    setValues((s) => ({ ...s, [k]: v }))
    setErrors((s) => ({ ...s, [k]: undefined }))
  }

  return (
    <Card title="Informations du club">
      <form className={styles.form} onSubmit={(e) => void save(e)} noValidate>
        {INFO_FIELDS.slice(0, 3).map((f) => (
          <Field key={f.key} label={f.label} hint={'hint' in f ? f.hint : undefined} error={errors[f.key]}>
            {(a) => <Input {...a} value={values[f.key]} maxLength={f.max} disabled={!canEdit} onChange={(e) => set(f.key, e.target.value)} />}
          </Field>
        ))}
        <Field label="Année de fondation" error={errors.founded_year}>
          {(a) => <Input {...a} inputMode="numeric" maxLength={4} value={values.founded_year} disabled={!canEdit} onChange={(e) => set('founded_year', e.target.value.replace(/\D/g, ''))} />}
        </Field>
        {INFO_FIELDS.slice(3).map((f) => (
          <Field key={f.key} label={f.label} hint={'hint' in f ? f.hint : undefined} optional={'optional' in f} error={errors[f.key]}>
            {(a) => (
              <Input
                {...a}
                type={f.key.endsWith('_url') ? 'url' : 'text'}
                value={values[f.key]}
                maxLength={f.max}
                disabled={!canEdit}
                onChange={(e) => set(f.key, e.target.value)}
              />
            )}
          </Field>
        ))}
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
        {canEdit && (
          <Button type="submit" block loading={busy}>
            Enregistrer les informations
          </Button>
        )}
      </form>
    </Card>
  )
}
