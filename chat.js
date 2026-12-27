// The demo app window. Draws the chats of data.js into the skeleton of index.html and makes them work:
// switching chats, scrolling a history, unread counters, sending, the emoji panel, search, and the small
// actions inside messages (reactions, polls, to-do lists, players, downloads, the message menu).
// app.js tells it which chat to open and whether the chat has the screen, through window.AcmeProducts.acme.
(() => {
  'use strict';

  const demo = window.ACME_DEMO;
  const win = document.getElementById('win');
  if (!demo || !win) return;

  const { owner, people, chats } = demo;
  const byId = (id) => document.getElementById(id);
  const chat = byId('chat');
  const msgs = byId('msgs');
  const list = byId('list');
  const input = byId('input');
  const act = byId('act');
  const down = byId('down');
  const downCount = byId('down-count');
  const cue = byId('cue');
  const menu = byId('menu');
  const rbar = byId('rbar');
  const find = byId('find');
  const fbox = byId('fbox');
  const panel = byId('panel');
  const panelGrid = byId('panel-grid');
  const emo = byId('emo');
  const status = byId('hstat');

  const SVG = 'http://www.w3.org/2000/svg';
  const ROW_HEIGHT = 70;       // px, one row of the chat list
  const ROW_INSET = 3;         // px, the selection sits this far inside its row
  const NEAR_END = 40;         // px from the newest message that still counts as the end of a history
  const REPLY_DELAY = 1500;    // ms the other side "types" before it answers
  const PULL_WHEEL = 900;      // px of wheel travel past the end of a history that opens the neighbouring chat
  const PULL_TOUCH = 340;      // px of finger travel past the end of a history that opens the neighbouring chat
  const PULL_REST = 600;       // ms without input after which an unfinished pull lets go
  const PULL_LIMIT = 1600;     // ms after which a pull that opened a chat gives the input back, whatever happened
  const GESTURE_GAP = 300;     // ms without a wheel event that ends one wheel gesture
  const COAST_TIME = 325;      // ms, how fast a flicked history slows down
  const PRESS_DELAY = 480;     // ms a finger rests on a message before its menu opens
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover)');
  const me = { name: owner, tone: 5 };

  // ----- Building blocks -----

  const el = (tag, className, ...kids) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.append(...kids.flat(2).filter((kid) => kid != null && kid !== false && kid !== ''));
    return node;
  };
  const button = (className, label, ...kids) => {
    const node = el('button', className, ...kids);
    node.type = 'button';
    if (label) node.setAttribute('aria-label', label);
    return node;
  };
  const shape = (tag, attributes, ...kids) => {
    const node = document.createElementNS(SVG, tag);
    Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
    node.append(...kids);
    return node;
  };
  const icon = (symbol, className = '') => shape('svg', { class: `ic tg ${className}`.trim(), 'aria-hidden': 'true' }, shape('use', { href: `#i-${symbol}` }));
  const ring = (size, radius) => shape('svg', { class: 'rp', viewBox: `0 0 ${size} ${size}`, 'aria-hidden': 'true' },
    shape('circle', { cx: size / 2, cy: size / 2, r: radius, pathLength: 100 }));
  const picture = (src, className, width, height) => {
    const node = el('img', className);
    node.dataset.src = src;   // loaded when its chat is first opened
    node.alt = '';
    node.draggable = false;
    if (width) node.style.width = `${width}px`;
    if (height) node.style.height = `${height}px`;
    return node;
  };
  const anchor = (label, className = 'lnk') => {
    const node = el('a', className, label);
    node.href = '#';
    return node;
  };
  const initials = (name) => name.split(' ').slice(0, 2).map((word) => word[0]).join('');
  const avatar = (person, className) => el('i', `p p-person tone-${person.tone} ${className}`, initials(person.name));
  const clock = (seconds) => {
    const whole = Math.max(0, Math.round(seconds));
    const pad = (value) => String(value).padStart(2, '0');
    const minutes = Math.floor(whole / 60);
    return minutes < 60 ? `${minutes}:${pad(whole % 60)}` : `${Math.floor(minutes / 60)}:${pad(minutes % 60)}:${pad(whole % 60)}`;
  };
  const now = () => new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

  // ----- Text -----

  const EMOJI = /\p{Extended_Pictographic}(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}]|\u200D\p{Extended_Pictographic}\uFE0F?)*/gu;
  const MARKUP = /\*\*(.+?)\*\*|__(.+?)__|\+\+(.+?)\+\+|~~(.+?)~~|`(.+?)`|\|\|(.+?)\|\||\[(.+?)\]\(.+?\)/g;
  const TAGS = ['b', 'i', 'u', 's'];

  // Splits text on a pattern: plain stretches go through `rest`, every match through `hit`.
  const pieces = (text, pattern, rest, hit) => {
    const out = [];
    let from = 0;
    for (const match of text.matchAll(pattern)) {
      if (match.index > from) out.push(rest(text.slice(from, match.index)));
      out.push(hit(match));
      from = match.index + match[0].length;
    }
    if (from < text.length) out.push(rest(text.slice(from)));
    return out.flat();
  };
  const plain = (text) => pieces(text, EMOJI, (part) => part, (match) => el('span', 'e', match[0]));
  const spoiler = (text) => {
    const node = el('span', 'spo', text);
    node.tabIndex = 0;
    node.setAttribute('role', 'button');
    node.setAttribute('aria-label', 'Hidden text, press to show');
    return node;
  };
  const rich = (text) => pieces(text, MARKUP, plain, (match) => {
    const tag = TAGS.findIndex((name, index) => match[index + 1] !== undefined);
    if (tag >= 0) return el(TAGS[tag], '', plain(match[tag + 1]));
    if (match[5] !== undefined) return el('code', 'mo', match[5]);
    if (match[6] !== undefined) return spoiler(match[6]);
    return anchor(match[7]);
  });
  const unmarked = (text) => text.replace(MARKUP, (...match) => match.slice(1, 8).find((part) => part !== undefined));
  const highlight = (code) => pieces(code, /\{([ibu]):(.+?)\}/g, (part) => part, (match) => el(match[1], '', match[2]));

  // ----- Parts shared by several kinds of message -----

  const ticks = () => el('span', 'ticks', icon('check', 'i-c1 a'), icon('check', 'i-c2 b'));
  const meta = (item) => el('span', 't', item.t, item.o ? ticks() : null);
  const sender = (item) => item.by && el('span', `nm2 ink-${people[item.by].tone}`, people[item.by].name);
  const forwarded = (item) => item.fwd && el('div', 'fwd', 'Forwarded from ', el('b', '', item.fwd));
  const quoted = (item) => item.reply && el('div', 'qf', el('b', '', item.reply.name), el('span', '', plain(item.reply.x)));
  const reactions = (item) => item.rx && el('div', 'rxs', item.rx.map(([emoji, amount, mine]) =>
    button(mine ? 'rx me' : 'rx', '', el('span', 're', emoji), el('span', 'rn', String(amount)))));
  const bubble = (item, kind, ...kids) => el('div', ['m', kind, item.o && 'o'].filter(Boolean).join(' '), ...kids);
  const player = (label) => button('vb', label, icon('play', 'i-vplay pl'), icon('pause', 'i-vpause pa'));
  const waveform = (seed) => {
    let d = '';
    for (let bar = 0; bar < 40; bar += 1) {
      const half = .6 + ((Math.sin(seed + bar * 1.7) + Math.sin(seed * 3 + bar * .61)) / 2 + 1) * 2.1;
      d += `M${(2 + bar * 3.95).toFixed(1)} ${(6 - half).toFixed(1)}v${(half * 2).toFixed(1)}`;
    }
    return shape('svg', { viewBox: '0 0 158 12', width: 158, height: 12, 'aria-hidden': 'true' }, shape('path', { d }));
  };

  const tally = (poll, choice) => {
    const options = [...poll.querySelectorAll('.po')];
    const votes = options.map((option) => +option.dataset.votes);
    const total = votes.reduce((sum, value) => sum + value, 0);
    const most = Math.max(...votes, 1);
    poll.querySelector('.pf').textContent = `${total.toLocaleString('en-US')} ${total === 1 ? 'vote' : 'votes'}`;
    if (choice == null) return;
    options.forEach((option, index) => {
      option.classList.toggle('me', index === choice);
      option.classList.toggle('ok', index === +poll.dataset.right);
      option.querySelector('.pp').textContent = `${Math.round((votes[index] / total) * 100)}%`;
      option.style.setProperty('--_poll-share', `${(votes[index] / most) * 100}%`);
      option.style.setProperty('--_poll-delay', `${index * 60}ms`);
    });
    poll.classList.add('voted');
  };
  const countDone = (todo) => {
    const tasks = todo.querySelectorAll('.ti');
    todo.querySelector('.pf').textContent = `${todo.querySelectorAll('.ti.on').length} of ${tasks.length} completed`;
  };

  // ----- Kinds of message: each returns the element for one item of data.js -----

  const kinds = {
    text: (item) => bubble(item, item.wide && 'w', sender(item), forwarded(item), quoted(item), el('span', 'bt', rich(item.x)), meta(item), reactions(item)),

    card: (item) => {
      const node = bubble(item, 'clink blog-card', button('blog-visual', item.title, picture(item.img, 'blog-preview')), el('b', 'blog-title', item.title),
        el('span', 'bt blog-caption', item.caption, el('br'), anchor(item.source, 'blog-source')), meta(item));
      if (item.ratio) node.style.setProperty('--_card-ratio', item.ratio);
      return node;
    },

    album: (item) => bubble(item, 'calb hascap', el('div', 'ag', item.imgs.map((src) => picture(src))), el('span', 'bt cap', rich(item.cap)), meta(item), reactions(item)),

    link: (item) => {
      const preview = el('a', 'wp2', el('b', 'ws', item.site), el('b', 'wt', item.title), el('div', 'wd', item.desc),
        item.img && picture(item.img, 'wi2'), item.instant && el('span', 'iv', icon('instant', 'i-ivi'), item.instant));
      preview.href = '#';
      return bubble(item, 'clink', sender(item), el('span', 'bt', anchor(item.url)), preview, meta(item));
    },

    gift: (item) => el('div', 'svc gift', el('span', 'gl', item.label),
      el('div', 'gc', el('span', 'sticker', item.emoji), el('b', '', item.title), el('span', '', item.note), button('gb', '', item.button))),

    voice: (item) => {
      const node = bubble(item, item.unheard ? 'cvoice un' : 'cvoice', sender(item), player('Play voice message'),
        el('div', 'wf', waveform(item.dur), el('div', 'wp', waveform(item.dur))), el('span', 'vd', clock(item.dur)), meta(item), item.unheard && el('i', 'vu'));
      node.dataset.seconds = item.dur;
      return node;
    },

    music: (item) => {
      const node = bubble(item, 'cmus', player(`Play ${item.title}`), el('b', '', item.title), el('span', 'vd', clock(item.dur)), meta(item));
      node.dataset.seconds = item.dur;
      return node;
    },

    photo: (item) => bubble(item, item.cap ? 'cphoto hascap' : 'cphoto', picture(item.img, '', item.w, item.h),
      item.video && el('span', 'tpill vp', item.video), item.play && el('div', 'plb', icon('play', 'i-vplay')),
      item.cap ? [el('span', 'bt cap', rich(item.cap)), meta(item)] : el('span', 'tpill vt', item.t, item.o ? ticks() : null), reactions(item)),

    contact: (item) => bubble(item, 'ccon', avatar(people[item.who], 'ca'), el('b', '', people[item.who].name), el('span', 'cph', item.phone),
      button('cb', '', item.button), meta(item)),

    file: (item) => {
      const node = bubble(item, ['cfile', item.remote && 'rem', item.live && 'live'].filter(Boolean).join(' '),
        button('fb', item.remote ? `Download ${item.name}` : item.name, icon('doc', 'i-fdoc fi'), icon('arrow-down', 'i-farrow fa'), icon('close', 'i-fx fx2'), ring(36, 16)),
        sender(item), el('b', '', item.name), el('span', 'fs', item.size), meta(item), reactions(item));
      node.dataset.size = item.size;
      return node;
    },

    svc: (item) => el('div', 'svc', rich(item.x)),

    note: (item) => el('div', 'svc card', el('b', '', item.title), item.lines.map((line) => el('span', '', line))),

    sticker: (item) => (item.by
      ? el('div', 'bare stk2', el('span', 'sticker', item.emoji), avatar(people[item.by], 'sa'), el('span', 'tml', item.t))
      : el('div', item.o ? 'bare stk3 o' : 'bare stk3', el('span', 'sticker', item.emoji), el('span', 'tpill st', item.t))),

    bigemoji: (item) => el('div', 'bare bige', el('span', '', item.emoji), el('span', 'tpill st', item.t)),

    dice: (item) => el('div', 'bare dic', el('span', 'sticker', item.emoji), el('span', 'tpill', item.t)),

    media: (item) => bubble(item, 'media', picture(item.img, '', item.w, item.h)),

    round: (item) => {
      const node = el('div', item.o ? 'bare rnd rps o' : 'bare rnd rps', el('div', 'rc', picture(item.img), ring(100, 49), button('rl', 'Play video message')),
        el('span', 'tpill rd', clock(item.dur)), el('span', 'tpill rt', item.t, item.o ? ticks() : null));
      node.dataset.seconds = item.dur;
      return node;
    },

    collage: (item) => el('div', 'cats bare', item.rows.map((row, line) => el('div', line ? 'r b' : 'r a', row.map((src, index) => picture(src, '', item.sizes[line][index]))))),

    call: (item) => bubble(item, 'ccall', icon('phone', 'ci'), el('b', '', item.title),
      el('span', '', shape('svg', { class: 'cdr', viewBox: '0 0 10 10', 'aria-hidden': 'true' }, shape('path', { d: 'M8.5 1.5 2 8m0-5v5h5' })), item.dur), meta(item)),

    replycard: (item) => bubble(item, 'repb', el('div', 'q', el('b', '', item.quote.name), plain(item.quote.x)), el('div', 'tx', plain(item.x), meta(item))),

    venue: (item) => bubble(item, 'mapb venue', sender(item), picture(item.img), el('b', '', item.title), el('small', '', item.address), meta(item)),

    map: (item) => bubble(item, 'mapb', picture(item.img), el('b', '', item.title), el('small', '', item.address), el('i')),

    poll: (item) => {
      const node = bubble(item, 'cpoll', sender(item), el('span', 'q2', plain(item.q)), el('small', 'pk2', item.kind),
        item.options.map(([label, votes]) => {
          const option = button('po', '', el('span', 'pc'), el('span', 'pp'), el('span', 'pl2', label), el('i', 'pb'));
          option.dataset.votes = votes;
          return option;
        }), el('span', 'pf'), meta(item));
      if (item.right != null) node.dataset.right = item.right;
      tally(node, item.voted);
      return node;
    },

    todo: (item) => {
      const node = bubble(item, 'ctodo', sender(item), el('span', 'tt', el('b', '', item.title)), el('small', 'pk2', item.kind),
        item.items.map(([label, doneBy]) => button(doneBy ? 'ti on' : 'ti', '', el('span', 'tc'), el('span', 'tl', label), doneBy && avatar(people[doneBy], 'tb2'))),
        el('span', 'pf'), meta(item));
      countDone(node);
      return node;
    },

    quote: (item) => bubble(item, 'cquote', el('blockquote', 'bq', item.quote, icon('quote', 'i-quote')), el('span', 'bt', rich(item.x)), meta(item)),

    code: (item) => bubble(item, 'ccode', el('pre', 'cd', el('span', 'cl', item.lang), el('code', '', highlight(item.code))), meta(item)),

    bot: (item) => el('div', 'bwrap', bubble(item, '', el('span', 'nm2', item.name), el('span', 'bt', rich(item.x)), meta(item)),
      el('div', 'kb', item.keys.map((row) => el('div', 'kr', row.map((label) => button('kk', '', label)))))),
  };

  const QUIET = new Set(['svc', 'note']);   // service lines are never counted as unread

  // One item as it stands in a history. Incoming items carry data-unread until they have been seen.
  const render = (item) => {
    const kind = item.k || 'text';
    let node = kinds[kind](item);
    if (kind !== 'text' && node.classList.contains('m')) node.classList.add('rich');
    if (item.by && node.classList.contains('m')) node = el('div', 'gr', avatar(people[item.by], 'sa'), node);
    if (!item.o && !QUIET.has(kind)) node.dataset.unread = '';
    return node;
  };

  // The words a message is known by in the chat list, the reply bar and the clipboard.
  const gistOf = (item) => (item.x ? unmarked(item.x) : item.name || item.title || item.q || item.cap || 'Message');
  const gist = (node) => {
    const words = node.querySelector('.bt, .q2, .tt, .blog-title, :scope > b');
    if (words) return words.textContent.trim();
    return node.classList.contains('bare') ? 'Sticker' : 'Message';
  };

  // Marks the bubbles that are followed by one of the same side (no tail) and the ones that start a run (name and avatar in plain mode).
  const chain = (scene) => {
    scene.querySelectorAll('.day').forEach((day) => {
      let side = '';
      [...day.children].forEach((node) => {
        const isBubble = node.classList.contains('m');
        const own = node.classList.contains('o');
        const next = node.nextElementSibling;
        const mine = isBubble || node.classList.contains('bare') ? (own ? 'out' : 'in') : '';
        node.classList.toggle('nx', isBubble && !!next && next.classList.contains('m') && next.classList.contains('o') === own);
        node.classList.toggle('lead', isBubble && mine !== side);
        side = mine;
      });
    });
  };

  // ----- Histories and the chat list -----

  const scenes = chats.map((data) => {
    const stack = el('div', 'stackm');
    let divided = false;
    data.days.forEach((day) => {
      const group = el('div', 'day', el('div', day.flat ? 'date flat' : 'date', day.label));
      day.items.forEach((item) => {
        const node = render(item);
        if (!divided && 'unread' in node.dataset) {
          group.append(el('div', 'unr', 'Unread messages'));
          divided = true;
        }
        group.append(node);
      });
      stack.append(group);
    });
    const scene = el('div', 'sc', stack);
    scene.tabIndex = 0;
    scene.setAttribute('role', 'log');
    scene.setAttribute('aria-label', `Messages with ${data.name}`);
    scene.style.setProperty('--message-peer-name', JSON.stringify(data.name));
    const portrait = `--avatar-${data.id}`;
    scene.style.setProperty('--message-peer-avatar', `var(${portrait})`);
    msgs.append(scene);
    chain(scene);
    return scene;
  });
  win.style.setProperty('--message-own-name', JSON.stringify(owner));

  const rows = chats.map((data) => {
    const name = el('span', data.secret ? 'nm sec' : 'nm', data.secret && icon('lock', 'i-secret'), data.name);
    const row = button('row', '', el('div', 'av', el('i', `p p-${data.id}`)), el('div', 't1', name, data.muted && icon('mute', 'i-mute'), el('span', 'tm')),
      el('div', 'pv'), el('span', 'bdg calm'));
    list.append(row);
    return row;
  });

  // The last message of a chat as its row shows it.
  const brief = (index, item) => {
    const row = rows[index];
    row.querySelector('.tm').replaceChildren(...[item.o ? ticks() : null, item.t].filter(Boolean));
    row.querySelector('.pv').replaceChildren(...[item.by && el('b', '', people[item.by].name), item.by && el('br'), ...plain(gistOf(item))].filter(Boolean));
  };
  chats.forEach((data, index) => {
    const items = data.days[data.days.length - 1].items;
    brief(index, [...items].reverse().find((item) => item.t) || items[items.length - 1]);
  });

  byId('stories').append(...people.stories.map((person) => el('span', person.live ? 'lv' : '', avatar(person, ''))));

  // ----- State -----

  let current = -1;
  let replying = null;        // { node, name, text } while the reply bar is open
  let picked = null;          // the message the menu was opened on
  let playing = null;         // the voice message, song or video note that is running
  let syncQueued = false;
  const opened = new Set();   // chats that have been shown once (a chat opens at its first unread message)
  const typing = new Map();   // chat index -> timer of the answer that is on its way
  const turns = chats.map(() => 0);
  const runs = new WeakMap(); // element -> { done, frame } of a progress that is running or paused

  const atEnd = (scene) => -scene.scrollTop <= NEAR_END;
  const glide = () => (calm.matches ? 'auto' : 'smooth');
  const toEnd = (scene) => scene.scrollTo({ top: 0, behavior: glide() });
  const scaleOf = (node) => node.getBoundingClientRect().width / node.offsetWidth || 1;

  // Badges of the rows, the counter on the scroll-down button and the total in the dock.
  const count = () => {
    let waiting = 0;
    rows.forEach((row, index) => {
      const left = scenes[index].querySelectorAll('[data-unread]').length;
      const badge = row.querySelector('.bdg');
      badge.textContent = left;
      badge.hidden = !left;
      badge.classList.toggle('mt', !!chats[index].muted);
      row.querySelector('.pv').classList.toggle('bd', left > 0);
      if (left && !chats[index].muted) waiting += 1;
      if (index !== current) return;
      downCount.textContent = left;
      downCount.hidden = !left;
    });
    byId('total').textContent = waiting || '';
  };

  const showStatus = () => {
    const data = chats[current];
    const busy = typing.has(current);
    const who = data.replyFrom ? `${people[data.replyFrom].name} is typing` : 'typing';
    status.replaceChildren(...(busy ? [el('span', 'tyd', el('em'), el('em'), el('em')), who] : [data.status]));
    status.classList.toggle('live', busy || !!data.live);
  };

  // ----- Progress: voice messages, songs, video notes and downloads -----

  const halt = (node, reset) => {
    const run = runs.get(node);
    if (!run) return;
    cancelAnimationFrame(run.frame);
    if (reset) runs.delete(node);
  };
  const advance = (node, seconds, paint, finish) => {
    const run = runs.get(node) || { done: 0, frame: 0 };
    runs.set(node, run);
    let last = performance.now();
    const step = (time) => {
      run.done = Math.min(1, run.done + (time - last) / (seconds * 1000));
      last = time;
      paint(run.done);
      if (run.done < 1) {
        run.frame = requestAnimationFrame(step);
        return;
      }
      runs.delete(node);
      finish();
    };
    run.frame = requestAnimationFrame(step);
  };

  const pause = (node) => {
    halt(node, false);
    (node.querySelector('.rc') || node).classList.remove('pl');
    if (node.classList.contains('rnd')) node.classList.add('rps');
    if (playing === node) playing = null;
  };
  const play = (node) => {
    const holder = node.querySelector('.rc') || node;
    if (holder.classList.contains('pl')) {
      pause(node);
      return;
    }
    if (playing) pause(playing);
    playing = node;
    holder.classList.add('pl');
    node.classList.remove('un', 'rps');
    const dot = node.querySelector('.vu');
    if (dot) dot.remove();
    const seconds = +node.dataset.seconds;
    const label = node.querySelector('.vd, .rd');
    const song = node.classList.contains('cmus');
    advance(node, seconds, (done) => {
      node.style.setProperty('--_progress', done * 100);
      label.textContent = song ? `${clock(done * seconds)} / ${clock(seconds)}` : clock(seconds * (1 - done));
    }, () => {
      pause(node);
      node.style.removeProperty('--_progress');
      label.textContent = clock(seconds);
    });
  };

  // A file that is still on the server: one press starts the download, another one cancels it.
  const download = (file) => {
    if (!file.classList.contains('rem')) return;
    const label = file.querySelector('.fs');
    const [amount, unit] = file.dataset.size.split(' ');
    const settle = () => {
      file.classList.remove('fdl');
      file.style.removeProperty('--_progress');
      label.textContent = file.dataset.size;
    };
    if (file.classList.contains('fdl')) {
      halt(file, true);
      settle();
      return;
    }
    file.classList.add('fdl');
    advance(file, file.classList.contains('live') ? 5 : 2.4, (done) => {
      file.style.setProperty('--_progress', done * 100);
      label.textContent = `${(amount * done).toFixed(1)} of ${amount} ${unit}`;
    }, () => {
      settle();
      file.classList.remove('rem', 'live');
      file.querySelector('.fb').setAttribute('aria-label', file.querySelector(':scope > b').textContent);
    });
  };

  // ----- The open chat: what has been read, the scroll-down button -----

  const sync = () => {
    syncQueued = false;
    const scene = scenes[current];
    if (!scene) return;
    const view = scene.getBoundingClientRect();
    const edge = chat.querySelector('.compose').getBoundingClientRect().top;
    let seen = false;
    scene.querySelectorAll('[data-unread]').forEach((node) => {
      if (node.getBoundingClientRect().bottom > edge + 1) return;
      delete node.dataset.unread;
      seen = true;
    });
    if (seen) count();
    down.classList.toggle('on', !atEnd(scene));
    // The file that shows off the transfer speed starts by itself once it is in view.
    const live = scene.querySelector('.cfile.live.rem:not(.fdl)');
    if (live) {
      const box = live.getBoundingClientRect();
      if (box.top >= view.top && box.bottom <= edge) download(live);
    }
  };
  const queueSync = () => {
    if (syncQueued) return;
    syncQueued = true;
    requestAnimationFrame(sync);
  };

  // ----- Emoji panel -----

  const setPanel = (open) => {
    win.classList.toggle('has-panel', open);
    panel.toggleAttribute('inert', !open);
    emo.setAttribute('aria-expanded', String(open));
  };

  // ----- Message menu and the reply bar -----

  const closeMenu = () => {
    menu.hidden = true;
    picked = null;
  };
  const openMenu = (node, x, y) => {
    picked = node;
    menu.hidden = false;
    const box = chat.getBoundingClientRect();
    const scale = scaleOf(chat);
    const left = Math.min((x - box.left) / scale, chat.offsetWidth - menu.offsetWidth - 8);
    const top = Math.min((y - box.top) / scale, chat.offsetHeight - menu.offsetHeight - 8);
    menu.style.left = `${Math.max(8, left)}px`;
    menu.style.top = `${Math.max(8, top)}px`;
  };

  const endReply = () => {
    replying = null;
    rbar.hidden = true;
    chat.classList.remove('replying');
  };
  const startReply = (node) => {
    const name = node.querySelector('.nm2');
    replying = { node, name: node.classList.contains('o') ? owner : name ? name.textContent : chats[current].name, text: gist(node) };
    byId('reply-name').textContent = replying.name;
    byId('reply-text').textContent = replying.text;
    rbar.hidden = false;
    chat.classList.add('replying');
    if (pointer.matches) input.focus({ preventScroll: true });
  };
  const flash = (node) => {
    node.classList.remove('pop');
    void node.offsetWidth;   // restarts the animation
    node.classList.add('pop');
  };
  const remove = (node) => {
    const whole = node.closest('.gr, .bwrap') || node;
    const scene = whole.closest('.sc');
    if (replying && whole.contains(replying.node)) endReply();
    if (playing && whole.contains(playing)) pause(playing);
    whole.classList.add('gone');
    setTimeout(() => {
      whole.remove();
      chain(scene);
      count();
    }, calm.matches ? 0 : 300);
  };

  // ----- Sending and the answer -----

  const post = (index, item) => {
    const scene = scenes[index];
    const node = render(item);
    (node.querySelector('.m') || node).classList.add('pop');
    scene.querySelector('.day:last-child').append(node);
    chain(scene);
    brief(index, item);
    return node;
  };

  const answer = (index) => {
    const data = chats[index];
    clearTimeout(typing.get(index));
    typing.set(index, setTimeout(() => {
      typing.delete(index);
      const scene = scenes[index];
      const follow = index === current && atEnd(scene);
      const node = post(index, { t: now(), x: data.replies[turns[index] % data.replies.length], by: data.replyFrom });
      turns[index] += 1;
      if (follow) {
        delete node.dataset.unread;
        toEnd(scene);
      } else {
        rows[index].querySelector('.bdg').classList.remove('calm');
      }
      count();
      if (index === current) showStatus();
    }, REPLY_DELAY));
    if (index === current) showStatus();
  };

  const send = (text) => {
    const index = current;
    const scene = scenes[index];
    const node = post(index, { t: now(), x: text, o: 1, reply: replying && { name: replying.name, x: replying.text } });
    const marks = node.querySelector('.ticks');
    marks.classList.add('one');
    setTimeout(() => marks.classList.remove('one'), 700);
    endReply();
    scene.querySelectorAll('[data-unread]').forEach((unread) => delete unread.dataset.unread);
    count();
    toEnd(scene);
    answer(index);
  };

  // ----- One scroll for the page and the chat -----
  // Inside the story the wheel and a dragging finger move the open history first. Once it has reached its end
  // they pull the neighbouring chat in (the page then scrolls to that chapter): the next one downwards, the one before upwards.

  const story = byId('story');
  let pull = 0;              // 0..1, how far the neighbouring chat has been pulled in
  let pullWay = 1;           // 1 towards the next chat, -1 towards the one before
  let pullOpening = false;   // a pull has opened a chat and the page is on its way there
  let swallow = false;       // the rest of the gesture that opened a chat is ignored
  let pullTimer = 0;
  let lastWheel = 0;
  let drag = null;           // the finger that is down: { x, y, time, speed, mode }
  let shown = true;          // false while another product has the screen: the page then scrolls by itself
  let coastFrame = 0;

  const open = (index) => {
    if (index < 0 || index >= chats.length || index === current) return;
    // app.js answers by scrolling the page to that chapter; on its own the window just switches.
    if (win.dispatchEvent(new CustomEvent('chapteropen', { detail: { index }, bubbles: true, cancelable: true }))) show(index);
  };
  const canMove = (scene, way) => (way > 0 ? scene.scrollTop < -1 : scene.scrollTop > scene.clientHeight - scene.scrollHeight + 1);
  // The story steers the input while its stage is pinned; the emoji grid keeps its own scroll.
  const steers = (node) => {
    if (!shown || !story || !story.contains(node) || node.closest('.pgrid')) return false;
    const box = story.getBoundingClientRect();
    return box.top <= 1 && box.bottom >= innerHeight - 1;
  };
  const setPull = (value, way = pullWay) => {
    const next = chats[current + way];
    pullWay = way;
    pull = next ? Math.min(1, Math.max(0, value)) : 0;
    cue.style.setProperty('--_pull', pull);
    cue.classList.toggle('on', pull > 0);
    cue.classList.toggle('arm', pull >= 1);
    if (!pull) return;
    byId('cue-avatar').className = `p nxa p-${next.id}`;
    byId('cue-name').textContent = next.name;
    byId('cue-hint').textContent = pull >= 1 ? 'Opening…' : way > 0 ? 'Keep scrolling to open' : 'Keep scrolling to go back';
    if (pull < 1 || pullOpening) return;
    pullOpening = true;
    swallow = true;
    open(current + way);
  };
  const releasePull = () => {
    pullOpening = false;
    setPull(0);
  };
  // Moves the open history by `amount` px, or pulls the neighbouring chat by `share` once the history has ended.
  // False when there is nothing in that direction: the page then scrolls on by itself.
  const steer = (amount, share) => {
    const scene = scenes[current];
    const way = Math.sign(amount);
    if (canMove(scene, way)) {
      if (pull) setPull(0);
      scene.scrollTop += amount;
      return true;
    }
    if (!chats[current + way]) return false;
    setPull((way === pullWay ? pull : 0) + share, way);
    clearTimeout(pullTimer);
    pullTimer = setTimeout(releasePull, pullOpening ? PULL_LIMIT : PULL_REST);
    return true;
  };
  // A flicked history keeps moving and slows down.
  const coast = (scene, speed) => {
    let at = scene.scrollTop;
    let last = performance.now();
    const frame = (time) => {
      const elapsed = Math.min(34, time - last);
      last = time;
      at += speed * elapsed;
      speed *= Math.exp(-elapsed / COAST_TIME);
      scene.scrollTop = at;
      coastFrame = Math.abs(speed) > .02 && canMove(scene, Math.sign(speed)) ? requestAnimationFrame(frame) : 0;
    };
    coastFrame = requestAnimationFrame(frame);
  };

  // ----- Opening a chat -----

  function show(index) {
    if (index < 0 || index >= chats.length || index === current) return;
    const data = chats[index];
    current = index;
    closeMenu();
    endReply();
    cancelAnimationFrame(coastFrame);
    clearTimeout(pullTimer);
    releasePull();
    scenes.forEach((scene, i) => scene.classList.toggle('on', i === index));
    win.dataset.skin = data.skin;
    if (data.plain) win.dataset.mode = 'plain';
    else delete win.dataset.mode;
    win.classList.toggle('nocaret', data.caret === false);
    setPanel(!!data.panel);
    byId('head-avatar').className = `p p-${data.id}`;
    byId('head-name').textContent = data.name;
    showStatus();
    markRows();
    if (!opened.has(index)) {
      opened.add(index);
      scenes[index].querySelectorAll('img[data-src]').forEach((img) => {
        img.src = img.dataset.src;
        delete img.dataset.src;
        if (img.complete) return;
        img.classList.add('wait');   // fades in when it has arrived
        img.addEventListener('load', () => img.classList.remove('wait'), { once: true });
      });
      scenes[index].scrollTop = -scenes[index].scrollHeight;   // the top of the history, where the unread messages start
    }
    count();
    sync();
  }

  // ----- Search in the chat list -----

  function markRows() {
    const query = find.value.trim().toLowerCase();
    let found = 0;
    rows.forEach((row, index) => {
      const hit = !query || `${chats[index].name} ${row.querySelector('.pv').textContent}`.toLowerCase().includes(query);
      row.hidden = !hit;
      row.classList.toggle('on', !query && index === current);
      row.classList.toggle('prev', !query && index === current - 1);
      if (hit) found += 1;
    });
    list.classList.toggle('filter', query !== '');
    byId('sel').style.transform = `translateY(${Math.max(0, current) * ROW_HEIGHT + ROW_INSET}px)`;
    byId('nores').hidden = found > 0;
    byId('nrq').textContent = `There were no results for “${find.value.trim()}”.\nTry a new search.`;
  }
  const clearSearch = () => {
    find.value = '';
    fbox.classList.remove('focus');
    markRows();
  };

  find.addEventListener('focus', () => fbox.classList.add('focus'));
  find.addEventListener('blur', () => fbox.classList.toggle('focus', find.value !== ''));
  find.addEventListener('input', markRows);
  find.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    clearSearch();
    find.blur();
  });
  fbox.addEventListener('pointerdown', () => fbox.classList.add('fpress'));
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((type) => fbox.addEventListener(type, () => fbox.classList.remove('fpress')));

  rows.forEach((row, index) => row.addEventListener('click', () => {
    clearSearch();
    open(index);
  }));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMenu();
      endReply();
      return;
    }
    if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey) || document.querySelector('dialog[open]')) return;
    event.preventDefault();
    find.focus({ preventScroll: true });
  });

  // ----- Compose bar -----

  input.addEventListener('input', () => act.classList.toggle('has', input.value.trim() !== ''));
  byId('form').addEventListener('submit', (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    act.classList.remove('has');
    send(text);
  });
  byId('reply-close').addEventListener('click', endReply);
  byId('reply-jump').addEventListener('click', () => {
    if (!replying) return;
    const scene = scenes[current];
    const box = replying.node.getBoundingClientRect();
    const view = scene.getBoundingClientRect();
    scene.scrollBy({ top: (box.top + box.height / 2 - view.top - view.height / 2) / scaleOf(scene), behavior: glide() });
    flash(replying.node);
  });

  down.addEventListener('click', () => {
    const scene = scenes[current];
    scene.querySelectorAll('[data-unread]').forEach((node) => delete node.dataset.unread);
    count();
    toEnd(scene);
  });

  // ----- Inside the messages -----

  scenes.forEach((scene) => scene.addEventListener('scroll', () => {
    if (!menu.hidden) closeMenu();
    queueSync();
  }, { passive: true }));

  const reveal = (cover) => {
    cover.classList.add('rev');
    cover.removeAttribute('role');
    cover.removeAttribute('aria-label');
    cover.removeAttribute('tabindex');
  };
  msgs.addEventListener('click', (event) => {
    const target = event.target.closest('a, button, .spo, .cvoice, .cmus, .cfile, .dic');
    if (!target) return;
    if (target.matches('a')) {
      event.preventDefault();   // the demo has nowhere to go
    } else if (target.matches('.rx')) {
      const amount = target.querySelector('.rn');
      const left = +amount.textContent + (target.classList.toggle('me') ? 1 : -1);
      amount.textContent = left;
      if (left > 0) return;
      const strip = target.parentNode;
      target.remove();
      if (!strip.children.length) strip.remove();
    } else if (target.matches('.po')) {
      const poll = target.closest('.cpoll');
      if (poll.classList.contains('voted')) return;
      target.dataset.votes = +target.dataset.votes + 1;
      poll.classList.add('poll-reveal');
      tally(poll, [...poll.querySelectorAll('.po')].indexOf(target));
    } else if (target.matches('.ti')) {
      const mark = target.querySelector('.tb2');
      if (mark) mark.remove();
      if (target.classList.toggle('on')) target.append(avatar(me, 'tb2'));
      countDone(target.closest('.ctodo'));
    } else if (target.matches('.kk')) {
      send(target.textContent);
    } else if (target.matches('.spo')) {
      reveal(target);
    } else if (target.matches('.rl')) {
      play(target.closest('.rnd'));
    } else if (target.matches('.dic')) {
      flash(target);
    } else if (target.closest('.cvoice, .cmus')) {
      play(target.closest('.cvoice, .cmus'));
    } else if (target.closest('.cfile')) {
      download(target.closest('.cfile'));
    }
  });
  msgs.addEventListener('keydown', (event) => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('.spo')) {
      event.preventDefault();
      reveal(event.target);
    }
  });

  msgs.addEventListener('contextmenu', (event) => {
    const node = event.target.closest('.m, .bare');
    if (!node) return;
    event.preventDefault();
    openMenu(node, event.clientX, event.clientY);
  });
  // A finger that rests on a message opens its menu.
  let press = 0;
  msgs.addEventListener('touchstart', (event) => {
    const node = event.target.closest('.m, .bare');
    const { clientX, clientY } = event.touches[0];
    if (node) press = setTimeout(() => openMenu(node, clientX, clientY), PRESS_DELAY);
  }, { passive: true });
  ['touchmove', 'touchend', 'touchcancel'].forEach((type) => msgs.addEventListener(type, () => clearTimeout(press), { passive: true }));

  document.addEventListener('wheel', (event) => {
    if (event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !steers(event.target)) return;
    const fresh = event.timeStamp - lastWheel > GESTURE_GAP;
    lastWheel = event.timeStamp;
    if (fresh && !pullOpening) swallow = false;
    if (swallow) {
      event.preventDefault();
      return;
    }
    const scene = scenes[current];
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scene.clientHeight : 1);
    // Over the history itself the browser scrolls it as usual while it can move.
    if (scene.contains(event.target) && canMove(scene, Math.sign(delta))) {
      if (pull) setPull(0);
      return;
    }
    if (steer(delta / scaleOf(scene), Math.abs(delta) / PULL_WHEEL)) event.preventDefault();
  }, { passive: false });

  if (story) {
    story.addEventListener('touchstart', (event) => {
      cancelAnimationFrame(coastFrame);
      if (!pullOpening) swallow = false;
      const point = event.touches[0];
      drag = event.touches.length === 1 && steers(event.target) ? { x: point.clientX, y: point.clientY, time: event.timeStamp, speed: 0, mode: '' } : null;
    }, { passive: true });
    story.addEventListener('touchmove', (event) => {
      if (!drag || event.touches.length !== 1) return;
      const point = event.touches[0];
      const scene = scenes[current];
      const moved = drag.y - point.clientY;   // above zero: the finger goes up and the history moves on to newer messages
      if (!drag.mode) {
        const way = Math.sign(moved);
        if (!way) return;
        // Sideways drags, a finger on a history that can still move (the browser scrolls it with its own momentum)
        // and the two ends of the story are left to the browser. Everything else is steered from here.
        const free = Math.abs(drag.x - point.clientX) > Math.abs(moved)
          || (canMove(scene, way) ? scene.contains(event.target) : !chats[current + way]);
        drag.mode = free ? 'free' : 'steer';
      }
      if (drag.mode === 'free') return;
      if (event.cancelable) event.preventDefault();
      const amount = moved / scaleOf(scene);
      drag.speed = .7 * (amount / Math.max(1, event.timeStamp - drag.time)) + .3 * drag.speed;
      drag.y = point.clientY;
      drag.time = event.timeStamp;
      if (!swallow) steer(amount, Math.abs(moved) / PULL_TOUCH);
    }, { passive: false });
    ['touchend', 'touchcancel'].forEach((type) => story.addEventListener(type, (event) => {
      const last = drag;
      drag = null;
      if (pull && !pullOpening) setPull(0);
      if (!last || last.mode !== 'steer' || swallow || event.timeStamp - last.time > 90 || Math.abs(last.speed) < .15) return;
      coast(scenes[current], last.speed);
    }, { passive: true }));
  }
  cue.addEventListener('click', () => open(current + pullWay));

  menu.addEventListener('click', (event) => {
    const item = event.target.closest('[data-menu]');
    const node = picked;
    if (!item || !node) return;
    closeMenu();
    if (item.dataset.menu === 'reply') startReply(node);
    else if (item.dataset.menu === 'delete') remove(node);
    // Copying needs a secure page and the visitor's permission; without them the item simply does nothing.
    else if (navigator.clipboard) navigator.clipboard.writeText(gist(node)).catch(() => {});
  });
  document.addEventListener('pointerdown', (event) => {
    if (!menu.hidden && !menu.contains(event.target)) closeMenu();
  });

  // ----- Emoji panel: nine groups, one tab each -----

  const flags = (codes) => codes.split(' ').map((code) => String.fromCodePoint(...[...code].map((letter) => 0x1f1a5 + letter.charCodeAt(0))));
  const GROUPS = [
    ['Recent', 'clock', '', '😂😘❤️😍😊😁👍☺️😔😄😭💋😒😳😜🙈😉😃😢😝😱😡😏😞😅😚🙊😌😀😋😆👌'],
    ['Smileys & People', 'smile', 'smile face hand people', '😀😃😄😁😆😅🤣😂🙂🙃😉😊😇🥰😍🤩😘😗😚😙😋😛😜🤪😝🤑🤗🤭🤫🤔🤐🤨😐😑😶😏😒🙄😬🤥😌😔😪🤤😴😷🤒🤕🤢🤮🤧🥵🥶🥴😵🤯🤠🥳😎🤓🧐😕😟🙁😮😯😲😳🥺😦😧😨😰😥😢😭😱😖😣😞😓😩😫🥱😤😡😠🤬👋🤚🖐✋🖖👌🤏✌️🤞🤟🤘🤙👈👉👆👇👍👎✊👊🤛🤜👏🙌👐🤲🤝🙏💪'],
    ['Animals & Nature', 'leaf', 'animal nature cat dog flower weather', '🐶🐱🐭🐹🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧🐦🐤🦆🦅🦉🦇🐺🐗🐴🦄🐝🐛🦋🐌🐞🐜🐢🐍🦎🐙🦑🦐🦀🐡🐠🐟🐬🐳🐋🦈🐊🐅🐆🦓🦍🐘🦏🐪🦒🐃🐄🐎🐖🐏🐑🐐🦌🐕🐩🐈🐓🦃🕊🐇🐁🐿🦔🌵🎄🌲🌳🌴🌱🌿☘️🍀🍃🍂🍁🍄🌾💐🌷🌹🌺🌸🌼🌻🌞🌝🌚🌙⭐🌟✨⚡🔥🌈☀️⛅☁️🌧⛄❄️💧🌊'],
    ['Food & Drink', 'cup', 'food drink fruit coffee', '🍏🍎🍐🍊🍋🍌🍉🍇🍓🍈🍒🍑🥭🍍🥥🥝🍅🍆🥑🥦🥬🥒🌶🌽🥕🧄🧅🥔🍠🥐🥯🍞🥖🥨🧀🥚🍳🧈🥞🧇🥓🥩🍗🍖🌭🍔🍟🍕🥪🥙🧆🌮🌯🥗🥘🥫🍝🍜🍲🍛🍣🍱🥟🍤🍙🍚🍘🍥🥠🍢🍡🍧🍨🍦🥧🧁🍰🎂🍮🍭🍬🍫🍿🍩🍪🌰🥜🍯🥛🍼☕🍵🧃🥤🍶🍺🍻🥂🍷🥃🍸🍹🧉🍾🧊'],
    ['Activities', 'ball', 'sport game music activity', '⚽🏀🏈⚾🥎🎾🏐🏉🥏🎱🏓🏸🏒🏑🥍🏏🥅⛳🏹🎣🤿🥊🥋🎽🛹🛷⛸🥌🎿⛷🏂🏋🤸🤺⛹🤾🏌🏇🧘🏄🏊🤽🚣🧗🚵🚴🏆🥇🥈🥉🏅🎖🏵🎗🎫🎟🎪🤹🎭🎨🎬🎤🎧🎼🎹🥁🎷🎺🎸🎻🎲♟🎯🎳🎮🎰🧩'],
    ['Travel & Places', 'car', 'travel place car plane city', '🚗🚕🚙🚌🚎🏎🚓🚑🚒🚐🚚🚛🚜🛴🚲🛵🏍🚨🚔🚍🚘🚖🚡🚠🚟🚃🚋🚞🚝🚄🚅🚈🚂🚆🚇🚊🚉✈️🛫🛬🛩💺🛰🚀🛸🚁🛶⛵🚤🛥🛳⛴🚢⚓⛽🚧🚦🚥🚏🗺🗿🗽🗼🏰🏯🏟🎡🎢🎠⛲⛱🏖🏝🏜🌋⛰🏔🗻🏕⛺🏠🏡🏘🏚🏗🏭🏢🏬🏣🏤🏥🏦🏨🏪🏫🏩💒🏛⛪🕌🕍🕋⛩'],
    ['Objects', 'bulb', 'object phone computer money tool', '⌚📱📲💻⌨️🖥🖨🖱🖲🕹🗜💽💾💿📀📼📷📸📹🎥📽🎞📞☎️📟📠📺📻🎙🎚🎛🧭⏱⏲⏰🕰⌛⏳📡🔋🔌💡🔦🕯🧯🛢💸💵💴💶💷💰💳💎⚖️🧰🔧🔨⚒🛠⛏🔩⚙️🧱⛓🧲🔫💣🧨🪓🔪🗡⚔️🛡🚬⚰️⚱️🏺🔮📿🧿💈⚗️🔭🔬🕳💊💉🩸🧬🦠🧫🧪🌡🧹🧺🧻🚽🚰🚿🛁🛀🧼🧽🧴🛎🔑🗝🚪🛋🛏🧸🖼🛍🛒🎁🎈🎏🎀🎊🎉'],
    ['Symbols', 'heart', 'symbol heart sign arrow', '❤️🧡💛💚💙💜🖤🤍🤎💔❣️💕💞💓💗💖💘💝💟☮️✝️☪️🕉☸️✡️🔯🕎☯️☦️🛐⛎♈♉♊♋♌♍♎♏♐♑♒♓🆔⚛️🉑☢️☣️📴📳🈶🈚🈸🈺🈷️✴️🆚💮🉐㊙️㊗️🈴🈵🈹🈲🅰️🅱️🆎🆑🅾️🆘❌⭕🛑⛔📛🚫💯💢♨️🚷🚯🚳🚱🔞📵🚭❗❕❓❔‼️⁉️🔅🔆〽️⚠️🚸🔱⚜️🔰♻️✅🈯💹❇️✳️❎🌐💠Ⓜ️🌀💤🏧🚾♿🅿️🈳🈂️🛂🛃🛄🛅'],
    ['Flags', 'flag', 'flag country', flags('US GB FR DE IT ES PT NL BE CH AT SE NO DK FI IE PL CZ GR TR UA CA MX BR AR CL CO PE JP KR CN IN VN TH ID MY SG PH AU NZ ZA EG NG KE MA SA AE IL')],
  ];
  const tabs = [];
  const sections = [];
  const selectTab = (slot) => {
    tabs.forEach((tab, index) => {
      tab.classList.toggle('on', index === slot);
      tab.setAttribute('aria-pressed', String(index === slot));
    });
    byId('panel-selection').style.setProperty('--_slot', slot);
  };
  GROUPS.forEach(([label, symbol, words, glyphs], slot) => {
    const tab = button('pk', label, icon(symbol));
    tab.title = label;
    tab.style.setProperty('--_slot', slot);
    tab.addEventListener('click', () => panelGrid.scrollTo({ top: slot ? sections[slot].offsetTop : 0, behavior: glide() }));
    byId('panel-tabs').append(tab);
    tabs.push(tab);
    const symbols = typeof glyphs === 'string' ? glyphs.match(EMOJI) : glyphs;
    const section = el('section', 'emoji-group', slot ? el('div', 'phd', label) : null, el('div', 'pg', symbols.map((glyph) => button('', glyph, glyph))));
    section.setAttribute('aria-label', label);
    section.dataset.words = `${label} ${words}`.toLowerCase();
    panelGrid.append(section);
    sections.push(section);
  });
  selectTab(0);

  panelGrid.addEventListener('scroll', () => {
    const top = panelGrid.scrollTop + 12;
    let slot = 0;
    sections.forEach((section, index) => {
      if (!section.hidden && section.offsetTop <= top) slot = index;
    });
    selectTab(slot);
  }, { passive: true });
  panelGrid.addEventListener('click', (event) => {
    const key = event.target.closest('.pg button');
    if (!key) return;
    const at = input.selectionStart ?? input.value.length;
    input.setRangeText(key.textContent, at, input.selectionEnd ?? at, 'end');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    if (pointer.matches) input.focus({ preventScroll: true });
  });
  byId('panel-find').addEventListener('input', (event) => {
    const query = event.target.value.trim().toLowerCase();
    sections.forEach((section) => {
      section.hidden = query !== '' && !section.dataset.words.includes(query);
    });
  });
  emo.addEventListener('click', () => setPanel(!win.classList.contains('has-panel')));

  // ----- Start -----

  // app.js calls these: show(index) when the chapter changes, setActive(on) when this product gets or loses the screen.
  const setActive = (on) => {
    shown = on;
    if (on) return;
    clearTimeout(pullTimer);
    releasePull();
  };
  (window.AcmeProducts ??= {}).acme = { show, setActive };
  // app.js opens the chat of the current chapter right away; without it the first chat opens.
  requestAnimationFrame(() => {
    if (current < 0) show(0);
  });
})();
