import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...', fullHeight = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 text-slate-500 ${
        fullHeight ? 'min-h-[320px]' : 'py-12'
      }`}
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
