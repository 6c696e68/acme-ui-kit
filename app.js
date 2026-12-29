// The page shell of index.html: scroll story, products (tabs), laptop fitting, autoplay tour, night mode,
// language menu and the What's new dialog. What is inside the laptop screen belongs to the product scripts.
(() => {
  'use strict';

  const root = document.documentElement;
  const story = document.getElementById('story');
  if (!story) return;

  const stage = document.getElementById('stage');
  const heroCopy = document.getElementById('hero-copy');
  const tabsNav = document.getElementById('products');
  const tabs = [...tabsNav.querySelectorAll('.ptab')];
  const layers = [...document.querySelectorAll('[data-layer]')];
  const themed = [...document.querySelectorAll('[data-theme]')];   // windows that have a light and a dark theme
  const backdrops = [...document.querySelectorAll('.bgs i')];
  const slot = document.getElementById('device-slot');
  const screenEl = slot.querySelector('.screen');
  const controls = document.getElementById('tour-controls');
  const dotsNav = document.getElementById('dots');
  const dots = [...dotsNav.querySelectorAll('button')];
  const tourFill = dotsNav.querySelector('.tour-fill');
  const playButton = document.getElementById('tour-play');
  const downloads = document.getElementById('download');
  const langButton = document.getElementById('lang-button');
  const langMenu = document.getElementById('lang-menu');
  const themeButton = document.getElementById('theme-toggle');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const news = document.getElementById('news');
  const newsOpenLink = document.getElementById('news-open');
  const newsCard = document.getElementById('news-card');
  const newsFeed = document.getElementById('news-feed');
  const newsScrim = news.querySelector('.wn-scrim');
  const newsContent = news.querySelector('.wn-content');
  const newsParts = [newsScrim, newsContent, newsCard];

  // ----- Products -----
  // One tab per product: its id (data-product) and its address (href). Everything that belongs to one product
  // carries data-layer="<id>": hero titles and subtitles, its window in the laptop screen, its download block,
  // its own sections. The script of a product may register window.AcmeProducts[id] = { show(index), setActive(on) }
  // and may ask for a chapter with a bubbling "chapteropen" event (detail.index).
  const products = new Map(tabs.map((tab) => {
    const id = tab.dataset.product;
    const own = layers.filter((el) => el.dataset.layer === id);
    const find = (selector) => own.map((el) => (el.matches(selector) ? el : el.querySelector(selector))).find(Boolean);
    const titlesEl = find('.titles');
    return [id, {
      tab,
      address: tab.href,   // resolved now: a relative link means something else once the address has changed
      layers: own,
      titlesEl,
      titles: [...titlesEl.querySelectorAll('.hero-title')],
      subs: [...find('.sub').querySelectorAll('p')],
    }];
  }));
  const productModule = (id) => (window.AcmeProducts || {})[id] || {};
  const [firstProduct] = products.keys();
  // The address names a chapter after the first product's titles (#secure, #cloud ...), whichever product is shown.
  const chapterNames = products.get(firstProduct).titles.map((el) => el.textContent.trim().toLowerCase());

  const narrow = matchMedia('(max-width: 719px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const count = Math.min(backdrops.length, dots.length, ...[...products.values()].flatMap((entry) => [entry.titles.length, entry.subs.length]));
  const MIN_LID_WIDTH = 140; // px, floor for very short viewports
  const SCROLL_IDLE_MS = 800;
  const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
  const THEME_KEY = 'theme';

  let current = -1;
  let stageExtra = 0; // px of the stage that do not fit the viewport; chapter 1 scrolls over them
  let product = '';
  let tourTimer = 0;
  let scrollIdleTimer = 0;
  let frameQueued = false;
  let newsClosing = false;

  const px = (value) => parseFloat(value) || 0;
  const tokenText = (name) => getComputedStyle(root).getPropertyValue(name).trim();
  const token = (name) => px(tokenText(name));
  const ms = (name) => token(name) * 1000; // duration tokens are written in seconds

  // ----- Chapters -----

  // Where the chapters begin, and how far they reach: after the part of the stage that has to be scrolled to.
  function storyStart() {
    return story.offsetTop + stageExtra;
  }

  function storyRange() {
    return Math.max(1, story.offsetHeight - window.innerHeight - stageExtra);
  }

  function chapterTop(index) {
    return storyStart() + (count > 1 ? index / (count - 1) : 0) * storyRange();
  }

  function chapterFromScroll() {
    const progress = (window.scrollY - storyStart()) / storyRange();
    return Math.round(Math.min(1, Math.max(0, progress)) * (count - 1));
  }

  function scrollToChapter(index) {
    window.scrollTo({
      top: chapterTop(index),
      behavior: reducedMotion.matches ? 'auto' : 'smooth',
    });
  }

  function restartTourFill() {
    tourFill.style.animation = 'none';
    void tourFill.offsetWidth;
    tourFill.style.animation = '';
  }

  // Browser chrome and overscroll areas follow the page colour. styles.css makes that colour: the tint of the
  // chapter (--page-tint, night share included), or the one colour of a product that has its own. The browser
  // bar gets the same colour as numbers (a mixed colour is reported as color(srgb ...)).
  function syncPageTint() {
    const tint = `--page-tint-${current + 1}`;
    if (tokenText(tint)) root.style.setProperty('--page-tint', `var(${tint})`);
    if (!themeMeta) return;
    const color = getComputedStyle(root).backgroundColor;
    const shares = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/.exec(color);
    themeMeta.content = shares ? `rgb(${shares.slice(1).map((share) => Math.round(share * 255)).join(', ')})` : color;
  }

  // The address follows the chapter (#secure, #cloud ...), so a chapter can be linked to.
  function syncHash() {
    const hash = current > 0 ? `#${chapterNames[current]}` : '';
    if (location.hash === hash) return;
    history.replaceState(null, '', hash || location.pathname + location.search);
  }

  function showChapter(index) {
    if (index === current || index < 0 || index >= count) return;
    current = index;

    // Every product follows the chapter, shown or not: changing product never changes the chapter.
    products.forEach((entry, id) => {
      entry.titles.forEach((el, i) => el.classList.toggle('on', i === index));
      entry.subs.forEach((el, i) => {
        el.classList.toggle('on', i === index);
        el.setAttribute('aria-hidden', String(i !== index));
      });
      entry.titlesEl.setAttribute('aria-label', `${entry.titlesEl.dataset.prefix}: ${entry.titles[index].textContent}`);
      if (productModule(id).show) productModule(id).show(index);
    });
    backdrops.forEach((el, i) => el.classList.toggle('on', i <= index));
    dots.forEach((el, i) => el.setAttribute('aria-current', String(i === index)));
    dotsNav.style.setProperty('--tour-index', index);
    syncPageTint();
    syncHash();

    if (tourTimer) scheduleTour();
    restartTourFill();
  }

  // ----- Changing product -----

  // The white pill lies under the current tab.
  function movePill() {
    if (!product) return;
    const { tab } = products.get(product);
    tabsNav.style.setProperty('--tab-pill-offset', `${tab.offsetLeft}px`);
    tabsNav.style.setProperty('--tab-pill-width', `${tab.offsetWidth}px`);
  }

  // The chapter dots and the page title carry the names of the current product.
  function labelChapters() {
    const { titles, titlesEl } = products.get(product);
    dots.forEach((dot, i) => {
      const name = titles[i] ? titles[i].textContent : '';
      dot.setAttribute('aria-label', name);
      dot.querySelector('b').textContent = name;
    });
    document.title = titlesEl.dataset.prefix;
  }

  // Shows one product. styles.css does the visible part from html[data-product]; here the other products are
  // taken out of reach, the scripts are told, and with `push` the address becomes the one of the tab.
  function showProduct(id, push = false) {
    if (!products.has(id) || id === product) return;
    product = id;
    root.dataset.product = id;
    products.forEach((entry, key) => {
      const on = key === id;
      if (on) entry.tab.setAttribute('aria-current', 'page');
      else entry.tab.removeAttribute('aria-current');
      entry.layers.forEach((el) => {
        el.inert = !on;
        el.setAttribute('aria-hidden', String(!on));
      });
      if (productModule(key).setActive) productModule(key).setActive(on);
    });
    movePill();
    labelChapters();
    syncPageTint();
    if (!push) return;
    try {
      history.pushState(null, '', products.get(id).address + location.hash);
    } catch {
      // a page opened from a file may not change its address: the product changes all the same
    }
  }

  // The product whose tab leads to the address in the bar.
  function productAtAddress() {
    const pathOf = (address) => new URL(address).pathname.replace(/index\.html$/, '');
    const here = pathOf(location.href);
    return [...products.keys()].find((id) => pathOf(products.get(id).address) === here) || product;
  }

  // ----- Laptop fitting -----

  // Narrow screens spend the height in this order: title, laptop, tour and buttons; then the product tabs, the
  // subtitle and the requirements line, each only while the lid keeps at least `--stage-lid-keep` of its widest; then the 44 px buttons;
  // then the room between them all (--stage-fit, 0 to 1). Returns the height of all of the stage but the laptop.
  function arrangeNarrow(viewHeight, widestLid, heightPerWidth, restHeight) {
    const arrange = (parts, cta, fit) => {
      stage.dataset.parts = parts;
      stage.dataset.cta = cta;
      stage.style.setProperty('--stage-fit', fit);
      return restHeight();
    };
    const keptHeight = token('--stage-lid-keep') * widestLid * heightPerWidth;
    let parts = 0;
    while (parts < 3 && viewHeight - arrange(parts + 1, 'compact', 0) >= keptHeight) parts += 1;

    const widestHeight = widestLid * heightPerWidth;
    let cta = 'full';
    let tight = arrange(parts, cta, 0);
    if (viewHeight - tight < widestHeight) {
      cta = parts ? 'compact' : 'short';
      tight = arrange(parts, cta, 0);
    }
    const regular = arrange(parts, cta, 1);
    const fit = regular > tight ? Math.min(1, Math.max(0, (viewHeight - tight - widestHeight) / (regular - tight))) : 1;
    arrange(parts, cta, fit);
    return tight + fit * (regular - tight);
  }

  function fitDevice() {
    const viewWidth = stage.clientWidth;
    const viewHeight = stage.clientHeight;
    if (!(viewWidth > 0 && viewHeight > 0)) return;
    const isNarrow = narrow.matches;

    // Hero type unit: the title, the subtitle and their gaps all derive from it.
    const typeUnit = isNarrow
      ? Math.min(viewWidth * token('--hero-unit-narrow-share'), token('--hero-unit-narrow-max'), viewHeight * token('--hero-unit-narrow-share'))
      : Math.min(Math.max(token('--hero-unit-wide-min'), viewWidth * token('--hero-unit-wide-share')), viewHeight * token('--hero-unit-wide-height-share'));
    root.style.setProperty('--hero-unit', `${typeUnit.toFixed(3)}px`);

    // Height left for the laptop once everything else in the stage has its size.
    const outerHeight = (el) => {
      const style = getComputedStyle(el);
      return style.display === 'none' ? 0 : el.offsetHeight + px(style.marginTop) + px(style.marginBottom);
    };
    // Height of all of the stage but the laptop, as it is styled right now.
    const restHeight = () => {
      const stageStyle = getComputedStyle(stage);
      const controlsBelow = getComputedStyle(controls).position === 'absolute' ? 0 : outerHeight(controls);
      return px(stageStyle.paddingTop)
        + px(stageStyle.paddingBottom)
        + outerHeight(tabsNav)
        + outerHeight(heroCopy)
        + outerHeight(downloads)
        + px(getComputedStyle(slot).marginTop)
        + controlsBelow;
    };

    // Lid: a share of the viewport width, unless the height runs out first (lid plus base).
    const aspect = token('--device-lid-aspect');
    const heightPerWidth = 1 / aspect + token('--device-base-height');
    const widestLid = viewWidth * token(isNarrow ? '--device-lid-share-narrow' : '--device-lid-share');
    let freeHeight;
    if (isNarrow) {
      freeHeight = viewHeight - arrangeNarrow(viewHeight, widestLid, heightPerWidth, restHeight);
    } else {
      delete stage.dataset.parts;
      delete stage.dataset.cta;
      stage.style.removeProperty('--stage-fit');
      freeHeight = viewHeight - restHeight();
    }
    const lidWidth = Math.max(MIN_LID_WIDTH, Math.min(widestLid, freeHeight / heightPerWidth));

    // The floor of the lid can ask for more height than there is: the stage grows and is scrolled to.
    const excess = lidWidth * heightPerWidth - freeHeight;
    const extra = excess > .5 ? Math.ceil(excess) : 0;
    stage.toggleAttribute('data-overflow', extra > 0);
    if (extra !== stageExtra) {
      stageExtra = extra;
      story.style.setProperty('--stage-extra', `${extra}px`);
    }

    slot.style.setProperty('--device-lid-width', `${lidWidth.toFixed(2)}px`);
    slot.style.setProperty('--device-lid-height', `${(lidWidth / aspect).toFixed(2)}px`);
    slot.style.setProperty('--stage-gutter', `${((viewWidth - lidWidth) / 2).toFixed(2)}px`);

    // The window keeps its design width and scales down; on a screen wider than that it grows instead.
    const screenBox = screenEl.getBoundingClientRect();
    const scale = Math.min(1, screenBox.width / token('--win-width'));
    slot.style.setProperty('--win-scale', scale.toFixed(5));
    slot.style.setProperty('--win-width', (screenBox.width / scale).toFixed(2));
    slot.style.setProperty('--win-height', (screenBox.height / scale).toFixed(2));
  }

  // ----- Autoplay tour -----

  function scheduleTour() {
    clearTimeout(tourTimer);
    tourTimer = setTimeout(() => {
      scrollToChapter((current + 1) % count);
      scheduleTour();
    }, token('--tour-step-duration') * 1000);
  }

  function startTour() {
    playButton.setAttribute('aria-pressed', 'true');
    controls.classList.add('playing');
    restartTourFill();
    scheduleTour();
  }

  function stopTour() {
    if (!tourTimer) return;
    clearTimeout(tourTimer);
    tourTimer = 0;
    playButton.setAttribute('aria-pressed', 'false');
    controls.classList.remove('playing');
  }

  // ----- Night mode -----

  function setNight(on) {
    root.classList.toggle('nite', on);
    themed.forEach((el) => { el.dataset.theme = on ? 'dark' : 'light'; });
    themeButton.setAttribute('aria-pressed', String(on));
    syncPageTint();
  }

  function storedNight() {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false; // storage blocked: start in the light theme
    }
  }

  function toggleNight() {
    const on = !root.classList.contains('nite');
    setNight(on);
    try {
      localStorage.setItem(THEME_KEY, on ? 'dark' : 'light');
    } catch {
      // storage blocked: the choice lasts for this page view only
    }
  }

  // ----- Language menu -----

  function setMenuOpen(open) {
    langButton.setAttribute('aria-expanded', String(open));
    langMenu.inert = !open;
  }

  const menuIsOpen = () => langButton.getAttribute('aria-expanded') === 'true';

  // ----- Wiring -----

  // ----- What's new dialog -----

  // The link's box while it is on screen: the card grows out of it and shrinks back into it.
  function newsLinkBox() {
    const box = newsOpenLink.getBoundingClientRect();
    return box.width && box.height && box.bottom > 0 && box.top < window.innerHeight ? box : null;
  }

  // Keyframe that puts the card over the link, or just below its place when the link is off screen.
  // The card keyframes hold transform and opacity only: with any other property in them the browser
  // runs the animation on the main thread and draws the whole card again for every frame.
  function newsCardAway() {
    const from = newsLinkBox();
    if (!from) return { transform: 'translateY(18px) scale(.96)', opacity: 0 };
    const to = newsCard.getBoundingClientRect();
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    return {
      transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})`,
      opacity: 0.75,
    };
  }

  function newsCardAtRest() {
    return { transform: 'none', opacity: 1 };
  }

  function openNews() {
    if (news.open) return;
    stopTour();
    news.showModal();
    newsFeed.scrollTop = newsFeed.scrollHeight; // the latest release sits at the bottom, as in a chat
    newsFeed.focus({ preventScroll: true });

    const quick = reducedMotion.matches;
    newsScrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms(quick ? '--news-reduced-duration' : '--news-scrim-duration') });
    newsContent.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: ms(quick ? '--news-reduced-duration' : '--news-content-duration'),
      delay: quick ? 0 : ms('--news-content-delay'),
      fill: 'backwards',
    });
    newsCard.animate(quick ? [{ opacity: 0 }, { opacity: 1 }] : [newsCardAway(), newsCardAtRest()], {
      duration: ms(quick ? '--news-reduced-duration' : '--news-open-duration'),
      easing: tokenText('--ease-out'),
    });
  }

  function closeNews() {
    if (!news.open || newsClosing) return;
    newsClosing = true;
    newsParts.forEach((el) => el.getAnimations().forEach((animation) => animation.finish()));

    const quick = reducedMotion.matches;
    const duration = ms(quick ? '--news-reduced-duration' : '--news-close-duration');
    newsScrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration, fill: 'forwards' });
    newsContent.animate([{ opacity: 1 }, { opacity: 0 }], { duration: duration / 2, fill: 'forwards' });
    const leaving = newsCard.animate(
      quick ? [{ opacity: 1 }, { opacity: 0 }] : [newsCardAtRest(), { ...newsCardAway(), opacity: 0 }],
      { duration, easing: tokenText('--ease-out'), fill: 'forwards' },
    );
    // A cancelled animation (the dialog was closed some other way) still has to leave the dialog closed.
    leaving.finished.then(() => news.close(), () => news.close());
  }

  // Only the feed takes wheel, touch and scroll keys: the page behind stays where it is.
  function holdPage(event) {
    if (!event.target.closest('.wn-feed')) event.preventDefault();
  }

  function onScroll() {
    root.classList.add('is-scrolling');
    clearTimeout(scrollIdleTimer);
    scrollIdleTimer = setTimeout(() => root.classList.remove('is-scrolling'), SCROLL_IDLE_MS);

    if (frameQueued) return;
    frameQueued = true;
    requestAnimationFrame(() => {
      frameQueued = false;
      // Scrolled past the story (for example by dragging the scrollbar): end the tour.
      if (window.scrollY > storyStart() + storyRange() + 1) stopTour();
      showChapter(chapterFromScroll());
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('wheel', stopTour, { passive: true });
  window.addEventListener('touchstart', stopTour, { passive: true });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuIsOpen()) {
      setMenuOpen(false);
      langButton.focus();
      return;
    }
    if (!SCROLL_KEYS.has(event.key)) return;
    // Space on a button or link activates it instead of scrolling the page.
    if (event.key === ' ' && event.target.closest('button, a')) return;
    stopTour();
  });

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.top-lang')) setMenuOpen(false);
    // Placeholder links lead nowhere yet: keep them from jumping to the top of the page.
    if (event.target.closest('a[href="#"]')) event.preventDefault();
  });

  newsOpenLink.addEventListener('click', openNews);
  news.addEventListener('click', (event) => {
    if (event.target.closest('[data-news-close]')) closeNews();
  });
  news.addEventListener('cancel', (event) => {
    event.preventDefault(); // Escape: leave with the same animation as the close button
    closeNews();
  });
  news.addEventListener('close', () => {
    newsParts.forEach((el) => el.getAnimations().forEach((animation) => animation.cancel()));
    newsClosing = false;
    newsOpenLink.focus({ preventScroll: true }); // Safari does not focus a clicked link, so the dialog cannot hand focus back by itself
  });
  news.addEventListener('wheel', holdPage, { passive: false });
  news.addEventListener('touchmove', holdPage, { passive: false });
  news.addEventListener('keydown', (event) => {
    if (!SCROLL_KEYS.has(event.key)) return;
    if (event.key === ' ' && event.target.closest('button')) return; // Space presses the close button
    holdPage(event);
  });

  langButton.addEventListener('click', () => setMenuOpen(!menuIsOpen()));
  langMenu.addEventListener('click', () => setMenuOpen(false));
  themeButton.addEventListener('click', toggleNight);

  dots.forEach((dot, index) => dot.addEventListener('click', () => scrollToChapter(index)));
  // A product asks for a chapter (a chat picked in the app window, a page picked in the Relay window): the page scrolls to it.
  document.addEventListener('chapteropen', (event) => {
    event.preventDefault();
    stopTour();
    scrollToChapter(event.detail.index);
  });

  // A plain click on a tab changes the product in place; a click with a modifier key opens its address as usual.
  tabsNav.addEventListener('click', (event) => {
    const tab = event.target.closest('.ptab');
    if (!tab || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showProduct(tab.dataset.product, true);
  });
  // Back and forward: the address decides the product, and keeps naming the chapter that is open.
  window.addEventListener('popstate', () => {
    showProduct(productAtAddress());
    syncHash();
  });
  new ResizeObserver(movePill).observe(tabsNav);

  playButton.addEventListener('click', () => {
    if (tourTimer) stopTour();
    else startTour();
  });

  new ResizeObserver(fitDevice).observe(stage);
  narrow.addEventListener('change', fitDevice);

  // ----- Start-up -----
  // The page is still undrawn here (class "booting", set in the head of index.html). Size, theme and chapter
  // are applied first; only then is the page shown, already in its final state.

  // A reload opens the chapter named in the address, not a scroll offset the browser remembered and applies late.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  setNight(storedNight());
  tabs.forEach((tab) => tab.setAttribute('href', tab.href));   // absolute from now on: the address will change
  showProduct(products.has(root.dataset.product) ? root.dataset.product : firstProduct);
  tabsNav.classList.add('ptabs-live');   // the pill is in place: from here on it slides
  fitDevice();
  const linkedChapter = chapterNames.indexOf(location.hash.slice(1).toLowerCase());
  if (linkedChapter > 0 && linkedChapter < count) {
    window.scrollTo({ top: chapterTop(linkedChapter), behavior: 'instant' });
  }
  showChapter(chapterFromScroll());
  void stage.offsetWidth; // settles the styles while transitions are still off
  root.classList.remove('booting');
})();
