import { useId, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { useControllable } from '../lib/useControllable';
import { Icon, type IconName } from './Icon';
import './nav.css';

export type AccordionItem = { value: string; title: ReactNode; content: ReactNode; icon?: IconName; disabled?: boolean };

export type AccordionProps = {
  items: AccordionItem[];
  /** The values of the open items. */
  value?: string[];
  defaultValue?: string[];
  onChange?: (value: string[]) => void;
  /** Opening one closes the other. */
  single?: boolean;
  /** `plain` with lines between, `card` as separate boxes. */
  variant?: 'plain' | 'card';
  /** The level of the titles in the outline of the page. */
  level?: 2 | 3 | 4;
  className?: string;
};

/** Titles that open to show their text: questions, settings, details most people skip. */
export function Accordion({ items, value, defaultValue, onChange, single = false, variant = 'plain', level = 3, className }: AccordionProps) {
  const [open, setOpen] = useControllable(value, defaultValue ?? [], onChange);
  const id = useId();
  const Heading = `h${level}` as const;
  const toggle = (item: string) => {
    if (open.includes(item)) setOpen(open.filter((entry) => entry !== item));
    else setOpen(single ? [item] : [...open, item]);
  };
  return (
    <div className={cx('ui-accordion', className)} data-variant={variant}>
      {items.map((item) => {
        const shown = open.includes(item.value);
        return (
          <div className="ui-accordion-item" key={item.value} data-open={shown ? '' : undefined}>
            <Heading className="ui-accordion-heading">
              <button
                type="button"
                className="ui-accordion-button"
                id={`${id}-button-${item.value}`}
                aria-expanded={shown}
                aria-controls={`${id}-panel-${item.value}`}
                disabled={item.disabled}
                onClick={() => toggle(item.value)}
              >
                {item.icon ? <Icon name={item.icon} /> : null}
                <span className="ui-accordion-title">{item.title}</span>
                <Icon name="chevron-down" className="ui-accordion-arrow" />
              </button>
            </Heading>
            <div className="ui-accordion-panel" id={`${id}-panel-${item.value}`} role="region" aria-labelledby={`${id}-button-${item.value}`} inert={!shown}>
              <div className="ui-accordion-clip">
                <div className="ui-accordion-content">{item.content}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
