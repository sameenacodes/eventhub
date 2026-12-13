import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import EventCard from '../components/EventCard';

const event = (change = {}) => ({
  id: 1, name: 'Tech Summit', venue: 'Chennai', category: 'Technology', ticketPrice: 250,
  availableSeats: 5, eventDate: new Date(Date.now() + 86400000).toISOString(), ...change,
});
const show = (props) =>
  render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><EventCard {...props} /></MemoryRouter>);

beforeAll(() => {
  // jsdom does not implement the native dialog methods.
  HTMLDialogElement.prototype.showModal = function showModal() { this.open = true; };
});

test('lets the user choose a quantity and book from the card', async () => {
  const onBook = jest.fn().mockResolvedValue();
  show({ event: event(), onBook });

  await userEvent.click(screen.getByRole('button', { name: 'Book' }));
  const dialog = within(screen.getByRole('dialog'));
  await userEvent.clear(dialog.getByLabelText('Number of tickets'));
  await userEvent.type(dialog.getByLabelText('Number of tickets'), '2');
  await userEvent.click(dialog.getByRole('button', { name: 'Book tickets' }));

  expect(onBook).toHaveBeenCalledWith(1, 2);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test.each([
  ['sold out', { availableSeats: 0 }, 'Sold out'],
  ['already started', { eventDate: new Date(Date.now() - 1000).toISOString() }, 'Event has started'],
])('disables the button when the event is %s', (_label, change, text) => {
  show({ event: event(change), onBook: jest.fn() });

  expect(screen.getByRole('button', { name: text })).toBeDisabled();
});
