import { useEffect, useRef, useState } from 'react';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { CopyButton } from '../components/Code';
import { DatePicker } from '../components/DatePicker';
import { ConfirmDialog, Sheet } from '../components/Dialog';
import { EmptyState } from '../components/EmptyState';
import { Field, FormRow } from '../components/Field';
import { Repeater } from '../components/Form';
import { Input, NumberInput } from '../components/Input';
import { MoneyInput } from '../components/MaskedInput';
import { Stack, Surface, Text } from '../components/Primitives';
import { PageHeader } from '../components/Shell';
import { Table } from '../components/Table';
import { formatCurrency, formatDate } from '../lib/format';
import { useMediaQuery } from '../lib/useMediaQuery';
import { PageState, type PageStateProps } from './PageState';
import './admin.css';
import './InvoiceSheet.css';

type Invoice = {
  id: string;
  buyer: string;
  due: Date;
  sent: boolean;
  lines: { name: string; count: number; price: number }[];
};

export type InvoiceSheetProps = PageStateProps & {
  invoice: Invoice | null;
  /** Takes the finished invoice with its total in cents; rejects to keep the draft. */
  onSend: (next: Omit<Invoice, 'sent'> & { total: number }) => Promise<void>;
};

/** A line as it is being written: a figure is null while its field is empty. */
type Draft = { name: string; count: number | null; price: number | null };

const LINE_PROBLEM = 'Enter an item, whole positive units and a positive price.';

const positive = (value: number | null): value is number => value !== null && Number.isSafeInteger(value) && value > 0;

/** What a line comes to, or null while it is not complete. */
function amountOf({ name, count, price }: Draft): number | null {
  if (!name.trim() || !positive(count) || !positive(price)) return null;
  return Number.isSafeInteger(count * price) ? count * price : null;
}

/** An invoice on paper: write the lines, check the total and send it. */
export function InvoiceSheet({ invoice, onSend, loading, error, onRetry }: InvoiceSheetProps) {
  if (loading || error) return <PageState title="Invoice" loading={loading} error={error} onRetry={onRetry} />;
  return (
    <Stack gap={20} className="ui-invoice">
      <PageHeader title="Invoice" />
      {invoice ? (
        <InvoicePaper key={invoice.id} invoice={invoice} onSend={onSend} />
      ) : (
        <Surface>
          <EmptyState icon="doc" title="Invoice not found." />
        </Surface>
      )}
    </Stack>
  );
}

function InvoicePaper({ invoice, onSend }: { invoice: Invoice; onSend: InvoiceSheetProps['onSend'] }) {
  const given = JSON.stringify([invoice.buyer, invoice.due.getTime(), invoice.sent, invoice.lines]);
  const [seen, setSeen] = useState(given);
  // Counts the new data this invoice got: a lock, a question or a late answer belongs to one version only.
  const [version, setVersion] = useState(0);
  const [due, setDue] = useState<Date | null>(invoice.due);
  const [lines, setLines] = useState<Draft[]>(() => invoice.lines.map((line) => ({ ...line })));
  const [sentVersion, setSentVersion] = useState<number | null>(null);
  const [asking, setAsking] = useState<number | null>(null);
  const [sheet, setSheet] = useState(false);
  const phone = useMediaQuery('(max-width: 40em)');
  const state = useRef<HTMLSpanElement>(null);
  const sent = invoice.sent || sentVersion === version;

  // New data for the same invoice replaces the draft; the lock and the question of the old one go with its version.
  if (given !== seen) {
    setSeen(given);
    setDue(invoice.due);
    setLines(invoice.lines.map((line) => ({ ...line })));
    setVersion(version + 1);
  }

  // The button that was pressed is gone once the invoice is sent, so the focus goes to what says so.
  useEffect(() => {
    if (sentVersion !== null && sent) state.current?.focus();
  }, [sentVersion, sent]);

  const amounts = lines.map(amountOf);
  const sum = amounts.reduce<number>((total, amount) => total + (amount ?? 0), 0);
  const total = lines.length && amounts.every((amount) => amount !== null) && Number.isSafeInteger(sum) ? sum : null;
  const complete = total !== null && due !== null;
  const lineProblem = !lines.length ? 'Add a line to send.' : total === null ? LINE_PROBLEM : undefined;

  const copyText = complete
    ? [
        `Invoice ${invoice.id}`,
        `Buyer: ${invoice.buyer}`,
        `Due: ${formatDate(due)}`,
        ...lines.map((line, index) => `${line.name.trim()} × ${line.count} at ${formatCurrency(line.price ?? 0)} = ${formatCurrency(amounts[index] ?? 0)}`),
        `Total: ${formatCurrency(total)}`,
      ].join('\n')
    : null;

  const send = async () => {
    if (total === null || due === null) return;
    try {
      await onSend({ id: invoice.id, buyer: invoice.buyer, due, lines: lines.map((line) => ({ name: line.name.trim(), count: line.count as number, price: line.price as number })), total });
    } catch {
      throw new Error('Invoice not sent. Try again.');
    }
    setSentVersion((latest) => Math.max(latest ?? version, version));
  };

  const actions = (
    <>
      {copyText === null ? null : <CopyButton label="Copy invoice" text={copyText} />}
      {sent ? null : (
        <Button
          variant="primary"
          icon="send"
          disabled={!complete}
          onClick={() => {
            setSheet(false);
            setAsking(version);
          }}
        >
          Send
        </Button>
      )}
    </>
  );

  return (
    <Stack gap={16}>
      <Surface className="ui-invoice-paper">
        <div className="ui-invoice-head">
          <div>
            <Text as="span" size="subheading" weight="semibold">
              Acme
            </Text>
            <Text as="span" size="small" tone="muted">
              Invoice {invoice.id}
            </Text>
          </div>
          <span role="status" tabIndex={-1} ref={state}>
            <Badge tone={sent ? 'positive' : 'neutral'}>{sent ? 'Sent' : 'Draft'}</Badge>
          </span>
        </div>

        <div className="ui-invoice-part">
          <FormRow minWidth={220}>
            <div>
              <Text as="span" size="small" tone="muted">
                Bill to
              </Text>
              <Text weight="medium">{invoice.buyer}</Text>
            </div>
            <Field label="Due date" error={due ? undefined : 'Choose a due date.'}>
              <DatePicker key={version} value={due} onChange={setDue} disabled={sent} />
            </Field>
          </FormRow>
        </div>

        {sent ? (
          <Table label="Invoice totals">
            <thead>
              <tr>
                <th scope="col">Item</th>
                <th scope="col" data-align="end">
                  Units
                </th>
                <th scope="col" data-align="end">
                  Unit price
                </th>
                <th scope="col" data-align="end">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, index) => (
                <tr key={index}>
                  <th scope="row">
                    <span className="ui-invoice-item">{line.name}</span>
                  </th>
                  <td data-align="end">{line.count}</td>
                  <td data-align="end">{formatCurrency(line.price ?? 0)}</td>
                  <td data-align="end">{formatCurrency(amounts[index] ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <>
            <div className="ui-invoice-part">
              <Field group label="Lines" error={lineProblem}>
                <Repeater key={version} label="Line" value={lines} onChange={setLines} create={(): Draft => ({ name: '', count: 1, price: null })}>
                  {(line, update) => {
                    // NumberInput puts the last number back over text that is none: take the number away instead.
                    const check = (typed: string) => {
                      const text = typed.trim().replace(',', '.');
                      if (text && !Number.isFinite(Number(text))) update({ ...line, count: null });
                    };
                    return (
                      <div className="ui-invoice-line">
                        <Field label="Item">
                          <Input value={line.name} onChange={(name) => update({ ...line, name })} />
                        </Field>
                        <Field label="Units">
                          <NumberInput
                            value={line.count}
                            onChange={(count) => update({ ...line, count })}
                            onBlur={(event) => check(event.currentTarget.value)}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter') check(event.currentTarget.value);
                            }}
                            step={1}
                          />
                        </Field>
                        <Field label="Unit price">
                          <MoneyInput value={line.price} onChange={(price) => update({ ...line, price })} />
                        </Field>
                      </div>
                    );
                  }}
                </Repeater>
              </Field>
            </div>
            {lines.length ? (
              <Table label="Invoice totals">
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col" data-align="end">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line, index) => (
                    <tr key={index}>
                      <th scope="row">
                        <span className="ui-invoice-item">{line.name.trim() || `Line ${index + 1}`}</span>
                      </th>
                      <td data-align="end">{amounts[index] == null ? '—' : formatCurrency(amounts[index])}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : null}
          </>
        )}

        {!complete ? null : (
          <dl className="ui-sums ui-invoice-total">
            <div>
              <dt>Total</dt>
              <dd>{formatCurrency(total)}</dd>
            </div>
          </dl>
        )}
        {phone ? null : <div className="ui-invoice-actions">{actions}</div>}
      </Surface>

      {phone ? (
        <>
          <Button block onClick={() => setSheet(true)}>
            Actions
          </Button>
          <Sheet open={sheet} title="Actions" onClose={() => setSheet(false)}>
            <div className="ui-invoice-actions">{actions}</div>
          </Sheet>
        </>
      ) : null}
      <ConfirmDialog
        key={version}
        open={asking === version}
        title="Send invoice?"
        confirmLabel="Send"
        cancelLabel="Cancel"
        onConfirm={send}
        // An old send that ends late closes its own question only.
        onClose={() => setAsking((open) => (open === version ? null : open))}
      >
        {total === null ? null : `${invoice.buyer} gets an invoice for ${formatCurrency(total)}.`}
      </ConfirmDialog>
    </Stack>
  );
}
