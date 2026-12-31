import { useState, type ReactNode } from 'react';
// @ts-expect-error Node builtins are available in the test runner; the kit's browser types do not declare them.
import { readFileSync } from 'node:fs';
// @ts-expect-error Node builtins are available in the test runner; the kit's browser types do not declare them.
import { dirname, resolve } from 'node:path';
// @ts-expect-error Node builtins are available in the test runner; the kit's browser types do not declare them.
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Carousel } from './Carousel';
import { Gallery, Lightbox, type GalleryItem } from './Gallery';
import { Marquee } from './Marquee';
import { Media } from './Media';

const originalMatchMedia = window.matchMedia;
const PHOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 48"><rect width="64" height="48" fill="#2481cc"/><circle cx="42" cy="16" r="8" fill="#f2a600"/></svg>')}`;

afterEach(() => {
  window.matchMedia = originalMatchMedia;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function reducedMotion(reduced: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: reduced && query === '(prefers-reduced-motion: reduce)',
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'media.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

describe('Media', () => {
  it.each([
    ['1:1', '1 / 1'],
    ['4:3', '4 / 3'],
    ['3:2', '3 / 2'],
    ['16:9', '16 / 9'],
    ['3:4', '3 / 4'],
  ] as const)('puts the %s ratio on the frame with aspect-ratio', (ratio, value) => {
    const { container } = render(<Media src={PHOTO} alt="Acme studio" ratio={ratio} />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.dataset.ratio).toBe(ratio);
    expect(css).toContain(`.ui-media[data-ratio="${ratio}"] .ui-media-frame`);
    expect(css).toMatch(new RegExp(`\\.ui-media\\[data-ratio="${ratio}"\\] \\.ui-media-frame\\s*\\{[^}]*aspect-ratio:\\s*${value.replace('/', '\\/')}`));
  });

  it('shows a Skeleton until the picture loads and then shows the picture', () => {
    const { container } = render(<Media src={PHOTO} alt="Acme studio" fit="contain" />);
    const root = container.firstElementChild as HTMLElement;
    const image = screen.getByRole('img', { name: 'Acme studio' });
    expect(image.tagName).toBe('IMG');
    expect(root.dataset.fit).toBe('contain');
    expect(root.dataset.state).toBe('loading');
    expect(container.querySelector('.ui-media-skeleton')).not.toBeNull();
    fireEvent.load(image);
    expect(container.querySelector('.ui-media-skeleton')).toBeNull();
    expect(root.dataset.state).toBe('loaded');
  });

  it.each([
    ['missing', undefined],
    ['broken', '/acme/not-there.jpg'],
  ])('shows an icon with the alt text when the src is %s', (_name, src) => {
    const { container } = render(
      <Media src={src} alt="Back room of the Acme shop" icon="image">
        {undefined}
      </Media>,
    );
    const image = container.querySelector('img');
    if (src) {
      expect(image).not.toBeNull();
      fireEvent.error(image as HTMLImageElement);
    } else {
      expect(image).toBeNull();
    }
    const fallback = screen.getByRole('img', { name: 'Back room of the Acme shop' });
    expect(fallback.classList.contains('ui-media-fallback')).toBe(true);
    expect(fallback.querySelector('.ui-icon')).not.toBeNull();
    expect(screen.getByText('Back room of the Acme shop')).toBeTruthy();
    expect((container.firstElementChild as HTMLElement).dataset.state).toBe('error');
  });

  it('resets the Skeleton when src changes, even after it loaded or failed', () => {
    const { container, rerender } = render(<Media src={PHOTO} alt="First picture" />);
    const root = container.firstElementChild as HTMLElement;
    fireEvent.load(screen.getByRole('img', { name: 'First picture' }));
    expect(root.dataset.state).toBe('loaded');
    expect(container.querySelector('.ui-media-skeleton')).toBeNull();

    rerender(<Media src="/acme/second.jpg" alt="First picture" />);
    expect(root.dataset.state).toBe('loading');
    expect(container.querySelector('.ui-media-skeleton')).not.toBeNull();

    fireEvent.error(screen.getByRole('img', { name: 'First picture' }));
    expect(root.dataset.state).toBe('error');
    rerender(<Media src={PHOTO} alt="First picture" />);
    expect(root.dataset.state).toBe('loading');
    expect(container.querySelector('.ui-media-skeleton')).not.toBeNull();
    expect(screen.queryByRole('img', { name: 'First picture' })?.tagName).toBe('IMG');
  });

  it('is a figure only with a caption', () => {
    const { container, rerender } = render(<Media src={PHOTO} alt="Acme studio" />);
    expect((container.firstElementChild as HTMLElement).tagName).toBe('DIV');
    expect(container.querySelector('figcaption')).toBeNull();

    rerender(<Media src={PHOTO} alt="Acme studio" caption="Morning light" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.tagName).toBe('FIGURE');
    expect(screen.getByText('Morning light').tagName).toBe('FIGCAPTION');

    rerender(<Media src={PHOTO} alt="Acme studio" />);
    expect((container.firstElementChild as HTMLElement).tagName).toBe('DIV');
  });

  it('draws its own art from children instead of a picture', () => {
    const { container } = render(
      <Media alt="The Acme mark" ratio="1:1" caption="Drawn in the kit">
        <svg data-testid="own-art" viewBox="0 0 10 10" aria-hidden="true">
          <circle cx="5" cy="5" r="4" fill="currentColor" />
        </svg>
      </Media>,
    );
    expect(screen.getByTestId('own-art')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'The Acme mark' }).classList.contains('ui-media-art')).toBe(true);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.ui-media-skeleton')).toBeNull();
    expect((container.firstElementChild as HTMLElement).dataset.state).toBe('art');
  });

  it.each([
    ['an empty list', []],
    ['an empty string', ''],
    ['true', true],
    ['false', false],
  ])('does not count %s as own art', (_name, child) => {
    const { container } = render(
      <Media src={PHOTO} alt="Acme studio">
        {child as ReactNode}
      </Media>,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.dataset.state).toBe('loading');
    expect(container.querySelector('.ui-media-art')).toBeNull();
    expect(container.querySelector('.ui-media-skeleton')).not.toBeNull();
    expect(screen.getByRole('img', { name: 'Acme studio' }).tagName).toBe('IMG');
  });
});

function threeSlides() {
  return ['One', 'Two', 'Three'].map((label) => (
    <article key={label} aria-label={label}>
      {label}
    </article>
  ));
}

function mockTrack(width = 300) {
  const section = screen.getByRole('region', { name: 'Acme pictures' });
  const track = section.querySelector('.ui-carousel-track') as HTMLElement;
  const slides = [...track.querySelectorAll<HTMLElement>('.ui-carousel-slide')];
  Object.defineProperty(track, 'clientWidth', { configurable: true, value: width });
  Object.defineProperty(track, 'scrollWidth', { configurable: true, value: width * slides.length });
  Object.defineProperty(track, 'scrollLeft', { configurable: true, writable: true, value: 0 });
  slides.forEach((slide, at) => {
    Object.defineProperty(slide, 'offsetLeft', { configurable: true, value: at * width });
    Object.defineProperty(slide, 'offsetWidth', { configurable: true, value: width });
  });
  Object.defineProperty(track, 'scrollTo', {
    configurable: true,
    value: (options: ScrollToOptions) => {
      track.scrollLeft = options.left ?? 0;
      fireEvent.scroll(track);
    },
  });
  return { section, track, slides };
}

describe('Carousel', () => {
  it('is a labelled carousel section with a named slide group for each child', () => {
    render(
      <Carousel label="Acme pictures" itemWidth={240}>
        {threeSlides()}
      </Carousel>,
    );
    const section = screen.getByRole('region', { name: 'Acme pictures' });
    expect(section.tagName).toBe('SECTION');
    expect(section.getAttribute('aria-roledescription')).toBe('carousel');
    const groups = within(section.querySelector('.ui-carousel-track') as HTMLElement).getAllByRole('group');
    expect(groups.map((group) => group.getAttribute('aria-label'))).toEqual(['1 of 3', '2 of 3', '3 of 3']);
    for (const group of groups) expect(group.getAttribute('aria-roledescription')).toBe('slide');
    const track = section.querySelector('.ui-carousel-track') as HTMLElement;
    expect(track.style.getPropertyValue('--_item')).toBe('calc(240 * var(--ui-unit))');
    expect(track.getAttribute('aria-label')).toBe('Acme pictures slides');
  });

  it('uses small IconButtons, disables them at the ends and announces the position politely', () => {
    render(
      <Carousel label="Acme pictures">
        {threeSlides()}
      </Carousel>,
    );
    const { section } = mockTrack();
    const previous = within(section).getByRole('button', { name: 'Previous slide' });
    const next = within(section).getByRole('button', { name: 'Next slide' });
    for (const button of [previous, next]) {
      expect(button.getAttribute('data-size')).toBe('sm');
      expect(button.getAttribute('data-icon-only')).toBe('');
    }
    expect((previous as HTMLButtonElement).disabled).toBe(true);
    expect((next as HTMLButtonElement).disabled).toBe(false);
    const status = within(section).getByRole('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toBe('1 of 3');

    fireEvent.click(next);
    expect(status.textContent).toBe('2 of 3');
    expect((previous as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(next);
    expect(status.textContent).toBe('3 of 3');
    expect((next as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(previous);
    expect(status.textContent).toBe('2 of 3');
  });

  it('takes the position from the scroll offset on a scroll event and stops at the last slide', () => {
    render(
      <Carousel label="Acme pictures">
        {threeSlides()}
      </Carousel>,
    );
    const { track } = mockTrack();
    const status = screen.getByRole('status');
    track.scrollLeft = 300;
    fireEvent.scroll(track);
    expect(status.textContent).toBe('2 of 3');
    expect((screen.getByRole('button', { name: 'Previous slide' }) as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByRole('button', { name: 'Next slide' }) as HTMLButtonElement).disabled).toBe(false);

    track.scrollLeft = 600;
    fireEvent.scroll(track);
    expect(status.textContent).toBe('3 of 3');
    expect((screen.getByRole('button', { name: 'Next slide' }) as HTMLButtonElement).disabled).toBe(true);

    track.scrollLeft = 0;
    fireEvent.scroll(track);
    expect(status.textContent).toBe('1 of 3');
  });

  it('reaches and stops at the last slide even when it cannot snap to the start', () => {
    render(
      <Carousel label="Acme pictures">
        {threeSlides()}
      </Carousel>,
    );
    const { track } = mockTrack();
    Object.defineProperty(track, 'clientWidth', { configurable: true, value: 500 });
    Object.defineProperty(track, 'scrollWidth', { configurable: true, value: 900 });
    track.scrollLeft = 400;
    fireEvent.scroll(track);
    expect(screen.getByRole('status').textContent).toBe('3 of 3');
  });

  it('never moves by itself', () => {
    vi.useFakeTimers();
    render(
      <Carousel label="Acme pictures">
        {threeSlides()}
      </Carousel>,
    );
    const { track } = mockTrack();
    const scrollTo = vi.spyOn(track, 'scrollTo');
    act(() => void vi.advanceTimersByTime(60_000));
    expect(screen.getByRole('status').textContent).toBe('1 of 3');
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('shows no controls or live region for one child, and renders nothing for no children', () => {
    const { container, rerender } = render(
      <Carousel label="Acme picture">
        <article>Only one</article>
      </Carousel>,
    );
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('group', { name: '1 of 1' })).toBeTruthy();

    rerender(<Carousel label="Acme pictures">{null}</Carousel>);
    expect(container.firstChild).toBeNull();
  });

  it('works uncontrolled and controlled, and onIndexChange gets the new index', () => {
    const onIndexChange = vi.fn();
    const { rerender } = render(
      <Carousel label="Acme pictures" defaultIndex={1} onIndexChange={onIndexChange}>
        {threeSlides()}
      </Carousel>,
    );
    expect(screen.getByRole('status').textContent).toBe('2 of 3');
    fireEvent.click(screen.getByRole('button', { name: 'Previous slide' }));
    expect(onIndexChange).toHaveBeenLastCalledWith(0);
    expect(screen.getByRole('status').textContent).toBe('1 of 3');

    rerender(
      <Carousel label="Acme pictures" index={0} onIndexChange={onIndexChange}>
        {threeSlides()}
      </Carousel>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole('status').textContent).toBe('1 of 3');

    rerender(
      <Carousel label="Acme pictures" index={1} onIndexChange={onIndexChange}>
        {threeSlides()}
      </Carousel>,
    );
    expect(screen.getByRole('status').textContent).toBe('2 of 3');
  });

  it('ignores offsets on the way to the target, then accepts the scroll when it arrives or the user takes over', () => {
    render(
      <Carousel label="Acme pictures">
        {threeSlides()}
      </Carousel>,
    );
    const { section, track } = mockTrack();
    const status = within(section).getByRole('status');
    let goal = 0;
    Object.defineProperty(track, 'scrollTo', {
      configurable: true,
      value: (options: ScrollToOptions) => {
        goal = options.left ?? 0;
      },
    });
    fireEvent.click(within(section).getByRole('button', { name: 'Next slide' }));
    expect(status.textContent).toBe('2 of 3');
    track.scrollLeft = 40;
    fireEvent.scroll(track);
    expect(status.textContent).toBe('2 of 3');

    track.scrollLeft = goal;
    fireEvent.scroll(track);
    expect(status.textContent).toBe('2 of 3');

    fireEvent.click(within(section).getByRole('button', { name: 'Next slide' }));
    expect(status.textContent).toBe('3 of 3');
    track.scrollLeft = 0;
    fireEvent.pointerDown(track);
    fireEvent.scroll(track);
    expect(status.textContent).toBe('1 of 3');
  });

  it('steps from the real offset when several slides are in view and disables by the scroll limits', () => {
    const names = ['One', 'Two', 'Three', 'Four', 'Five', 'Six'];
    render(
      <Carousel label="Acme pictures" itemWidth={220}>
        {names.map((name) => (
          <article key={name} aria-label={name}>
            {name}
          </article>
        ))}
      </Carousel>,
    );
    const section = screen.getByRole('region', { name: 'Acme pictures' });
    const track = section.querySelector('.ui-carousel-track') as HTMLElement;
    const slides = [...track.querySelectorAll<HTMLElement>('.ui-carousel-slide')];
    Object.defineProperty(track, 'clientWidth', { configurable: true, value: 900 });
    Object.defineProperty(track, 'scrollWidth', { configurable: true, value: 6 * 220 + 5 * 12 });
    Object.defineProperty(track, 'scrollLeft', { configurable: true, writable: true, value: 0 });
    slides.forEach((slide, at) => {
      Object.defineProperty(slide, 'offsetLeft', { configurable: true, value: at * 232 });
      Object.defineProperty(slide, 'offsetWidth', { configurable: true, value: 220 });
    });
    Object.defineProperty(track, 'scrollTo', {
      configurable: true,
      value: (options: ScrollToOptions) => {
        const max = track.scrollWidth - track.clientWidth;
        track.scrollLeft = Math.max(0, Math.min(options.left ?? 0, max));
        fireEvent.scroll(track);
      },
    });
    act(() => void window.dispatchEvent(new Event('resize')));
    const status = within(section).getByRole('status');
    const previous = within(section).getByRole('button', { name: 'Previous slide' }) as HTMLButtonElement;
    const next = within(section).getByRole('button', { name: 'Next slide' }) as HTMLButtonElement;

    expect(previous.disabled).toBe(true);
    expect(next.disabled).toBe(false);
    fireEvent.click(next);
    expect(status.textContent).toBe('2 of 6');
    fireEvent.click(next);
    expect(status.textContent).toBe('3 of 6');
    fireEvent.click(next);
    expect(status.textContent).toBe('6 of 6');
    expect(next.disabled).toBe(true);
    expect(previous.disabled).toBe(false);

    fireEvent.click(previous);
    expect(status.textContent).toBe('3 of 6');
    fireEvent.click(previous);
    expect(status.textContent).toBe('2 of 6');
    fireEvent.click(previous);
    expect(status.textContent).toBe('1 of 6');
    expect(previous.disabled).toBe(true);
  });

  it('disables both arrows and takes the track out of the Tab order when all slides fit', () => {
    render(
      <Carousel label="Acme pictures">
        {threeSlides()}
      </Carousel>,
    );
    const { section, track } = mockTrack(400);
    Object.defineProperty(track, 'scrollWidth', { configurable: true, value: 600 });
    Object.defineProperty(track, 'clientWidth', { configurable: true, value: 900 });
    act(() => void window.dispatchEvent(new Event('resize')));
    const previous = within(section).getByRole('button', { name: 'Previous slide' }) as HTMLButtonElement;
    const next = within(section).getByRole('button', { name: 'Next slide' }) as HTMLButtonElement;
    expect(previous.disabled).toBe(true);
    expect(next.disabled).toBe(true);
    expect(track.hasAttribute('tabindex')).toBe(false);
    expect(track.getAttribute('aria-label')).toBe('Acme pictures slides');
    fireEvent.click(next);
    expect(within(section).getByRole('status').textContent).toBe('1 of 3');
  });

  it('reports the same request again when a controlled parent refuses it and scrolls only from the index effect', () => {
    const onIndexChange = vi.fn();
    const { rerender } = render(
      <Carousel label="Acme pictures" index={0} onIndexChange={onIndexChange}>
        {threeSlides()}
      </Carousel>,
    );
    const { track } = mockTrack();
    const scrollTo = vi.spyOn(track, 'scrollTo');
    const next = screen.getByRole('button', { name: 'Next slide' });
    fireEvent.click(next);
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole('status').textContent).toBe('1 of 3');
    fireEvent.click(next);
    expect(onIndexChange).toHaveBeenCalledTimes(2);
    expect(scrollTo).not.toHaveBeenCalled();
    expect(track.scrollLeft).toBe(0);

    rerender(
      <Carousel label="Acme pictures" index={1} onIndexChange={onIndexChange}>
        {threeSlides()}
      </Carousel>,
    );
    expect(scrollTo).toHaveBeenCalledWith({ left: 300, behavior: 'smooth' });
    expect(screen.getByRole('status').textContent).toBe('2 of 3');
  });

  it('does not scroll back when a controlled parent echoes a scroll position', () => {
    function Controlled() {
      const [at, setAt] = useState(0);
      return (
        <Carousel label="Acme pictures" index={at} onIndexChange={setAt}>
          {threeSlides()}
        </Carousel>
      );
    }
    render(<Controlled />);
    const { track } = mockTrack();
    const scrollTo = vi.spyOn(track, 'scrollTo');
    track.scrollLeft = 300;
    fireEvent.scroll(track);
    expect(screen.getByRole('status').textContent).toBe('2 of 3');
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('scrolls to the pressed arrow target even after a settled scroll the parent echoed', () => {
    function Controlled() {
      const [at, setAt] = useState(0);
      return (
        <Carousel label="Acme pictures" index={at} onIndexChange={setAt}>
          {threeSlides()}
        </Carousel>
      );
    }
    render(<Controlled />);
    const { track } = mockTrack();
    const calls: ScrollToOptions[] = [];
    Object.defineProperty(track, 'scrollTo', {
      configurable: true,
      value: (options: ScrollToOptions) => {
        calls.push(options);
      },
    });
    track.scrollLeft = 300;
    fireEvent.scroll(track);
    expect(screen.getByRole('status').textContent).toBe('2 of 3');
    expect(calls).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(screen.getByRole('status').textContent).toBe('3 of 3');
    fireEvent.click(screen.getByRole('button', { name: 'Previous slide' }));
    expect(screen.getByRole('status').textContent).toBe('2 of 3');
    expect(calls.at(-1)?.left).toBe(300);
  });

  it('clears a refused scroll report when the track returns to the owned position', () => {
    const onIndexChange = vi.fn();
    const { rerender } = render(
      <Carousel label="Acme pictures" index={0} onIndexChange={onIndexChange}>
        {threeSlides()}
      </Carousel>,
    );
    const { track } = mockTrack();
    const scrollTo = vi.spyOn(track, 'scrollTo');
    track.scrollLeft = 300;
    fireEvent.scroll(track);
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    track.scrollLeft = 0;
    fireEvent.scroll(track);

    rerender(
      <Carousel label="Acme pictures" index={1} onIndexChange={onIndexChange}>
        {threeSlides()}
      </Carousel>,
    );
    expect(scrollTo).toHaveBeenCalledWith({ left: 300, behavior: 'smooth' });
    expect(screen.getByRole('status').textContent).toBe('2 of 3');
  });

  it('does not pull focus to an arrow when focus moved away before the end was reached', () => {
    render(
      <Carousel label="Acme pictures">
        {threeSlides()}
      </Carousel>,
    );
    const { track } = mockTrack();
    const next = screen.getByRole('button', { name: 'Next slide' }) as HTMLButtonElement;
    next.focus();
    fireEvent.click(next);
    expect(screen.getByRole('status').textContent).toBe('2 of 3');
    track.focus();
    track.scrollLeft = 600;
    fireEvent.scroll(track);
    expect(screen.getByRole('status').textContent).toBe('3 of 3');
    expect(next.disabled).toBe(true);
    expect(document.activeElement).toBe(track);
  });

  it('moves the focus to the other arrow when the focused arrow becomes disabled', () => {
    render(
      <Carousel label="Acme pictures">
        {threeSlides()}
      </Carousel>,
    );
    const { section } = mockTrack();
    const previous = within(section).getByRole('button', { name: 'Previous slide' }) as HTMLButtonElement;
    const next = within(section).getByRole('button', { name: 'Next slide' }) as HTMLButtonElement;
    next.focus();
    fireEvent.click(next);
    next.focus();
    fireEvent.click(next);
    expect(next.disabled).toBe(true);
    expect(document.activeElement).toBe(previous);
  });
});

const ITEMS: GalleryItem[] = [
  { id: 'counter', src: PHOTO, alt: 'Acme counter at opening time', caption: 'Morning light' },
  {
    id: 'mark',
    alt: 'The Acme mark',
    caption: 'The mark',
    art: (
      <svg viewBox="0 0 10 10" aria-hidden="true">
        <circle cx="5" cy="5" r="4" fill="currentColor" />
      </svg>
    ),
  },
  { id: 'missing', src: '/acme/missing.jpg', alt: 'The Acme back room', caption: 'Back room' },
];

describe('Gallery and Lightbox', () => {
  it('is a labelled grid of buttons that opens the lightbox at the chosen item', () => {
    render(<Gallery label="Acme pictures" items={ITEMS} min={180} />);
    const gallery = screen.getByRole('list', { name: 'Acme pictures' });
    expect((gallery as HTMLElement).style.getPropertyValue('--_min')).toBe('calc(180 * var(--ui-unit))');
    const buttons = within(gallery).getAllByRole('button');
    expect(buttons).toHaveLength(3);
    fireEvent.click(buttons[1] as HTMLButtonElement);
    const dialog = screen.getByRole('dialog', { name: 'Picture 2 of 3' });
    expect(within(dialog).getByRole('img', { name: 'The Acme mark' })).toBeTruthy();
    expect(within(dialog).getByText('The mark')).toBeTruthy();
  });

  it('moves with ArrowLeft and ArrowRight, stops at the ends and does not wrap', () => {
    render(<Gallery label="Acme pictures" items={ITEMS} />);
    const buttons = within(screen.getByRole('list', { name: 'Acme pictures' })).getAllByRole('button');
    fireEvent.click(buttons[0] as HTMLButtonElement);
    expect(screen.getByRole('dialog', { name: 'Picture 1 of 3' })).toBeTruthy();

    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    expect(screen.getByRole('dialog', { name: 'Picture 1 of 3' })).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Previous picture' }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(screen.getByRole('dialog', { name: 'Picture 2 of 3' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(screen.getByRole('dialog', { name: 'Picture 3 of 3' })).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Next picture' }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(screen.getByRole('dialog', { name: 'Picture 3 of 3' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    expect(screen.getByRole('dialog', { name: 'Picture 2 of 3' })).toBeTruthy();
  });

  it('gives the focus back to the picture button that opened it when the lightbox closes', async () => {
    render(<Gallery label="Acme pictures" items={ITEMS} />);
    const buttons = within(screen.getByRole('list', { name: 'Acme pictures' })).getAllByRole('button') as HTMLButtonElement[];
    const opener = buttons[2] as HTMLButtonElement;
    opener.focus();
    fireEvent.click(opener);
    expect(screen.getByRole('dialog', { name: 'Picture 3 of 3' })).toBeTruthy();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(opener);
  });

  it('closes on Escape and returns the focus', async () => {
    render(<Gallery label="Acme pictures" items={ITEMS} />);
    const buttons = within(screen.getByRole('list', { name: 'Acme pictures' })).getAllByRole('button') as HTMLButtonElement[];
    const opener = buttons[0] as HTMLButtonElement;
    opener.focus();
    fireEvent.click(opener);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(opener);
  });

  it('works uncontrolled and controlled, and onIndexChange gets the new index', () => {
    const onIndexChange = vi.fn();
    const { rerender } = render(<Lightbox open onClose={() => {}} items={ITEMS} defaultIndex={1} onIndexChange={onIndexChange} />);
    expect(screen.getByRole('dialog', { name: 'Picture 2 of 3' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    expect(onIndexChange).toHaveBeenLastCalledWith(0);
    expect(screen.getByRole('dialog', { name: 'Picture 1 of 3' })).toBeTruthy();

    rerender(<Lightbox open onClose={() => {}} items={ITEMS} index={0} onIndexChange={onIndexChange} />);
    onIndexChange.mockClear();
    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    expect(onIndexChange).not.toHaveBeenCalled();
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(onIndexChange).toHaveBeenCalledWith(1);
    expect(screen.getByRole('dialog', { name: 'Picture 1 of 3' })).toBeTruthy();

    rerender(<Lightbox open onClose={() => {}} items={ITEMS} index={2} onIndexChange={onIndexChange} />);
    onIndexChange.mockClear();
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(onIndexChange).not.toHaveBeenCalled();

    rerender(<Lightbox open={false} onClose={() => {}} items={ITEMS} index={2} onIndexChange={onIndexChange} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('renders nothing for empty lists', () => {
    const { container, rerender } = render(<Gallery label="Empty gallery" items={[]} />);
    expect(container.firstChild).toBeNull();
    rerender(<Lightbox open onClose={() => {}} items={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('puts only phrasing elements inside the gallery buttons', () => {
    render(<Gallery label="Acme pictures" items={ITEMS} />);
    const buttons = within(screen.getByRole('list', { name: 'Acme pictures' })).getAllByRole('button');
    for (const button of buttons) {
      expect(button.querySelectorAll('div, figure, figcaption')).toHaveLength(0);
      expect(button.querySelector('.ui-media')).not.toBeNull();
    }
    expect(within(buttons[0] as HTMLElement).getByText('Morning light')).toBeTruthy();
  });

  it('ignores arrow keys pressed with Alt, Ctrl, Meta or Shift', () => {
    render(<Lightbox open onClose={() => {}} items={ITEMS} defaultIndex={1} />);
    expect(screen.getByRole('dialog', { name: 'Picture 2 of 3' })).toBeTruthy();
    for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey']) {
      fireEvent.keyDown(document, { key: 'ArrowLeft', [modifier]: true });
      fireEvent.keyDown(document, { key: 'ArrowRight', [modifier]: true });
    }
    expect(screen.getByRole('dialog', { name: 'Picture 2 of 3' })).toBeTruthy();
  });

  it('moves the focus to the other arrow when the focused arrow becomes disabled at an end', () => {
    render(<Lightbox open onClose={() => {}} items={ITEMS} defaultIndex={1} />);
    const previous = screen.getByRole('button', { name: 'Previous picture' }) as HTMLButtonElement;
    const next = screen.getByRole('button', { name: 'Next picture' }) as HTMLButtonElement;
    next.focus();
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(screen.getByRole('dialog', { name: 'Picture 3 of 3' })).toBeTruthy();
    expect(next.disabled).toBe(true);
    expect(document.activeElement).toBe(previous);

    previous.focus();
    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    expect(screen.getByRole('dialog', { name: 'Picture 1 of 3' })).toBeTruthy();
    expect(previous.disabled).toBe(true);
    expect(document.activeElement).toBe(next);
  });

  it('reports the same request again when a controlled parent refuses it', () => {
    const onIndexChange = vi.fn();
    render(<Lightbox open onClose={() => {}} items={ITEMS} index={0} onIndexChange={onIndexChange} />);
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole('dialog', { name: 'Picture 1 of 3' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(onIndexChange).toHaveBeenCalledTimes(2);
  });

  it('scrolls the lightbox inside the modal so the bar stays reachable on a short screen', () => {
    expect(css).toMatch(/\.ui-lightbox\s*\{[^}]*flex:\s*1/);
    expect(css).toMatch(/\.ui-lightbox\s*\{[^}]*min-height:\s*0/);
    expect(css).toMatch(/\.ui-lightbox\s*\{[^}]*overflow:\s*auto/);
  });

  it('is a controlled gallery example too', () => {
    function Picker() {
      const [at, setAt] = useState<number | null>(null);
      return (
        <>
          <button type="button" onClick={() => setAt(1)}>
            Open second
          </button>
          <Lightbox
            open={at !== null}
            onClose={() => setAt(null)}
            items={ITEMS}
            index={at ?? 0}
            onIndexChange={(next) => setAt(next)}
          />
        </>
      );
    }
    render(<Picker />);
    const trigger = screen.getByRole('button', { name: 'Open second' });
    trigger.focus();
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog', { name: 'Picture 2 of 3' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'ArrowRight' });
    expect(screen.getByRole('dialog', { name: 'Picture 3 of 3' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});

function Row({ children }: { children: ReactNode }) {
  return (
    <>
      <span>{children}</span>
      <span>Acme</span>
    </>
  );
}

describe('Marquee', () => {
  it('moves a row with an aria-hidden, inert copy and a speed', () => {
    const { container, rerender } = render(
      <Marquee label="Teams that use Acme">
        <Row>Northwind</Row>
      </Marquee>,
    );
    const root = screen.getByRole('group', { name: 'Teams that use Acme' });
    expect(root.dataset.speed).toBe('normal');
    const groups = [...container.querySelectorAll<HTMLElement>('.ui-marquee-group')];
    expect(groups).toHaveLength(2);
    expect(groups[0]?.hasAttribute('aria-hidden')).toBe(false);
    expect(groups[0]?.hasAttribute('inert')).toBe(false);
    expect(groups[1]?.getAttribute('aria-hidden')).toBe('true');
    expect(groups[1]?.hasAttribute('inert')).toBe(true);
    expect(screen.getAllByText('Northwind')).toHaveLength(2);

    rerender(
      <Marquee label="Teams that use Acme" speed="slow">
        <Row>Northwind</Row>
      </Marquee>,
    );
    expect(root.dataset.speed).toBe('slow');
  });

  it('has an always visible pause button that toggles the row', () => {
    const onPausedChange = vi.fn();
    render(
      <Marquee label="Teams that use Acme" onPausedChange={onPausedChange}>
        <Row>Northwind</Row>
      </Marquee>,
    );
    const root = screen.getByRole('group', { name: 'Teams that use Acme' });
    const pause = screen.getByRole('button', { name: 'Pause' });
    expect(pause.classList.contains('ui-marquee-button')).toBe(true);
    expect(pause.getAttribute('data-size')).toBe('sm');
    expect(root.hasAttribute('data-paused')).toBe(false);

    fireEvent.click(pause);
    expect(onPausedChange).toHaveBeenLastCalledWith(true);
    expect(root.hasAttribute('data-paused')).toBe(true);
    const play = screen.getByRole('button', { name: 'Play' });
    expect(play).toBeTruthy();

    fireEvent.click(play);
    expect(onPausedChange).toHaveBeenLastCalledWith(false);
    expect(root.hasAttribute('data-paused')).toBe(false);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy();
  });

  it('works uncontrolled and controlled through useControllable', () => {
    const onPausedChange = vi.fn();
    const { rerender } = render(
      <Marquee label="Row" defaultPaused onPausedChange={onPausedChange}>
        <span>Acme</span>
      </Marquee>,
    );
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(onPausedChange).toHaveBeenLastCalledWith(false);

    rerender(
      <Marquee label="Row" paused onPausedChange={onPausedChange}>
        <span>Acme</span>
      </Marquee>,
    );
    expect(screen.getByRole('group').hasAttribute('data-paused')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(onPausedChange).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole('group').hasAttribute('data-paused')).toBe(true);
  });

  it('is a still wrapped row without a button or a copy with reduced motion', () => {
    reducedMotion(true);
    const { container } = render(
      <Marquee label="Teams that use Acme">
        <Row>Northwind</Row>
      </Marquee>,
    );
    const root = screen.getByRole('group', { name: 'Teams that use Acme' });
    expect(root.hasAttribute('data-reduced')).toBe(true);
    expect(screen.queryByRole('button')).toBeNull();
    expect(container.querySelector('.ui-marquee-still')).not.toBeNull();
    expect(container.querySelectorAll('.ui-marquee-group')).toHaveLength(0);
    expect(container.querySelectorAll('[inert]')).toHaveLength(0);
    expect(screen.getAllByText('Northwind')).toHaveLength(1);
  });

  it('renders nothing for an empty row', () => {
    const { container } = render(<Marquee label="Empty row">{[]}</Marquee>);
    expect(container.firstChild).toBeNull();
  });

  it('resets the hidden scroll when focus leaves the row', () => {
    const { container } = render(
      <Marquee label="Teams that use Acme">
        <a href="#acme">Acme</a>
      </Marquee>,
    );
    const viewport = container.querySelector('.ui-marquee-viewport') as HTMLElement;
    const link = container.querySelector('.ui-marquee-group a') as HTMLElement;
    const pause = screen.getByRole('button', { name: 'Pause' });
    viewport.scrollLeft = 120;
    fireEvent.focus(link);
    fireEvent.focusOut(link, { relatedTarget: pause });
    expect(viewport.scrollLeft).toBe(0);
  });

  it('stops on hover behind a hover query and on focus inside, with a seamless loop and reduced-motion CSS', () => {
    expect(css).toMatch(/\.ui-marquee-track:focus-within\s*\{[^}]*animation-play-state:\s*paused/);
    expect(css).toMatch(/@media \(hover: hover\)\s*\{[\s\S]*?\.ui-marquee:hover \.ui-marquee-track\s*\{[^}]*animation-play-state:\s*paused/);
    expect(css).toMatch(/\.ui-marquee\[data-paused\] \.ui-marquee-track[^{]*\{[^}]*animation-play-state:\s*paused/);
    expect(css).toMatch(/@keyframes ui-marquee-flow\s*\{[\s\S]*?transform:\s*translateX\(-50%\)/);
    expect(css).toMatch(/\.ui-marquee-track\s*\{[^}]*min-width:\s*200%/);
    expect(css).toMatch(/\.ui-marquee-group\s*\{[^}]*flex:\s*1 0 auto/);
    expect(css).toMatch(/\.ui-marquee-still\s*\{[^}]*flex-wrap:\s*wrap/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\.ui-marquee-track\s*\{[^}]*animation:\s*none/);
    expect(css).toMatch(/\.ui-carousel-track\s*\{[^}]*scroll-snap-type:\s*x mandatory/);
  });
});
