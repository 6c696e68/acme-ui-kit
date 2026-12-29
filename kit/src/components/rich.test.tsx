import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { CalendarMonth } from './CalendarMonth';
import { Code } from './Code';
import { Kanban, moveCard, type KanbanColumn } from './Kanban';
import { ChatThread, CommentThread, Composer } from './Thread';
import { Tree } from './Tree';
import { WaveBars } from './WaveBars';

const COLUMNS: KanbanColumn[] = [
  { id: 'todo', title: 'To do', cards: [{ id: 'a', title: 'Alpha' }, { id: 'b', title: 'Beta' }] },
  { id: 'doing', title: 'Doing', cards: [{ id: 'c', title: 'Gamma' }] },
  { id: 'done', title: 'Done', cards: [] },
];

describe('Tree', () => {
  it('opens, goes in, comes out and closes with the arrow keys', () => {
    render(<Tree label="Files" nodes={[{ id: 'src', label: 'src', children: [{ id: 'app', label: 'app.ts' }] }, { id: 'readme', label: 'readme' }]} />);
    const row = (name: string) => screen.getByRole('treeitem', { name });
    row('src').focus();
    fireEvent.keyDown(row('src'), { key: 'ArrowRight' });
    expect(row('src').getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(row('src'), { key: 'ArrowRight' });
    expect(document.activeElement).toBe(row('app.ts'));
    expect(row('app.ts').getAttribute('aria-level')).toBe('2');
    fireEvent.keyDown(row('app.ts'), { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(row('src'));
    fireEvent.keyDown(row('src'), { key: 'ArrowLeft' });
    expect(screen.queryByRole('treeitem', { name: 'app.ts' })).toBeNull();
  });
});

describe('Kanban', () => {
  it('moves a card with the keyboard, reports it, and keeps the focus on it', () => {
    const onMove = vi.fn();
    function Board() {
      const [columns, setColumns] = useState(COLUMNS);
      return (
        <Kanban
          label="Work"
          columns={columns}
          onMove={(card, to, index) => {
            onMove(card, to, index);
            setColumns(moveCard(columns, card, to, index));
          }}
        />
      );
    }
    render(<Board />);
    const card = () => screen.getByRole('article', { name: 'Beta' });
    fireEvent.keyDown(card(), { key: 'ArrowRight', altKey: true });
    expect(onMove).toHaveBeenLastCalledWith('b', 'doing', 1);
    expect(document.activeElement).toBe(card());
    fireEvent.keyDown(card(), { key: 'ArrowUp', altKey: true });
    expect(onMove).toHaveBeenLastCalledWith('b', 'doing', 0);
    fireEvent.keyDown(card(), { key: 'ArrowUp', altKey: true });
    fireEvent.keyDown(card(), { key: 'ArrowRight' });
    expect(onMove).toHaveBeenCalledTimes(2);
  });

  it('ignores a card or a column that does not exist', () => {
    expect(moveCard(COLUMNS, 'nope', 'done', 0)).toBe(COLUMNS);
    expect(moveCard(COLUMNS, 'a', 'nope', 0)).toBe(COLUMNS);
    expect(moveCard(COLUMNS, 'a', 'todo', 1)[0]?.cards.map((card) => card.id)).toEqual(['b', 'a']);
  });
});

describe('CalendarMonth', () => {
  it('writes what fits and counts the rest', () => {
    const events = ['One', 'Two', 'Three', 'Four'].map((title, index) => ({ id: title, title, date: new Date(2026, 11, 9), time: `${index + 10}:00` }));
    render(<CalendarMonth month={new Date(2026, 11, 1)} events={events} today={new Date(2026, 11, 3)} />);
    expect(screen.getByText('Two')).toBeTruthy();
    expect(screen.queryByText('Three')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '+2 more' }));
    expect(screen.getByText('Four')).toBeTruthy();
  });
});

describe('conversations', () => {
  it('names a person once for messages in a row', () => {
    render(<ChatThread label="Chat" messages={[{ id: '1', author: 'Maya', text: 'Hi' }, { id: '2', author: 'Maya', text: 'There?' }, { id: '3', text: 'Yes', status: 'failed' }]} />);
    expect(screen.getAllByText('Maya')).toHaveLength(1);
    expect(screen.getByText('Not sent')).toBeTruthy();
  });

  it('keeps the time and the state of a message apart', () => {
    for (const [status, word] of [['sending', 'Sending'], ['sent', 'Sent']] as const) {
      const { unmount } = render(<ChatThread label="Chat" messages={[{ id: '1', text: 'Yes', time: 'Now', status }]} />);
      // Each in a box of its own, so the gap of the row falls between them.
      expect(screen.getByText(word).textContent).toBe(word);
      expect(screen.getByText('Now')).not.toBe(screen.getByText(word));
      unmount();
    }
  });

  it('sends on Enter, not on Shift and Enter, and never an empty text', () => {
    const onSend = vi.fn();
    render(<Composer label="Message" onSend={onSend} />);
    const box = screen.getByRole('textbox', { name: 'Message' }) as HTMLTextAreaElement;
    fireEvent.change(box, { target: { value: '   ' } });
    fireEvent.keyDown(box, { key: 'Enter' });
    fireEvent.change(box, { target: { value: ' Hello ' } });
    fireEvent.keyDown(box, { key: 'Enter', shiftKey: true });
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(onSend).toHaveBeenCalledWith('Hello');
    expect(box.value).toBe('');
  });

  it('reports an answer with the comment it belongs to', () => {
    const onReply = vi.fn();
    render(<CommentThread label="Comments" comments={[{ id: 'c1', author: 'Jonas', time: 'now', text: 'Looks good' }]} onReply={onReply} />);
    fireEvent.click(screen.getByRole('button', { name: 'Reply to Jonas' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Reply to Jonas' }), { target: { value: 'Thanks' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reply' }));
    expect(onReply).toHaveBeenCalledWith('c1', 'Thanks');
  });
});

describe('small parts', () => {
  it('copies code and says when it could not', async () => {
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    render(<Code code={'a\nb'} title="demo.ts" />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy demo.ts' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Copied'));
    expect(writeText).toHaveBeenCalledWith('a\nb');
    fireEvent.click(screen.getByRole('button', { name: 'Copy demo.ts' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Could not copy'));
  });

  it('seeks inside the recording only', () => {
    const onSeek = vi.fn();
    render(<WaveBars label="Voice note" levels={[0.2, 0.9, Number.NaN]} progress={0.98} onSeek={onSeek} />);
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Voice note' }), { key: 'ArrowRight' });
    expect(onSeek).toHaveBeenCalledWith(1);
  });
});
