import { useEffect, useRef } from 'react';
import BookingPanel from './BookingPanel';

export default function BookingDialog({ event, onBook, onClose }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);

  return (
    <dialog ref={ref} onClose={onClose} className="w-full max-w-sm rounded-2xl p-5 text-ink shadow-xl backdrop:bg-ink/50">
      <h2 className="mb-3 text-lg font-semibold">{event.name}</h2>
      <BookingPanel event={event} onBook={onBook} />
      <button type="button" className="btn-secondary mt-3 w-full" onClick={onClose}>Close</button>
    </dialog>
  );
}
