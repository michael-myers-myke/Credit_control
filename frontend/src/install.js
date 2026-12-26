// Chrome puede emitir el evento antes de que se monte la página de acceso.
let pendingPrompt
let installed = false

window.addEventListener('beforeinstallprompt', event => {
  if (!window.matchMedia?.('(max-width: 1023px), (pointer: coarse)').matches) return
  event.preventDefault()
  pendingPrompt = event
})

window.addEventListener('appinstalled', () => {
  installed = true
  pendingPrompt = undefined
})

export const isInstalled = () =>
  installed || navigator.standalone ||
  !!window.matchMedia?.('(display-mode: standalone)').matches

export async function requestInstall() {
  const event = pendingPrompt
  if (!event) return 'unavailable'
  pendingPrompt = undefined
  try {
    await event.prompt()
    return (await event.userChoice).outcome
  } catch {
    return 'unavailable'
  }
}
