interface InstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let promptEvent: InstallPromptEvent | null = null
let installed = false
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  promptEvent = event as InstallPromptEvent
  notify()
})
window.addEventListener('appinstalled', () => { promptEvent = null; installed = true; notify() })

export function subscribeInstall(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener) } }
export function installAvailable() { return Boolean(promptEvent) }
export function isInstalled() { return installed || Boolean(window.matchMedia?.('(display-mode: standalone)').matches) || Boolean((navigator as Navigator & { standalone?: boolean }).standalone) }
export async function requestInstall() {
  const event = promptEvent
  if (!event) return
  promptEvent = null
  notify()
  await event.prompt()
  await event.userChoice
}
