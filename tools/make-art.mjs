// Draws every picture of the demo chats as an SVG file in assets/art. Run: node tools/make-art.mjs
// The pictures are generated from the seeds below, so a run always gives the same files.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'art');
fs.mkdirSync(out, { recursive: true });

const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const n = (value) => +value.toFixed(1);
const save = (name, w, h, body) => fs.writeFileSync(path.join(out, `${name}.svg`),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>\n`);
const fade = (id, from, to, angle = 90) => `<linearGradient id="${id}" gradientTransform="rotate(${angle} .5 .5)"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
const glyph = (x, y, size, text) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" dominant-baseline="central" font-family="Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif">${text}</text>`;

// Article cards: a gradient, soft discs and a glass tile with one symbol.
const cards = {
  fast: [['#4aa8ff', '#2b6fe8', '⚡'], ['#57d0ff', '#2f8bf0', '🔎'], ['#7aa5ff', '#5a5fe8', '📜'], ['#39c6c0', '#2b8fe0', '💬']],
  secure: [['#5fd38a', '#1f9d6a', '🔐'], ['#8fd66a', '#2fa35a', '👆'], ['#49c9a8', '#1f8f8a', '🔑'], ['#b5d95a', '#4aa84a', '💻']],
  powerful: [['#a48bff', '#6a4ff0', '🎥'], ['#c58bff', '#8a4fe8', '🖼️'], ['#8b9bff', '#4f5fe0', '🎬'], ['#e08bff', '#9a4fd8', '🗺️']],
  private: [['#5fd3b0', '#1f9d8a', '🙈'], ['#6ad6d6', '#2f93a3', '🏷️'], ['#8fd66a', '#3fa35a', '⏱️'], ['#f0b45a', '#e07a3a', '🚫']],
  cloud: [['#6fc3ff', '#3a8ff0', '✍️'], ['#8fd0ff', '#4aa0e8', '☁️'], ['#5fb0f0', '#3a6fd0', '🖥️'], ['#7fe0e8', '#3aa0c8', '⬇️']],
  creative: [['#ff8fc0', '#f0508f', '🎨'], ['#ffb08f', '#f0606a', '🦄'], ['#f08fff', '#b050e0', '✒️'], ['#ffd08f', '#f0806a', '🧩']],
};
Object.entries(cards).forEach(([chat, list], row) => list.forEach(([from, to, symbol], index) => {
  const rnd = random(row * 10 + index + 1);
  const discs = Array.from({ length: 5 }, () => `<circle cx="${n(rnd() * 640)}" cy="${n(rnd() * 640)}" r="${n(60 + rnd() * 150)}" fill="#fff" fill-opacity="${n(.06 + rnd() * .1)}"/>`).join('');
  save(`card-${chat}-${index + 1}`, 640, 640, `<defs>${fade('g', from, to, 60)}</defs><rect width="640" height="640" fill="url(#g)"/>${discs}`
    + `<rect x="190" y="190" width="260" height="260" rx="64" fill="#fff" fill-opacity=".24" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>${glyph(320, 324, 150, symbol)}`);
}));

// Landscapes: sky, sun, and bands of hills or water.
const bands = (rnd, w, h, top, colours) => colours.map((colour, i) => {
  const base = top + ((h - top) * i) / colours.length;
  let d = `M0 ${h}V${n(base)}`;
  for (let x = 0; x <= w; x += w / 8) d += `L${n(x)} ${n(base + Math.sin(x / 70 + i * 2 + rnd() * 2) * 14 * (1 + i * .3))}`;
  return `<path d="${d}V${h}z" fill="${colour}"/>`;
}).join('');
const scene = (name, w, h, seed, sky, sun, colours) => {
  const rnd = random(seed);
  save(name, w, h, `<defs>${fade('s', sky[0], sky[1])}</defs><rect width="${w}" height="${h}" fill="url(#s)"/>`
    + `<circle cx="${n(w * (.25 + rnd() * .5))}" cy="${n(h * .3)}" r="${n(h * .09)}" fill="${sun}"/>${bands(rnd, w, h, h * .48, colours)}`);
};
scene('photo-coast-1', 640, 660, 11, ['#7cc4f5', '#d9f0fb'], '#fff6c9', ['#3d9bd6', '#2f86c4', '#f0d9a8', '#e6c88f']);
scene('photo-coast-2', 480, 480, 12, ['#ff9e7a', '#ffd9a0'], '#fff1d0', ['#c9647a', '#8f4a7a', '#4f3a6a']);
scene('photo-coast-3', 480, 480, 13, ['#5a7fd0', '#b9c9f0'], '#f5f7ff', ['#4a9a8a', '#3a7f6f', '#2f6a5a']);
scene('photo-ride', 560, 560, 14, ['#8fd0ff', '#e6f6ff'], '#fff3b0', ['#8fc97a', '#6fb35f', '#8a8f99', '#6f747f']);
scene('photo-upload', 600, 370, 15, ['#2f6fe0', '#6fb8ff'], '#ffffff', ['#4f8ff0', '#3a78e0', '#2a60c8']);

// Rooms and stages are built from a few flat shapes.
save('photo-venue', 600, 600, `<defs>${fade('v', '#241a4a', '#0c0a1c')}</defs><rect width="600" height="600" fill="url(#v)"/>`
  + ['#ff5da2', '#6fb8ff', '#ffd166'].map((c, i) => `<path d="M${150 + i * 150} 0 ${40 + i * 170} 430h${180}z" fill="${c}" fill-opacity=".22"/>`).join('')
  + `<rect x="150" y="230" width="300" height="150" rx="8" fill="#6fb8ff" fill-opacity=".85"/><rect x="60" y="400" width="480" height="40" rx="6" fill="#3a2f66"/>`
  + Array.from({ length: 11 }, (_, i) => `<circle cx="${40 + i * 52}" cy="${540 + (i % 2) * 14}" r="30" fill="#0a0814"/>`).join(''));
save('photo-gig', 440, 330, `<defs>${fade('q', '#3a1450', '#120818')}</defs><rect width="440" height="330" fill="url(#q)"/>`
  + ['#ff5da2', '#ffd166', '#7ad0ff', '#ff5da2'].map((c, i) => `<path d="M${70 + i * 100} 0 ${10 + i * 110} 260h110z" fill="${c}" fill-opacity=".28"/>`).join('')
  + Array.from({ length: 9 }, (_, i) => `<circle cx="${24 + i * 49}" cy="${300 + (i % 2) * 10}" r="26" fill="#08040c"/>`).join(''));
save('photo-door', 640, 430, `<rect width="640" height="430" fill="#cfd6dd"/><rect y="360" width="640" height="70" fill="#9aa3ad"/>`
  + `<rect x="220" y="60" width="200" height="300" rx="6" fill="#3f6f8f"/><rect x="238" y="80" width="164" height="120" rx="4" fill="#5a8fb0"/><circle cx="398" cy="225" r="9" fill="#e9d28a"/>`
  + `<rect x="450" y="170" width="64" height="96" rx="8" fill="#2a2f36"/>`
  + Array.from({ length: 9 }, (_, i) => `<circle cx="${466 + (i % 3) * 16}" cy="${196 + Math.floor(i / 3) * 18}" r="5" fill="#8fe0a8"/>`).join(''));
save('photo-workshop', 480, 480, `<rect width="480" height="480" fill="#eef0f4"/><rect y="350" width="480" height="130" fill="#c9b8a0"/>`
  + `<rect x="70" y="70" width="340" height="210" rx="8" fill="#fff" stroke="#b8c0cc" stroke-width="6"/>`
  + ['#ffd166', '#ff8fc0', '#7ad0ff', '#a4dd7c', '#ffd166', '#d6a2ff'].map((c, i) => `<rect x="${100 + (i % 3) * 100}" y="${100 + Math.floor(i / 3) * 80}" width="70" height="56" rx="4" fill="${c}"/>`).join('')
  + `<rect x="90" y="330" width="300" height="24" rx="6" fill="#8a6f55"/>`);
const person = (x, y, size, skin, shirt) => `<circle cx="${x}" cy="${y}" r="${size}" fill="${skin}"/><path d="M${x - size * 1.9} ${y + size * 3.6}a${size * 1.9} ${size * 2.1} 0 0 1 ${size * 3.8} 0z" fill="${shirt}"/>`;
save('photo-team', 430, 600, `<defs>${fade('t', '#ffe2b8', '#ffb38a')}</defs><rect width="430" height="600" fill="url(#t)"/>`
  + [[110, 250, '#f0c8a0', '#5b6fe6'], [215, 220, '#c98a5f', '#e2579f'], [320, 250, '#f5d6b8', '#4fb060'], [160, 400, '#8a5a3c', '#f59e2e'], [270, 400, '#f0c8a0', '#3c9fd8']]
    .map(([x, y, skin, shirt]) => person(x, y, 38, skin, shirt)).join(''));
save('photo-face', 560, 560, `<defs>${fade('f', '#ffd3e4', '#ff9ecb')}</defs><rect width="560" height="560" fill="url(#f)"/>`
  + `<path d="M150 250a130 150 0 0 1 260 0v40H150z" fill="#4a2f2a"/>${person(280, 270, 104, '#f0c8a0', '#7748ff')}`
  + `<circle cx="244" cy="262" r="9" fill="#2a1f1c"/><circle cx="316" cy="262" r="9" fill="#2a1f1c"/><path d="M246 312q34 28 68 0" fill="none" stroke="#2a1f1c" stroke-width="7" stroke-linecap="round"/>`);

// Cats: one silhouette on five backdrops.
[['#ffd9a0', '#3a2f2a'], ['#bfe3ff', '#f08a3c'], ['#d9f0c0', '#6f6f78'], ['#ffd0e0', '#2a2a30'], ['#e6dcff', '#c98a5f']].forEach(([back, fur], i) => {
  save(`cat-${i + 1}`, 360, 360, `<rect width="360" height="360" fill="${back}"/><ellipse cx="180" cy="270" rx="100" ry="80" fill="${fur}"/><circle cx="180" cy="170" r="70" fill="${fur}"/>`
    + `<path d="M118 150 126 76l52 50zM242 150l-8-74-52 50z" fill="${fur}"/><circle cx="155" cy="168" r="10" fill="#fff"/><circle cx="205" cy="168" r="10" fill="#fff"/>`
    + `<circle cx="156" cy="169" r="5" fill="#1c1c1c"/><circle cx="206" cy="169" r="5" fill="#1c1c1c"/><path d="M172 190h16l-8 9z" fill="#f29aa8"/><path d="M276 300q60-20 40-90" fill="none" stroke="${fur}" stroke-width="22" stroke-linecap="round"/>`);
});

// Maps: blocks, a park, a river, streets and a pin in the middle.
[21, 22, 23].forEach((seed, i) => {
  const rnd = random(seed);
  const w = 640, h = 340;
  const streets = Array.from({ length: 7 }, (_, k) => (k % 2
    ? `<path d="M${n(60 + rnd() * 520)} 0l${n(-60 + rnd() * 120)} ${h}" stroke="#fff" stroke-width="${k < 2 ? 14 : 8}"/>`
    : `<path d="M0 ${n(30 + rnd() * 280)}l${w} ${n(-40 + rnd() * 80)}" stroke="#fff" stroke-width="${k < 2 ? 14 : 8}"/>`)).join('');
  const blocks = Array.from({ length: 14 }, () => `<rect x="${n(rnd() * 600)}" y="${n(rnd() * 300)}" width="${n(24 + rnd() * 50)}" height="${n(18 + rnd() * 36)}" rx="3" fill="#dfe1e6"/>`).join('');
  save(`map-${i + 1}`, w, h, `<rect width="${w}" height="${h}" fill="#eef0ea"/><path d="M${n(rnd() * 200)} ${h}q${n(120 + rnd() * 80)} ${n(-180 - rnd() * 60)} ${n(360 + rnd() * 100)} ${-h}" fill="none" stroke="#a9d6f5" stroke-width="34"/>`
    + `<rect x="${n(380 + rnd() * 120)}" y="${n(180 + rnd() * 60)}" width="150" height="100" rx="16" fill="#c9e6b8"/>${blocks}<g fill="none" stroke-linecap="round">${streets}</g>`
    + `<path d="M320 196c-26-34-40-52-40-74a40 40 0 0 1 80 0c0 22-14 40-40 74z" fill="#f0453c"/><circle cx="320" cy="122" r="15" fill="#fff"/>`);
});

console.log(`${fs.readdirSync(out).length} pictures in assets/art`);
