import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button, IconButton } from './Button';
import { Icon, type IconName } from './Icon';
import { Portal } from './Portal';
import './dialog.css';

export type ToastTone = 'neutral' | 'positive' | 'warning' | 'danger';

export type ToastOptions = {
  title: ReactNode;
  description?: ReactNode;
  tone?: ToastTone;
  icon?: IconName;
  /** One thing to do about it: undo, view. It closes the toast. */
  action?: { label: string; onClick: () => void };
  /** How long it stays, in ms; 0 keeps it until it is closed. */
  duration?: number;
};

type Shown = ToastOptions & { id: number };

type ToastContext = {
  /** Shows a toast and returns its id. */
  toast: (options: ToastOptions) => number;
  dismiss: (id: number) => void;
};

const Context = createContext<ToastContext | null>(null);

export function useToast(): ToastContext {
  const context = useContext(Context);
  if (!context) throw new Error('useToast needs a <ToastProvider> above it');
  return context;
}

const ICONS: Record<ToastTone, IconName | null> = { neutral: null, positive: 'check-circle', warning: 'alert', danger: 'close-circle' };

export type ToastProviderProps = { children: ReactNode; /** The most toasts at once; the oldest makes way. */ max?: number };

/** Holds the short messages that confirm what someone just did. Put it once, around the app. */
export function ToastProvider({ children, max = 3 }: ToastProviderProps) {
  const [items, setItems] = useState<Shown[]>([]);
  const [held, setHeld] = useState(false);
  const serial = useRef(0);
  const dismiss = useCallback((id: number) => setItems((now) => now.filter((item) => item.id !== id)), []);
  const toast = useCallback(
    (options: ToastOptions) => {
      serial.current += 1;
      const id = serial.current;
      setItems((now) => [...now, { ...options, id }].slice(-max));
      return id;
    },
    [max],
  );
  const context = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  // The region that held the pointer is gone with its last toast and sends no leave event.
  useEffect(() => {
    if (!items.length) setHeld(false);
  }, [items.length]);

  return (
    <Context.Provider value={context}>
      {children}
      <Portal>
        <div
          className="ui-toasts"
          role="region"
          aria-label="Notifications"
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
        >
          {items.map((item) => (
            <Toast key={item.id} item={item} held={held} onClose={() => dismiss(item.id)} />
          ))}
        </div>
      </Portal>
    </Context.Provider>
  );
}

function Toast({ item, held, onClose }: { item: Shown; held: boolean; onClose: () => void }) {
  const { title, description, tone = 'neutral', icon = ICONS[tone], action, duration = 5000 } = item;
  const left = useRef(duration);
  const close = useRef(onClose);
  close.current = onClose;

  // The clock stops while the pointer or the focus is on the toasts, and goes on where it was.
  useEffect(() => {
    if (held || duration <= 0) return undefined;
    const start = Date.now();
    const timer = setTimeout(() => close.current(), left.current);
    return () => {
      clearTimeout(timer);
      left.current = Math.max(0, left.current - (Date.now() - start));
    };
  }, [held, duration]);

  return (
    <div className="ui-toast" data-tone={tone} role={tone === 'danger' ? 'alert' : 'status'}>
      {icon ? <Icon name={icon} /> : null}
      <div className="ui-toast-text">
        <div className="ui-toast-title">{title}</div>
        {description ? <div className="ui-toast-description">{description}</div> : null}
      </div>
      {action ? (
        <Button
          className="ui-toast-action"
          size="sm"
          variant="ghost"
          onClick={() => {
            action.onClick();
            onClose();
          }}
        >
          {action.label}
        </Button>
      ) : null}
      <IconButton className="ui-toast-close" size="sm" icon="close" label="Dismiss" onClick={onClose} />
    </div>
  );
}
