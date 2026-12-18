export function AppStartupScreen({ waiting = false }: { waiting?: boolean }) {
  return <main className="app-startup">
    <div className="startup-content" role="status">
      <img className="startup-logo" src="/icon.svg" alt="" width={88} height={88} />
      <p className="startup-title">Prato da Semana</p>
      <span className="startup-spinner" aria-hidden="true" />
      <p className="startup-caption">Preparando o app…</p>
      {waiting && <p className="startup-waiting">Se a abertura demorar, feche outras abas do app e aguarde.</p>}
    </div>
  </main>
}
