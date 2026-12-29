import { useLayoutEffect, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { ACCENT_SEED } from '../lib/appearance';
import './overlay.css';

export type PortalProps = {
  /** The element this content belongs to. The content takes the theme and the accent around it. */
  anchor?: RefObject<Element | null>;
  children: ReactNode;
};

type Scope = { theme?: string; accent?: string; seed?: string };

/** What the content of `node` would lose by moving to the body. */
function scopeOf(node: Element): Scope {
  const root = document.documentElement;
  const themed = node.closest('[data-theme]');
  const tinted = node.closest('[data-accent]');
  // What comes from the root element is inherited anyway, and must keep following it.
  const scope: Scope = {
    theme: themed && themed !== root ? (themed.getAttribute('data-theme') ?? undefined) : undefined,
    accent: tinted && tinted !== root ? (tinted.getAttribute('data-accent') ?? undefined) : undefined,
  };
  if (scope.accent === 'custom' && tinted) {
    // The computed value: var() is resolved where the island is, and a style sheet of the app counts too.
    const seed = getComputedStyle(tinted).getPropertyValue(ACCENT_SEED).trim();
    if (seed !== getComputedStyle(root).getPropertyValue(ACCENT_SEED).trim()) scope.seed = seed;
  }
  return scope;
}

/**
 * Renders its children at the end of the body, out of every clipping and stacking context. Content that left
 * a `[data-theme]` or `[data-accent]` island this way would lose it, so the wrapper carries both over, with
 * the colour of a custom accent.
 */
export function Portal({ anchor, children }: PortalProps) {
  const [scope, setScope] = useState<Scope>({});
  useLayoutEffect(() => {
    const node = anchor?.current;
    if (!node) return;
    const read = () => {
      const now = anchor.current; // the trigger may have been replaced since
      if (!now?.isConnected) return;
      const next = scopeOf(now);
      setScope((prev) => (prev.theme === next.theme && prev.accent === next.accent && prev.seed === next.seed ? prev : next));
    };
    read();
    // Again when the island changes while the content is open. That includes a portal around this one, which
    // gets its own attributes only after this effect has run.
    const observer = new MutationObserver(read);
    for (let at: Element | null = node; at; at = at.parentElement) {
      observer.observe(at, { attributeFilter: ['style', 'data-accent', 'data-theme'] });
    }
    return () => observer.disconnect();
  }, [anchor]);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="ui-portal" data-theme={scope.theme} data-accent={scope.accent} style={scope.seed ? ({ [ACCENT_SEED]: scope.seed } as CSSProperties) : undefined}>
      {children}
    </div>,
    document.body,
  );
}
