import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const html = read('index.html');
const css = read('style.css');
const js = read('script.js');
const CANONICAL = 'https://compass-tea-spice.vercel.app/';

test('one h1 and a title of 30 to 60 characters', () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  const title = html.match(/<title>([^<]+)<\/title>/)[1];
  assert.ok(title.length >= 30 && title.length <= 60, `title is ${title.length}`);
});

test('meta description is 120 to 160 characters and says concept', () => {
  const d = html.match(/<meta name="description" content="([^"]+)"/)[1];
  assert.ok(d.length >= 120 && d.length <= 160, `description is ${d.length}`);
  assert.match(d, /concept/i);
});

test('canonical, og:url and the sitemap agree', () => {
  assert.ok(html.includes(`<link rel="canonical" href="${CANONICAL}">`));
  assert.ok(html.includes(`<meta property="og:url" content="${CANONICAL}">`));
  assert.ok(html.includes(`content="${CANONICAL}assets/og.jpg"`));
  assert.ok(html.includes('name="twitter:card" content="summary_large_image"'));
  assert.ok(read('sitemap.xml').includes(`<loc>${CANONICAL}</loc>`));
});

test('every img has alt, width and height', () => {
  const imgs = html.match(/<img\b[^>]*>/g);
  assert.ok(imgs.length >= 11);
  for (const tag of imgs) {
    assert.match(tag, /\balt="/, tag);
    assert.match(tag, /\bwidth="\d+"/, tag);
    assert.match(tag, /\bheight="\d+"/, tag);
  }
});

test('local assets referenced by the page and styles exist', () => {
  const refs = [
    ...html.matchAll(/(?:src|href)="(?!https?:|#|data:|mailto:|tel:)([^"?]+)/g),
    ...css.matchAll(/url\('(?!data:)([^')]+)'\)/g),
    ...html.matchAll(/"three": "\.\/([^"]+)"/g),
  ].map((m) => m[1]);
  assert.ok(refs.length > 5);
  for (const r of refs) assert.ok(existsSync(join(root, r)), `missing ${r}`);
});

test('no placeholder text left in', () => {
  for (const [name, text] of [['index.html', html], ['script.js', js], ['style.css', css]]) {
    assert.doesNotMatch(text, /lorem ipsum|\bTODO\b|\bFIXME\b/i, name);
  }
});

test('no reviews, ratings or prices in the page', () => {
  assert.doesNotMatch(html, /★|\breview(s)?\b|\brating\b|Rs\.?\s?\d|LKR\s?\d|\$\d/i);
});

test('contacts live only in CONFIG', () => {
  assert.doesNotMatch(html, /94763651998|76 365 1998|info@compassdigital/);
  const cfg = js.slice(0, js.indexOf('};') + 2);
  assert.match(cfg, /whatsapp: '94763651998'/);
  assert.match(cfg, /email: 'info@compassdigital\.space'/);
  const rest = js.slice(js.indexOf('};') + 2);
  assert.doesNotMatch(rest, /94763651998|info@compassdigital/);
});

test('JSON-LD parses and calls the brand a fictional concept', () => {
  const raw = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  const data = JSON.parse(raw);
  const org = data['@graph'].find((n) => n['@type'] === 'Organization');
  assert.match(org.description, /fictional/);
  assert.equal(org.address, undefined);
  assert.equal(org.aggregateRating, undefined);
});

test('the start call comes after every top-level const', () => {
  const lines = js.split('\n');
  const startAt = lines.findIndex((l) => /^startLeafquill\(\);/.test(l));
  assert.ok(startAt > 0, 'startLeafquill(); is called at top level');
  const lastConst = lines.reduce((acc, l, i) => (/^const /.test(l) ? i : acc), -1);
  assert.ok(startAt > lastConst, 'start call is after the last top-level const');
  assert.equal(lines.slice(startAt + 1).filter((l) => l.trim()).length, 0, 'nothing after the start call');
});

test('the dial lists eight stops matching the sections', () => {
  const stops = [...html.matchAll(/<li style="--k:(\d)"><a href="#([a-z]+)">/g)];
  assert.equal(stops.length, 8);
  for (const [, , id] of stops) {
    if (id === 'top') continue;
    assert.ok(html.includes(`id="${id}"`), `section ${id}`);
  }
});

test('the order form has its blanks and sends nowhere by itself', () => {
  for (const name of ['weight', 'tea', 'spice', 'packing', 'date', 'card', 'name', 'phone']) {
    assert.ok(html.includes(`name="${name}"`), name);
  }
  assert.doesNotMatch(html, /<form[^>]*action=/);
  assert.match(js, /wa\.me\/\$\{CONFIG\.whatsapp\}\?text=/);
});

/* ---------- the 3D scene, built in Node ---------- */
const THREE = await import('../assets/vendor/three.bundle.js');
const { createWorld } = await import('../world.js');
const { cameraAt, storyState, STORY_LENGTH, PANEL_COUNT } = await import('../path.js');

const stubCanvas = (w, h) => {
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) });
  return { width: w, height: h, style: {}, getContext: () => ctx };
};

test('the world builds with five photo panels and a chest', () => {
  const world = createWorld(THREE, { makeCanvas: stubCanvas });
  assert.equal(world.panels.length, PANEL_COUNT);
  assert.ok(world.chest.isObject3D);
  world.resize(1280, 720);
  assert.ok(Math.abs(world.camera.aspect - 1280 / 720) < 1e-9);
});

test('the camera path is finite, smooth and keeps off the chest', () => {
  let prev = null;
  let maxStep = 0;
  for (let i = 0; i <= 3500; i++) {
    const T = (i / 3500) * STORY_LENGTH;
    const { pos: position, target, fov } = cameraAt(T);
    for (const v of [...position, ...target, fov]) assert.ok(Number.isFinite(v), `T=${T}`);
    const r = Math.hypot(position[0], position[2]);
    assert.ok(r > 2.6 || position[1] > 2.3, `camera too close to the chest at T=${T.toFixed(3)}`);
    if (prev) maxStep = Math.max(maxStep, Math.hypot(position[0] - prev[0], position[1] - prev[1], position[2] - prev[2]));
    prev = position;
  }
  assert.ok(maxStep < 0.1, `largest jump between samples ${maxStep}`);
});

test('the story opens the lid, lifts the quills and ties the ribbon', () => {
  assert.ok(storyState(0.5).lid < 0.3);
  assert.ok(storyState(4.5).lid > 1.5, 'lid open during packing');
  assert.ok(storyState(3.5).quills > 0.5, 'quills lifted during spices');
  assert.ok(storyState(6.2).lid < 0.05, 'lid shut for the gift');
  assert.ok(storyState(6.2).ribbon > 0.99, 'ribbon tied for the gift');
  assert.equal(storyState(0).chapter, 0);
  assert.equal(storyState(STORY_LENGTH).chapter, 6);
  const world = createWorld(THREE, { makeCanvas: stubCanvas });
  for (let T = 0; T <= STORY_LENGTH; T += 0.05) {
    world.update(storyState(T), { time: T, yaw: 0.3, tilt: 0.1 });
    const p = world.camera.position;
    assert.ok([p.x, p.y, p.z].every(Number.isFinite));
  }
});
