import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { InlineEdit } from './InlineEdit';
import { MenuItem } from './Menu';
import { SplitButton } from './SplitButton';
import { Toggle, ToggleGroup } from './Toggle';
import { Toolbar, ToolbarSeparator } from './Toolbar';
import { Input } from './Input';
import { Button } from './Button';
import { Checkbox, Radio } from './Choice';
import { Select } from './Select';

describe('Toggle', () => {
  it('is a pressed button, works uncontrolled and reports the next state', () => {
    const onChange = vi.fn();
    render(<Toggle onChange={onChange}>Bold</Toggle>);
    const button = screen.getByRole('button', { name: 'Bold' });
    expect(button.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(button);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(onChange).toHaveBeenLastCalledWith(true);
    fireEvent.click(button);
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it('starts pressed when asked and follows its parent', () => {
    render(<Toggle defaultPressed>Pinned</Toggle>);
    expect(screen.getByRole('button', { name: 'Pinned' }).getAttribute('aria-pressed')).toBe('true');

    function Controlled() {
      const [pressed, setPressed] = useState(true);
      return (
        <Toggle pressed={pressed} onChange={setPressed}>
          Pin
        </Toggle>
      );
    }
    render(<Controlled />);
    const button = screen.getByRole('button', { name: 'Pin' });
    expect(button.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(button);
    expect(button.getAttribute('aria-pressed')).toBe('false');
  });

  it('names an icon-only toggle and ignores a disabled one', () => {
    const onChange = vi.fn();
    render(
      <>
        <Toggle icon="star" label="Favourite" onChange={onChange} />
        <Toggle disabled onChange={onChange}>
          Locked
        </Toggle>
      </>,
    );
    const icon = screen.getByRole('button', { name: 'Favourite' });
    expect(icon.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(icon);
    expect(onChange).toHaveBeenLastCalledWith(true);
    fireEvent.click(screen.getByRole('button', { name: 'Locked' }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe('ToggleGroup', () => {
  const items = [
    { value: 'grid', label: 'Grid', icon: 'grid' as const },
    { value: 'list', label: 'List', icon: 'list' as const, disabled: true },
    { value: 'board', label: 'Board', icon: 'board' as const },
  ];

  it('is a group, presses several toggles and reports the whole list', () => {
    const onChange = vi.fn();
    render(<ToggleGroup label="View" items={items} defaultValue={['grid']} onChange={onChange} />);
    expect(screen.getByRole('group', { name: 'View' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Grid' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Board' }));
    expect(onChange).toHaveBeenLastCalledWith(['grid', 'board']);
    fireEvent.click(screen.getByRole('button', { name: 'Grid' }));
    expect(onChange).toHaveBeenLastCalledWith(['board']);
  });

  it('keeps one Tab stop and moves with arrows, skipping a disabled item', () => {
    render(<ToggleGroup label="View" items={items} />);
    const grid = screen.getByRole('button', { name: 'Grid' });
    const list = screen.getByRole('button', { name: 'List' });
    const board = screen.getByRole('button', { name: 'Board' });
    expect([grid.tabIndex, list.tabIndex, board.tabIndex]).toEqual([0, -1, -1]);
    grid.focus();
    fireEvent.keyDown(grid, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(board);
    expect([grid.tabIndex, list.tabIndex, board.tabIndex]).toEqual([-1, -1, 0]);
    fireEvent.keyDown(board, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(grid);
    fireEvent.keyDown(grid, { key: 'End' });
    expect(document.activeElement).toBe(board);
    fireEvent.keyDown(board, { key: 'Home' });
    expect(document.activeElement).toBe(grid);
  });

  it('keeps a Tab stop when the list gets shorter than the focused item', () => {
    const four = [
      { value: 'a', label: 'A' },
      { value: 'b', label: 'B' },
      { value: 'c', label: 'C' },
      { value: 'd', label: 'D' },
    ];
    const { rerender } = render(<ToggleGroup label="View" items={four} />);
    const a = screen.getByRole('button', { name: 'A' });
    a.focus();
    fireEvent.keyDown(a, { key: 'End' });
    const d = screen.getByRole('button', { name: 'D' });
    expect(document.activeElement).toBe(d);
    expect(d.tabIndex).toBe(0);
    rerender(<ToggleGroup label="View" items={four.slice(0, 2)} />);
    const aAfter = screen.getByRole('button', { name: 'A' });
    const b = screen.getByRole('button', { name: 'B' });
    expect([aAfter.tabIndex, b.tabIndex]).toEqual([0, -1]);
  });

  it('supports controlled values and icon-only items', () => {
    const onChange = vi.fn();
    function Controlled() {
      const [value, setValue] = useState(['bold']);
      return (
        <ToggleGroup
          label="Format"
          value={value}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
          items={[
            { value: 'bold', label: 'Bold', icon: 'spark', iconOnly: true },
            { value: 'code', label: 'Code', icon: 'code', iconOnly: true },
          ]}
        />
      );
    }
    render(<Controlled />);
    const bold = screen.getByRole('button', { name: 'Bold' });
    expect(bold.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Code' }));
    expect(onChange).toHaveBeenLastCalledWith(['bold', 'code']);
    expect(screen.getByRole('button', { name: 'Code' }).getAttribute('aria-pressed')).toBe('true');
  });
});

describe('Toolbar', () => {
  it('has one Tab stop and moves with Left, Right, Home and End over enabled controls', () => {
    render(
      <Toolbar label="Editor">
        <Button>Undo</Button>
        <Button disabled>Redo</Button>
        <Toggle icon="star" label="Favourite" />
        <ToolbarSeparator />
        <Button>Publish</Button>
      </Toolbar>,
    );
    expect(screen.getByRole('toolbar', { name: 'Editor' })).toBeTruthy();
    expect(screen.getByRole('separator')).toBeTruthy();
    const undo = screen.getByRole('button', { name: 'Undo' });
    const redo = screen.getByRole('button', { name: 'Redo' });
    const favourite = screen.getByRole('button', { name: 'Favourite' });
    const publish = screen.getByRole('button', { name: 'Publish' });
    expect([undo.tabIndex, favourite.tabIndex, publish.tabIndex]).toEqual([0, -1, -1]);
    expect((redo as HTMLButtonElement).disabled).toBe(true);
    undo.focus();
    fireEvent.keyDown(undo, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(favourite);
    fireEvent.keyDown(favourite, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(publish);
    fireEvent.keyDown(publish, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(undo);
    fireEvent.keyDown(undo, { key: 'End' });
    expect(document.activeElement).toBe(publish);
    fireEvent.keyDown(publish, { key: 'Home' });
    expect(document.activeElement).toBe(undo);
    expect(undo.tabIndex).toBe(0);
    expect(publish.tabIndex).toBe(-1);
  });

  it('leaves keys in a text field alone and keeps it as its own Tab stop', () => {
    render(
      <Toolbar label="Search bar">
        <Input aria-label="Query" />
        <Button>Search</Button>
        <Button>Clear</Button>
      </Toolbar>,
    );
    const input = screen.getByLabelText('Query');
    const search = screen.getByRole('button', { name: 'Search' });
    const clear = screen.getByRole('button', { name: 'Clear' });
    expect([input.tabIndex, search.tabIndex, clear.tabIndex]).toEqual([0, 0, -1]);
    input.focus();
    fireEvent.keyDown(input, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(input);
    fireEvent.keyDown(input, { key: 'End' });
    expect(document.activeElement).toBe(input);
    expect(input.tabIndex).toBe(0);
    search.focus();
    fireEvent.keyDown(search, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(clear);
    fireEvent.keyDown(clear, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(search);
    expect(input.tabIndex).toBe(0);
  });

  it('leaves Home and End to an open Select inside the bar', () => {
    render(
      <Toolbar label="List">
        <Select
          aria-label="Sort"
          options={[
            { value: 'name', label: 'Name' },
            { value: 'date', label: 'Date' },
          ]}
        />
        <Button>Apply</Button>
      </Toolbar>,
    );
    const select = screen.getByRole('combobox', { name: 'Sort' });
    select.focus();
    fireEvent.click(select);
    expect(select.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(select, { key: 'End' });
    expect(document.activeElement).toBe(select);
    expect(select.getAttribute('aria-expanded')).toBe('true');
    expect(select.getAttribute('aria-activedescendant')).toMatch(/-option-1$/);
    fireEvent.keyDown(select, { key: 'Home' });
    expect(document.activeElement).toBe(select);
    expect(select.getAttribute('aria-activedescendant')).toMatch(/-option-0$/);
  });

  it('moves over checkbox and radio controls without dying on their input', () => {
    render(
      <Toolbar label="Style">
        <Checkbox label="Bold" />
        <Radio label="Italic" name="style" value="italic" />
        <Button>Publish</Button>
      </Toolbar>,
    );
    const bold = screen.getByRole('checkbox', { name: 'Bold' });
    const italic = screen.getByRole('radio', { name: 'Italic' });
    const publish = screen.getByRole('button', { name: 'Publish' });
    bold.focus();
    fireEvent.keyDown(bold, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(italic);
    fireEvent.keyDown(italic, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(publish);
  });

  it('takes over the arrows of a nested toggle group and reaches the controls after it', () => {
    render(
      <Toolbar label="Editor">
        <ToggleGroup label="View" defaultValue={['grid']} items={[{ value: 'grid', label: 'Grid' }, { value: 'board', label: 'Board' }]} />
        <Button>Publish</Button>
      </Toolbar>,
    );
    const grid = screen.getByRole('button', { name: 'Grid' });
    const board = screen.getByRole('button', { name: 'Board' });
    const publish = screen.getByRole('button', { name: 'Publish' });
    expect([grid.tabIndex, board.tabIndex, publish.tabIndex]).toEqual([0, -1, -1]);
    grid.focus();
    fireEvent.keyDown(grid, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(board);
    fireEvent.keyDown(board, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(publish);
    expect([grid.tabIndex, board.tabIndex, publish.tabIndex]).toEqual([-1, -1, 0]);
    fireEvent.keyDown(publish, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(grid);
  });

  it('finds controls that arrive later and arrows to them', () => {
    const { rerender } = render(
      <Toolbar label="Editor">
        <Button>Undo</Button>
      </Toolbar>,
    );
    const undo = screen.getByRole('button', { name: 'Undo' });
    undo.focus();
    rerender(
      <Toolbar label="Editor">
        <Button>Undo</Button>
        <Button>Redo</Button>
      </Toolbar>,
    );
    const redo = screen.getByRole('button', { name: 'Redo' });
    fireEvent.keyDown(undo, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(redo);
    expect([undo.tabIndex, redo.tabIndex]).toEqual([-1, 0]);
  });

  it('resyncs when a child disables itself while it is the current stop and disconnects on unmount', async () => {
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
    function SelfDisabling() {
      const [off, setOff] = useState(false);
      return (
        <>
          <Button disabled={off} onClick={() => setOff(true)}>
            First
          </Button>
          <Button>Second</Button>
        </>
      );
    }
    const { unmount } = render(
      <Toolbar label="Editor">
        <SelfDisabling />
      </Toolbar>,
    );
    const first = screen.getByRole('button', { name: 'First' });
    const second = screen.getByRole('button', { name: 'Second' });
    expect(first.tabIndex).toBe(0);
    expect(second.tabIndex).toBe(-1);
    fireEvent.click(first);
    await waitFor(() => expect(second.tabIndex).toBe(0));
    expect((first as HTMLButtonElement).disabled).toBe(true);
    disconnect.mockClear();
    unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
    disconnect.mockRestore();
  });

  it('keeps a loading control as the focused stop and moves the stop to an enabled control after it', () => {
    const { rerender } = render(
      <Toolbar label="Editor">
        <Button>Save</Button>
        <Button>Next</Button>
        <Button>Later</Button>
      </Toolbar>,
    );
    screen.getByRole('button', { name: 'Save' }).focus();
    rerender(
      <Toolbar label="Editor">
        <Button loading>Save</Button>
        <Button>Next</Button>
        <Button>Later</Button>
      </Toolbar>,
    );
    const save = screen.getByRole('button', { name: 'Save' });
    const next = screen.getByRole('button', { name: 'Next' });
    const later = screen.getByRole('button', { name: 'Later' });
    expect(document.activeElement).toBe(save);
    expect([save.tabIndex, next.tabIndex, later.tabIndex]).toEqual([0, -1, -1]);
    fireEvent.keyDown(save, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(next);
    expect([save.tabIndex, next.tabIndex, later.tabIndex]).toEqual([-1, 0, -1]);
    expect([save, next, later].filter((control) => control.tabIndex === 0)).toHaveLength(1);
  });

  it('keeps the focused control as the stop when an earlier control becomes enabled', () => {
    const { rerender } = render(
      <Toolbar label="Editor">
        <Button disabled>Undo</Button>
        <Button>Bold</Button>
        <Button>Italic</Button>
      </Toolbar>,
    );
    screen.getByRole('button', { name: 'Bold' }).focus();
    rerender(
      <Toolbar label="Editor">
        <Button>Undo</Button>
        <Button>Bold</Button>
        <Button>Italic</Button>
      </Toolbar>,
    );
    const undo = screen.getByRole('button', { name: 'Undo' });
    const bold = screen.getByRole('button', { name: 'Bold' });
    const italic = screen.getByRole('button', { name: 'Italic' });
    expect([undo.tabIndex, bold.tabIndex, italic.tabIndex]).toEqual([-1, 0, -1]);
    expect(document.activeElement).toBe(bold);
  });
});

describe('SplitButton', () => {
  it('joins the main action to a menu trigger with a chevron', () => {
    const onClick = vi.fn();
    const onExport = vi.fn();
    render(
      <SplitButton onClick={onClick} menuLabel="More save options" items={<MenuItem onSelect={onExport}>Export</MenuItem>}>
        Save
      </SplitButton>,
    );
    const main = screen.getByRole('button', { name: 'Save' });
    fireEvent.click(main);
    expect(onClick).toHaveBeenCalledTimes(1);
    const trigger = screen.getByRole('button', { name: 'More save options' });
    expect(main.closest('.ui-button-group[data-attached]')).toBeTruthy();
    expect(main.parentElement?.classList.contains('ui-split-button')).toBe(true);
    expect(screen.queryByRole('group', { name: 'More save options' })).toBeNull();
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Export' }));
    expect(onExport).toHaveBeenCalledTimes(1);
  });

  it('disables the whole split button while disabled or loading', () => {
    const { rerender } = render(
      <SplitButton disabled menuLabel="More" items={<MenuItem>Export</MenuItem>}>
        Save
      </SplitButton>,
    );
    expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'More' }) as HTMLButtonElement).disabled).toBe(true);
    rerender(
      <SplitButton loading menuLabel="More" items={<MenuItem>Export</MenuItem>}>
        Save
      </SplitButton>,
    );
    expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).getAttribute('aria-busy')).toBe('true');
    expect((screen.getByRole('button', { name: 'More' }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('InlineEdit', () => {
  it('shows the text with an edit button, saves on Enter and returns the focus', () => {
    const onSave = vi.fn();
    render(<InlineEdit label="Project name" defaultValue="Acme" onSave={onSave} />);
    const view = screen.getByRole('button', { name: 'Edit Project name: Acme' });
    expect(view.textContent).toContain('Acme');
    fireEvent.click(view);
    const field = screen.getByLabelText('Project name') as HTMLInputElement;
    expect(field.value).toBe('Acme');
    expect(document.activeElement).toBe(field);
    fireEvent.change(field, { target: { value: 'Acme Studio' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onSave).toHaveBeenCalledWith('Acme Studio');
    const back = screen.getByRole('button', { name: 'Edit Project name: Acme Studio' });
    expect(back.textContent).toContain('Acme Studio');
    expect(document.activeElement).toBe(back);
  });

  it('reverts on Escape and returns the focus', () => {
    render(<InlineEdit label="Project name" defaultValue="Acme" />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit Project name: Acme' }));
    const field = screen.getByLabelText('Project name') as HTMLInputElement;
    fireEvent.change(field, { target: { value: 'Changed' } });
    fireEvent.keyDown(field, { key: 'Escape' });
    expect(screen.queryByLabelText('Project name')).toBeNull();
    const back = screen.getByRole('button', { name: 'Edit Project name: Acme' });
    expect(back.textContent).toContain('Acme');
    expect(document.activeElement).toBe(back);
  });

  it('shows a returned string as the error and keeps the field open', () => {
    render(<InlineEdit label="Project name" defaultValue="Acme" onSave={() => 'Name is taken.'} />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit Project name: Acme' }));
    const field = screen.getByLabelText('Project name') as HTMLInputElement;
    fireEvent.change(field, { target: { value: 'Other' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(screen.getByRole('alert').textContent).toBe('Name is taken.');
    expect(screen.getByLabelText('Project name')).toBe(field);
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(field);
  });

  it('shows a promise that resolves to a string as the error and keeps the field open', async () => {
    const onSave = vi.fn(() => Promise.resolve('Name is taken.'));
    render(<InlineEdit label="Project name" defaultValue="Acme" onSave={onSave} />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit Project name: Acme' }));
    const field = screen.getByLabelText('Project name') as HTMLInputElement;
    fireEvent.change(field, { target: { value: 'Other' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Name is taken.'));
    expect(screen.getByLabelText('Project name')).toBe(field);
    expect(field.value).toBe('Other');
    expect(field.readOnly).toBe(false);
    expect(document.activeElement).toBe(field);
  });

  it('ignores a second Enter while saving, locks the field and returns the focus after resolving', async () => {
    let resolve!: (value: void | string) => void;
    const onSave = vi.fn(() => new Promise<void | string>((done) => (resolve = done)));
    render(<InlineEdit label="Project name" defaultValue="Acme" onSave={onSave} />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit Project name: Acme' }));
    const field = screen.getByLabelText('Project name') as HTMLInputElement;
    fireEvent.change(field, { target: { value: 'Acme Studio' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(field.readOnly).toBe(true);
    fireEvent.change(field, { target: { value: 'Typed while saving' } });
    expect(field.value).toBe('Acme Studio');
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onSave).toHaveBeenCalledTimes(1);
    await act(async () => resolve());
    await waitFor(() => expect(screen.queryByLabelText('Project name')).toBeNull());
    const back = screen.getByRole('button', { name: 'Edit Project name: Acme Studio' });
    expect(back.textContent).toContain('Acme Studio');
    expect(document.activeElement).toBe(back);
  });

  it('does not steal focus after an async save when focus has left the field', async () => {
    let resolve!: (value: void | string) => void;
    const onSave = vi.fn(() => new Promise<void | string>((done) => (resolve = done)));
    render(
      <>
        <InlineEdit label="Project name" defaultValue="Acme" onSave={onSave} />
        <button type="button">Elsewhere</button>
      </>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Edit Project name: Acme' }));
    const field = screen.getByLabelText('Project name');
    fireEvent.change(field, { target: { value: 'Acme Studio' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
    elsewhere.focus();
    await act(async () => resolve());
    await waitFor(() => expect(screen.queryByLabelText('Project name')).toBeNull());
    expect(document.activeElement).toBe(elsewhere);
  });

  it('shows a rejected promise as the error and keeps the draft', async () => {
    const onSave = vi.fn(() => Promise.reject(new Error('Offline.')));
    render(<InlineEdit label="Project name" defaultValue="Acme" onSave={onSave} />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit Project name: Acme' }));
    const field = screen.getByLabelText('Project name') as HTMLInputElement;
    fireEvent.change(field, { target: { value: 'Draft' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Offline.'));
    expect((screen.getByLabelText('Project name') as HTMLInputElement).value).toBe('Draft');
    expect(document.activeElement).toBe(field);
  });

  it('treats a synchronous throw from onSave like a rejection', () => {
    const onSave = vi.fn(() => {
      throw new Error('Offline.');
    });
    render(<InlineEdit label="Project name" defaultValue="Acme" onSave={onSave} />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit Project name: Acme' }));
    const field = screen.getByLabelText('Project name') as HTMLInputElement;
    fireEvent.change(field, { target: { value: 'Draft' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(screen.getByRole('alert').textContent).toBe('Offline.');
    expect(screen.getByLabelText('Project name')).toBe(field);
    expect(field.value).toBe('Draft');
    expect(document.activeElement).toBe(field);
  });

  it('clears the old error before a retry and announces the same message again', async () => {
    let resolve!: (value: void | string) => void;
    const onSave = vi.fn(() => new Promise<void | string>((done) => (resolve = done)));
    render(<InlineEdit label="Project name" defaultValue="Acme" onSave={onSave} />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit Project name: Acme' }));
    const field = screen.getByLabelText('Project name') as HTMLInputElement;
    fireEvent.change(field, { target: { value: 'Other' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    await act(async () => resolve('Name is taken.'));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Name is taken.'));
    const firstAlert = screen.getByRole('alert');
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(field.getAttribute('aria-invalid')).toBeNull();
    await act(async () => resolve('Name is taken.'));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Name is taken.'));
    expect(screen.getByRole('alert')).not.toBe(firstAlert);
    expect(onSave).toHaveBeenCalledTimes(2);
  });

  it('leaves Enter and Escape to an IME composition', () => {
    const onSave = vi.fn();
    render(<InlineEdit label="Project name" defaultValue="Acme" onSave={onSave} />);
    fireEvent.click(screen.getByRole('button', { name: 'Edit Project name: Acme' }));
    const field = screen.getByLabelText('Project name');
    fireEvent.keyDown(field, { key: 'Enter', isComposing: true });
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Project name')).toBe(field);
    fireEvent.keyDown(field, { key: 'Escape', isComposing: true });
    expect(screen.getByLabelText('Project name')).toBe(field);
    fireEvent.keyDown(field, { key: 'Escape' });
    expect(screen.queryByLabelText('Project name')).toBeNull();
  });

  it('saves an empty value and shows the placeholder in the meantime', () => {
    const onSave = vi.fn();
    render(<InlineEdit label="Note" placeholder="Add a note" defaultValue="" onSave={onSave} />);
    const view = screen.getByRole('button', { name: 'Edit Note: Add a note' });
    expect(view.textContent).toContain('Add a note');
    fireEvent.click(view);
    const field = screen.getByLabelText('Note') as HTMLInputElement;
    expect(field.value).toBe('');
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(onSave).toHaveBeenCalledWith('');
    expect(screen.getByRole('button', { name: 'Edit Note: Add a note' }).textContent).toContain('Add a note');
  });

  it('stays closed when disabled and accepts a controlled value', () => {
    const { rerender } = render(<InlineEdit label="Note" defaultValue="Draft" disabled />);
    const view = screen.getByRole('button', { name: 'Edit Note: Draft' }) as HTMLButtonElement;
    expect(view.disabled).toBe(true);
    fireEvent.click(view);
    expect(screen.queryByLabelText('Note')).toBeNull();
    rerender(<InlineEdit label="Note" value="From parent" />);
    expect(screen.getByRole('button', { name: 'Edit Note: From parent' }).textContent).toContain('From parent');
  });
});
