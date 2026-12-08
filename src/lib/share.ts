export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed'

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/** Ouvre le partage du téléphone (WhatsApp, SMS…) ; à défaut, copie le texte. */
export async function shareOrCopy(data: { title?: string; text: string; url?: string }): Promise<ShareResult> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(data)
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
    }
  }
  const full = data.url && !data.text.includes(data.url) ? `${data.text} ${data.url}` : data.text
  return (await copyText(full)) ? 'copied' : 'failed'
}

/** Adresse absolue d'une page de l'app (routage par hash). */
export function appLink(path: string): string {
  return `${window.location.origin}${import.meta.env.BASE_URL}#${path.startsWith('/') ? path : `/${path}`}`
}
