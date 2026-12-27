import type { ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Icon } from './Icon';
import './nav.css';

export type StepItem = { label: string; description?: ReactNode };

export type StepsProps = {
  items: StepItem[];
  /** The step someone is at, from 0; the number of items when all are done. */
  current: number;
  orientation?: 'horizontal' | 'vertical';
  /** With it, steps that are done can be opened again. */
  onSelect?: (index: number) => void;
  label?: string;
  className?: string;
};

/** The parts of a longer task, which are done and which comes next. */
export function Steps({ items, current, orientation = 'horizontal', onSelect, label = 'Steps', className }: StepsProps) {
  return (
    <ol className={cx('ui-steps', className)} data-orientation={orientation} aria-label={label}>
      {items.map((item, index) => {
        const state = index < current ? 'done' : index === current ? 'current' : 'next';
        return (
          <li key={item.label} className="ui-step" data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="ui-step-mark" aria-hidden="true">
              {state === 'done' ? <Icon name="check" /> : index + 1}
            </span>
            <span className="ui-step-text">
              {onSelect && state === 'done' ? (
                <button type="button" className="ui-step-label" title={item.label} onClick={() => onSelect(index)}>
                  {item.label}
                </button>
              ) : (
                <span className="ui-step-label" title={item.label}>
                  {item.label}
                </span>
              )}
              {state === 'done' ? <span className="ui-hidden">, done</span> : null}
              {item.description ? <span className="ui-step-note">{item.description}</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export type StepperProps = { /** From 1. */ step: number; count: number; /** The name of the step. */ label?: string; className?: string };

/** The same in one line, for phones and narrow forms: "Step 2 of 4" over a bar in parts. */
export function Stepper({ step, count, label, className }: StepperProps) {
  return (
    <div className={cx('ui-stepper', className)}>
      <div className="ui-stepper-text">
        <span>
          Step {Math.min(step, count)} of {count}
        </span>
        {label ? <b>{label}</b> : null}
      </div>
      <div className="ui-stepper-bar" aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <i key={index} data-on={index < step ? '' : undefined} />
        ))}
      </div>
    </div>
  );
}
