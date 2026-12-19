import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle, Pencil, Trash2 } from 'lucide-react'
import { localDateKey } from '@backend/services/meal-planning/plannedRecipeUpdateService'
import { mealMenuMessageService } from '@backend/services/whatsapp/mealMenuMessageService'
import { whatsAppContactService, whatsAppUrl, type WhatsAppContact, type WhatsAppContactDraft } from '@backend/services/whatsapp/whatsAppContactService'

const emptyContact = (): WhatsAppContactDraft => ({ name: '', countryCode: '55', areaCode: '', number: '' })

export function ShareMenuPage() {
  const [contacts, setContacts] = useState<WhatsAppContact[]>([])
  const [draft, setDraft] = useState<WhatsAppContactDraft>(emptyContact)
  const [selected, setSelected] = useState('')
  const [removeId, setRemoveId] = useState('')
  const [start, setStart] = useState(localDateKey())
  const [end, setEnd] = useState(localDateKey())
  const [includeRecipes, setIncludeRecipes] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (window.location.hash === '#contacts-heading') document.getElementById('contacts-heading')?.scrollIntoView?.()
    let active = true
    void whatsAppContactService.list().then((items) => {
      if (active) { setContacts(items); setSelected(items[0]?.id ?? '') }
    }).catch(() => { if (active) setNotice('Não foi possível carregar os contatos locais.') })
    return () => { active = false }
  }, [])

  async function saveContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setNotice(''); setBusy(true)
    try {
      const items = await whatsAppContactService.save(draft)
      setContacts(items); setSelected(draft.id ?? items[items.length - 1]?.id ?? '')
      setDraft(emptyContact()); setNotice('Contato salvo neste dispositivo.')
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Não foi possível salvar o contato.') }
    finally { setBusy(false) }
  }

  async function removeContact(id: string) {
    setBusy(true); setNotice('')
    try {
      const items = await whatsAppContactService.remove(id)
      setContacts(items); setSelected((current) => current === id ? items[0]?.id ?? '' : current)
      if (draft.id === id) setDraft(emptyContact())
      setRemoveId(''); setNotice('Contato removido.')
    } catch { setNotice('Não foi possível remover o contato.') }
    finally { setBusy(false) }
  }

  async function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice(''); setMessage(null)
    try { setMessage(await mealMenuMessageService.prepare(start, end, includeRecipes)) }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Não foi possível preparar o cardápio.') }
    finally { setBusy(false) }
  }

  const contact = contacts.find((item) => item.id === selected)
  const url = contact && message?.trim() ? whatsAppUrl(contact, message) : undefined
  function changeDraft(field: keyof Omit<WhatsAppContactDraft, 'id'>, value: string) { setDraft((current) => ({ ...current, [field]: value })) }

  return <section className="share-menu-page">
    <div className="eyebrow"><span className="eyebrow-line" /> COMPARTILHAMENTO</div>
    <h1>Cardápio no WhatsApp<em>.</em></h1>
    <p>Prepare uma mensagem com o planejamento e escolha para quem enviar.</p>
    {notice && <p className="share-notice" role="status">{notice}</p>}
    <section className="settings-section" aria-labelledby="share-heading">
      <h2 id="share-heading">Preparar cardápio</h2>
      <form className="share-form" onSubmit={(event) => void prepare(event)}>
        <div className="share-fields">
          <label>De<input type="date" required value={start} onChange={(e) => { setStart(e.target.value); setMessage(null) }} /></label>
          <label>Até<input type="date" required min={start} value={end} onChange={(e) => { setEnd(e.target.value); setMessage(null) }} /></label>
        </div>
        <label className="share-checkbox"><input type="checkbox" checked={includeRecipes} onChange={(e) => { setIncludeRecipes(e.target.checked); setMessage(null) }} /> Incluir ingredientes e modo de preparo das receitas</label>
        {includeRecipes && <p className="share-help">Os detalhes das receitas vêm do catálogo atual.</p>}
        <button className="button-primary" type="submit" disabled={busy}>Preparar prévia</button>
      </form>
      {message !== null && <div className="share-preview">
        <label>Mensagem editável<textarea rows={12} value={message} onChange={(e) => setMessage(e.target.value)} /></label>
        <p>Mensagens com muitas receitas podem ficar longas. Revise o texto antes de abrir o WhatsApp.</p>
      </div>}
      <label className="share-select">Destinatário<select value={selected} onChange={(e) => setSelected(e.target.value)}>
        <option value="">Selecione um contato</option>
        {contacts.map((item) => <option key={item.id} value={item.id}>{item.name} · +{item.countryCode} {item.areaCode} {item.number}</option>)}
      </select></label>
      {url ? <a className="button-primary share-open" href={url} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} /> Abrir no WhatsApp</a> : <p className="share-help">Prepare a mensagem e selecione um contato para abrir a conversa.</p>}
      <p className="share-help">O WhatsApp abre com o texto preenchido. Você confirma o envio na conversa.</p>
    </section>
    <section className="settings-section" aria-labelledby="contacts-heading">
      <h2 id="contacts-heading">Contatos do WhatsApp</h2>
      <p>Os contatos ficam neste navegador e entram no backup local.</p>
      <form className="share-form" onSubmit={(event) => void saveContact(event)}>
        <label>Nome<input required maxLength={80} value={draft.name} onChange={(e) => changeDraft('name', e.target.value)} /></label>
        <div className="share-fields">
          <label>Código do país<input required type="tel" value={draft.countryCode} placeholder="55" onChange={(e) => changeDraft('countryCode', e.target.value)} /></label>
          <label>DDD / área<input required type="tel" value={draft.areaCode} placeholder="11" onChange={(e) => changeDraft('areaCode', e.target.value)} /></label>
          <label>Número<input required type="tel" value={draft.number} placeholder="99999-9999" onChange={(e) => changeDraft('number', e.target.value)} /></label>
        </div>
        <p className="share-help">No Brasil, use 55 e o DDD sem o zero inicial.</p>
        <div className="share-actions"><button className="button-primary" disabled={busy} type="submit">{draft.id ? 'Salvar alterações' : 'Cadastrar contato'}</button>
          {draft.id && <button type="button" onClick={() => setDraft(emptyContact())}>Cancelar edição</button>}</div>
      </form>
      <ul className="share-contact-list">{contacts.map((item) => <li key={item.id}>
        <span><strong>{item.name}</strong><small>+{item.countryCode} {item.areaCode} {item.number}</small></span>
        {removeId === item.id ? <div className="share-actions"><button type="button" onClick={() => setRemoveId('')}>Cancelar</button><button type="button" disabled={busy} onClick={() => void removeContact(item.id)}>Confirmar exclusão</button></div> : <div className="share-actions">
          <button type="button" aria-label={`Editar ${item.name}`} onClick={() => { setDraft(item); setRemoveId('') }}><Pencil size={16} /></button>
          <button type="button" aria-label={`Excluir ${item.name}`} onClick={() => setRemoveId(item.id)}><Trash2 size={16} /></button>
        </div>}
      </li>)}</ul>
    </section>
    <Link to="/planejamento">Voltar ao planejamento</Link>
  </section>
}
