import { useState, type ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { formatCurrency } from '../../lib/format';
import { Badge } from '../Badge';
import { Icon } from '../Icon';
import { Text } from '../Primitives';
import { Segmented } from '../Segmented';
import './site.css';

export type PricePlan = {
  name: string;
  note: string;
  /** In cents, for a month: paid monthly, and paid for a year. */
  monthly: number;
  yearly: number;
  /** "per person". */
  unit?: string;
  features: string[];
  /** The one most people take. */
  featured?: boolean;
  action: (billing: Billing) => ReactNode;
};

export type Billing = 'monthly' | 'yearly';

const PERIODS = [
  { value: 'monthly' as const, label: 'Monthly' },
  { value: 'yearly' as const, label: 'Yearly' },
];

const whole = (cents: number): string => formatCurrency(cents).replace(/\.00$/, '');

/** The most a year saves over twelve single months, in whole percent. */
export const bestSaving = (plans: Array<Pick<PricePlan, 'monthly' | 'yearly'>>): number => Math.max(0, ...plans.map((plan) => (plan.monthly > 0 ? Math.floor(((plan.monthly - plan.yearly) * 100) / plan.monthly) : 0)));

/** The plans side by side, with a switch between paying by the month and by the year. */
export function PricingTable({ plans, defaultBilling = 'yearly', className }: { plans: PricePlan[]; defaultBilling?: Billing; className?: string }) {
  const [billing, setBilling] = useState<Billing>(defaultBilling);
  const saving = bestSaving(plans);
  return (
    <div className={cx('ui-pricing', className)}>
      <div className="ui-pricing-billing">
        <Segmented aria-label="Pay" options={PERIODS} value={billing} onChange={setBilling} />
        {saving > 0 ? <Badge tone="positive">Yearly saves up to {saving}%</Badge> : null}
      </div>
      <ul className="ui-plans">
        {plans.map((plan) => (
          <li key={plan.name} className="ui-plan" data-featured={plan.featured ? '' : undefined}>
            <div className="ui-plan-head">
              <Text as="h3" size="subheading">
                {plan.name}
              </Text>
              {plan.featured ? <Badge tone="accent">Most chosen</Badge> : null}
            </div>
            <Text as="p" size="small" tone="muted">
              {plan.note}
            </Text>
            <p className="ui-plan-price">
              <b>{whole(plan[billing])}</b>
              <span>
                {plan.monthly === 0 ? 'for good' : `${plan.unit ? `${plan.unit}, ` : ''}a month`}
                {plan.monthly > 0 && billing === 'yearly' ? <small>{whole(plan.yearly * 12)} paid once a year</small> : null}
              </span>
            </p>
            {plan.action(billing)}
            <ul className="ui-points">
              {plan.features.map((feature) => (
                <li key={feature}>
                  <Icon name="check" />
                  {feature}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
