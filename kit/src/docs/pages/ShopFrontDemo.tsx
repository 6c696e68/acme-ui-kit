import { exampleShop } from '../../demo/exampleShop';
import { ShopFront } from '../../templates/ShopFront';
import { itemHref } from '../exampleNav';
import { routeHref } from '../router';
import { ExampleShop, useExampleState } from './ExampleFrames';

export function ShopFrontDemo() {
  const { loading, error, onRetry, empty } = useExampleState('Could not load the shop.');
  const { products, season } = exampleShop.W1;
  return (
    <ExampleShop current="shop">
      <ShopFront loading={loading} error={error} onRetry={onRetry} products={empty ? [] : products} season={{ ...season, href: routeHref('/templates/tasting') }} itemHref={itemHref} />
    </ExampleShop>
  );
}
