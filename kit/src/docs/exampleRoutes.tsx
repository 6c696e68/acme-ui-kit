import type { ComponentType } from 'react';
import { exampleNav } from './exampleNav';
import type { Route, RouteGroup } from './routes';

// A glob, not imports: a screen that is not built yet is left out instead of breaking the build.
const demos = import.meta.glob<Record<string, ComponentType>>('./pages/*Demo.tsx', { eager: true });

/** Adds a route for each example screen whose demo exists to the group it belongs to. */
export function appendExamples(groups: RouteGroup[]): void {
  for (const { group, page, path, title, note, icon, fullscreen } of exampleNav) {
    const file = `./pages/${page}Demo.tsx`;
    const module = demos[file];
    if (!module) continue;
    const Demo = module[`${page}Demo`];
    if (!Demo) throw new Error(`${file} does not export ${page}Demo`);
    const target = groups.find((candidate) => candidate.title === group);
    if (!target) throw new Error(`There is no route group "${group}"`);
    const route: Route = { path, title, note, icon, fullscreen, element: <Demo /> };
    target.routes.push(route);
  }
}
