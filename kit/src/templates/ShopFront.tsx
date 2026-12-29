import { useRef, useState } from 'react';
import { Badge } from '../components/Badge';
import { Button, IconButton } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { Field } from '../components/Field';
import { Icon } from '../components/Icon';
import { Grid, Text, VisuallyHidden } from '../components/Primitives';
import { NativeSelect } from '../components/Select';
import { RangeSlider } from '../components/Slider';
import { Band } from '../components/site/Band';
import { formatCurrency } from '../lib/format';
import { PageState, type PageStateProps } from './PageState';
import type { Product } from './shop';
import './examples.css';
import './ShopFront.css';

export type ShopFrontProps = PageStateProps & {
  products: Product[];
  /** What the shop is showing off now, and where to read about it. */
  season: { title: string; note: string; href: string };
  itemHref: (id: string) => string;
};

const ALL = 'all';
/** Every category from the data carries the mark, so none can be taken for "all". */
const optionValue = (category: string) => `=${category}`;
const STEP = 10;

/** A drawn picture of the goods, one for each category. */
function ProductArt({ category }: { category: string }) {
  const pack = <span className="ui-example-pack" />;
  const cup = <span className="ui-example-tea" />;
  return (
    <div className="ui-example-art ui-shop-art" data-category={category} aria-hidden="true">
      {category === 'Tea' ? (
        <>
          {pack}
          {cup}
        </>
      ) : category === 'Tableware' ? (
        <>
          {cup}
          {cup}
        </>
      ) : category === 'Gifts' ? (
        <>
          {pack}
          {pack}
          {cup}
        </>
      ) : (
        <Icon name="wand" className="ui-shop-tool" />
      )}
    </div>
  );
}

function Catalogue({ products, itemHref }: Pick<ShopFrontProps, 'products' | 'itemHref'>) {
  const prices = products.map((product) => product.price);
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  // The thumbs count steps from the lowest price. The last step is the highest price itself, so no sum passes it.
  const steps = Math.ceil((high - low) / STEP);
  const priceAt = (step: number) => (step < steps ? low + step * STEP : high);
  const [category, setCategory] = useState(ALL);
  const [range, setRange] = useState<[number, number]>([0, steps]);
  const from = priceAt(range[0]);
  const to = priceAt(range[1]);
  const filters = useRef<HTMLDivElement>(null);
  const categories = [...new Set(products.map((product) => product.category))];
  const shown = products.filter((product) => (category === ALL || optionValue(product.category) === category) && product.price >= from && product.price <= to);

  const clear = () => {
    // The button goes away with the message; the focus goes to the first filter.
    filters.current?.querySelector('select')?.focus();
    setCategory(ALL);
    setRange([0, steps]);
  };

  return (
    <div className="ui-shop-layout">
      <div ref={filters} className="ui-shop-filters">
        <Field label="Category">
          <NativeSelect options={[{ value: ALL, label: 'All categories' }, ...categories.map((value) => ({ value: optionValue(value), label: value }))]} value={category} onChange={setCategory} />
        </Field>
        <Field label="Price" group>
          {low === high ? (
            <Text as="p">{formatCurrency(low)}</Text>
          ) : (
            <div className="ui-shop-price">
              <Text as="p" size="small" tone="muted">
                {formatCurrency(from)} – {formatCurrency(to)}
              </Text>
              <RangeSlider value={range} onChange={setRange} max={steps} thumbLabels={['Minimum price', 'Maximum price']} format={(step) => formatCurrency(priceAt(step))} />
            </div>
          )}
        </Field>
      </div>
      <div className="ui-example-stack">
        <Text as="p" size="small" tone="muted" role="status">
          {shown.length === 1 ? '1 product' : `${shown.length} products`}
        </Text>
        {shown.length === 0 ? (
          <div className="ui-example-row">
            <Text as="p">No products in this range.</Text>
            <Button onClick={clear}>Clear filters</Button>
          </div>
        ) : (
          <Grid min={220}>
            {shown.map((product) => (
              <Card key={product.id} level={2} className="ui-shop-card" title={product.name} action={<IconButton size="sm" variant="secondary" icon="arrow-right" label={`View ${product.name}`} href={itemHref(product.id)} />}>
                <ProductArt category={product.category} />
                <div className="ui-shop-meta">
                  <Text as="span" weight="semibold">
                    {formatCurrency(product.price)}
                  </Text>
                  <Badge>{product.category}</Badge>
                </div>
              </Card>
            ))}
          </Grid>
        )}
      </div>
    </div>
  );
}

/** The tea shop: what is in season, and everything on sale by category and price. */
export function ShopFront({ products, season, itemHref, loading, error, onRetry }: ShopFrontProps) {
  if (loading || error) {
    return (
      <Band>
        <PageState title="Tea shop" loading={loading} error={error} onRetry={onRetry} />
      </Band>
    );
  }
  // A price that is not a whole number of cents cannot be compared or shown.
  const priced = products.filter((product) => Number.isSafeInteger(product.price) && product.price >= 0);
  const title = (
    <VisuallyHidden>
      <Text as="h1">Tea shop</Text>
    </VisuallyHidden>
  );
  if (priced.length === 0) {
    return (
      <Band>
        {title}
        <EmptyState icon="cup" title="The shop is empty." />
      </Band>
    );
  }
  return (
    <>
      {title}
      <Band tone="box" title={season.title} note={season.note} className="ui-shop-season">
        <div className="ui-shop-season-action">
          <Button variant="secondary" icon="calendar" href={season.href}>
            See times
          </Button>
        </div>
      </Band>
      <Band className="ui-shop-catalogue">
        {/* Other goods start the filters afresh. */}
        <Catalogue key={JSON.stringify(priced)} products={priced} itemHref={itemHref} />
      </Band>
    </>
  );
}
