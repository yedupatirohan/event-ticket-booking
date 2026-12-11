import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import Navbar from './Navbar'
import { AuthContext } from '../context/AuthContext'

function renderNavbar(auth) {
  render(
    <AuthContext.Provider value={{ logout: vi.fn(), ...auth }}>
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('Navbar', () => {
  it('offers log in and register to a visitor', () => {
    renderNavbar({ user: null })
    expect(screen.getByRole('link', { name: /log in/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /register/i })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /my bookings/i })).not.toBeInTheDocument()
  })

  it('shows events, my bookings and the name to a logged-in user', () => {
    renderNavbar({ user: { name: 'Asha', role: 'user' } })
    expect(screen.getByRole('link', { name: /events/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /my bookings/i })).toBeInTheDocument()
    expect(screen.getByText(/asha/i)).toBeInTheDocument()
  })

  it('hides the admin link from a normal user', () => {
    renderNavbar({ user: { name: 'Asha', role: 'user' } })
    expect(screen.queryByRole('link', { name: /admin/i })).not.toBeInTheDocument()
  })

  it('shows the admin link to an admin', () => {
    renderNavbar({ user: { name: 'Boss', role: 'admin' } })
    expect(screen.getByRole('link', { name: /admin/i })).toBeInTheDocument()
  })

  it('calls logout when Log out is clicked', async () => {
    const logout = vi.fn()
    renderNavbar({ user: { name: 'Asha', role: 'user' }, logout })
    await userEvent.click(screen.getByRole('button', { name: /log out/i }))
    expect(logout).toHaveBeenCalled()
  })
})
