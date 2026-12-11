import { Navigate } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'

// Guards a page: waits for the session, then requires login (and admin if asked).
export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth()

  if (loading) return <p className="p-6 text-slate-600">Loading...</p>
  if (!user) return <Navigate to="/login" replace />
  if (adminOnly && user.role !== 'admin') return <Navigate to="/" replace />
  return children
}
