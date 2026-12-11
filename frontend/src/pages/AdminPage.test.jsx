import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import AdminPage from './AdminPage'
import { api } from '../services/api'

vi.mock('../services/api', async (importOriginal) => {
  const real = await importOriginal()
  return {
    ...real,
    api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
  }
})

function makeEvent(overrides = {}) {
  return {
    id: 10,
    event_code: 'ROCK',
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'concert',
    starts_at: '2027-03-01T12:00:00Z',
    price: '900.00',
    total_seats: 100,
    available_seats: 50,
    ...overrides,
  }
}

function row(name) {
  return screen.getByText(name).closest('[data-testid="admin-event-row"]')
}

beforeEach(() => {
  api.get.mockReset()
  api.post.mockReset()
  api.put.mockReset()
  api.delete.mockReset()
})

describe('AdminPage', () => {
  it('shows loading, then the events', async () => {
    api.get.mockResolvedValue({ data: [makeEvent()] })
    render(<AdminPage />)
    expect(screen.getByText(/loading/i)).toBeInTheDocument()
    expect(await screen.findByText('Rock Night')).toBeInTheDocument()
    expect(api.get).toHaveBeenCalledWith('/api/events')
  })

  it('shows an empty state and a load error', async () => {
    api.get.mockResolvedValueOnce({ data: [] })
    const { unmount } = render(<AdminPage />)
    expect(await screen.findByText(/no events yet/i)).toBeInTheDocument()
    unmount()

    api.get.mockRejectedValueOnce({ response: { data: { detail: 'Server down' } } })
    render(<AdminPage />)
    expect(await screen.findByText(/server down/i)).toBeInTheDocument()
  })

  it('creates an event with a timezone-aware start time', async () => {
    api.get.mockResolvedValue({ data: [] })
    api.post.mockResolvedValue({
      data: makeEvent({ id: 11, event_code: 'GIG', name: 'New Gig', total_seats: 50, available_seats: 50 }),
    })
    render(<AdminPage />)
    await screen.findByText(/no events yet/i)

    await userEvent.type(screen.getByLabelText(/event code/i), 'GIG')
    await userEvent.type(screen.getByLabelText(/^name/i), 'New Gig')
    await userEvent.type(screen.getByLabelText(/venue/i), 'City Arena')
    await userEvent.type(screen.getByLabelText(/category/i), 'concert')
    fireEvent.change(screen.getByLabelText(/date and time/i), {
      target: { value: '2027-03-01T12:00' },
    })
    await userEvent.type(screen.getByLabelText(/price/i), '500')
    await userEvent.type(screen.getByLabelText(/total seats/i), '50')
    await userEvent.click(screen.getByRole('button', { name: /create event/i }))

    expect(api.post).toHaveBeenCalledWith('/api/events', {
      event_code: 'GIG',
      name: 'New Gig',
      venue: 'City Arena',
      category: 'concert',
      starts_at: new Date('2027-03-01T12:00').toISOString(),
      price: '500',
      total_seats: 50,
    })
    expect(await screen.findByText(/event created/i)).toBeInTheDocument()
    expect(screen.getByText('New Gig')).toBeInTheDocument()
  })

  it('shows the server error when the event code already exists', async () => {
    api.get.mockResolvedValue({ data: [] })
    api.post.mockRejectedValue({ response: { data: { detail: 'Event code already exists' } } })
    render(<AdminPage />)
    await screen.findByText(/no events yet/i)

    await userEvent.type(screen.getByLabelText(/event code/i), 'GIG')
    await userEvent.type(screen.getByLabelText(/^name/i), 'New Gig')
    await userEvent.type(screen.getByLabelText(/venue/i), 'City Arena')
    await userEvent.type(screen.getByLabelText(/category/i), 'concert')
    fireEvent.change(screen.getByLabelText(/date and time/i), {
      target: { value: '2027-03-01T12:00' },
    })
    await userEvent.type(screen.getByLabelText(/price/i), '500')
    await userEvent.type(screen.getByLabelText(/total seats/i), '50')
    await userEvent.click(screen.getByRole('button', { name: /create event/i }))

    expect(await screen.findByText(/event code already exists/i)).toBeInTheDocument()
  })

  it('edits an event without sending seat fields', async () => {
    api.get.mockResolvedValue({ data: [makeEvent()] })
    api.put.mockResolvedValue({ data: makeEvent({ name: 'Rock Night Reloaded' }) })
    render(<AdminPage />)
    await screen.findByText('Rock Night')

    await userEvent.click(within(row('Rock Night')).getByRole('button', { name: /edit/i }))
    const nameInput = screen.getByLabelText(/^name/i)
    expect(nameInput).toHaveValue('Rock Night')
    expect(screen.queryByLabelText(/total seats/i)).not.toBeInTheDocument()

    await userEvent.clear(nameInput)
    await userEvent.type(nameInput, 'Rock Night Reloaded')
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }))

    expect(api.put).toHaveBeenCalledWith('/api/events/10', {
      event_code: 'ROCK',
      name: 'Rock Night Reloaded',
      venue: 'City Arena',
      category: 'concert',
      starts_at: '2027-03-01T12:00:00.000Z',
      price: '900.00',
    })
    expect(await screen.findByText(/event updated/i)).toBeInTheDocument()
    expect(screen.getByText('Rock Night Reloaded')).toBeInTheDocument()
  })

  it('deletes an event and removes it from the list', async () => {
    api.get.mockResolvedValue({ data: [makeEvent()] })
    api.delete.mockResolvedValue({ data: '' })
    render(<AdminPage />)
    await screen.findByText('Rock Night')

    await userEvent.click(within(row('Rock Night')).getByRole('button', { name: /delete/i }))

    expect(api.delete).toHaveBeenCalledWith('/api/events/10')
    expect(await screen.findByText(/event deleted/i)).toBeInTheDocument()
    expect(screen.queryByText('Rock Night')).not.toBeInTheDocument()
  })

  it('keeps the event and shows the error when it has bookings', async () => {
    api.get.mockResolvedValue({ data: [makeEvent()] })
    api.delete.mockRejectedValue({
      response: { data: { detail: 'Cannot delete an event that has bookings' } },
    })
    render(<AdminPage />)
    await screen.findByText('Rock Night')

    await userEvent.click(within(row('Rock Night')).getByRole('button', { name: /delete/i }))

    expect(await screen.findByText(/cannot delete an event that has bookings/i)).toBeInTheDocument()
    expect(screen.getByText('Rock Night')).toBeInTheDocument()
  })

  it('adds seats and shows the new totals', async () => {
    api.get.mockResolvedValue({ data: [makeEvent()] })
    api.post.mockResolvedValue({ data: makeEvent({ total_seats: 120, available_seats: 70 }) })
    render(<AdminPage />)
    await screen.findByText('Rock Night')
    expect(within(row('Rock Night')).getByText(/50 of 100 seats available/i)).toBeInTheDocument()

    await userEvent.type(within(row('Rock Night')).getByLabelText(/seats to add/i), '20')
    await userEvent.click(within(row('Rock Night')).getByRole('button', { name: /add seats/i }))

    expect(api.post).toHaveBeenCalledWith('/api/events/10/add-seats', { seats: 20 })
    expect(await screen.findByText(/70 of 120 seats available/i)).toBeInTheDocument()
  })
})
