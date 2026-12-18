// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { AccessibleDialog } from '@frontend/features/shared/components/AccessibleDialog'

const database = vi.hoisted(() => ({ open: vi.fn(), close: vi.fn(), seed: vi.fn() }))
vi.mock('@backend/database/db', () => ({ db: { open: database.open, close: database.close } }))
vi.mock('@backend/database/seeders/DatabaseSeeder', () => ({ DatabaseSeeder: class { run = database.seed } }))
import { DatabaseBootstrap, databaseErrorMessage } from '@frontend/app/DatabaseBootstrap'

afterEach(() => { cleanup(); vi.clearAllMocks() })

describe('accessible dialog', () => {
  it('keeps keyboard focus inside and closes on Escape', () => {
    const close = vi.fn()
    render(<AccessibleDialog titleId="title" onClose={close}><h2 id="title">Escolher</h2><button>Cancelar</button><button>Confirmar</button></AccessibleDialog>)
    const first = screen.getByRole('button', { name: 'Cancelar' }); const last = screen.getByRole('button', { name: 'Confirmar' })
    expect(document.activeElement).toBe(first)
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true }); expect(document.activeElement).toBe(last)
    fireEvent.keyDown(document, { key: 'Tab' }); expect(document.activeElement).toBe(first)
    fireEvent.keyDown(document, { key: 'Escape' }); expect(close).toHaveBeenCalledOnce()
  })
})

describe('database recovery', () => {
  it('shows the branded startup screen until the database and seeders finish', async () => {
    let finishSeed!: () => void
    database.open.mockResolvedValueOnce(undefined)
    database.seed.mockReturnValueOnce(new Promise<void>((resolve) => { finishSeed = resolve }))
    render(<DatabaseBootstrap><h1>Início</h1></DatabaseBootstrap>)
    expect(screen.getByRole('status').textContent).toContain('Preparando o app')
    expect(screen.queryByRole('heading', { name: 'Início' })).toBeNull()
    await vi.waitFor(() => expect(database.seed).toHaveBeenCalled())
    finishSeed()
    expect(await screen.findByRole('heading', { name: 'Início' })).toBeTruthy()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('offers a retry and opens the app after recovery', async () => {
    database.open.mockRejectedValueOnce({ name: 'QuotaExceededError' }).mockResolvedValueOnce(undefined)
    database.seed.mockResolvedValue(undefined)
    render(<DatabaseBootstrap><h1>App pronta</h1></DatabaseBootstrap>)
    expect(await screen.findByRole('alert')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByRole('heading', { name: 'App pronta' })).toBeTruthy()
    expect(database.close).toHaveBeenCalledOnce()
  })
  it('explains blocked storage and version errors', () => {
    expect(databaseErrorMessage({ name: 'SecurityError' })).toContain('permissões')
    expect(databaseErrorMessage({ name: 'VersionError' })).toContain('versão')
  })
})
