import { useState } from 'react';
import { exampleShop } from '../../demo/exampleShop';
import { Forbidden } from '../../templates/Errors';
import { PriceBook } from '../../templates/PriceBook';
import { routeHref } from '../router';
import { ExampleAdmin, useExampleState } from './ExampleFrames';

export function PriceBookDemo() {
  const { empty, denied, ...state } = useExampleState('Could not load prices.');
  const [trade, setTrade] = useState(() => exampleShop.A5.trade);
  if (denied) return <Forbidden homeHref={routeHref('/')} />;
  const { products, cost } = exampleShop.A5;
  return (
    <ExampleAdmin current="prices">
      <PriceBook {...state} products={empty ? [] : products} trade={trade} cost={cost} onSave={async (changed) => setTrade((current) => ({ ...current, ...changed }))} />
    </ExampleAdmin>
  );
}
