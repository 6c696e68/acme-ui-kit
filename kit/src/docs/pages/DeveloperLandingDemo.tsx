import { exampleSite } from '../../demo/exampleSite';
import { DeveloperLanding } from '../../templates/DeveloperLanding';
import { SiteFrame, SiteHead } from '../../templates/SiteFrame';
import { exampleLinks } from '../exampleNav';
import { useExampleState } from './ExampleFrames';

export function DeveloperLandingDemo() {
  const { loading, error, onRetry, empty } = useExampleState('Could not load examples.');
  const { samples, steps, topics } = exampleSite.N7;
  return (
    <SiteFrame links={exampleLinks} head={<SiteHead links={exampleLinks} current="home" />}>
      <DeveloperLanding loading={loading} error={error} onRetry={onRetry} samples={empty ? [] : samples} steps={steps} topics={topics} />
    </SiteFrame>
  );
}
