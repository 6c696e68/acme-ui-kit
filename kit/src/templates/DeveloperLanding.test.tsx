import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { App } from '../docs/App';
import { DeveloperLandingDemo } from '../docs/pages/DeveloperLandingDemo';
import { DeveloperLanding, type DeveloperLandingProps } from './DeveloperLanding';

const props: DeveloperLandingProps = {
  samples: [
    { id: 'js', label: 'JavaScript', read: 'room.messages[0]', write: 'room.messages.push("Hello")' },
    { id: 'py', label: 'Python', read: 'room["messages"][0]', write: 'room["messages"].append("Hello")' },
  ],
  steps: [{ title: 'Pick a language', text: 'Choose JavaScript or Python.' }],
  topics: [
    { id: 'local', question: 'Does this send?', answer: 'No. These are local examples.' },
    { id: 'languages', question: 'Which languages?', answer: 'JavaScript and Python.' },
  ],
};
const show = (over: Partial<DeveloperLandingProps> = {}) => render(<DeveloperLanding {...props} {...over} />);
const chord = (init: KeyboardEventInit = { ctrlKey: true }) => fireEvent.keyDown(document.body, { key: 'k', ...init });
const code = (name: string) => screen.getByRole('region', { name }).textContent?.trim();
const search = () => screen.getByRole('button', { name: 'Search topics' });
const clipboard = (writeText: (text: string) => Promise<void>) => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

afterEach(() => {
  window.location.hash = '';
});

describe('DeveloperLanding', () => {
  it('shows one heading with the loading, error and empty states', () => {
    const onRetry = vi.fn();
    const view = show({ loading: true });
    expect(screen.getByText('Loading')).toBeTruthy();
    view.rerender(<DeveloperLanding {...props} error="Could not load examples." onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
    view.rerender(<DeveloperLanding {...props} samples={[]} />);
    expect(screen.getByText('No samples available.')).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 }).map((heading) => heading.textContent)).toEqual(['Explore the messaging API']);
    view.rerender(<DeveloperLanding {...props} />);
    expect(screen.getAllByRole('heading', { level: 1 }).map((heading) => heading.textContent)).toEqual(['Explore the messaging API']);
    view.rerender(<DeveloperLanding {...props} topics={[]} />);
    expect(screen.getByText('No topics available.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Search topics' })).toBeNull();
  });

  it('switches the terminal and both samples together with the arrows', () => {
    show();
    const javascript = screen.getByRole('tab', { name: 'JavaScript' });
    javascript.focus();
    fireEvent.keyDown(javascript, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Python' }));
    expect(code('Local preview')).toContain('room["messages"][0]');
    expect(code('Local preview')).toContain('Hello');
    expect(code('Read')).toBe('room["messages"][0]');
    expect(code('Write')).toBe('room["messages"].append("Hello")');
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Python' }), { key: 'ArrowRight' });
    expect(code('Read')).toBe('room.messages[0]');
  });

  it('forgets a picked language and an open question once their data has gone', () => {
    const view = show();
    fireEvent.click(screen.getByRole('tab', { name: 'Python' }));
    fireEvent.click(screen.getByRole('button', { name: 'Which languages?' }));
    view.rerender(<DeveloperLanding {...props} samples={[props.samples[0]!]} topics={[props.topics[0]!]} />);
    view.rerender(<DeveloperLanding {...props} />);
    expect(screen.getByRole('tab', { name: 'JavaScript' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('button', { name: 'Which languages?' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('copies both strings of the shown language and keeps the code when copying fails', async () => {
    const writeText = vi.fn(async () => {});
    clipboard(writeText);
    const view = show();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Copy both' })));
    expect(writeText).toHaveBeenCalledWith('room.messages[0]\nroom.messages.push("Hello")');
    expect(screen.getByText('Copied')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Python' }));
    expect(screen.queryByText('Copied')).toBeNull();
    view.unmount();
    clipboard(async () => {
      throw new Error('denied');
    });
    show();
    await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Copy both' })));
    expect(screen.getByText('Could not copy')).toBeTruthy();
    expect(code('Read')).toBe('room.messages[0]');
  });

  it('opens a found question and focuses it, and Escape returns the focus', () => {
    show();
    search().focus();
    fireEvent.click(search());
    const input = () => screen.getByRole('combobox', { name: 'Search topics' });
    fireEvent.change(input(), { target: { value: 'zzz' } });
    expect(within(screen.getByRole('dialog')).getByRole('status').textContent).toBe('No results for “zzz”');
    fireEvent.keyDown(input(), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(search());

    fireEvent.click(search());
    fireEvent.keyDown(input(), { key: 'ArrowDown' });
    fireEvent.keyDown(input(), { key: 'Enter' });
    const question = screen.getByRole('button', { name: 'Which languages?' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(question.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(question);
  });

  it('takes only its own chord, and only while it is ready', () => {
    const outside = vi.fn();
    document.addEventListener('keydown', outside);
    const view = show();
    chord({ metaKey: true });
    expect(screen.getByRole('combobox', { name: 'Search topics' })).toBeTruthy();
    expect(outside).not.toHaveBeenCalled();
    chord();
    expect(screen.queryByRole('dialog')).toBeNull();
    chord({ ctrlKey: true, shiftKey: true });
    fireEvent.keyDown(document.body, { key: 'j', ctrlKey: true });
    expect(outside).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('dialog')).toBeNull();
    view.rerender(<DeveloperLanding {...props} loading />);
    chord();
    view.unmount();
    chord();
    expect(outside).toHaveBeenCalledTimes(4);
    document.removeEventListener('keydown', outside);
  });

  it('opens one palette inside the docs and hands the chord back on leaving', () => {
    window.location.hash = '#/templates/developers';
    render(<App />);
    chord();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByRole('combobox').getAttribute('aria-label')).toBe('Search topics');
    chord();
    act(() => {
      window.location.hash = '#/';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    chord();
    expect(screen.getByRole('combobox').getAttribute('aria-label')).toBe('Search the kit');
  });

  it('shows the demo and its states by address', () => {
    window.location.hash = '#/templates/developers?state=error';
    render(<DeveloperLandingDemo />);
    expect(screen.getByText('Could not load examples.')).toBeTruthy();
    act(() => {
      window.location.hash = '#/templates/developers?state=empty';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.getByText('No samples available.')).toBeTruthy();
  });
});
