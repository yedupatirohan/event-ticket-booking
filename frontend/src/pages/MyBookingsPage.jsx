import { useEffect, useState } from 'react'

import { api, errorMessage } from '../services/api'
import { formatPrice } from '../utils/formatPrice'

function hasStarted(event) {
  return new Date(event.starts_at) <= new Date()
}

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [notice, setNotice] = useState(null)
  const [cancellingId, setCancellingId] = useState(null)

  useEffect(() => {
    let active = true
    api
      .get('/api/bookings/me')
      .then((res) => {
        if (active) setBookings(res.data)
      })
      .catch((err) => {
        if (active) setLoadError(errorMessage(err))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function handleCancel(bookingId) {
    setNotice(null)
    setCancellingId(bookingId)
    try {
      const res = await api.post(`/api/bookings/${bookingId}/cancel`)
      const status = res.data?.status || 'cancelled'
      setBookings((current) =>
        current.map((b) => (b.id === bookingId ? { ...b, status } : b)),
      )
      setNotice({ type: 'success', text: 'Booking cancelled' })
    } catch (err) {
      setNotice({ type: 'error', text: errorMessage(err) })
    } finally {
      setCancellingId(null)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-800">My Bookings</h1>
        <p className="mt-1 text-sm text-slate-500">Your tickets and what you paid for them.</p>
      </div>

      {loading && <p className="text-slate-600">Loading your bookings...</p>}

      {loadError && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-red-700">
          {loadError}
        </p>
      )}

      {notice && (
        <p
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={
            notice.type === 'error'
              ? 'rounded-md bg-red-50 px-3 py-2 text-red-700'
              : 'rounded-md bg-green-50 px-3 py-2 text-green-700'
          }
        >
          {notice.text}
        </p>
      )}

      {!loading && !loadError && bookings.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600">
          You have no bookings yet.
        </div>
      )}

      <ul className="space-y-4">
        {bookings.map((booking) => {
          const event = booking.event
          const canCancel = booking.status === 'confirmed' && !hasStarted(event)
          const badge =
            booking.status === 'confirmed'
              ? 'bg-green-100 text-green-700'
              : 'bg-slate-200 text-slate-600'
          return (
            <li
              key={booking.id}
              data-testid="booking-row"
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-lg font-semibold text-slate-800">{event.name}</h2>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${badge}`}>
                  {booking.status}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {event.venue} - {event.category}
              </p>
              <p className="text-sm text-slate-500">
                Event date: {new Date(event.starts_at).toLocaleString()}
              </p>

              <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-3">
                <div>
                  <p className="text-sm text-slate-600">
                    {booking.ticket_quantity} ticket(s) at {formatPrice(booking.price_per_ticket_at_booking)} each
                  </p>
                  <p className="text-lg font-bold text-indigo-700">
                    Total paid: {formatPrice(booking.total_amount)}
                  </p>
                  <p className="text-xs text-slate-400">
                    Booked on {new Date(booking.booking_timestamp).toLocaleString()}
                  </p>
                </div>
                {canCancel && (
                  <button
                    type="button"
                    onClick={() => handleCancel(booking.id)}
                    disabled={cancellingId === booking.id}
                    className="rounded-md border border-red-300 bg-white px-4 py-1.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                  >
                    Cancel booking
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
