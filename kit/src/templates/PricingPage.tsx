import { Button } from '../components/Button';
import { DataTable } from '../components/DataTable';
import { Icon } from '../components/Icon';
import { Text, VisuallyHidden } from '../components/Primitives';
import { Band } from '../components/site/Band';
import { CtaBand, Faq } from '../components/site/Closing';
import { PricingTable, type PricePlan } from '../components/site/Pricing';
import { SiteFrame, SiteHead, type SiteLinks } from './SiteFrame';

export type PricingPageProps = {
  links: SiteLinks;
  plans: Array<Omit<PricePlan, 'action'>>;
  /** What each plan has; the values are in the order of the plans. */
  comparison: Array<{ id: string; what: string; values: Array<string | boolean> }>;
  questions: Array<{ question: string; answer: string }>;
};

const show = (value: string | boolean | undefined) =>
  typeof value === 'string' ? (
    value
  ) : (
    <span className="ui-has" data-has={value ? '' : undefined}>
      <Icon name={value ? 'check' : 'minus'} />
      <VisuallyHidden>{value ? 'Yes' : 'No'}</VisuallyHidden>
    </span>
  );

export function PricingPage({ links, plans, comparison, questions }: PricingPageProps) {
  return (
    <SiteFrame links={links} head={<SiteHead links={links} current="pricing" />}>
      <section className="ui-band">
        <div className="ui-site-wrap">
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
        </div>
      </section>
      <Band tone="box" title="Side by side">
        <DataTable label="What the plans have" rows={comparison} rowKey={(row) => row.id} columns={[{ key: 'what', header: 'What' }, ...plans.map((plan, index) => ({ key: plan.name, header: plan.name, render: (row: PricingPageProps['comparison'][number]) => show(row.values[index]) }))]} />
      </Band>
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
