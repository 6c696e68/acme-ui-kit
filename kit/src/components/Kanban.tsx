import { useLayoutEffect, useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Counter } from './Badge';
import { IconButton } from './Button';
import { Menu, MenuItem, MenuLabel } from './Menu';
import './rich.css';

export type KanbanCard = { id: string; title: string; /** Under the title: tags, people, a date. */ content?: ReactNode };
export type KanbanColumn<Card extends KanbanCard = KanbanCard> = { id: string; title: string; cards: Card[]; /** More cards than this and the count warns. */ limit?: number };

/** The columns after a card moved; `index` is its place among the other cards of the column. */
export function moveCard<Card extends KanbanCard>(columns: KanbanColumn<Card>[], cardId: string, toColumn: string, index: number): KanbanColumn<Card>[] {
  const card = columns.flatMap((column) => column.cards).find((entry) => entry.id === cardId);
  if (!card || !columns.some((column) => column.id === toColumn)) return columns;
  return columns.map((column) => {
    const others = column.cards.filter((entry) => entry.id !== cardId);
    return { ...column, cards: column.id === toColumn ? [...others.slice(0, index), card, ...others.slice(index)] : others };
  });
}

export type KanbanProps<Card extends KanbanCard = KanbanCard> = {
  label: string;
  columns: KanbanColumn<Card>[];
  /** A card was put elsewhere: update `columns`, with `moveCard` for instance. */
  onMove: (cardId: string, toColumn: string, index: number) => void;
  onOpen?: (card: Card) => void;
  /** A button under the cards of each column. */
  onAdd?: (columnId: string) => void;
  className?: string;
};

/**
 * Work in columns. Cards are dragged with a mouse; with the keyboard Alt and an arrow key moves the focused card,
 * and its menu moves it on a touch screen.
 */
export function Kanban<Card extends KanbanCard>({ label, columns, onMove, onOpen, onAdd, className }: KanbanProps<Card>) {
  const root = useRef<HTMLDivElement>(null);
  const follow = useRef<string | null>(null);
  const [dragged, setDragged] = useState<string | null>(null);
  const [target, setTarget] = useState<{ column: string; index: number } | null>(null);
  const [said, setSaid] = useState('');

  // A moved card is a new element in its new column, so focus has to go after it.
  useLayoutEffect(() => {
    if (!follow.current) return;
    const id = follow.current;
    follow.current = null;
    [...(root.current?.querySelectorAll<HTMLElement>('[data-card]') ?? [])].find((node) => node.dataset.card === id)?.focus();
  }, [columns]);

  const move = (card: Card, column: KanbanColumn<Card>, index: number) => {
    follow.current = card.id;
    setSaid(`${card.title} moved to ${column.title}, place ${index + 1}`);
    onMove(card.id, column.id, index);
  };

  const onKeyDown = (event: KeyboardEvent, card: Card, at: number, index: number) => {
    if (event.target !== event.currentTarget) return;
    if (onOpen && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      onOpen(card);
      return;
    }
    if (!event.altKey) return;
    const column = columns[at] as KanbanColumn<Card>;
    const side = event.key === 'ArrowRight' ? columns[at + 1] : event.key === 'ArrowLeft' ? columns[at - 1] : undefined;
    if (side) move(card, side, Math.min(index, side.cards.length));
    else if (event.key === 'ArrowDown' && index < column.cards.length - 1) move(card, column, index + 1);
    else if (event.key === 'ArrowUp' && index > 0) move(card, column, index - 1);
    else if (!event.key.startsWith('Arrow')) return;
    event.preventDefault();
  };

  const onDragOver = (event: DragEvent<HTMLElement>, column: KanbanColumn<Card>) => {
    if (!dragged) return;
    event.preventDefault();
    const others = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-card]')].filter((node) => node.dataset.card !== dragged);
    const before = others.findIndex((node) => {
      const box = node.getBoundingClientRect();
      return event.clientY < box.top + box.height / 2;
    });
    const index = before < 0 ? others.length : before;
    if (target?.column !== column.id || target.index !== index) setTarget({ column: column.id, index });
  };
  const onDrop = (event: DragEvent, column: KanbanColumn<Card>) => {
    event.preventDefault();
    const card = columns.flatMap((entry) => entry.cards).find((entry) => entry.id === dragged);
    if (card && target?.column === column.id) move(card, column, target.index);
    setDragged(null);
    setTarget(null);
  };

  return (
    <div className={cx('ui-kanban', className)} role="group" aria-label={label} ref={root}>
      {columns.map((column, at) => {
        let place = 0;
        return (
          <section
            key={column.id}
            className="ui-kanban-column"
            aria-label={column.title}
            data-over={target?.column === column.id ? '' : undefined}
            onDragOver={(event) => onDragOver(event, column)}
            onDrop={(event) => onDrop(event, column)}
          >
            <header className="ui-kanban-head">
              <span className="ui-kanban-title">{column.title}</span>
              <Counter value={column.cards.length} tone={column.limit !== undefined && column.cards.length > column.limit ? 'danger' : undefined} label="cards" />
              {onAdd ? <IconButton size="sm" icon="plus" label={`Add a card to ${column.title}`} onClick={() => onAdd(column.id)} /> : null}
            </header>
            <ul className="ui-kanban-cards">
              {column.cards.map((card, index) => {
                const here = card.id === dragged ? -1 : place++;
                return (
                  <li key={card.id} data-before={target?.column === column.id && target.index === here ? '' : undefined}>
                    <article
                      className="ui-kanban-card"
                      data-card={card.id}
                      data-dragged={card.id === dragged ? '' : undefined}
                      data-open={onOpen ? '' : undefined}
                      tabIndex={0}
                      aria-label={card.title}
                      aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown"
                      draggable
                      onDragStart={(event) => {
                        event.dataTransfer.effectAllowed = 'move';
                        event.dataTransfer.setData('text/plain', card.title);
                        setDragged(card.id);
                      }}
                      onDragEnd={() => {
                        setDragged(null);
                        setTarget(null);
                      }}
                      onKeyDown={(event) => onKeyDown(event, card, at, index)}
                      onClick={(event) => {
                        if (!(event.target as HTMLElement).closest('button, a, input')) onOpen?.(card);
                      }}
                    >
                      <div className="ui-kanban-card-head">
                        <span className="ui-kanban-card-title">{card.title}</span>
                        <Menu label={`Move ${card.title}`} placement="bottom-end" trigger={<IconButton size="sm" icon="more" label={`Move ${card.title}`} />}>
                          <MenuLabel>Move to</MenuLabel>
                          {columns.map((other) => (
                            <MenuItem key={other.id} disabled={other.id === column.id} onSelect={() => move(card, other, other.cards.length)}>
                              {other.title}
                            </MenuItem>
                          ))}
                        </Menu>
                      </div>
                      {card.content}
                    </article>
                  </li>
                );
              })}
              {column.cards.length === 0 ? <li className="ui-kanban-empty">No cards</li> : null}
            </ul>
          </section>
        );
      })}
      <span className="ui-hidden" role="status">
        {said}
      </span>
    </div>
  );
}
