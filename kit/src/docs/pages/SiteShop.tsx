import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { Grid, Text } from '../../components/Primitives';
import { Countdown } from '../../components/site/Countdown';
import { Price } from '../../components/site/Price';
import { ProductCard } from '../../components/site/ProductCard';
import { DocPage, Example, Section } from '../Demo';

const OFFER_ENDS = Date.now() + 2 * 86400000 + 4 * 3600000 + 18 * 60000;

export function SiteShop() {
  return (
    <DocPage title="Shop blocks" lead="Prices, product cards and countdowns for shop pages.">
      <Section title="Prices" note="Amounts are integer minor units. The old price is struck through and read in words.">
        <Example title="Price" layout="column">
          <Price amount={2400} was={3000} per="per month" />
          <Price amount={1800} from per="each" size="sm" />
          <Price amount={0} freeLabel="Free" />
          <Price amount={2400} was={2000} size="lg" />
          <Price amount={Number.NaN} unknown="Price on request" />
        </Example>
      </Section>
      <Section title="Product cards" note="The name links to the product and covers the card; the action stays its own control.">
        <Example title="ProductCard" layout="block">
          <Grid min={220}>
            <ProductCard
              name="First flush Darjeeling, signed by the grower and packed the same week it is picked"
              href="#tea"
              art={<Icon name="cup" />}
              badge="Tea"
              rating={{ value: 4.8, count: 128 }}
              note="Light, floral and best in the morning."
              price={<Price amount={2400} was={3000} />}
              action={<Button size="sm" variant="secondary">Add to basket</Button>}
            />
            <ProductCard
              name="Stoneware mug"
              href="#mug"
              art={<Icon name="box" />}
              badge="Tableware"
              rating={{ value: 4.5, count: 32 }}
              note="Made to be held with two hands."
              price={<Price amount={1800} />}
              action={<Button size="sm" variant="secondary" disabled>Add to basket</Button>}
              soldOut
            />
          </Grid>
        </Example>
      </Section>
      <Section title="Countdown" note="It reads the clock at each tick, so a sleeping tab catches up when it wakes.">
        <Example title="Countdown" layout="block">
          <Countdown until={OFFER_ENDS} label="The tasting box offer ends in" doneText="The offer has ended." />
          <Text as="p" size="small" tone="muted">
            Acme ships within two days.
          </Text>
        </Example>
      </Section>
    </DocPage>
  );
}
