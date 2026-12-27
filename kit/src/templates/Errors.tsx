import type { ReactNode } from 'react';
import { Button } from '../components/Button';
import type { IconName } from '../components/Icon';
import { Text, Tile } from '../components/Primitives';
import './templates.css';

export type ErrorPageProps = { icon: IconName; /** "404", or a word. */ code: string; title: string; children: ReactNode; /** The way out: one or two buttons. */ action?: ReactNode };

/** A whole page that says what went wrong and what to do now. */
export function ErrorPage({ icon, code, title, children, action }: ErrorPageProps) {
  return (
    <main className="ui-error-page">
      <Tile icon={icon} size="lg" tone="soft" />
      <Text size="eyebrow" tone="muted">
        {code}
      </Text>
      <Text as="h1" size="title">
        {title}
      </Text>
      <Text tone="muted">{children}</Text>
      {action ? <div className="ui-error-page-actions">{action}</div> : null}
    </main>
  );
}

export function NotFound({ homeHref }: { homeHref: string }) {
  return (
    <ErrorPage
      icon="search"
      code="404"
      title="There is no page here"
      action={
        <>
          <Button variant="primary" href={homeHref}>
            Go to the start
          </Button>
          <Button onClick={() => window.history.back()}>Back</Button>
        </>
      }
    >
      The address may have a typo, or the page has moved.
    </ErrorPage>
  );
}

export function Forbidden({ homeHref, onAsk }: { homeHref: string; onAsk?: () => void }) {
  return (
    <ErrorPage
      icon="lock"
      code="403"
      title="This page is not open to you"
      action={
        <>
          {onAsk ? (
            <Button variant="primary" onClick={onAsk}>
              Ask for access
            </Button>
          ) : null}
          <Button href={homeHref}>Go to the start</Button>
        </>
      }
    >
      Somebody who runs this workspace can let you in.
    </ErrorPage>
  );
}

export function ServerError({ onRetry, reference }: { onRetry: () => void; /** What support needs to find the case. */ reference?: string }) {
  return (
    <ErrorPage
      icon="alert"
      code="500"
      title="Something broke on our side"
      action={
        <Button variant="primary" icon="refresh" onClick={onRetry}>
          Try again
        </Button>
      }
    >
      Your work is safe, and we have been told.{reference ? <> If it happens again, send us this number: <code>{reference}</code>.</> : null}
    </ErrorPage>
  );
}

export function Maintenance({ until, onRetry }: { /** "14:30". */ until?: string; onRetry: () => void }) {
  return (
    <ErrorPage
      icon="tool"
      code="Maintenance"
      title="Back in a moment"
      action={
        <Button variant="primary" icon="refresh" onClick={onRetry}>
          Look again
        </Button>
      }
    >
      We are making Acme better.{until ? ` It should be open again by ${until}.` : ''}
    </ErrorPage>
  );
}
