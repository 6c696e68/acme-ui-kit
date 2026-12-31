import { useState } from 'react';
import { Button } from '../../components/Button';
import { InlineEdit } from '../../components/InlineEdit';
import { Input } from '../../components/Input';
import { MenuItem, MenuSeparator } from '../../components/Menu';
import { Stack, Text } from '../../components/Primitives';
import { SplitButton } from '../../components/SplitButton';
import { Toggle, ToggleGroup } from '../../components/Toggle';
import { Toolbar, ToolbarSeparator } from '../../components/Toolbar';
import { DocPage, Example, Section } from '../Demo';

export function FormsActions() {
  const [bold, setBold] = useState(true);
  const [italic, setItalic] = useState(false);
  const [view, setView] = useState<string[]>(['grid']);
  const [note, setNote] = useState('Ship the weekly invoice');
  const [saving, setSaving] = useState(false);

  const saveNote = async (next: string) => {
    setSaving(true);
    await new Promise((resolve) => window.setTimeout(resolve, 900));
    setSaving(false);
    if (next.trim() === '') return 'A note is required.';
    setNote(next);
    return undefined;
  };

  const controls = (
    <Stack gap={14} className="doc-narrow" data-width="480">
      <Toggle pressed={bold} onChange={setBold}>
        Bold
      </Toggle>
      <Toggle pressed={italic} onChange={setItalic}>
        Italic
      </Toggle>
      <Toggle icon="star" label="Favourite" defaultPressed />
      <Toggle icon="lock" disabled>
        Locked
      </Toggle>
      <ToggleGroup
        label="View"
        items={[
          { value: 'grid', label: 'Grid', icon: 'grid' },
          { value: 'list', label: 'List', icon: 'list', disabled: true },
          { value: 'board', label: 'Board', icon: 'board' },
        ]}
        value={view}
        onChange={setView}
      />
      <Toolbar label="Editor">
        <Button size="sm">Undo</Button>
        <Button size="sm" disabled>
          Redo
        </Button>
        <ToolbarSeparator />
        <Toggle icon="star" label="Favourite" />
        <Input aria-label="Find in page" placeholder="Find…" size="sm" />
      </Toolbar>
      <SplitButton
        variant="primary"
        onClick={() => setBold(true)}
        menuLabel="More save options"
        items={
          <>
            <MenuItem>Save as draft</MenuItem>
            <MenuItem>Save a copy</MenuItem>
            <MenuSeparator />
            <MenuItem tone="danger">Discard changes</MenuItem>
          </>
        }
      >
        Save
      </SplitButton>
      <InlineEdit label="Note" value={note} onSave={saveNote} placeholder="Add a note" />
    </Stack>
  );

  return (
    <DocPage
      title="Toolbars and toggles"
      lead="Toggles keep a state of their own, toggle groups share a list of pressed values, a toolbar roves one Tab stop over its controls while a text field keeps its own stop, a split button joins an action to its menu, and inline edit turns text into a field without moving the line."
    >
      <Section title="Toggle" note="A button with aria-pressed. Pressed takes the accent wash; icon-only toggles need a label.">
        <Example
          code={`<Toggle>Bold</Toggle>
<Toggle defaultPressed>Pinned</Toggle>
<Toggle icon="star" label="Favourite" defaultPressed />
<Toggle icon="lock" label="Locked" disabled />
<Toggle size="sm">Small</Toggle>
<Toggle size="lg">Large</Toggle>`}
        >
          <Toggle>Bold</Toggle>
          <Toggle defaultPressed>Pinned</Toggle>
          <Toggle icon="star" label="Favourite" defaultPressed />
          <Toggle icon="lock" label="Locked" disabled />
          <Toggle size="sm">Small</Toggle>
          <Toggle size="lg">Large</Toggle>
        </Example>
        <Example title="Controlled, on a light surface" theme="light" code={`const [pressed, setPressed] = useState(true);
<Toggle pressed={pressed} onChange={setPressed}>Bold</Toggle>
<Toggle pressed={!pressed} onChange={(next) => setPressed(!next)}>Italic</Toggle>`}>
          <Toggle pressed={bold} onChange={setBold}>
            Bold
          </Toggle>
          <Toggle pressed={!bold} onChange={(next) => setBold(!next)}>
            Italic
          </Toggle>
          <Toggle icon="star" label="Favourite" defaultPressed />
        </Example>
      </Section>

      <Section title="Toggle group" note="Any number of toggles can be pressed. The arrows move between them, skipping a disabled one, and the group has one Tab stop.">
        <Example
          code={`<ToggleGroup
  label="View"
  items={[
    { value: 'grid', label: 'Grid', icon: 'grid' },
    { value: 'list', label: 'List', icon: 'list', disabled: true },
    { value: 'board', label: 'Board', icon: 'board' },
  ]}
  defaultValue={['grid']}
/>`}
        >
          <ToggleGroup
            label="View"
            defaultValue={['grid']}
            items={[
              { value: 'grid', label: 'Grid', icon: 'grid' },
              { value: 'list', label: 'List', icon: 'list', disabled: true },
              { value: 'board', label: 'Board', icon: 'board' },
            ]}
          />
          <ToggleGroup
            label="Format"
            size="sm"
            defaultValue={['bold']}
            items={[
              { value: 'bold', label: 'Bold', icon: 'spark', iconOnly: true },
              { value: 'code', label: 'Code', icon: 'code', iconOnly: true },
            ]}
          />
        </Example>
      </Section>

      <Section title="Toolbar" note="One roving Tab stop over the bar's controls; Left, Right, Home and End move over its enabled controls, including a nested toggle group. A text field keeps its own Tab stop and the keys typed in it.">
        <Example
          code={`<Toolbar label="Editor">
  <Button>Undo</Button>
  <Button disabled>Redo</Button>
  <ToolbarSeparator />
  <Toggle icon="star" label="Favourite" />
  <Input aria-label="Find in page" placeholder="Find…" />
</Toolbar>`}
        >
          <Toolbar label="Editor">
            <Button>Undo</Button>
            <Button disabled>Redo</Button>
            <ToolbarSeparator />
            <Toggle icon="star" label="Favourite" />
            <Input aria-label="Find in page" placeholder="Find…" />
          </Toolbar>
        </Example>
        <Example title="On a light surface" theme="light" code={`<Toolbar label="Formatting">
  <Toggle defaultPressed>Bold</Toggle>
  <Toggle>Italic</Toggle>
  <ToolbarSeparator />
  <SplitButton menuLabel="More actions" items={<MenuItem>Clear formatting</MenuItem>}>
    Publish
  </SplitButton>
</Toolbar>`}>
          <Toolbar label="Formatting">
            <Toggle defaultPressed>Bold</Toggle>
            <Toggle>Italic</Toggle>
            <ToolbarSeparator />
            <SplitButton menuLabel="More actions" items={<MenuItem>Clear formatting</MenuItem>}>
              Publish
            </SplitButton>
          </Toolbar>
        </Example>
      </Section>

      <Section title="Split button" note="An attached button group: the main action and a chevron that opens its menu. Loading keeps the width and disables the menu.">
        <Example
          code={`<SplitButton
  variant="primary"
  onClick={save}
  menuLabel="More save options"
  items={<>
    <MenuItem>Save as draft</MenuItem>
    <MenuItem>Save a copy</MenuItem>
  </>}
>Save</SplitButton>
<SplitButton variant="outline" icon="download" menuLabel="Export options" items={<MenuItem>CSV</MenuItem>}>
  Export
</SplitButton>`}
        >
          <SplitButton
            variant="primary"
            onClick={() => setBold(true)}
            menuLabel="More save options"
            items={
              <>
                <MenuItem>Save as draft</MenuItem>
                <MenuItem>Save a copy</MenuItem>
              </>
            }
          >
            Save
          </SplitButton>
          <SplitButton variant="outline" icon="download" menuLabel="Export options" items={<MenuItem>CSV</MenuItem>}>
            Export
          </SplitButton>
          <SplitButton size="sm" menuLabel="More sizes" items={<MenuItem>Duplicate</MenuItem>}>
            Small
          </SplitButton>
          <SplitButton size="lg" menuLabel="More sizes" items={<MenuItem>Duplicate</MenuItem>}>
            Large
          </SplitButton>
          <SplitButton disabled menuLabel="Disabled options" items={<MenuItem>Duplicate</MenuItem>}>
            Disabled
          </SplitButton>
          <SplitButton loading menuLabel="Loading options" items={<MenuItem>Duplicate</MenuItem>}>
            Saving
          </SplitButton>
        </Example>
        <Example title="On a light surface" theme="light" code={`<SplitButton variant="soft" menuLabel="More actions" items={<MenuItem>Archive</MenuItem>}>
  Continue
</SplitButton>`}>
          <SplitButton variant="soft" menuLabel="More actions" items={<MenuItem>Archive</MenuItem>}>
            Continue
          </SplitButton>
        </Example>
      </Section>

      <Section title="Inline edit" note="Enter saves, Escape puts the old text back, and a returned message keeps the field open with the error under it. Focus returns to the text button when it closes.">
        <Example layout="column" code={`<InlineEdit label="Note" value={note} onSave={saveNote} />
<InlineEdit label="Shorthand" defaultValue="ACME" onSave={(next) => next.trim() ? undefined : 'Shorthand is required.'} />
<InlineEdit label="Read only" defaultValue="Locked" disabled />`}>
          <Stack gap={12} className="doc-narrow" data-width="420">
            <InlineEdit label="Note" value={note} onSave={saveNote} placeholder="Add a note" />
            <InlineEdit label="Shorthand" defaultValue="ACME" onSave={(next) => (next.trim() ? undefined : 'Shorthand is required.')} />
            <InlineEdit label="Empty field" placeholder="Add a reference" defaultValue="" />
            <InlineEdit label="Read only" defaultValue="Locked" disabled />
            {saving ? (
              <Text tone="muted" size="caption">
                Saving the note…
              </Text>
            ) : null}
          </Stack>
        </Example>
        <Example title="On a light surface" theme="light" code={`<InlineEdit label="Project name" defaultValue="Acme" onSave={(next) => next.trim() ? undefined : 'A name is required.'} />`}>
          <InlineEdit label="Project name" defaultValue="Acme" onSave={(next) => (next.trim() ? undefined : 'A name is required.')} />
        </Example>
      </Section>

      <Section title="Light surface and long labels" note="Every control is built from the kit's buttons and fields, so it keeps its glass on a light surface and wraps a long label between words.">
        <Example layout="column" theme="light">
          <Stack gap={12} className="doc-narrow" data-width="320">
            {controls}
            <Toggle>Download the complete quarterly revenue report for every region</Toggle>
            <SplitButton
              menuLabel="More report actions"
              items={<MenuItem>Schedule a report</MenuItem>}
            >
              Download the complete quarterly revenue report for every region
            </SplitButton>
            <ToggleGroup
              label="Long labels"
              items={[
                { value: 'a', label: 'Revenue by region and quarter' },
                { value: 'b', label: 'Outstanding invoices older than thirty days' },
              ]}
              defaultValue={['a']}
            />
            <InlineEdit
              label="Report title"
              defaultValue="Quarterly revenue report for every region and channel"
              placeholder="Add a title"
            />
          </Stack>
        </Example>
      </Section>
    </DocPage>
  );
}
