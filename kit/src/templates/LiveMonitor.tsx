import { useLayoutEffect, useRef, useState, type ComponentProps, type FocusEvent } from 'react';
import { Banner } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { LineChart } from '../components/Charts';
import { Switch } from '../components/Choice';
import { Terminal, type TerminalLine } from '../components/Code';
import { EmptyState } from '../components/EmptyState';
import { Field } from '../components/Field';
import { ProgressRing } from '../components/Meter';
import { Popover } from '../components/Popover';
import { Stack, Text } from '../components/Primitives';
import { NativeSelect } from '../components/Select';
import { PageHeader } from '../components/Shell';
import { Tooltip } from '../components/Tooltip';
import { PageState, type PageStateProps } from './PageState';
import './examples.css';
import './LiveMonitor.css';

type Service = { id: string; name: string; points: { tick: number; ms: number }[] };

export type LiveMonitorProps = PageStateProps & {
  /** Each service with its readings, oldest first. */
  services: Service[];
  paused: boolean;
  /** Less motion is asked for: nothing updates by itself. */
  reduced: boolean;
  onPause: (paused: boolean) => void;
  /** One more reading, asked for by hand. */
  onStep: () => void;
};

/** The readings the chart stands still on, and what keeps it there. */
type Hold = { focus: boolean; pointer: boolean; services: Service[] };

const FAULT_MS = 200;
const faulting = (ms: number) => ms >= FAULT_MS;
const namesOf = (services: Service[]) => JSON.stringify(services.map(({ id, name }) => [id, name]));
const ticksOf = (services: Service[]) => [...new Set(services.flatMap((service) => service.points.map((point) => point.tick)))].sort((a, b) => a - b);

/** A rolling feed of response times, with the fault of one service easy to single out. */
export function LiveMonitor({ loading, error, onRetry, ...data }: LiveMonitorProps) {
  if (error || loading) return <PageState title="Live" loading={loading} error={error} onRetry={onRetry} />;
  return <LiveView {...data} />;
}

// The tooltip sits inside the trigger, so that the popover still reaches the button.
function DetailsTrigger(props: ComponentProps<typeof Button>) {
  return (
    <Tooltip label="Fault threshold">
      <Button {...props}>Details</Button>
    </Tooltip>
  );
}

function LiveView({ services, paused, reduced, onPause, onStep }: Omit<LiveMonitorProps, keyof PageStateProps>) {
  const [picked, setPicked] = useState('all');
  const selected = services.some((service) => service.id === picked) ? picked : 'all';
  // A service that is gone is forgotten, so that it is not picked again by itself when it comes back.
  if (picked !== selected) setPicked(selected);
  // The tooltip of the chart is read out whenever it changes, so the chart waits while it is in use.
  const [hold, setHold] = useState<Hold | null>(null);
  const controls = useRef<HTMLDivElement>(null);
  const step = useRef<HTMLButtonElement>(null);
  const focused = useRef<'switch' | 'step' | null>(null);
  const byHand = paused || reduced;

  // The switch is disabled and the step button goes away as the mode changes; the focus moves to the one that stays.
  useLayoutEffect(() => {
    if (focused.current === 'switch' && reduced) step.current?.focus();
    else if (focused.current === 'step' && !byHand) controls.current?.querySelector<HTMLElement>('[role=switch]')?.focus();
  }, [reduced, byHand]);

  const track = (event: FocusEvent<HTMLElement>) => {
    focused.current = event.target === step.current ? 'step' : 'switch';
  };

  const empty = services.length === 0 ? 'No service data.' : services.every((service) => service.points.length === 0) ? 'No readings yet.' : null;
  const picks = (list: Service[]) => list.filter((service) => selected === 'all' || service.id === selected);
  // Held readings are of no use for other services: the chart then stands still on the new ones, unless it is gone.
  if (hold && (empty || namesOf(hold.services) !== namesOf(services))) {
    const stays = !empty && picks(services).some((service) => service.points.length > 0);
    setHold(stays ? { ...hold, services } : null);
  }
  if (empty) {
    return (
      <Stack gap={20}>
        <PageHeader title="Live" />
        <Card>
          <EmptyState icon="gauge" title={empty} />
        </Card>
      </Stack>
    );
  }

  const shown = picks(services);
  const charted = hold?.services ?? services;
  const grip = (part: 'focus' | 'pointer', on: boolean) =>
    setHold((now) => {
      const next = { focus: now?.focus ?? false, pointer: now?.pointer ?? false, services: now?.services ?? services, [part]: on };
      return next.focus || next.pointer ? next : null;
    });
  const latest = shown.flatMap((service) => {
    const point = service.points.at(-1);
    return point ? [{ name: service.name, ms: point.ms }] : [];
  });
  const faults = latest.filter((entry) => faulting(entry.ms)).map((entry) => entry.name);
  const healthy = latest.length - faults.length;
  const ticks = ticksOf(shown);
  const drawn = picks(charted);
  const chartTicks = ticksOf(drawn);
  const series = drawn.map((service) => {
    const at = new Map(service.points.map((point) => [point.tick, point.ms]));
    // Its place among all services keeps the colour of a service when the others are filtered out.
    return { label: service.name, color: charted.indexOf(service) + 1, values: chartTicks.map((tick) => at.get(tick) ?? null) };
  });
  const lines: TerminalLine[] = ticks
    .slice(-6)
    .reverse()
    .flatMap((tick) =>
      shown.flatMap((service) => {
        const point = service.points.find((entry) => entry.tick === tick);
        if (!point) return [];
        const fault = faulting(point.ms);
        return [{ text: `${tick} ${service.name} ${point.ms} ms ${fault ? 'fault' : 'healthy'}`, kind: fault ? ('error' as const) : ('output' as const) }];
      }),
    );

  return (
    <Stack gap={20}>
      <PageHeader title="Live" note="Follow the response times and single out a fault." />
      {latest.length ? (
        // Without a role the banner is not read out each time the feed changes it.
        <Banner role={undefined} tone={faults.length ? 'danger' : 'positive'} icon={faults.length ? 'alert' : 'check-circle'} className="ui-live-banner">
          {faults.length ? `Fault: ${faults.join(', ')}` : 'All selected services healthy.'}
        </Banner>
      ) : null}
      <div className="ui-live-top">
        <Card>
          <div className="ui-live-pick">
            <Field label="Service" className="ui-live-select">
              <NativeSelect options={[{ value: 'all', label: 'All services' }, ...services.map(({ id, name }) => ({ value: id, label: name }))]} value={selected} onChange={setPicked} />
            </Field>
            <Popover label="Fault threshold" trigger={<DetailsTrigger />}>
              <Text>At 200 ms or more, check the service.</Text>
            </Popover>
          </div>
        </Card>
        <Card>
          <div className="ui-live-feed">
            <div
              ref={controls}
              className="ui-live-controls"
              onFocus={track}
              onBlur={(event) => {
                // A control that goes away names no next one; only a real move elsewhere forgets it.
                if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) focused.current = null;
              }}
            >
              <Switch label="Live feed" checked={!byHand} disabled={reduced} onChange={(on) => onPause(!on)} />
              <div className="ui-example-row">
                <Badge tone={byHand ? 'neutral' : 'positive'} dot>
                  {byHand ? 'Paused' : 'Running'}
                </Badge>
                {byHand ? (
                  <Button ref={step} size="sm" icon="refresh" onClick={onStep}>
                    Next tick
                  </Button>
                ) : null}
              </div>
              {reduced ? (
                <Text size="small" tone="muted">
                  Automatic updates off.
                </Text>
              ) : null}
            </div>
            {latest.length ? (
              <div className="ui-live-ring">
                <ProgressRing label="Healthy" value={healthy} max={latest.length} size={88} thickness={8} tone="positive">
                  {healthy}/{latest.length}
                </ProgressRing>
                <Text size="small" tone="muted">
                  Healthy
                </Text>
              </div>
            ) : (
              <Text tone="muted">No readings yet.</Text>
            )}
          </div>
        </Card>
      </div>
      <Card level={2} title="Latency" description="Milliseconds for each tick.">
        <div onFocus={() => grip('focus', true)} onBlur={() => grip('focus', false)} onPointerEnter={() => grip('pointer', true)} onPointerLeave={() => grip('pointer', false)}>
          <LineChart label="Latency" categories={chartTicks.map(String)} series={series} format={(value) => `${value} ms`} height={260} />
        </div>
      </Card>
      <Terminal title="Log" lines={lines} />
    </Stack>
  );
}
