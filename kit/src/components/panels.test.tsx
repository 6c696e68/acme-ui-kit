import { useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
// @ts-expect-error Node builtins are available in the test runner; the kit's browser types do not declare them.
import { readFileSync } from 'node:fs';
// @ts-expect-error Node builtins are available in the test runner; the kit's browser types do not declare them.
import { dirname, join } from 'node:path';
// @ts-expect-error Node builtins are available in the test runner; the kit's browser types do not declare them.
import { fileURLToPath } from 'node:url';
import { HoverCard } from './HoverCard';
import { ScrollArea } from './ScrollArea';
import { Splitter } from './Splitter';
import { Tour, type TourCloseReason, type TourStep } from './Tour';

const here = dirname(fileURLToPath(import.meta.url));
const panelsCss = readFileSync(join(here, 'panels.css'), 'utf8');

/** The text between the opening brace of the rule that starts at `from` and its matching close. */
function braceBlock(from: number): string {
  const open = panelsCss.indexOf('{', from);
  let depth = 0;
  for (let at = open; at < panelsCss.length; at++) {
    if (panelsCss[at] === '{') depth++;
    else if (panelsCss[at] === '}' && --depth === 0) return panelsCss.slice(open + 1, at);
  }
  return '';
}

function ruleBlock(selector: string): string {
  const start = panelsCss.indexOf(selector);
  expect(start).toBeGreaterThanOrEqual(0);
  return braceBlock(start);
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('HoverCard', () => {
  it('opens after the mouse rests on the trigger, stays open across the gap and inside the card, and closes on leave', () => {
    vi.useFakeTimers();
    render(
      <HoverCard trigger={<button type="button">Acme Studio</button>} label="About Acme Studio" delay={200}>
        <a href="#team">Meet the team</a>
      </HoverCard>,
    );
    const trigger = screen.getByRole('button', { name: 'Acme Studio' });
    fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
    expect(screen.queryByRole('dialog')).toBeNull();
    act(() => vi.advanceTimersByTime(199));
    expect(screen.queryByRole('dialog')).toBeNull();
    act(() => vi.advanceTimersByTime(1));

    const card = screen.getByRole('dialog', { name: 'About Acme Studio' });
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.getAttribute('aria-controls')).toBe(card.id);

    fireEvent.pointerLeave(trigger, { pointerType: 'mouse' });
    act(() => vi.advanceTimersByTime(60));
    expect(screen.queryByRole('dialog')).not.toBeNull();
    fireEvent.pointerEnter(card, { pointerType: 'mouse' });
    act(() => vi.advanceTimersByTime(500));
    expect(screen.getByRole('dialog')).toBe(card);

    fireEvent.pointerLeave(card, { pointerType: 'mouse' });
    act(() => vi.advanceTimersByTime(119));
    expect(screen.queryByRole('dialog')).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('cancels a pending open when the pointer leaves early, and closes after the grace when it does not enter the card', () => {
    vi.useFakeTimers();
    render(
      <HoverCard trigger={<button type="button">Acme Studio</button>} label="Studio" delay={200}>
        Details
      </HoverCard>,
    );
    const trigger = screen.getByRole('button', { name: 'Acme Studio' });
    fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
    fireEvent.pointerLeave(trigger, { pointerType: 'mouse' });
    act(() => vi.advanceTimersByTime(400));
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
    act(() => vi.advanceTimersByTime(200));
    expect(screen.getByRole('dialog')).not.toBeNull();
    fireEvent.pointerLeave(trigger, { pointerType: 'mouse' });
    act(() => vi.advanceTimersByTime(119));
    expect(screen.queryByRole('dialog')).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens on keyboard focus and closes on blur and Escape', () => {
    render(
      <HoverCard trigger={<button type="button">Acme Studio</button>} label="Studio" delay={500}>
        Details
      </HoverCard>,
    );
    const trigger = screen.getByRole('button', { name: 'Acme Studio' });
    act(() => trigger.focus());
    expect(screen.getByRole('dialog', { name: 'Studio' })).toBeTruthy();

    act(() => trigger.blur());
    expect(screen.queryByRole('dialog')).toBeNull();

    act(() => trigger.focus());
    expect(screen.getByRole('dialog', { name: 'Studio' })).toBeTruthy();
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps the card open while focus moves from the trigger into the card, and closes when focus leaves both', () => {
    render(
      <HoverCard trigger={<button type="button">Acme Studio</button>} label="Studio">
        <button type="button">Open details</button>
      </HoverCard>,
    );
    const trigger = screen.getByRole('button', { name: 'Acme Studio' });
    act(() => trigger.focus());
    const inside = screen.getByRole('button', { name: 'Open details' });
    fireEvent.blur(trigger, { relatedTarget: inside });
    expect(screen.getByRole('dialog', { name: 'Studio' })).toBeTruthy();
    fireEvent.blur(inside, { relatedTarget: document.body });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('does not open on a touch tap, so the link stays usable', () => {
    vi.useFakeTimers();
    const onClick = vi.fn();
    render(
      <HoverCard
        trigger={
          <a href="#about" onClick={(event) => { event.preventDefault(); onClick(); }}>
            About Acme
          </a>
        }
        label="About Acme"
        delay={100}
      >
        Details
      </HoverCard>,
    );
    const trigger = screen.getByRole('link', { name: 'About Acme' });
    fireEvent.pointerEnter(trigger, { pointerType: 'touch' });
    act(() => vi.advanceTimersByTime(300));
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.pointerDown(trigger, { pointerType: 'touch' });
    fireEvent.pointerUp(trigger, { pointerType: 'touch' });
    // A tap focuses the link without a focus ring; that focus must not open the card.
    const original = Element.prototype.matches;
    const spy = vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
      if (selector === ':focus-visible') return false;
      return original.call(this, selector);
    });
    act(() => trigger.focus());
    fireEvent.click(trigger);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();

    act(() => vi.advanceTimersByTime(0));
    act(() => trigger.blur());
    act(() => trigger.focus());
    expect(screen.queryByRole('dialog')).toBeNull();
    spy.mockRestore();

    act(() => trigger.blur());
    act(() => trigger.focus());
    expect(screen.getByRole('dialog', { name: 'About Acme' })).toBeTruthy();
  });

  it('keeps keyboard focus working after a press that releases elsewhere or a touch scroll', () => {
    render(
      <HoverCard trigger={<button type="button">Acme Studio</button>} label="Studio">
        Details
      </HoverCard>,
    );
    const trigger = screen.getByRole('button', { name: 'Acme Studio' });
    // The pointer goes down on the trigger and comes up somewhere else: no pointerup reaches it.
    fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
    act(() => trigger.focus());
    expect(screen.getByRole('dialog', { name: 'Studio' })).toBeTruthy();
    act(() => trigger.blur());
    expect(screen.queryByRole('dialog')).toBeNull();

    // A touch scroll starts on the trigger and is cancelled: no pointerup reaches it either.
    fireEvent.pointerDown(trigger, { pointerType: 'touch' });
    fireEvent.pointerCancel(trigger, { pointerType: 'touch' });
    act(() => trigger.focus());
    expect(screen.getByRole('dialog', { name: 'Studio' })).toBeTruthy();
  });

  it('works controlled and does not report a close for a card the parent keeps closed', () => {
    vi.useFakeTimers();
    const onOpenChange = vi.fn();
    const trigger = <button type="button">Acme Studio</button>;
    const { rerender } = render(
      <HoverCard open={false} onOpenChange={onOpenChange} trigger={trigger} label="Studio" delay={100}>
        Details
      </HoverCard>,
    );
    const button = screen.getByRole('button', { name: 'Acme Studio' });
    fireEvent.pointerEnter(button, { pointerType: 'mouse' });
    act(() => vi.advanceTimersByTime(100));
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole('dialog')).toBeNull();

    onOpenChange.mockClear();
    fireEvent.pointerLeave(button, { pointerType: 'mouse' });
    act(() => vi.advanceTimersByTime(200));
    expect(onOpenChange).not.toHaveBeenCalled();

    onOpenChange.mockClear();
    rerender(
      <HoverCard open onOpenChange={onOpenChange} trigger={trigger} label="Studio" delay={100}>
        Details
      </HoverCard>,
    );
    expect(screen.getByRole('dialog', { name: 'Studio' })).toBeTruthy();
    fireEvent.pointerLeave(button, { pointerType: 'mouse' });
    act(() => vi.advanceTimersByTime(120));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole('dialog', { name: 'Studio' })).toBeTruthy();
    rerender(
      <HoverCard open={false} onOpenChange={onOpenChange} trigger={trigger} label="Studio" delay={100}>
        Details
      </HoverCard>,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('ends its timers on unmount', () => {
    vi.useFakeTimers();
    const onOpenChange = vi.fn();
    const { unmount } = render(
      <HoverCard trigger={<button type="button">Acme Studio</button>} label="Studio" delay={300} onOpenChange={onOpenChange}>
        Details
      </HoverCard>,
    );
    fireEvent.pointerEnter(screen.getByRole('button', { name: 'Acme Studio' }), { pointerType: 'mouse' });
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    act(() => vi.advanceTimersByTime(1000));
    expect(onOpenChange).not.toHaveBeenCalled();

    const second = render(
      <HoverCard trigger={<button type="button">Acme Studio</button>} label="Studio" delay={0}>
        Details
      </HoverCard>,
    );
    const trigger = screen.getByRole('button', { name: 'Acme Studio' });
    fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
    fireEvent.pointerLeave(trigger, { pointerType: 'mouse' });
    expect(vi.getTimerCount()).toBe(1);
    second.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

function TourDemo({
  startOpen = true,
  defaultIndex = 0,
  variant = 'full',
  onClose,
}: {
  startOpen?: boolean;
  defaultIndex?: number;
  variant?: 'full' | 'missing-first' | 'missing-middle' | 'missing-all';
  onClose?: (reason: TourCloseReason) => void;
}) {
  const [open, setOpen] = useState(startOpen);
  const first = useRef<HTMLDivElement>(null);
  const second = useRef<HTMLDivElement>(null);
  const close = (reason: TourCloseReason) => {
    onClose?.(reason);
    setOpen(false);
  };
  const steps: TourStep[] =
    variant === 'missing-all'
      ? [
          { target: '#no-first', title: 'No first', text: 'Not here.' },
          { target: '#no-second', title: 'No second', text: 'Not here either.' },
        ]
      : [
          { target: variant === 'missing-first' ? '#no-first' : first, title: 'First step', text: 'First details.' },
          { target: variant === 'missing-middle' ? '#no-middle' : second, title: 'Second step', text: 'Second details.' },
          { target: '#tour-third', title: 'Third step', text: 'Third details.' },
        ];
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Start tour
      </button>
      <div ref={first} id="tour-first">
        First target
      </div>
      <div ref={second} id="tour-second">
        Second target
      </div>
      <div id="tour-third">Third target</div>
      <Tour open={open} defaultIndex={defaultIndex} steps={steps} onClose={close} />
    </>
  );
}

describe('Tour', () => {
  it('lights the target, scrolls it into view, walks the steps with Back, Next and Done, and returns focus to where it started', () => {
    const onClose = vi.fn();
    render(<TourDemo startOpen={false} onClose={onClose} />);
    const start = screen.getByRole('button', { name: 'Start tour' });
    const target = document.getElementById('tour-first') as HTMLElement;
    const scroll = vi.fn();
    target.scrollIntoView = scroll;
    start.focus();
    fireEvent.click(start);

    const first = screen.getByRole('dialog', { name: 'First step' });
    expect(first.textContent).toContain('1 of 3');
    expect(screen.getByRole('button', { name: 'Back' }).hasAttribute('disabled')).toBe(true);
    const next = screen.getByRole('button', { name: 'Next' });
    expect(document.activeElement).toBe(next);
    expect(scroll).toHaveBeenCalledWith({ block: 'center', inline: 'nearest' });
    const light = document.querySelector('.ui-tour-light') as HTMLElement;
    expect(light).not.toBeNull();
    expect(light.getAttribute('aria-hidden')).toBe('true');

    fireEvent.click(next);
    expect(screen.getByRole('dialog', { name: 'Second step' }).textContent).toContain('2 of 3');
    expect(screen.getByRole('button', { name: 'Back' }).hasAttribute('disabled')).toBe(false);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next' }));

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('dialog', { name: 'Third step' }).textContent).toContain('3 of 3');
    const done = screen.getByRole('button', { name: 'Done' });
    expect(document.activeElement).toBe(done);

    fireEvent.click(done);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith('done');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.querySelector('.ui-tour-light')).toBeNull();
    expect(document.activeElement).toBe(start);
  });

  it('goes back, skips with Skip, and skips with Escape', () => {
    const onClose = vi.fn();
    render(<TourDemo onClose={onClose} />);
    expect(screen.getByRole('dialog', { name: 'First step' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('dialog', { name: 'Second step' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('dialog', { name: 'First step' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Back' }).hasAttribute('disabled')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(onClose).toHaveBeenCalledWith('skip');
    expect(screen.queryByRole('dialog')).toBeNull();

    onClose.mockClear();
    render(<TourDemo onClose={onClose} />);
    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith('skip');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('passes over a step whose target is not on the page', () => {
    const onClose = vi.fn();
    render(<TourDemo variant="missing-first" onClose={onClose} />);
    expect(screen.getByRole('dialog', { name: 'Second step' }).textContent).toContain('2 of 3');
    expect(screen.queryByRole('dialog', { name: 'First step' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('dialog', { name: 'Third step' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(onClose).toHaveBeenCalledWith('done');
  });

  it('closes as done when no step has a target', () => {
    const onClose = vi.fn();
    render(<TourDemo variant="missing-all" onClose={onClose} />);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith('done');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.querySelector('.ui-tour-light')).toBeNull();
  });

  it('mounts the light before the panel so the scrim does not cover it', () => {
    render(<TourDemo onClose={vi.fn()} />);
    const light = document.querySelector('.ui-tour-light') as HTMLElement;
    const dialog = screen.getByRole('dialog', { name: 'First step' });
    const lightPortal = light.closest('.ui-portal');
    const panelPortal = dialog.closest('.ui-portal');
    expect(lightPortal).not.toBeNull();
    expect(panelPortal).not.toBeNull();
    const portals = Array.from(document.body.children).filter((child) => child.classList.contains('ui-portal'));
    expect(portals.indexOf(lightPortal as Element)).toBeLessThan(portals.indexOf(panelPortal as Element));
  });

  it('starts again at the default step when reopened after finishing', () => {
    const onClose = vi.fn();
    render(<TourDemo startOpen={false} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start tour' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(onClose).toHaveBeenCalledWith('done');
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Start tour' }));
    expect(screen.getByRole('dialog', { name: 'First step' }).textContent).toContain('1 of 3');
  });

  it('resets to the first step on reopen even when the last target was removed', () => {
    const onClose = vi.fn();
    function RemovableTour() {
      const [open, setOpen] = useState(true);
      const [showLast, setShowLast] = useState(true);
      const steps: TourStep[] = [
        { target: '#reopen-first', title: 'First step', text: 'First details.' },
        { target: '#reopen-second', title: 'Second step', text: 'Second details.' },
        { target: '#reopen-third', title: 'Third step', text: 'Third details.' },
      ];
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Start tour
          </button>
          <button type="button" onClick={() => setShowLast(false)}>
            Remove last
          </button>
          <div id="reopen-first">First target</div>
          <div id="reopen-second">Second target</div>
          {showLast ? <div id="reopen-third">Third target</div> : null}
          <Tour
            open={open}
            steps={steps}
            onClose={(reason) => {
              onClose(reason);
              setOpen(false);
            }}
          />
        </>
      );
    }
    render(<RemovableTour />);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenLastCalledWith('done');

    fireEvent.click(screen.getByRole('button', { name: 'Remove last' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start tour' }));
    expect(screen.getByRole('dialog', { name: 'First step' }).textContent).toContain('1 of 3');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('moves focus to Next when Back becomes disabled', () => {
    render(<TourDemo onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    const back = screen.getByRole('button', { name: 'Back' });
    back.focus();
    fireEvent.click(back);
    expect(screen.getByRole('dialog', { name: 'First step' })).toBeTruthy();
    expect(back.hasAttribute('disabled')).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next' }));
  });

  it('works controlled with index and reports every step change', () => {
    const onClose = vi.fn();
    const onIndexChange = vi.fn();
    const steps: TourStep[] = [
      { target: '#controlled-one', title: 'One step', text: 'One.' },
      { target: '#controlled-two', title: 'Two step', text: 'Two.' },
    ];
    function Controlled({ index }: { index: number }) {
      return (
        <>
          <div id="controlled-one">One target</div>
          <div id="controlled-two">Two target</div>
          <Tour open index={index} steps={steps} onIndexChange={onIndexChange} onClose={onClose} />
        </>
      );
    }
    const { rerender } = render(<Controlled index={0} />);
    expect(screen.getByRole('dialog', { name: 'One step' }).textContent).toContain('1 of 2');
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole('dialog', { name: 'One step' })).toBeTruthy();

    rerender(<Controlled index={1} />);
    expect(screen.getByRole('dialog', { name: 'Two step' }).textContent).toContain('2 of 2');
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onIndexChange).toHaveBeenLastCalledWith(0);
    expect(screen.getByRole('dialog', { name: 'Two step' })).toBeTruthy();

    rerender(<Controlled index={1} />);
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(onClose).toHaveBeenCalledWith('done');
  });

  it('passes over a missing middle step going forward and back', () => {
    const onClose = vi.fn();
    render(<TourDemo variant="missing-middle" onClose={onClose} />);
    expect(screen.getByRole('dialog', { name: 'First step' }).textContent).toContain('1 of 3');
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('dialog', { name: 'Third step' }).textContent).toContain('3 of 3');
    expect(screen.queryByRole('dialog', { name: 'Second step' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('dialog', { name: 'First step' })).toBeTruthy();
  });

  it('treats the lit target of the current step as inside after moving on', () => {
    const onClose = vi.fn();
    render(<TourDemo onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('dialog', { name: 'Second step' })).toBeTruthy();
    fireEvent.pointerDown(document.getElementById('tour-second') as HTMLElement);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Second step' })).toBeTruthy();

    fireEvent.pointerDown(document.getElementById('tour-first') as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith('skip');
  });

  it('ends its scroll and resize listeners and its observer on unmount', () => {
    const observe = vi.fn();
    const disconnects: Array<ReturnType<typeof vi.fn>> = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = observe;
        disconnect = vi.fn();
        constructor() {
          disconnects.push(this.disconnect);
        }
      },
    );
    const addWindow = vi.spyOn(window, 'addEventListener');
    const removeWindow = vi.spyOn(window, 'removeEventListener');
    const { unmount } = render(<TourDemo onClose={vi.fn()} />);
    unmount();
    const watched = addWindow.mock.calls.filter(([type]) => type === 'scroll' || type === 'resize');
    expect(watched.length).toBeGreaterThan(0);
    for (const [type, handler, options] of watched) {
      const removed = removeWindow.mock.calls.some(
        ([removedType, removedHandler, removedOptions]) =>
          removedType === type && removedHandler === handler && (removedOptions === true) === (options === true),
      );
      expect(removed).toBe(true);
    }
    expect(disconnects.length).toBeGreaterThan(0);
    for (const disconnect of disconnects) expect(disconnect).toHaveBeenCalledTimes(1);
    expect(observe).toHaveBeenCalled();
  });
});

describe('Splitter', () => {
  it('is two panes and a labelled separator with its values and orientation', () => {
    const { rerender } = render(
      <Splitter label="Plan details" start={<p>Plan</p>} end={<p>Usage</p>} />,
    );
    expect(screen.getByRole('group', { name: 'Plan details' }).getAttribute('data-orientation')).toBe('horizontal');
    expect(screen.getByText('Plan')).toBeTruthy();
    expect(screen.getByText('Usage')).toBeTruthy();
    const separator = screen.getByRole('separator', { name: 'Plan details' });
    expect(separator.getAttribute('aria-valuenow')).toBe('50');
    expect(separator.getAttribute('aria-valuemin')).toBe('20');
    expect(separator.getAttribute('aria-valuemax')).toBe('80');
    expect(separator.getAttribute('aria-orientation')).toBe('vertical');
    expect(separator.getAttribute('tabindex')).toBe('0');
    expect(screen.getByRole('group', { name: 'Plan details' }).style.getPropertyValue('--_split')).toBe('50%');

    rerender(<Splitter label="Plan details" orientation="vertical" start={<p>Plan</p>} end={<p>Usage</p>} />);
    expect(screen.getByRole('separator', { name: 'Plan details' }).getAttribute('aria-orientation')).toBe('horizontal');
  });

  it('moves by two with arrows, goes to the limits with Home and End, and resets with a double click', () => {
    const onChange = vi.fn();
    render(<Splitter label="Plan details" start={<p>Plan</p>} end={<p>Usage</p>} onChange={onChange} />);
    const separator = screen.getByRole('separator', { name: 'Plan details' });
    fireEvent.keyDown(separator, { key: 'ArrowRight' });
    expect(separator.getAttribute('aria-valuenow')).toBe('52');
    fireEvent.keyDown(separator, { key: 'ArrowLeft' });
    expect(separator.getAttribute('aria-valuenow')).toBe('50');
    fireEvent.keyDown(separator, { key: 'ArrowDown' });
    expect(separator.getAttribute('aria-valuenow')).toBe('52');
    fireEvent.keyDown(separator, { key: 'Home' });
    expect(separator.getAttribute('aria-valuenow')).toBe('20');
    fireEvent.keyDown(separator, { key: 'End' });
    expect(separator.getAttribute('aria-valuenow')).toBe('80');
    fireEvent.keyDown(separator, { key: 'End' });
    expect(separator.getAttribute('aria-valuenow')).toBe('80');
    fireEvent.doubleClick(separator);
    expect(separator.getAttribute('aria-valuenow')).toBe('50');
    expect(onChange.mock.calls.map((call) => call[0])).toEqual([52, 50, 52, 20, 80, 50]);
  });

  it('drags with pointer capture, clamps to the limits, and stops after the pointer is released', () => {
    const onChange = vi.fn();
    render(
      <Splitter label="Plan details" start={<p>Plan</p>} end={<p>Usage</p>} min={20} max={80} onChange={onChange} />,
    );
    const root = screen.getByRole('group', { name: 'Plan details' });
    const separator = screen.getByRole('separator', { name: 'Plan details' });
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 0,
      width: 400,
      height: 200,
      right: 500,
      bottom: 200,
      x: 100,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);
    const capture = vi.fn();
    const release = vi.fn();
    Object.assign(separator, { setPointerCapture: capture, hasPointerCapture: () => true, releasePointerCapture: release });

    fireEvent.pointerDown(separator, { button: 0, pointerId: 1, clientX: 300 });
    expect(capture).toHaveBeenCalledWith(1);
    fireEvent.pointerMove(separator, { pointerId: 1, clientX: 400 });
    expect(separator.getAttribute('aria-valuenow')).toBe('75');
    expect(root.style.getPropertyValue('--_split')).toBe('75%');
    fireEvent.pointerMove(separator, { pointerId: 1, clientX: 1000 });
    expect(separator.getAttribute('aria-valuenow')).toBe('80');
    fireEvent.pointerUp(separator, { pointerId: 1 });
    expect(release).toHaveBeenCalledWith(1);
    fireEvent.pointerMove(separator, { pointerId: 1, clientX: 300 });
    expect(separator.getAttribute('aria-valuenow')).toBe('80');
    expect(onChange.mock.calls.map((call) => call[0])).toEqual([75, 80]);
  });

  it('keeps the value still when the drag starts at the centre of the handle', () => {
    const onChange = vi.fn();
    render(<Splitter label="Plan details" start={<p>Plan</p>} end={<p>Usage</p>} onChange={onChange} />);
    const root = screen.getByRole('group', { name: 'Plan details' });
    const separator = screen.getByRole('separator', { name: 'Plan details' });
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 0,
      width: 400,
      height: 200,
      right: 500,
      bottom: 200,
      x: 100,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);
    // The separator's line sits at 50% (x = 300); its centre is 6px to the right.
    fireEvent.pointerDown(separator, { button: 0, pointerId: 1, clientX: 306 });
    expect(separator.getAttribute('aria-valuenow')).toBe('50');
    fireEvent.pointerMove(separator, { pointerId: 1, clientX: 307 });
    expect(separator.getAttribute('aria-valuenow')).toBe('50');
    fireEvent.pointerMove(separator, { pointerId: 1, clientX: 406 });
    expect(separator.getAttribute('aria-valuenow')).toBe('75');
    fireEvent.pointerUp(separator, { pointerId: 1 });
    expect(onChange.mock.calls.map((call) => call[0])).toEqual([75]);
  });

  it('drags vertically when the panes are stacked', () => {
    render(<Splitter label="Stack" orientation="vertical" start={<p>Top</p>} end={<p>Bottom</p>} />);
    const root = screen.getByRole('group', { name: 'Stack' });
    const separator = screen.getByRole('separator', { name: 'Stack' });
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 100,
      width: 200,
      height: 400,
      right: 200,
      bottom: 500,
      x: 0,
      y: 100,
      toJSON: () => ({}),
    } as DOMRect);
    fireEvent.pointerDown(separator, { button: 0, pointerId: 2, clientY: 300 });
    fireEvent.pointerMove(separator, { pointerId: 2, clientY: 400 });
    expect(separator.getAttribute('aria-valuenow')).toBe('75');
    fireEvent.pointerUp(separator, { pointerId: 2 });
  });

  it('works controlled and reports every change', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Splitter label="Plan details" value={50} onChange={onChange} start={<p>Plan</p>} end={<p>Usage</p>} />,
    );
    const separator = screen.getByRole('separator', { name: 'Plan details' });
    fireEvent.keyDown(separator, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(52);
    expect(separator.getAttribute('aria-valuenow')).toBe('50');
    rerender(<Splitter label="Plan details" value={52} onChange={onChange} start={<p>Plan</p>} end={<p>Usage</p>} />);
    expect(separator.getAttribute('aria-valuenow')).toBe('52');
  });
});

describe('ScrollArea', () => {
  it('fades the side with more content, and is a focusable labelled region only while it overflows', () => {
    let scrollHeight = 500;
    const clientHeight = 200;
    const heights = vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(() => scrollHeight);
    const clients = vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(clientHeight);
    const { container } = render(
      <ScrollArea label="Release notes" maxHeight={120}>
        <p>Long content</p>
      </ScrollArea>,
    );
    const scroller = container.querySelector('.ui-scroll-area') as HTMLElement;
    expect(scroller.style.maxHeight).toBe('calc(120 * var(--ui-unit))');
    expect(screen.getByRole('region', { name: 'Release notes' })).toBe(scroller);
    expect(scroller.tabIndex).toBe(0);
    expect(scroller.hasAttribute('data-start')).toBe(false);
    expect(scroller.hasAttribute('data-end')).toBe(true);

    Object.defineProperty(scroller, 'scrollTop', { value: 100, writable: true, configurable: true });
    fireEvent.scroll(scroller);
    expect(scroller.hasAttribute('data-start')).toBe(true);
    expect(scroller.hasAttribute('data-end')).toBe(true);

    scroller.scrollTop = 300;
    fireEvent.scroll(scroller);
    expect(scroller.hasAttribute('data-start')).toBe(true);
    expect(scroller.hasAttribute('data-end')).toBe(false);

    scrollHeight = 200;
    fireEvent.scroll(scroller);
    expect(screen.queryByRole('region', { name: 'Release notes' })).toBeNull();
    expect(scroller.hasAttribute('aria-label')).toBe(false);
    expect(scroller.hasAttribute('tabindex')).toBe(false);
    expect(scroller.hasAttribute('data-start')).toBe(false);
    expect(scroller.hasAttribute('data-end')).toBe(false);
    heights.mockRestore();
    clients.mockRestore();
  });

  it('uses the horizontal edges when axis is x', () => {
    const widths = vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(600);
    const clients = vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(200);
    const { container } = render(
      <ScrollArea label="Columns" axis="x" maxHeight="8rem">
        <p>Wide content</p>
      </ScrollArea>,
    );
    const scroller = container.querySelector('.ui-scroll-area') as HTMLElement;
    expect(scroller.style.maxHeight).toBe('8rem');
    expect(scroller.getAttribute('data-axis')).toBe('x');
    expect(scroller.hasAttribute('data-start')).toBe(false);
    expect(scroller.hasAttribute('data-end')).toBe(true);

    Object.defineProperty(scroller, 'scrollLeft', { value: 200, writable: true, configurable: true });
    fireEvent.scroll(scroller);
    expect(scroller.hasAttribute('data-start')).toBe(true);
    expect(scroller.hasAttribute('data-end')).toBe(true);

    scroller.scrollLeft = 400;
    fireEvent.scroll(scroller);
    expect(scroller.hasAttribute('data-start')).toBe(true);
    expect(scroller.hasAttribute('data-end')).toBe(false);
    widths.mockRestore();
    clients.mockRestore();
  });

  it('reads a negative scrollLeft in RTL as the distance scrolled', () => {
    const widths = vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(600);
    const clients = vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(200);
    const { container } = render(
      <ScrollArea label="Columns" axis="x">
        <p>Wide content</p>
      </ScrollArea>,
    );
    const scroller = container.querySelector('.ui-scroll-area') as HTMLElement;
    Object.defineProperty(scroller, 'scrollLeft', { value: -200, writable: true, configurable: true });
    fireEvent.scroll(scroller);
    expect(scroller.hasAttribute('data-start')).toBe(true);
    expect(scroller.hasAttribute('data-end')).toBe(true);

    scroller.scrollLeft = -400;
    fireEvent.scroll(scroller);
    expect(scroller.hasAttribute('data-start')).toBe(true);
    expect(scroller.hasAttribute('data-end')).toBe(false);
    widths.mockRestore();
    clients.mockRestore();
  });

  it('removes its scroll and resize listeners and disconnects its observer on unmount', () => {
    const disconnect = vi.fn();
    const observe = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = observe;
        disconnect = disconnect;
      },
    );
    const removeWindow = vi.spyOn(window, 'removeEventListener');
    const { container, unmount } = render(
      <ScrollArea label="Release notes">
        <p>Short</p>
      </ScrollArea>,
    );
    const scroller = container.querySelector('.ui-scroll-area') as HTMLElement;
    const removeNode = vi.spyOn(scroller, 'removeEventListener');
    unmount();
    expect(removeNode).toHaveBeenCalledWith('scroll', expect.any(Function));
    expect(removeWindow).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(disconnect).toHaveBeenCalled();
    expect(observe).toHaveBeenCalledWith(scroller);
  });
});

describe('panels styles', () => {
  it('gives the splitter panes the full height of their root', () => {
    expect(ruleBlock('.ui-splitter-panes')).toMatch(/height:\s*100%;/);
  });

  it('keeps the separator at least 24px across at the small scale', () => {
    expect(panelsCss).toContain('grid-template-columns: minmax(0, var(--_split, 50%)) max(1.5rem, calc(24 * var(--ui-unit))) minmax(0, 1fr);');
    expect(panelsCss).toContain('grid-template-rows: minmax(0, var(--_split, 50%)) max(1.5rem, calc(24 * var(--ui-unit))) minmax(0, 1fr);');
  });

  it('stacks the panes and hides the handle below 40rem of the splitter width', () => {
    expect(ruleBlock('.ui-splitter')).toContain('container-type: inline-size;');
    const start = panelsCss.indexOf('@container (max-width: 40rem)');
    expect(start).toBeGreaterThanOrEqual(0);
    const block = braceBlock(start);
    const panes = block.slice(block.indexOf('.ui-splitter[data-orientation] .ui-splitter-panes'));
    expect(panes).toContain('grid-template-columns: minmax(0, 1fr);');
    expect(panes).toContain('grid-template-rows: auto auto;');
    const handle = block.slice(block.indexOf('.ui-splitter-handle'));
    expect(handle).toContain('display: none;');
  });
});
