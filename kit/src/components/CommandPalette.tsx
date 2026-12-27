import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { foldText } from '../lib/format';
import { moveIndex } from '../lib/roving';
import { Modal } from './Dialog';
import { Icon, type IconName } from './Icon';
import { Kbd } from './Primitives';
import './dialog.css';

export type Command = {
  id: string;
  label: string;
  /** A smaller line at the end of the row. */
  note?: string;
  group?: string;
  icon?: IconName;
  /** More words that find it. */
  keywords?: string;
  /** The keys that do the same without the palette. */
  shortcut?: string[];
  onSelect: () => void;
};

/** The commands in which every word of the query appears, whatever its case and accents. */
export function filterCommands(commands: Command[], query: string): Command[] {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  if (!words.length) return commands;
  return commands.filter((command) => {
    const text = foldText([command.label, command.group, command.keywords].filter(Boolean).join(' '));
    return words.every((word) => text.includes(word));
  });
}

export type CommandPaletteProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commands: Command[];
  placeholder?: string;
  /** Cmd+K or Ctrl+K opens and closes it. */
  hotkey?: boolean;
};

/** A search over everything the app can do. Type to filter, arrows to move, Enter to run. */
export function CommandPalette({ open, onOpenChange, commands, placeholder = 'Search or run a command', hotkey = true }: CommandPaletteProps) {
  const latest = useRef({ open, onOpenChange });
  latest.current = { open, onOpenChange };
  useEffect(() => {
    if (!hotkey) return undefined;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      latest.current.onOpenChange(!latest.current.open);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [hotkey]);

  return (
    <Modal open={open} onClose={() => onOpenChange(false)} kind="palette" aria-label="Command palette">
      <PaletteBody commands={commands} placeholder={placeholder} onClose={() => onOpenChange(false)} />
    </Modal>
  );
}

function PaletteBody({ commands, placeholder, onClose }: { commands: Command[]; placeholder: string; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();

  // Rows in the order they are drawn: commands of one group stay together.
  const { groups, rows } = useMemo(() => {
    const byGroup = new Map<string, Command[]>();
    for (const command of filterCommands(commands, query)) {
      const key = command.group ?? '';
      byGroup.set(key, [...(byGroup.get(key) ?? []), command]);
    }
    return { groups: [...byGroup], rows: [...byGroup.values()].flat() };
  }, [commands, query]);

  useEffect(() => {
    list.current?.querySelector('[aria-selected=true]')?.scrollIntoView?.({ block: 'nearest' });
  }, [active, rows]);

  const run = (command: Command | undefined) => {
    if (!command) return;
    onClose();
    command.onSelect();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      run(rows[active]);
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && rows.length) {
      event.preventDefault();
      setActive(moveIndex(active, event.key === 'ArrowDown' ? 1 : -1, { count: rows.length, loop: true }));
    }
  };

  return (
    <>
      <div className="ui-palette-search">
        <Icon name="search" />
        <input
          className="ui-palette-input"
          data-autofocus=""
          role="combobox"
          aria-label={placeholder}
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={rows[active] ? `${id}-${rows[active].id}` : undefined}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
        />
        <Kbd>Esc</Kbd>
      </div>
      <div className="ui-palette-list" id={`${id}-list`} ref={list} role="listbox" aria-label="Commands">
        {groups.map(([group, items]) => (
          <div key={group} role="group" aria-label={group || undefined}>
            {group ? (
              <div className="ui-palette-group" aria-hidden="true">
                {group}
              </div>
            ) : null}
            {items.map((command) => {
              const index = rows.indexOf(command);
              return (
                <div
                  key={command.id}
                  id={`${id}-${command.id}`}
                  className="ui-palette-item"
                  role="option"
                  aria-selected={index === active}
                  onPointerMove={() => {
                    if (index !== active) setActive(index);
                  }}
                  onClick={() => run(command)}
                >
                  {command.icon ? <Icon name={command.icon} /> : null}
                  <span className="ui-palette-label">{command.label}</span>
                  {command.note ? <span className="ui-palette-note">{command.note}</span> : null}
                  {command.shortcut?.map((key) => (
                    <Kbd key={key}>{key}</Kbd>
                  ))}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {rows.length ? null : (
        <p className="ui-palette-empty" role="status">
          No results for “{query.trim()}”
        </p>
      )}
    </>
  );
}
