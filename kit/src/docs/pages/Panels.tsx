import { useRef, useState } from 'react';
import { Button } from '../../components/Button';
import { HoverCard } from '../../components/HoverCard';
import { ScrollArea } from '../../components/ScrollArea';
import { Splitter } from '../../components/Splitter';
import { Tour, type TourStep } from '../../components/Tour';
import { Stack, Surface, Text } from '../../components/Primitives';
import { DocPage, Example, Section } from '../Demo';

export function Panels() {
  const [tourOpen, setTourOpen] = useState(false);
  const [tourEnd, setTourEnd] = useState('The tour has not run yet.');
  const workspace = useRef<HTMLDivElement>(null);
  const billing = useRef<HTMLDivElement>(null);

  const steps: TourStep[] = [
    {
      target: workspace,
      title: 'Your workspace',
      text: 'Everything the team shares lives here. The tour scrolls each target into view and lights it through the scrim.',
      placement: 'bottom',
    },
    {
      target: billing,
      title: 'Billing',
      text: 'Plan, invoices and payment methods sit together, so a change takes one visit.',
      placement: 'bottom',
    },
    {
      target: '#panels-tour-help',
      title: 'Help',
      text: 'When a step has no target on the page it is passed over; this one is found by its selector.',
      placement: 'bottom',
    },
  ];

  const finishTour = (reason: 'done' | 'skip') => {
    setTourOpen(false);
    setTourEnd(reason === 'done' ? 'Tour finished on the last step.' : 'Tour skipped.');
  };

  return (
    <DocPage
      title="Panels and guides"
      lead="Hover cards, guided tours, resizable panes and scrolling areas: the parts that show a little more without leaving the page."
    >
      <Section title="HoverCard" note="It opens after a short rest of the mouse or at once on keyboard focus, and stays open while the pointer is inside it. A touch tap opens nothing, so the trigger still works.">
        <Example
          code={`<HoverCard trigger={<Button variant="outline">Acme Studio</Button>} label="About Acme Studio" delay={250}>
  <Stack gap={4}>
    <Text weight="semibold">Acme Studio</Text>
    <Text size="small" tone="muted">A shared workspace for the whole team.</Text>
  </Stack>
</HoverCard>`}
        >
          <HoverCard trigger={<Button variant="outline">Acme Studio</Button>} label="About Acme Studio" delay={250}>
            <Stack gap={4} className="doc-narrow" data-width="240">
              <Text weight="semibold">Acme Studio</Text>
              <Text size="small" tone="muted" as="p">
                A shared workspace for plans, files and the people working on them. Move the pointer into this card
                and it stays open.
              </Text>
            </Stack>
          </HoverCard>
        </Example>
      </Section>

      <Section title="Tour" note="The current target is scrolled into view and lit through a scrim. Focus moves into the panel, Escape skips, and focus returns when the tour ends.">
        <Example
          layout="column"
          code={`<Tour open={open} onClose={(reason) => setOpen(false)} steps={[
  { target: workspaceRef, title: 'Your workspace', text: '…', placement: 'bottom' },
  { target: '#panels-tour-help', title: 'Help', text: '…' },
]} />`}
        >
          <Stack direction="row" gap={8} wrap align="center">
            <Button onClick={() => setTourOpen(true)}>Start tour</Button>
            <Text size="small" tone="muted">
              {tourEnd}
            </Text>
          </Stack>
          <div ref={workspace}>
            <Surface variant="box" padding={14}>
              <Text weight="semibold">Acme workspace</Text>
              <Text size="small" tone="muted" as="p">
                Recent files, shared folders and the people who can open them.
              </Text>
            </Surface>
          </div>
          <div ref={billing}>
            <Surface variant="box" padding={14}>
              <Text weight="semibold">Billing</Text>
              <Text size="small" tone="muted" as="p">
                Plan, invoices and payment methods in one place.
              </Text>
            </Surface>
          </div>
          <div id="panels-tour-help">
            <Surface variant="box" padding={14}>
              <Text weight="semibold">Help</Text>
              <Text size="small" tone="muted" as="p">
                Guides and answers from the Acme team.
              </Text>
            </Surface>
          </div>
          <Tour open={tourOpen} onClose={finishTour} steps={steps} />
        </Example>
      </Section>

      <Section title="Splitter" note="Drag the separator or use its arrow keys. Below 40rem of the splitter’s own width the panes stack and the separator goes away.">
        <Example
          layout="block"
          code={`<Splitter label="Plan details" defaultValue={50}
  start={<Surface variant="box" padding={14}>…</Surface>}
  end={<Surface variant="box" padding={14}>…</Surface>} />`}
        >
          <Splitter
            label="Plan details"
            defaultValue={50}
            start={
              <Surface variant="box" padding={14} style={{ minHeight: '8rem' }}>
                <Text weight="semibold">Plan</Text>
                <Text size="small" tone="muted" as="p">
                  The Acme team plan includes shared workspaces, version history and priority support. Drag the handle
                  to give this pane more room.
                </Text>
              </Surface>
            }
            end={
              <Surface variant="box" padding={14} style={{ minHeight: '8rem' }}>
                <Text weight="semibold">Usage this month</Text>
                <Text size="small" tone="muted" as="p">
                  128 GB of 200 GB stored, 14 of 25 seats active, and 3,200 automation runs left.
                </Text>
              </Surface>
            }
          />
        </Example>
      </Section>

      <Section title="ScrollArea" note="The fade follows the scroll position. Only while the content overflows is the box a focusable, labelled region.">
        <Example
          layout="block"
          code={`<ScrollArea label="Release notes" maxHeight={140}>
  <Stack gap={8}>…</Stack>
</ScrollArea>`}
        >
          <ScrollArea label="Release notes" maxHeight={140}>
            <Stack gap={8}>
              <Text weight="semibold">Release notes</Text>
              <Text size="small" tone="muted" as="p">
                Version 4.2 — Faster search, a quieter toolbar and a new billing summary.
              </Text>
              <Text size="small" tone="muted" as="p">
                Version 4.1 — Shared folders can be pinned to the workspace sidebar.
              </Text>
              <Text size="small" tone="muted" as="p">
                Version 4.0 — A fresh workspace switcher and improved keyboard shortcuts.
              </Text>
              <Text size="small" tone="muted" as="p">
                Version 3.9 — Invoice history now shows every receipt in one list.
              </Text>
              <Text size="small" tone="muted" as="p">
                Version 3.8 — Comments keep their place when a file is moved.
              </Text>
            </Stack>
          </ScrollArea>
        </Example>
      </Section>
    </DocPage>
  );
}
