import type { ReactNode } from 'react';
import { cx } from '../lib/cx';
import { Button, ButtonGroup, IconButton, type ButtonSize, type ButtonVariant } from './Button';
import type { IconName } from './Icon';
import { Menu } from './Menu';
import './actions.css';

export type SplitButtonProps = {
  /** The label of the main action. */
  children: ReactNode;
  onClick?: () => void;
  /** MenuItem, MenuSeparator and MenuLabel elements behind the chevron. */
  items: ReactNode;
  /** The accessible name of the menu trigger and of its list. */
  menuLabel: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
};

/** A main button joined to a chevron that opens a menu of related actions. */
export function SplitButton({ children, onClick, items, menuLabel, variant = 'secondary', size = 'md', icon, disabled = false, loading = false, className }: SplitButtonProps) {
  return (
    <ButtonGroup attached className={cx('ui-split-button', className)}>
      <Button variant={variant} size={size} icon={icon} disabled={disabled} loading={loading} onClick={onClick}>
        {children}
      </Button>
      <Menu trigger={<IconButton icon="chevron-down" label={menuLabel} variant={variant} size={size} disabled={disabled || loading} />} label={menuLabel} placement="bottom-end">
        {items}
      </Menu>
    </ButtonGroup>
  );
}
