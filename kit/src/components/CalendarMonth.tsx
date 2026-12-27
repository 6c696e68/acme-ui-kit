import { cx } from '../lib/cx';
import { MONTHS, compareDays, isSameDay, isSameMonth, monthGrid, toISODate, weekdayNames } from '../lib/dates';
import { formatDate } from '../lib/format';
import { Popover } from './Popover';
import './charts.css';
import './rich.css';

export type CalendarEvent = {
  id: string;
  title: string;
  date: Date;
  /** The start, already written out; without it the event takes the whole day. */
  time?: string;
  /** 1 to 6, one for each calendar. */
  color?: 1 | 2 | 3 | 4 | 5 | 6;
};

export type CalendarMonthProps = {
  /** Any day of the month to show. */
  month: Date;
  events: CalendarEvent[];
  today?: Date;
  selected?: Date | null;
  weekStartsOn?: 0 | 1;
  /** The most events written in a day; the rest is behind "+2 more". */
  max?: number;
  onSelectDay?: (day: Date) => void;
  onSelectEvent?: (event: CalendarEvent) => void;
  className?: string;
};

function EventChip({ event, onSelect }: { event: CalendarEvent; onSelect?: (event: CalendarEvent) => void }) {
  const text = (
    <>
      <i data-series={event.color ?? 1} />
      {event.time ? <time>{event.time}</time> : null}
      <span>{event.title}</span>
    </>
  );
  return onSelect ? (
    <button type="button" className="ui-month-event" title={event.title} onClick={() => onSelect(event)}>
      {text}
    </button>
  ) : (
    <span className="ui-month-event" title={event.title}>
      {text}
    </span>
  );
}

/** A month with what happens on each day. On a narrow screen the days show dots; choose a day to list its events. */
export function CalendarMonth({ month, events, today = new Date(), selected, weekStartsOn = 1, max = 3, onSelectDay, onSelectEvent, className }: CalendarMonthProps) {
  const weeks = monthGrid(month.getFullYear(), month.getMonth(), weekStartsOn);
  const name = `${MONTHS[month.getMonth()]} ${month.getFullYear()}`;
  return (
    <div className={cx('ui-month', className)}>
      <table className="ui-month-grid" aria-label={name}>
        <thead>
          <tr>
            {weekdayNames(weekStartsOn).map((weekday) => (
              <th key={weekday} scope="col">
                {weekday}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={toISODate(week[0] as Date)}>
              {week.map((date) => {
                const here = events.filter((event) => isSameDay(event.date, date)).sort((a, b) => compareDays(a.date, b.date) || (a.time ?? '').localeCompare(b.time ?? ''));
                // "+1 more" would take the line of the event it hides.
                const shown = here.length > max ? here.slice(0, max - 1) : here;
                const more = here.length - shown.length;
                const count = here.length === 1 ? '1 event' : `${here.length} events`;
                return (
                  <td
                    key={toISODate(date)}
                    data-outside={isSameMonth(date, month) ? undefined : ''}
                    data-today={isSameDay(date, today) ? '' : undefined}
                    data-selected={isSameDay(date, selected) ? '' : undefined}
                    aria-current={isSameDay(date, today) ? 'date' : undefined}
                  >
                    {onSelectDay ? (
                      <button type="button" className="ui-month-day" aria-label={`${formatDate(date, true)}, ${here.length ? count : 'no events'}`} aria-pressed={isSameDay(date, selected)} onClick={() => onSelectDay(date)}>
                        {date.getDate()}
                      </button>
                    ) : (
                      <span className="ui-month-day">{date.getDate()}</span>
                    )}
                    <div className="ui-month-events">
                      {shown.map((event) => (
                        <EventChip key={event.id} event={event} onSelect={onSelectEvent} />
                      ))}
                      {more > 0 ? (
                        <Popover
                          label={formatDate(date, true)}
                          trigger={
                            <button type="button" className="ui-month-more">
                              +{more} more
                            </button>
                          }
                        >
                          <div className="ui-month-all">
                            <strong>{formatDate(date, true)}</strong>
                            {here.map((event) => (
                              <EventChip key={event.id} event={event} onSelect={onSelectEvent} />
                            ))}
                          </div>
                        </Popover>
                      ) : null}
                    </div>
                    <div className="ui-month-dots" aria-hidden="true">
                      {here.slice(0, 3).map((event) => (
                        <i key={event.id} data-series={event.color ?? 1} />
                      ))}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
