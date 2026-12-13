import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import BookingDialog from './BookingDialog';
import EventArt from './EventArt';
import { hasStarted, money } from '../utils/format';

const part = (date, options) => new Intl.DateTimeFormat('en-IN', options).format(new Date(date));

// Laid out like a ticket: the event on top, a perforated tear line, then the date stub and price.
export default function EventCard({ event, onBook }) {
  const [booking, setBooking] = useState(false);
  const soldOut = event.availableSeats === 0;
  const closed = (hasStarted(event) && 'Event has started') || (soldOut && 'Sold out');
  return (
    <article className="card flex flex-col overflow-hidden hover:border-indigo-400">
      <Link to={`/events/${event.id}`} className="flex flex-1 flex-col">
      <EventArt event={event} className="h-36" />
      <div className="flex-1 p-4">
        <h2 className="text-lg font-bold">{event.name}</h2>
        <p className="mt-1 flex items-center gap-1 text-sm text-slate-600"><MapPin size={14} aria-hidden /> {event.venue}</p>
        <p className="mt-1 text-sm text-slate-500">{event.category}</p>
      </div>
      <div className="relative border-t-2 border-dashed border-slate-200">
        <span aria-hidden className="absolute -left-3 -top-3 h-6 w-6 rounded-full border border-slate-200 bg-paper" />
        <span aria-hidden className="absolute -right-3 -top-3 h-6 w-6 rounded-full border border-slate-200 bg-paper" />
        <div className="flex items-center justify-between gap-3 px-5 py-3">
          <p className="flex items-center gap-2">
            <span className="text-3xl font-extrabold text-indigo-700">{part(event.eventDate, { day: 'numeric' })}</span>
            <span className="text-xs leading-tight text-slate-600">
              {part(event.eventDate, { month: 'short', year: 'numeric' })}<br />{part(event.eventDate, { hour: 'numeric', minute: '2-digit' })}
            </span>
          </p>
          <p className="text-right">
            <span className="block font-bold">{money(event.ticketPrice)}</span>
            <span className={`text-xs font-medium ${soldOut ? 'text-red-700' : 'text-emerald-700'}`}>
              {soldOut ? 'Sold out' : `${event.availableSeats} seats left`}
            </span>
          </p>
        </div>
      </div>
      </Link>
      <div className="px-5 pb-4">
        <button className="btn-primary w-full" disabled={Boolean(closed)} onClick={() => setBooking(true)}>
          {closed || 'Book'}
        </button>
      </div>
      {booking && (
        <BookingDialog event={event} onClose={() => setBooking(false)}
          onBook={async (tickets) => {
            await onBook(event.id, tickets);
            setBooking(false);
          }} />
      )}
    </article>
  );
}
