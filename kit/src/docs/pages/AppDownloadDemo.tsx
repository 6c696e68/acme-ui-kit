import { exampleSite } from '../../demo/exampleSite';
import { AppDownload } from '../../templates/AppDownload';
import { SiteFrame, SiteHead } from '../../templates/SiteFrame';
import { exampleLinks } from '../exampleNav';
import { useExampleState } from './ExampleFrames';

export function AppDownloadDemo() {
  const { empty, denied: _denied, ...state } = useExampleState('Could not load phone preview.');

  return (
    <SiteFrame links={exampleLinks} head={<SiteHead links={exampleLinks} current="home" />}>
      <AppDownload {...state} {...exampleSite.N6} messages={empty ? [] : exampleSite.N6.messages} appHref={exampleLinks.register} />
    </SiteFrame>
  );
}
