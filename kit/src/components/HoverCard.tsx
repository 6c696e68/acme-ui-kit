import { cloneElement, useEffect, useId, useRef, type FocusEvent, type PointerEvent, type ReactElement, type ReactNode, type Ref } from 'react';
import { cx } from '../lib/cx';
import { chain, mergeRefs } from '../lib/mergeRefs';
import { useControllable } from '../lib/useControllable';
import { FloatingPanel, type Placement } from './Popover';
import './panels.css';

const CLOSE_GRACE = 120;

/** Whether the element shows a focus ring, that is, whether the keyboard brought the focus to it. */
function keyboardFocus(node: Element): boolean {
  try {
    return node.matches(':focus-visible');
  } catch {
    return true; // an engine without the selector: better a card too many than none
  }
}

type HoverTargetProps = {
  ref?: Ref<HTMLElement>;
  onPointerEnter?: (event: PointerEvent<HTMLElement>) => void;
  onPointerLeave?: (event: PointerEvent<HTMLElement>) => void;
  onPointerDown?: (event: PointerEvent<HTMLElement>) => void;
  onFocus?: (event: FocusEvent<HTMLElement>) => void;
  onBlur?: (event: FocusEvent<HTMLElement>) => void;
  'aria-haspopup'?: string;
  'aria-expanded'?: boolean;
  'aria-controls'?: string;
};

export type HoverCardProps = {
  /** The element whose hover or keyboard focus opens the card; it must pass its ref to a DOM element. */
  trigger: ReactElement<HoverTargetProps & Record<string, unknown>>;
  children: ReactNode;
  /** The accessible name of the card. */
  label: string;
  placement?: Placement;
  /** How long the mouse rests on the trigger before the card opens, in ms. Keyboard focus opens it at once. */
  delay?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

/**
 * A small rich panel that opens after the pointer rests on its trigger or on keyboard focus. It stays open while
 * the pointer is inside it, so the pointer can cross the gap from the trigger. A touch tap leaves the trigger alone.
 */
export function HoverCard({ trigger, children, label, placement = 'bottom', delay = 300, open, defaultOpen = false, onOpenChange, className }: HoverCardProps) {
  const [shown, setShown] = useControllable(open, defaultOpen, onOpenChange);
  const anchor = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const openTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);
  const openedByFocus = useRef(false);
  const shownRef = useRef(shown);
  shownRef.current = shown;
  const id = useId();

  const clearOpen = () => {
    window.clearTimeout(openTimer.current);
    openTimer.current = undefined;
  };
  const clearClose = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = undefined;
  };
  const openNow = (fromFocus = false) => {
    clearOpen();
    clearClose();
    if (fromFocus) openedByFocus.current = true;
    if (shownRef.current) return;
    openedByFocus.current = fromFocus;
    setShown(true);
  };
  const closeNow = () => {
    clearOpen();
    clearClose();
    openedByFocus.current = false;
    if (!shownRef.current) return;
    setShown(false);
  };
  const showAfterDelay = () => {
    clearOpen();
    clearClose();
    if (shownRef.current) return;
    if (delay <= 0) openNow();
    else openTimer.current = window.setTimeout(() => openNow(), delay);
  };
  const hideAfterGrace = () => {
    clearOpen();
    clearClose();
    if (!shownRef.current) return;
    closeTimer.current = window.setTimeout(() => {
      const active = document.activeElement;
      const focusHolds = openedByFocus.current && active !== null && (card.current?.contains(active) || anchor.current?.contains(active));
      if (focusHolds) {
        closeTimer.current = undefined;
        return;
      }
      closeNow();
    }, CLOSE_GRACE);
  };

  useEffect(
    () => () => {
      window.clearTimeout(openTimer.current);
      window.clearTimeout(closeTimer.current);
    },
    [],
  );

  const props = trigger.props;
  return (
    <>
      {cloneElement(trigger, {
        ref: mergeRefs(anchor, props.ref),
        onPointerEnter: chain(props.onPointerEnter, (event: PointerEvent<HTMLElement>) => {
          if (event.pointerType === 'touch') return;
          clearClose();
          if (shownRef.current) return;
          showAfterDelay();
        }),
        onPointerLeave: chain(props.onPointerLeave, (event: PointerEvent<HTMLElement>) => {
          if (event.pointerType === 'touch') return;
          hideAfterGrace();
        }),
        onPointerDown: chain(props.onPointerDown, (event: PointerEvent<HTMLElement>) => {
          if (event.pointerType !== 'touch') return;
          clearOpen();
          clearClose();
          if (shownRef.current) closeNow();
        }),
        onFocus: chain(props.onFocus, (event: FocusEvent<HTMLElement>) => {
          if (!keyboardFocus(event.target)) return;
          openNow(true);
        }),
        onBlur: chain(props.onBlur, (event: FocusEvent<HTMLElement>) => {
          const next = event.relatedTarget as Node | null;
          if (next && card.current?.contains(next)) return;
          closeNow();
        }),
        'aria-haspopup': 'dialog',
        'aria-expanded': shown,
        'aria-controls': shown ? id : undefined,
      })}
      <FloatingPanel
        open={shown}
        anchor={anchor}
        onDismiss={closeNow}
        placement={placement}
        offset={8}
        panelRef={card}
        id={id}
        role="dialog"
        aria-label={label}
        tabIndex={-1}
        className={cx('ui-hover-card', className)}
        onPointerEnter={clearClose}
        onPointerLeave={(event) => {
          if (event.pointerType === 'touch') return;
          hideAfterGrace();
        }}
        onBlur={(event) => {
          const next = event.relatedTarget as Node | null;
          if (next && (card.current?.contains(next) || anchor.current?.contains(next))) return;
          closeNow();
        }}
      >
        {children}
      </FloatingPanel>
    </>
  );
}
