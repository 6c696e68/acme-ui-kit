import { useState } from 'react';
import { Badge } from '../components/Badge';
import { Button, IconButton } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable, type Column } from '../components/DataTable';
import { ConfirmDialog, Dialog } from '../components/Dialog';
import { Field, FormActions, FormRow } from '../components/Field';
import { Form } from '../components/Form';
import { MaskedInput } from '../components/MaskedInput';
import { Meter } from '../components/Meter';
import { Stack, Text, Tile } from '../components/Primitives';
import { useToast } from '../components/Toast';
import { formatCurrency, formatDate } from '../lib/format';
import { cardCodeProblem, cardProblem, expiryProblem } from '../lib/rules';
import { useForm, type FormConfig } from '../lib/useForm';

export type Plan = { name: string; /** In cents, for a month. */ price: number; renews: Date; seats: number; seatsUsed: number; storage: number; storageUsed: number };
/** What may be kept of a card. */
export type SavedCard = { last4: string; /** "0828". */ expiry: string };
export type Invoice = { id: string; date: Date; /** In cents. */ amount: number; status: 'Paid' | 'Due' };
export type CardValues = { card: string; expiry: string; code: string };

function CardForm({ onSubmit, onCancel }: { onSubmit: FormConfig<CardValues>['onSubmit']; onCancel: () => void }) {
  const form = useForm<CardValues>({
    initial: { card: '', expiry: '', code: '' },
    validate: ({ card, expiry, code }) => ({ card: cardProblem(card), expiry: expiryProblem(expiry), code: cardCodeProblem(code) }),
    onSubmit,
  });
  return (
    <Form form={form} aria-label="New card">
      <Field label="Card number" error={form.errors.card}>
        <MaskedInput {...form.bind('card')} mask="#### #### #### #### ###" iconStart="card" autoComplete="cc-number" placeholder="1234 1234 1234 1234" />
      </Field>
      <FormRow minWidth={120}>
        <Field label="Expires" error={form.errors.expiry}>
          <MaskedInput {...form.bind('expiry')} mask="## / ##" autoComplete="cc-exp" placeholder="MM / YY" />
        </Field>
        <Field label="Security code" error={form.errors.code}>
          <MaskedInput {...form.bind('code')} mask="####" autoComplete="cc-csc" placeholder="123" />
        </Field>
      </FormRow>
      <FormActions>
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" loading={form.submitting}>
          Save card
        </Button>
      </FormActions>
    </Form>
  );
}

export type BillingProps = {
  plan: Plan;
  card: SavedCard;
  invoices: Invoice[];
  onCard: FormConfig<CardValues>['onSubmit'];
  onCancelPlan: () => Promise<unknown>;
  onDownload: (invoice: Invoice) => void;
};

const COLUMNS: Column<Invoice>[] = [
  { key: 'id', header: 'Invoice' },
  { key: 'date', header: 'Date', render: (invoice) => formatDate(invoice.date), sortBy: (invoice) => invoice.date, optional: true },
  { key: 'status', header: 'Status', render: (invoice) => <Badge tone={invoice.status === 'Paid' ? 'positive' : 'warning'}>{invoice.status}</Badge> },
  { key: 'amount', header: 'Amount', align: 'end', render: (invoice) => formatCurrency(invoice.amount), sortBy: (invoice) => invoice.amount },
];

export function SettingsBilling({ plan, card, invoices, onCard, onCancelPlan, onDownload }: BillingProps) {
  const { toast } = useToast();
  const [saved, setSaved] = useState(card);
  const [ends, setEnds] = useState(false);
  const [dialog, setDialog] = useState<'card' | 'cancel' | null>(null);
  const close = () => setDialog(null);

  return (
    <Stack gap={20}>
      <Card
        level={2}
        title={`${plan.name} plan`}
        description={ends ? `Ends on ${formatDate(plan.renews)}. You keep everything until then.` : `${formatCurrency(plan.price)} a month, next on ${formatDate(plan.renews)}.`}
        action={
          ends ? (
            <Badge tone="warning">Cancelled</Badge>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => setDialog('cancel')}>
              Cancel plan
            </Button>
          )
        }
      >
        <Stack gap={16}>
          <Meter label="Seats" value={plan.seatsUsed} max={plan.seats} note={`${plan.seatsUsed} of ${plan.seats}`} />
          <Meter label="Storage" value={plan.storageUsed} max={plan.storage} note={`${plan.storageUsed} of ${plan.storage} GB`} />
        </Stack>
      </Card>
      <Card level={2} title="Payment">
        <div className="ui-pay-row">
          <Tile icon="card" tone="soft" />
          <span>
            <Text as="span">Card ending in {saved.last4}</Text>
            <Text as="span" size="small" tone="muted">
              Expires {saved.expiry.slice(0, 2)} / {saved.expiry.slice(2)}
            </Text>
          </span>
          <Button size="sm" onClick={() => setDialog('card')}>
            Change
          </Button>
        </div>
      </Card>
      <Card level={2} title="Invoices" flush>
        <DataTable label="Invoices" columns={COLUMNS} rows={invoices} rowKey={(invoice) => invoice.id} pageSize={5} rowActions={(invoice) => <IconButton size="sm" icon="doc" label={`Download ${invoice.id}`} onClick={() => onDownload(invoice)} />} />
      </Card>

      <Dialog open={dialog === 'card'} onClose={close} size="sm" icon="card" title="Change the card" description="The next payment is taken from it.">
        <CardForm
          onCancel={close}
          onSubmit={async (values) => {
            const problem = await onCard(values);
            if (problem) return problem;
            setSaved({ last4: values.card.slice(-4), expiry: values.expiry });
            close();
            toast({ tone: 'positive', title: 'The new card is saved' });
            return undefined;
          }}
        />
      </Dialog>
      <ConfirmDialog
        open={dialog === 'cancel'}
        onClose={close}
        danger
        title={`Cancel the ${plan.name} plan?`}
        confirmLabel="Cancel plan"
        cancelLabel="Keep it"
        onConfirm={async () => {
          await onCancelPlan();
          setEnds(true);
          toast({ title: `The plan ends on ${formatDate(plan.renews)}` });
        }}
      >
        It runs until {formatDate(plan.renews)}. After that the workspace moves to the free plan, and nothing is deleted.
      </ConfirmDialog>
    </Stack>
  );
}
