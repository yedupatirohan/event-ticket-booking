import { render, screen, within } from '@testing-library/react'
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

beforeEach(() => {
  api.get.mockReset()
  api.delete.mockReset()
})

describe('AdminPage delete message', () => {
  it('names the event in the error when it has bookings (409)', async () => {
    api.get.mockResolvedValue({
      data: [makeEvent(), makeEvent({ id: 11, event_code: 'JAZZ', name: 'Jazz Evening' })],
    })
    api.delete.mockRejectedValue({
      response: { status: 409, data: { detail: 'Cannot delete an event that has bookings' } },
    })
    render(<AdminPage />)
    await screen.findByText('Jazz Evening')

    const row = screen.getByText('Jazz Evening').closest('[data-testid="admin-event-row"]')
    await userEvent.click(within(row).getByRole('button', { name: /delete/i }))

    expect(
      await screen.findByText(/cannot delete "jazz evening" because it has bookings/i),
    ).toBeInTheDocument()
    expect(screen.getByText('Jazz Evening')).toBeInTheDocument()
  })
})
