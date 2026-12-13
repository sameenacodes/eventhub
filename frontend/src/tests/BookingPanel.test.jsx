import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BookingPanel from '../components/BookingPanel';

const event = {
  id: 1, ticketPrice: 250, availableSeats: 5,
  eventDate: new Date(Date.now() + 86400000).toISOString(),
};
const bookButton = () => screen.getByRole('button', { name: /book|sold out|started/i });
const quantity = () => screen.getByLabelText('Number of tickets');

test('shows the total for the chosen quantity and books it', async () => {
  const onBook = jest.fn().mockResolvedValue();
  render(<BookingPanel event={event} onBook={onBook} />);

  await userEvent.clear(quantity());
  await userEvent.type(quantity(), '3');
  expect(screen.getByTestId('total')).toHaveTextContent('₹750');

  await userEvent.click(bookButton());
  expect(onBook).toHaveBeenCalledWith(3);
});

test.each(['0', '6', '1.5', ''])('blocks a quantity of "%s"', async (value) => {
  render(<BookingPanel event={event} onBook={jest.fn()} />);

  await userEvent.clear(quantity());
  if (value) await userEvent.type(quantity(), value);

  expect(bookButton()).toBeDisabled();
  expect(screen.getByRole('alert')).toBeInTheDocument();
});

test.each([
  ['sold out', { availableSeats: 0 }, 'Sold out'],
  ['already started', { eventDate: new Date(Date.now() - 1000).toISOString() }, 'Event has started'],
])('disables booking when the event is %s', (_label, change, text) => {
  render(<BookingPanel event={{ ...event, ...change }} onBook={jest.fn()} />);

  expect(screen.getByRole('button', { name: text })).toBeDisabled();
});

test('shows the reason when the server rejects the booking', async () => {
  const onBook = jest.fn().mockRejectedValue(new Error('Only 1 seat(s) left'));
  render(<BookingPanel event={event} onBook={onBook} />);

  await userEvent.click(bookButton());

  expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat(s) left');
});
