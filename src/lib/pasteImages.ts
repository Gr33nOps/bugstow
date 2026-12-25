/** Image types BugsTow can attach. Team servers accept the same list. */
export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']

/** True while a dialog is open: pages behind it should leave shortcuts and pastes alone. */
export function isDialogOpen(): boolean {
  return document.querySelector('[aria-modal="true"]') !== null
}

/**
 * The images in a paste. Copying from a spreadsheet or document puts the text
 * and a picture of it on the clipboard; in a text field, the text is meant.
 */
export function pastedImages(event: ClipboardEvent): File[] {
  const items = Array.from(event.clipboardData?.items || [])
  const target = event.target as HTMLElement | null
  const inTextField = Boolean(target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable))
  if (inTextField && items.some(item => item.type === 'text/plain')) return []
  return items
    .filter(item => item.type.startsWith('image/'))
    .map(item => item.getAsFile())
    .filter((file): file is File => Boolean(file))
}
