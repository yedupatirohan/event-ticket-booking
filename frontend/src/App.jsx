import { Route, Routes } from 'react-router-dom'

import AuthLayout from './components/AuthLayout'
import Layout from './components/Layout'
import AdminPage from './pages/AdminPage'
import EventsPage from './pages/EventsPage'
import LoginPage from './pages/LoginPage'
import MyBookingsPage from './pages/MyBookingsPage'
import RegisterPage from './pages/RegisterPage'
import ProtectedRoute from './routes/ProtectedRoute'

export default function App() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<Layout />}>
        <Route
          path="/"
          element={<ProtectedRoute><EventsPage /></ProtectedRoute>}
        />
        <Route
          path="/bookings"
          element={<ProtectedRoute><MyBookingsPage /></ProtectedRoute>}
        />
        <Route
          path="/admin"
          element={<ProtectedRoute adminOnly><AdminPage /></ProtectedRoute>}
        />
      </Route>
    </Routes>
  )
}
