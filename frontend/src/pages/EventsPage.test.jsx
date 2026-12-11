import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import EventsPage from './EventsPage'
import { api } from '../services/api'

vi.mock('../services/api', async (importOriginal) => {
  const real = await importOriginal()
  return { ...real, api: { get: vi.fn(), post: vi.fn() } }
})

const future = new Date(Date.now() + 7 * 86400000).toISOString()
const past = new Date(Date.now() - 3600000).toISOString()

const rock = {
  id: 1, event_code: 'ROCK', name: 'Rock Night', venue: 'City Arena',
  category: 'concert', starts_at: future, price: '500.00',
  total_seats: 100, available_seats: 40,
}
const soldOut = { ...rock, id: 2, event_code: 'SOLD', name: 'Sold Show', available_seats: 0 }
const started = { ...rock, id: 3, event_code: 'OLD', name: 'Started Show', starts_at: past }

function card(name) {
  return screen.getByText(name).closest('[data-testid="event-card"]')
}

beforeEach(() => {
  api.get.mockReset()
  api.post.mockReset()
})

describe('EventsPage', () => {
  it('shows loading, then the events', async () => {
    api.get.mockResolvedValue({ data: [rock] })
    render(<EventsPage />)
    expect(screen.getByText(/loading/i)).toBeInTheDocument()
    expect(await screen.findByText('Rock Night')).toBeInTheDocument()
    expect(screen.getByText(/City Arena/)).toBeInTheDocument()
    expect(screen.getByText(/40 seats left/i)).toBeInTheDocument()
  })

  it('shows an empty state when there are no events', async () => {
    api.get.mockResolvedValue({ data: [] })
    render(<EventsPage />)
    expect(await screen.findByText(/no events found/i)).toBeInTheDocument()
  })

  it('shows an error when loading fails', async () => {
    api.get.mockRejectedValue({ response: { data: { detail: 'Server down' } } })
    render(<EventsPage />)
    expect(await screen.findByText(/server down/i)).toBeInTheDocument()
  })

  it('sends only the filled filters to the search endpoint', async () => {
    api.get.mockResolvedValue({ data: [rock] })
    render(<EventsPage />)
    await screen.findByText('Rock Night')

    await userEvent.type(screen.getByLabelText(/^name/i), 'rock')
    await userEvent.type(screen.getByLabelText(/max price/i), '900')
    await userEvent.click(screen.getByRole('button', { name: /search/i }))

    const call = api.get.mock.calls.at(-1)
    expect(call[0]).toBe('/api/events/search')
    expect(call[1].params).toEqual({ name: 'rock', max_price: '900' })
  })

  it('disables Book for sold out and started events', async () => {
    api.get.mockResolvedValue({ data: [rock, soldOut, started] })
    render(<EventsPage />)
    await screen.findByText('Rock Night')

    expect(within(card('Rock Night')).getByRole('button', { name: /^book/i })).toBeEnabled()
    expect(within(card('Sold Show')).getByRole('button', { name: /sold out/i })).toBeDisabled()
    expect(within(card('Started Show')).getByRole('button', { name: /started/i })).toBeDisabled()
  })

  it('books the chosen number of tickets and updates seats', async () => {
    api.get.mockResolvedValue({ data: [rock] })
    api.post.mockResolvedValue({ data: { id: 9, ticket_quantity: 3, total_amount: '1500.00' } })
    render(<EventsPage />)
    await screen.findByText('Rock Night')

    const box = card('Rock Night')
    await userEvent.clear(within(box).getByLabelText(/tickets/i))
    await userEvent.type(within(box).getByLabelText(/tickets/i), '3')
    await userEvent.click(within(box).getByRole('button', { name: /^book/i }))

    expect(api.post).toHaveBeenCalledWith('/api/events/1/book', { tickets: 3 })
    expect(await screen.findByText(/booked 3 ticket/i)).toBeInTheDocument()
    expect(screen.getByText(/37 seats left/i)).toBeInTheDocument()
  })

  it('shows the server error when booking fails', async () => {
    api.get.mockResolvedValue({ data: [rock] })
    api.post.mockRejectedValue({ response: { data: { detail: 'Not enough seats available' } } })
    render(<EventsPage />)
    await screen.findByText('Rock Night')

    await userEvent.click(within(card('Rock Night')).getByRole('button', { name: /^book/i }))

    expect(await screen.findByText(/not enough seats available/i)).toBeInTheDocument()
  })
})
