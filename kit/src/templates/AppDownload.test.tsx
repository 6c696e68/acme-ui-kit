import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { AppDownload, type AppDownloadProps } from './AppDownload';

const props: AppDownloadProps = {
  messages: [{ id: 'j5', author: 'Jonas Weber', text: 'Shall I put the rest on the shelf?' }],
  levels: [0.2, 0.6, 0.4],
  transcript: 'Shall I put the rest on the shelf?',
  chapters: [{ id: 'chat', title: 'Keep a conversation', note: 'Read the thread.', icon: 'users' }],
  swatches: [
    { value: 'blue', label: 'Blue', accent: 'blue' },
    { value: 'teal', label: 'Teal', accent: 'teal' },
  ],
  appHref: '#/templates/register',
};

type Utterance = { text: string; voice: unknown; onend: (() => void) | null; onerror: (() => void) | null };
const local = { localService: true, lang: 'en-GB' } as SpeechSynthesisVoice;
const remote = { localService: false, lang: 'en-US' } as SpeechSynthesisVoice;

function speech(voices: SpeechSynthesisVoice[] = [local]) {
  const spoken: Utterance[] = [];
  const listeners = new Set<() => void>();
  const events: string[] = [];
  const synth = {
    voices,
    getVoices: () => synth.voices,
    speak: vi.fn((utterance: Utterance) => spoken.push(utterance)),
    cancel: vi.fn(),
    addEventListener: (name: string, listener: () => void) => {
      events.push(`add ${name}`);
      listeners.add(listener);
    },
    removeEventListener: (name: string, listener: () => void) => {
      events.push(`remove ${name}`);
      listeners.delete(listener);
    },
  };
  vi.stubGlobal('speechSynthesis', synth);
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      voice = null;
      lang = '';
      onend = null;
      onerror = null;
      constructor(public text: string) {}
    },
  );
  const end = () => act(() => spoken[spoken.length - 1]!.onend!());
  return { synth, spoken, listeners, events, end };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const open = (more: Partial<AppDownloadProps> = {}) => {
  const view = render(<AppDownload {...props} {...more} />);
  fireEvent.click(screen.getByRole('radio', { name: 'Voice' }));
  return view;
};
const wave = () => screen.getByRole('slider', { name: 'Voice note' });
const key = (name: string) => fireEvent.keyDown(wave(), { key: name });
const word = (count: number, of = 8) => expect(screen.getByText(`Word ${count} of ${of}`)).toBeTruthy();
const UNAVAILABLE = 'Playback unavailable. Read the transcript.';

describe('AppDownload', () => {
  it('shows the chat, one h1 and the register link', () => {
    render(<AppDownload {...props} />);
    expect(screen.getByRole('list', { name: 'Example chat' })).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Get started' }).getAttribute('href')).toBe('#/templates/register');
    expect(screen.getByRole('link', { name: 'Get started' }).getAttribute('data-size')).toBe('md');
    expect(screen.getByText('Example only. No store download.')).toBeTruthy();
  });

  it('switches the preview by arrows', () => {
    render(<AppDownload {...props} />);
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Chat' }), { key: 'ArrowRight' });
    expect(wave()).toBeTruthy();
    expect(screen.queryByRole('list', { name: 'Example chat' })).toBeNull();
  });

  it('colours the phone only', () => {
    const { container } = render(<AppDownload {...props} />);
    const phone = () => container.querySelector('[data-accent].ui-appdl-phone')!;
    expect(phone().getAttribute('data-accent')).toBe('blue');
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Blue' }), { key: 'ArrowRight' });
    expect(phone().getAttribute('data-accent')).toBe('teal');
    expect(document.documentElement.getAttribute('data-accent')).toBeNull();
  });

  it('leaves a phone colour that turns unavailable for the first available one', () => {
    const { rerender, container } = render(<AppDownload {...props} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Teal' }));
    rerender(<AppDownload {...props} swatches={[props.swatches[0]!, { ...props.swatches[1]!, disabled: true }]} />);
    const blue = screen.getByRole('radio', { name: 'Blue' });
    expect([blue.getAttribute('aria-checked'), blue.tabIndex]).toEqual(['true', 0]);
    expect(container.querySelector('.ui-appdl-phone')!.getAttribute('data-accent')).toBe('blue');
    rerender(<AppDownload {...props} swatches={[{ ...props.swatches[0]!, disabled: true }, props.swatches[1]!]} />);
    expect(screen.getByRole('radio', { name: 'Teal' }).getAttribute('aria-checked')).toBe('true');
  });

  it('frames the phone without the edge of a card', () => {
    const { container } = render(<AppDownload {...props} />);
    expect(container.querySelector('.ui-appdl-phone')!.getAttribute('data-variant')).toBe('plain');
  });

  it('plays word by word with a local voice, pauses, resumes, ends and replays', () => {
    const { synth, spoken, end } = speech([remote, local]);
    open();
    expect(synth.speak).not.toHaveBeenCalled();
    press('Play note');
    expect([spoken[0]!.text, spoken[0]!.voice]).toEqual(['Shall', local]);
    end();
    word(1);
    press('Pause');
    expect(synth.cancel).toHaveBeenCalledTimes(1);
    act(() => spoken[1]!.onend!()); // late report of the cancelled run
    act(() => spoken[1]!.onerror!());
    word(1);
    press('Resume');
    expect(spoken[2]!.text).toBe('I');
    for (let index = 0; index < 7; index++) end();
    word(8);
    press('Replay');
    word(0);
    expect(spoken[spoken.length - 1]!.text).toBe('Shall');
  });

  it('seeks one word per arrow and to the ends, stopping what plays', () => {
    const { synth } = speech();
    open();
    press('Play note');
    key('ArrowRight');
    expect(synth.cancel).toHaveBeenCalledTimes(1);
    word(1);
    key('ArrowLeft');
    word(0);
    key('End');
    word(8);
    expect(screen.getByRole('button', { name: 'Replay' })).toBeTruthy();
    key('Home');
    word(0);
  });

  it('moves one word per arrow in a long note', () => {
    open({ transcript: Array.from({ length: 50 }, (_, index) => `w${index}`).join(' ') });
    key('ArrowRight');
    key('ArrowRight');
    word(2, 50);
    key('ArrowLeft');
    word(1, 50);
  });

  it.each([['the chat', () => fireEvent.click(screen.getByRole('radio', { name: 'Chat' }))], ['a new note', null]])('cancels once on leaving for %s', (_, leave) => {
    const { synth } = speech();
    const view = open();
    press('Play note');
    if (leave) leave();
    else view.rerender(<AppDownload {...props} transcript="Another note." />);
    expect(synth.cancel).toHaveBeenCalledTimes(1);
    view.unmount();
    expect(synth.cancel).toHaveBeenCalledTimes(1);
  });

  it('cancels on unmount', () => {
    const { synth } = speech();
    const view = open();
    press('Play note');
    view.unmount();
    expect(synth.cancel).toHaveBeenCalledTimes(1);
  });

  it('takes a press on the wave to the next word ahead and the one before behind', () => {
    speech();
    open();
    vi.spyOn(wave(), 'getBoundingClientRect').mockReturnValue({ left: 0, width: 800 } as DOMRect);
    const at = (clientX: number) => fireEvent(wave(), new MouseEvent('pointerdown', { bubbles: true, clientX }));
    at(250);
    word(3);
    at(150);
    word(1);
  });

  it('waits for late voices', () => {
    vi.useFakeTimers();
    const { synth, spoken, listeners, events } = speech([]);
    open();
    press('Play note');
    expect(spoken).toHaveLength(0);
    synth.voices = [local];
    act(() => listeners.forEach((listener) => listener()));
    expect(spoken[0]!.text).toBe('Shall');
    expect(events).toEqual(['add voiceschanged', 'remove voiceschanged']);
    expect(listeners.size).toBe(0);
    act(() => void vi.advanceTimersByTime(1000));
    expect(spoken).toHaveLength(1);
  });

  it('gives up on voices after one second', () => {
    vi.useFakeTimers();
    const { listeners } = speech([]);
    open();
    press('Play note');
    act(() => void vi.advanceTimersByTime(999));
    expect(screen.queryByText(UNAVAILABLE)).toBeNull();
    act(() => void vi.advanceTimersByTime(1));
    expect(screen.getByText(UNAVAILABLE)).toBeTruthy();
    expect(listeners.size).toBe(0);
  });

  it('stops waiting when paused or closed', () => {
    vi.useFakeTimers();
    const { listeners, spoken } = speech([]);
    const view = open();
    press('Play note');
    press('Pause');
    expect(listeners.size).toBe(0);
    act(() => void vi.advanceTimersByTime(1000));
    expect(screen.queryByText(UNAVAILABLE)).toBeNull();
    press('Resume');
    view.unmount();
    expect([listeners.size, spoken.length]).toEqual([0, 0]);
  });

  it('keeps the transcript when there is only a remote voice, a failure or no speech at all', () => {
    const { synth, spoken } = speech([remote]);
    open();
    press('Play note');
    expect(screen.getByText(UNAVAILABLE)).toBeTruthy();
    expect(synth.speak).not.toHaveBeenCalled();
    synth.voices = [local];
    press('Play note');
    act(() => spoken[0]!.onerror!());
    expect(screen.getByText(UNAVAILABLE)).toBeTruthy();
    vi.stubGlobal('speechSynthesis', undefined);
    press('Play note');
    expect(screen.getByText(UNAVAILABLE)).toBeTruthy();
    expect(screen.getByText('shelf?')).toBeTruthy();
  });

  it('says when there is no voice note', () => {
    open({ levels: [] });
    expect(screen.getByText('No voice note.')).toBeTruthy();
    expect(screen.getByText('shelf?')).toBeTruthy();
    expect(screen.queryByRole('slider')).toBeNull();
  });

  it('covers load, error with retry, late data and empty', () => {
    const onRetry = vi.fn();
    const { rerender } = render(<AppDownload {...props} loading />);
    expect(screen.queryByRole('radiogroup')).toBeNull();
    rerender(<AppDownload {...props} error="Could not load phone preview." onRetry={onRetry} />);
    press('Try again');
    expect(onRetry).toHaveBeenCalledTimes(1);
    rerender(<AppDownload {...props} />);
    expect(screen.getByRole('list', { name: 'Example chat' })).toBeTruthy();
    rerender(<AppDownload {...props} messages={[]} />);
    expect(screen.getByText('No conversation yet.')).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });
});
