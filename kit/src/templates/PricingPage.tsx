import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Text } from '../components/Primitives';
import { Band } from '../components/site/Band';
import { CtaBand, Faq } from '../components/site/Closing';
import { ComparisonTable } from '../components/site/Comparison';
import { PricingTable, type PricePlan } from '../components/site/Pricing';
import { SiteFrame, SiteHead, type SiteLinks } from './SiteFrame';

export type PricingPageProps = {
  links: SiteLinks;
  plans: Array<Omit<PricePlan, 'action'>>;
  /** What each plan has; the values are in the order of the plans. */
  comparison: Array<{ id: string; what: string; values: Array<string | boolean> }>;
  questions: Array<{ question: string; answer: string }>;
};

export function PricingPage({ links, plans, comparison, questions }: PricingPageProps) {
  return (
    <SiteFrame links={links} head={<SiteHead links={links} current="pricing" />}>
      <Band>
        <div className="ui-page-head">
          <Text as="h1" size="display">
            Prices that fit on one page
          </Text>
          <Text as="p" size="lead" tone="muted">
            Start free. Pay when it has become useful.
          </Text>
        </div>
        <PricingTable
          plans={plans.map((plan) => ({
            ...plan,
            action: () => (
              <Button block variant={plan.featured ? 'primary' : 'secondary'} href={links.register} aria-label={`Choose ${plan.name}`}>
                {plan.monthly === 0 ? 'Start free' : 'Choose it'}
              </Button>
            ),
          }))}
        />
      </Band>
      {comparison.length > 0 ? (
        <Band tone="box" title="Side by side">
          <Card flush>
            <ComparisonTable label="What the plans have" plans={plans.map(({ name, featured }) => ({ name, featured }))} groups={[{ rows: comparison }]} />
          </Card>
        </Band>
      ) : null}
      <Band title="Good questions">
        <Faq items={questions} />
      </Band>
      <Band>
        <CtaBand
          tint={5}
          title="Not sure yet?"
          note="Take the free plan. You can change it any day."
          actions={
            <Button size="lg" variant="light" href={links.register}>
              Start free
            </Button>
          }
        />
      </Band>
    </SiteFrame>
  );
}
