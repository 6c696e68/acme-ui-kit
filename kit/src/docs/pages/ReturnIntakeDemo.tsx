import { exampleShop } from '../../demo/exampleShop';
import { Forbidden } from '../../templates/Errors';
import { ReturnIntake } from '../../templates/ReturnIntake';
import { routeHref } from '../router';
import { ExampleAdmin, useExampleState } from './ExampleFrames';

export function ReturnIntakeDemo() {
  const { empty, denied, ...state } = useExampleState('Could not load return.');
  if (denied) return <Forbidden homeHref={routeHref('/')} />;
  return (
    <ExampleAdmin current="returns">
      <ReturnIntake {...state} order={empty ? null : exampleShop.A4.order} onReceive={async () => undefined} />
    </ExampleAdmin>
  );
}
