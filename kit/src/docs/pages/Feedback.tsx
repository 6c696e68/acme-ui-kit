import { useState } from 'react';
import { Alert, Banner } from '../../components/Alert';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { Meter, ProgressRing } from '../../components/Meter';
import { Grid, Spinner, Stack, Surface } from '../../components/Primitives';
import { Progress } from '../../components/Progress';
import { Skeleton } from '../../components/Skeleton';
import { DocPage, Example, Section } from '../Demo';

export function Feedback() {
  const [shown, setShown] = useState(true);
  const [neutralShown, setNeutralShown] = useState(true);
  const [accentShown, setAccentShown] = useState(true);
  const [sent, setSent] = useState(45);

  return (
    <DocPage title="Feedback" lead="How the interface says what happened, what is going on and what is missing.">
      <Section title="Alerts and banners" note="An alert sits next to what it is about. A banner is one line for the whole app.">
        <Example layout="column" code={`<Alert tone="danger" title="Payment failed" action={<Button size="sm">Update card</Button>}>…</Alert>
<Banner tone="accent" onClose={hide}>…</Banner>`}>
          <Alert tone="accent" title="New export format">
            Reports can now be downloaded as spreadsheets.
          </Alert>
          <Alert tone="positive">All 48 items were imported.</Alert>
          <Alert tone="warning" title="Three products are low on stock">
            Order again this week to avoid a gap.
          </Alert>
          <Alert tone="danger" title="The last payment failed" action={<Button size="sm">Update card</Button>}>
            The card ending in 4242 was declined.
          </Alert>
          {shown ? (
            <Alert tone="neutral" onClose={() => setShown(false)}>
              This one can be dismissed.
            </Alert>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => setShown(true)}>
              Show it again
            </Button>
          )}
        </Example>
        <Example layout="column" flush>
          {neutralShown ? (
            <Banner icon="spark" onClose={() => setNeutralShown(false)}>
              Your trial ends in 5 days. <a href="#/feedback">Choose a plan</a>
            </Banner>
          ) : null}
          {accentShown ? (
            <Banner tone="accent" icon="spark" onClose={() => setAccentShown(false)}>
              Export any report as a spreadsheet from the Reports page.
            </Banner>
          ) : null}
          <Banner tone="positive" icon="check-circle">
            All 48 items were imported.
          </Banner>
          <Banner tone="warning" icon="alert">
            Maintenance tonight from 22:00 to 23:00.
          </Banner>
          <Banner tone="danger" icon="close-circle">
            Payment failed. Update your card to keep the workspace open.
          </Banner>
        </Example>
        {!neutralShown || !accentShown ? (
          <Stack direction="row">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setNeutralShown(true);
                setAccentShown(true);
              }}
            >
              Show them again
            </Button>
          </Stack>
        ) : null}
      </Section>

      <Section title="Progress" note="A bar with a value for work whose length is known, without one while it is not. A meter is for how much is used.">
        <Example layout="column" code={`<Progress label="Uploading" value={45} showValue />
<Meter label="Storage" value={43} max={50} note="43 of 50 GB" />
<ProgressRing label="Profile" value={72} />`}>
          <div className="doc-form">
            <Progress label="Uploading 12 photos" value={sent} showValue />
            <Stack direction="row" gap={8}>
              <Button size="sm" variant="secondary" onClick={() => setSent(Math.max(0, sent - 25))}>
                Less
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setSent(Math.min(100, sent + 25))}>
                More
              </Button>
            </Stack>
            <Progress label="Preparing the export" />
            <Meter label="Seats" value={9} max={20} note="9 of 20" />
            <Meter label="Storage" value={43} max={50} note="43 of 50 GB" />
            <Meter label="Messages" value={9900} max={10000} note="9,900 of 10,000" />
          </div>
        </Example>
        <Example>
          <ProgressRing label="Profile" value={72} />
          <ProgressRing label="Goal" value={100} tone="positive" />
          <ProgressRing label="Tasks" value={3} max={8} size={48} thickness={5}>
            3/8
          </ProgressRing>
          <Spinner size="sm" label="Loading" />
          <Spinner label="Loading" />
          <Spinner size="lg" label="Loading" />
        </Example>
      </Section>

      <Section title="Loading and empty" note="A skeleton has the shape of what will come. An empty state says why there is nothing and what to do.">
        <Example layout="column" well code={`<Skeleton lines={3} />
<EmptyState title="No orders yet" action={<Button>Create order</Button>}>…</EmptyState>`}>
          <Grid min={280} gap={16}>
            <Surface padding={20} aria-busy="true" aria-label="Loading">
              <Stack gap={16}>
                <Stack direction="row" gap={12} align="center">
                  <Skeleton variant="circle" />
                  <Skeleton lines={2} />
                </Stack>
                <Skeleton variant="block" />
                <Skeleton lines={3} />
              </Stack>
            </Surface>
            <Surface>
              <EmptyState title="No orders yet" icon="cart" size="sm" action={<Button size="sm">Create order</Button>}>
                Orders from your shop and those you add by hand show up here.
              </EmptyState>
            </Surface>
            <Surface>
              <EmptyState
                title="The report did not load"
                icon="alert"
                tone="danger"
                size="sm"
                action={
                  <Button size="sm" variant="secondary" icon="refresh">
                    Try again
                  </Button>
                }
              >
                The connection was lost. Nothing was changed.
              </EmptyState>
            </Surface>
          </Grid>
        </Example>
      </Section>
    </DocPage>
  );
}
