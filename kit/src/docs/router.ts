import { useCallback, useEffect, useState } from 'react';

/** The route in the address: "#/forms/buttons" -> "/forms/buttons"; anything else is the start page. */
export function currentPath(): string {
  const hash = window.location.hash.replace(/^#/, '');
  return hash.startsWith('/') ? (hash.split('?')[0] as string) : '/';
}

/** What follows the route: "#/templates/order?id=4210" -> id is "4210". */
const currentQuery = (): string => window.location.hash.split('?')[1] ?? '';

/** One value of the query of the address, kept up to date. */
export function useRouteQuery(name: string): string | null {
  const [query, setQuery] = useState(currentQuery);
  useEffect(() => {
    const onChange = () => setQuery(currentQuery());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return new URLSearchParams(query).get(name);
}

/** The address of a route, for an `href`. */
export const routeHref = (path: string): string => `#${path}`;

/**
 * A router on the hash part of the address: the built site opens from any folder of a static server and a
 * reload needs no server rule.
 */
export function useHashRoute(): [string, (path: string) => void] {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    const onChange = () => setPath(currentPath());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  const navigate = useCallback((next: string) => {
    window.location.hash = next;
  }, []);
  return [path, navigate];
}
