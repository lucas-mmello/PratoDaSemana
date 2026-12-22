// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { PwaUpdateContext } from '@frontend/app/PwaUpdateContext'
import { AppUpdateSection } from '@frontend/features/settings/AppUpdateSection'

afterEach(cleanup)
describe('application updates', () => {
  it('offers verification and applies a ready update only when requested', () => {
    const check = vi.fn(async () => {})
    const apply = vi.fn(async () => {})
    const value = { status: 'current' as const, check, apply, version: '0.1.0' }
    const view = render(<PwaUpdateContext.Provider value={value}><AppUpdateSection /></PwaUpdateContext.Provider>)
    fireEvent.click(screen.getByRole('button', { name: 'Verificar atualizações' }))
    expect(check).toHaveBeenCalledOnce()
    expect(apply).not.toHaveBeenCalled()
    view.rerender(<PwaUpdateContext.Provider value={{ ...value, status: 'available' }}><AppUpdateSection /></PwaUpdateContext.Provider>)
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar agora' }))
    expect(apply).toHaveBeenCalledOnce()
  })

  it('explains why verification requires connectivity', () => {
    const value = { status: 'offline' as const, check: async () => {}, apply: async () => {}, version: '0.1.0' }
    render(<PwaUpdateContext.Provider value={value}><AppUpdateSection /></PwaUpdateContext.Provider>)
    expect(screen.getByRole('status').textContent).toContain('Conecte-se à internet')
  })
})
