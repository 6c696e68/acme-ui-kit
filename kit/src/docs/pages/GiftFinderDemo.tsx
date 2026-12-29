import { exampleShop } from '../../demo/exampleShop';
import { GiftFinder } from '../../templates/GiftFinder';
import { itemHref } from '../exampleNav';
import { ExampleShop, useExampleState } from './ExampleFrames';

// Nothing is kept of what was found.
const onMatch = () => {};

export function GiftFinderDemo() {
  const { loading, error, onRetry, empty } = useExampleState('Could not load gifts.');
  const { choices, kinds, limits } = exampleShop.W7;
  return (
    <ExampleShop current="gift">
      <GiftFinder loading={loading} error={error} onRetry={onRetry} choices={empty ? [] : choices} kinds={kinds} limits={limits} itemHref={itemHref} onMatch={onMatch} />
    </ExampleShop>
  );
}
