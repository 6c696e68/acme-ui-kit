import type { MutableRefObject, Ref, RefCallback } from 'react';

/** One ref that feeds several: the component's own and the one its parent passed. */
export function mergeRefs<T>(...refs: Array<Ref<T> | undefined | null>): RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as MutableRefObject<T | null>).current = node;
    }
  };
}

/** Runs the handlers in order; a later one is skipped once the event's default was prevented. */
export function chain<E extends { defaultPrevented: boolean }>(...handlers: Array<((event: E) => void) | undefined>): (event: E) => void {
  return (event) => {
    for (const handler of handlers) {
      if (event.defaultPrevented) return;
      handler?.(event);
    }
  };
}
