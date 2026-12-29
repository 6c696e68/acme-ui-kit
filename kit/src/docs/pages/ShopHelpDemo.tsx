import { exampleShop } from '../../demo/exampleShop';
import { ShopHelp } from '../../templates/ShopHelp';
import { ExampleShop, useExampleState } from './ExampleFrames';

export function ShopHelpDemo() {
  const { empty, denied, ...state } = useExampleState('Could not load answers.');
  return (
    <ExampleShop current="help">
      <ShopHelp {...state} answers={empty ? [] : exampleShop.W6.answers} onOpen={() => undefined} onRate={() => undefined} />
    </ExampleShop>
  );
}
