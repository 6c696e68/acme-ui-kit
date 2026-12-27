import { useId, useRef, useState, type ReactNode } from 'react';
import { cx } from '../lib/cx';
import { useDismiss } from '../lib/useDismiss';
import { useFocusTrap } from '../lib/useFocusTrap';
import { useScrollLock } from '../lib/useScrollLock';
import { Alert } from './Alert';
import { Button, IconButton } from './Button';
import type { IconName } from './Icon';
import { Portal } from './Portal';
import { Tile } from './Primitives';
import './dialog.css';

export type ModalKind = 'dialog' | 'drawer' | 'sheet' | 'palette';

export type ModalProps = {
  open: boolean;
  /** Escape, a press on the scrim, or the close button. */
  onClose: () => void;
  /** `false` for a question that needs an answer: Escape and the scrim do nothing. */
  dismissable?: boolean;
  kind: ModalKind;
  size?: 'sm' | 'md' | 'lg';
  side?: 'left' | 'right';
  role?: 'dialog' | 'alertdialog';
  labelId?: string;
  describedBy?: string;
  'aria-label'?: string;
  className?: string;
  children: ReactNode;
};

/**
 * The layer under dialogs, drawers, sheets and the command palette: a scrim over the page, the focus kept
 * inside, the page behind it held still. It takes the theme of the place it is written in.
 */
export function Modal({ open, ...rest }: ModalProps) {
  const place = useRef<HTMLSpanElement>(null);
  if (!open) return null;
  return (
    <>
      <span ref={place} hidden />
      <Portal anchor={place}>
        <ModalPanel {...rest} />
      </Portal>
    </>
  );
}

function ModalPanel({ onClose, dismissable = true, kind, size = 'md', side = 'right', role = 'dialog', labelId, describedBy, className, children, ...rest }: Omit<ModalProps, 'open'>) {
  const panel = useRef<HTMLDivElement>(null);
  const close = () => {
    if (dismissable) onClose();
  };
  useDismiss(true, close, [panel], { outside: false });
  useFocusTrap(panel, true);
  useScrollLock(true);
  return (
    <div
      className="ui-scrim"
      data-kind={kind}
      data-side={side}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        ref={panel}
        className={cx('ui-modal', className)}
        data-kind={kind}
        data-size={size}
        data-side={side}
        role={role}
        aria-modal="true"
        aria-label={rest['aria-label']}
        aria-labelledby={labelId}
        aria-describedby={describedBy}
        tabIndex={-1}
      >
        {children}
      </div>
    </div>
  );
}

export type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  icon?: IconName;
  /** The buttons at the bottom. */
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  dismissable?: boolean;
  className?: string;
  children?: ReactNode;
};

function Frame({ kind, side, role, title, description, icon, footer, dismissable = true, children, ...rest }: DialogProps & Pick<ModalProps, 'kind' | 'side' | 'role'>) {
  const id = useId();
  return (
    <Modal {...rest} kind={kind} side={side} role={role} dismissable={dismissable} labelId={`${id}-title`} describedBy={description ? `${id}-text` : undefined}>
      {kind === 'sheet' ? <span className="ui-modal-grip" aria-hidden="true" /> : null}
      <header className="ui-modal-head" data-closable={dismissable ? '' : undefined}>
        {icon ? <Tile icon={icon} tone={role === 'alertdialog' ? 'danger' : 'soft'} /> : null}
        <div className="ui-modal-heading">
          <h2 className="ui-modal-title" id={`${id}-title`}>
            {title}
          </h2>
          {description ? (
            <div className="ui-modal-description" id={`${id}-text`}>
              {description}
            </div>
          ) : null}
        </div>
      </header>
      {children ? <div className="ui-modal-body">{children}</div> : null}
      {footer ? <footer className="ui-modal-foot">{footer}</footer> : null}
      {/* Last in the order, so the focus starts at the content. */}
      {dismissable ? <IconButton className="ui-modal-close" icon="close" label="Close" size="sm" variant="ghost" onClick={rest.onClose} /> : null}
    </Modal>
  );
}

/** A window over the page for one short task. */
export function Dialog(props: DialogProps) {
  return <Frame {...props} kind="dialog" />;
}

/** A panel along the side of the window: the details of a row, filters, a cart. */
export function Drawer({ side = 'right', ...props }: DialogProps & { side?: 'left' | 'right' }) {
  return <Frame {...props} kind="drawer" side={side} />;
}

/** A panel that comes up from the bottom edge, for phones. */
export function Sheet(props: DialogProps) {
  return <Frame {...props} kind="sheet" />;
}

export type ConfirmDialogProps = {
  open: boolean;
  onClose: () => void;
  /** May return a promise: the button shows that it works, and the dialog closes when it is done. */
  onConfirm: () => void | Promise<unknown>;
  title: ReactNode;
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** It cannot be undone: a red button, and the focus starts on Cancel. */
  danger?: boolean;
  icon?: IconName;
};

/** Asks before something happens. If the action fails, the dialog stays open and says why. */
export function ConfirmDialog({ open, onClose, onConfirm, title, children, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false, icon }: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const close = () => {
    if (busy) return;
    setError(null);
    onClose();
  };
  const confirm = async () => {
    setError(null);
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch (reason) {
      setError(reason instanceof Error && reason.message ? reason.message : 'That did not work. Try again.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Frame
      kind="dialog"
      role={danger ? 'alertdialog' : undefined}
      size="sm"
      open={open}
      onClose={close}
      title={title}
      description={children}
      icon={icon ?? (danger ? 'alert' : undefined)}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={busy} data-autofocus={danger ? '' : undefined}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={confirm} loading={busy} data-autofocus={danger ? undefined : ''}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {error ? <Alert tone="danger">{error}</Alert> : null}
    </Frame>
  );
}
