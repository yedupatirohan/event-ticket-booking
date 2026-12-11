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
    <div className="mx-auto max-w-3xl p-4">
      <h1 className="mb-4 text-2xl font-bold">My Bookings</h1>

      {loading && <p>Loading your bookings...</p>}

      {loadError && (
        <p role="alert" className="rounded bg-red-100 p-3 text-red-700">
          {loadError}
        </p>
      )}

      {notice && (
        <p
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={
            notice.type === 'error'
              ? 'mb-3 rounded bg-red-100 p-3 text-red-700'
              : 'mb-3 rounded bg-green-100 p-3 text-green-700'
          }
        >
          {notice.text}
        </p>
      )}

      {!loading && !loadError && bookings.length === 0 && (
        <p>You have no bookings yet.</p>
      )}

      <ul className="space-y-3">
        {bookings.map((booking) => {
          const event = booking.event
          const canCancel = booking.status === 'confirmed' && !hasStarted(event)
          return (
            <li
              key={booking.id}
              data-testid="booking-row"
              className="rounded border p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg font-semibold">{event.name}</h2>
                <span className="rounded bg-gray-100 px-2 py-1 text-sm capitalize">
                  {booking.status}
                </span>
              </div>
              <p className="text-sm text-gray-600">
                {event.venue} - {event.category}
              </p>
              <p className="text-sm text-gray-600">
                Event date: {new Date(event.starts_at).toLocaleString()}
              </p>
              <p className="mt-2 text-sm">
                {booking.ticket_quantity} ticket(s) at {formatPrice(booking.price_per_ticket_at_booking)} each
              </p>
              <p className="font-medium">
                Total paid: {formatPrice(booking.total_amount)}
              </p>
              <p className="text-xs text-gray-500">
                Booked on {new Date(booking.booking_timestamp).toLocaleString()}
              </p>
              {canCancel && (
                <button
                  type="button"
                  onClick={() => handleCancel(booking.id)}
                  disabled={cancellingId === booking.id}
                  className="mt-3 rounded bg-red-600 px-3 py-1 text-white disabled:opacity-50"
                >
                  Cancel booking
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
