import { exampleShop } from '../../demo/exampleShop';
import { Forbidden } from '../../templates/Errors';
import { VoucherStudio } from '../../templates/VoucherStudio';
import { routeHref } from '../router';
import { ExampleAdmin, useExampleState } from './ExampleFrames';

export function VoucherStudioDemo() {
  const { empty, denied, ...state } = useExampleState('Could not load voucher.');
  if (denied) return <Forbidden homeHref={routeHref('/')} />;
  const { rule, subtotal, fee, freeAt } = exampleShop.A6;
  return (
    <ExampleAdmin current="voucher">
      <VoucherStudio {...state} rule={empty ? null : rule} subtotal={subtotal} fee={fee} freeAt={freeAt} onSave={async () => {}} />
    </ExampleAdmin>
  );
}
