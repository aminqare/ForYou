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
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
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
  ['Winter', '#a8a6da', '#dedaf9', '#f0d7e5'],
  ['Spring', '#a84271', '#eb91a9', '#ffe0c9'],
  ['Summer', '#317568', '#68ac8a', '#b9db9a'],
  ['Autumn', '#9d4f54', '#df885d', '#ffd191'],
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
  sky.addColorStop(.65, '#3f2a52');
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

  const branchRandom = seeded(208);
  const leaves = [];
  function branch(x, y, angle, length, weight, level) {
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
      const fork = .25 + branchRandom() * .38;
      branch(endX, endY, angle - fork, length * .76, weight * .68, level + 1);
      branch(endX, endY, angle + fork * 1.12, length * .79, weight * .66, level + 1);
    }
    if (level >= 2 && growth > .12) leaves.push([endX, endY, level, growth]);
  }
  branch(190, 365, -.055, 78, 13, 0);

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
}

function tick(timestamp) {
  if (today() !== lastDay) scene = update();
  paint(timestamp / 1000);
  frame = reducedMotion.matches || document.hidden ? undefined : requestAnimationFrame(tick);
}

function refresh() {
  scene = update();
  if (frame === undefined && !document.hidden) frame = requestAnimationFrame(tick);
}

function load() {
  const fromLink = new URL(location.href).searchParams.get('since');
  let saved;
  try { saved = localStorage.getItem('for-you-planted'); } catch {}
  start = parseDate(fromLink) ?? parseDate(saved);
  planted.value = start === undefined ? '' : new Date(start).toISOString().slice(0, 10);
  preview = undefined;
  refresh();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const chosen = parseDate(planted.value);
  if (chosen === undefined) return;
  const url = new URL(location.href);
  url.searchParams.set('since', planted.value);
  history.pushState(null, '', url);
  try { localStorage.setItem('for-you-planted', planted.value); } catch {}
  start = chosen;
  preview = undefined;
  displayed = 0;
  shareUrl.hidden = true;
  status.textContent = 'Your tree is planted.';
  refresh();
});

years.addEventListener('input', () => {
  preview = Number(years.value);
  refresh();
});
document.querySelector('#today').addEventListener('click', () => {
  preview = undefined;
  refresh();
});
document.querySelector('#share').addEventListener('click', async () => {
  if (start === undefined) return;
  const url = new URL(location.href);
  url.searchParams.set('since', new Date(start).toISOString().slice(0, 10));
  try {
    await navigator.clipboard.writeText(url.href);
    status.textContent = 'Tree link copied.';
  } catch {
    shareUrl.value = url.href;
    shareUrl.hidden = false;
    shareUrl.select();
    status.textContent = 'Copy the selected link to share your tree.';
  }
});
window.addEventListener('popstate', load);
document.addEventListener('visibilitychange', refresh);
reducedMotion.addEventListener('change', refresh);
load();
