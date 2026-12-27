import {
  cloneElement,
  useEffect,
  useId,
  useRef,
  type HTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import { cx } from '../lib/cx';
import { chain, mergeRefs } from '../lib/mergeRefs';
import { useControllable } from '../lib/useControllable';
import { useDismiss } from '../lib/useDismiss';
import { useFocusTrap } from '../lib/useFocusTrap';
import { usePosition, type Placement } from '../lib/usePosition';
import { Portal } from './Portal';
import './overlay.css';

export type { Placement };

export type FloatingPanelProps = HTMLAttributes<HTMLDivElement> & {
  open: boolean;
  /** The element the panel is placed next to; it also counts as "inside" for a press outside. */
  anchor: RefObject<HTMLElement | null>;
  /** Escape or a press outside. */
  onDismiss: () => void;
  placement?: Placement;
  offset?: number;
  /** As wide as the anchor. */
  matchWidth?: boolean;
  /** A point of the viewport to open at instead of the anchor (context menus). */
  point?: { x: number; y: number } | null;
  /** Moves the focus into the panel, keeps Tab inside it and returns the focus when it closes. */
  trapFocus?: boolean;
  /** Called once the panel has its place and can take the focus. */
  onReady?: () => void;
  panelRef?: Ref<HTMLDivElement>;
};

/**
 * The floating layer under popovers, menus, selects and pickers: portalled, placed next to an anchor, flipped
 * and pushed to stay on screen, closed by Escape and by a press outside.
 */
export function FloatingPanel({ open, anchor, onDismiss, placement = 'bottom-start', offset, matchWidth, point, trapFocus = false, onReady, panelRef, className, style, children, ...rest }: FloatingPanelProps) {
  const panel = useRef<HTMLDivElement>(null);
  const position = usePosition(anchor, panel, { open, placement, offset, matchWidth, point });
  useDismiss(open, onDismiss, [anchor, panel]);
  useFocusTrap(panel, open && trapFocus && position.ready);
  const ready = useRef(onReady);
  ready.current = onReady;
  useEffect(() => {
    if (open && position.ready) ready.current?.();
  }, [open, position.ready]);
  if (!open) return null;
  return (
    <Portal anchor={anchor}>
      <div {...rest} ref={mergeRefs(panel, panelRef)} className={cx('ui-floating', className)} data-placement={position.placement} style={{ ...style, ...position.style }}>
        {children}
      </div>
    </Portal>
  );
}

/** Props a trigger element may already carry and that the overlay adds to. */
type TriggerProps = {
  ref?: Ref<HTMLElement>;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  'aria-describedby'?: string;
};

export type TriggerElement = ReactElement<TriggerProps & Record<string, unknown>>;

export type PopoverProps = {
  /** The element that opens the popover; it must pass its ref to a DOM element. */
  trigger: TriggerElement;
  /** The content, or a function that gets `close`. */
  children: ReactNode | ((close: () => void) => ReactNode);
  /** The accessible name of the panel. */
  label?: string;
  placement?: Placement;
  offset?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** No padding: the content brings its own. */
  flush?: boolean;
  className?: string;
};

/** A small panel next to its trigger, for content that is richer than a menu: a form, details, a picker. */
export function Popover({ trigger, children, label, placement = 'bottom-start', offset, open, defaultOpen, onOpenChange, flush = false, className }: PopoverProps) {
  const [shown, setShown] = useControllable(open, defaultOpen ?? false, onOpenChange);
  const anchor = useRef<HTMLElement>(null);
  const id = useId();
  const close = () => setShown(false);
  return (
    <>
      {cloneElement(trigger, {
        ref: mergeRefs(anchor, trigger.props.ref),
        onClick: chain(trigger.props.onClick, () => setShown(!shown)),
        'aria-haspopup': 'dialog',
        'aria-expanded': shown,
        'aria-controls': shown ? id : undefined,
      })}
      <FloatingPanel
        open={shown}
        anchor={anchor}
        onDismiss={close}
        placement={placement}
        offset={offset}
        trapFocus
        id={id}
        role="dialog"
        aria-label={label}
        tabIndex={-1}
        className={cx('ui-popover', className)}
        data-flush={flush ? '' : undefined}
      >
        {typeof children === 'function' ? children(close) : children}
      </FloatingPanel>
    </>
  );
}
