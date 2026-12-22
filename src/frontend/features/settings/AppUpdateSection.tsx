import { RefreshCw } from 'lucide-react'
import { usePwaUpdates } from '@frontend/app/PwaUpdateContext'

export function AppUpdateSection() {
  const updates = usePwaUpdates()
  if (!updates) return null
  const { status, check, apply, version } = updates
  const messages = {
    unavailable: 'Atualizações disponíveis na versão publicada do aplicativo.',
    offline: 'Conecte-se à internet para verificar atualizações.',
    checking: 'Verificando atualizações…',
    current: 'Nenhuma atualização disponível.',
    available: 'Uma nova versão está pronta para instalar.',
    updating: 'Aplicando atualização…',
    error: 'Não foi possível verificar ou aplicar a atualização. Tente novamente.'
  }
  return <section className="settings-section" aria-labelledby="app-update-heading">
    <div className="settings-section-heading"><span className="settings-section-icon"><RefreshCw size={18} /></span><div>
      <h2 id="app-update-heading">Atualizações do aplicativo</h2>
      <p>Versão instalada · {version}</p>
    </div></div>
    <p role="status">{messages[status]}</p>
    {status === 'available'
      ? <button type="button" className="button-primary" onClick={() => void apply()}>Atualizar agora</button>
      : <button type="button" className="button-primary" disabled={status === 'checking' || status === 'updating' || status === 'unavailable'} onClick={() => void check()}>Verificar atualizações</button>}
  </section>
}
