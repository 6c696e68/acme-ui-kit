import { useLayoutEffect, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import './overlay.css';

export type PortalProps = {
  /** The element this content belongs to. The content takes the theme and the accent around it. */
  anchor?: RefObject<Element | null>;
  children: ReactNode;
};

type Scope = { theme?: string; accent?: string };

/**
 * Renders its children at the end of the body, out of every clipping and stacking context. Content that left
 * a `[data-theme]` or `[data-accent]` island this way would lose it, so the wrapper carries both over.
 */
export function Portal({ anchor, children }: PortalProps) {
  const [scope, setScope] = useState<Scope>({});
  useLayoutEffect(() => {
    const node = anchor?.current;
    if (!node) return;
    const root = document.documentElement;
    const themed = node.closest('[data-theme]');
    const tinted = node.closest('[data-accent]');
    // What comes from the root element is inherited anyway, and must keep following it.
    const next: Scope = {
      theme: themed && themed !== root ? (themed.getAttribute('data-theme') ?? undefined) : undefined,
      accent: tinted && tinted !== root ? (tinted.getAttribute('data-accent') ?? undefined) : undefined,
    };
    setScope((prev) => (prev.theme === next.theme && prev.accent === next.accent ? prev : next));
  }, [anchor]);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="ui-portal" data-theme={scope.theme} data-accent={scope.accent}>
      {children}
    </div>,
    document.body,
  );
}
