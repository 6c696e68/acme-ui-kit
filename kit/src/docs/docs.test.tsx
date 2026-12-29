import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { App } from './App';
import { currentPath, routeHref } from './router';
import { findRoute, routes } from './routes';

const go = (path: string) =>
  act(() => {
    window.location.hash = path;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });

afterEach(() => {
  window.location.hash = '';
});

describe('router', () => {
  it('reads the route from the hash and falls back to the start page', () => {
    window.location.hash = '#/forms/buttons';
    expect(currentPath()).toBe('/forms/buttons');
    window.location.hash = '#section';
    expect(currentPath()).toBe('/');
    window.location.hash = '';
    expect(currentPath()).toBe('/');
    expect(routeHref('/forms/buttons')).toBe('#/forms/buttons');
  });

  it('has one entry per path', () => {
    const paths = routes.map((route) => route.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const path of paths) expect(path.startsWith('/')).toBe(true);
    expect(findRoute('/no/such/page')).toBeUndefined();
  });
});

describe('docs site', () => {
  it('opens on the overview and marks it in the sidebar', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Acme UI Kit');
    expect(screen.getByRole('link', { name: 'Overview' }).getAttribute('aria-current')).toBe('page');
  });

  it('follows the hash to a page and moves the current mark', () => {
    render(<App />);
    go('/forms/buttons');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Buttons');
    const nav = screen.getByRole('navigation', { name: 'Kit pages' });
    const current = nav.querySelectorAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
    expect(current[0]?.textContent).toBe('Buttons');
    expect(document.title).toBe('Buttons · Acme UI Kit');
  });

  it('goes from page to page, also where scrollTo answers with a promise, as new browsers do', () => {
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => Promise.resolve() as unknown as void);
    render(<App />);
    for (const { path } of routes) {
      go(path);
      expect(screen.getAllByRole('heading', { level: 1 }), path).toHaveLength(1);
    }
    scroll.mockRestore();
  }, 30_000);

  it('says so when the address names no page', () => {
    render(<App />);
    go('/no/such/page');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Page not found');
    expect(screen.getByText('/no/such/page')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to the overview' }).getAttribute('href')).toBe('#/');
  });

  it('puts a full-screen template below a back bar whose link leads to the overview', () => {
    render(<App />);
    go('/templates/orders');
    const bar = document.querySelector('.doc-back-bar');
    const template = document.querySelector('.doc-fullscreen > .ui-shell');
    expect(bar).toBeTruthy();
    expect(template).toBeTruthy();
    expect(bar!.compareDocumentPosition(template!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const link = document.querySelector('.doc-back');
    expect(link?.tagName).toBe('A');
    expect(bar!.contains(link!)).toBe(true);
    expect(link?.getAttribute('href')).toBe('#/');
    expect(link?.textContent).toContain('UI Kit');
  });

  it('renders every page without throwing', () => {
    render(<App />);
    for (const route of routes) {
      go(route.path);
      expect(document.body.textContent?.length ?? 0, route.path).toBeGreaterThan(0);
      expect(document.querySelectorAll('h1').length, route.path).toBeGreaterThanOrEqual(route.fullscreen ? 0 : 1);
    }
  });

  it('switches the theme and the accent from the top bar', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('button', { name: 'Switch to light' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Appearance' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Green' }));
    expect(document.documentElement.dataset.accent).toBe('green');
    expect(screen.getByRole('radio', { name: 'Green' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radio', { name: 'Blue' }).getAttribute('aria-checked')).toBe('false');
  });
});
