import { describe, expect, it, vi } from 'vitest'
import { StorageStatusService } from '../../../src/backend/services/storage/storageStatusService'

describe('StorageStatusService', () => {
  it('informa quando a API não está disponível', async () => {
    const service = new StorageStatusService()
    expect(await service.getStatus()).toEqual({ supported: false, canRequestPersistence: false })
    expect(await service.requestPersistence()).toBe(false)
  })

  it('consulta estimativas e solicita persistência sob demanda', async () => {
    const manager = { estimate: vi.fn().mockResolvedValue({ usage: 1024, quota: 4096 }), persisted: vi.fn().mockResolvedValue(false), persist: vi.fn().mockResolvedValue(true) }
    const service = new StorageStatusService(manager as unknown as StorageManager)
    expect(await service.getStatus()).toEqual({ supported: true, usage: 1024, quota: 4096, persistent: false, canRequestPersistence: true })
    expect(manager.persist).not.toHaveBeenCalled()
    expect(await service.requestPersistence()).toBe(true)
  })

  it('preserva as informações disponíveis quando uma consulta falha', async () => {
    const manager = { estimate: vi.fn().mockRejectedValue(new Error('indisponível')), persisted: vi.fn().mockResolvedValue(true) }
    expect(await new StorageStatusService(manager as unknown as StorageManager).getStatus()).toMatchObject({ supported: true, usage: undefined, persistent: true, canRequestPersistence: false })
  })
})
