import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { useControllable } from '../lib/useControllable';
import { Icon, type IconName } from './Icon';
import './rich.css';

export type TreeNode = {
  id: string;
  label: string;
  icon?: IconName;
  end?: ReactNode;
  /** With a list, empty or not, the node can be opened. */
  children?: TreeNode[];
};

export type TreeProps = {
  label: string;
  nodes: TreeNode[];
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  selected?: string | null;
  defaultSelected?: string | null;
  onSelect?: (id: string | null) => void;
  className?: string;
};

type Line = { node: TreeNode; level: number; parent: string | null; place: number; count: number };

function visible(nodes: TreeNode[], open: string[], level = 1, parent: string | null = null): Line[] {
  return nodes.flatMap((node, index) => [
    { node, level, parent, place: index + 1, count: nodes.length },
    ...(node.children && open.includes(node.id) ? visible(node.children, open, level + 1, node.id) : []),
  ]);
}

/** Things inside things. Right opens and goes in, Left closes and goes out, Up and Down walk the open rows. */
export function Tree({ label, nodes, expanded, defaultExpanded, onExpandedChange, selected, defaultSelected, onSelect, className }: TreeProps) {
  const [open, setOpen] = useControllable<string[]>(expanded, defaultExpanded ?? [], onExpandedChange);
  const [picked, setPicked] = useControllable<string | null>(selected, defaultSelected ?? null, onSelect);
  const [cursor, setCursor] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const lines = visible(nodes, open);
  const stop = [cursor, picked].find((id) => lines.some((line) => line.node.id === id)) ?? lines[0]?.node.id;

  const toggle = (id: string) => setOpen(open.includes(id) ? open.filter((other) => other !== id) : [...open, id]);
  const focus = (index: number) => {
    const line = lines[index];
    if (!line) return;
    setCursor(line.node.id);
    root.current?.querySelectorAll<HTMLElement>('[role=treeitem]')[index]?.focus();
  };
  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const line = lines[index] as Line;
    const isOpen = open.includes(line.node.id);
    const inside = line.node.children;
    const moves: Record<string, () => void> = {
      ArrowDown: () => focus(index + 1),
      ArrowUp: () => focus(index - 1),
      Home: () => focus(0),
      End: () => focus(lines.length - 1),
      ArrowRight: () => {
        if (!inside) return;
        if (!isOpen) toggle(line.node.id);
        else if (inside.length) focus(index + 1);
      },
      ArrowLeft: () => {
        if (inside && isOpen) toggle(line.node.id);
        else focus(lines.findIndex((other) => other.node.id === line.parent));
      },
      Enter: () => setPicked(line.node.id),
      ' ': () => setPicked(line.node.id),
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    move();
  };

  return (
    <div className={cx('ui-tree', className)} role="tree" aria-label={label} ref={root}>
      {lines.map(({ node, level, place, count }, index) => (
        <div
          key={node.id}
          className="ui-tree-row"
          role="treeitem"
          aria-level={level}
          aria-posinset={place}
          aria-setsize={count}
          aria-expanded={node.children ? open.includes(node.id) : undefined}
          aria-selected={picked === node.id}
          tabIndex={stop === node.id ? 0 : -1}
          style={{ paddingInlineStart: 8 + (level - 1) * 18 }}
          onFocus={() => setCursor(node.id)}
          onKeyDown={(event) => onKeyDown(event, index)}
          onClick={() => {
            setPicked(node.id);
            if (node.children) toggle(node.id);
          }}
        >
          <span className="ui-tree-arrow" aria-hidden="true">
            {node.children ? <Icon name="chevron" /> : null}
          </span>
          {node.icon ? <Icon name={node.icon} className="ui-tree-icon" /> : null}
          <span className="ui-tree-label">{node.label}</span>
          {node.end ? <span className="ui-tree-end">{node.end}</span> : null}
        </div>
      ))}
    </div>
  );
}
