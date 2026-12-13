import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BookingCard from '../components/BookingCard';

const booking = (change = {}) => ({
  id: 7, tickets: 2, totalPrice: 500, status: 'CONFIRMED', bookingDate: new Date().toISOString(),
  event: { id: 1, name: 'Tech Summit', venue: 'Chennai', eventDate: new Date(Date.now() + 86400000).toISOString() },
  ...change,
});

beforeAll(() => {
  // jsdom does not implement the native dialog methods.
  HTMLDialogElement.prototype.showModal = function showModal() { this.open = true; };
  HTMLDialogElement.prototype.close = function close() { this.open = false; };
});

test('asks for confirmation before cancelling', async () => {
  const onCancel = jest.fn().mockResolvedValue();
  render(<BookingCard booking={booking()} onCancel={onCancel} />);

  await userEvent.click(screen.getByRole('button', { name: 'Cancel booking' }));
  expect(onCancel).not.toHaveBeenCalled();

  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel booking' }));
  expect(onCancel).toHaveBeenCalledWith(7);
});

test.each([
  ['cancelled', { status: 'CANCELLED' }],
  ['past', { event: { ...booking().event, eventDate: new Date(Date.now() - 1000).toISOString() } }],
])('offers no cancellation for a %s booking', (_label, change) => {
  render(<BookingCard booking={booking(change)} onCancel={jest.fn()} />);

  expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
});
