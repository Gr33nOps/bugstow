/**
 * Copy text. Browsers offer navigator.clipboard only on HTTPS and localhost,
 * so on a plain-HTTP team server this falls back to the older copy command.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Refused (no permission, or the page isn't focused): try the older way.
  }
  const previous = document.activeElement as HTMLElement | null
  // Inside an open dialog, so its focus handling doesn't take the selection away.
  const host = previous?.closest('[aria-modal="true"]') || document.body
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.opacity = '0'
  host.appendChild(area)
  try {
    area.select()
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    area.remove()
    previous?.focus?.()
  }
}
