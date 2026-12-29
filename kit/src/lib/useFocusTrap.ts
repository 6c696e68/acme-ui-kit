import { useEffect, type RefObject } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Only the browser knows what the styles hide; without layout, the attribute has to do.
const visible = (node: HTMLElement) => node.checkVisibility?.({ visibilityProperty: true }) ?? !node.closest('[hidden]');

const isRadio = (node: HTMLElement): node is HTMLInputElement => node instanceof HTMLInputElement && node.type === 'radio' && node.name !== '';

/** The elements of `root` that Tab can reach, in order. */
export function focusables(root: HTMLElement): HTMLElement[] {
  const nodes = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((node) => node.tabIndex >= 0 && !node.closest('[inert]') && node.getAttribute('aria-hidden') !== 'true' && visible(node));
  // Tab stops once in a group of radios: at the chosen one.
  const chosen = new Set(nodes.filter(isRadio).filter((node) => node.checked).map((node) => node.name));
  return nodes.filter((node) => !isRadio(node) || node.checked || !chosen.has(node.name));
}

/**
 * While active, Tab stays inside `ref`. Focus goes to the element marked `data-autofocus`, else to the first
 * focusable one, else to the container; when the trap ends, focus returns to where it was.
 */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    const root = ref.current;
    if (!active || !root) return undefined;
    const before = document.activeElement as HTMLElement | null;
    const first = root.querySelector<HTMLElement>('[data-autofocus]') ?? focusables(root)[0] ?? root;
    first.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const items = focusables(root);
      if (!items.length) {
        event.preventDefault();
        root.focus();
        return;
      }
      const start = items[0] as HTMLElement;
      const end = items[items.length - 1] as HTMLElement;
      const current = document.activeElement;
      if (event.shiftKey && (current === start || !root.contains(current))) {
        event.preventDefault();
        end.focus();
      } else if (!event.shiftKey && (current === end || !root.contains(current))) {
        event.preventDefault();
        start.focus();
      }
    };
    root.addEventListener('keydown', onKeyDown);
    return () => {
      root.removeEventListener('keydown', onKeyDown);
      if (before && document.contains(before)) before.focus({ preventScroll: true });
    };
  }, [ref, active]);
}
