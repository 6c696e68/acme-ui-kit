// Relay, the second product of the page. Draws its settings window (#relay) from relay-data.js and plays one
// small demo per page. app.js tells it which chapter is open and whether Relay is the current product, through
// window.AcmeProducts.relay = { show(index), setActive(on) }.
//
// To grow it:  a new page or row      -> relay-data.js only
//              a new kind of control  -> one entry in `controls` below, its styles in relay.css
//              a new demo             -> one entry in `plays` below, its timings in relay-data.js
(() => {
  'use strict';

  const data = window.ACME_RELAY;
  const host = document.getElementById('relay');
  if (!data || !host) return;

  const root = document.documentElement;
  const frame = host.parentElement;   // the laptop screen
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const SVG = 'http://www.w3.org/2000/svg';
  const QUICK_MS = 250;               // page changes closer together than this are not animated (a scroll passing chapters)
  const SPRING_POINTS = 40;           // samples of a spring curve
  const PAGE_SPRING = [380, 32];      // stiffness, damping: parts of a new page settling
  const TILE_SPRING = [420, 17];      // the title icon after the flight
  const TILE_BUMP = 1.1;              // its size when it lands
  const FLIGHT_STEPS = 16;
  const FLIGHT_SWELL = .24;           // the flying icon grows by this much on the way
  const FLIGHT_SHADE = .45;           // darkest shadow under it, at half way
  const BRAIN_DOTS = 54;
  const MAX_STAGGER = 12;             // parts after this one rise together
  const crispZoom = Boolean(navigator.userAgentData);   // only Chromium draws zoomed text sharply

  const tokenText = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  const token = (name) => parseFloat(tokenText(name)) || 0;
  const ms = (name) => token(name) * 1000;   // duration tokens are written in seconds
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const moving = () => state.active && !reducedMotion.matches && !document.hidden;

  // ----- Building blocks -----

  const el = (tag, className = '', ...kids) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.append(...kids.filter((kid) => kid !== undefined && kid !== null && kid !== false && kid !== ''));
    return node;
  };
  const icon = (name, className = '') => {
    const node = document.createElementNS(SVG, 'svg');
    const use = document.createElementNS(SVG, 'use');
    node.setAttribute('class', `ic ${className}`.trim());
    node.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', `#i-${name}`);
    node.append(use);
    return node;
  };
  const tile = (name, large = false) => el('span', large ? 'dw-tile dw-tile-lg' : 'dw-tile', icon(name));

  // Fills a .wbars with `count` bars. rise: 'end' grows to the right, 'start' to the left, anything else peaks in the middle.
  function waveBars(holder, count, rise) {
    for (let i = 0; i < count; i++) {
      const at = count === 1 ? 1 : i / (count - 1);
      const shape = rise === 'end' ? .25 + .75 * at ** 1.6 : rise === 'start' ? .25 + .75 * (1 - at) ** 1.6 : .3 + .7 * Math.sin(Math.PI * at);
      const grain = .55 + .45 * Math.abs((Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1);
      const bar = el('i');
      bar.style.setProperty('--wave-level', Math.max(.12, shape * grain).toFixed(4));
      bar.style.animationDelay = `${-((i * 137) % 900) / 1000}s`;
      bar.style.animationDuration = `${.7 + ((i * 53) % 50) / 100}s`;
      holder.append(bar);
    }
    return holder;
  }

  // ----- Motion -----

  // A spring as an easing: { easing, duration in ms }. Sampled once per (stiffness, damping).
  const springs = new Map();
  const linearEasing = window.CSS && CSS.supports('animation-timing-function', 'linear(0, 1)');
  function spring([stiffness, damping]) {
    const key = `${stiffness}/${damping}`;
    if (springs.has(key)) return springs.get(key);
    const speed = Math.sqrt(stiffness);
    const ratio = damping / (2 * speed);
    const at = (time) => {
      if (ratio >= 1) return 1 - Math.exp(-speed * time) * (1 + speed * time);
      const swing = speed * Math.sqrt(1 - ratio * ratio);
      return 1 - Math.exp(-ratio * speed * time) * (Math.cos(swing * time) + (ratio * speed / swing) * Math.sin(swing * time));
    };
    let length = .1;   // seconds until it has settled
    while (length < 2 && (Math.abs(1 - at(length)) > .001 || Math.abs(1 - at(length - .016)) > .001)) length += .016;
    const points = Array.from({ length: SPRING_POINTS + 1 }, (_, i) => +at(length * i / SPRING_POINTS).toFixed(4));
    points[SPRING_POINTS] = 1;
    const result = { easing: linearEasing ? `linear(${points.join(', ')})` : tokenText('--ease-settle'), duration: length * 1000 };
    springs.set(key, result);
    return result;
  }

  // The page that was open fades away, moving against the direction of travel.
  function leave(ghost, forward) {
    const shift = token('--relay-page-out-shift') * (forward ? -1 : 1);
    ghost.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${shift}px)` }], {
      duration: ms('--relay-page-out-duration'), easing: 'ease-in', fill: 'forwards',
    }).finished.catch(() => {}).then(() => ghost.remove());
  }

  // The parts of the new page rise into place one after another.
  function rise(nodes, forward) {
    const settle = spring(PAGE_SPRING);
    const shift = token('--relay-rise-shift') * (forward ? 1 : -1);
    const first = ms('--relay-rise-delay');
    const step = ms('--relay-rise-step');
    const fade = ms('--relay-rise-fade');
    nodes.forEach((node, index) => {
      const delay = first + Math.min(index, MAX_STAGGER) * step;
      node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: fade, delay, fill: 'backwards' });
      node.animate([{ transform: `translateY(${shift}px)` }, { transform: 'none' }], { duration: settle.duration, delay, easing: settle.easing, fill: 'backwards' });
    });
  }

  function bump(node) {
    const settle = spring(TILE_SPRING);
    node.animate([{ transform: `scale(${TILE_BUMP})` }, { transform: 'none' }], { duration: settle.duration, easing: settle.easing });
  }

  // Box of a node in canvas px, whatever the zoom.
  function boxOf(node) {
    const outer = canvas.getBoundingClientRect();
    const box = node.getBoundingClientRect();
    const scale = outer.width / CANVAS_WIDTH || 1;
    return { x: (box.left - outer.left) / scale, y: (box.top - outer.top) / scale, width: box.width / scale, height: box.height / scale };
  }

  // A copy of the sidebar icon flies along a curve to the page title and grows to its size.
  function fly(source, from, to, done) {
    const flyer = source.cloneNode(true);
    flyer.className = 'dw-tile dw-flight';
    flyer.setAttribute('aria-hidden', 'true');
    Object.assign(flyer.style, { left: `${to.x}px`, top: `${to.y}px`, width: `${to.width}px`, height: `${to.height}px` });
    canvas.append(flyer);

    const start = { x: from.x + from.width / 2, y: from.y + from.height / 2 };
    const end = { x: to.x + to.width / 2, y: to.y + to.height / 2 };
    const pullOut = { x: start.x + (end.x - start.x) * .66, y: start.y };   // leaves sideways,
    const pullIn = { x: end.x - (end.x - start.x) * .47, y: end.y };        // arrives sideways
    const curve = (t, a, b, c, d) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
    const shadow = tokenText('--relay-flight-shadow');
    const frames = Array.from({ length: FLIGHT_STEPS + 1 }, (_, index) => {
      const t = index / FLIGHT_STEPS;
      const x = curve(t, start.x, pullOut.x, pullIn.x, end.x);
      const y = curve(t, start.y, pullOut.y, pullIn.y, end.y);
      const size = (from.width + (to.width - from.width) * t) / to.width;
      const half = t < .5 ? t / .5 : 1 - (t - .5) / .5;   // 0 at both ends, 1 half way
      const swell = t < .5 ? 1 + FLIGHT_SWELL * half : 1 + FLIGHT_SWELL - .14 * (1 - half);
      return {
        transform: `translate(${x - end.x}px, ${y - end.y}px) scale(${size * swell})`,
        boxShadow: `${shadow} rgba(0, 0, 0, ${(half * FLIGHT_SHADE).toFixed(3)})`,
      };
    });
    flyer.animate(frames, { duration: ms('--relay-flight-duration'), easing: tokenText('--relay-flight-ease'), fill: 'forwards' })
      .finished.catch(() => {}).then(() => {
        flyer.remove();
        done();
      });
  }

  // A value that rolls up: the old text leaves through the top, the new one comes in from below.
  function roll(holder, text) {
    const old = holder.lastElementChild;
    const next = el('span', '', text);
    holder.append(next);
    if (!old) return;
    if (!moving()) {
      old.remove();
      return;
    }
    const slide = { duration: ms('--relay-roll-duration'), easing: tokenText('--ease-spring-gentle'), fill: 'both' };
    const fade = { duration: ms('--relay-roll-fade'), fill: 'both' };
    old.animate([{ transform: 'none' }, { transform: 'translateY(-100%)' }], slide).finished.catch(() => {}).then(() => old.remove());
    old.animate([{ opacity: 1 }, { opacity: 0 }], fade);
    next.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], slide);
    next.animate([{ opacity: 0 }, { opacity: 1 }], fade);
  }

  // ----- State -----

  const CANVAS_WIDTH = token('--relay-canvas-width');
  const order = data.nav.filter((entry) => entry.page).map((entry) => entry.page);
  const state = {
    page: data.chapters[0],
    chapter: 0,
    active: false,
    toggles: new Set(data.toggles),
    choices: { ...data.choices },
    values: { ...data.start, meters: { ...data.start.meters } },
    cycle: 0,          // which value a `cycle` row shows
  };
  let parts = {};        // what the open page lets its demo change: meters, count, cycle, link, flash, terminal, learned
  let pageNode = null;
  let runs = 0;          // page changes so far: an animation that ends late checks it is still the latest
  let lastChange = 0;
  let introTimer = 0;
  let activeKnown = false;

  // ----- Controls at the end of a row. The key is the name used in relay-data.js; they are drawn in this order. -----

  const controls = {
    meter(row) {
      const bar = el('i');
      const number = el('span', 'dw-pct');
      const paint = (value) => {
        bar.style.transform = `scaleX(${value / 100})`;
        number.textContent = `${value}%`;
      };
      paint(state.values.meters[row.meter]);
      parts.meters[row.meter] = paint;
      return [el('span', 'dw-meter', bar), number];
    },
    value: (row) => el('span', 'dw-value', row.value),
    masked: () => el('span', 'dw-value dw-mask', '••••••••'),
    count(row) {
      parts.count = el('span', 'dw-value dw-roll dw-roll-num', el('span', '', String(state.values[row.count])));
      return parts.count;
    },
    cycle(row) {
      parts.cycle = { holder: el('span', 'dw-value dw-roll dw-roll-wide', el('span', '', row.cycle[state.cycle % row.cycle.length])), texts: row.cycle };
      return parts.cycle.holder;
    },
    key: (row) => el('kbd', 'dw-kbd', row.key),
    button: (row) => el('span', row.primary ? 'dw-btn dw-primary' : 'dw-btn', row.button),
    // A button with three states: idle, connecting (a spinner), connected (a tick).
    link(row) {
      const node = el('span');
      parts.link = (stage) => {
        node.className = `dw-btn dw-connect dw-${stage}`;
        node.replaceChildren(...[
          stage === 'connecting' && el('i', 'dw-spin'),
          stage === 'connected' && icon('check'),
          stage === 'idle' ? row.link.idle : stage === 'connecting' ? row.link.busy : row.link.done,
        ].filter(Boolean));
      };
      parts.link('idle');
      return node;
    },
    choice(row) {
      const buttons = row.options.map((text, index) => {
        const button = el('button', '', text);
        button.type = 'button';
        button.setAttribute('role', 'radio');
        button.addEventListener('click', (event) => {
          event.stopPropagation();
          state.choices[row.choice] = index;
          paint();
        });
        return button;
      });
      const paint = () => buttons.forEach((button, index) => {
        const on = state.choices[row.choice] === index;
        button.classList.toggle('dw-on', on);
        button.setAttribute('aria-checked', String(on));
      });
      paint();
      const group = el('span', 'dw-seg', ...buttons);
      group.setAttribute('role', 'radiogroup');
      group.setAttribute('aria-label', row.label);
      return group;
    },
    toggle(row) {
      const button = el('button', 'dw-switch', el('i'));
      const paint = () => button.setAttribute('aria-checked', String(state.toggles.has(row.toggle)));
      button.type = 'button';
      button.setAttribute('role', 'switch');
      button.setAttribute('aria-label', row.label || row.code);
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        if (!state.toggles.delete(row.toggle)) state.toggles.add(row.toggle);
        paint();
      });
      paint();
      return button;
    },
    check: () => el('span', 'dw-check', icon('check')),
    chevron: () => icon('chevron', 'dw-chev'),
    open: () => icon('chevron', 'dw-chev dw-chev-open'),
  };

  // ----- Page parts -----

  function rowOf(row) {
    const node = el('div', row.go ? 'dw-row dw-link' : 'dw-row',
      row.icon && tile(row.icon),
      el('span', 'dw-text', row.code ? el('b', 'dw-code', row.code) : el('b', '', row.label), row.note && el('small', '', row.note)),
      el('span', 'dw-end', ...Object.keys(controls).flatMap((kind) => (row[kind] === undefined ? [] : controls[kind](row)))));
    if (row.go) node.addEventListener('click', () => open(row.go));
    if (row.flash) parts.flash = node;
    return node;
  }

  // The status card of the home page, with a cloud of dots on a golden-angle spiral.
  function heroCard(hero) {
    const brain = el('div', 'dw-brain');
    brain.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < BRAIN_DOTS; i++) {
      const angle = i * 2.39996;
      const reach = Math.sqrt((i + .5) / BRAIN_DOTS);
      const size = 1.3 + ((i * 37) % 10) / 6;
      const dot = el('i');
      Object.assign(dot.style, {
        left: `${50 + Math.cos(angle) * reach * 38 * (1 + .18 * Math.sin(i))}%`,
        top: `${50 + Math.sin(angle) * reach * 34}%`,
        width: `${size}px`,
        height: `${size}px`,
        animationDelay: `${-((i * 173) % 2400) / 1000}s`,
      });
      brain.append(dot);
    }
    const more = el('span', 'dw-btn dw-round', '···');
    more.setAttribute('aria-hidden', 'true');
    return el('div', 'dw-hero', brain,
      el('div', 'dw-hero-text', el('b', '', hero.name), el('span', 'dw-badge', el('i', 'dw-pulse'), hero.badge)),
      el('span', 'dw-btn', hero.button), more);
  }

  // Remembered notes; the one learned during the demo arrives on top.
  function noteRows(box, notes) {
    let learned = null;
    parts.learned = (on) => {
      if (on === Boolean(learned)) return;
      if (!on) {
        learned.remove();
        learned = null;
        return;
      }
      learned = el('div', 'dw-row dw-new', tile('spark'), el('span', 'dw-text', el('b', '', notes.learned)), el('span', 'dw-end', el('span', 'dw-tag', notes.tag)));
      box.prepend(learned);
    };
    notes.items.forEach((text) => box.append(
      el('div', 'dw-row', tile('layers'), el('span', 'dw-text', el('b', '', text)), el('span', 'dw-end', el('span', 'dw-btn', notes.button)))));
  }

  // The terminal shows the lines it is given and a prompt in `folder`. Every line is drawn again on each step.
  function terminalBox() {
    const node = el('div', 'dw-term');
    node.dir = 'ltr';
    node.setAttribute('aria-hidden', 'true');
    parts.terminal = (lines, folder) => node.replaceChildren(
      ...lines.map(([path, text]) => el('p', path ? 'dw-cmd' : '', path && el('b', '', `${path} $ `), text)),
      el('p', 'dw-cmd', el('b', '', `${folder} $ `), el('span', 'dw-caret')));
    return node;
  }

  function pageOf(id) {
    const page = data.pages[id];
    const node = el('div', 'dw-page');
    parts = { meters: {} };
    if (page.hero) node.append(heroCard(page.hero), el('p', 'dw-tip', page.hero.tip));
    else node.append(el('header', 'dw-head', tile(page.icon, true), el('span', '', el('h3', '', page.label), el('small', '', page.note))));
    if (page.tabs) node.append(el('div', 'dw-tabs', ...page.tabs.map((text, index) => el('span', index === (page.tab || 0) ? 'dw-on' : '', text))));
    page.blocks.forEach((block) => {
      const box = el('div', 'dw-box');
      if (block.title) node.append(el('p', 'dw-gtitle', block.title));
      if (block.notes) noteRows(box, block.notes);
      (block.rows || []).forEach((row) => box.append(rowOf(row)));
      if (block.terminal) box.append(terminalBox());
      node.append(box);
      if (block.footer) node.append(el('p', 'dw-foot', block.footer));
    });
    return node;
  }

  // ----- Window -----

  const canvas = el('div', 'dsim-canvas');
  const nav = el('nav', 'dw-nav');
  const selInk = el('span', 'dw-sel-ink');
  const sel = el('span', 'dw-sel', selInk);
  const main = el('section', 'dw-main');
  const ghosts = el('div', 'dw-ghosts');
  const navItems = new Map();   // page id -> its button in the sidebar

  // Permission sheet: filled by the page whose demo asks for something.
  const sheetIcon = el('span', 'dw-sheet-icon');
  const sheetTitle = el('b');
  const sheetTo = el('small');
  const sheetText = el('p');
  const sheetDeny = el('span', 'dw-btn');
  const sheetAllow = el('span', 'dw-btn dw-primary');
  const sheet = el('div', 'dw-sheet', sheetIcon, sheetTitle, sheetTo, sheetText, el('span', 'dw-sheet-actions', sheetDeny, sheetAllow));

  // Dictation: the text being typed and the bar under it.
  const noteBox = el('div', 'dw-note');
  const hudKey = el('span', 'dw-hud-key');
  const hudLabel = el('span', 'dw-hud-label');
  const hud = el('div', 'dw-hud', hudKey, waveBars(el('span', 'wbars'), 13, 'middle'), hudLabel);
  const dictate = el('div', 'dw-dictate', noteBox, hud);
  let noteLine = null;
  let noteClean = null;

  function buildWindow() {
    const lights = el('div', 'dw-lights', el('i'), el('i'), el('i'));
    const stop = el('span', 'dw-stop', el('i'));
    [lights, sel, ghosts, sheet, dictate, stop].forEach((node) => node.setAttribute('aria-hidden', 'true'));

    nav.append(sel);
    data.nav.forEach((entry) => {
      if (entry.group) {
        selInk.append(el('p', 'dw-group', entry.group));
        nav.append(el('p', 'dw-group', entry.group));
        return;
      }
      const page = data.pages[entry.page];
      const button = el('button', 'dw-item', tile(page.icon), page.label);
      button.type = 'button';
      button.dataset.page = entry.page;
      button.addEventListener('click', () => open(entry.page));
      selInk.append(el('span', 'dw-item', tile(page.icon), page.label));
      nav.append(button);
      navItems.set(entry.page, button);
    });

    const side = el('aside', 'dw-side', lights, el('div', 'dw-search', icon('search'), data.search), nav,
      el('div', 'dw-state', el('i', 'dw-dot'), el('p', '', el('b', '', data.status.title), el('small', '', data.status.note)), stop));
    main.append(ghosts, sheet, dictate);
    canvas.append(el('div', 'dw', side, main));
    host.replaceChildren(canvas);
  }

  function moveSelection() {
    const item = navItems.get(state.page);
    if (!item) return;
    sel.style.transform = `translateY(${item.offsetTop}px)`;
    sel.style.height = `${item.offsetHeight}px`;
    selInk.style.transform = `translateY(${-item.offsetTop}px)`;
    navItems.forEach((button, id) => {
      button.classList.toggle('dw-on', id === state.page);
      if (id === state.page) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
  }

  // The canvas keeps its design width and is zoomed to the screen of the laptop.
  function fit() {
    const width = frame.clientWidth;
    if (!width) return;
    const zoom = width / CANVAS_WIDTH;
    canvas.style.setProperty('--relay-zoom', zoom.toFixed(5));
    canvas.style.height = `${(frame.clientHeight / zoom).toFixed(2)}px`;
    canvas.classList.toggle('dsim-scaled', !crispZoom || zoom < token('--relay-zoom-crisp-min'));
    moveSelection();
  }

  function drawPage() {
    const next = pageOf(state.page);
    if (pageNode) pageNode.replaceWith(next);
    else main.prepend(next);
    pageNode = next;
    moveSelection();
    startDemo();
  }

  // ----- Changing page -----

  function clearMotion() {
    canvas.querySelectorAll('.dw-flight').forEach((node) => node.remove());
    ghosts.replaceChildren();
    main.querySelectorAll('.dw-tile-lg').forEach((node) => { node.style.opacity = ''; });
  }

  // The sidebar icon of the open page flies to its title, which then settles with a small bounce.
  function flyToTitle(run) {
    const title = pageNode.querySelector('.dw-head .dw-tile-lg');
    const source = navItems.get(state.page)?.querySelector('.dw-tile');
    if (!title || !source) return;
    const from = boxOf(source);
    const to = boxOf(title);
    title.style.opacity = '0';
    fly(source, from, to, () => {
      if (run !== runs) return;
      title.style.opacity = '';
      bump(title);
    });
  }

  function go(id) {
    if (!data.pages[id] || id === state.page) return;
    const run = ++runs;
    clearMotion();
    const forward = order.indexOf(id) >= order.indexOf(state.page);
    const now = performance.now();
    const animate = now - lastChange >= QUICK_MS && moving();
    const ghost = animate ? pageNode.cloneNode(true) : null;
    lastChange = now;
    state.page = id;
    drawPage();
    if (!animate) return;
    ghost.classList.add('dw-ghost');
    ghosts.append(ghost);
    leave(ghost, forward);
    rise([...pageNode.children], forward);
    flyToTitle(run);
  }

  // A page picked inside the window. One that belongs to a chapter also asks the page to go to that chapter.
  function open(id) {
    const chapter = data.chapters.indexOf(id);
    if (chapter >= 0 && chapter !== state.chapter) {
      host.dispatchEvent(new CustomEvent('chapteropen', { detail: { index: chapter }, bubbles: true }));
    }
    go(id);
  }

  // Played once the product tab has been chosen: the open page arrives as if it had just been picked.
  function intro() {
    const run = ++runs;
    clearMotion();
    rise([...pageNode.children], true);
    flyToTitle(run);
  }

  // ----- Demos: what a page plays while it is open. The key is `demo.play` in relay-data.js. -----

  const timers = new Set();
  const after = (delay, run) => {
    const id = setTimeout(() => {
      timers.delete(id);
      run();
    }, delay);
    timers.add(id);
  };
  const every = (delay, run) => timers.add(setInterval(run, delay));

  // Dictated text: `clean` is the tidied text (no caret), `cleaning` the sweep over it, `listening` the live bars.
  function setNote(demo, text, { clean = false, cleaning = false, listening = false } = {}) {
    if (clean !== noteClean) {   // a fresh line, so the tidied text can settle in
      noteLine = el('p');
      noteBox.replaceChildren(noteLine);
      noteClean = clean;
    }
    noteLine.replaceChildren(...[text, !clean && el('span', 'dw-caret')].filter(Boolean));
    noteBox.classList.toggle('dw-cleaning', cleaning);
    noteBox.classList.toggle('dw-clean', clean);
    hud.classList.toggle('dw-live', listening || cleaning);
    hudKey.replaceChildren(cleaning ? icon('spark') : el('kbd', '', demo.key));
    hudLabel.textContent = cleaning ? demo.tidying : demo.listening;
  }

  const plays = {
    // A number that goes up now and then.
    count(demo, reduced) {
      if (reduced) return;
      every(demo.every, () => {
        state.values[demo.key] += 1;
        roll(parts.count, String(state.values[demo.key]));
      });
    },
    // Words arrive one by one, are tidied, stay for a while, and it starts over.
    dictate(demo, reduced) {
      const words = demo.spoken.split(' ');
      if (reduced) {
        setNote(demo, demo.tidied, { clean: true });
        return;
      }
      const loop = () => {
        let said = 0;
        const next = () => {
          if (said < words.length) {
            said += 1;
            setNote(demo, words.slice(0, said).join(' '), { listening: true });
            after(demo.word + (said % 3) * demo.swing, next);
            return;
          }
          setNote(demo, demo.spoken, { cleaning: true });
          after(demo.tidy, () => {
            setNote(demo, demo.tidied, { clean: true });
            after(demo.hold, loop);
          });
        };
        setNote(demo, '', { listening: true });
        after(demo.start, next);
      };
      loop();
    },
    // A value that changes to the next of its list.
    cycle(demo, reduced) {
      if (reduced) return;
      every(demo.every, () => {
        state.cycle = (state.cycle + 1) % parts.cycle.texts.length;
        roll(parts.cycle.holder, parts.cycle.texts[state.cycle]);
      });
    },
    // Commands and answers appear in the terminal while the usage bars move.
    terminal(demo, reduced) {
      let out = reduced ? demo.lines.length : 0;
      const paint = () => {
        // The prompt shows the folder of the command that comes next, or of the last one.
        const ahead = demo.lines.slice(out).find(([path]) => path) || demo.lines.filter(([path]) => path).pop();
        parts.terminal(demo.lines.slice(0, out).slice(-demo.shown), ahead[0]);
      };
      paint();
      if (reduced) return;
      every(demo.usage.every, () => {
        Object.entries(demo.usage.meters).forEach(([name, rule]) => {
          const busy = rule.busy && out === demo.usage.busyAt;
          const value = busy
            ? rule.busy[0] + Math.round(Math.random() * (rule.busy[1] - rule.busy[0]))
            : clamp(Math.round(state.values.meters[name] + (Math.random() - rule.lean) * rule.step), rule.idle[0], rule.idle[1]);
          state.values.meters[name] = value;
          if (parts.meters[name]) parts.meters[name](value);
        });
      });
      const loop = () => {
        const next = () => {
          if (out < demo.lines.length) {
            out += 1;
            paint();
            after(out % 2 ? demo.command : demo.answer, next);
            return;
          }
          after(demo.hold, loop);
        };
        out = 0;
        paint();
        after(demo.start, next);
      };
      loop();
    },
    // A button links a service: idle, connecting, connected, and again.
    link(demo, reduced) {
      if (reduced) {
        parts.link('connected');
        return;
      }
      const loop = () => {
        parts.link('idle');
        after(demo.busy, () => parts.link('connecting'));
        after(demo.done, () => parts.link('connected'));
        after(demo.again, loop);
      };
      loop();
    },
    // A sheet asks for permission, Allow is pressed, the sheet leaves.
    ask(demo, reduced) {
      if (reduced) return;
      const loop = () => {
        after(demo.show, () => {
          sheetAllow.classList.remove('dw-pressed');
          sheet.classList.add('dw-open');
          if (parts.flash) parts.flash.classList.add('dw-flash');
        });
        after(demo.press, () => sheetAllow.classList.add('dw-pressed'));
        after(demo.hide, () => sheet.classList.remove('dw-open'));
        after(demo.settle, () => parts.flash && parts.flash.classList.remove('dw-flash'));
        after(demo.again, loop);
      };
      loop();
    },
    // A new note is remembered a moment after the page opens.
    learn(demo, reduced) {
      parts.learned(reduced);
      if (!reduced) after(demo.after, () => parts.learned(true));
    },
    // The marked row lights up and goes dark in turn.
    flash(demo, reduced) {
      if (!reduced) every(demo.every, () => parts.flash.classList.toggle('dw-flash'));
    },
  };

  function stopDemo() {
    timers.forEach((id) => {
      clearTimeout(id);
      clearInterval(id);
    });
    timers.clear();
    sheet.classList.remove('dw-open');
    if (parts.flash) parts.flash.classList.remove('dw-flash');
    hud.classList.remove('dw-live');
    noteBox.classList.remove('dw-cleaning');
  }

  function startDemo() {
    stopDemo();
    const demo = data.pages[state.page].demo;
    if (demo && demo.sheet) {
      sheetIcon.replaceChildren(icon(demo.sheet.icon));
      sheetTitle.textContent = demo.sheet.title;
      sheetTo.textContent = demo.sheet.to;
      sheetText.textContent = demo.sheet.text;
      sheetDeny.textContent = demo.sheet.deny;
      sheetAllow.textContent = demo.sheet.allow;
    }
    dictate.classList.toggle('dw-open', Boolean(state.active && demo && demo.play === 'dictate'));
    if (!demo || !state.active || document.hidden || !plays[demo.play]) return;
    plays[demo.play](demo, reducedMotion.matches);
  }

  // ----- What app.js calls -----

  function show(index) {
    if (!data.chapters[index]) return;
    state.chapter = index;
    go(data.chapters[index]);
  }

  function setActive(on) {
    if (on === state.active && activeKnown) return;
    const arriving = on && activeKnown;   // chosen by its tab, not simply the product the page opened with
    activeKnown = true;
    state.active = on;
    clearTimeout(introTimer);
    if (arriving && moving()) introTimer = setTimeout(intro, ms('--relay-intro-delay'));
    startDemo();
  }

  // ----- Start -----

  buildWindow();
  drawPage();
  fit();
  new ResizeObserver(fit).observe(frame);
  document.addEventListener('visibilitychange', startDemo);

  // Wave bars written in the markup as <span class="wbars" data-bars="22" data-rise="end">.
  document.querySelectorAll('.wbars[data-bars]').forEach((node) => waveBars(node, Number(node.dataset.bars), node.dataset.rise));

  // The parts of the page below the story come into view as they are reached.
  const about = document.getElementById('about');
  if (about && 'IntersectionObserver' in window) {
    const seen = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('dt-in');
      seen.unobserve(entry.target);
    }), { rootMargin: '0px 0px -10% 0px' });
    about.classList.add('dt-ready');
    about.querySelectorAll('.dt-rise').forEach((node) => seen.observe(node));
  }

  (window.AcmeProducts ??= {}).relay = { show, setActive };
})();
