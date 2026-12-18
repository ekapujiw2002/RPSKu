import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Eye, PencilLine, PlusCircle, Trash2, X } from 'lucide-react';

export type CrudOperation = 'create' | 'read' | 'update' | 'delete';

export interface ConfirmDialogOptions {
  operation: CrudOperation;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  detail?: string;
}

type ConfirmFn = (options: ConfirmDialogOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

interface PendingRequest {
  options: ConfirmDialogOptions;
  resolve: (confirmed: boolean) => void;
}

const OPERATION_META: Record<
  CrudOperation,
  {
    badge: string;
    badgeCls: string;
    iconBgCls: string;
    confirmCls: string;
    defaultConfirmLabel: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  create: {
    badge: 'Tambah Data (Create)',
    badgeCls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    iconBgCls: 'bg-emerald-50 text-emerald-700',
    confirmCls: 'bg-emerald-700 text-white hover:bg-emerald-800 focus:ring-emerald-700/30',
    defaultConfirmLabel: 'Ya, Tambahkan',
    Icon: PlusCircle,
  },
  read: {
    badge: 'Baca / Muat Data (Read)',
    badgeCls: 'bg-sky-50 text-sky-800 border-sky-200',
    iconBgCls: 'bg-sky-50 text-sky-700',
    confirmCls: 'bg-slate-900 text-white hover:bg-slate-800 focus:ring-slate-900/30',
    defaultConfirmLabel: 'Ya, Lanjutkan',
    Icon: Eye,
  },
  update: {
    badge: 'Perbarui Data (Update)',
    badgeCls: 'bg-amber-50 text-amber-800 border-amber-200',
    iconBgCls: 'bg-amber-50 text-amber-700',
    confirmCls: 'bg-red-800 text-white hover:bg-red-900 focus:ring-red-800/30',
    defaultConfirmLabel: 'Ya, Perbarui',
    Icon: PencilLine,
  },
  delete: {
    badge: 'Hapus Data (Delete)',
    badgeCls: 'bg-red-50 text-red-800 border-red-200',
    iconBgCls: 'bg-red-50 text-red-700',
    confirmCls: 'bg-red-700 text-white hover:bg-red-800 focus:ring-red-700/30',
    defaultConfirmLabel: 'Ya, Hapus',
    Icon: Trash2,
  },
};

export function ConfirmDialogProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<PendingRequest | null>(null);
  const pendingRef = useRef<PendingRequest | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement>(null);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  const settle = useCallback((result: boolean) => {
    const current = pendingRef.current;
    pendingRef.current = null;
    setPending(null);
    if (current) {
      current.resolve(result);
    }
  }, []);

  const confirm = useCallback<ConfirmFn>((options) => {
    if (pendingRef.current) {
      pendingRef.current.resolve(false);
    }
    return new Promise<boolean>((resolve) => {
      const req: PendingRequest = { options, resolve };
      pendingRef.current = req;
      setPending(req);
    });
  }, []);

  useEffect(() => {
    if (!pending) return;

    const timer = window.setTimeout(() => {
      if (pending.options.operation === 'delete') {
        cancelBtnRef.current?.focus();
      } else {
        confirmBtnRef.current?.focus();
      }
    }, 10);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        settle(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [pending, settle]);

  useEffect(() => {
    return () => {
      if (pendingRef.current) {
        pendingRef.current.resolve(false);
        pendingRef.current = null;
      }
    };
  }, []);

  const meta = pending ? OPERATION_META[pending.options.operation] : null;
  const Icon = meta?.Icon;

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {pending && meta && Icon && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
          onClick={() => settle(false)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby="confirm-dialog-message"
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 pt-4 pb-3">
              <div className="flex items-center gap-2.5">
                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${meta.iconBgCls}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span
                  className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold tracking-wide ${meta.badgeCls}`}
                >
                  {meta.badge}
                </span>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog konfirmasi"
                onClick={() => settle(false)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2 px-5 py-4">
              <h3
                id="confirm-dialog-title"
                className="font-display text-base font-semibold text-slate-900"
              >
                {pending.options.title}
              </h3>
              <p
                id="confirm-dialog-message"
                className="text-sm leading-relaxed text-slate-600"
              >
                {pending.options.message}
              </p>
              {pending.options.detail && (
                <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono-code text-xs text-slate-700 break-words">
                  {pending.options.detail}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-5 py-3 rounded-b-xl">
              <button
                ref={cancelBtnRef}
                type="button"
                onClick={() => settle(false)}
                className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-400/30"
              >
                {pending.options.cancelLabel ?? 'Batal'}
              </button>
              <button
                ref={confirmBtnRef}
                type="button"
                onClick={() => settle(true)}
                className={`rounded-md px-4 py-2 text-xs font-medium focus:outline-none focus:ring-2 ${meta.confirmCls}`}
              >
                {pending.options.confirmLabel ?? meta.defaultConfirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error('useConfirm must be used inside ConfirmDialogProvider');
  }
  return ctx;
}
