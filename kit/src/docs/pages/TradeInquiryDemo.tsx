import { exampleShop } from '../../demo/exampleShop';
import { TradeInquiry } from '../../templates/TradeInquiry';
import { ExampleShop, useExampleState } from './ExampleFrames';

export function TradeInquiryDemo() {
  const { empty, loading, error, onRetry } = useExampleState('Could not load wholesale.');
  const data = exampleShop.W5;
  return (
    <ExampleShop current="wholesale">
      <TradeInquiry
        {...data}
        volumes={empty ? [] : data.volumes}
        loading={loading}
        error={error}
        onRetry={onRetry}
        // This address shows how a refused field looks.
        onSubmit={async ({ email }) => (email.trim() === 'blocked@example.com' ? { errors: { email: 'Check this address.' } } : undefined)}
      />
    </ExampleShop>
  );
}
