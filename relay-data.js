// Content of the Relay window. relay.js draws all of it; to change the demo, edit this file only.
//
// nav      the sidebar, top to bottom: { page } is a link to a page, { group } a small heading.
// chapters the page that each chapter of the story opens, in chapter order (same order as the hero titles).
// pages    one entry per page:
//            label, icon     sidebar label and sprite icon (the "i-" symbols of index.html, without the prefix)
//            note            the line under the page title
//            hero            the home page shows a status card instead of a title: { name, badge, button, tip }
//            tabs, tab       a row of tabs under the title and the index of the chosen one
//            blocks          groups of rows: { title, rows, footer, terminal, notes }
//            demo            what the page plays while it is open: { play: '<name in relay.js>', ...its timings in ms }
// A row is  { icon, label, note }  or  { icon, code, note }  plus any of the controls below, drawn in this order:
//   meter: 'key'        a bar and a percentage, read from start.meters
//   value: 'text'       plain value            masked: true     a hidden value
//   count: 'key'        a number that rolls up, read from start
//   cycle: [texts]      values shown in turn
//   key: '⌥'            a keyboard key         button: 'text'   a small button (primary: true makes it dark)
//   link: { idle, busy, done }                 a button that goes through three states
//   choice: 'key', options: [texts]            a segmented control; the chosen index is in choices
//   toggle: 'key'       a switch; on when the key is listed in toggles
//   check: true         a tick                 chevron: true    an arrow       open: true   an arrow that points up
//   go: 'page'          the row opens that page          flash: true   the row lights up during the page's demo
window.ACME_RELAY = {
  name: 'Relay',
  search: 'Search',
  status: { title: 'Running', note: 'Linked to Acme' },

  nav: [
    { page: 'home' },
    { page: 'voice' },
    { group: 'Assistant' },
    { page: 'model' },
    { page: 'workspace' },
    { page: 'extensions' },
    { page: 'memory' },
    { group: 'Access' },
    { page: 'acme' },
    { page: 'mac' },
    { page: 'keys' },
  ],

  chapters: ['home', 'voice', 'model', 'workspace', 'extensions', 'acme'],

  // Switches that are on, the chosen option of each segmented control, and the numbers the demos start from.
  toggles: ['login', 'anywhere', 'tidy', 'coder', 'builds', 'apps', 'tools', 'use', 'effort', 'learn', 'notify', 'volume', 'reminder', 'calendar'],
  choices: { side: 1, list: 0, read: 0, send: 1, remove: 1 },
  start: { tasks: 121, meters: { processor: 6, memory: 55, storage: 68 } },

  pages: {
    home: {
      label: 'Home',
      icon: 'home',
      hero: { name: 'Relay', badge: 'Running', button: 'Pause', tip: 'Tasks run in a sealed workspace. Keys stay in the keychain of this Mac.' },
      blocks: [
        {
          title: 'Status',
          rows: [
            { icon: 'mark', label: 'Acme', value: 'Linked', chevron: true, go: 'acme' },
            { icon: 'chip', label: 'Team plan', value: 'Signed in', chevron: true, go: 'model' },
            { icon: 'gauge', label: 'Tasks today', count: 'tasks', chevron: true },
            { icon: 'plug', label: 'Extensions', value: '6 switched on', chevron: true, go: 'extensions' },
          ],
        },
        {
          title: 'General',
          rows: [
            { icon: 'power', label: 'Open at login', note: 'Starts with your Mac and waits in the menu bar', toggle: 'login' },
            { icon: 'sun', label: 'Keep this Mac awake', note: 'No idle sleep during a task. The display may dim', toggle: 'awake' },
          ],
        },
      ],
      demo: { play: 'count', key: 'tasks', every: 3600 },
    },

    voice: {
      label: 'Voice',
      icon: 'wave',
      note: 'Hold a key in any app, say it out loud, and the words appear at your cursor.',
      blocks: [
        { rows: [{ icon: 'wave', label: 'Type by voice', note: 'Works in every app while the key is down', toggle: 'anywhere' }] },
        {
          title: 'Key',
          rows: [
            { icon: 'keyboard', label: 'Key', note: 'Hold to talk, tap twice to keep listening', key: '⌥', button: 'Change' },
            { icon: 'sides', label: 'Side', note: 'Which ⌥ key starts listening', choice: 'side', options: ['Left', 'Either', 'Right'] },
          ],
        },
        {
          title: 'When you stop',
          rows: [{ icon: 'wand', label: 'Tidy the text', note: 'Fixes punctuation and slips of the tongue. Your wording stays', toggle: 'tidy' }],
        },
      ],
      demo: {
        play: 'dictate',
        key: '⌥',
        spoken: 'Tell Mira the draft is ready on Tuesday, no, on Thursday, and ask her to bring the charts',
        tidied: 'Tell Mira the draft is ready on Thursday and ask her to bring the charts.',
        listening: 'Listening',
        tidying: 'Tidying up',
        start: 700,        // before the first word
        word: 150,         // per word, plus up to two swings
        swing: 55,
        tidy: 900,         // the sweep over the text
        hold: 2800,        // the tidy text stays, then it starts over
      },
    },

    model: {
      label: 'Model',
      icon: 'chip',
      note: 'The model Relay thinks with, and how hard it works.',
      blocks: [
        {
          title: 'Accounts',
          rows: [
            { icon: 'chat', label: 'Team plan', note: 'In use · no key required', check: true },
            { icon: 'spark', label: 'Studio account', note: 'Key kept in the keychain' },
            { icon: 'plus', label: 'Add an account', note: 'Hosted providers, or a model on this Mac…' },
          ],
        },
        {
          title: 'Model',
          rows: [
            { icon: 'spark', label: 'Model', cycle: ['Best available', 'Large', 'Fast', 'Local · on this Mac'], chevron: true },
            { icon: 'bolt', label: 'Match the effort', note: 'A quick model for small asks, the full one for long jobs', toggle: 'effort' },
          ],
        },
      ],
      demo: { play: 'cycle', every: 1900 },
    },

    workspace: {
      label: 'Workspace',
      icon: 'screen',
      note: 'Relay’s own sealed machine. Watch it work, step in, or add tools.',
      tabs: ['Overview', 'Screen', 'Activity'],
      blocks: [
        {
          title: 'Usage',
          rows: [
            { icon: 'chip', label: 'Processor', note: '2 cores', meter: 'processor' },
            { icon: 'layers', label: 'Memory', note: 'of 4 GB', meter: 'memory' },
            { icon: 'folder', label: 'Storage', note: '10.9 of 16 GB', meter: 'storage' },
          ],
        },
        {
          rows: [{ icon: 'terminal', label: 'Step in', note: 'Relay’s shell, in ~/jobs', open: true }],
          terminal: true,
        },
      ],
      demo: {
        play: 'terminal',
        // [folder, text]: a line with a folder is a command, a line without one is its answer.
        lines: [
          ['~/jobs', 'git clone acme/tide-chart'],
          ['', 'Cloning into \'tide-chart\'… done'],
          ['~/jobs', 'cd tide-chart && make test'],
          ['', '✓ 36 checks passed in 2.4s'],
          ['~/jobs/tide-chart', 'git push origin fix-hourly-view'],
          ['', 'Branch fix-hourly-view is ready for review'],
        ],
        shown: 5,                     // lines kept on screen
        start: 500,
        command: 1300,                // after a command
        answer: 700,                  // after its answer
        hold: 3200,                   // at the end, then it starts over
        // The usage bars drift inside `idle` by up to `step` (lean above .5 pulls down);
        // a meter with `busy` jumps into that range while `busyAt` lines are out (the tests are running).
        usage: {
          every: 1300,
          busyAt: 3,
          meters: {
            processor: { idle: [3, 24], step: 8, lean: .55, busy: [70, 92] },
            memory: { idle: [51, 64], step: 4, lean: .5 },
          },
        },
      },
    },

    extensions: {
      label: 'Extensions',
      icon: 'plug',
      note: 'New skills for Relay. Or ask it in an Acme chat to link one for you.',
      tabs: ['For you', 'Apps · 3', 'Services · 2', 'Add-ons · 4'],
      tab: 1,
      blocks: [
        {
          rows: [
            { icon: 'code', label: 'Code helper', note: 'Works in your projects and reports back', toggle: 'coder' },
            { icon: 'tool', label: 'Builds and tests', note: 'Compilers, test runs and shell commands', toggle: 'builds' },
          ],
        },
        {
          title: 'On this Mac',
          rows: [
            { icon: 'apps', label: 'Mac apps', note: 'Linked', toggle: 'apps' },
            { icon: 'tool', label: 'Developer tools', note: 'Linked', toggle: 'tools' },
          ],
        },
        {
          title: 'Online',
          rows: [
            { icon: 'doc', label: 'Notebook', note: 'Pages and tables', link: { idle: 'Link', busy: 'Linking…', done: 'Linked' } },
            { icon: 'board', label: 'Tracker', note: 'Issues, boards and sprints', button: 'Link', primary: true },
          ],
        },
      ],
      demo: { play: 'link', busy: 1300, done: 2900, again: 7200 },
    },

    memory: {
      label: 'Memory',
      icon: 'layers',
      note: 'What Relay remembers about you. Edit or forget any of it.',
      blocks: [
        { rows: [{ icon: 'layers', label: 'Remember new things', note: 'Notes it picks up while you work', toggle: 'learn' }] },
        {
          title: 'Notes',
          notes: {
            items: [
              'Builds the Tide Chart app in ~/Projects',
              'The studio stand-up is on Mondays at 9',
              'Wants short answers before noon',
              'Mira signs off the release builds',
            ],
            learned: 'Prefers the dark theme after sunset',   // arrives during the demo
            button: 'Forget',
            tag: 'New',
          },
        },
      ],
      demo: { play: 'learn', after: 1400 },
    },

    acme: {
      label: 'Acme',
      icon: 'mark',
      note: 'What Relay may do in Acme for macOS, and what it has done.',
      tabs: ['Permissions', 'History'],
      blocks: [
        {
          footer: 'Private chats and sign-in codes are always off limits.',
          rows: [
            { icon: 'mark', label: 'Let Relay use Acme', note: 'Read chats, send messages and more, within the rules below', toggle: 'use' },
            { icon: 'lock', label: 'Full access', note: 'Sends without asking. Still asks before it deletes.', toggle: 'full' },
          ],
        },
        {
          title: 'Actions',
          rows: [
            { label: 'List chats', choice: 'list', options: ['Allow', 'Ask', 'Never'] },
            { label: 'Read messages', choice: 'read', options: ['Allow', 'Ask', 'Never'] },
            { label: 'Send messages', choice: 'send', options: ['Allow', 'Ask', 'Never'], flash: true },
            { label: 'Delete messages', choice: 'remove', options: ['Allow', 'Ask', 'Never'] },
          ],
        },
      ],
      demo: {
        play: 'ask',
        sheet: {
          icon: 'mark',
          title: 'Relay wants to send a message',
          to: 'To Studio Crew',
          text: 'Thanks, Mira! The draft is in. Let’s go over it on Thursday.',
          deny: 'Don’t Allow',
          allow: 'Allow',
        },
        show: 1100,        // the sheet drops in and the matching row lights up
        press: 3000,       // Allow is pressed
        hide: 3350,
        settle: 4200,      // the row goes dark again
        again: 7400,
      },
    },

    mac: {
      label: 'This Mac',
      icon: 'window',
      note: 'Actions Relay may take on this Mac, and when it last did.',
      blocks: [
        {
          title: 'Approved actions',
          rows: [
            { icon: 'bell', label: 'Show a notification', note: 'Used 4 minutes ago', toggle: 'notify' },
            { icon: 'speaker', label: 'Set the volume', note: 'Used yesterday', toggle: 'volume' },
            { icon: 'check', label: 'Add a reminder', note: 'Used today at 8:40', toggle: 'reminder' },
            { icon: 'calendar', label: 'Read today’s calendar', note: 'Used this morning', toggle: 'calendar' },
            { icon: 'link', label: 'Open a link', note: 'Never used', toggle: 'links' },
          ],
        },
      ],
    },

    keys: {
      label: 'Keys',
      icon: 'key',
      note: 'Keys Relay asked for by name. They reach its workspace, never the chat.',
      blocks: [
        {
          title: 'Requested',
          rows: [{ icon: 'key', code: 'PALETTE_TOKEN', note: 'For the colour review add-on · just now', button: 'Add', primary: true, flash: true }],
        },
        {
          title: 'Saved',
          footer: 'Kept in the keychain of this Mac and removed from everything the model sees.',
          rows: [
            { icon: 'key', code: 'TIDE_API_KEY', note: 'Tide widget · used today', masked: true },
            { icon: 'key', code: 'REPO_TOKEN', note: 'Code reviews · used today', masked: true },
            { icon: 'key', code: 'NOTEBOOK_TOKEN', note: 'Notebook pages · used yesterday', masked: true },
          ],
        },
      ],
      demo: { play: 'flash', every: 1600 },
    },
  },
};
