// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { InstallAppSection } from '@frontend/features/settings/InstallAppSection'

const pwa = vi.hoisted(() => ({
  available: vi.fn(() => false),
  installed: vi.fn(() => false),
  request: vi.fn(async () => {})
}))
vi.mock('@frontend/pwa/installPrompt', () => ({
  installAvailable: pwa.available,
  isInstalled: pwa.installed,
  requestInstall: pwa.request,
  subscribeInstall: () => () => {}
}))
afterEach(() => {
  cleanup()
  pwa.available.mockReturnValue(false)
  pwa.installed.mockReturnValue(false)
  pwa.request.mockReset()
})

describe('instalação do aplicativo', () => {
  it('mostra ajuda genérica quando a instalação direta está indisponível', () => {
    render(<InstallAppSection />)
    fireEvent.click(screen.getByRole('button', { name: 'Instalar aplicativo' }))
    expect(screen.getByRole('dialog').textContent).toContain('barra de endereços')
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(pwa.request).not.toHaveBeenCalled()
  })

  it('solicita a instalação nativa quando disponível', async () => {
    pwa.available.mockReturnValue(true)
    render(<InstallAppSection />)
    fireEvent.click(screen.getByRole('button', { name: 'Instalar aplicativo' }))
    await waitFor(() => expect(pwa.request).toHaveBeenCalledOnce())
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('oferece ajuda se a solicitação nativa falhar', async () => {
    pwa.available.mockReturnValue(true)
    pwa.request.mockRejectedValueOnce(new Error('indisponível'))
    render(<InstallAppSection />)
    fireEvent.click(screen.getByRole('button', { name: 'Instalar aplicativo' }))
    expect(await screen.findByRole('dialog')).toBeTruthy()
  })

  it('não oferece instalação quando já está no modo instalado', () => {
    pwa.installed.mockReturnValue(true)
    render(<InstallAppSection />)
    expect(screen.queryByRole('button', { name: 'Instalar aplicativo' })).toBeNull()
  })

  it('mostra o endereço selecionável quando copiar não está disponível', async () => {
    render(<InstallAppSection />)
    fireEvent.click(screen.getByRole('button', { name: 'Instalar aplicativo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Copiar endereço' }))
    expect(await screen.findByRole('textbox', { name: 'Copie o endereço abaixo' })).toBeTruthy()
  })
})
