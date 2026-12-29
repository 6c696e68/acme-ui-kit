import { exampleSite } from '../../demo/exampleSite';
import { CompanyStory } from '../../templates/CompanyStory';
import { SiteFrame, SiteHead } from '../../templates/SiteFrame';
import { exampleLinks } from '../exampleNav';
import { useExampleState } from './ExampleFrames';

export function CompanyStoryDemo() {
  const { loading, error, onRetry, empty } = useExampleState('Could not load the story.');
  const { years, team, figures, roles } = exampleSite.N8;
  return (
    <SiteFrame links={exampleLinks} head={<SiteHead links={exampleLinks} current="home" />}>
      <CompanyStory
        loading={loading}
        error={error}
        onRetry={onRetry}
        years={empty ? [] : years}
        team={team}
        figures={figures}
        roles={roles}
        onSubscribe={async ({ email }) => (email.trim().toLowerCase() === 'blocked@example.com' ? { message: 'Could not subscribe. Try again.' } : undefined)}
      />
    </SiteFrame>
  );
}
