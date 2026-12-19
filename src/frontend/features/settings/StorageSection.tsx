import { useEffect, useState } from 'react'
import { HardDrive } from 'lucide-react'
import { browserStorageService, type StorageStatus } from '@backend/services/storage/storageStatusService'

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KiB', 'MiB', 'GiB']
  let value = bytes / 1024
  let index = 0
  while (value >= 1024 && index < units.length - 1) { value /= 1024; index++ }
  return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(value)} ${units[index]}`
}

export function StorageSection() {
  const [status, setStatus] = useState<StorageStatus | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let mounted = true
    void browserStorageService().getStatus().then((next) => { if (mounted) setStatus(next) })
    return () => { mounted = false }
  }, [])

  async function requestPersistence() {
    setBusy(true)
    try {
      const service = browserStorageService()
      const granted = await service.requestPersistence()
      setStatus(await service.getStatus())
      setMessage(granted ? 'Armazenamento persistente autorizado.' : 'O navegador não concedeu armazenamento persistente. Mantenha backups.')
    } catch {
      setMessage('Não foi possível solicitar persistência neste navegador.')
    } finally { setBusy(false) }
  }

  return <section className="settings-section" aria-labelledby="storage-heading">
    <div className="settings-section-heading"><span className="settings-section-icon"><HardDrive size={18} /></span><div><h2 id="storage-heading">Armazenamento do navegador</h2><p>Seus registros e imagens ficam neste navegador, neste dispositivo.</p></div></div>
    {status && !status.supported && <p className="settings-footnote">Este navegador não oferece informações de armazenamento.</p>}
    {status?.supported && <>
      {status.usage !== undefined && <p>Uso estimado do site{status.quota !== undefined ? ` · ${formatBytes(status.usage)} de ${formatBytes(status.quota)}` : ` · ${formatBytes(status.usage)}`}</p>}
      <p className="settings-footnote">{status.persistent === true ? 'Armazenamento persistente autorizado.' : status.persistent === false ? 'O navegador pode remover dados locais quando faltar espaço.' : 'O estado de persistência não está disponível.'} Guarde backups para recuperar seus dados.</p>
      {status.persistent !== true && status.canRequestPersistence && <div className="storage-actions"><button type="button" className="button-primary" disabled={busy} onClick={() => void requestPersistence()}>Solicitar persistência</button></div>}
    </>}
    {message && <p role="status">{message}</p>}
  </section>
}
