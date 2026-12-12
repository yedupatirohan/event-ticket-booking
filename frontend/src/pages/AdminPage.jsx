import { useEffect, useState } from 'react'

import { api, errorMessage } from '../services/api'
import { formatPrice } from '../utils/formatPrice'
import PageHero from '../components/PageHero'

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

function barColor(available) {
  if (available === 0) return 'bg-red-500'
  if (available <= 10) return 'bg-amber-500'
  return 'bg-green-500'
}

const inputClass =
  'mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200'
const labelClass = 'block text-sm font-medium text-slate-700'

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
    const target = events.find((ev) => ev.id === eventId)
    setNotice(null)
    try {
      await api.delete(`/api/events/${eventId}`)
      setEvents((current) => current.filter((ev) => ev.id !== eventId))
      if (editingId === eventId) resetForm()
      setNotice({ type: 'success', text: 'Event deleted' })
    } catch (err) {
      const hasBookings = err?.response?.status === 409 && target
      setNotice({
        type: 'error',
        text: hasBookings
          ? `Cannot delete "${target.name}" because it has bookings`
          : errorMessage(err),
      })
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
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <PageHero eyebrow="Control panel" title="Admin dashboard" subtitle="Create, edit and manage events and their seats." />
        
      </div>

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

      <form
        onSubmit={handleSubmit}
        className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2"
      >
        <h2 className="text-lg font-semibold text-slate-800 sm:col-span-2">
          {editingId ? 'Edit event' : 'New event'}
        </h2>

        <div>
          <label htmlFor="event_code" className={labelClass}>Event code</label>
          <input id="event_code" required className={inputClass} value={form.event_code}
            onChange={(e) => setField('event_code', e.target.value)} />
        </div>
        <div>
          <label htmlFor="name" className={labelClass}>Name</label>
          <input id="name" required className={inputClass} value={form.name}
            onChange={(e) => setField('name', e.target.value)} />
        </div>
        <div>
          <label htmlFor="venue" className={labelClass}>Venue</label>
          <input id="venue" required className={inputClass} value={form.venue}
            onChange={(e) => setField('venue', e.target.value)} />
        </div>
        <div>
          <label htmlFor="category" className={labelClass}>Category</label>
          <input id="category" required className={inputClass} value={form.category}
            onChange={(e) => setField('category', e.target.value)} />
        </div>
        <div>
          <label htmlFor="starts_at" className={labelClass}>Date and time</label>
          <input id="starts_at" type="datetime-local" required className={inputClass}
            value={form.starts_at} onChange={(e) => setField('starts_at', e.target.value)} />
        </div>
        <div>
          <label htmlFor="price" className={labelClass}>Price</label>
          <input id="price" type="number" min="0" step="0.01" required className={inputClass}
            value={form.price} onChange={(e) => setField('price', e.target.value)} />
        </div>
        {!editingId && (
          <div>
            <label htmlFor="total_seats" className={labelClass}>Total seats</label>
            <input id="total_seats" type="number" min="1" step="1" required className={inputClass}
              value={form.total_seats} onChange={(e) => setField('total_seats', e.target.value)} />
          </div>
        )}

        <div className="flex gap-2 sm:col-span-2">
          <button type="submit" disabled={saving}
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50">
            {editingId ? 'Save changes' : 'Create event'}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50">
              Cancel
            </button>
          )}
        </div>
      </form>

      {loading && <p className="text-slate-600">Loading events...</p>}

      {loadError && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-red-700">
          {loadError}
        </p>
      )}

      {!loading && !loadError && events.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600">
          No events yet.
        </div>
      )}

      <ul className="space-y-4">
        {events.map((event) => {
          const pct = event.total_seats
            ? Math.round((event.available_seats / event.total_seats) * 100)
            : 0
          return (
            <li
              key={event.id}
              data-testid="admin-event-row"
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h3 className="text-lg font-semibold text-slate-800">{event.name}</h3>
              <p className="text-sm text-slate-600">
                {event.event_code} - {event.venue} - {event.category}
              </p>
              <p className="text-sm text-slate-500">
                {new Date(event.starts_at).toLocaleString()} - {formatPrice(event.price)}
              </p>

              <div className="mt-3">
                <p className="text-sm font-medium text-slate-700">{`${event.available_seats} of ${event.total_seats} seats available`}</p>
                <div aria-hidden="true" className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div className={`h-full ${barColor(event.available_seats)}`} style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-slate-100 pt-3">
                <button type="button" onClick={() => startEdit(event)}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50">
                  Edit
                </button>
                <button type="button" onClick={() => handleDelete(event.id)}
                  className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50">
                  Delete
                </button>
                <div className="ml-auto flex items-end gap-2">
                  <div>
                    <label htmlFor={`seats-${event.id}`} className="block text-xs font-medium text-slate-600">Seats to add</label>
                    <input id={`seats-${event.id}`} type="number" min="1" step="1"
                      className="mt-1 w-24 rounded-md border border-slate-300 px-2 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                      value={seatInputs[event.id] || ''}
                      onChange={(e) =>
                        setSeatInputs((current) => ({ ...current, [event.id]: e.target.value }))
                      } />
                  </div>
                  <button type="button" onClick={() => handleAddSeats(event.id)}
                    disabled={!seatInputs[event.id]}
                    className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-50">
                    Add seats
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
