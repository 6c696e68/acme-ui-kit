import { exampleSite } from '../../demo/exampleSite';
import { ProductLaunch } from '../../templates/ProductLaunch';
import { SiteFrame, SiteHead } from '../../templates/SiteFrame';
import { exampleLinks } from '../exampleNav';
import { useExampleState } from './ExampleFrames';

export function ProductLaunchDemo() {
  const { empty, denied: _denied, ...state } = useExampleState('Could not load the tour.');
  const { plans, features, people } = exampleSite.N5;

  return (
    <SiteFrame links={exampleLinks} head={<SiteHead links={exampleLinks} current="home" />}>
      {/* Nothing is stored: the answer stays on the page. */}
      <ProductLaunch {...state} plans={plans} features={empty ? [] : features} people={people} links={exampleLinks} onConsent={() => {}} />
    </SiteFrame>
  );
}
