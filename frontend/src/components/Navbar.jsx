import { Link } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'

// Admin link is only a UI convenience; the backend enforces admin access.
export default function Navbar() {
  const { user, logout } = useAuth()
  const link = 'text-slate-200 hover:text-white'

  return (
    <nav className="bg-slate-900">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center gap-4">
        <Link to="/" className="text-lg font-bold text-white mr-4">
          TicketHub
        </Link>

        {user ? (
          <>
            <Link to="/" className={link}>Events</Link>
            <Link to="/bookings" className={link}>My Bookings</Link>
            {user.role === 'admin' && (
              <Link to="/admin" className={link}>Admin</Link>
            )}
            <span className="ml-auto text-slate-300 text-sm">{user.name}</span>
            <button
              onClick={logout}
              className="rounded bg-indigo-600 px-3 py-1 text-sm text-white hover:bg-indigo-700"
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className={`${link} ml-auto`}>Log in</Link>
            <Link to="/register" className={link}>Register</Link>
          </>
        )}
      </div>
    </nav>
  )
}
