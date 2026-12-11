import { Link, NavLink } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'

const base = 'rounded-md px-3 py-1.5 text-sm font-medium transition-colors'

function linkClass({ isActive }) {
  return `${base} ${
    isActive
      ? 'bg-slate-700 text-white'
      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
  }`
}

// Admin link is only a UI convenience; the backend enforces admin access.
export default function Navbar() {
  const { user, logout } = useAuth()

  return (
    <nav className="sticky top-0 z-10 bg-slate-900 shadow-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
        <Link to="/" className="mr-4 text-lg font-bold tracking-tight text-white">
          <span className="text-indigo-400">Ticket</span>Hub
        </Link>

        {user ? (
          <>
            <NavLink to="/" end className={linkClass}>Events</NavLink>
            <NavLink to="/bookings" className={linkClass}>My Bookings</NavLink>
            {user.role === 'admin' && (
              <NavLink to="/admin" className={linkClass}>Admin</NavLink>
            )}
            <span className="ml-auto text-sm text-slate-300">{user.name}</span>
            <button
              onClick={logout}
              className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" className={(s) => `${linkClass(s)} ml-auto`}>Log in</NavLink>
            <NavLink to="/register" className={linkClass}>Register</NavLink>
          </>
        )}
      </div>
    </nav>
  )
}
