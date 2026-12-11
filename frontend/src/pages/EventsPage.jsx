import { useCallback, useEffect, useState } from 'react'

import { api, errorMessage } from '../services/api'
import { formatPrice } from '../utils/formatPrice'

const EMPTY_FILTERS = {
  name: '', venue: '', category: '',
  min_price: '', max_price: '', date_from: '', date_to: '',
}

function EventCard({ event, onBooked }) {
  const [tickets, setTickets] = useState(1)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)

  const started = new Date(event.starts_at) <= new Date()
  const soldOut = event.available_seats === 0
  const disabled = started || soldOut || busy

  let label = 'Book'
  if (started) label = 'Started'
  else if (soldOut) label = 'Sold out'

  async function handleBook() {
    setBusy(true)
    setMessage(null)
    try {
      await api.post(`/api/events/${event.id}/book`, { tickets: Number(tickets) })
      onBooked(event.id, Number(tickets))
      setMessage({ ok: true, text: `Booked ${tickets} ticket(s)` })
    } catch (error) {
      setMessage({ ok: false, text: errorMessage(error) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div data-testid="event-card" className="bg-white rounded-xl shadow p-4 space-y-2">
      <h2 className="text-lg font-semibold text-slate-800">{event.name}</h2>
      <p className="text-sm text-slate-600">
        {event.venue} &middot; <span className="capitalize">{event.category}</span>
      </p>
      <p className="text-sm text-slate-600">
        {new Date(event.starts_at).toLocaleString()}
      </p>
      <p className="font-medium text-indigo-700">{formatPrice(event.price)}</p>
      <p className="text-sm text-slate-600">{event.available_seats} seats left</p>

      <div className="flex items-center gap-2">
        <label htmlFor={`tickets-${event.id}`} className="text-sm text-slate-700">
          Tickets
        </label>
        <input
          id={`tickets-${event.id}`}
          type="number"
          min="1"
          value={tickets}
          onChange={(e) => setTickets(e.target.value)}
          className="w-20 rounded border border-slate-300 px-2 py-1"
        />
        <button
          onClick={handleBook}
          disabled={disabled}
          className="rounded bg-indigo-600 text-white px-3 py-1 hover:bg-indigo-700 disabled:bg-slate-300 disabled:text-slate-500"
        >
          {label}
        </button>
      </div>

      {message && (
        <p
          role={message.ok ? 'status' : 'alert'}
          className={`text-sm ${message.ok ? 'text-green-700' : 'text-red-700'}`}
        >
          {message.text}
        </p>
      )}
    </div>
  )
}

export default function EventsPage() {
  const [events, setEvents] = useState([])
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async (activeFilters) => {
    setLoading(true)
    setError('')
    // Leave out empty filters so the API only sees what the user typed.
    const params = Object.fromEntries(
      Object.entries(activeFilters).filter(([, value]) => value !== ''),
    )
    try {
      const url = Object.keys(params).length ? '/api/events/search' : '/api/events'
      const { data } = await api.get(url, { params })
      setEvents(data)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load(EMPTY_FILTERS)
  }, [load])

  function handleSearch(event) {
    event.preventDefault()
    load(filters)
  }

  function handleReset() {
    setFilters(EMPTY_FILTERS)
    load(EMPTY_FILTERS)
  }

  function handleBooked(eventId, count) {
    setEvents((list) =>
      list.map((e) =>
        e.id === eventId ? { ...e, available_seats: e.available_seats - count } : e,
      ),
    )
  }

  function field(key, label, type = 'text') {
    return (
      <div>
        <label htmlFor={`f-${key}`} className="block text-xs font-medium text-slate-600">
          {label}
        </label>
        <input
          id={`f-${key}`}
          type={type}
          value={filters[key]}
          onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}
          className="mt-1 w-full rounded border border-slate-300 px-2 py-1"
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">Upcoming events</h1>

      <form
        onSubmit={handleSearch}
        className="bg-white rounded-xl shadow p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {field('name', 'Name')}
        {field('venue', 'Venue')}
        {field('category', 'Category')}
        {field('min_price', 'Min price', 'number')}
        {field('max_price', 'Max price', 'number')}
        {field('date_from', 'From date', 'date')}
        {field('date_to', 'To date', 'date')}
        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="rounded bg-indigo-600 text-white px-4 py-1.5 hover:bg-indigo-700"
          >
            Search
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded border border-slate-300 px-4 py-1.5 text-slate-700"
          >
            Reset
          </button>
        </div>
      </form>

      {loading && <p className="text-slate-600">Loading...</p>}
      {error && (
        <p role="alert" className="rounded bg-red-50 text-red-700 px-3 py-2">
          {error}
        </p>
      )}
      {!loading && !error && events.length === 0 && (
        <p className="text-slate-600">No events found.</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => (
          <EventCard key={event.id} event={event} onBooked={handleBooked} />
        ))}
      </div>
    </div>
  )
}
