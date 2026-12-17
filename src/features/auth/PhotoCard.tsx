import { useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Camera, Trash2 } from 'lucide-react'
import { Button, Card, Notice } from '../../components/ui'
import { uiStyles } from '../../components/ui/styles'
import styles from './Account.module.css'
import { Avatar } from './Avatar'
import { deleteProfilePhoto, photoKey, preparePhoto, saveProfilePhoto, useProfilePhoto } from './photo'

export function PhotoCard({ userId }: { userId: string }) {
  const queryClient = useQueryClient()
  const { data: photo } = useProfilePhoto(userId)
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function change(next: () => Promise<string | null>) {
    setBusy(true)
    setError(null)
    try {
      queryClient.setQueryData(photoKey(userId), await next())
      // La photo apparaît aussi sur la carte et dans la liste des membres
      void queryClient.invalidateQueries({ queryKey: ['profile', 'card'] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'member-photos'] })
    } catch {
      setError('La photo n’a pas pu être enregistrée. Essaie une autre image, ou vérifie le réseau.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title="Ma photo">
      <div className={uiStyles.row}>
        <Avatar size={88} />
        <div className={styles.photoActions}>
          <Button variant="secondary" loading={busy} onClick={() => input.current?.click()}>
            <Camera size={20} aria-hidden="true" />
            {photo ? 'Modifier' : 'Ajouter'}
          </Button>
          {photo && (
            <Button variant="ghost" small disabled={busy} onClick={() => void change(() => deleteProfilePhoto(userId).then(() => null))}>
              <Trash2 size={18} aria-hidden="true" />
              Retirer
            </Button>
          )}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        aria-label="Choisir une photo"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (!file) return
          void change(async () => {
            const image = await preparePhoto(file)
            await saveProfilePhoto(userId, image)
            return image
          })
        }}
      />
      {error && <Notice tone="error">{error}</Notice>}
    </Card>
  )
}
