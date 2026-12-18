import { useEffect, useState } from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'
import { db } from '@backend/database/db'
import { DatabaseSeeder } from '@backend/database/seeders/DatabaseSeeder'

export function databaseErrorMessage(error: unknown): string {
  const name = typeof error === 'object' && error !== null && 'name' in error ? String(error.name) : ''
  if (name === 'VersionError' || name === 'VersionChangeError') return 'Há uma versão diferente do banco neste navegador. Atualize a página e feche outras abas do app antes de tentar novamente.'
  if (name === 'QuotaExceededError') return 'O navegador não tem espaço suficiente para abrir os dados. Libere espaço no dispositivo e tente novamente.'
  if (name === 'SecurityError' || name === 'InvalidStateError') return 'O navegador bloqueou o armazenamento local. Verifique as permissões do site e tente novamente.'
  return 'Não foi possível abrir seus dados locais. Feche outras abas do app e tente novamente.'
}

export function DatabaseBootstrap({ children }: { children: React.ReactNode }) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [message, setMessage] = useState('')
  const [waiting, setWaiting] = useState(false)
  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => { if (active) setWaiting(true) }, 8000)
    async function open() {
      try {
        await db.open()
        await new DatabaseSeeder(db).run()
        if (active) setState('ready')
      } catch (error) {
        if (active) { setMessage(databaseErrorMessage(error)); setState('error') }
      } finally { window.clearTimeout(timer) }
    }
    void open()
    return () => { active = false; window.clearTimeout(timer) }
  }, [attempt])
  function retry() {
    db.close(); setWaiting(false); setMessage(''); setState('loading'); setAttempt((value) => value + 1)
  }
  if (state === 'ready') return children
  return <main className="database-startup">
    {state === 'loading' ? <div role="status"><p>Preparando seus dados…</p>{waiting && <p>O banco está demorando para abrir. Feche outras abas do app para continuar.</p>}</div> : <section className="database-recovery" role="alert">
      <AlertCircle size={24} /><h1>Não foi possível abrir o app</h1><p>{message}</p><button className="button-primary" onClick={retry}><RefreshCw size={16} /> Tentar novamente</button>
    </section>}
  </main>
}
