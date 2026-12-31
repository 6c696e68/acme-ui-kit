import type { ReactNode } from 'react';
import type { IconName } from '../components/Icon';
import { DataBasics } from './pages/DataBasics';
import { DataCharts } from './pages/DataCharts';
import { DataMedia } from './pages/DataMedia';
import { DataReading } from './pages/DataReading';
import { DataRich } from './pages/DataRich';
import { DataTables } from './pages/DataTables';
import { Dialogs } from './pages/Dialogs';
import { Feedback } from './pages/Feedback';
import { Foundations } from './pages/Foundations';
import { FormsActions } from './pages/FormsActions';
import { FormsButtons } from './pages/FormsButtons';
import { FormsChoices } from './pages/FormsChoices';
import { FormsInputs } from './pages/FormsInputs';
import { FormsDates } from './pages/FormsDates';
import { FormsExamples } from './pages/FormsExamples';
import { FormsMore } from './pages/FormsMore';
import { FormsSelects } from './pages/FormsSelects';
import { Navigation } from './pages/Navigation';
import { Overlays } from './pages/Overlays';
import { Panels } from './pages/Panels';
import { SiteBlocks } from './pages/SiteBlocks';
import { SiteMore } from './pages/SiteMore';
import { SiteShop } from './pages/SiteShop';
import { DashboardDemo, OrderDemo, OrdersDemo, PeopleDemo, ReportsDemo } from './pages/TemplatesAdmin';
import { BoardDemo, CalendarDemo, FilesDemo, InboxDemo, NotificationsDemo, StartDemo } from './pages/TemplatesApp';
import { ArticleDemo, BlogDemo, LandingDemo, PricingDemo } from './pages/TemplatesSite';
import { ForbiddenDemo, ForgotDemo, LoginDemo, MaintenanceDemo, NewPasswordDemo, NotFoundDemo, OtpDemo, RegisterDemo, ServerErrorDemo, SettingsDemo } from './pages/TemplatesAccount';

export type Route = {
  path: string;
  title: string;
  /** One line for the start page and the command palette. */
  note: string;
  icon: IconName;
  element: ReactNode;
  /** A page template: shown without the docs chrome. */
  fullscreen?: boolean;
};

export type RouteGroup = { title: string; routes: Route[] };

/** Every page of the docs site, in sidebar order. To add a page, add one entry to its group. */
export const routeGroups: RouteGroup[] = [
  {
    title: 'Foundations',
    routes: [{ path: '/foundations', title: 'Tokens and icons', note: 'Colours, type, radius, elevation, motion, layers, icons.', icon: 'palette', element: <Foundations /> }],
  },
  {
    title: 'Forms',
    routes: [
      { path: '/forms/examples', title: 'Complete forms', note: 'Sign in, register, profile, checkout, product, step by step, filters.', icon: 'compose', element: <FormsExamples /> },
      { path: '/forms/buttons', title: 'Buttons', note: 'Variants, sizes, icons, loading, groups.', icon: 'bolt', element: <FormsButtons /> },
      { path: '/forms/inputs', title: 'Text inputs', note: 'Fields, text, password, search, number, textarea, form layout.', icon: 'keyboard', element: <FormsInputs /> },
      { path: '/forms/choices', title: 'Choices', note: 'Checkbox, radio, switch, choice cards, segmented control.', icon: 'check-circle', element: <FormsChoices /> },
      { path: '/forms/selects', title: 'Selects', note: 'Select, native select, combobox, tag input.', icon: 'list', element: <FormsSelects /> },
      { path: '/forms/more', title: 'Sliders and codes', note: 'Slider, range, rating, one-time code, colour swatches.', icon: 'gauge', element: <FormsMore /> },
      { path: '/forms/dates', title: 'Dates and files', note: 'Calendar, date and range pickers, time, file upload.', icon: 'calendar', element: <FormsDates /> },
      { path: '/forms/actions', title: 'Toolbars and toggles', note: 'Toolbar, split button, toggles, inline edit.', icon: 'tool', element: <FormsActions /> },
    ],
  },
  {
    title: 'Data',
    routes: [
      { path: '/data/basics', title: 'Cards, lists and labels', note: 'Badge, tag, avatar, card, stat tile, list, facts.', icon: 'card', element: <DataBasics /> },
      { path: '/data/tables', title: 'Tables', note: 'Sorting, selection, pages, loading, empty, error.', icon: 'grid', element: <DataTables /> },
      { path: '/data/charts', title: 'Charts', note: 'Line, bar, donut, ranking, sparkline.', icon: 'chart', element: <DataCharts /> },
      { path: '/data/rich', title: 'Boards and conversations', note: 'Board, month, timeline, tree, code, terminal, chat, comments.', icon: 'board', element: <DataRich /> },
      { path: '/data/media', title: 'Pictures', note: 'Carousel, gallery, media, marquee, logo cloud.', icon: 'image', element: <DataMedia /> },
      { path: '/data/reading', title: 'Reading', note: 'Prose, quotations, search marks, shortened text, outline.', icon: 'bookmark', element: <DataReading /> },
      { path: '/feedback', title: 'Feedback', note: 'Alert, banner, progress, meter, skeleton, empty state.', icon: 'bell', element: <Feedback /> },
    ],
  },
  {
    title: 'Overlays',
    routes: [
      { path: '/overlays', title: 'Popovers and menus', note: 'Popover, menu, context menu, tooltip.', icon: 'layers', element: <Overlays /> },
      { path: '/overlays/dialogs', title: 'Dialogs and toasts', note: 'Dialog, confirm, drawer, sheet, command palette, toast.', icon: 'window', element: <Dialogs /> },
      { path: '/overlays/guides', title: 'Panels and guides', note: 'Hover card, scroll area, splitter, tour.', icon: 'sidebar', element: <Panels /> },
    ],
  },
  {
    title: 'Navigation',
    routes: [{ path: '/navigation', title: 'Tabs and pages', note: 'Tabs, accordion, breadcrumb, pagination, steps.', icon: 'compose', element: <Navigation /> }],
  },
  {
    title: 'Website',
    routes: [
      { path: '/site/blocks', title: 'Blocks', note: 'Head, hero, features, proof, prices, questions, foot.', icon: 'apps', element: <SiteBlocks /> },
      { path: '/site/shop', title: 'Shop blocks', note: 'Prices, product cards, countdowns.', icon: 'box', element: <SiteShop /> },
      { path: '/site/more', title: 'More blocks', note: 'Bento grid, comparison, contact, device frame, team.', icon: 'grid', element: <SiteMore /> },
      { path: '/templates/landing', title: 'Landing page', note: 'A whole start page made of the blocks.', icon: 'home', element: <LandingDemo />, fullscreen: true },
      { path: '/templates/pricing', title: 'Pricing page', note: 'Plans, comparison, questions.', icon: 'tag', element: <PricingDemo />, fullscreen: true },
      { path: '/templates/blog', title: 'Blog', note: 'Articles by topic.', icon: 'doc', element: <BlogDemo />, fullscreen: true },
      { path: '/templates/article', title: 'Article', note: 'One article, with what to read next.', icon: 'bookmark', element: <ArticleDemo />, fullscreen: true },
    ],
  },
  {
    title: 'Admin pages',
    routes: [
      { path: '/templates/dashboard', title: 'Dashboard', note: 'Figures beside the period before, and what waits.', icon: 'gauge', element: <DashboardDemo />, fullscreen: true },
      { path: '/templates/orders', title: 'Orders', note: 'Filter, search, mark many at once.', icon: 'cart', element: <OrdersDemo />, fullscreen: true },
      { path: '/templates/order', title: 'Order', note: 'Items, sums, progress, refund.', icon: 'receipt', element: <OrderDemo />, fullscreen: true },
      { path: '/templates/reports', title: 'Reports', note: 'Sales of a period, by category and product.', icon: 'chart', element: <ReportsDemo />, fullscreen: true },
      { path: '/templates/people', title: 'People', note: 'Members, roles, invitations.', icon: 'users', element: <PeopleDemo />, fullscreen: true },
    ],
  },
  {
    title: 'App pages',
    routes: [
      { path: '/templates/start', title: 'First steps', note: 'What to do in a new workspace.', icon: 'flag', element: <StartDemo />, fullscreen: true },
      { path: '/templates/inbox', title: 'Inbox', note: 'Conversations and the open one.', icon: 'chat', element: <InboxDemo />, fullscreen: true },
      { path: '/templates/calendar', title: 'Calendar', note: 'A month, a day, several calendars.', icon: 'calendar', element: <CalendarDemo />, fullscreen: true },
      { path: '/templates/board', title: 'Board', note: 'Cards in columns, moved by hand or key.', icon: 'board', element: <BoardDemo />, fullscreen: true },
      { path: '/templates/files', title: 'Files', note: 'Folders, upload, details.', icon: 'folder', element: <FilesDemo />, fullscreen: true },
      { path: '/templates/notifications', title: 'Notifications', note: 'What happened, today first.', icon: 'bell', element: <NotificationsDemo />, fullscreen: true },
    ],
  },
  {
    title: 'Account pages',
    routes: [
      { path: '/templates/login', title: 'Sign in', note: 'Email and password, or a passkey.', icon: 'lock', element: <LoginDemo />, fullscreen: true },
      { path: '/templates/register', title: 'Create an account', note: 'Name, email, new password, terms.', icon: 'user-plus', element: <RegisterDemo />, fullscreen: true },
      { path: '/templates/forgot', title: 'Forgot the password', note: 'Asks for the email, then says where to look.', icon: 'mail', element: <ForgotDemo />, fullscreen: true },
      { path: '/templates/new-password', title: 'New password', note: 'The page behind the link in the mail.', icon: 'key', element: <NewPasswordDemo />, fullscreen: true },
      { path: '/templates/code', title: 'One-time code', note: 'Six digits, sent again after a while.', icon: 'shield', element: <OtpDemo />, fullscreen: true },
      { path: '/templates/settings', title: 'Settings', note: 'Profile, security, notifications, API keys, billing.', icon: 'gear', element: <SettingsDemo />, fullscreen: true },
    ],
  },
  {
    title: 'Error pages',
    routes: [
      { path: '/templates/not-found', title: 'Not found', note: '404.', icon: 'search', element: <NotFoundDemo />, fullscreen: true },
      { path: '/templates/forbidden', title: 'No access', note: '403.', icon: 'close-circle', element: <ForbiddenDemo />, fullscreen: true },
      { path: '/templates/server-error', title: 'Server error', note: '500.', icon: 'alert', element: <ServerErrorDemo />, fullscreen: true },
      { path: '/templates/maintenance', title: 'Maintenance', note: 'Closed for a while.', icon: 'tool', element: <MaintenanceDemo />, fullscreen: true },
    ],
  },
];
import { appendExamples } from './exampleRoutes'; appendExamples(routeGroups);

export const routes: Route[] = routeGroups.flatMap((group) => group.routes);

export const findRoute = (path: string): Route | undefined => routes.find((route) => route.path === path);
