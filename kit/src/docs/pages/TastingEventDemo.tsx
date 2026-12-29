import { exampleShop } from '../../demo/exampleShop';
import { TastingEvent } from '../../templates/TastingEvent';
import { ExampleShop, useExampleState } from './ExampleFrames';

export function TastingEventDemo() {
  const { empty, loading, error, onRetry } = useExampleState('Could not load tasting.');
  const data = exampleShop.W4;
  return (
    <ExampleShop current="tasting">
      <TastingEvent {...data} slots={empty ? [] : data.slots} loading={loading} error={error} onRetry={onRetry} onReserve={async () => {}} />
    </ExampleShop>
  );
}
