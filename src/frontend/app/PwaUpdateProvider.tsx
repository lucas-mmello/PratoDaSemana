import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { registerSW } from 'virtual:pwa-register'
import { AccessibleDialog } from '../features/shared/components/AccessibleDialog'
import { PwaUpdateContext, type UpdateStatus } from './PwaUpdateContext'

function isInstalled() {
  return window.matchMedia?.('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

export function PwaUpdateProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<UpdateStatus>('unavailable')
  const [dismissed, setDismissed] = useState(false)
  const registration = useRef<ServiceWorkerRegistration | null>(null)
  const updateWorker = useRef<((reload?: boolean) => Promise<void>) | null>(null)
  const available = useRef(false)

  const check = useCallback(async () => {
    if (!navigator.onLine) { setStatus('offline'); return }
    if (!registration.current) { setStatus('unavailable'); return }
    if (available.current || registration.current.waiting) {
      available.current = true; setStatus('available'); return
    }
    setStatus('checking')
    try {
      await registration.current.update()
      if (available.current || registration.current?.waiting) {
        available.current = true
        setStatus('available')
      } else if (registration.current?.installing) {
        const worker = registration.current.installing
        worker.addEventListener('statechange', () => {
          if (worker.state === 'redundant') setStatus('error')
          else if (worker.state === 'activated' && !available.current) setStatus('current')
        })
      } else setStatus('current')
    } catch { setStatus(navigator.onLine ? 'error' : 'offline') }
  }, [])

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    let active = true
    const update = registerSW({
      immediate: true,
      onNeedRefresh() {
        available.current = true
        if (active) { setStatus('available'); setDismissed(false) }
      },
      onRegisteredSW(_url, workerRegistration) {
        if (!active || !workerRegistration) return
        registration.current = workerRegistration
        void check()
      },
      onRegisterError() { if (active) setStatus('error') }
    })
    updateWorker.current = update
    function online() { void check() }
    function offline() { if (!available.current) setStatus('offline') }
    window.addEventListener('online', online)
    window.addEventListener('offline', offline)
    return () => {
      active = false
      window.removeEventListener('online', online)
      window.removeEventListener('offline', offline)
    }
  }, [check])

  const apply = useCallback(async () => {
    if (!updateWorker.current || !available.current) return
    setStatus('updating')
    try { await updateWorker.current(true) }
    catch { setStatus('error') }
  }, [])

  const version = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'desenvolvimento'
  const build = typeof __APP_BUILD__ === 'string' ? __APP_BUILD__ : ''
  return <PwaUpdateContext.Provider value={{ status, check, apply, version: build ? `${version} · ${build}` : version }}>
    {children}
    {isInstalled() && !dismissed && (status === 'available' || status === 'updating') &&
      <AccessibleDialog titleId="pwa-update-title" onClose={() => { if (status !== 'updating') setDismissed(true) }}>
        <h2 id="pwa-update-title">Atualização disponível</h2>
        <p>Uma nova versão do Prato da Semana está pronta. Salve suas alterações antes de atualizar. Seus dados locais serão mantidos.</p>
        <div className="choice-actions">
          <button type="button" disabled={status === 'updating'} onClick={() => setDismissed(true)}>Mais tarde</button>
          <button type="button" className="button-primary" disabled={status === 'updating'} onClick={() => void apply()}>{status === 'updating' ? 'Atualizando…' : 'Atualizar agora'}</button>
        </div>
      </AccessibleDialog>}
  </PwaUpdateContext.Provider>
}
