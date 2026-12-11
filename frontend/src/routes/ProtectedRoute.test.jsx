import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import ProtectedRoute from './ProtectedRoute'
import { AuthContext } from '../context/AuthContext'

function renderRoute(auth, adminOnly = false) {
  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={['/secret']}>
        <Routes>
          <Route path="/login" element={<p>Login page</p>} />
          <Route path="/" element={<p>Home page</p>} />
          <Route
            path="/secret"
            element={
              <ProtectedRoute adminOnly={adminOnly}>
                <p>Secret content</p>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('ProtectedRoute', () => {
  it('shows a loading message while the session is restored', () => {
    renderRoute({ user: null, loading: true })
    expect(screen.getByText(/loading/i)).toBeInTheDocument()
  })

  it('redirects a logged-out user to login', () => {
    renderRoute({ user: null, loading: false })
    expect(screen.getByText('Login page')).toBeInTheDocument()
  })

  it('shows the page to a logged-in user', () => {
    renderRoute({ user: { role: 'user' }, loading: false })
    expect(screen.getByText('Secret content')).toBeInTheDocument()
  })

  it('keeps a normal user out of an admin-only page', () => {
    renderRoute({ user: { role: 'user' }, loading: false }, true)
    expect(screen.getByText('Home page')).toBeInTheDocument()
  })

  it('lets an admin into an admin-only page', () => {
    renderRoute({ user: { role: 'admin' }, loading: false }, true)
    expect(screen.getByText('Secret content')).toBeInTheDocument()
  })
})
