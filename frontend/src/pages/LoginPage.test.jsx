import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import LoginPage from './LoginPage'
import { AuthContext } from '../context/AuthContext'

function renderLogin(login = vi.fn()) {
  render(
    <AuthContext.Provider value={{ login }}>
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
  return login
}

describe('LoginPage', () => {
  it('shows the email and password fields', () => {
    renderLogin()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument()
  })

  it('shows validation errors and does not call login when empty', async () => {
    const login = renderLogin()
    await userEvent.click(screen.getByRole('button', { name: /log in/i }))

    expect(screen.getByText(/email is required/i)).toBeInTheDocument()
    expect(screen.getByText(/password is required/i)).toBeInTheDocument()
    expect(login).not.toHaveBeenCalled()
  })

  it('calls login with the typed values', async () => {
    const login = renderLogin(vi.fn().mockResolvedValue())
    await userEvent.type(screen.getByLabelText(/email/i), 'a@example.com')
    await userEvent.type(screen.getByLabelText(/password/i), 'Secret123')
    await userEvent.click(screen.getByRole('button', { name: /log in/i }))

    expect(login).toHaveBeenCalledWith('a@example.com', 'Secret123')
  })

  it('shows the error when login fails', async () => {
    const login = vi.fn().mockRejectedValue(new Error('Invalid email or password'))
    renderLogin(login)
    await userEvent.type(screen.getByLabelText(/email/i), 'a@example.com')
    await userEvent.type(screen.getByLabelText(/password/i), 'wrong')
    await userEvent.click(screen.getByRole('button', { name: /log in/i }))

    expect(await screen.findByText(/invalid email or password/i)).toBeInTheDocument()
  })
})
