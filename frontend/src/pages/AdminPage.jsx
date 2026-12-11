import { useEffect, useState } from 'react'

import { api, errorMessage } from '../services/api'
import { formatPrice } from '../utils/formatPrice'

const EMPTY_FORM = {
  event_code: '',
  name: '',
  venue: '',
  category: '',
  starts_at: '',
  price: '',
  total_seats: '',
}

function pad(n) {
  return String(n).padStart(2, '0')
}

// Build the local "YYYY-MM-DDTHH:mm" text a datetime-local input expects.
function toLocalInput(iso) {
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function byStart(a, b) {
  return new Date(a.starts_at) - new Date(b.starts_at)
}

const inputClass = 'w-full rounded border border-slate-300 px-2 py-1'

export default function AdminPage() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [notice, setNotice] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [seatInputs, setSeatInputs] = useState({})

  useEffect(() => {
    let active = true
    api
      .get('/api/events')
      .then((res) => {
        if (active) setEvents(res.data)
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

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }))
  }

  function startEdit(event) {
    setNotice(null)
    setEditingId(event.id)
    setForm({
      event_code: event.event_code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      starts_at: toLocalInput(event.starts_at),
      price: event.price,
      total_seats: '',
    })
  }

  function resetForm() {
    setEditingId(null)
    setForm(EMPTY_FORM)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setNotice(null)
    setSaving(true)
    const body = {
      event_code: form.event_code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category.trim(),
      starts_at: new Date(form.starts_at).toISOString(),
      price: form.price,
    }
    try {
      if (editingId) {
        const res = await api.put(`/api/events/${editingId}`, body)
        setEvents((current) =>
          current.map((ev) => (ev.id === editingId ? res.data : ev)).sort(byStart),
        )
        setNotice({ type: 'success', text: 'Event updated' })
      } else {
        const res = await api.post('/api/events', {
          ...body,
          total_seats: Number(form.total_seats),
        })
        setEvents((current) => [...current, res.data].sort(byStart))
        setNotice({ type: 'success', text: 'Event created' })
      }
      resetForm()
    } catch (err) {
      setNotice({ type: 'error', text: errorMessage(err) })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(eventId) {
    setNotice(null)
    try {
      await api.delete(`/api/events/${eventId}`)
      setEvents((current) => current.filter((ev) => ev.id !== eventId))
      if (editingId === eventId) resetForm()
      setNotice({ type: 'success', text: 'Event deleted' })
    } catch (err) {
      setNotice({ type: 'error', text: errorMessage(err) })
    }
  }

  async function handleAddSeats(eventId) {
    setNotice(null)
    try {
      const res = await api.post(`/api/events/${eventId}/add-seats`, {
        seats: Number(seatInputs[eventId]),
      })
      setEvents((current) => current.map((ev) => (ev.id === eventId ? res.data : ev)))
      setSeatInputs((current) => ({ ...current, [eventId]: '' }))
      setNotice({ type: 'success', text: 'Seats added' })
    } catch (err) {
      setNotice({ type: 'error', text: errorMessage(err) })
    }
  }

  return (
    <div className="mx-auto max-w-4xl p-4">
      <h1 className="mb-4 text-2xl font-bold">Admin dashboard</h1>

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

      <form onSubmit={handleSubmit} className="mb-8 grid gap-3 rounded border p-4 sm:grid-cols-2">
        <h2 className="text-lg font-semibold sm:col-span-2">
          {editingId ? 'Edit event' : 'New event'}
        </h2>

        <div>
          <label htmlFor="event_code">Event code</label>
          <input id="event_code" required className={inputClass} value={form.event_code}
            onChange={(e) => setField('event_code', e.target.value)} />
        </div>
        <div>
          <label htmlFor="name">Name</label>
          <input id="name" required className={inputClass} value={form.name}
            onChange={(e) => setField('name', e.target.value)} />
        </div>
        <div>
          <label htmlFor="venue">Venue</label>
          <input id="venue" required className={inputClass} value={form.venue}
            onChange={(e) => setField('venue', e.target.value)} />
        </div>
        <div>
          <label htmlFor="category">Category</label>
          <input id="category" required className={inputClass} value={form.category}
            onChange={(e) => setField('category', e.target.value)} />
        </div>
        <div>
          <label htmlFor="starts_at">Date and time</label>
          <input id="starts_at" type="datetime-local" required className={inputClass}
            value={form.starts_at} onChange={(e) => setField('starts_at', e.target.value)} />
        </div>
        <div>
          <label htmlFor="price">Price</label>
          <input id="price" type="number" min="0" step="0.01" required className={inputClass}
            value={form.price} onChange={(e) => setField('price', e.target.value)} />
        </div>
        {!editingId && (
          <div>
            <label htmlFor="total_seats">Total seats</label>
            <input id="total_seats" type="number" min="1" step="1" required className={inputClass}
              value={form.total_seats} onChange={(e) => setField('total_seats', e.target.value)} />
          </div>
        )}

        <div className="flex gap-2 sm:col-span-2">
          <button type="submit" disabled={saving}
            className="rounded bg-indigo-600 px-4 py-2 text-white disabled:opacity-50">
            {editingId ? 'Save changes' : 'Create event'}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm}
              className="rounded border px-4 py-2">
              Cancel
            </button>
          )}
        </div>
      </form>

      {loading && <p>Loading events...</p>}

      {loadError && (
        <p role="alert" className="rounded bg-red-100 p-3 text-red-700">
          {loadError}
        </p>
      )}

      {!loading && !loadError && events.length === 0 && <p>No events yet.</p>}

      <ul className="space-y-3">
        {events.map((event) => (
          <li key={event.id} data-testid="admin-event-row" className="rounded border p-4 shadow-sm">
            <h3 className="text-lg font-semibold">{event.name}</h3>
            <p className="text-sm text-gray-600">
              {event.event_code} - {event.venue} - {event.category}
            </p>
            <p className="text-sm text-gray-600">
              {new Date(event.starts_at).toLocaleString()} - {formatPrice(event.price)}
            </p>
            <p className="text-sm">{`${event.available_seats} of ${event.total_seats} seats available`}</p>

            <div className="mt-3 flex flex-wrap items-end gap-2">
              <button type="button" onClick={() => startEdit(event)}
                className="rounded border px-3 py-1">
                Edit
              </button>
              <button type="button" onClick={() => handleDelete(event.id)}
                className="rounded bg-red-600 px-3 py-1 text-white">
                Delete
              </button>
              <div>
                <label htmlFor={`seats-${event.id}`} className="text-sm">Seats to add</label>
                <input id={`seats-${event.id}`} type="number" min="1" step="1"
                  className="w-24 rounded border border-slate-300 px-2 py-1"
                  value={seatInputs[event.id] || ''}
                  onChange={(e) =>
                    setSeatInputs((current) => ({ ...current, [event.id]: e.target.value }))
                  } />
              </div>
              <button type="button" onClick={() => handleAddSeats(event.id)}
                disabled={!seatInputs[event.id]}
                className="rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50">
                Add seats
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
