import { useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmDialog from './ConfirmDialog';
import { dateTime, hasStarted, money } from '../utils/format';

export default function BookingCard({ booking, onCancel }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const { event } = booking;
  const confirmed = booking.status === 'CONFIRMED';

  const cancel = async () => {
    setBusy(true);
    try {
      await onCancel(booking.id);
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <article className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="text-lg font-semibold">{event.name}</h2>
        <p className="text-sm text-slate-600">{dateTime(event.eventDate)} at {event.venue}</p>
        <p className="mt-2 text-sm">
          {booking.tickets} ticket(s), <strong>{money(booking.totalPrice)}</strong>
        </p>
        <p className="text-xs text-slate-500">Booking #{booking.id}, made {dateTime(booking.bookingDate)}</p>
      </div>
      <div className="flex items-center gap-3">
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${confirmed ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
          {confirmed ? 'Confirmed' : 'Cancelled'}
        </span>
        {confirmed && !hasStarted(event) && (
          <button className="btn-secondary" onClick={() => setConfirming(true)}>Cancel booking</button>
        )}
      </div>
      {confirming && (
        <ConfirmDialog title="Cancel this booking?" confirmLabel="Cancel booking" busy={busy}
          onConfirm={cancel} onClose={() => setConfirming(false)}>
          Your {booking.tickets} seat(s) for {event.name} will be released.
        </ConfirmDialog>
      )}
    </article>
  );
}
