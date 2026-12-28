import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { Skeleton } from '../components/Skeleton';
import { Stack, VisuallyHidden } from '../components/Primitives';
import { PageHeader } from '../components/Shell';

export type PageStateProps = {
  /** Whether the page is still waiting for its data. */
  loading?: boolean;
  /** Why the data could not be loaded; shows instead of the page. */
  error?: string | null;
  /** Tries to load the data again; shows a button when given. */
  onRetry?: () => void;
};

/** What a page shows in place of its data while it loads, or when loading it failed. */
export function PageState({ title, loading, error, onRetry, className }: PageStateProps & { title: string; className?: string }) {
  return (
    <Stack gap={20} className={className}>
      <PageHeader title={title} />
      {error ? (
        <Card>
          <EmptyState
            size="sm"
            icon="alert"
            tone="danger"
            title="This page did not load"
            action={
              onRetry ? (
                <Button size="sm" variant="secondary" icon="refresh" onClick={onRetry}>
                  Try again
                </Button>
              ) : undefined
            }
          >
            {error}
          </EmptyState>
        </Card>
      ) : loading ? (
        <Card aria-busy="true">
          <Skeleton lines={4} />
          <span role="status">
            <VisuallyHidden>Loading</VisuallyHidden>
          </span>
        </Card>
      ) : null}
    </Stack>
  );
}
