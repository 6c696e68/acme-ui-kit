import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { rovingKey } from '../lib/roving';
import { useControllable } from '../lib/useControllable';
import { reveal, usePill } from '../lib/usePill';
import { Icon, type IconName } from './Icon';
import './nav.css';

export type TabItem<T extends string = string> = {
  value: T;
  label: string;
  icon?: IconName;
  /** A figure after the label: how many rows are behind the tab. */
  count?: number;
  disabled?: boolean;
  /** What the tab shows. Leave it out to render the content yourself. */
  content?: ReactNode;
};

export type TabsProps<T extends string = string> = {
  items: TabItem<T>[];
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  /** What the tabs switch between, for assistive technology. */
  label: string;
  /** `line` over a page, `pill` on its own, `box` inside a card. */
  variant?: 'line' | 'pill' | 'box';
  /** Keeps every view in the page and hides the others: what was typed in one is still there on return. */
  keepMounted?: boolean;
  className?: string;
};

/** Views of the same thing, one at a time. Arrows move between the tabs and select, a disabled one is skipped. */
export function Tabs<T extends string = string>({ items, value, defaultValue, onChange, label, variant = 'line', keepMounted = false, className }: TabsProps<T>) {
  const first = items.find((item) => !item.disabled)?.value;
  const [current, setCurrent] = useControllable<T | undefined>(value, defaultValue ?? first, onChange as ((next: T | undefined) => void) | undefined);
  const list = useRef<HTMLDivElement>(null);
  const { rect, ready } = usePill(list, '[aria-selected=true]');
  const id = useId();
  // The first view appears in place; the fade and slide start only when the tab moves.
  const [start] = useState(current);
  const [moved, setMoved] = useState(false);
  if (!moved && current !== start) setMoved(true);
  const at = items.findIndex((item) => item.value === current);
  const shown = items[at];
  // Tab reaches the current tab, or the first usable one when none is current.
  const stop = shown && !shown.disabled ? shown.value : first;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const from = items.findIndex((item) => `${id}-tab-${item.value}` === (event.target as HTMLElement).id);
    const next = rovingKey(event.key, { index: from, count: items.length, orientation: 'horizontal', loop: true, isDisabled: (index) => Boolean(items[index]?.disabled) });
    if (next === null) return;
    event.preventDefault();
    const item = items[next];
    if (!item) return;
    setCurrent(item.value);
    const tab = list.current?.querySelectorAll<HTMLElement>('[role=tab]')[next];
    tab?.focus({ preventScroll: true });
    reveal(list.current, tab);
  };

  return (
    <div className={cx('ui-tabs', className)} data-variant={variant}>
      <div className="ui-tabs-bar">
        <div ref={list} className="ui-tabs-list" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
          {rect ? <span className={variant === 'line' ? 'ui-tabs-line' : 'ui-tabs-pill'} data-ready={ready ? '' : undefined} aria-hidden="true" style={{ transform: `translateX(${rect.left}px)`, width: rect.width }} /> : null}
          {items.map((item) => (
            <button
              key={item.value}
              type="button"
              className="ui-tab"
              role="tab"
              id={`${id}-tab-${item.value}`}
              aria-selected={item.value === current}
              aria-controls={item.content !== undefined && (keepMounted || item.value === current) ? `${id}-panel-${item.value}` : undefined}
              tabIndex={item.value === stop ? 0 : -1}
              disabled={item.disabled}
              onClick={() => setCurrent(item.value)}
            >
              {item.icon ? <Icon name={item.icon} /> : null}
              <span>{item.label}</span>
              {item.count !== undefined ? <span className="ui-tab-count">{item.count}</span> : null}
            </button>
          ))}
        </div>
      </div>
      {items
        .filter((item) => item.content !== undefined && (keepMounted || item === shown))
        .map((item) => (
          <div className="ui-tabs-panel" role="tabpanel" id={`${id}-panel-${item.value}`} aria-labelledby={`${id}-tab-${item.value}`} tabIndex={0} hidden={item !== shown} data-ready={moved ? '' : undefined} key={item.value}>
            {item.content}
          </div>
        ))}
    </div>
  );
}
