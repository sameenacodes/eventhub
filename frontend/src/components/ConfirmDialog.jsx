import { useEffect, useRef } from 'react';

export default function ConfirmDialog({ title, confirmLabel, busy, danger = true, onConfirm, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);

  return (
    <dialog ref={ref} onClose={onClose} className="w-full max-w-sm rounded-2xl p-6 text-ink shadow-xl backdrop:bg-ink/50">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-2 text-sm text-slate-600">{children}</div>
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" className="btn-secondary" onClick={onClose}>Keep it</button>
        <button type="button" className={danger ? 'btn-danger' : 'btn-primary'} disabled={busy} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
