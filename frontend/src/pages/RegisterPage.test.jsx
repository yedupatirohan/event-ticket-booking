import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import RegisterPage from './RegisterPage'
import { AuthContext } from '../context/AuthContext'

function renderRegister(register = vi.fn()) {
  render(
    <AuthContext.Provider value={{ register }}>
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
  return register
}

async function fill(name, email, password) {
  if (name) await userEvent.type(screen.getByLabelText(/name/i), name)
  if (email) await userEvent.type(screen.getByLabelText(/email/i), email)
  if (password) await userEvent.type(screen.getByLabelText(/password/i), password)
}

describe('RegisterPage', () => {
  it('shows the form fields', () => {
    renderRegister()
    expect(screen.getByLabelText(/name/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /register/i })).toBeInTheDocument()
  })

  it('shows required errors and does not call register when empty', async () => {
    const register = renderRegister()
    await userEvent.click(screen.getByRole('button', { name: /register/i }))

    expect(screen.getByText(/name is required/i)).toBeInTheDocument()
    expect(screen.getByText(/email is required/i)).toBeInTheDocument()
    expect(screen.getByText(/password is required/i)).toBeInTheDocument()
    expect(register).not.toHaveBeenCalled()
  })

  it('rejects a password shorter than 8 characters', async () => {
    const register = renderRegister()
    await fill('Asha', 'a@example.com', 'short')
    await userEvent.click(screen.getByRole('button', { name: /register/i }))

    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument()
    expect(register).not.toHaveBeenCalled()
  })

  it('calls register with the typed values', async () => {
    const register = renderRegister(vi.fn().mockResolvedValue())
    await fill('Asha', 'a@example.com', 'Secret123')
    await userEvent.click(screen.getByRole('button', { name: /register/i }))

    expect(register).toHaveBeenCalledWith('Asha', 'a@example.com', 'Secret123')
  })

  it('shows the error when registration fails', async () => {
    const register = vi.fn().mockRejectedValue(new Error('Email already registered'))
    renderRegister(register)
    await fill('Asha', 'a@example.com', 'Secret123')
    await userEvent.click(screen.getByRole('button', { name: /register/i }))

    expect(await screen.findByText(/email already registered/i)).toBeInTheDocument()
  })
})
