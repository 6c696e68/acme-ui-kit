import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { Card, StatTile } from '../components/Card';
import { Field, FormActions, FormRow, FormSection } from '../components/Field';
import { Form } from '../components/Form';
import { Input } from '../components/Input';
import { MoneyInput } from '../components/MaskedInput';
import { Stack } from '../components/Primitives';
import { PageHeader } from '../components/Shell';
import { Backdrop } from '../components/site/Backdrop';
import { formatCurrency } from '../lib/format';
import { useForm } from '../lib/useForm';
import { PageState, type PageStateProps } from './PageState';
import './examples.css';
import './VoucherStudio.css';

type Rule = { code: string; minimum: number; off: number };
type Draft = { code: string; minimum: number | null; off: number | null };

export type VoucherStudioProps = PageStateProps & {
  /** The voucher being edited; `null` when there is none yet. */
  rule: Rule | null;
  /** The basket the voucher is tried on, in cents. */
  subtotal: number;
  /** What shipping costs below `freeAt`, in cents. */
  fee: number;
  /** From this subtotal on, shipping is free; in cents. */
  freeAt: number;
  onSave: (rule: Rule) => Promise<void>;
};

const draftOf = (rule: Rule | null): Draft => ({ code: rule?.code ?? '', minimum: rule?.minimum ?? null, off: rule?.off ?? null });
const sameRule = (a: Rule | null, b: Rule | null) => a?.code === b?.code && a?.minimum === b?.minimum && a?.off === b?.off;
const amount = (value: number | null): value is number => value !== null && Number.isSafeInteger(value) && value >= 0;
const discountFits = ({ minimum, off }: Draft) => amount(minimum) && amount(off) && off > 0 && off <= minimum;

/** Sets up one fixed discount and tries it on a basket. */
export function VoucherStudio({ loading, error, onRetry, ...data }: VoucherStudioProps) {
  if (error || loading) return <PageState title="Voucher" loading={loading} error={error} onRetry={onRetry} />;
  return <VoucherView {...data} />;
}

function VoucherView({ rule, subtotal, fee, freeAt, onSave }: Omit<VoucherStudioProps, keyof PageStateProps>) {
  const formId = useId();
  // What Reset goes back to: the rule that was given, or the last one that was saved.
  const kept = useRef(rule);
  // The rule that was sent to be saved and has not come back through the props yet.
  const echo = useRef<Rule | null>(null);
  // Grows when the drafts are dropped: an amount field keeps its own text, so it starts again with a new key.
  const [round, setRound] = useState(0);
  const latest = useRef(round);
  const refocus = useRef('');
  // Gives up waiting for a save whose rule was replaced, so that it does not lock the form of the next one.
  const abandon = useRef<() => void>(undefined);
  // The face and the verdict follow a field once it is left, not every key.
  const [shown, setShown] = useState(() => draftOf(rule));
  const [test, setTest] = useState<number | null>(subtotal);
  const [tried, setTried] = useState<number | null>(subtotal);

  const form = useForm<Draft>({
    initial: draftOf(rule),
    validate: (values) => ({
      code: values.code.trim() ? '' : 'Enter a code.',
      off: discountFits(values) ? '' : 'Discount must be positive and no more than minimum.',
    }),
    onSubmit: async ({ code, minimum, off }) => {
      const next = { code: code.trim(), minimum: minimum!, off: off! };
      const sentIn = latest.current;
      echo.current = next;
      try {
        await Promise.race([onSave(next), new Promise<void>((resolve) => (abandon.current = resolve))]);
        // An answer that comes after other data arrived is not about that data.
        if (sentIn === latest.current) kept.current = next;
      } catch {
        if (echo.current === next) echo.current = null;
        return { message: 'Voucher not saved. Try again.' };
      }
    },
  });

  const restore = (next: Rule | null) => {
    kept.current = next;
    latest.current += 1;
    setRound(latest.current);
    form.reset(draftOf(next));
    abandon.current?.();
    setShown(draftOf(next));
    setTest(subtotal);
    setTried(subtotal);
  };

  // Another record drops the drafts. The rule we sent, handed back to us once, does not.
  const given = useRef({ rule, subtotal });
  useEffect(() => {
    const before = given.current;
    given.current = { rule, subtotal };
    if (before.subtotal === subtotal) {
      if (sameRule(before.rule, rule)) return;
      if (echo.current && sameRule(echo.current, rule)) {
        kept.current = rule;
        echo.current = null;
        return;
      }
    }
    // A field that is being typed in is replaced; the focus goes to the new one, which has the same id.
    refocus.current = document.activeElement?.id ?? '';
    echo.current = null;
    restore(rule);
  }, [rule?.code, rule?.minimum, rule?.off, subtotal]);

  useLayoutEffect(() => {
    if (refocus.current) document.getElementById(refocus.current)?.focus();
    refocus.current = '';
  }, [round]);

  const commit = () => setShown(form.values);
  const commitTest = () => setTried(test);

  const fits = discountFits(shown);
  const basket = amount(tried) ? tried : null;
  const eligible = fits && basket !== null && basket >= shown.minimum!;
  const total = eligible ? basket - shown.off! : (basket ?? 0);
  const rates = amount(fee) && amount(freeAt);
  const shipping = basket !== null && basket > 0 && basket < freeAt ? fee : 0;
  const code = shown.code.trim() || 'Your code';
  const offer = fits ? `${formatCurrency(shown.off!)} off` : 'No discount yet';
  const terms = fits ? `On baskets from ${formatCurrency(shown.minimum!)}` : 'Set a minimum and a discount';

  return (
    <Stack gap={20}>
      <PageHeader title="Voucher" note={rule ? 'Test a discount against a basket.' : 'Create your first voucher.'} />
      <div className="ui-voucher-layout">
        <Card className="ui-voucher-rules">
          <Form form={form} id={formId} aria-label="Voucher rules" onBlur={commit} onSubmitCapture={commit}>
            <FormSection title="Rules">
              <Field label="Code" error={form.errors.code}>
                <Input {...form.bind('code')} autoComplete="off" />
              </Field>
              <FormRow minWidth={130}>
                <Field label="Minimum">
                  <MoneyInput key={round} {...form.bind('minimum')} />
                </Field>
                <Field label="Discount" error={form.errors.off}>
                  <MoneyInput key={round} {...form.bind('off')} />
                </Field>
              </FormRow>
            </FormSection>
          </Form>
        </Card>
        <div className="ui-example-stack">
          <Backdrop tint={5} rounded className="ui-voucher-face" role="group" aria-label="Voucher preview">
            <span className="ui-voucher-brand">Acme voucher</span>
            <span key={offer} className="ui-voucher-offer ui-voucher-swap">
              {offer}
            </span>
            <span key={terms} className="ui-voucher-swap">
              {terms}
            </span>
            <span key={code} className="ui-voucher-code ui-voucher-swap">
              {code}
            </span>
          </Backdrop>
          <Field label="Test basket" error={basket === null ? 'Enter a nonnegative subtotal.' : undefined}>
            <MoneyInput key={round} value={test} onChange={setTest} onBlur={commitTest} onKeyDown={(event) => event.key === 'Enter' && commitTest()} />
          </Field>
          <Alert tone={eligible ? 'positive' : 'warning'} title={eligible ? 'Eligible' : 'Not eligible'}>
            {basket === null ? null : (
              <span key={total} className="ui-voucher-swap">
                {eligible ? 'Basket after discount: ' : 'Basket stays at '}
                <strong>{formatCurrency(total)}</strong>
              </span>
            )}
          </Alert>
          <StatTile label="Shipping" value={rates && basket !== null ? formatCurrency(shipping) : '—'} note={rates ? `Free from ${formatCurrency(freeAt)} before the discount` : 'Shipping amounts are not valid.'} />
        </div>
      </div>
      <FormActions align="end">
        <span role="status" className="ui-voucher-saved">
          {form.saved ? 'Voucher saved.' : ''}
        </span>
        <Button disabled={form.submitting} onClick={() => restore(kept.current)}>
          Reset
        </Button>
        <Button type="submit" form={formId} variant="primary" loading={form.submitting}>
          Save voucher
        </Button>
      </FormActions>
    </Stack>
  );
}
