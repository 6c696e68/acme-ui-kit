import { exampleShop } from '../../demo/exampleShop';
import { ChangeHistory } from '../../templates/ChangeHistory';
import { Forbidden } from '../../templates/Errors';
import { routeHref } from '../router';
import { ExampleAdmin, useExampleState } from './ExampleFrames';

export function ChangeHistoryDemo() {
  const { empty, denied, ...state } = useExampleState('Could not load changes.');
  if (denied) return <Forbidden homeHref={routeHref('/')} />;
  return (
    <ExampleAdmin current="audit">
      <ChangeHistory {...state} events={empty ? [] : exampleShop.A9.events} onInspect={() => undefined} />
    </ExampleAdmin>
  );
}
