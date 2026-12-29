import { useEffect, useMemo, useState } from 'react';
import { Button, IconButton } from '../components/Button';
import { CommandPalette, type Command } from '../components/CommandPalette';
import { Stack, Text, Tile } from '../components/Primitives';
import { AppShell, Sidebar, SidebarGroup, SidebarItem, Topbar } from '../components/Shell';
import { ACCENTS, ThemeProvider, useTheme } from '../components/Theme';
import { ToastProvider } from '../components/Toast';
import { Overview } from './pages/Overview';
import { routeHref, useHashRoute } from './router';
import { findRoute, routeGroups, routes } from './routes';
import './docs.css';

const VERSION = '0.1';

function Brand() {
  return (
    <a className="doc-brand" href={routeHref('/')}>
      <Tile icon="mark" tone="accent" />
      <span>
        <b>Acme UI Kit</b>
        <small>React · v{VERSION}</small>
      </span>
    </a>
  );
}

/** The accent dots and the light/dark button of the top bar. */
function ThemeControls() {
  const { theme, toggleTheme, accent, setAccent } = useTheme();
  return (
    <>
      <div className="doc-accents" role="group" aria-label="Accent colour">
        {ACCENTS.map((name) => (
          <button
            key={name}
            type="button"
            className="doc-accent"
            data-accent={name}
            aria-pressed={accent === name}
            aria-label={`${name[0]?.toUpperCase()}${name.slice(1)} accent`}
            title={name}
            onClick={() => setAccent(name)}
          />
        ))}
      </div>
      <IconButton icon={theme === 'dark' ? 'sun' : 'moon'} label={theme === 'dark' ? 'Switch to light' : 'Switch to dark'} onClick={toggleTheme} />
    </>
  );
}

function NotFound({ path }: { path: string }) {
  return (
    <Stack gap={12} align="start">
      <Text size="title" as="h1">
        Page not found
      </Text>
      <Text tone="muted">
        There is no page at <code>{path}</code>.
      </Text>
      <Button variant="primary" href={routeHref('/')}>
        Back to the overview
      </Button>
    </Stack>
  );
}

function Docs() {
  const [path, navigate] = useHashRoute();
  const [searching, setSearching] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const route = findRoute(path);
  const title = path === '/' ? 'Overview' : (route?.title ?? 'Not found');

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = path === '/' ? 'Acme UI Kit' : `${title} · Acme UI Kit`;
  }, [path, title]);

  const commands = useMemo<Command[]>(
    () => [
      ...routeGroups.flatMap((group) => group.routes.map((entry) => ({ id: entry.path, label: entry.title, note: entry.note, keywords: entry.note, group: group.title, icon: entry.icon, onSelect: () => navigate(entry.path) }))),
      { id: 'theme', label: theme === 'dark' ? 'Switch to light' : 'Switch to dark', group: 'Appearance', icon: theme === 'dark' ? 'sun' : 'moon', keywords: 'theme colour', onSelect: toggleTheme },
    ],
    [navigate, theme, toggleTheme],
  );
  const palette = <CommandPalette open={searching} onOpenChange={setSearching} commands={commands} placeholder="Search the kit" />;

  if (route?.fullscreen) {
    return (
      <div className="doc-fullscreen">
        <div className="doc-back-bar">
          <Button className="doc-back" variant="ghost" size="sm" icon="arrow-left" href={routeHref('/')}>
            UI Kit
          </Button>
        </div>
        {route.element}
        {palette}
      </div>
    );
  }

  const overview = routeGroups.map((group) => ({
    title: group.title,
    cards: group.routes.map((entry) => ({ path: entry.path, title: entry.title, note: entry.note, icon: entry.icon })),
  }));

  return (
    <AppShell
      sidebar={
        <Sidebar label="Kit pages" header={<Brand />}>
          <SidebarGroup>
            <SidebarItem icon="home" href={routeHref('/')} current={path === '/'}>
              Overview
            </SidebarItem>
          </SidebarGroup>
          {routeGroups.map((group) => (
            <SidebarGroup key={group.title} label={group.title}>
              {group.routes.map((entry) => (
                <SidebarItem key={entry.path} icon={entry.icon} href={routeHref(entry.path)} current={entry.path === path}>
                  {entry.title}
                </SidebarItem>
              ))}
            </SidebarGroup>
          ))}
        </Sidebar>
      }
      topbar={
        <Topbar
          title={title}
          end={
            <>
              <IconButton icon="search" label="Search" aria-keyshortcuts="Meta+K Control+K" onClick={() => setSearching(true)} />
              <ThemeControls />
            </>
          }
        />
      }
    >
      {path === '/' ? <Overview groups={overview} /> : route ? route.element : <NotFound path={path} />}
      {palette}
    </AppShell>
  );
}

/** The documentation site of the kit. */
export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <Docs />
      </ToastProvider>
    </ThemeProvider>
  );
}

export { routes };
