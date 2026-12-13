export const Loading = () => (
  <div role="status" className="flex justify-center py-16">
    <span className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600 motion-reduce:animate-none" />
    <span className="sr-only">Loading</span>
  </div>
);

export const ErrorState = ({ message, onRetry }) => (
  <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-800">
    <p>{message}</p>
    {onRetry && <button className="btn-secondary mt-4" onClick={onRetry}>Try again</button>}
  </div>
);

export const Empty = ({ title, children }) => (
  <div className="rounded-xl border-2 border-dashed border-slate-300 p-10 text-center">
    <h2 className="text-lg font-semibold">{title}</h2>
    <div className="mt-2 text-slate-600">{children}</div>
  </div>
);
