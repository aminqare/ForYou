import { drawStarGame } from './garden-show.js';
const day = 86_400_000;
const maxAge = 18_263;
const form = document.querySelector('form');
const planted = document.querySelector('#planted');
const age = document.querySelector('#age');
const timeline = document.querySelector('#timeline');
const years = document.querySelector('#years');
const previewAge = document.querySelector('#preview-age');
const season = document.querySelector('#season');
const status = document.querySelector('#status');
const shareUrl = document.querySelector('#share-url');
const timelapse = document.querySelector('#timelapse');
const tourStops = [0, 92, 184, 276, 365, 730, 1826, 3652, 9131, maxAge];
const wishes = [];
let tourStart;
let tourIndex = -1;
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const sharedApi = 'https://foryou-data.aminqare.chatgpt.site/api/tree';
const inviteStorageKey = 'for-you-invite';
let invite;
let saving = false;
let readVersion = 0;
let start;
let preview;
let displayed = 0;
let frame;
let lastDay;

function today() {
  const local = new Date();
  return Date.UTC(local.getFullYear(), local.getMonth(), local.getDate());
}

function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return undefined;
  const time = Date.parse(value + 'T00:00:00Z');
  if (Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value && time <= today()) return time;
}

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const random = seeded(91);
const stars = Array.from({ length: 95 }, () => [random(), random() * .78, random(), random() * 6.28]);
const palettes = [
  ['Winter', '#a8a6da', '#dedaf9', '#f0d7e5', '#25436b'],
  ['Spring', '#a84271', '#eb91a9', '#ffe0c9', '#67395c'],
  ['Summer', '#317568', '#68ac8a', '#b9db9a', '#21505a'],
  ['Autumn', '#9d4f54', '#df885d', '#ffd191', '#79464a'],
];

function update() {
  lastDay = today();
  planted.max = new Date(lastDay).toISOString().slice(0, 10);
  const elapsed = start === undefined ? 0 : (lastDay - start) / day;
  const days = preview ?? elapsed;
  timeline.hidden = start === undefined;
  if (start !== undefined) {
    years.value = Math.min(days, maxAge);
    age.textContent = preview === undefined
      ? `${elapsed === 0 ? 'Day one together' : `${elapsed.toLocaleString()} ${elapsed === 1 ? 'day' : 'days'} together`}`
      : 'A glimpse of what we could grow.';
    previewAge.textContent = days < 366 ? `Day ${days.toLocaleString()}` : `Year ${Math.floor(days / 365.2425)}`;
  }
  const month = new Date(start === undefined ? lastDay : (preview === undefined ? lastDay : start + days * day)).getUTCMonth();
  const palette = palettes[Math.floor((month + 1) / 3) % 4];
  season.textContent = start === undefined ? 'Plant it with your date' : `${palette[0]} · Amin & Narges`;
  return { days, palette };
}

let scene = update();

function paint(seconds) {
  const width = 380;
  const height = 420;
  const phase = reducedMotion.matches ? 0 : seconds;
  const target = start === undefined ? .11 : .15 + .85 * Math.log1p(Math.min(scene.days, maxAge) / 150) / Math.log1p(maxAge / 150);
  displayed = reducedMotion.matches ? target : displayed + (target - displayed) * .075;
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#15162e');
  sky.addColorStop(.65, scene.palette[4]);
  sky.addColorStop(1, '#b36d83');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const halo = ctx.createRadialGradient(284, 86, 4, 284, 86, 85);
  halo.addColorStop(0, '#fde4bf9e');
  halo.addColorStop(1, '#fde4bf00');
  ctx.fillStyle = halo;
  ctx.fillRect(190, 0, 185, 180);
  ctx.fillStyle = '#ffdfb6';
  ctx.beginPath();
  ctx.arc(284, 86, 24, 0, 2 * Math.PI);
  ctx.fill();
  for (const [x, y, size, offset] of stars) {
    ctx.fillStyle = `rgba(255,222,210,${.38 + Math.sin(phase * 1.4 + offset) * .24})`;
    ctx.fillRect(x * width, y * height, 1 + size, 1 + size);
  }

  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = ['#59405d', '#3b304a', '#22263b'][layer];
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 4) {
      ctx.lineTo(x, 310 + layer * 24 + Math.sin(x / (35 + layer * 22) + layer * 3) * (17 - 3 * layer));
    }
    ctx.lineTo(width, height);
    ctx.fill();
  }

  // Moonlight travels across a little pond at the foot of the tree.
  ctx.fillStyle = '#29354b';
  ctx.beginPath();
  ctx.ellipse(281, 365, 99, 15, -.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1;
  for (let line = 0; line < 11; line++) {
    const drift = Math.sin(line * 2.8 + phase * 1.6) * 8;
    const span = 7 + line * 2.6;
    ctx.strokeStyle = line % 3 === 0 ? '#e8af9a92' : '#9d8ed278';
    ctx.beginPath();
    ctx.moveTo(287 + drift - span, 354 + line * 1.8);
    ctx.lineTo(287 + drift + span, 354 + line * 1.8);
    ctx.stroke();
  }

  const meadow = seeded(214);
  for (let i = 0; i < 32; i++) {
    const x = 14 + meadow() * 350;
    const y = 378 + meadow() * 33;
    const stem = 3 + meadow() * 8;
    ctx.fillStyle = '#53636a';
    ctx.fillRect(x, y - stem, 1, stem);
    ctx.fillStyle = scene.palette[1 + i % 3];
    ctx.fillRect(x - 1, y - stem - 1, 3, 2);
  }
  const leaves = [];
  function branch(x, y, angle, length, weight, level, id) {
    const growth = Math.min(1, Math.max(0, displayed * 6 - level * .82));
    const bend = Math.sin(phase * 1.2 + level + x * .02) * level * .004;
    const endX = x + Math.sin(angle + bend) * length * growth;
    const endY = y - Math.cos(angle + bend) * length * growth;
    ctx.strokeStyle = level < 2 ? '#6d4b52' : '#9a6369';
    ctx.lineWidth = Math.max(.85, weight * growth);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (endX - x) * .27, y + (endY - y) * .61, endX, endY);
    ctx.stroke();
    if (level < 6 && growth >= .98) {
      const fork = .25 + seeded(208 + (id * 2654435761 >>> 0))() * .38;
      branch(endX, endY, angle - fork, length * .76, weight * .68, level + 1, id * 2);
      branch(endX, endY, angle + fork * 1.12, length * .79, weight * .66, level + 1, id * 2 + 1);
    }
    if (level >= 2 && growth > .12) leaves.push([endX, endY, level, growth]);
  }
  branch(190, 365, -.055, 78, 13, 0, 1);

  const leafRandom = seeded(901);
  const winter = scene.palette[0] === 'Winter';
  for (const [x, y, level, growth] of leaves) {
    const count = winter ? 4 : 16;
    for (let i = 0; i < count; i++) {
      const theta = leafRandom() * Math.PI * 2;
      const spread = Math.sqrt(leafRandom()) * (level < 5 ? 13 : 19) * growth;
      const size = 1 + leafRandom() * (winter ? 2 : 5);
      ctx.fillStyle = scene.palette[1 + i % 3];
      ctx.globalAlpha = .38 + leafRandom() * .53;
      ctx.fillRect(Math.round(x + Math.cos(theta) * spread), Math.round(y + Math.sin(theta) * spread * .68), size, size * .72);
    }
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 16; i++) {
    const x = (i * 41.5 + phase * (5 + i % 3)) % width;
    const y = 240 + Math.sin(i * 3.2 + phase * .85) * 108;
    ctx.fillStyle = i % 3 ? '#f5bcaaab' : '#ffebbe';
    ctx.fillRect(x, y, 1.4, 1.4);
  }

  for (const wish of wishes) {
    const travel = reducedMotion.matches ? .42 : Math.min(1, (seconds - wish.time) / 7);
    const x = wish.x + Math.sin(travel * 6 + wish.x) * 14 * travel;
    const y = wish.y - travel * (wish.y + 12);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 27);
    glow.addColorStop(0, '#ffc978a3');
    glow.addColorStop(1, '#ffc97800');
    ctx.globalAlpha = Math.min(1, (1 - travel) * 3);
    ctx.fillStyle = glow;
    ctx.fillRect(x - 27, y - 27, 54, 54);
    ctx.fillStyle = '#ffc17f';
    ctx.beginPath();
    ctx.roundRect(x - 4, y - 5, 8, 11, 2);
    ctx.fill();
    ctx.fillStyle = '#fff0ac';
    ctx.fillRect(x - 2, y, 4, 4);
    ctx.globalAlpha = 1;
  }
}

function tick(timestamp) {
  if (tourStart !== undefined) {
    const next = Math.min(tourStops.length - 1, Math.floor((timestamp - tourStart) / 1400));
    if (tourIndex !== next) {
      tourIndex = next;
      preview = tourStops[next];
      scene = update();
      if (next === tourStops.length - 1) stopTour();
    }
  }
  if (today() !== lastDay) scene = update();
  if (!reducedMotion.matches) {
    while (wishes.length && timestamp / 1000 - wishes[0].time >= 7) wishes.shift();
  }
  paint(timestamp / 1000);
  drawStarGame(ctx, timestamp / 1000, reducedMotion.matches);
  frame = document.hidden || (reducedMotion.matches && tourStart === undefined) ? undefined : requestAnimationFrame(tick);
}

function refresh() {
  scene = update();
  if (frame === undefined && !document.hidden) frame = requestAnimationFrame(tick);
}

function stored(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function remember(key, value) {
  try { localStorage.setItem(key, value); } catch {}
}

function dateString(time) {
  return new Date(time).toISOString().slice(0, 10);
}

async function sharedDate(method, key, date) {
  const headers = { Authorization: 'Bearer ' + key };
  if (method === 'PUT') headers['Content-Type'] = 'application/json';
  const response = await fetch(sharedApi, {
    method, headers,
    body: method === 'PUT' ? JSON.stringify({ date }) : undefined,
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('Shared date temporarily unavailable');
  return (await response.json()).date;
}

async function load() {
  if (saving) return;
  const version = ++readVersion;
  const url = new URL(location.href);
  const incoming = new URLSearchParams(url.hash.slice(1)).get('garden');
  const candidate = incoming ?? stored(inviteStorageKey);
  const nextInvite = /^[a-f0-9]{64}$/.test(candidate ?? '') ? candidate : undefined;
  invite = nextInvite;
  const date = nextInvite
    ? stored('for-you-date:' + nextInvite)
    : url.searchParams.get('since') ?? stored('for-you-planted');
  if (parseDate(date) !== start) {
    stopTour();
    start = parseDate(date);
    preview = undefined;
  }
  planted.value = start === undefined ? '' : dateString(start);
  refresh();
  if (!nextInvite) return;
  try {
    const remote = await sharedDate('GET', nextInvite);
    if (version !== readVersion) return;
    const parsed = parseDate(remote);
    if (parsed === undefined) return;
    remember(inviteStorageKey, nextInvite);
    remember('for-you-date:' + nextInvite, remote);
    if (parsed !== start) {
      stopTour();
      start = parsed;
      planted.value = remote;
      preview = undefined;
      refresh();
    }
  } catch {
    if (version === readVersion) status.textContent = start === undefined
      ? 'Could not open the shared tree. Reopen the invite to try again.'
      : 'Showing the last saved date. Could not connect to your shared tree.';
  }
}

async function saveShared(date) {
  const key = invite ?? Array.from(crypto.getRandomValues(new Uint8Array(32)),
    byte => byte.toString(16).padStart(2, '0')).join('');
  await sharedDate('PUT', key, date);
  invite = key;
  remember(inviteStorageKey, key);
  remember('for-you-date:' + key, date);
  return key;
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const chosen = parseDate(planted.value);
  if (chosen === undefined || saving) return;
  saving = true;
  readVersion++;
  form.querySelector('button').disabled = true;
  status.textContent = 'Saving your shared date…';
  try {
    await saveShared(dateString(chosen));
    const url = new URL(location.href);
    url.searchParams.delete('since');
    history.replaceState(null, '', url);
    stopTour();
    start = chosen;
    preview = undefined;
    displayed = 0;
    shareUrl.hidden = true;
    status.textContent = 'Date saved. Copy your invite link to open this tree on another device.';
    refresh();
  } catch {
    status.textContent = 'Could not save the shared date. Try again in a moment.';
  } finally {
    saving = false;
    form.querySelector('button').disabled = false;
  }
});

function stopTour() {
  tourStart = undefined;
  tourIndex = -1;
  timelapse.textContent = 'Play 50 years';
}

timelapse.addEventListener('click', () => {
  if (tourStart !== undefined) {
    stopTour();
  } else {
    tourStart = performance.now();
    timelapse.textContent = 'Stop time-lapse';
    refresh();
  }
});

function sendWish(x, y) {
  wishes.push({ x, y, time: performance.now() / 1000 });
  if (wishes.length > 12) wishes.shift();
  status.textContent = 'A wish is in the sky.';
  refresh();
}

document.addEventListener('garden-update', refresh);
document.querySelector('#lantern').addEventListener('click', () => sendWish(154, 345));
canvas.addEventListener('click', event => {
  const bounds = canvas.getBoundingClientRect();
  sendWish((event.clientX - bounds.left) / bounds.width * canvas.width,
    (event.clientY - bounds.top) / bounds.height * canvas.height);
});

years.addEventListener('input', () => {
  stopTour();
  preview = Number(years.value);
  refresh();
});
document.querySelector('#today').addEventListener('click', () => {
  stopTour();
  preview = undefined;
  refresh();
});
document.querySelector('#share').addEventListener('click', async () => {
  if (start === undefined || saving) return;
  saving = true;
  try {
    if (!invite) {
      await saveShared(dateString(start));
    }
    const url = new URL('tree.html', location.href);
    url.hash = new URLSearchParams({ garden: invite }).toString();
    try {
      await navigator.clipboard.writeText(url.href);
      status.textContent = 'Private invite link copied.';
    } catch {
      shareUrl.value = url.href;
      shareUrl.hidden = false;
      shareUrl.select();
      status.textContent = 'Copy the selected private invite link.';
    }
  } catch {
    status.textContent = 'Could not create your invite link. Try again in a moment.';
  } finally {
    saving = false;
  }
});
window.addEventListener('popstate', load);
window.addEventListener('focus', () => { if (invite) load(); });
document.addEventListener('visibilitychange', refresh);
reducedMotion.addEventListener('change', refresh);
load();
