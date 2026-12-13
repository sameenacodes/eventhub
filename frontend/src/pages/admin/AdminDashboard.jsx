import { Link } from 'react-router-dom';
import { ErrorState, Loading } from '../../components/States';
import { fetchAllEvents } from '../../services/allEvents';
import useLoad from '../../services/useLoad';
import { hasStarted } from '../../utils/format';

export default function AdminDashboard() {
  const { loading, data, error, reload } = useLoad(fetchAllEvents, []);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading) return <Loading />;

  const upcoming = data.filter((e) => !hasStarted(e));
  const stats = [
    ['Upcoming events', upcoming.length],
    ['All events', data.length],
    ['Seats booked', data.reduce((sum, e) => sum + e.totalSeats - e.availableSeats, 0)],
    ['Sold out upcoming', upcoming.filter((e) => e.availableSeats === 0).length],
  ];

  return (
    <>
      <h1 className="text-3xl font-extrabold">Dashboard</h1>
      <dl className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="card p-5">
            <dt className="text-sm text-slate-600">{label}</dt>
            <dd className="mt-1 text-3xl font-extrabold text-indigo-700">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex gap-3">
        <Link className="btn-primary" to="/admin/events/new">Add event</Link>
        <Link className="btn-secondary" to="/admin/events">Manage events</Link>
      </div>
    </>
  );
}
