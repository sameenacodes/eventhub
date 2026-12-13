import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorState, Loading } from '../../components/States';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import useLoad from '../../services/useLoad';
import { CATEGORIES } from '../../utils/format';

const EMPTY = { eventCode: '', name: '', description: '', venue: '', category: CATEGORIES[0], eventDate: '', ticketPrice: '', totalSeats: '', imageUrl: '' };

// <input type="datetime-local"> works in local time without a timezone suffix.
const toLocalInput = (iso) => {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

function Form({ id, initial }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const field = (name, label, props = {}) => {
    const Tag = props.as || 'input';
    const { as, wide, ...rest } = props;
    return (
      <label className={`text-sm font-medium ${wide ? 'sm:col-span-2' : ''}`}>
        {label}
        <Tag className="field" value={form[name]} required onChange={(e) => setForm({ ...form, [name]: e.target.value })} {...rest} />
      </label>
    );
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { totalSeats, ...details } = form;
    const body = { ...details, eventDate: new Date(form.eventDate).toISOString(), ticketPrice: Number(form.ticketPrice) };
    try {
      await (id ? api.updateEvent(id, body) : api.createEvent({ ...body, totalSeats: Number(totalSeats) }));
      toast(id ? 'Event saved' : 'Event created');
      navigate('/admin/events');
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  };

  // Keeps a category that was created outside this list selectable.
  const categories = [...new Set([...CATEGORIES, form.category])];

  return (
    <form onSubmit={submit} className="card grid max-w-3xl gap-4 p-6 sm:grid-cols-2">
      {field('name', 'Event name', { maxLength: 150 })}
      {field('eventCode', 'Event code', { maxLength: 30 })}
      {field('venue', 'Venue', { maxLength: 150 })}
      <label className="text-sm font-medium">Category
        <select className="field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      {field('eventDate', 'Date and time', { type: 'datetime-local' })}
      {field('ticketPrice', 'Ticket price (₹)', { type: 'number', min: 0, step: '0.01' })}
      {!id && field('totalSeats', 'Total seats', { type: 'number', min: 1, step: 1 })}
      {field('imageUrl', 'Image URL (optional)', { type: 'url', required: false })}
      {field('description', 'Description', { as: 'textarea', rows: 4, wide: true, maxLength: 2000 })}
      {error && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{error}</p>}
      <div className="flex gap-3 sm:col-span-2">
        <button className="btn-primary" disabled={busy}>{id ? 'Save changes' : 'Create event'}</button>
        <Link className="btn-secondary" to="/admin/events">Discard</Link>
      </div>
    </form>
  );
}

export default function EventForm() {
  const { id } = useParams();
  const { loading, data, error } = useLoad(() => (id ? api.event(id) : Promise.resolve(null)), [id]);
  if (error) return <ErrorState message={error} />;
  if (loading) return <Loading />;

  const initial = data
    ? Object.fromEntries(Object.keys(EMPTY).map((key) => [key, data.event[key] ?? '']))
    : EMPTY;
  if (data) initial.eventDate = toLocalInput(data.event.eventDate);

  return (
    <>
      <h1 className="mb-5 text-3xl font-extrabold">{id ? 'Edit event' : 'Add event'}</h1>
      <Form key={id || 'new'} id={id} initial={initial} />
    </>
  );
}
