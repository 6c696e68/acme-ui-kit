import { cloneElement, useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent, type ReactElement, type ReactNode, type Ref } from 'react';
import { chain, mergeRefs } from '../lib/mergeRefs';
import { usePosition, type Placement } from '../lib/usePosition';
import { Portal } from './Portal';
import './overlay.css';

type TargetProps = {
  ref?: Ref<HTMLElement>;
  onPointerEnter?: (event: PointerEvent<HTMLElement>) => void;
  onPointerLeave?: (event: PointerEvent<HTMLElement>) => void;
  onPointerDown?: (event: PointerEvent<HTMLElement>) => void;
  onFocus?: (event: FocusEvent<HTMLElement>) => void;
  onBlur?: (event: FocusEvent<HTMLElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void;
  'aria-describedby'?: string;
};

export type TooltipProps = {
  /** The text of the tooltip. Nothing is shown for an empty label. */
  label: ReactNode;
  placement?: Placement;
  /** How long the pointer rests before the tooltip shows, in ms. Focus shows it at once. */
  delay?: number;
  /** The element the tooltip describes; it must pass its ref to a DOM element. */
  children: ReactElement<TargetProps & Record<string, unknown>>;
};

/** Whether the element shows a focus ring, that is, whether the keyboard brought the focus to it. */
function keyboardFocus(node: Element): boolean {
  try {
    return node.matches(':focus-visible');
  } catch {
    return true; // an engine without the selector: better a tooltip too many than none
  }
}

/** A short text that explains a control, shown on hover and on keyboard focus. */
export function Tooltip({ label, placement = 'top', delay = 400, children }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const id = useId();
  const shown = open && label !== undefined && label !== null && label !== '';
  const position = usePosition(anchor, tip, { open: shown, placement, offset: 7 });

  const show = (after: number) => {
    window.clearTimeout(timer.current);
    if (after <= 0) setOpen(true);
    else timer.current = window.setTimeout(() => setOpen(true), after);
  };
  const hide = () => {
    window.clearTimeout(timer.current);
    setOpen(false);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const props = children.props;
  return (
    <>
      {cloneElement(children, {
        ref: mergeRefs(anchor, props.ref),
        onPointerEnter: chain(props.onPointerEnter, (event: PointerEvent<HTMLElement>) => {
          if (event.pointerType !== 'touch') show(delay);
        }),
        onPointerLeave: chain(props.onPointerLeave, hide),
        onPointerDown: chain(props.onPointerDown, hide),
        onFocus: chain(props.onFocus, (event: FocusEvent<HTMLElement>) => {
          // Only for the keyboard: a press should not leave a tooltip standing.
          if (keyboardFocus(event.target)) show(0);
        }),
        onBlur: chain(props.onBlur, hide),
        onKeyDown: chain(props.onKeyDown, (event: KeyboardEvent<HTMLElement>) => {
          if (event.key === 'Escape' && open) {
            event.stopPropagation();
            hide();
          }
        }),
        'aria-describedby': [props['aria-describedby'], shown ? id : undefined].filter(Boolean).join(' ') || undefined,
      })}
      {shown ? (
        <Portal anchor={anchor}>
          <div ref={tip} id={id} role="tooltip" className="ui-tooltip" data-placement={position.placement} style={position.style}>
            {label}
          </div>
        </Portal>
      ) : null}
    </>
  );
}
