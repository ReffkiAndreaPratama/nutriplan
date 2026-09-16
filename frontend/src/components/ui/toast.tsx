import * as React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ToastVariant = 'success' | 'error' | 'info' | 'destructive';

export interface ToastData {
  id: number;
  title?: string;
  description?: string;
  variant: ToastVariant;
}

export interface ToastOptions {
  title?: string;
  description?: string;
  variant?: ToastVariant;
}

type Listener = (toasts: ToastData[]) => void;

let toasts: ToastData[] = [];
let nextId = 1;
const listeners = new Set<Listener>();
const timers = new Map<number, ReturnType<typeof setTimeout>>();

const AUTO_DISMISS_MS = 4000;

function emit() {
  const snapshot = [...toasts];
  listeners.forEach((listener) => listener(snapshot));
}

function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  const timer = timers.get(id);
  if (timer) clearTimeout(timer);
  timers.delete(id);
  emit();
}

export function toast({ title, description, variant = 'info' }: ToastOptions) {
  const id = nextId++;
  toasts = [...toasts, { id, title, description, variant }];
  timers.set(
    id,
    setTimeout(() => dismiss(id), AUTO_DISMISS_MS)
  );
  emit();
}

export { dismiss as dismissToast };

const variantIcons = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
  destructive: AlertCircle,
} as const;

const variantColors = {
  success: 'text-emerald-500',
  error: 'text-destructive',
  info: 'text-primary',
  destructive: 'text-destructive',
} as const;

interface ToastItemProps {
  data: ToastData;
  onClose: () => void;
}

function ToastItem({ data, onClose }: ToastItemProps) {
  const Icon = variantIcons[data.variant];

  return (
    <div className="pointer-events-auto flex items-start gap-3 rounded-lg border bg-card p-4 shadow-lg animate-toast-in">
      <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', variantColors[data.variant])} />
      <div className="min-w-0 flex-1">
        {data.title ? (
          <p className="text-sm font-medium leading-tight">{data.title}</p>
        ) : null}
        {data.description ? (
          <p className="mt-0.5 text-sm text-muted-foreground">{data.description}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onClose}
        className="shrink-0 rounded-md p-0.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function Toaster() {
  const [items, setItems] = React.useState<ToastData[]>(toasts);

  React.useEffect(() => {
    const listener: Listener = (next) => setItems(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[100] flex w-full max-w-sm flex-col gap-2">
      {items.map((item) => (
        <ToastItem key={item.id} data={item} onClose={() => dismiss(item.id)} />
      ))}
    </div>
  );
}