import { useEffect, useRef, useState } from 'react'
import { Clipboard, MessageCircle, Share2 } from 'lucide-react'
import type { ShoppingItem, ShoppingList } from '@backend/models'
import { formatShoppingList } from '@backend/services/whatsapp/shoppingListMessage'
import { whatsAppContactService, whatsAppUrl, type WhatsAppContact } from '@backend/services/whatsapp/whatsAppContactService'

export function ShoppingSharePanel({ list, items }: { list: ShoppingList; items: ShoppingItem[] }) {
  const [open, setOpen] = useState(false)
  const [includeChecked, setIncludeChecked] = useState(false)
  const [draft, setDraft] = useState<string | null>(null)
  const [contacts, setContacts] = useState<WhatsAppContact[]>([])
  const [selected, setSelected] = useState('')
  const [notice, setNotice] = useState('')
  const textarea = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!open) return
    let active = true
    void whatsAppContactService.list().then((saved) => {
      if (active) { setContacts(saved); setSelected((current) => saved.some((c) => c.id === current) ? current : saved[0]?.id ?? '') }
    }).catch(() => { if (active) setNotice('Não foi possível carregar os contatos.') })
    return () => { active = false }
  }, [open])

  const generated = formatShoppingList(list, items, includeChecked)
  const message = draft ?? generated
  const contact = contacts.find((item) => item.id === selected)

  async function copy() {
    setNotice('')
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard indisponível')
      await navigator.clipboard.writeText(message)
      setNotice('Lista copiada para a área de transferência.')
    } catch {
      textarea.current?.focus(); textarea.current?.select()
      let copied = false
      try { copied = document.execCommand('copy') } catch { /* seleção permanece disponível */ }
      setNotice(copied ? 'Lista copiada para a área de transferência.' : 'Texto selecionado. Use a opção Copiar do dispositivo.')
    }
  }

  return <details className="shopping-share settings-section" onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary><Share2 size={18} /> Compartilhar lista</summary>
    {open && <div className="shopping-share-content">
      <label className="share-checkbox"><input type="checkbox" checked={includeChecked} onChange={(event) => { setIncludeChecked(event.target.checked); setDraft(null); setNotice('') }} /> Incluir itens já comprados</label>
      {generated || draft !== null ? <>
        <label className="share-select">Texto da lista<textarea ref={textarea} rows={8} value={message} onChange={(event) => { setDraft(event.target.value); setNotice('') }} /></label>
        <div className="share-actions">
          <button type="button" className="button-primary" disabled={!message.trim()} onClick={() => void copy()}><Clipboard size={17} /> Copiar lista</button>
          {draft !== null && <button type="button" onClick={() => { setDraft(null); setNotice('') }}>Atualizar texto</button>}
        </div>
        <label className="share-select">Contato do WhatsApp<select value={selected} onChange={(event) => setSelected(event.target.value)}>
          <option value="">Selecione um contato</option>
          {contacts.map((item) => <option key={item.id} value={item.id}>{item.name} · +{item.countryCode} {item.areaCode} {item.number}</option>)}
        </select></label>
        {contact && message.trim() && <a className="button-primary share-open" href={whatsAppUrl(contact, message)} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} /> Abrir no WhatsApp</a>}
      </> : <p>Não há itens para compartilhar. Inclua os comprados ou adicione itens à lista.</p>}
      <p><a href="/compartilhar-cardapio#contacts-heading">Gerenciar contatos</a></p>
      <p>Revise o texto. O envio é confirmado na conversa do WhatsApp.</p>
      {notice && <p role="status">{notice}</p>}
    </div>}
  </details>
}
