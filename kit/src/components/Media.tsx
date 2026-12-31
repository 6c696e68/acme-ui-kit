import { useState, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';
import { Skeleton } from './Skeleton';
import './media.css';

export type MediaRatio = '1:1' | '4:3' | '3:2' | '16:9' | '3:4';
export type MediaFit = 'cover' | 'contain';

export type MediaProps = {
  /** Address of the picture. Leave it out to show `icon`, or pass `children` to draw your own art. */
  src?: string;
  /** Text alternative for the picture, and the visible label with the icon when there is no picture. */
  alt: string;
  /** Shape of the frame. */
  ratio?: MediaRatio;
  /** How the picture fills the frame. */
  fit?: MediaFit;
  /** Icon shown when the picture is missing or fails to load. */
  icon?: IconName;
  /** Text under the frame. A caption makes the root a figure. */
  caption?: ReactNode;
  /** Art drawn in place of a picture: a Backdrop, a Tile or an inline SVG. */
  children?: ReactNode;
  /** Draw the parts as spans, for a button or a link. */
  inline?: boolean;
  className?: string;
};

/** Whether a node draws anything: empty strings, booleans and empty lists do not count. */
function hasContent(node: ReactNode): boolean {
  if (node === null || node === undefined || typeof node === 'boolean') return false;
  if (typeof node === 'string') return node.trim().length > 0;
  if (Array.isArray(node)) return node.some(hasContent);
  if (typeof node === 'object' && Symbol.iterator in node) return Array.from(node as Iterable<ReactNode>).some(hasContent);
  return true;
}

/**
 * A picture in a frame that keeps its shape while it loads, with a skeleton until it arrives and an icon with
 * the alt text when it is missing or fails. `children` draws your own art in the frame instead.
 */
export function Media({ src, alt, ratio = '4:3', fit = 'cover', icon = 'image', caption, children, inline = false, className }: MediaProps) {
  const [seen, setSeen] = useState(src);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>(src ? 'loading' : 'error');

  // A new src is a new picture: what the old one did, loaded or failed, says nothing about it.
  if (seen !== src) {
    setSeen(src);
    setStatus(src ? 'loading' : 'error');
  }

  const art = hasContent(children);
  const state = art ? 'art' : !src ? 'error' : status;
  const label = alt.trim();
  const hasCaption = hasContent(caption);
  const FrameTag = inline ? 'span' : 'div';
  const ArtTag = inline ? 'span' : 'div';

  const frame = (
    <FrameTag className="ui-media-frame" aria-busy={state === 'loading' || undefined}>
      {art ? (
        <ArtTag className="ui-media-art" role={label ? 'img' : undefined} aria-label={label || undefined}>
          {children}
        </ArtTag>
      ) : state === 'error' ? (
        <span className="ui-media-fallback" role={label ? 'img' : undefined} aria-label={label || undefined}>
          <Icon name={icon} />
          {label ? <span className="ui-media-fallback-text">{alt}</span> : null}
        </span>
      ) : (
        <>
          <img key={src} className="ui-media-image" src={src} alt={alt} draggable={false} onLoad={() => setStatus('loaded')} onError={() => setStatus('error')} />
          {state === 'loading' ? <Skeleton variant="block" className="ui-media-skeleton" /> : null}
        </>
      )}
    </FrameTag>
  );

  const root = { className: cx('ui-media', className), 'data-ratio': ratio, 'data-fit': fit, 'data-state': state };

  if (inline) {
    return (
      <span {...root}>
        {frame}
        {hasCaption ? <span className="ui-media-caption">{caption}</span> : null}
      </span>
    );
  }

  return hasCaption ? (
    <figure {...root}>
      {frame}
      <figcaption className="ui-media-caption">{caption}</figcaption>
    </figure>
  ) : (
    <div {...root}>{frame}</div>
  );
}
