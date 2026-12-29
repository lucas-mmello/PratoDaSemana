import { useState, useSyncExternalStore } from 'react'
import { Smartphone } from 'lucide-react'
import { installAvailable, isInstalled, requestInstall, subscribeInstall } from '@frontend/pwa/installPrompt'
import { AccessibleDialog } from '../shared/components/AccessibleDialog'

export function InstallAppSection() {
  const installed = useSyncExternalStore(subscribeInstall, isInstalled, () => false)
  const [showHelp, setShowHelp] = useState(false)
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'manual'>('idle')
  const address = new URL(import.meta.env.BASE_URL, window.location.origin).href

  async function install() {
    setCopyStatus('idle')
    if (installAvailable()) {
      try {
        await requestInstall()
        return
      } catch {
        // O navegador pode deixar de oferecer a instalação direta.
      }
    }
    setShowHelp(true)
  }

  async function copyAddress() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard indisponível')
      await navigator.clipboard.writeText(address)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('manual')
    }
  }

  return <section className="settings-section" aria-labelledby="install-heading">
    <div className="settings-section-heading"><span className="settings-section-icon"><Smartphone size={18} /></span><div><h2 id="install-heading">Instalar no dispositivo</h2><p>Abra o Prato da Semana pela tela inicial e use os dados locais.</p></div></div>
    {installed
      ? <p className="settings-footnote">O app está aberto no modo instalado.</p>
      : <button type="button" className="button-primary" onClick={() => void install()}>Instalar aplicativo</button>}
    {showHelp && <AccessibleDialog titleId="install-help-title" onClose={() => setShowHelp(false)}>
      <h2 id="install-help-title">Instalar Prato da Semana</h2>
      <p>A instalação direta não está disponível neste momento. Procure o ícone de instalação na barra de endereços ou a opção <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong> no menu do navegador.</p>
      <p>Se não encontrar essas opções, tente abrir o site em outro navegador compatível, como o Google Chrome.</p>
      {copyStatus === 'copied' && <p role="status">Endereço copiado.</p>}
      {copyStatus === 'manual' && <label>Copie o endereço abaixo<input className="install-address" readOnly value={address} onFocus={(event) => event.currentTarget.select()} /></label>}
      <div className="choice-actions">
        <button type="button" onClick={() => setShowHelp(false)}>Fechar</button>
        <button type="button" className="button-primary" onClick={() => void copyAddress()}>Copiar endereço</button>
      </div>
    </AccessibleDialog>}
  </section>
}
