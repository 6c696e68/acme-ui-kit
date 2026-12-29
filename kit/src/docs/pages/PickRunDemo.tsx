import { exampleShop } from '../../demo/exampleShop';
import { Forbidden } from '../../templates/Errors';
import { PickRun } from '../../templates/PickRun';
import { routeHref } from '../router';
import { ExampleAdmin, useExampleState } from './ExampleFrames';

export function PickRunDemo() {
  const { empty, denied, ...state } = useExampleState('Could not load picking.');

  if (denied) return <Forbidden homeHref={routeHref('/')} />;

  return (
    <ExampleAdmin current="pick">
      {/* The run is a simulation: finishing it changes no order. */}
      <PickRun {...state} orders={empty ? [] : exampleShop.A3.orders} aisle={exampleShop.A3.aisle} onFinish={async () => {}} />
    </ExampleAdmin>
  );
}
