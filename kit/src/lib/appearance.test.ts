import { describe, expect, it } from 'vitest';
import page from '../../index.html?raw';
import { ACCENTS } from './settings';
import { APPEARANCE } from './appearance';

/** The script of kit/index.html that sets the stored choice before the first paint. */
function boot(stored: string) {
  const script = /<script>([\s\S]*?)<\/script>/.exec(page)?.[1];
  if (!script) throw new Error('no boot script in index.html');
  const root = document.documentElement;
  root.setAttribute('data-accent', 'blue');
  localStorage.setItem('ui-accent', stored);
  new Function(script)();
  return [root.getAttribute('data-accent'), root.style.getPropertyValue('--ui-accent-seed')];
}

describe('accent before the first paint', () => {
  it.each(ACCENTS)('sets the preset %s', (name) => {
    expect(boot(name)).toEqual([name, '']);
  });

  it('drops a seed of the markup for a stored preset, which it would beat', () => {
    document.documentElement.style.setProperty('--ui-accent-seed', '#ff6600');
    expect(boot('teal')).toEqual(['teal', '']);
  });

  it('sets a custom colour and its seed', () => {
    expect(boot('#FF6600')).toEqual(['custom', '#ff6600']);
  });

  it.each(['#f60', 'ff6600', '#ff66001', 'custom', 'neon', 'blue ', 'null', ''])('keeps the markup for %j', (bad) => {
    expect(boot(bad)).toEqual(['blue', '']);
  });
});

describe('size before the first paint', () => {
  function boot(stored: string | null, markup?: string) {
    const script = /<script>([\s\S]*?)<\/script>/.exec(page)?.[1];
    if (!script) throw new Error('no boot script in index.html');
    const root = document.documentElement;
    if (markup) root.setAttribute('data-scale', markup);
    if (stored !== null) localStorage.setItem('ui-scale', stored);
    new Function(script)();
    return root.getAttribute('data-scale');
  }

  it.each(['small', 'large'])('sets %s', (name) => {
    expect(boot(name)).toBe(name);
  });

  it('removes the attribute of the markup for a stored medium', () => {
    expect(boot('medium', 'large')).toBeNull();
  });

  it.each([null, '', 'huge', 'Small', 'null'])('keeps the markup for %j', (bad) => {
    expect(boot(bad)).toBeNull();
    expect(boot(bad, 'large')).toBe('large');
  });
});

describe('size values', () => {
  it.each([null, undefined, 1, {}, '', 'Large'])('rejects %j', (bad) => {
    expect(APPEARANCE.scale.parse(bad)).toBeNull();
  });
});

describe('screen before the first paint', () => {
  function boot(stored: string | null, markup?: string) {
    const script = /<script>([\s\S]*?)<\/script>/.exec(page)?.[1];
    if (!script) throw new Error('no boot script in index.html');
    const root = document.documentElement;
    if (markup) root.setAttribute('data-screen', markup);
    if (stored !== null) localStorage.setItem('ui-screen', stored);
    new Function(script)();
    return root.getAttribute('data-screen');
  }

  it('sets tv', () => {
    expect(boot('tv')).toBe('tv');
  });

  it('removes the attribute of the markup for a stored auto', () => {
    expect(boot('auto', 'tv')).toBeNull();
  });

  it.each([null, '', 'phone', 'TV', 'null'])('keeps the markup for %j', (bad) => {
    expect(boot(bad)).toBeNull();
    expect(boot(bad, 'tv')).toBe('tv');
  });

  it('leaves window.screen alone', () => {
    const before = window.screen;
    boot('tv');
    expect(window.screen).toBe(before);
  });
});

describe('screen values', () => {
  it.each([null, undefined, 1, {}, '', 'TV'])('rejects %j', (bad) => {
    expect(APPEARANCE.screen.parse(bad)).toBeNull();
  });
});

describe('accent values', () => {
  it.each([null, undefined, 7, {}, '#12345', 'Blue'])('rejects %j', (bad) => {
    expect(APPEARANCE.accent.parse(bad)).toBeNull();
  });
});
