import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { Surface } from '../Primitives';
import './blocks.css';

export type DeviceFrameProps = {
  /** The shape of the frame and the ratio of the screen inside it. */
  kind: 'phone' | 'tablet' | 'browser';
  /** What the browser bar shows; a phone or tablet has no bar. */
  address?: string;
  /** Names the framed screen for assistive technology. */
  label?: string;
  /** The screen shown inside the frame. */
  children: ReactNode;
  className?: string;
};

/** A screen held in the frame of a phone, a tablet or a browser window; the frame itself is decoration. */
export function DeviceFrame({ kind, address, label, children, className }: DeviceFrameProps) {
  return (
    <div className={cx('ui-device', className)} data-kind={kind} role={label ? 'group' : undefined} aria-label={label}>
      <Surface variant={kind === 'browser' ? 'card' : 'plain'} className="ui-device-frame">
        {kind === 'phone' ? <span className="ui-device-speaker" aria-hidden="true" /> : null}
        {kind === 'tablet' ? <span className="ui-device-dot" aria-hidden="true" /> : null}
        {kind === 'browser' ? (
          <div className="ui-device-bar" aria-hidden="true">
            <span className="ui-device-dots">
              <span />
              <span />
              <span />
            </span>
            <span className="ui-device-address">{address}</span>
          </div>
        ) : null}
        <div className="ui-device-screen">{children}</div>
      </Surface>
    </div>
  );
}
