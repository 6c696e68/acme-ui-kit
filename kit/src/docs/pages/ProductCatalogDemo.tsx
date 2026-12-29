import { useState } from 'react';
import { exampleShop } from '../../demo/exampleShop';
import { Forbidden } from '../../templates/Errors';
import { ProductCatalog } from '../../templates/ProductCatalog';
import { routeHref } from '../router';
import { ExampleAdmin, useExampleState } from './ExampleFrames';

export function ProductCatalogDemo() {
  const { empty, denied, ...state } = useExampleState('Could not load products.');
  const [products, setProducts] = useState(exampleShop.N1.products);
  if (denied) return <Forbidden homeHref={routeHref('/')} />;
  return (
    <ExampleAdmin current="products">
      <ProductCatalog
        {...state}
        products={empty ? [] : products}
        onSave={async (next) => setProducts((all) => all.map((product) => (product.id === next.id ? next : product)))}
      />
    </ExampleAdmin>
  );
}
