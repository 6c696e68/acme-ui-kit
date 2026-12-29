import { useEffect, useRef, useState } from 'react';
import { exampleShop } from '../../demo/exampleShop';
import { memberName } from '../../demo/examples';
import { CustomerProfile } from '../../templates/CustomerProfile';
import { Forbidden } from '../../templates/Errors';
import { routeHref } from '../router';
import { ExampleAdmin, useExampleState } from './ExampleFrames';

export function CustomerProfileDemo() {
  // A save still waiting when the page is left is dropped.
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);
  const wait = () => new Promise<void>((resolve) => timers.current.push(window.setTimeout(resolve, 600)));
  const { loading, error, onRetry, empty, denied } = useExampleState('Could not load customer.');
  // Copies: the records are shared with the other examples.
  const [customer, setCustomer] = useState(() => ({ ...exampleShop.N2.customer, groups: [...exampleShop.N2.customer.groups] }));
  const [notes, setNotes] = useState(() => [...exampleShop.N2.notes]);
  if (denied) return <Forbidden homeHref={routeHref('/')} />;
  const known = (id: string) => {
    if (id !== customer.id) throw new Error(`No customer ${id}.`);
  };
  return (
    <ExampleAdmin current="customer">
      <CustomerProfile
        loading={loading}
        error={error}
        onRetry={onRetry}
        customer={empty ? null : customer}
        orders={empty ? [] : exampleShop.N2.orders}
        notes={empty ? [] : notes}
        onNote={async (id, text) => {
          known(id);
          await wait();
          setNotes((before) => [...before, { id: `n${before.length + 1}`, author: memberName('m1'), time: 'Now', text }]);
        }}
        onGroups={async (id, groups) => {
          known(id);
          await wait();
          setCustomer((before) => ({ ...before, groups }));
        }}
      />
    </ExampleAdmin>
  );
}
