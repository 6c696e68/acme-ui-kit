import { useState } from 'react';
import { Button, IconButton } from '../../components/Button';
import { Field } from '../../components/Field';
import { Input } from '../../components/Input';
import { ContextMenu, Menu, MenuItem, MenuLabel, MenuSeparator } from '../../components/Menu';
import { Popover } from '../../components/Popover';
import { Stack, Surface, Text } from '../../components/Primitives';
import { Tooltip } from '../../components/Tooltip';
import { DocPage, Example, Section } from '../Demo';

export function Overlays() {
  const [last, setLast] = useState('Nothing chosen yet.');
  const [totals, setTotals] = useState(true);
  const [compact, setCompact] = useState(false);
  const [name, setName] = useState('Quarterly report');

  return (
    <DocPage
      title="Popovers and menus"
      lead="Floating layers are placed next to what opened them, flip when there is no room, stay on screen, and close on Escape or a press outside. They render at the end of the page, and still keep the theme of the place they were opened in."
    >
      <Section title="Popover" note="For content that is richer than a list of actions. Focus moves in, Tab stays inside, and focus returns to the trigger on close.">
        <Example
          code={`<Popover trigger={<Button icon="edit">Rename</Button>} label="Rename">
  {(close) => <form>…</form>}
</Popover>`}
        >
          <Popover trigger={<Button icon="edit">Rename</Button>} label="Rename">
            {(close) => (
              <form
                style={{ display: 'grid', gap: 12, width: 260 }}
                onSubmit={(event) => {
                  event.preventDefault();
                  close();
                }}
              >
                <Field label="Name">
                  <Input value={name} onChange={setName} data-autofocus="" />
                </Field>
                <Stack direction="row" gap={8} justify="end">
                  <Button size="sm" variant="ghost" onClick={close}>
                    Cancel
                  </Button>
                  <Button size="sm" variant="primary" type="submit">
                    Save
                  </Button>
                </Stack>
              </form>
            )}
          </Popover>
          <Popover trigger={<Button icon="info">Details</Button>} label="Details" placement="top">
            <div style={{ maxWidth: 240 }}>
              <Text weight="semibold">Storage</Text>
              <Text tone="muted" size="small" as="p" style={{ margin: '4px 0 0' }}>
                38.2 GB of 100 GB used. Files in the bin count until they are removed for good.
              </Text>
            </div>
          </Popover>
          <Popover trigger={<Button>Opens to the right</Button>} label="Side" placement="right-start">
            <Text size="small">Placed beside its trigger, and flipped when the edge is too close.</Text>
          </Popover>
          <Text tone="muted" size="small">
            Saved name: {name || 'none'}
          </Text>
        </Example>
        <Example title="Inside a dark island" theme="dark" code={`<div data-theme="dark">\n  <Popover …/>\n</div>`}>
          <Popover trigger={<Button>Open in dark</Button>} label="Dark panel">
            <Text size="small">This panel is rendered at the end of the page and is still dark.</Text>
          </Popover>
          <Menu trigger={<Button iconEnd="chevron-down">Menu in dark</Button>}>
            <MenuItem icon="copy">Copy</MenuItem>
            <MenuItem icon="link">Copy link</MenuItem>
          </Menu>
        </Example>
      </Section>

      <Section title="Menu" note="ArrowDown opens on the first item, ArrowUp on the last. Arrows wrap, typing jumps to a label, a disabled item is skipped.">
        <Example
          code={`<Menu trigger={<Button iconEnd="chevron-down">Actions</Button>}>
  <MenuLabel>Order</MenuLabel>
  <MenuItem icon="edit" shortcut="E" onSelect={edit}>Edit</MenuItem>
  <MenuSeparator />
  <MenuItem icon="trash" tone="danger" onSelect={remove}>Delete</MenuItem>
</Menu>`}
        >
          <Menu trigger={<Button iconEnd="chevron-down">Actions</Button>}>
            <MenuLabel>Order</MenuLabel>
            <MenuItem icon="edit" shortcut="E" onSelect={() => setLast('Edit')}>
              Edit
            </MenuItem>
            <MenuItem icon="copy" shortcut="D" onSelect={() => setLast('Duplicate')}>
              Duplicate
            </MenuItem>
            <MenuItem icon="download" disabled>
              Export, not available
            </MenuItem>
            <MenuItem icon="external" href="#/overlays">
              Open in a new place
            </MenuItem>
            <MenuSeparator />
            <MenuItem icon="trash" tone="danger" onSelect={() => setLast('Delete')}>
              Delete
            </MenuItem>
          </Menu>
          <Menu trigger={<IconButton icon="more" label="More actions" />} placement="bottom-end">
            <MenuItem icon="pin" onSelect={() => setLast('Pin')}>
              Pin to top
            </MenuItem>
            <MenuItem icon="bell" onSelect={() => setLast('Mute')}>
              Mute for a week
            </MenuItem>
          </Menu>
          <Menu trigger={<Button variant="outline" icon="filter">View</Button>}>
            <MenuLabel>Show</MenuLabel>
            <MenuItem checked={totals} keepOpen onSelect={() => setTotals(!totals)}>
              Totals row
            </MenuItem>
            <MenuItem checked={compact} keepOpen onSelect={() => setCompact(!compact)}>
              Compact rows
            </MenuItem>
          </Menu>
          <Text tone="muted" size="small" aria-live="polite">
            Last action: {last}
          </Text>
        </Example>
      </Section>

      <Section title="Context menu" note="Right click, long press, or the menu key on the area.">
        <Example layout="block" code={`<ContextMenu items={<><MenuItem>Rename</MenuItem></>}>\n  <FileRow />\n</ContextMenu>`}>
          <ContextMenu
            items={
              <>
                <MenuItem icon="edit" onSelect={() => setLast('Rename')}>
                  Rename
                </MenuItem>
                <MenuItem icon="download" onSelect={() => setLast('Download')}>
                  Download
                </MenuItem>
                <MenuSeparator />
                <MenuItem icon="trash" tone="danger" onSelect={() => setLast('Move to bin')}>
                  Move to bin
                </MenuItem>
              </>
            }
          >
            <Surface variant="box" tabIndex={0} style={{ display: 'grid', placeItems: 'center', minHeight: 120, padding: 20, textAlign: 'center' }}>
              <Text tone="muted">Right click anywhere in this area</Text>
            </Surface>
          </ContextMenu>
        </Example>
      </Section>

      <Section title="Tooltip" note="A short explanation of a control. It shows after the pointer rests, at once on keyboard focus, and never on touch.">
        <Example code={`<Tooltip label="Delete forever">\n  <IconButton icon="trash" label="Delete" />\n</Tooltip>`}>
          <Tooltip label="Delete forever">
            <IconButton icon="trash" label="Delete" variant="outline" />
          </Tooltip>
          <Tooltip label="Copy link" placement="bottom">
            <IconButton icon="link" label="Copy link" variant="outline" />
          </Tooltip>
          <Tooltip label="Only people in your workspace can open a link that was shared this way." placement="right">
            <Button variant="ghost" icon="help">
              Who can see this?
            </Button>
          </Tooltip>
          <Tooltip label="Save  ⌘S" delay={0}>
            <Button variant="primary">Save</Button>
          </Tooltip>
        </Example>
      </Section>
    </DocPage>
  );
}
