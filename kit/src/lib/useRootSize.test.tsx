import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, renderHook } from '@testing-library/react';
import { useRootSize } from './useRootSize';

const root = document.documentElement;
/** Lets the MutationObserver report, and React render what follows from it. */
const change = (write: () => void) => act(async () => write());

describe('useRootSize', () => {
  afterEach(() => vi.restoreAllMocks());

  it('gives the root font size and follows a change of it', async () => {
    const { result } = renderHook(() => useRootSize());
    expect(result.current).toBe(16);
    await change(() => (root.style.fontSize = '53px'));
    expect(result.current).toBe(53);
    await change(() => root.removeAttribute('style'));
    expect(result.current).toBe(16);
  });

  it('reads again when the window is resized', async () => {
    const { result } = renderHook(() => useRootSize());
    const sheet = document.head.appendChild(document.createElement('style'));
    sheet.textContent = 'html { font-size: 20px }';
    try {
      await change(() => window.dispatchEvent(new Event('resize')));
      expect(result.current).toBe(20);
    } finally {
      sheet.remove();
    }
  });

  it('reads again when a transition of the root element ends', async () => {
    const { result } = renderHook(() => useRootSize());
    const sheet = document.head.appendChild(document.createElement('style'));
    sheet.textContent = 'html { font-size: 20px }'; // no attribute changes, as when the computed size is late
    try {
      await change(() => document.body.dispatchEvent(new Event('transitionend', { bubbles: true })));
      expect(result.current).toBe(16);
      await change(() => root.dispatchEvent(new Event('transitionend')));
      expect(result.current).toBe(20);
    } finally {
      sheet.remove();
    }
  });

  it('shares one observer between its users and removes it with the last one', async () => {
    const observe = vi.spyOn(MutationObserver.prototype, 'observe');
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');
    const sizes: number[][] = [[], []];
    function User({ at }: { at: 0 | 1 }) {
      sizes[at]?.push(useRootSize());
      return null;
    }
    const view = render(
      <>
        <User at={0} />
        <User at={1} />
      </>,
    );
    expect(observe).toHaveBeenCalledTimes(1);
    await change(() => (root.style.fontSize = '18px'));
    expect(sizes.map((seen) => seen.at(-1))).toEqual([18, 18]);
    view.rerender(<User at={0} />);
    expect(disconnect).not.toHaveBeenCalled();
    view.unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
