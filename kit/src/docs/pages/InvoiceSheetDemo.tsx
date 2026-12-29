import { useState } from 'react';
import { exampleShop } from '../../demo/exampleShop';
import { Forbidden } from '../../templates/Errors';
import { InvoiceSheet, type InvoiceSheetProps } from '../../templates/InvoiceSheet';
import { routeHref } from '../router';
import { ExampleAdmin, useExampleState } from './ExampleFrames';

export function InvoiceSheetDemo() {
  const { empty, denied, ...state } = useExampleState('Could not load invoice.');
  const [invoice, setInvoice] = useState<InvoiceSheetProps['invoice']>(() => exampleShop.N3.invoice);
  if (denied) return <Forbidden homeHref={routeHref('/')} />;
  return (
    <ExampleAdmin current="invoice">
      <InvoiceSheet {...state} invoice={empty ? null : invoice} onSend={async ({ id, buyer, due, lines }) => setInvoice({ id, buyer, due, lines, sent: true })} />
    </ExampleAdmin>
  );
}
