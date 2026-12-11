import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'

const input =
  'mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200'
const label = 'block text-sm font-medium text-slate-700'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const found = {}
    if (!name.trim()) found.name = 'Name is required'
    if (!email.trim()) found.email = 'Email is required'
    if (!password) found.password = 'Password is required'
    else if (password.length < 8) found.password = 'Password must be at least 8 characters'
    setErrors(found)
    setServerError('')
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    try {
      await register(name.trim(), email.trim(), password)
      navigate('/login')
    } catch (error) {
      setServerError(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-indigo-100 px-4">
      <div className="mb-6 text-center">
        <p className="text-3xl font-bold tracking-tight text-slate-900">
          <span className="text-indigo-600">Ticket</span>Hub
        </p>
        <p className="mt-1 text-sm text-slate-500">Book tickets to the events you love.</p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-8 shadow-lg"
      >
        <h1 className="text-2xl font-bold text-slate-800">Create account</h1>

        {serverError && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {serverError}
          </p>
        )}

        <div>
          <label htmlFor="name" className={label}>Name</label>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} className={input} />
          {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
        </div>

        <div>
          <label htmlFor="email" className={label}>Email</label>
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
        </div>

        <div>
          <label htmlFor="password" className={label}>Password</label>
          <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
          {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-indigo-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60"
        >
          {submitting ? 'Registering...' : 'Register'}
        </button>

        <p className="text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-indigo-600 hover:underline">Log in</Link>
        </p>
      </form>
    </div>
  )
}
