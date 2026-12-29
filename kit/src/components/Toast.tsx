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

export type ToastProviderProps = { children: ReactNode; /** The most toasts at once; the oldest makes way, but not while the pointer or the focus is on the toasts. */ max?: number };

/** Holds the short messages that confirm what someone just did. Put it once, around the app. */
export function ToastProvider({ children, max = 3 }: ToastProviderProps) {
  const [items, setItems] = useState<Shown[]>([]);
  const [held, setHeld] = useState(false);
  const heldRef = useRef(false);
  const point = useRef<{ x: number; y: number } | null>(null);
  const region = useRef<HTMLDivElement>(null);
  const serial = useRef(0);
  const hold = (next: boolean) => {
    heldRef.current = next;
    setHeld(next);
  };
  const dismiss = useCallback((id: number) => setItems((now) => now.filter((item) => item.id !== id)), []);
  const toast = useCallback(
    (options: ToastOptions) => {
      serial.current += 1;
      const id = serial.current;
      setItems((now) => {
        const next = [...now, { ...options, id }];
        return heldRef.current ? next : next.slice(-max);
      });
      return id;
    },
    [max],
  );
  const context = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  // Once the hold ends, trim what piled up while it lasted.
  useEffect(() => {
    if (held) return;
    setItems((now) => (now.length > max ? now.slice(-max) : now));
  }, [held, max]);

  // A removed toast sends no leave and no blur, so look again when the toasts change.
  useEffect(() => {
    if (!items.length) {
      point.current = null;
      heldRef.current = false;
      setHeld(false);
      return;
    }
    if (!heldRef.current || !region.current) return;
    if (point.current && typeof document.elementFromPoint === 'function') {
      const under = document.elementFromPoint(point.current.x, point.current.y);
      if (!region.current.contains(under)) point.current = null;
    }
    hold(point.current !== null || region.current.contains(document.activeElement));
  }, [items]);

  return (
    <Context.Provider value={context}>
      {children}
      <Portal>
        <div
          ref={region}
          className="ui-toasts"
          role="region"
          aria-label="Notifications"
          onPointerEnter={(event) => {
            point.current = { x: event.clientX, y: event.clientY };
            hold(true);
          }}
          onPointerMove={(event) => {
            point.current = { x: event.clientX, y: event.clientY };
            if (!heldRef.current) hold(true);
          }}
          onPointerLeave={(event) => {
            point.current = null;
            hold(event.currentTarget.contains(document.activeElement));
          }}
          onFocus={() => hold(true)}
          onBlur={(event) => {
            hold(point.current !== null || event.currentTarget.contains(event.relatedTarget as Node | null));
          }}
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
