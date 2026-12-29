import { useEffect, useState } from 'react';
import { servicePoints } from '../../demo/exampleShop';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { Forbidden } from '../../templates/Errors';
import { LiveMonitor } from '../../templates/LiveMonitor';
import { routeHref } from '../router';
import { ExampleAdmin, useExampleState } from './ExampleFrames';

export function LiveMonitorDemo() {
  const { empty, denied, ...state } = useExampleState('Could not load services.');
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(60);
  const step = () => setTick((now) => now + 1);
  const running = !paused && !reduced && !empty && !denied && !state.loading && !state.error;

  useEffect(() => {
    if (!running) return undefined;
    const timer = window.setInterval(step, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  if (denied) return <Forbidden homeHref={routeHref('/')} />;
  return (
    <ExampleAdmin current="live">
      <LiveMonitor {...state} services={empty ? [] : servicePoints(tick)} paused={paused} reduced={reduced} onPause={setPaused} onStep={step} />
    </ExampleAdmin>
  );
}
