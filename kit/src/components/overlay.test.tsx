import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Button } from './Button';
import { ContextMenu, Menu, MenuItem, MenuLabel, MenuSeparator } from './Menu';
import { Popover } from './Popover';
import { Select } from './Select';
import { Tooltip } from './Tooltip';

describe('Popover', () => {
  it('opens from its trigger and says so', () => {
    render(
      <Popover trigger={<Button>Filters</Button>} label="Filters">
        <button type="button">Apply</button>
      </Popover>,
    );
    const trigger = screen.getByRole('button', { name: 'Filters' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(trigger);
    const dialog = screen.getByRole('dialog', { name: 'Filters' });
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.getAttribute('aria-controls')).toBe(dialog.id);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Apply' }));
  });

  it('keeps the theme of the island it was opened in, although it is portalled', () => {
    render(
      <div data-theme="dark" data-accent="green">
        <Popover trigger={<Button>Open</Button>} label="Panel">
          Content
        </Popover>
      </div>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    const dialog = screen.getByRole('dialog', { name: 'Panel' });
    expect(dialog.closest('[data-theme]')?.getAttribute('data-theme')).toBe('dark');
    expect(dialog.closest('[data-accent]')?.getAttribute('data-accent')).toBe('green');
    expect(dialog.closest('.ui-portal')?.parentElement).toBe(document.body);
  });

  it('does not copy the theme of the root element, so it keeps following it', () => {
    document.documentElement.dataset.theme = 'dark';
    render(
      <Popover trigger={<Button>Open</Button>} label="Panel">
        Content
      </Popover>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('dialog').closest('.ui-portal')?.hasAttribute('data-theme')).toBe(false);
  });

  it('closes on Escape and gives the focus back to its trigger', () => {
    render(
      <Popover trigger={<Button>Filters</Button>} label="Filters">
        <button type="button">Apply</button>
      </Popover>,
    );
    const trigger = screen.getByRole('button', { name: 'Filters' });
    trigger.focus();
    fireEvent.click(trigger);
    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('counts only what Tab can reach as its first and last stop', () => {
    render(
      <Popover trigger={<Button>Filters</Button>} label="Filters">
        <button type="button" hidden>
          Hidden
        </button>
        <button type="button">Apply</button>
        <input type="radio" name="sort" aria-label="Newest" defaultChecked />
        <input type="radio" name="sort" aria-label="Oldest" />
      </Popover>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    const first = screen.getByRole('button', { name: 'Apply' });
    const last = screen.getByRole('radio', { name: 'Newest' });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(document.activeElement).toBe(first);
  });

  it('closes on a press outside, not on a press inside', () => {
    render(
      <>
        <Popover trigger={<Button>Filters</Button>} label="Filters">
          <button type="button">Apply</button>
        </Popover>
        <button type="button">Elsewhere</button>
      </>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.queryByRole('dialog')).not.toBeNull();
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Elsewhere' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('hands `close` to its content', () => {
    const onOpenChange = vi.fn();
    render(
      <Popover trigger={<Button>Open</Button>} label="Panel" onOpenChange={onOpenChange}>
        {(close) => (
          <button type="button" onClick={close}>
            Done
          </button>
        )}
      </Popover>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onOpenChange.mock.calls.map((call) => call[0])).toEqual([true, false]);
  });
});

describe('usePosition', () => {
  it('places an open panel again when a box changes size or the root size changes, and lets go on close', async () => {
    const observed: Element[] = [];
    let resized = () => {};
    const disconnect = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resized = callback;
        }
        observe(node: Element) {
          observed.push(node);
        }
        disconnect = disconnect;
      },
    );
    try {
      render(
        <Popover trigger={<Button>Open</Button>} label="Panel">
          Content
        </Popover>,
      );
      const trigger = screen.getByRole('button', { name: 'Open' });
      const at = (top: number) => vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({ left: 100, top, width: 80, height: 32 } as DOMRect);
      at(100);
      fireEvent.click(trigger);
      const panel = screen.getByRole('dialog');
      expect(panel.style.top).toBe('138px');
      expect(observed).toEqual([trigger, panel]);
      at(200);
      act(() => resized());
      await waitFor(() => expect(panel.style.top).toBe('238px'));
      at(300);
      await act(async () => {
        document.documentElement.style.fontSize = '20px';
      });
      expect(panel.style.top).toBe('338px');
      disconnect.mockClear();
      fireEvent.click(trigger);
      expect(disconnect).toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('usePosition while open', () => {
  const panelAt = (height: () => number, top: () => number) => {
    let resized = () => {};
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resized = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(height);
    render(
      <Popover trigger={<Button>Open</Button>} label="Panel">
        Content
      </Popover>,
    );
    const trigger = screen.getByRole('button', { name: 'Open' });
    vi.spyOn(trigger, 'getBoundingClientRect').mockImplementation(() => ({ left: 100, top: top(), width: 80, height: 32 }) as DOMRect);
    return { trigger, resize: () => resized() };
  };

  it('keeps the side it is on while the panel fits there, and chooses anew on the next opening', async () => {
    let height = 300;
    let top = window.innerHeight - 200;
    try {
      const { trigger, resize } = panelAt(() => height, () => top);
      fireEvent.click(trigger);
      const panel = () => screen.getByRole('dialog');
      expect(panel().getAttribute('data-placement')).toBe('top-start');
      height = 60;
      act(() => resize());
      await waitFor(() => expect(panel().style.top).toBe(`${top - 66}px`));
      expect(panel().getAttribute('data-placement')).toBe('top-start');
      fireEvent.click(trigger);
      fireEvent.click(trigger);
      expect(panel().getAttribute('data-placement')).toBe('bottom-start');
      // Where the kept side no longer holds it, the other one takes over.
      height = 300;
      act(() => resize());
      await waitFor(() => expect(panel().getAttribute('data-placement')).toBe('top-start'));
      top = 40;
      fireEvent.scroll(window);
      expect(panel().getAttribute('data-placement')).toBe('bottom-start');
    } finally {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    }
  });

  it('does not listen or measure while closed', () => {
    const listen = vi.spyOn(window, 'addEventListener');
    try {
      render(
        <Popover trigger={<Button>Open</Button>} label="Panel">
          Content
        </Popover>,
      );
      expect(listen.mock.calls.map((call) => call[0])).not.toContain('resize');
    } finally {
      listen.mockRestore();
    }
  });

  it('opens where there is no ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    try {
      render(
        <>
          <Popover trigger={<Button>Filters</Button>} label="Panel">
            Content
          </Popover>
          <Menu trigger={<Button>Actions</Button>}>
            <MenuItem>Edit</MenuItem>
          </Menu>
          <Tooltip label="Hint">
            <Button>Help</Button>
          </Tooltip>
          <Select aria-label="Size" options={[{ value: 'a', label: 'Small' }]} />
        </>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
      expect(screen.getByRole('dialog').style.visibility).toBe('');
      fireEvent.click(screen.getByRole('button', { name: 'Actions' }));
      expect(screen.getByRole('menu')).toBeTruthy();
      fireEvent.focus(screen.getByRole('button', { name: 'Help' }));
      fireEvent.click(screen.getByRole('combobox', { name: 'Size' }));
      expect(screen.getByRole('listbox')).toBeTruthy();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('Menu', () => {
  const menu = (onSelect = vi.fn()) =>
    render(
      <Menu trigger={<Button>Actions</Button>}>
        <MenuLabel>Order</MenuLabel>
        <MenuItem onSelect={() => onSelect('edit')}>Edit</MenuItem>
        <MenuItem disabled onSelect={() => onSelect('duplicate')}>
          Duplicate
        </MenuItem>
        <MenuItem onSelect={() => onSelect('export')}>Export</MenuItem>
        <MenuSeparator />
        <MenuItem tone="danger" onSelect={() => onSelect('delete')}>
          Delete
        </MenuItem>
      </Menu>,
    );

  it('opens on ArrowDown with the first item focused, and is named by its trigger', () => {
    menu();
    const trigger = screen.getByRole('button', { name: 'Actions' });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(screen.getByRole('menu', { name: 'Actions' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Edit' }));
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
  });

  it('opens on ArrowUp with the last item focused', () => {
    menu();
    const trigger = screen.getByRole('button', { name: 'Actions' });
    fireEvent.keyDown(trigger, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Delete' }));
  });

  it('skips a disabled item with the arrows and wraps at the ends', () => {
    menu();
    fireEvent.click(screen.getByRole('button', { name: 'Actions' }));
    const list = screen.getByRole('menu');
    fireEvent.keyDown(list, { key: 'ArrowDown' });
    expect(document.activeElement?.textContent).toBe('Export');
    fireEvent.keyDown(list, { key: 'ArrowDown' });
    fireEvent.keyDown(list, { key: 'ArrowDown' });
    expect(document.activeElement?.textContent).toBe('Edit');
    fireEvent.keyDown(list, { key: 'End' });
    expect(document.activeElement?.textContent).toBe('Delete');
  });

  it('moves to the item whose label starts with what was typed', () => {
    menu();
    fireEvent.click(screen.getByRole('button', { name: 'Actions' }));
    const list = screen.getByRole('menu');
    fireEvent.keyDown(list, { key: 'd' });
    expect(document.activeElement?.textContent).toBe('Delete');
    fireEvent.keyDown(list, { key: 'x' });
    expect(document.activeElement?.textContent).toBe('Delete');
  });

  it('runs the action, closes and returns the focus', () => {
    const onSelect = vi.fn();
    menu(onSelect);
    const trigger = screen.getByRole('button', { name: 'Actions' });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Export' }));
    expect(onSelect).toHaveBeenCalledWith('export');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('does not run a disabled item', () => {
    const onSelect = vi.fn();
    menu(onSelect);
    fireEvent.click(screen.getByRole('button', { name: 'Actions' }));
    fireEvent.click(screen.getByText('Duplicate'));
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.queryByRole('menu')).not.toBeNull();
  });

  it('closes on Escape without running anything', () => {
    const onSelect = vi.fn();
    menu(onSelect);
    const trigger = screen.getByRole('button', { name: 'Actions' });
    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(onSelect).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(trigger);
  });

  it('keeps a checkbox item open and shows its state', () => {
    const onSelect = vi.fn();
    render(
      <Menu trigger={<Button>View</Button>}>
        <MenuItem checked keepOpen onSelect={onSelect}>
          Show totals
        </MenuItem>
      </Menu>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    const item = screen.getByRole('menuitemcheckbox', { name: 'Show totals' });
    expect(item.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(item);
    expect(onSelect).toHaveBeenCalled();
    expect(screen.queryByRole('menu')).not.toBeNull();
  });
});

describe('a panel with --ui-unit', () => {
  it.each([
    ['1px', '138px', '8px'],
    ['1.5px', '141px', '12px'],
  ])('keeps its offset and its margin in units of %s', (unit, top, left) => {
    document.documentElement.style.setProperty('--ui-unit', unit);
    try {
      render(
        <Popover trigger={<Button>Open</Button>} label="Panel">
          Content
        </Popover>,
      );
      const trigger = screen.getByRole('button', { name: 'Open' });
      vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 100, width: 80, height: 32 } as DOMRect);
      fireEvent.click(trigger);
      const panel = screen.getByRole('dialog');
      expect([panel.style.top, panel.style.left]).toEqual([top, left]);
    } finally {
      document.documentElement.style.removeProperty('--ui-unit');
      vi.restoreAllMocks();
    }
  });
});

describe('a panel on a TV', () => {
  /** jsdom does not work out var(): the probe's computed values are given here. Returns how often it was read. */
  const open = (screenMode: string | null) => {
    if (screenMode) document.documentElement.setAttribute('data-screen', screenMode);
    const real = window.getComputedStyle.bind(window);
    let reads = 0;
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
      if (element.tagName !== 'SPAN' || !element.parentElement?.classList.contains('ui-floating')) return real(element, pseudo);
      reads += 1;
      return { scrollMarginLeft: '50px', scrollMarginTop: '40px' } as CSSStyleDeclaration;
    });
    render(
      <Popover trigger={<Button>Open</Button>} label="Panel">
        Content
      </Popover>,
    );
    const trigger = screen.getByRole('button', { name: 'Open' });
    vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 80, height: 20 } as DOMRect);
    fireEvent.click(trigger);
    return { panel: screen.getByRole('dialog'), reads: () => reads };
  };
  afterEach(() => {
    document.documentElement.removeAttribute('data-screen');
    vi.restoreAllMocks();
  });

  it('stands at the edge of the safe area, measured again only for another window', () => {
    const { panel, reads } = open('tv');
    expect([panel.style.left, panel.style.top]).toEqual(['50px', '40px']);
    const opened = reads();
    fireEvent.scroll(window);
    fireEvent.scroll(window);
    expect(reads()).toBe(opened);
    const width = window.innerWidth;
    try {
      window.innerWidth = width - 100;
      fireEvent(window, new Event('resize'));
      expect(reads()).toBe(opened + 1);
    } finally {
      window.innerWidth = width;
    }
  });

  it('places an open panel anew when TV is turned on or off, at the same root size and unit', async () => {
    const { panel } = open(null);
    expect([panel.style.left, panel.style.top]).toEqual(['8px', '26px']);
    await act(async () => document.documentElement.setAttribute('data-screen', 'tv'));
    expect([panel.style.left, panel.style.top]).toEqual(['50px', '40px']);
    await act(async () => document.documentElement.removeAttribute('data-screen'));
    expect([panel.style.left, panel.style.top]).toEqual(['8px', '26px']);
  });

  it('measures nothing on another screen', () => {
    const { panel, reads } = open(null);
    fireEvent.scroll(window);
    expect([panel.style.left, panel.style.top, reads()]).toEqual(['8px', '26px', 0]);
  });
});

describe('ContextMenu', () => {
  it.each([
    ['1px', '112px'],
    ['1.5px', '118px'],
  ])('opens from the menu key a way into the element, in units of %s', (unit, left) => {
    document.documentElement.style.setProperty('--ui-unit', unit);
    try {
      render(
        <ContextMenu items={<MenuItem>Rename</MenuItem>}>
          <p>File.txt</p>
        </ContextMenu>,
      );
      const area = screen.getByText('File.txt');
      vi.spyOn(area, 'getBoundingClientRect').mockReturnValue({ left: 100, top: 100, width: 80, height: 20 } as DOMRect);
      fireEvent.contextMenu(area, { clientX: 0, clientY: 0 });
      expect(screen.getByRole('menu').style.left).toBe(left);
    } finally {
      document.documentElement.style.removeProperty('--ui-unit');
      vi.restoreAllMocks();
    }
  });

  it('chooses its side anew when it is opened again at another point', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(300);
    try {
      render(
        <ContextMenu items={<MenuItem>Rename</MenuItem>}>
          <p>File.txt</p>
        </ContextMenu>,
      );
      const area = screen.getByText('File.txt');
      fireEvent.contextMenu(area, { clientX: 40, clientY: window.innerHeight - 20 });
      expect(screen.getByRole('menu').getAttribute('data-placement')).toBe('top-start');
      // Both sides have room here; the side of the first point must not stick.
      fireEvent.contextMenu(area, { clientX: 40, clientY: 400 });
      expect(screen.getByRole('menu').getAttribute('data-placement')).toBe('bottom-start');
      expect(screen.getByRole('menu').style.top).toBe('402px');
    } finally {
      vi.restoreAllMocks();
    }
  });

  it('opens where the pointer is and closes after a choice', () => {
    const onSelect = vi.fn();
    render(
      <ContextMenu items={<MenuItem onSelect={onSelect}>Rename</MenuItem>}>
        <p>File.txt</p>
      </ContextMenu>,
    );
    fireEvent.contextMenu(screen.getByText('File.txt'), { clientX: 40, clientY: 50 });
    expect(screen.getByRole('menu', { name: 'Context menu' })).toBeTruthy();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));
    expect(onSelect).toHaveBeenCalled();
    expect(screen.queryByRole('menu')).toBeNull();
  });
});

describe('Tooltip', () => {
  it('shows on keyboard focus, describes its target, and hides on Escape', () => {
    render(
      <Tooltip label="Delete forever">
        <button type="button">Delete</button>
      </Tooltip>,
    );
    const target = screen.getByRole('button', { name: 'Delete' });
    expect(screen.queryByRole('tooltip')).toBeNull();
    act(() => target.focus());
    const tip = screen.getByRole('tooltip');
    expect(tip.textContent).toBe('Delete forever');
    expect(target.getAttribute('aria-describedby')).toBe(tip.id);
    fireEvent.keyDown(target, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
    expect(target.getAttribute('aria-describedby')).toBeNull();
  });

  it('waits before it shows for the pointer, and hides when the pointer leaves', () => {
    vi.useFakeTimers();
    try {
      render(
        <Tooltip label="Copy link" delay={300}>
          <button type="button">Copy</button>
        </Tooltip>,
      );
      const target = screen.getByRole('button', { name: 'Copy' });
      fireEvent.pointerEnter(target, { pointerType: 'mouse' });
      expect(screen.queryByRole('tooltip')).toBeNull();
      act(() => {
        vi.advanceTimersByTime(300);
      });
      expect(screen.getByRole('tooltip').textContent).toBe('Copy link');
      fireEvent.pointerLeave(target);
      expect(screen.queryByRole('tooltip')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows nothing for an empty label', () => {
    render(
      <Tooltip label="">
        <button type="button">Plain</button>
      </Tooltip>,
    );
    act(() => screen.getByRole('button', { name: 'Plain' }).focus());
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});
