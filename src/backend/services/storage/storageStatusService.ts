export type StorageStatus = {
  supported: boolean
  usage?: number
  quota?: number
  persistent?: boolean
  canRequestPersistence: boolean
}

export class StorageStatusService {
  constructor(private readonly manager?: StorageManager) {}

  async getStatus(): Promise<StorageStatus> {
    const manager = this.manager
    if (!manager) return { supported: false, canRequestPersistence: false }
    const [estimate, persistent] = await Promise.allSettled([
      typeof manager.estimate === 'function' ? manager.estimate() : Promise.resolve({} as StorageEstimate),
      typeof manager.persisted === 'function' ? manager.persisted() : Promise.resolve(undefined),
    ])
    return {
      supported: true,
      usage: estimate.status === 'fulfilled' ? estimate.value.usage : undefined,
      quota: estimate.status === 'fulfilled' ? estimate.value.quota : undefined,
      persistent: persistent.status === 'fulfilled' ? persistent.value : undefined,
      canRequestPersistence: typeof manager.persist === 'function',
    }
  }

  async requestPersistence(): Promise<boolean> {
    if (typeof this.manager?.persist !== 'function') return false
    return this.manager.persist()
  }
}

export function browserStorageService(): StorageStatusService {
  return new StorageStatusService(typeof navigator === 'undefined' ? undefined : navigator.storage)
}
