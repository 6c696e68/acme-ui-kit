import { useState } from 'react';
import { exampleShop } from '../../demo/exampleShop';
import { Forbidden } from '../../templates/Errors';
import { StockCount, type StockCountProps } from '../../templates/StockCount';
import { routeHref } from '../router';
import { ExampleAdmin, useExampleState } from './ExampleFrames';

export function StockCountDemo() {
  const { empty, denied, ...state } = useExampleState('Could not load bins.');
  const [bins, setBins] = useState(exampleShop.A2.bins);

  if (denied) return <Forbidden homeHref={routeHref('/')} />;

  const count: StockCountProps['onCount'] = async ({ bin, counts }) => {
    setBins((before) =>
      before.map((entry) => (entry.id === bin ? { ...entry, finished: true, items: entry.items.map((item) => ({ ...item, actual: counts[item.product.id] ?? null })) } : entry)),
    );
  };

  return (
    <ExampleAdmin current="count">
      <StockCount {...state} bins={empty ? [] : bins} onCount={count} />
    </ExampleAdmin>
  );
}
