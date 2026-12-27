import { useCallback, useRef, useState } from 'react';

/**
 * State that the parent may own. With `value` given the component is controlled and only reports changes;
 * without it the component keeps the value itself, starting from `defaultValue`.
 */
export function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (next: T) => void): [T, (next: T) => void] {
  const [inner, setInner] = useState(defaultValue);
  const controlled = value !== undefined;
  const report = useRef(onChange);
  report.current = onChange;
  const set = useCallback(
    (next: T) => {
      if (!controlled) setInner(next);
      report.current?.(next);
    },
    [controlled],
  );
  return [controlled ? value : inner, set];
}
