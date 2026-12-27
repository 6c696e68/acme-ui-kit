import { useState } from 'react';
import { Button, ButtonGroup, IconButton } from '../../components/Button';
import { Stack, Text } from '../../components/Primitives';
import { Backdrop } from '../../components/site/Backdrop';
import { DocPage, Example, Section } from '../Demo';

export function FormsButtons() {
  const [saving, setSaving] = useState(false);
  const [view, setView] = useState<'list' | 'grid' | 'board'>('list');
  const save = () => {
    setSaving(true);
    window.setTimeout(() => setSaving(false), 1600);
  };

  return (
    <DocPage
      title="Buttons"
      lead="One button component with nine looks and three heights. The large one is the download button of the landing page: 44 px tall, a full pill, and it lifts when the pointer is over it."
    >
      <Section title="Variants" note="Primary is the one action a screen is for. Strong is its monochrome twin. Everything else is secondary, outline or ghost.">
        <Example
          code={`<Button variant="primary">Save changes</Button>
<Button variant="strong">Continue</Button>
<Button>Cancel</Button>
<Button variant="outline">Export</Button>
<Button variant="ghost">Skip</Button>
<Button variant="soft">Invite</Button>
<Button variant="danger">Delete</Button>`}
        >
          <Button variant="primary">Save changes</Button>
          <Button variant="strong">Continue</Button>
          <Button>Cancel</Button>
          <Button variant="outline">Export</Button>
          <Button variant="ghost">Skip</Button>
          <Button variant="soft">Invite</Button>
          <Button variant="danger">Delete</Button>
        </Example>
        <Example
          title="On a backdrop"
          flush
          code={`<Backdrop tint={1}>
  <Button variant="light" size="lg" icon="download">Download</Button>
  <Button variant="glass" size="lg">Follow updates</Button>
</Backdrop>`}
        >
          <Backdrop tint={1} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, padding: 28, flex: 1, justifyContent: 'center' }}>
            <Button variant="light" size="lg" icon="download">
              Download
            </Button>
            <Button variant="glass" size="lg">
              Follow updates
            </Button>
            <IconButton variant="glass" size="lg" icon="sun" label="Switch theme" />
          </Backdrop>
          <Backdrop tint="night" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, padding: 28, flex: 1, justifyContent: 'center' }}>
            <Button variant="light" size="lg" icon="download">
              Download
            </Button>
            <Button variant="glass" size="lg">
              Source code
            </Button>
          </Backdrop>
        </Example>
      </Section>

      <Section title="Sizes" note="28, 36 and 44 px. Fields and selects use the same three heights, so a row of controls lines up.">
        <Example
          code={`<Button size="sm">Small</Button>
<Button size="md">Medium</Button>
<Button size="lg">Large</Button>`}
        >
          <Button variant="primary" size="sm">
            Small
          </Button>
          <Button variant="primary">Medium</Button>
          <Button variant="primary" size="lg">
            Large
          </Button>
          <Button size="sm">Small</Button>
          <Button>Medium</Button>
          <Button size="lg">Large</Button>
        </Example>
      </Section>

      <Section title="Icons and icon buttons" note="An icon button has no visible text, so it needs a label: it becomes the accessible name and the hover title.">
        <Example
          code={`<Button icon="plus" variant="primary">New order</Button>
<Button iconEnd="arrow-right">Next step</Button>
<IconButton icon="trash" label="Delete" />`}
        >
          <Button icon="plus" variant="primary">
            New order
          </Button>
          <Button icon="download" variant="outline">
            Export CSV
          </Button>
          <Button iconEnd="arrow-right" variant="strong">
            Next step
          </Button>
          <IconButton icon="edit" label="Edit" />
          <IconButton icon="trash" label="Delete" variant="outline" />
          <IconButton icon="more" label="More actions" variant="secondary" />
          <IconButton icon="plus" label="Add" variant="primary" />
          <IconButton icon="close" label="Close" size="sm" />
        </Example>
      </Section>

      <Section title="States" note="A loading button keeps its width and its focus, says it is busy, and ignores presses. A disabled link loses its address.">
        <Example
          code={`<Button variant="primary" loading={saving} onClick={save}>Save changes</Button>
<Button disabled>Disabled</Button>
<Button href="#/" disabled>Disabled link</Button>`}
        >
          <Button variant="primary" loading={saving} onClick={save}>
            {saving ? 'Saving' : 'Save changes'}
          </Button>
          <Button loading>Loading</Button>
          <Button disabled>Disabled</Button>
          <Button variant="primary" disabled>
            Disabled
          </Button>
          <Button href="#/" disabled variant="outline">
            Disabled link
          </Button>
        </Example>
      </Section>

      <Section title="Groups" note="A group keeps related buttons together; attached, it reads as one bar.">
        <Example
          code={`<ButtonGroup attached label="View">
  <Button aria-pressed={view === 'list'} icon="list">List</Button>
  <Button aria-pressed={view === 'grid'} icon="grid">Grid</Button>
</ButtonGroup>`}
        >
          <ButtonGroup attached label="View">
            <Button icon="list" variant={view === 'list' ? 'strong' : 'secondary'} aria-pressed={view === 'list'} onClick={() => setView('list')}>
              List
            </Button>
            <Button icon="grid" variant={view === 'grid' ? 'strong' : 'secondary'} aria-pressed={view === 'grid'} onClick={() => setView('grid')}>
              Grid
            </Button>
            <Button icon="board" variant={view === 'board' ? 'strong' : 'secondary'} aria-pressed={view === 'board'} onClick={() => setView('board')}>
              Board
            </Button>
          </ButtonGroup>
          <ButtonGroup label="Dialog actions">
            <Button>Cancel</Button>
            <Button variant="primary">Confirm</Button>
          </ButtonGroup>
        </Example>
      </Section>

      <Section title="Long labels and full width" note="A label that does not fit is cut with an ellipsis instead of pushing the layout.">
        <Example layout="column">
          <Stack gap={10} style={{ maxWidth: 320 }}>
            <Button block variant="primary" size="lg">
              Continue to payment
            </Button>
            <Button block variant="outline">
              Download the complete quarterly revenue report for every region as a spreadsheet
            </Button>
            <Text tone="muted" size="caption">
              Both buttons are 320 px wide.
            </Text>
          </Stack>
        </Example>
      </Section>
    </DocPage>
  );
}
