import { preferenceRepository, type PreferenceRepositoryContract } from '@backend/repositories/settings/preferenceRepository'
import { createId } from '@shared/utils/createId'

export interface WhatsAppContact {
  id: string
  name: string
  countryCode: string
  areaCode: string
  number: string
}

export type WhatsAppContactDraft = Omit<WhatsAppContact, 'id'> & { id?: string }
const preferenceKey = 'whatsappContacts'

function digits(value: string): string {
  if (!/^[\d\s()+.-]+$/.test(value.trim())) throw new Error('Use apenas números e sinais de formatação no telefone.')
  return value.replace(/\D/g, '')
}

export function normalizeWhatsAppContact(draft: WhatsAppContactDraft): Omit<WhatsAppContact, 'id'> {
  const name = draft.name.trim()
  const countryCode = digits(draft.countryCode)
  const areaCode = digits(draft.areaCode)
  const number = digits(draft.number)
  if (!name) throw new Error('Informe um nome para o contato.')
  if (!/^[1-9]\d{0,2}$/.test(countryCode)) throw new Error('Informe um código de país de 1 a 3 dígitos.')
  if (!areaCode || !number || !/^\d{8,15}$/.test(countryCode + areaCode + number)) throw new Error('Informe DDD e número válidos, com até 15 dígitos no total.')
  if (countryCode === '55' && (!/^[1-9]\d$/.test(areaCode) || !/^\d{8,9}$/.test(number))) throw new Error('Para o Brasil, use DDD de 2 dígitos e número de 8 ou 9 dígitos.')
  return { name, countryCode, areaCode, number }
}

export function whatsAppUrl(contact: WhatsAppContact, message: string): string {
  const { countryCode, areaCode, number } = normalizeWhatsAppContact(contact)
  return `https://wa.me/${countryCode}${areaCode}${number}?text=${encodeURIComponent(message)}`
}

export class WhatsAppContactService {
  constructor(private readonly repository: PreferenceRepositoryContract, private readonly newId = createId) {}

  async list(): Promise<WhatsAppContact[]> {
    const value = (await this.repository.get(preferenceKey))?.value
    if (value === undefined) return []
    if (!Array.isArray(value) || value.some((item: unknown) => {
      if (!item || typeof item !== 'object') return true
      const contact = item as Partial<WhatsAppContact>
      if (typeof contact.id !== 'string' || typeof contact.name !== 'string' || typeof contact.countryCode !== 'string' || typeof contact.areaCode !== 'string' || typeof contact.number !== 'string') return true
      try { normalizeWhatsAppContact(contact as WhatsAppContact); return false } catch { return true }
    })) throw new Error('Não foi possível ler os contatos salvos. Revise o backup local.')
    return value as WhatsAppContact[]
  }

  private async saveAll(contacts: WhatsAppContact[]) {
    await this.repository.save({ key: preferenceKey, value: contacts, updatedAt: new Date().toISOString() })
  }

  async save(draft: WhatsAppContactDraft): Promise<WhatsAppContact[]> {
    const normalized = normalizeWhatsAppContact(draft)
    const contacts = await this.list()
    if (draft.id && !contacts.some((contact) => contact.id === draft.id)) throw new Error('Contato não encontrado.')
    if (contacts.some((contact) => contact.id !== draft.id && contact.countryCode + contact.areaCode + contact.number === normalized.countryCode + normalized.areaCode + normalized.number)) throw new Error('Este número já está cadastrado.')
    const contact = { ...normalized, id: draft.id ?? this.newId() }
    const next = draft.id ? contacts.map((item) => item.id === draft.id ? contact : item) : [...contacts, contact]
    await this.saveAll(next)
    return next
  }

  async remove(id: string): Promise<WhatsAppContact[]> {
    const next = (await this.list()).filter((contact) => contact.id !== id)
    await this.saveAll(next)
    return next
  }
}

export const whatsAppContactService = new WhatsAppContactService(preferenceRepository)
