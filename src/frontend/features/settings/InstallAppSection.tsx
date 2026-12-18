import { useState, useSyncExternalStore } from 'react'
import { Smartphone } from 'lucide-react'
import { installAvailable, isInstalled, requestInstall, subscribeInstall } from '@frontend/pwa/installPrompt'

export function InstallAppSection() {
  const available = useSyncExternalStore(subscribeInstall, installAvailable, () => false)
  const [message, setMessage] = useState('')
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  return <section className="settings-section" aria-labelledby="install-heading">
    <div className="settings-section-heading"><span className="settings-section-icon"><Smartphone size={18} /></span><div><h2 id="install-heading">Instalar no dispositivo</h2><p>Abra o Prato da Semana pela tela inicial e use os dados locais.</p></div></div>
    {isInstalled() ? <p className="settings-footnote">O app está aberto no modo instalado.</p> : <>
      {available && <button className="button-primary" onClick={async () => { try { await requestInstall() } catch { setMessage('Use o menu do navegador para instalar o app.') } }}>Instalar app</button>}
      <p className="settings-footnote">{ios ? 'No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.' : 'No menu do navegador, procure Instalar app ou Adicionar à tela inicial. A opção depende do navegador.'}</p>
    </>}
    {message && <p role="status">{message}</p>}
  </section>
}
