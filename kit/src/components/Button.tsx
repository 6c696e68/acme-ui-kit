import { forwardRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type MouseEvent, type ReactNode, type Ref } from 'react';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';
import { Spinner } from './Primitives';
import './button.css';

export type ButtonVariant = 'primary' | 'strong' | 'secondary' | 'outline' | 'ghost' | 'soft' | 'danger' | 'glass' | 'light';
export type ButtonSize = 'sm' | 'md' | 'lg';

type Shared = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icon before the label. */
  icon?: IconName;
  /** Icon after the label. */
  iconEnd?: IconName;
  /** Shows a spinner in place of the content, sets aria-busy, keeps the width and ignores presses. */
  loading?: boolean;
  /** Takes the whole width of its container. */
  block?: boolean;
  disabled?: boolean;
  children?: ReactNode;
};

export type ButtonProps = Shared &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'disabled'> & {
    /** With an address the button is a link. */
    href?: string;
    target?: AnchorHTMLAttributes<HTMLAnchorElement>['target'];
    rel?: string;
    download?: AnchorHTMLAttributes<HTMLAnchorElement>['download'];
  };

/** A button, or a link that looks like one when `href` is given. */
export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', icon, iconEnd, loading = false, block, disabled = false, href, target, rel, download, className, children, onClick, type = 'button', ...rest },
  ref,
) {
  const inert = disabled || loading;
  const content = (
    <>
      {icon ? <Icon name={icon} /> : null}
      {children !== undefined && children !== null && children !== false ? <span className="ui-button-label">{children}</span> : null}
      {iconEnd ? <Icon name={iconEnd} /> : null}
      {loading ? <Spinner size={size === 'sm' ? 'sm' : 'md'} /> : null}
    </>
  );
  const shared = {
    className: cx('ui-button', className),
    'data-variant': variant,
    'data-size': size,
    'data-block': block ? '' : undefined,
    'aria-busy': loading || undefined,
  };

  if (href !== undefined) {
    // A link cannot be disabled natively: it loses its address and says so to assistive technology.
    const stop = (event: MouseEvent<HTMLAnchorElement>) => {
      if (inert) {
        event.preventDefault();
        return;
      }
      (onClick as unknown as ((event: MouseEvent<HTMLAnchorElement>) => void) | undefined)?.(event);
    };
    return (
      <a
        {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}
        {...shared}
        ref={ref as Ref<HTMLAnchorElement>}
        href={inert ? undefined : href}
        target={target}
        rel={rel ?? (target === '_blank' ? 'noreferrer' : undefined)}
        download={download}
        role={inert ? 'link' : undefined}
        aria-disabled={inert || undefined}
        onClick={stop}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      {...rest}
      {...shared}
      ref={ref as Ref<HTMLButtonElement>}
      type={type}
      disabled={disabled}
      aria-disabled={loading || undefined}
      onClick={(event) => {
        if (inert) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
    >
      {content}
    </button>
  );
});

export type IconButtonProps = Omit<ButtonProps, 'icon' | 'iconEnd' | 'children' | 'block'> & {
  icon: IconName;
  /** What the button does, for assistive technology and as the hover title. */
  label: string;
};

/** A button with only an icon. `label` is its accessible name. */
export const IconButton = forwardRef<HTMLButtonElement | HTMLAnchorElement, IconButtonProps>(function IconButton(
  { icon, label, variant = 'ghost', title, ...rest },
  ref,
) {
  return <Button ref={ref} variant={variant} icon={icon} aria-label={label} title={title ?? label} data-icon-only="" {...rest} />;
});

export type ButtonGroupProps = { children: ReactNode; /** Joins the buttons into one bar. */ attached?: boolean; label?: string; className?: string };

/** Buttons that belong together. */
export function ButtonGroup({ children, attached, label, className }: ButtonGroupProps) {
  return (
    <div className={cx('ui-button-group', className)} data-attached={attached ? '' : undefined} role="group" aria-label={label}>
      {children}
    </div>
  );
}
