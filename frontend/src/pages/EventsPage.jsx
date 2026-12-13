import { useState } from 'react';
import { Search } from 'lucide-react';
import EventCard from '../components/EventCard';
import Pagination from '../components/Pagination';
import { Empty, ErrorState, Loading } from '../components/States';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import useLoad from '../services/useLoad';
import { CATEGORIES } from '../utils/format';

const NO_FILTERS = { name: '', venue: '', category: '', dateFrom: '', dateTo: '', minPrice: '', maxPrice: '' };

// Date inputs give a day; the API expects the moments that day starts and ends locally.
const toParams = ({ dateFrom, dateTo, ...rest }) => ({
  ...rest,
  dateFrom: dateFrom && new Date(`${dateFrom}T00:00:00`).toISOString(),
  dateTo: dateTo && new Date(`${dateTo}T23:59:59`).toISOString(),
});

export default function EventsPage() {
  const [draft, setDraft] = useState(NO_FILTERS);
  const [applied, setApplied] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const toast = useToast();
  const filtered = Object.values(applied).some(Boolean);

  const { loading, data, error, reload } = useLoad(
    () => (filtered ? api.searchEvents({ ...toParams(applied), page }) : api.events({ page })),
    [applied, page],
  );

  // A failure is shown inside the dialog; the list is refreshed either way.
  const book = async (id, tickets) => {
    try {
      await api.book(id, tickets);
      toast('Tickets booked');
    } finally {
      reload();
    }
  };

  const input = (name, label, props) => (
    <label className="text-sm font-medium">
      {label}
      <input className="field" value={draft[name]} onChange={(e) => setDraft({ ...draft, [name]: e.target.value })} {...props} />
    </label>
  );

  const apply = (filters) => {
    setDraft(filters);
    setApplied(filters);
    setPage(1);
  };

  return (
    <>
      <h1 className="text-3xl font-extrabold">Upcoming events</h1>
      <form className="card mt-5 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={(e) => { e.preventDefault(); apply(draft); }}>
        {input('name', 'Event name')}
        {input('venue', 'Venue')}
        <label className="text-sm font-medium">
          Category
          <select className="field" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        {input('dateFrom', 'From date', { type: 'date' })}
        {input('dateTo', 'To date', { type: 'date' })}
        {input('minPrice', 'Minimum price', { type: 'number', min: 0 })}
        {input('maxPrice', 'Maximum price', { type: 'number', min: 0 })}
        <div className="flex items-end gap-2">
          <button className="btn-primary flex-1"><Search size={16} aria-hidden /> Search</button>
          <button type="button" className="btn-secondary" onClick={() => apply(NO_FILTERS)}>Clear</button>
        </div>
      </form>

      <section className="mt-6" aria-busy={loading}>
        {loading && !data ? <Loading />
          : error ? <ErrorState message={error} onRetry={reload} />
          : data.events.length === 0 ? (
            <Empty title="No events found">{filtered ? 'Try widening or clearing your filters.' : 'New events will appear here.'}</Empty>
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {data.events.map((event) => <EventCard key={event.id} event={event} onBook={book} />)}
              </div>
              <Pagination {...data.pagination} onChange={setPage} />
            </>
          )}
      </section>
    </>
  );
}
