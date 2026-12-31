import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, createEvent, fireEvent, render, screen } from '@testing-library/react';
import { Highlight } from './Highlight';
import { Prose, Quote } from './Prose';
import { ReadMore } from './ReadMore';
import { pickCurrentId, TableOfContents } from './TableOfContents';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Prose', () => {
  it('renders the writing wrapper with a size and an element of choice', () => {
    const { container, rerender } = render(<Prose>Words</Prose>);
    const prose = container.firstElementChild;
    expect(prose?.tagName).toBe('DIV');
    expect(prose?.classList.contains('ui-prose')).toBe(true);
    expect(prose?.getAttribute('data-size')).toBe('md');
    rerender(
      <Prose as="article" size="sm">
        Words
      </Prose>,
    );
    expect(container.firstElementChild?.tagName).toBe('ARTICLE');
    expect(container.firstElementChild?.getAttribute('data-size')).toBe('sm');
  });
});

describe('Quote', () => {
  it('is a figure with a quotation and a caption that links the source', () => {
    const { container } = render(
      <Quote by="Maya Osei" role="Head of Support" source="Acme Journal" href="https://example.com/journal">
        Quiet first, noise when you ask for it.
      </Quote>,
    );
    expect(container.querySelector('figure.ui-quote')).toBeTruthy();
    expect(screen.getByText('Quiet first, noise when you ask for it.').tagName).toBe('BLOCKQUOTE');
    expect(container.querySelector('figcaption')?.textContent).toContain('Maya Osei');
    expect(screen.getByText('Head of Support')).toBeTruthy();
    const link = screen.getByRole('link', { name: 'Acme Journal' });
    expect(link.getAttribute('href')).toBe('https://example.com/journal');
  });

  it('leaves out the caption and the link when there is nothing to cite', () => {
    const { container, rerender } = render(<Quote>Only the words.</Quote>);
    expect(container.querySelector('figcaption')).toBeNull();
    expect(screen.getByText('Only the words.').tagName).toBe('BLOCKQUOTE');
    rerender(
      <Quote href="https://example.com/quiet">Only the words.</Quote>,
    );
    expect(container.querySelector('figcaption')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('links the speaker when there is no source and leaves out an absent link', () => {
    const { rerender } = render(
      <Quote by="Jonas Weber" href="https://example.com/jonas">
        A good quote.
      </Quote>,
    );
    expect(screen.getByRole('link', { name: 'Jonas Weber' }).getAttribute('href')).toBe('https://example.com/jonas');
    rerender(<Quote by="Jonas Weber">A good quote.</Quote>);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText('Jonas Weber')).toBeTruthy();
  });
});

describe('Highlight', () => {
  it('marks every match without case or accents and keeps the exact original text', () => {
    const text = 'Nguyễn Văn Hà gọi Nguyễn.';
    const { container } = render(<Highlight text={text} query="nguyen" />);
    const marks = [...container.querySelectorAll('mark')];
    expect(marks.map((mark) => mark.textContent)).toEqual(['Nguyễn', 'Nguyễn']);
    expect(container.textContent).toBe(text);
    expect(container.textContent?.includes('Nguyễn')).toBe(true);
  });

  it('marks several words, each in its original spelling', () => {
    const text = 'Nguyễn Văn Hà ở Đà Nẵng';
    const { container } = render(<Highlight text={text} query="nguyen ha da nang" />);
    const marks = [...container.querySelectorAll('mark')];
    expect(marks.map((mark) => mark.textContent)).toEqual(['Nguyễn', 'Hà', 'Đà', 'Nẵng']);
    expect(container.textContent).toBe(text);
  });

  it('maps folded letters that grow back to their whole original characters', () => {
    const text = 'Østergård og Æble';
    const { container } = render(<Highlight text={text} query="ostergard aeble" />);
    expect([...container.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual(['Østergård', 'Æble']);
    expect(container.textContent).toBe(text);
  });

  it('folds Greek final sigma the same way in the text and the query', () => {
    const text = 'ΟΔΟΣ και οδός';
    const { container } = render(<Highlight text={text} query="ΟΔΟΣ" />);
    expect([...container.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual(['ΟΔΟΣ']);
    expect(container.textContent).toBe(text);
  });

  it('marks nothing for an empty or blank query', () => {
    const { container, rerender } = render(<Highlight text="Nguyễn" query="" />);
    expect(container.querySelectorAll('mark')).toHaveLength(0);
    expect(container.textContent).toBe('Nguyễn');
    rerender(<Highlight text="Nguyễn" query="   " />);
    expect(container.querySelectorAll('mark')).toHaveLength(0);
  });

  it('treats regular expression characters as plain text', () => {
    const text = 'a.*b and aXXb; cost 4.50 (not 4x50)';
    const { container, rerender } = render(<Highlight text={text} query=".*" />);
    expect([...container.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual(['.*']);
    rerender(<Highlight text={text} query="(not" />);
    expect([...container.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual(['(not']);
    rerender(<Highlight text={text} query="4.50" />);
    expect([...container.querySelectorAll('mark')].map((mark) => mark.textContent)).toEqual(['4.50']);
    expect(container.textContent).toBe(text);
  });

  it('leaves text with no match whole', () => {
    const { container } = render(<Highlight text="Nothing here" query="xyz" />);
    expect(container.querySelectorAll('mark')).toHaveLength(0);
    expect(container.textContent).toBe('Nothing here');
  });
});

describe('ReadMore', () => {
  function mockHeights(getScroll: () => number, getClient: () => number) {
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(getScroll);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(getClient);
  }

  it('shows the button only when the text is cut, and opens and closes in place', () => {
    mockHeights(
      () => 120,
      () => 60,
    );
    const onChange = vi.fn();
    const { container } = render(
      <ReadMore lines={2} onChange={onChange}>
        <p>A long paragraph that does not fit in two lines at all.</p>
      </ReadMore>,
    );
    const button = screen.getByRole('button', { name: 'Read more' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(container.querySelector('.ui-read-more')?.hasAttribute('data-open')).toBe(false);
    fireEvent.click(button);
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole('button', { name: 'Read less' }).getAttribute('aria-expanded')).toBe('true');
    expect(container.querySelector('.ui-read-more')?.hasAttribute('data-open')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Read less' }));
    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole('button', { name: 'Read more' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('hides the button when nothing is cut and works with controlled state', () => {
    let scroll = 60;
    mockHeights(
      () => scroll,
      () => 60,
    );
    const onChange = vi.fn();
    const { rerender } = render(
      <ReadMore lines={2} open={false} onChange={onChange} moreLabel="Show the rest" lessLabel="Show less">
        Short text.
      </ReadMore>,
    );
    expect(screen.queryByRole('button')).toBeNull();

    scroll = 140;
    rerender(
      <ReadMore lines={2} open={false} onChange={onChange} moreLabel="Show the rest" lessLabel="Show less">
        Short text that grew.
      </ReadMore>,
    );
    const button = screen.getByRole('button', { name: 'Show the rest' });
    fireEvent.click(button);
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    rerender(
      <ReadMore lines={2} open onChange={onChange} moreLabel="Show the rest" lessLabel="Show less">
        Short text that grew.
      </ReadMore>,
    );
    expect(screen.getByRole('button', { name: 'Show less' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('supports defaultOpen, measures again through ResizeObserver and resize, and disconnects on unmount', () => {
    let scroll = 140;
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockImplementation(() => scroll);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) {
      const host = this.closest('.ui-read-more');
      const open = Boolean(host?.hasAttribute('data-open'));
      const clamped = !open || Boolean(host?.hasAttribute('data-measuring'));
      return clamped ? 60 : scroll;
    });

    let notify: ResizeObserverCallback | undefined;
    const observe = vi.fn();
    const disconnect = vi.fn();
    class Observer {
      constructor(callback: ResizeObserverCallback) {
        notify = callback;
      }
      observe = observe;
      unobserve = vi.fn();
      disconnect = disconnect;
    }
    vi.stubGlobal('ResizeObserver', Observer);

    const { unmount } = render(
      <ReadMore lines={2} defaultOpen>
        <p>Long enough to be cut.</p>
      </ReadMore>,
    );
    expect(screen.getByRole('button', { name: 'Read less' }).getAttribute('aria-expanded')).toBe('true');
    expect(observe).toHaveBeenCalledTimes(2);

    scroll = 60;
    act(() => {
      notify?.([], {} as ResizeObserver);
    });
    expect(screen.queryByRole('button')).toBeNull();

    scroll = 140;
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(screen.getByRole('button', { name: 'Read less' })).toBeTruthy();

    unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it('works through controlled state written back by the parent', () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <ReadMore lines={2} open={open} onChange={setOpen}>
          Text
        </ReadMore>
      );
    }
    mockHeights(
      () => 120,
      () => 60,
    );
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Read more' }));
    expect(screen.getByRole('button', { name: 'Read less' }).getAttribute('aria-expanded')).toBe('true');
  });
});

describe('TableOfContents', () => {
  const items = [
    { id: 'intro', text: 'Introduction', level: 2 },
    { id: 'details', text: 'Details', level: 3 },
  ];

  it('renders nothing without items', () => {
    const { container } = render(<TableOfContents items={[]} label="On this page" />);
    expect(container.firstChild).toBeNull();
  });

  it('is a labelled navigation with links to the heading ids', () => {
    render(<TableOfContents items={items} label="On this page" />);
    const nav = screen.getByRole('navigation', { name: 'On this page' });
    expect(nav.classList.contains('ui-toc')).toBe(true);
    expect(screen.getByRole('link', { name: 'Introduction' }).getAttribute('href')).toBe('#intro');
    expect(screen.getByRole('link', { name: 'Details' }).getAttribute('href')).toBe('#details');
    expect(screen.getByRole('link', { name: 'Details' }).closest('li')?.getAttribute('data-level')).toBe('3');
  });

  it('prevents the default and reports the id when onNavigate is given', () => {
    const onNavigate = vi.fn();
    render(<TableOfContents items={items} onNavigate={onNavigate} />);
    const link = screen.getByRole('link', { name: 'Details' });
    const event = createEvent.click(link);
    fireEvent(link, event);
    expect(event.defaultPrevented).toBe(true);
    expect(onNavigate).toHaveBeenCalledWith('details');
  });

  it('keeps the browser behaviour for modified and middle clicks when onNavigate is given', () => {
    const onNavigate = vi.fn();
    render(<TableOfContents items={items} onNavigate={onNavigate} />);
    const link = screen.getByRole('link', { name: 'Details' });
    for (const init of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { button: 1 }]) {
      const event = createEvent.click(link, init);
      fireEvent(link, event);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('lets the browser follow the hash without onNavigate', () => {
    render(<TableOfContents items={items} />);
    const event = createEvent.click(screen.getByRole('link', { name: 'Introduction' }));
    fireEvent(screen.getByRole('link', { name: 'Introduction' }), event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('chooses the heading being read from observations in document order', () => {
    expect(pickCurrentId(['intro', 'details'], [])).toBeNull();
    expect(
      pickCurrentId(
        ['intro', 'details'],
        [
          { id: 'intro', intersecting: true },
          { id: 'details', intersecting: false },
        ],
      ),
    ).toBe('intro');
    expect(
      pickCurrentId(
        ['intro', 'details', 'more'],
        [
          { id: 'intro', intersecting: true },
          { id: 'details', intersecting: true },
          { id: 'more', intersecting: false },
        ],
      ),
    ).toBe('details');
    expect(pickCurrentId(['intro'], [{ id: 'intro', intersecting: true }])).toBe('intro');
  });

  function mockFrames() {
    let next = 1;
    const callbacks = new Map<number, FrameRequestCallback>();
    const request = vi.fn((callback: FrameRequestCallback) => {
      const id = next++;
      callbacks.set(id, callback);
      return id;
    });
    const cancel = vi.fn((id: number) => {
      callbacks.delete(id);
    });
    vi.stubGlobal('requestAnimationFrame', request);
    vi.stubGlobal('cancelAnimationFrame', cancel);
    const flush = () => {
      const pending = [...callbacks.values()];
      callbacks.clear();
      act(() => {
        for (const callback of pending) callback(0);
      });
    };
    return { request, cancel, flush, pending: callbacks };
  }

  function mockPage(page: { height: number; scrollHeight: number; scrollY: number; tops: Record<string, number> }) {
    vi.spyOn(window, 'innerHeight', 'get').mockImplementation(() => page.height);
    vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => page.scrollY);
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockImplementation(() => page.scrollHeight);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return { top: page.tops[this.id] ?? 0 } as DOMRect;
    });
  }

  const headings = (
    <>
      <h2 id="intro">Introduction</h2>
      <h2 id="details">Details</h2>
    </>
  );

  const currentOf = (name: string) => screen.getByRole('link', { name }).getAttribute('aria-current');

  it('marks the heading at the 40% line in the middle of a page', () => {
    const frames = mockFrames();
    const page = { height: 1000, scrollHeight: 5000, scrollY: 1500, tops: { intro: 300, details: 500 } as Record<string, number> };
    mockPage(page);
    render(
      <>
        {headings}
        <TableOfContents items={items} />
      </>,
    );
    expect(currentOf('Introduction')).toBe('location');
    expect(currentOf('Details')).toBeNull();
    expect(frames.request).not.toHaveBeenCalled();

    // Exactly on the 40% line (400) counts; one pixel below it does not.
    page.tops.details = 400;
    act(() => {
      document.dispatchEvent(new Event('scroll'));
    });
    frames.flush();
    expect(currentOf('Details')).toBe('location');

    page.tops.intro = 401;
    page.tops.details = 401;
    act(() => {
      document.dispatchEvent(new Event('scroll'));
    });
    frames.flush();
    expect(currentOf('Introduction')).toBeNull();
    expect(currentOf('Details')).toBeNull();
  });

  it('moves the line down near the end so the last heading is marked', () => {
    const frames = mockFrames();
    const page = { height: 1000, scrollHeight: 5000, scrollY: 3400, tops: { intro: -400, details: 850 } as Record<string, number> };
    mockPage(page);
    render(
      <>
        {headings}
        <TableOfContents items={items} />
      </>,
    );
    // 600px remain: the line is still at 40% and Details at 850 is not reached.
    expect(currentOf('Introduction')).toBe('location');
    expect(currentOf('Details')).toBeNull();

    // At the end no scroll remains: the line is at the bottom (1000), so Details at 850 is reached.
    page.scrollY = 4000;
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    frames.flush();
    expect(currentOf('Introduction')).toBeNull();
    expect(currentOf('Details')).toBe('location');
  });

  it('moves the line gradually over the last 60% of the window height', () => {
    const frames = mockFrames();
    const page = { height: 1000, scrollHeight: 5000, scrollY: 3700, tops: { intro: -1000, details: 700 } as Record<string, number> };
    mockPage(page);
    render(
      <>
        {headings}
        <TableOfContents items={items} />
      </>,
    );
    expect(currentOf('Details')).toBe('location');

    page.tops.details = 701;
    act(() => {
      document.dispatchEvent(new Event('scroll'));
    });
    frames.flush();
    expect(currentOf('Details')).toBeNull();
  });

  it('measures again when the body resizes and disconnects on unmount', () => {
    const frames = mockFrames();
    const page = { height: 1000, scrollHeight: 5000, scrollY: 1500, tops: { intro: 100, details: 900 } as Record<string, number> };
    mockPage(page);
    let notify: ResizeObserverCallback | undefined;
    const observe = vi.fn();
    const disconnect = vi.fn();
    class Observer {
      constructor(callback: ResizeObserverCallback) {
        notify = callback;
      }
      observe = observe;
      unobserve = vi.fn();
      disconnect = disconnect;
    }
    vi.stubGlobal('ResizeObserver', Observer);

    const { unmount } = render(
      <>
        {headings}
        <TableOfContents items={items} />
      </>,
    );
    expect(observe).toHaveBeenCalledWith(document.body);
    expect(currentOf('Introduction')).toBe('location');
    expect(currentOf('Details')).toBeNull();

    // A late block above the headings moves Details to the line without a scroll or a resize.
    page.tops.details = 400;
    act(() => {
      notify?.([], {} as ResizeObserver);
    });
    frames.flush();
    expect(currentOf('Details')).toBe('location');

    unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it('marks a heading that mounts after the list on the next scroll', () => {
    const frames = mockFrames();
    mockPage({ height: 1000, scrollHeight: 5000, scrollY: 0, tops: { intro: 100, details: 200 } });
    function Late({ show }: { show: boolean }) {
      return (
        <>
          {show ? headings : null}
          <TableOfContents items={items} />
        </>
      );
    }
    const { rerender } = render(<Late show={false} />);
    expect(currentOf('Introduction')).toBeNull();
    rerender(<Late show />);
    act(() => {
      document.dispatchEvent(new Event('scroll'));
    });
    frames.flush();
    expect(currentOf('Details')).toBe('location');
  });

  it('starts at 40% and reaches the bottom on a page with a short scroll', () => {
    const frames = mockFrames();
    const page = { height: 800, scrollHeight: 850, scrollY: 0, tops: { intro: 100, middle: 500, last: 700 } as Record<string, number> };
    mockPage(page);
    const thirds = [
      { id: 'intro', text: 'Introduction', level: 2 },
      { id: 'middle', text: 'Middle', level: 2 },
      { id: 'last', text: 'Last', level: 2 },
    ];
    render(
      <>
        <h2 id="intro">Introduction</h2>
        <h2 id="middle">Middle</h2>
        <h2 id="last">Last</h2>
        <TableOfContents items={thirds} />
      </>,
    );
    // At the top the line is still at 40% (320), so only the heading at 100 is reached, not the one at 700.
    expect(currentOf('Introduction')).toBe('location');
    expect(currentOf('Middle')).toBeNull();
    expect(currentOf('Last')).toBeNull();

    page.scrollY = 50;
    act(() => {
      document.dispatchEvent(new Event('scroll'));
    });
    frames.flush();
    expect(currentOf('Last')).toBe('location');
  });

  it('keeps the 40% line on a page that does not scroll and marks nothing before the first heading', () => {
    const frames = mockFrames();
    const page = { height: 1000, scrollHeight: 800, scrollY: 0, tops: { intro: 450, details: 600 } as Record<string, number> };
    mockPage(page);
    const { rerender } = render(
      <>
        {headings}
        <TableOfContents items={items} />
      </>,
    );
    expect(currentOf('Introduction')).toBeNull();
    expect(currentOf('Details')).toBeNull();

    page.tops.details = 400;
    rerender(
      <>
        {headings}
        <TableOfContents items={items} />
      </>,
    );
    // `rerender` does not re-run the effect when the ids are unchanged; a resize measures the new geometry.
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    frames.flush();
    expect(currentOf('Details')).toBe('location');

    page.scrollHeight = 5000;
    page.tops.intro = 500;
    page.tops.details = 800;
    rerender(
      <>
        {headings}
        <TableOfContents items={[items[0]!, items[1]!, { id: 'missing', text: 'Missing', level: 2 }]} />
      </>,
    );
    expect(currentOf('Introduction')).toBeNull();
    expect(currentOf('Details')).toBeNull();
    expect(currentOf('Missing')).toBeNull();
  });

  it('marks the measured heading with aria-current and measures only ids that exist', () => {
    const frames = mockFrames();
    const page = { height: 1000, scrollHeight: 5000, scrollY: 0, tops: { intro: -100, details: 300 } as Record<string, number> };
    mockPage(page);
    render(
      <>
        {headings}
        <TableOfContents items={[...items, { id: 'missing', text: 'Missing', level: 2 }]} label="Contents" />
      </>,
    );
    expect(currentOf('Introduction')).toBeNull();
    expect(currentOf('Details')).toBe('location');
    expect(currentOf('Missing')).toBeNull();

    page.tops.details = 500;
    act(() => {
      document.dispatchEvent(new Event('scroll'));
    });
    frames.flush();
    expect(currentOf('Introduction')).toBe('location');
    expect(currentOf('Details')).toBeNull();
  });

  it('uses one frame for many scrolls and removes the same listeners and frame on unmount or new ids', () => {
    const frames = mockFrames();
    mockPage({ height: 1000, scrollHeight: 5000, scrollY: 0, tops: { intro: 100, details: 200 } });
    const docAdd = vi.spyOn(document, 'addEventListener');
    const docRemove = vi.spyOn(document, 'removeEventListener');
    const winAdd = vi.spyOn(window, 'addEventListener');
    const winRemove = vi.spyOn(window, 'removeEventListener');
    const { rerender, unmount } = render(
      <>
        {headings}
        <TableOfContents items={items} />
      </>,
    );
    const scrollAdd = docAdd.mock.calls.find(([type]) => type === 'scroll');
    const resizeAdd = winAdd.mock.calls.find(([type]) => type === 'resize');
    expect(scrollAdd).toBeTruthy();
    expect(resizeAdd).toBeTruthy();
    expect(scrollAdd?.[2]).toMatchObject({ passive: true, capture: true });

    act(() => {
      document.dispatchEvent(new Event('scroll'));
      document.dispatchEvent(new Event('scroll'));
      window.dispatchEvent(new Event('resize'));
    });
    expect(frames.request).toHaveBeenCalledTimes(1);
    const frameId = frames.request.mock.results[0]!.value as number;

    rerender(
      <>
        {headings}
        <TableOfContents items={[items[0]!]} />
      </>,
    );
    expect(frames.cancel).toHaveBeenCalledWith(frameId);
    const scrollRemove = docRemove.mock.calls.find(([type, listener]) => type === 'scroll' && listener === scrollAdd?.[1]);
    const resizeRemove = winRemove.mock.calls.find(([type, listener]) => type === 'resize' && listener === resizeAdd?.[1]);
    expect(scrollRemove).toBeTruthy();
    expect(resizeRemove).toBeTruthy();
    expect((scrollRemove?.[2] as AddEventListenerOptions | undefined)?.capture ?? scrollRemove?.[2]).toBe(true);

    expect(docRemove.mock.calls.filter(([type, listener]) => type === 'scroll' && listener === scrollAdd?.[1])).toHaveLength(1);
    expect(winRemove.mock.calls.filter(([type, listener]) => type === 'resize' && listener === resizeAdd?.[1])).toHaveLength(1);
    const secondScrollAdd = docAdd.mock.calls.filter(([type]) => type === 'scroll')[1];
    const secondResizeAdd = winAdd.mock.calls.filter(([type]) => type === 'resize')[1];
    expect(secondScrollAdd).toBeTruthy();
    expect(secondResizeAdd).toBeTruthy();
    expect(secondScrollAdd?.[1]).not.toBe(scrollAdd?.[1]);
    act(() => {
      document.dispatchEvent(new Event('scroll'));
    });
    const nextFrame = frames.request.mock.results[1]!.value as number;
    unmount();
    expect(frames.cancel).toHaveBeenCalledWith(nextFrame);
    expect(frames.pending.size).toBe(0);
    expect(docRemove.mock.calls.filter(([type, listener]) => type === 'scroll' && listener === secondScrollAdd?.[1])).toHaveLength(1);
    expect(winRemove.mock.calls.filter(([type, listener]) => type === 'resize' && listener === secondResizeAdd?.[1])).toHaveLength(1);
  });

  it.each(['wheel', 'touchmove', 'pointerdown', 'keydown'])('holds the pressed link across scrolls until a %s event ends it', (type) => {
    const frames = mockFrames();
    const page = { height: 1000, scrollHeight: 5000, scrollY: 0, tops: { intro: -100, details: 900 } as Record<string, number> };
    mockPage(page);
    render(
      <>
        {headings}
        <TableOfContents items={items} />
      </>,
    );
    expect(currentOf('Introduction')).toBe('location');
    expect(currentOf('Details')).toBeNull();

    fireEvent.click(screen.getByRole('link', { name: 'Details' }));
    expect(currentOf('Details')).toBe('location');
    expect(currentOf('Introduction')).toBeNull();

    // A scroll alone does not end the hold.
    act(() => {
      document.dispatchEvent(new Event('scroll'));
    });
    frames.flush();
    expect(currentOf('Details')).toBe('location');

    // The gesture ends it; the next scroll measures the headings again.
    act(() => {
      window.dispatchEvent(new Event(type));
      document.dispatchEvent(new Event('scroll'));
    });
    frames.flush();
    expect(currentOf('Introduction')).toBe('location');
    expect(currentOf('Details')).toBeNull();
  });

  it('holds a plain press with onNavigate and does not hold a modified press', () => {
    const frames = mockFrames();
    const page = { height: 1000, scrollHeight: 5000, scrollY: 0, tops: { intro: -100, details: 900 } as Record<string, number> };
    mockPage(page);
    const onNavigate = vi.fn();
    render(
      <>
        {headings}
        <TableOfContents items={items} onNavigate={onNavigate} />
      </>,
    );
    const link = screen.getByRole('link', { name: 'Details' });
    const event = createEvent.click(link, { metaKey: true });
    fireEvent(link, event);
    expect(event.defaultPrevented).toBe(false);
    expect(onNavigate).not.toHaveBeenCalled();
    expect(currentOf('Introduction')).toBe('location');
    expect(currentOf('Details')).toBeNull();

    page.tops.intro = -100;
    page.tops.details = 900;
    act(() => {
      document.dispatchEvent(new Event('scroll'));
    });
    frames.flush();
    expect(currentOf('Introduction')).toBe('location');
    expect(currentOf('Details')).toBeNull();

    fireEvent.click(link);
    expect(onNavigate).toHaveBeenCalledWith('details');
    expect(currentOf('Details')).toBe('location');
    expect(currentOf('Introduction')).toBeNull();

    act(() => {
      document.dispatchEvent(new Event('scroll'));
    });
    frames.flush();
    expect(currentOf('Details')).toBe('location');
  });

  it('ends the hold when the ids change', () => {
    const frames = mockFrames();
    const page = { height: 1000, scrollHeight: 5000, scrollY: 0, tops: { intro: -100, details: 900 } as Record<string, number> };
    mockPage(page);
    const { rerender } = render(
      <>
        {headings}
        <TableOfContents items={items} />
      </>,
    );
    expect(currentOf('Introduction')).toBe('location');

    fireEvent.click(screen.getByRole('link', { name: 'Details' }));
    expect(currentOf('Details')).toBe('location');

    rerender(
      <>
        {headings}
        <TableOfContents items={[...items, { id: 'more', text: 'More', level: 2 }]} />
      </>,
    );
    frames.flush();
    expect(currentOf('Introduction')).toBe('location');
    expect(currentOf('Details')).toBeNull();
  });

  it('removes the hold-release listeners on unmount', () => {
    mockFrames();
    mockPage({ height: 1000, scrollHeight: 5000, scrollY: 0, tops: { intro: 100, details: 200 } });
    const winAdd = vi.spyOn(window, 'addEventListener');
    const winRemove = vi.spyOn(window, 'removeEventListener');
    const { unmount } = render(
      <>
        {headings}
        <TableOfContents items={items} />
      </>,
    );
    const added = ['wheel', 'touchmove', 'pointerdown', 'keydown'].map((type) => winAdd.mock.calls.find(([name]) => name === type));
    for (const call of added) expect(call).toBeTruthy();
    unmount();
    for (const call of added) {
      const type = call![0];
      const listener = call![1];
      const removes = winRemove.mock.calls.filter(([name, fn]) => name === type && fn === listener);
      expect(removes).toHaveLength(1);
      expect((removes[0]?.[2] as AddEventListenerOptions | undefined)?.capture ?? removes[0]?.[2]).toBe(true);
    }
  });
});
