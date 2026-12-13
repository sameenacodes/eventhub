import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarDays, CheckCircle2, MapPin } from 'lucide-react';
import BookingPanel from '../components/BookingPanel';
import EventArt from '../components/EventArt';
import { ErrorState, Loading } from '../components/States';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import useLoad from '../services/useLoad';
import { dateTime, money } from '../utils/format';

export default function EventDetailsPage() {
  const { id } = useParams();
  const toast = useToast();
  const [confirmation, setConfirmation] = useState(null);
  const { loading, data, error, reload } = useLoad(() => api.event(id), [id]);

  const book = async (tickets) => {
    try {
      const { booking } = await api.book(id, tickets);
      setConfirmation(booking);
      toast('Tickets booked');
    } finally {
      // Seat numbers may have changed, whether or not this booking succeeded.
      reload();
    }
  };

  if (error) return <ErrorState message={error} onRetry={reload} />;
  // Keep the page in place during a refresh so the form does not reset.
  if (loading && data?.event.id !== Number(id)) return <Loading />;
  const { event } = data;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <article className="card overflow-hidden">
        <EventArt event={event} className="h-56" />
        <div className="p-6">
          <p className="text-sm font-medium text-indigo-700">{event.category}</p>
          <h1 className="mt-1 text-3xl font-extrabold">{event.name}</h1>
          <p className="mt-4 flex items-center gap-2"><CalendarDays size={18} aria-hidden /> {dateTime(event.eventDate)}</p>
          <p className="mt-2 flex items-center gap-2"><MapPin size={18} aria-hidden /> {event.venue}</p>
          <p className="mt-5 max-w-prose whitespace-pre-line text-slate-700">{event.description}</p>
          <p className="mt-5 text-xs text-slate-500">Event code {event.eventCode}</p>
        </div>
      </article>
      <aside className="space-y-4">
        {confirmation && (
          <section role="status" className="rounded-2xl border border-emerald-300 bg-emerald-50 p-5">
            <h2 className="flex items-center gap-2 font-semibold text-emerald-900"><CheckCircle2 aria-hidden /> Booking confirmed</h2>
            <p className="mt-2 text-sm">Booking #{confirmation.id}: {confirmation.tickets} ticket(s) for {money(confirmation.totalPrice)}, made {dateTime(confirmation.bookingDate)}.</p>
            <Link className="mt-3 inline-block text-sm font-semibold text-indigo-700 underline" to="/bookings">View my bookings</Link>
          </section>
        )}
        <BookingPanel event={event} onBook={book} />
      </aside>
    </div>
  );
}
