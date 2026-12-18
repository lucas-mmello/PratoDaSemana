import { useEffect, useState, type ChangeEvent } from 'react'
import { Database, Download, Upload } from 'lucide-react'
import { backupService, conflictKey, resetLocalData, type BackupChoice, type BackupReview } from '@backend/services/backup/backupService'
import { BACKUP_TABLES, type BackupRecord } from '@backend/services/backup/backupTypes'
import type { RecipeImage } from '@backend/models'

const labels: Record<string, string> = { ingredients: 'Ingredientes', recipes: 'Receitas', recipeImages: 'Imagens', mealCategories: 'Categorias', mealPlans: 'Refeições', pantryItems: 'Despensa', shoppingLists: 'Listas', shoppingItems: 'Itens de compras', preferences: 'Preferências' }
function RecordPreview({ record, image }: { record: BackupRecord; image: boolean }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (!image) return
    const next = URL.createObjectURL((record as RecipeImage).blob); setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [record, image])
  if (image) return <div>{url && <img className="backup-image" src={url} alt="Imagem da versão" />}<small>{(record as RecipeImage).width} × {(record as RecipeImage).height} px</small></div>
  return <pre className="backup-record">{JSON.stringify(record, null, 2)}</pre>
}

export function BackupSection() {
  const [review, setReview] = useState<BackupReview | null>(null)
  const [mode, setMode] = useState<'merge' | 'replace'>('merge')
  const [choices, setChoices] = useState<Record<string, BackupChoice>>({})
  const [confirmation, setConfirmation] = useState('')
  const [reset, setReset] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function download() {
    setBusy(true); setMessage('')
    try {
      const blob = await backupService.export(); const url = URL.createObjectURL(blob)
      const link = document.createElement('a'); link.href = url; link.download = `prato-da-semana-${new Date().toISOString().slice(0, 10)}.zip`; link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000); setMessage('Backup preparado para download.')
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Não foi possível exportar o backup.') }
    finally { setBusy(false) }
  }
  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return
    setBusy(true); setMessage(''); setReview(null); setChoices({}); setConfirmation(''); setReset(false)
    try { setReview(await backupService.review(file)); setMode('merge') }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Não foi possível ler o backup.') }
    finally { setBusy(false) }
  }
  async function restore() {
    if (!review) return
    setBusy(true); setMessage('')
    try { await backupService.restore(review.tables, mode, choices); window.location.reload() }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Não foi possível restaurar.'); setBusy(false) }
  }
  async function clear() {
    setBusy(true); setMessage('')
    try { await resetLocalData(); window.location.reload() }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Não foi possível limpar os dados.'); setBusy(false) }
  }
  const missing = review?.conflicts.some(({ table, key }) => !choices[conflictKey(table, key)])
  return <section className="settings-section" aria-labelledby="backup-heading">
    <div className="settings-section-heading"><span className="settings-section-icon"><Database size={18} /></span><div><h2 id="backup-heading">Backup e dados locais</h2><p>Transfira seus dados e imagens entre dispositivos ou guarde uma cópia.</p></div></div>
    <div className="backup-actions"><button className="button-primary" disabled={busy} onClick={() => void download()}><Download size={16} /> Exportar ZIP</button><label className="backup-upload"><Upload size={16} /> Importar ZIP<input type="file" accept=".zip,application/zip" disabled={busy} onChange={(event) => void selectFile(event)} /></label></div>
    {message && <p role="status">{message}</p>}
    {review && <div className="backup-review"><h3>Revisar importação</h3><p>{BACKUP_TABLES.map((table) => `${labels[table]} ${review.tables[table].length}`).join(' · ')}</p>
      <label><input type="radio" name="restore-mode" checked={mode === 'merge'} onChange={() => setMode('merge')} /> Mesclar com os dados locais</label>
      <label><input type="radio" name="restore-mode" checked={mode === 'replace'} onChange={() => setMode('replace')} /> Substituir todos os dados locais</label>
      {mode === 'merge' && review.conflicts.map(({ table, key, local, incoming }) => { const id = conflictKey(table, key); return <fieldset className="backup-conflict" key={id}><legend>{labels[table]} · {key}</legend><div className="backup-compare">{([['local', 'Neste dispositivo', local], ['incoming', 'No backup', incoming]] as const).map(([choice, title, record]) => <div key={choice}><label><input type="radio" name={id} checked={choices[id] === choice} onChange={() => setChoices({ ...choices, [id]: choice })} /> {title}</label><RecordPreview record={record} image={table === 'recipeImages'} /></div>)}</div></fieldset> })}
      {mode === 'replace' && <label>Digite SUBSTITUIR para confirmar<input value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /></label>}
      <div className="choice-actions"><button onClick={() => setReview(null)}>Cancelar</button><button className="button-primary" disabled={busy || (mode === 'merge' ? Boolean(missing) : confirmation !== 'SUBSTITUIR')} onClick={() => void restore()}>Confirmar importação</button></div>
    </div>}
    <div className="backup-reset">{reset ? <><p>Esta ação apaga os dados locais. Exporte um backup antes de continuar.</p><label>Digite APAGAR para confirmar<input value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /></label><div className="choice-actions"><button onClick={() => { setReset(false); setConfirmation('') }}>Cancelar</button><button disabled={busy || confirmation !== 'APAGAR'} onClick={() => void clear()}>Apagar dados locais</button></div></> : <button onClick={() => { setReset(true); setReview(null); setConfirmation('') }}>Limpar dados locais</button>}</div>
  </section>
}
