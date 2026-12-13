import { useState } from 'react';
import { hasStarted, money } from '../utils/format';

export default function BookingPanel({ event, onBook }) {
  const [quantity, setQuantity] = useState('1');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const tickets = Number(quantity);
  const closed = (hasStarted(event) && 'Event has started') || (event.availableSeats === 0 && 'Sold out');
  const problem =
    !closed && (!Number.isInteger(tickets) || tickets < 1
      ? 'Enter a whole number of at least 1.'
      : tickets > event.availableSeats && `Only ${event.availableSeats} seat(s) left.`);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onBook(tickets);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="card space-y-4 p-6">
      <p className="text-2xl font-bold">{money(event.ticketPrice)} <span className="text-sm font-normal text-slate-500">per ticket</span></p>
      <p className="text-sm text-slate-600">{event.availableSeats} seat(s) available</p>
      {!closed && (
        <>
          <label className="block text-sm font-medium">
            Number of tickets
            <input className="field" type="number" min="1" max={event.availableSeats} step="1" value={quantity}
              onChange={(e) => { setQuantity(e.target.value); setError(''); }} />
          </label>
          <p className="flex justify-between border-t border-dashed pt-4 font-semibold">
            Total <span data-testid="total">{money(problem ? 0 : tickets * event.ticketPrice)}</span>
          </p>
        </>
      )}
      {(problem || error) && <p role="alert" className="text-sm text-red-700">{problem || error}</p>}
      <button className="btn-primary w-full" disabled={Boolean(closed || problem || busy)}>
        {closed || (busy ? 'Booking…' : 'Book tickets')}
      </button>
    </form>
  );
}
