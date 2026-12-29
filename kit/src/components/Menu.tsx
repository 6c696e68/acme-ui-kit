import {
  cloneElement,
  createContext,
  useCallback,
  useContext,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useMemo,
} from 'react';
import { cx } from '../lib/cx';
import { chain, mergeRefs } from '../lib/mergeRefs';
import { moveIndex } from '../lib/roving';
import { useControllable } from '../lib/useControllable';
import { useUnit } from '../lib/useRootSize';
import type { Placement } from '../lib/usePosition';
import { Icon, type IconName } from './Icon';
import { FloatingPanel, type TriggerElement } from './Popover';
import './overlay.css';

type CloseReason = 'select' | 'escape' | 'outside' | 'tab';

const MenuContext = createContext<{ close: (reason: CloseReason) => void } | null>(null);

const ITEMS = '[role^="menuitem"]:not([aria-disabled="true"])';

type MenuPanelProps = {
  open: boolean;
  anchor: RefObject<HTMLElement | null>;
  point?: { x: number; y: number } | null;
  placement?: Placement;
  /** Which item takes the focus when the menu opens. */
  focusOn: 'first' | 'last';
  onClose: (reason: CloseReason) => void;
  id?: string;
  label?: string;
  labelledBy?: string;
  className?: string;
  children: ReactNode;
};

/** The list of a menu: arrow keys, Home and End, typing the start of a label, Escape and Tab. */
function MenuPanel({ open, anchor, point, placement = 'bottom-start', focusOn, onClose, id, label, labelledBy, className, children }: MenuPanelProps) {
  const panel = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const items = () => Array.from(panel.current?.querySelectorAll<HTMLElement>(ITEMS) ?? []);
  const context = useRef({ close: onClose });
  context.current.close = onClose;
  const stable = useRef({ close: (reason: CloseReason) => context.current.close(reason) });

  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLElement);
    const focus = (at: number) => {
      event.preventDefault();
      list[at]?.focus();
    };
    if (event.key === 'ArrowDown') focus(index < 0 ? 0 : moveIndex(index, 1, { count: list.length }));
    else if (event.key === 'ArrowUp') focus(index < 0 ? list.length - 1 : moveIndex(index, -1, { count: list.length }));
    else if (event.key === 'Home') focus(0);
    else if (event.key === 'End') focus(list.length - 1);
    else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose('escape');
    } else if (event.key === 'Tab') onClose('tab');
    else if (event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      // Typing: the letters pressed within half a second spell the start of a label.
      const now = Date.now();
      typed.current = { text: now - typed.current.at > 500 ? event.key : typed.current.text + event.key, at: now };
      const needle = typed.current.text.toLowerCase();
      const from = typed.current.text.length === 1 ? index + 1 : Math.max(index, 0);
      const order = [...list.slice(from), ...list.slice(0, from)];
      const match = order.find((item) => (item.textContent ?? '').trim().toLowerCase().startsWith(needle));
      if (match) {
        event.preventDefault();
        match.focus();
      }
    }
  };

  return (
    <FloatingPanel
      open={open}
      anchor={anchor}
      point={point}
      placement={placement}
      offset={point ? 2 : 6}
      onDismiss={() => onClose('outside')}
      onReady={() => {
        const list = items();
        (focusOn === 'last' ? list[list.length - 1] : list[0])?.focus({ preventScroll: true });
        if (!list.length) panel.current?.focus({ preventScroll: true });
      }}
      panelRef={panel}
      id={id}
      role="menu"
      aria-label={label}
      aria-labelledby={label ? undefined : labelledBy}
      tabIndex={-1}
      className={cx('ui-menu', className)}
      onKeyDown={handleKey}
    >
      <MenuContext.Provider value={stable.current}>{children}</MenuContext.Provider>
    </FloatingPanel>
  );
}

export type MenuProps = {
  /** The element that opens the menu; it must pass its ref to a DOM element. */
  trigger: TriggerElement;
  /** MenuItem, MenuSeparator and MenuLabel elements. */
  children: ReactNode;
  /** The accessible name of the list; without it the trigger names it. */
  label?: string;
  placement?: Placement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

/** A list of actions behind a button. ArrowDown opens it on the first item, ArrowUp on the last. */
export function Menu({ trigger, children, label, placement = 'bottom-start', open, defaultOpen, onOpenChange, className }: MenuProps) {
  const [shown, setShown] = useControllable(open, defaultOpen ?? false, onOpenChange);
  const [focusOn, setFocusOn] = useState<'first' | 'last'>('first');
  const anchor = useRef<HTMLElement>(null);
  const id = useId();
  const triggerId = (trigger.props.id as string | undefined) ?? `${id}-trigger`;

  const openOn = (edge: 'first' | 'last') => {
    setFocusOn(edge);
    setShown(true);
  };
  const close = useCallback(
    (reason: CloseReason) => {
      setShown(false);
      if (reason === 'select' || reason === 'escape') anchor.current?.focus({ preventScroll: true });
    },
    [setShown],
  );

  return (
    <>
      {cloneElement(trigger, {
        ref: mergeRefs(anchor, trigger.props.ref),
        id: triggerId,
        onClick: chain(trigger.props.onClick, () => (shown ? setShown(false) : openOn('first'))),
        onKeyDown: chain(trigger.props.onKeyDown as ((event: KeyboardEvent<HTMLElement>) => void) | undefined, (event: KeyboardEvent<HTMLElement>) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            openOn(event.key === 'ArrowDown' ? 'first' : 'last');
          }
        }),
        'aria-haspopup': 'menu',
        'aria-expanded': shown,
        'aria-controls': shown ? id : undefined,
      })}
      <MenuPanel open={shown} anchor={anchor} placement={placement} focusOn={focusOn} onClose={close} id={id} label={label} labelledBy={triggerId} className={className}>
        {children}
      </MenuPanel>
    </>
  );
}

export type MenuItemProps = {
  icon?: IconName;
  /** A key hint at the end, "⌘K" for instance. */
  shortcut?: string;
  tone?: 'default' | 'danger';
  disabled?: boolean;
  /** Called when the item is chosen; the menu then closes. */
  onSelect?: () => void;
  /** The menu stays open after the item was chosen. */
  keepOpen?: boolean;
  /** With a boolean the item is a checkbox item that shows a tick. */
  checked?: boolean;
  /** With an address the item is a link. */
  href?: string;
  children: ReactNode;
};

/** One action of a menu. */
export function MenuItem({ icon, shortcut, tone = 'default', disabled = false, onSelect, keepOpen = false, checked, href, children }: MenuItemProps) {
  const menu = useContext(MenuContext);
  const choose = (event: MouseEvent<HTMLElement>) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    onSelect?.();
    if (!keepOpen) menu?.close('select');
  };
  const shared = {
    className: 'ui-menu-item',
    role: checked === undefined ? 'menuitem' : 'menuitemcheckbox',
    'aria-checked': checked,
    'aria-disabled': disabled || undefined,
    'data-tone': tone,
    tabIndex: -1,
    onClick: choose,
    // As in a native menu, the item under the pointer is the focused one.
    onPointerMove: (event: { currentTarget: HTMLElement }) => {
      if (!disabled && document.activeElement !== event.currentTarget) event.currentTarget.focus({ preventScroll: true });
    },
  };
  const content = (
    <>
      {checked !== undefined ? <span className="ui-menu-check">{checked ? <Icon name="check" /> : null}</span> : null}
      {icon ? <Icon name={icon} /> : null}
      <span className="ui-menu-item-label">{children}</span>
      {shortcut ? <span className="ui-menu-item-end">{shortcut}</span> : null}
    </>
  );
  return href !== undefined && !disabled ? (
    <a {...shared} href={href}>
      {content}
    </a>
  ) : (
    <button {...shared} type="button">
      {content}
    </button>
  );
}

/** A line between groups of items. */
export function MenuSeparator() {
  return <div className="ui-menu-separator" role="separator" />;
}

/** A caption over a group of items. */
export function MenuLabel({ children }: { children: ReactNode }) {
  return <div className="ui-menu-label">{children}</div>;
}

export type ContextMenuProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** MenuItem, MenuSeparator and MenuLabel elements. */
  items: ReactNode;
  label?: string;
  disabled?: boolean;
  /** The area that answers to a right click, a long press or the menu key. */
  children: ReactNode;
};

/** A menu that opens where the pointer is. */
export function ContextMenu({ items, label = 'Context menu', disabled = false, className, children, onContextMenu, ...rest }: ContextMenuProps) {
  const [spot, setSpot] = useState<{ x: number; y: number; fromKey: boolean } | null>(null);
  // Only while open: a closed menu does not listen for the size.
  const unit = useUnit(spot !== null);
  // From the menu key the menu stands a little way into the element, by a px length that grows with the text.
  const point = useMemo(() => spot && { x: spot.fromKey ? spot.x + 12 * unit : spot.x, y: spot.y }, [spot, unit]);
  const area = useRef<HTMLDivElement>(null);
  const before = useRef<HTMLElement | null>(null);
  return (
    <>
      <div
        {...rest}
        ref={area}
        className={cx('ui-context-area', className)}
        onContextMenu={(event) => {
          onContextMenu?.(event);
          if (disabled || event.defaultPrevented) return;
          event.preventDefault();
          before.current = document.activeElement as HTMLElement | null;
          // The menu key reports no pointer position: open at the element it was pressed on.
          const box = (event.target as HTMLElement).getBoundingClientRect();
          const fromKey = event.clientX === 0 && event.clientY === 0;
          setSpot(fromKey ? { x: box.left, y: box.top + box.height / 2, fromKey } : { x: event.clientX, y: event.clientY, fromKey });
        }}
      >
        {children}
      </div>
      <MenuPanel
        open={point !== null}
        anchor={area}
        point={point}
        focusOn="first"
        label={label}
        onClose={(reason) => {
          setSpot(null);
          if (reason !== 'outside' && reason !== 'tab') before.current?.focus?.({ preventScroll: true });
        }}
      >
        {items}
      </MenuPanel>
    </>
  );
}
