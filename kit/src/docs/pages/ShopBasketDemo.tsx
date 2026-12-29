import { useState } from 'react';
import { examples } from '../../demo/examples';
import { exampleShop } from '../../demo/exampleShop';
import { ShopBasket } from '../../templates/ShopBasket';
import type { OrderLine } from '../../templates/shop';
import { routeHref } from '../router';
import { ExampleShop, useExampleState } from './ExampleFrames';

export function ShopBasketDemo() {
  const { loading, error, onRetry, empty } = useExampleState('Could not load basket.');
  const [lines, setLines] = useState(() => examples.readBasket());

  const save = async (next: OrderLine[]) => {
    await examples.saveBasket(next);
    setLines(examples.readBasket());
  };

  return (
    <ExampleShop current="basket">
      <ShopBasket
        key={empty ? 'empty' : 'basket'}
        loading={loading}
        error={error}
        onRetry={onRetry}
        lines={empty ? [] : lines}
        {...exampleShop.W3}
        shopHref={routeHref('/templates/shop')}
        checkoutHref={routeHref('/forms/examples')}
        onSave={save}
      />
    </ExampleShop>
  );
}
