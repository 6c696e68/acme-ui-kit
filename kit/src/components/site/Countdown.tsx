import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '../../lib/cx';
import './shop.css';

export type CountdownUnit = 'days' | 'hours' | 'minutes' | 'seconds';

export type CountdownProps = {
  /** When the countdown ends. A Date, a date string or a timestamp in ms; an invalid date shows doneText. */
  until: Date | string | number;
  /** A label in words for the timer. */
  label: string;
  /** What to show at zero or for an invalid date. */
  doneText?: ReactNode;
  /** Called once when the countdown reaches zero. Not called for an invalid date. */
  onDone?: () => void;
  /** Which parts to show, in order. Defaults to days, hours, minutes and seconds. */
  units?: CountdownUnit[];
  className?: string;
};

const ALL_UNITS: CountdownUnit[] = ['days', 'hours', 'minutes', 'seconds'];
const UNIT_LABEL: Record<CountdownUnit, string> = { days: 'Days', hours: 'Hours', minutes: 'Minutes', seconds: 'Seconds' };

const toTime = (until: Date | string | number): number => {
  if (until instanceof Date) return until.getTime();
  if (typeof until === 'number') return until;
  return Date.parse(until);
};

const pad = (value: number): string => String(value).padStart(2, '0');

/** A countdown to an instant, worked out from the clock at each tick. */
export function Countdown({ until, label, doneText = 'Done', onDone, units = ALL_UNITS, className }: CountdownProps) {
  const target = toTime(until);
  const valid = Number.isFinite(target);
  const [clock, setClock] = useState(() => ({ target, now: Date.now() }));
  const now = clock.target === target ? clock.now : Date.now();
  const remaining = valid ? Math.max(0, target - now) : 0;
  const ended = !valid || remaining <= 0;
  const doneFor = useRef<number | null>(null);
  const lastTarget = useRef(target);
  const done = useRef(onDone);
  done.current = onDone;

  // A new target starts a fresh countdown, also when it was already used before.
  if (lastTarget.current !== target) {
    lastTarget.current = target;
    doneFor.current = null;
  }

  useEffect(() => {
    if (!valid) return;
    if (remaining <= 0) {
      if (doneFor.current !== target) {
        doneFor.current = target;
        done.current?.();
      }
      return;
    }
    const tick = () => setClock({ target, now: Date.now() });
    const id = window.setInterval(tick, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [valid, target, ended]);

  const totalSeconds = ended ? 0 : Math.ceil(remaining / 1000);
  const unitSeconds: Record<CountdownUnit, number> = { days: 86400, hours: 3600, minutes: 60, seconds: 1 };
  const values: Record<CountdownUnit, number> = { days: 0, hours: 0, minutes: 0, seconds: 0 };
  let rest = totalSeconds;
  for (const unit of ALL_UNITS) {
    if (!units.includes(unit)) continue;
    values[unit] = Math.floor(rest / unitSeconds[unit]);
    rest -= values[unit] * unitSeconds[unit];
  }

  return (
    <div className={cx('ui-countdown', className)} role="timer" aria-label={label} aria-live="off">
      <span className="ui-countdown-label">{label}</span>
      {ended ? (
        <span className="ui-countdown-done">{doneText}</span>
      ) : (
        <div className="ui-countdown-parts">
          {units.map((unit, index) => (
            <Fragment key={unit}>
              {index > 0 ? (
                <span className="ui-countdown-sep" aria-hidden="true">
                  :
                </span>
              ) : null}
              <span className="ui-countdown-part">
                <span className="ui-countdown-value">{pad(values[unit])}</span>
                <span className="ui-countdown-unit">{UNIT_LABEL[unit]}</span>
              </span>
            </Fragment>
          ))}
        </div>
      )}
    </div>
  );
}
