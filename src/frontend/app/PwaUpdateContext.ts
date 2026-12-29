import { createContext, useContext } from 'react'

export type UpdateStatus = 'unavailable' | 'offline' | 'checking' | 'current' | 'available' | 'updating' | 'error'
export interface UpdateContext {
  status: UpdateStatus
  check: () => Promise<void>
  apply: () => Promise<void>
  version: string
}
export const PwaUpdateContext = createContext<UpdateContext | null>(null)
export function usePwaUpdates() { return useContext(PwaUpdateContext) }
