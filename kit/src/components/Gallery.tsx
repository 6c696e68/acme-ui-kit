import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { length } from '../lib/length';
import { useControllable } from '../lib/useControllable';
import { IconButton } from './Button';
import { Modal } from './Dialog';
import { clampNumber } from './Input';
import { Media } from './Media';
import './media.css';

export type GalleryItem = {
  id: string;
  /** Address of the picture. Leave it out when `art` draws the picture. */
  src?: string;
  /** Text alternative of the picture. */
  alt: string;
  /** Text under the picture in the gallery and the lightbox. */
  caption?: ReactNode;
  /** Art drawn in place of a picture. */
  art?: ReactNode;
};

export type GalleryProps = {
  /** Accessible name of the gallery. */
  label: string;
  /** The pictures in the grid, in order. */
  items: GalleryItem[];
  /** Smallest width of one tile: a number grows with the text on very large screens, a string is CSS. */
  min?: number | string;
  className?: string;
};

/** A grid of picture buttons. A button opens the lightbox at its picture and gets the focus back when it closes. */
export function Gallery({ label, items, min = 200, className }: GalleryProps) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const opener = useRef<HTMLButtonElement | null>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (wasOpen.current && !open) opener.current?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);

  if (items.length === 0) return null;

  const show = (at: number, button: HTMLButtonElement) => {
    opener.current = button;
    setIndex(at);
    setOpen(true);
  };

  return (
    <>
      <ul className={cx('ui-gallery', className)} aria-label={label} style={{ '--_min': length(min) } as CSSProperties}>
        {items.map((item, at) => (
          <li key={item.id} className="ui-gallery-item">
            <button type="button" className="ui-gallery-button" aria-haspopup="dialog" onClick={(event) => show(at, event.currentTarget)}>
              <Media src={item.src} alt={item.alt} caption={item.caption} ratio="4:3" inline>
                {item.art}
              </Media>
            </button>
          </li>
        ))}
      </ul>
      <Lightbox open={open} onClose={() => setOpen(false)} items={items} index={index} onIndexChange={setIndex} />
    </>
  );
}

export type LightboxProps = {
  /** Whether the viewer is shown. */
  open: boolean;
  /** Escape, a press on the scrim, the close button, or a request to close. */
  onClose: () => void;
  /** The pictures shown, in order. */
  items: GalleryItem[];
  /** Index of the picture, when the parent owns it. */
  index?: number;
  /** First picture when the lightbox keeps its own index. */
  defaultIndex?: number;
  /** Called with the new index when an arrow key or a button moves to another picture. */
  onIndexChange?: (index: number) => void;
  className?: string;
};

/** A picture viewer over the page. ArrowLeft and ArrowRight move one picture and stop at the ends. */
export function Lightbox({ open, onClose, items, index, defaultIndex = 0, onIndexChange, className }: LightboxProps) {
  const count = items.length;
  const within = (value: number) => clampNumber(Math.trunc(Number.isFinite(value) ? value : 0), 0, Math.max(count - 1, 0));
  const [position, setPosition] = useControllable(index, within(defaultIndex), onIndexChange);
  const current = within(position);
  const item = items[current];
  const previousButton = useRef<HTMLButtonElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const focusedArrow = useRef<'previous' | 'next' | null>(null);

  const move = (next: number) => {
    const active = document.activeElement;
    if (active === previousButton.current) focusedArrow.current = 'previous';
    else if (active === nextButton.current) focusedArrow.current = 'next';
    else focusedArrow.current = null;
    const at = within(next);
    if (at === current) return;
    setPosition(at);
  };

  useEffect(() => {
    if (!open) {
      focusedArrow.current = null;
      return;
    }
    const which = focusedArrow.current;
    if (!which) return;
    if ((which === 'previous' && current === 0) || (which === 'next' && current === count - 1)) {
      focusedArrow.current = null;
      (which === 'previous' ? nextButton.current : previousButton.current)?.focus();
    }
  }, [current, open, count]);

  useEffect(() => {
    if (!open || count === 0) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        move(current - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        move(current + 1);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, current, count, setPosition]);

  if (!open || !item) return null;

  return (
    <Modal open={open} onClose={onClose} kind="dialog" size="lg" aria-label={`Picture ${current + 1} of ${count}`} className={cx('ui-lightbox-dialog', className)}>
      <div className="ui-lightbox" data-index={current}>
        <div className="ui-lightbox-stage" tabIndex={-1} data-autofocus>
          <Media key={item.id} src={item.src} alt={item.alt} ratio="16:9" fit="contain" caption={item.caption}>
            {item.art}
          </Media>
        </div>
        <div className="ui-lightbox-bar">
          <span className="ui-lightbox-count" aria-live="polite" aria-atomic="true">{`${current + 1} of ${count}`}</span>
          <IconButton ref={previousButton} icon="chevron-left" size="sm" label="Previous picture" disabled={current === 0} onClick={() => move(current - 1)} />
          <IconButton ref={nextButton} icon="chevron" size="sm" label="Next picture" disabled={current === count - 1} onClick={() => move(current + 1)} />
          <IconButton icon="close" size="sm" label="Close" onClick={onClose} />
        </div>
      </div>
    </Modal>
  );
}
