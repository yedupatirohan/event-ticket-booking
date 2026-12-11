import { useCallback, useEffect, useState } from 'react'

import { api, errorMessage } from '../services/api'
import { formatPrice } from '../utils/formatPrice'

const EMPTY_FILTERS = {
  name: '', venue: '', category: '',
  min_price: '', max_price: '', date_from: '', date_to: '',
}

const inputClass =
  'mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200'

function seatsClass(available) {
  if (available === 0) return 'bg-red-100 text-red-700'
  if (available <= 10) return 'bg-amber-100 text-amber-800'
  return 'bg-green-100 text-green-700'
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
    <div
      data-testid="event-card"
      className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg font-semibold leading-tight text-slate-800">{event.name}</h2>
        <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium capitalize text-indigo-700">
          {event.category}
        </span>
      </div>

      <p className="text-sm text-slate-600">{event.venue}</p>
      <p className="text-sm text-slate-500">{new Date(event.starts_at).toLocaleString()}</p>

      <div className="flex items-center justify-between">
        <p className="text-xl font-bold text-indigo-700">{formatPrice(event.price)}</p>
        <p className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${seatsClass(event.available_seats)}`}>
          {event.available_seats} seats left
        </p>
      </div>

      <div className="mt-auto flex items-center gap-2 border-t border-slate-100 pt-3">
        <label htmlFor={`tickets-${event.id}`} className="text-sm text-slate-700">
          Tickets
        </label>
        <input
          id={`tickets-${event.id}`}
          type="number"
          min="1"
          value={tickets}
          onChange={(e) => setTickets(e.target.value)}
          className="w-20 rounded-md border border-slate-300 px-2 py-1 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
        <button
          onClick={handleBook}
          disabled={disabled}
          className="ml-auto rounded-md bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
        >
          {label}
        </button>
      </div>

      {message && (
        <p
          role={message.ok ? 'status' : 'alert'}
          className={`rounded-md px-3 py-2 text-sm ${
            message.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
          }`}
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
          className={inputClass}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-900 to-violet-800 px-8 py-10 text-white shadow-lg">
          <div aria-hidden="true" className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-fuchsia-500/30 blur-3xl" />
          <div aria-hidden="true" className="absolute -bottom-16 left-1/3 h-56 w-56 rounded-full bg-indigo-400/30 blur-3xl" />
          <div className="relative">
            <p className="mb-2 text-sm font-medium uppercase tracking-widest text-indigo-200">Live events</p>
            <h1 className="text-4xl font-extrabold tracking-tight">Upcoming events</h1>
            <p className="mt-2 max-w-xl text-indigo-100">Find an event, pick your seats and book in seconds.</p>
          </div>
        </div>
        
      </div>

      <form
        onSubmit={handleSearch}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4"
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
            className="rounded-md bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            Search
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-md border border-slate-300 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Reset
          </button>
        </div>
      </form>

      {loading && <p className="text-slate-600">Loading...</p>}
      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-red-700">
          {error}
        </p>
      )}
      {!loading && !error && events.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600">
          No events found.
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((event) => (
          <EventCard key={event.id} event={event} onBooked={handleBooked} />
        ))}
      </div>
    </div>
  )
}
