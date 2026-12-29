import { useState } from 'react';
import { examples, productOf } from '../../demo/examples';
import { exampleShop } from '../../demo/exampleShop';
import { ProductSpotlight } from '../../templates/ProductSpotlight';
import { routeHref, useRouteQuery } from '../router';
import { ExampleShop, useExampleState } from './ExampleFrames';

/** The product page on the example shop's records: what is added goes into the same basket the basket page reads. */
function Item({ id }: { id: string }) {
  const { loading, error, onRetry, empty } = useExampleState('Could not load product.');
  const [basket, setBasket] = useState(() => examples.readBasket());
  const found = !empty && Object.hasOwn(exampleShop.W2, id) ? exampleShop.W2[id] : undefined;
  const inBasket = found ? (basket.find((line) => line.product.id === id)?.count ?? 0) : 0;
  const available = found && Object.hasOwn(examples.stock, id) ? Math.max(0, (examples.stock[id] ?? 0) - inBasket) : 0;

  const add = async (units: number) => {
    const now = examples.readBasket();
    const line = now.find((candidate) => candidate.product.id === id);
    const room = (examples.stock[id] ?? 0) - (line?.count ?? 0);
    if (!found || !Number.isSafeInteger(units) || units <= 0 || units > room) throw new Error(`The basket cannot take ${id}.`);
    if (line) line.count += units;
    else now.push({ product: { ...productOf(id) }, count: units });
    await examples.saveBasket(now);
    setBasket(examples.readBasket());
  };

  return (
    <ProductSpotlight
      loading={loading}
      error={error}
      onRetry={onRetry}
      product={found?.product ?? null}
      available={available}
      inBasket={inBasket}
      facts={found?.facts ?? []}
      care={found?.care ?? []}
      onAdd={add}
      basketHref={routeHref('/templates/basket')}
      shopHref={routeHref('/templates/shop')}
    />
  );
}

export function ProductSpotlightDemo() {
  const id = useRouteQuery('id') ?? 'p1';
  return (
    <ExampleShop current="item">
      <Item key={id} id={id} />
    </ExampleShop>
  );
}
