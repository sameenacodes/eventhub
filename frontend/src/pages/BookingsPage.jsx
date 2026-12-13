import { Link } from 'react-router-dom';
import BookingCard from '../components/BookingCard';
import { Empty, ErrorState, Loading } from '../components/States';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import useLoad from '../services/useLoad';

export default function BookingsPage() {
  const toast = useToast();
  const { loading, data, error, reload } = useLoad(api.myBookings, []);

  const cancel = async (id) => {
    try {
      await api.cancelBooking(id);
      toast('Booking cancelled');
    } catch (failure) {
      toast(failure.message, 'error');
    }
    reload();
  };

  return (
    <>
      <h1 className="mb-5 text-3xl font-extrabold">My bookings</h1>
      {error ? <ErrorState message={error} onRetry={reload} />
        : loading && !data ? <Loading />
        : data.bookings.length === 0 ? (
          <Empty title="You have no bookings yet"><Link className="font-semibold text-indigo-700 underline" to="/">Browse upcoming events</Link></Empty>
        ) : (
          <div className="space-y-3">
            {data.bookings.map((booking) => <BookingCard key={booking.id} booking={booking} onCancel={cancel} />)}
          </div>
        )}
    </>
  );
}
