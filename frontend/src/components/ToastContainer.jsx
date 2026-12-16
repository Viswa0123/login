import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast } from '../hooks/useToast';

const STYLES = {
  success: {
    border: 'border-l-4 border-l-emerald-500',
    iconClass: 'text-emerald-600',
    Icon: CheckCircle2,
  },
  error: {
    border: 'border-l-4 border-l-red-500',
    iconClass: 'text-red-600',
    Icon: AlertCircle,
  },
  info: {
    border: 'border-l-4 border-l-blue-600',
    iconClass: 'text-blue-600',
    Icon: Info,
  },
};

function ToastContainer() {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0">
      {toasts.map((toast) => {
        const cfg = STYLES[toast.type] || STYLES.info;
        const Icon = cfg.Icon;
        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-lg ${cfg.border}`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${cfg.iconClass}`} />
            <p className="flex-1 text-sm font-medium text-slate-800">{toast.message}</p>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Close notification"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export default ToastContainer;
