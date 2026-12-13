import { useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog';
import Pagination from '../../components/Pagination';
import { Empty, ErrorState, Loading } from '../../components/States';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import useLoad from '../../services/useLoad';
import { dateTime, money } from '../../utils/format';

export default function ManageEvents() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null); // { type: 'delete' | 'seats', event }
  const [seats, setSeats] = useState('10');
  const [busy, setBusy] = useState(false);
  const { loading, data, error, reload } = useLoad(() => api.events({ includePast: true, limit: 10, page }), [page]);

  const close = () => setDialog(null);
  const run = async (action, message) => {
    setBusy(true);
    try {
      await action();
      toast(message);
      // Deleting the last row on a page would otherwise leave it empty.
      if (dialog.type === 'delete' && data.events.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (failure) {
      toast(failure.message, 'error');
    } finally {
      setBusy(false);
      close();
    }
  };

  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Manage events</h1>
        <Link className="btn-primary" to="/admin/events/new">Add event</Link>
      </div>
      {error ? <ErrorState message={error} onRetry={reload} />
        : loading && !data ? <Loading />
        : data.events.length === 0 ? <Empty title="No events yet">Add your first event to start selling tickets.</Empty>
        : (
          <>
            <ul className="space-y-3">
              {data.events.map((event) => (
                <li key={event.id} className="card flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="font-semibold">{event.name} <span className="text-sm font-normal text-slate-500">{event.eventCode}</span></p>
                    <p className="text-sm text-slate-600">{dateTime(event.eventDate)} at {event.venue}</p>
                    <p className="text-sm">{money(event.ticketPrice)}, {event.availableSeats} of {event.totalSeats} seats available</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link className="btn-secondary" to={`/admin/events/${event.id}/edit`}>Edit</Link>
                    <button className="btn-secondary" onClick={() => { setSeats('10'); setDialog({ type: 'seats', event }); }}>Add seats</button>
                    <button className="btn-danger" onClick={() => setDialog({ type: 'delete', event })}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
            <Pagination {...data.pagination} onChange={setPage} />
          </>
        )}

      {dialog?.type === 'delete' && (
        <ConfirmDialog title="Delete this event?" confirmLabel="Delete event" busy={busy} onClose={close}
          onConfirm={() => run(() => api.deleteEvent(dialog.event.id), 'Event deleted')}>
          {dialog.event.name} will be removed permanently. Events with bookings cannot be deleted.
        </ConfirmDialog>
      )}
      {dialog?.type === 'seats' && (
        <ConfirmDialog title={`Add seats to ${dialog.event.name}`} confirmLabel="Add seats" danger={false} onClose={close}
          busy={busy || !Number.isInteger(Number(seats)) || Number(seats) < 1}
          onConfirm={() => run(() => api.addSeats(dialog.event.id, Number(seats)), 'Seats added')}>
          <label className="block font-medium">Seats to add
            <input className="field" type="number" min="1" step="1" value={seats} onChange={(e) => setSeats(e.target.value)} />
          </label>
        </ConfirmDialog>
      )}
    </>
  );
}
