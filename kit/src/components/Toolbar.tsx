import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { moveIndex, rovingKey } from '../lib/roving';
import './actions.css';

const CONTROL_SELECTOR = 'button, a[href], input, select, textarea, [role="button"], [role="switch"], [role="slider"], [role="combobox"], [role="tab"], [role="radio"], [role="option"], [tabindex]';
const ROVING_GROUP = '[role="group"], [role="radiogroup"], [role="tablist"], [role="listbox"]';
const TEXT_INPUT_TYPES = new Set(['text', 'search', 'email', 'url', 'tel', 'password', 'number', 'date', 'time', 'datetime-local', 'month', 'week']);

function isTextEntry(element: HTMLElement): boolean {
  if (element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) return true;
  if (element instanceof HTMLInputElement) {
    const type = (element.getAttribute('type') ?? 'text').toLowerCase();
    return TEXT_INPUT_TYPES.has(type);
  }
  const editable = element.getAttribute('contenteditable');
  return element.isContentEditable === true || editable === '' || editable === 'true';
}

function textEntryAt(target: HTMLElement, root: HTMLElement): boolean {
  let node: HTMLElement | null = target;
  while (node) {
    if (isTextEntry(node)) return true;
    if (node === root) return false;
    node = node.parentElement;
  }
  return false;
}

function isHidden(element: HTMLElement): boolean {
  return element.hidden === true || element.closest('[hidden]') !== null;
}

function isNestedRovingItem(element: HTMLElement, root: HTMLElement): boolean {
  const group = element.closest<HTMLElement>(ROVING_GROUP);
  return group !== null && group !== root && root.contains(group);
}

function isControlDisabled(element: HTMLElement): boolean {
  return (element as HTMLButtonElement).disabled === true || element.getAttribute('aria-disabled') === 'true';
}

function collectControls(root: HTMLElement, managed: WeakSet<HTMLElement>): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(CONTROL_SELECTOR)).filter((element) => {
    if (isTextEntry(element)) return false;
    if (isHidden(element)) return false;
    // A natively disabled control cannot take focus; an aria-disabled one (a loading button) can, so it stays in the
    // list and is skipped as an arrow target instead.
    if ((element as HTMLButtonElement).disabled) return false;
    if (element instanceof HTMLInputElement && element.type === 'hidden') return false;
    // A control the kit itself took out of the Tab order (a stepper arrow, for instance) stays out,
    // while our own -1 stops and the items of a nested roving group still count as toolbar controls.
    if (element.getAttribute('tabindex') === '-1' && !managed.has(element) && !isNestedRovingItem(element, root)) return false;
    return true;
  });
}

export type ToolbarProps = {
  /** The accessible name of the toolbar. */
  label: string;
  children: ReactNode;
  className?: string;
};

/**
 * A bar of actions with one roving Tab stop over its controls; a text field inside keeps its own Tab stop and its
 * keys. Left, Right, Home and End move over the enabled controls, found in the DOM when a key is pressed so any kit
 * control can sit in the bar, including the items of a nested roving group.
 */
export function Toolbar({ label, children, className }: ToolbarProps) {
  const root = useRef<HTMLDivElement>(null);
  const managed = useRef(new WeakSet<HTMLElement>());
  const activeRef = useRef<HTMLElement | null>(null);
  const activeIndexRef = useRef(0);

  const applyStops = (list: HTMLElement[], stop: number) => {
    list.forEach((control, index) => {
      managed.current.add(control);
      const tab = index === stop ? 0 : -1;
      if (control.tabIndex !== tab) control.tabIndex = tab;
    });
  };

  const sync = (ignoreFocused = false) => {
    const element = root.current;
    if (!element) return [];
    const list = collectControls(element, managed.current);
    if (!list.length) {
      activeRef.current = null;
      return list;
    }
    const focused = !ignoreFocused && document.activeElement instanceof HTMLElement && element.contains(document.activeElement)
      ? list.find((control) => control === document.activeElement) ?? null
      : null;
    let stop = focused;
    if (stop) {
      activeRef.current = stop;
      activeIndexRef.current = list.indexOf(stop);
    } else {
      const active = activeRef.current;
      if (active && list.includes(active) && !isControlDisabled(active)) {
        stop = active;
        activeIndexRef.current = list.indexOf(active);
      } else {
        const clamped = Math.min(Math.max(activeIndexRef.current, 0), list.length - 1);
        const disabled = (index: number) => isControlDisabled(list[index]);
        const next = disabled(clamped)
          ? moveIndex(clamped, 1, { count: list.length, loop: true, isDisabled: disabled })
          : clamped;
        stop = list[next] ?? null;
        activeRef.current = stop;
        activeIndexRef.current = stop ? list.indexOf(stop) : 0;
      }
    }
    const stopIndex = stop ? list.indexOf(stop) : 0;
    applyStops(list, stopIndex);
    return list;
  };

  useEffect(() => {
    const element = root.current;
    if (!element) return undefined;
    sync();
    // A child can disable or add itself without re-rendering the toolbar: keep one stop over what is enabled.
    const observer = new MutationObserver(() => sync());
    observer.observe(element, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled', 'tabindex', 'aria-disabled', 'hidden', 'type'],
    });
    return () => observer.disconnect();
  });

  const handleKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented) return;
    const target = event.target as HTMLElement;
    const element = root.current;
    if (!element) return;
    if (textEntryAt(target, element)) return;
    if (target.closest('[role="combobox"][aria-expanded="true"]')) return;
    const list = collectControls(element, managed.current);
    const control = target.closest<HTMLElement>(CONTROL_SELECTOR);
    const index = control ? list.indexOf(control) : -1;
    if (index < 0) return;
    const next = rovingKey(event.key, {
      count: list.length,
      index,
      orientation: 'horizontal',
      loop: true,
      isDisabled: (at) => isControlDisabled(list[at]),
    });
    if (next === null) return;
    event.preventDefault();
    const targetControl = list[next];
    if (!targetControl) return;
    activeRef.current = targetControl;
    activeIndexRef.current = next;
    applyStops(list, next);
    targetControl.focus({ preventScroll: true });
  };

  return (
    <div
      ref={root}
      role="toolbar"
      aria-label={label}
      className={cx('ui-toolbar', className)}
      onKeyDownCapture={handleKey}
      onFocus={(event) => {
        const element = root.current;
        if (!element) return;
        const target = event.target as HTMLElement;
        if (textEntryAt(target, element)) {
          sync();
          return;
        }
        const control = target.closest<HTMLElement>(CONTROL_SELECTOR);
        if (!control) return;
        const list = collectControls(element, managed.current);
        const index = list.indexOf(control);
        if (index < 0) return;
        activeRef.current = control;
        activeIndexRef.current = index;
        applyStops(list, index);
      }}
      onBlur={(event) => {
        const element = root.current;
        if (!element) return;
        const next = event.relatedTarget as Node | null;
        if (next && element.contains(next)) return;
        const active = activeRef.current;
        if (!active || isControlDisabled(active)) sync(true);
      }}
    >
      {children}
    </div>
  );
}

/** A vertical hairline between groups of toolbar controls. */
export function ToolbarSeparator({ className }: { className?: string }) {
  return <div role="separator" aria-orientation="vertical" className={cx('ui-toolbar-separator', className)} />;
}
