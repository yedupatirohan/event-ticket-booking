import { Route, Routes } from 'react-router-dom'

import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import Placeholder from './pages/Placeholder'
import RegisterPage from './pages/RegisterPage'
import ProtectedRoute from './routes/ProtectedRoute'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<Layout />}>
        <Route
          path="/"
          element={<ProtectedRoute><Placeholder title="Events" /></ProtectedRoute>}
        />
        <Route
          path="/bookings"
          element={<ProtectedRoute><Placeholder title="My Bookings" /></ProtectedRoute>}
        />
        <Route
          path="/admin"
          element={<ProtectedRoute adminOnly><Placeholder title="Admin" /></ProtectedRoute>}
        />
      </Route>
    </Routes>
  )
}
