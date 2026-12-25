import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const ICONS = {
  success: {
    icon: CheckCircle2,
    classes: 'text-emerald-600 bg-emerald-50',
    border: 'border-emerald-200',
  },
  error: {
    icon: XCircle,
    classes: 'text-rose-600 bg-rose-50',
    border: 'border-rose-200',
  },
  info: {
    icon: Info,
    classes: 'text-indigo-600 bg-indigo-50',
    border: 'border-indigo-200',
  },
};

export default function ToastContainer() {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      {toasts.map((item) => {
        const config = ICONS[item.type] || ICONS.info;
        const Icon = config.icon;
        return (
          <div
            key={item.id}
            role="status"
            className={`animate-toast pointer-events-auto flex items-start gap-3 rounded-xl border ${config.border} bg-white p-4 shadow-elevated`}
          >
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${config.classes}`}>
              <Icon className="h-[18px] w-[18px]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">{item.title}</p>
              <p className="mt-0.5 text-sm text-slate-600">{item.message}</p>
            </div>
            <button
              type="button"
              onClick={() => removeToast(item.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
