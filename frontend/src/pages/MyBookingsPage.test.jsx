import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import MyBookingsPage from './MyBookingsPage'
import { api } from '../services/api'

vi.mock('../services/api', async (importOriginal) => {
  const real = await importOriginal()
  return { ...real, api: { get: vi.fn(), post: vi.fn() } }
})

const future = new Date(Date.now() + 7 * 86400000).toISOString()
const past = new Date(Date.now() - 3600000).toISOString()

function booking(overrides = {}, eventOverrides = {}) {
  return {
    id: 1,
    event_id: 10,
    ticket_quantity: 2,
    price_per_ticket_at_booking: '500.00',
    total_amount: '1000.00',
    booking_timestamp: new Date().toISOString(),
    status: 'confirmed',
    event: {
      id: 10, name: 'Rock Night', venue: 'City Arena', category: 'concert',
      starts_at: future, price: '900.00', event_code: 'ROCK',
      total_seats: 100, available_seats: 50, ...eventOverrides,
    },
    ...overrides,
  }
}

function row(name) {
  return screen.getByText(name).closest('[data-testid="booking-row"]')
}

beforeEach(() => {
  api.get.mockReset()
  api.post.mockReset()
})

describe('MyBookingsPage', () => {
  it('shows loading, then the booking with the price paid', async () => {
    api.get.mockResolvedValue({ data: [booking()] })
    render(<MyBookingsPage />)
    expect(screen.getByText(/loading/i)).toBeInTheDocument()
    expect(await screen.findByText('Rock Night')).toBeInTheDocument()
    expect(screen.getByText(/1000\.00/)).toBeInTheDocument()
    expect(screen.getByText(/confirmed/i)).toBeInTheDocument()
    expect(api.get).toHaveBeenCalledWith('/api/bookings/me')
  })

  it('shows an empty state', async () => {
    api.get.mockResolvedValue({ data: [] })
    render(<MyBookingsPage />)
    expect(await screen.findByText(/you have no bookings yet/i)).toBeInTheDocument()
  })

  it('shows an error when loading fails', async () => {
    api.get.mockRejectedValue({ response: { data: { detail: 'Server down' } } })
    render(<MyBookingsPage />)
    expect(await screen.findByText(/server down/i)).toBeInTheDocument()
  })

  it('offers Cancel only for confirmed bookings of upcoming events', async () => {
    api.get.mockResolvedValue({
      data: [
        booking({ id: 1 }, { name: 'Upcoming Show' }),
        booking({ id: 2, status: 'cancelled' }, { name: 'Cancelled Show' }),
        booking({ id: 3 }, { name: 'Started Show', starts_at: past }),
      ],
    })
    render(<MyBookingsPage />)
    await screen.findByText('Upcoming Show')

    expect(within(row('Upcoming Show')).getByRole('button', { name: /cancel/i })).toBeInTheDocument()
    expect(within(row('Cancelled Show')).queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument()
    expect(within(row('Started Show')).queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument()
  })

  it('cancels a booking and shows it as cancelled', async () => {
    api.get.mockResolvedValue({ data: [booking()] })
    api.post.mockResolvedValue({ data: { id: 1, status: 'cancelled' } })
    render(<MyBookingsPage />)
    await screen.findByText('Rock Night')

    await userEvent.click(within(row('Rock Night')).getByRole('button', { name: /cancel/i }))

    expect(api.post).toHaveBeenCalledWith('/api/bookings/1/cancel')
    expect(await screen.findByText(/booking cancelled/i)).toBeInTheDocument()
    expect(within(row('Rock Night')).queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument()
    expect(within(row('Rock Night')).getByText(/^cancelled$/i)).toBeInTheDocument()
  })

  it('shows the server error when cancelling fails', async () => {
    api.get.mockResolvedValue({ data: [booking()] })
    api.post.mockRejectedValue({
      response: { data: { detail: 'Cannot cancel after the event has started' } },
    })
    render(<MyBookingsPage />)
    await screen.findByText('Rock Night')

    await userEvent.click(within(row('Rock Night')).getByRole('button', { name: /cancel/i }))

    expect(await screen.findByText(/cannot cancel after the event has started/i)).toBeInTheDocument()
  })
})
