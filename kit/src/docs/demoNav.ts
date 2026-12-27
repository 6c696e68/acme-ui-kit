import type { NavGroup } from '../templates/AppFrame';
import { routeHref } from './router';

const go = (id: string): string => routeHref(`/templates/${id}`);

/** The pages of the demo app; each template is one of them. */
export const APP_NAV: NavGroup[] = [
  {
    label: 'Shop',
    items: [
      { id: 'dashboard', label: 'Overview', icon: 'home', href: go('dashboard') },
      { id: 'orders', label: 'Orders', icon: 'cart', href: go('orders') },
      { id: 'reports', label: 'Reports', icon: 'chart', href: go('reports') },
    ],
  },
  {
    label: 'Every day',
    items: [
      { id: 'inbox', label: 'Inbox', icon: 'chat', href: go('inbox'), count: 2 },
      { id: 'calendar', label: 'Calendar', icon: 'calendar', href: go('calendar') },
      { id: 'board', label: 'Board', icon: 'board', href: go('board') },
      { id: 'files', label: 'Files', icon: 'folder', href: go('files') },
      { id: 'notifications', label: 'Notifications', icon: 'bell', href: go('notifications') },
    ],
  },
  {
    label: 'Workspace',
    items: [
      { id: 'start', label: 'First steps', icon: 'flag', href: go('start') },
      { id: 'people', label: 'People', icon: 'users', href: go('people') },
      { id: 'settings', label: 'Settings', icon: 'gear', href: go('settings') },
    ],
  },
];
