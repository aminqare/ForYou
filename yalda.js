const canvas = document.querySelector('canvas');
const stage = document.querySelector('.stage');
const letter = document.querySelector('#letter');
const action = document.querySelector('#action');
const status = document.querySelector('#status');
const ctx = canvas.getContext('2d');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const width = canvas.width;
const height = canvas.height;
const mask = document.createElement('canvas');
mask.width = width;
mask.height = height;
const ink = mask.getContext('2d', { willReadFrequently: true });
const tau = 2 * Math.PI;
const glyphs = '·:;+*x015';
const mix = (a, b, t) => a + (b - a) * t;
const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => { const t = clamp(value); return t * t * (3 - 2 * t); };

function random(seed) {
  return ((Math.imul(seed, 2654435761) >>> 0) % 1000003) / 1000003;
}

function samples(draw) {
  ink.clearRect(0, 0, width, height);
  draw();
  const data = ink.getImageData(0, 0, width, height).data;
  const result = [];
  for (let y = 1; y < height; y += 3) {
    for (let x = 1; x < width; x += 3) {
      const offset = (y * width + x) * 4;
      if (data[offset + 3] > 105) result.push({ x, y, rgb: Array.from(data.slice(offset, offset + 3)) });
    }
  }
  return result;
}

function outline(points, fill, edge) {
  ink.beginPath();
  points.forEach(([x, y], index) => index ? ink.lineTo(x, y) : ink.moveTo(x, y));
  ink.closePath();
  ink.fillStyle = fill;
  ink.fill();
  if (edge) { ink.strokeStyle = edge; ink.lineWidth = 4; ink.stroke(); }
}

function envelope() {
  const gold = ink.createLinearGradient(94, 157, 386, 310);
  gold.addColorStop(0, '#ddaf71');
  gold.addColorStop(.42, '#927048');
  gold.addColorStop(1, '#ffdca2');
  ink.fillStyle = gold;
  ink.fillRect(74, 125, 332, 207);
  outline([[79, 131], [401, 131], [401, 326], [79, 326]], '#4d3440', '#ffc67d');
  outline([[81, 132], [240, 241], [399, 132], [399, 324], [81, 324]], '#815844', '#f4c47e');
  outline([[81, 324], [240, 205], [399, 324]], '#9e6846', '#ffd394');
  outline([[81, 132], [399, 132], [240, 249]], gold, '#ffe3aa');
  const wax = ink.createRadialGradient(235, 238, 2, 240, 246, 24);
  wax.addColorStop(0, '#ffb39b');
  wax.addColorStop(.46, '#cf5769');
  wax.addColorStop(1, '#b13e55');
  ink.beginPath();
  ink.arc(240, 245, 26, 0, tau);
  ink.fillStyle = wax;
  ink.fill();
  ink.fillStyle = '#ffd1a2';
  ink.font = '23px Georgia';
  ink.textAlign = 'center';
  ink.fillText('♥', 240, 253);
}

function writtenLetter() {
  const blocks = [...letter.children];
  let y = 78;
  ink.fillStyle = '#ffe1b8';
  ink.textAlign = 'center';
  for (const block of blocks) {
    ink.font = block.tagName === 'H2' ? 'italic 26px Georgia' : '18px Georgia';
    let row = '';
    for (const word of block.textContent.trim().split(/\s+/)) {
      const next = row ? row + ' ' + word : word;
      if (row && ink.measureText(next).width > 325) {
        ink.fillText(row, 240, y);
        y += 26;
        row = word;
      } else row = next;
    }
    if (row) ink.fillText(row, 240, y);
    y += 43;
  }
}

function narcissus() {
  const stem = ink.createLinearGradient(213, 0, 255, 0);
  stem.addColorStop(0, '#345a44');
  stem.addColorStop(.65, '#7ca976');
  stem.addColorStop(1, '#b4bf77');
  ink.strokeStyle = stem;
  ink.lineCap = 'round';
  ink.lineWidth = 8;
  ink.beginPath();
  ink.moveTo(229, 410);
  ink.bezierCurveTo(250, 340, 221, 273, 240, 187);
  ink.stroke();
  for (const [side, y, reach] of [[-1, 393, 104], [1, 370, 117], [-1, 349, 57]]) {
    ink.beginPath();
    ink.moveTo(234, y);
    ink.quadraticCurveTo(229 + side * reach * .77, y - 22, 234 + side * reach, y - 110);
    ink.quadraticCurveTo(231 + side * reach * .22, y - 91, 234, y);
    ink.fillStyle = stem;
    ink.fill();
  }
  for (let petal = 0; petal < 6; petal++) {
    ink.save();
    ink.translate(240, 174);
    ink.rotate(petal * tau / 6 - .19);
    const ivory = ink.createLinearGradient(0, -15, 0, -115);
    ivory.addColorStop(0, '#bf995b');
    ivory.addColorStop(.42, petal % 2 ? '#edcba6' : '#fff0c7');
    ivory.addColorStop(.86, '#fff4dc');
    ivory.addColorStop(1, '#edbea1');
    ink.beginPath();
    ink.moveTo(-12, -18);
    ink.bezierCurveTo(-57, -51, -38, -100, -2, -119 - (petal % 2) * 7);
    ink.bezierCurveTo(26, -112, 57, -61, 14, -17);
    ink.closePath();
    ink.fillStyle = ivory;
    ink.fill();
    ink.strokeStyle = '#fff1d2';
    ink.lineWidth = 1.5;
    ink.stroke();
    ink.restore();
  }
  const trumpet = ink.createRadialGradient(237, 178, 4, 240, 174, 49);
  trumpet.addColorStop(0, '#843323');
  trumpet.addColorStop(.40, '#bc581e');
  trumpet.addColorStop(.76, '#ffbd53');
  trumpet.addColorStop(1, '#ffe091');
  ink.beginPath();
  for (let i = 0; i <= 96; i++) {
    const angle = i / 96 * tau;
    const radius = 43 + 3.5 * Math.cos(angle * 11);
    const x = 240 + radius * Math.cos(angle);
    const y = 174 + radius * .86 * Math.sin(angle);
    if (i) ink.lineTo(x, y);
    else ink.moveTo(x, y);
  }
  ink.closePath();
  ink.fillStyle = trumpet;
  ink.fill();
  ink.strokeStyle = '#ffce74';
  ink.lineWidth = 2;
  ink.stroke();
  for (let i = 0; i < 7; i++) {
    const angle = i / 7 * tau;
    ink.fillStyle = '#ffe391';
    ink.fillRect(238 + 12 * Math.cos(angle), 172 + 9 * Math.sin(angle), 4, 5);
  }
}

if (ctx && ink) {
  const sealed = samples(envelope);
  const words = samples(writtenLetter);
  const flower = samples(narcissus);
  let frame;
  const hues = ['#ffe1a2', '#ec8995', '#afce98'];

  function draw(from, to = from, progress = 1) {
    ctx.clearRect(0, 0, width, height);
    ctx.font = '5.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 90; i++) {
      ctx.globalAlpha = .16 + random(i + 91) * .36;
      ctx.fillStyle = hues[i % hues.length];
      ctx.fillText(i % 11 ? '·' : '+', random(i + 100) * width, random(i + 340) * height);
    }
    ctx.globalAlpha = 1;
    const count = 3000;
    for (let index = 0; index < count; index++) {
      const a = from[Math.floor(index * from.length / count)];
      const b = to[Math.floor(index * to.length / count)];
      const delay = random(index + 2) * .27;
      const t = ease((progress - delay) / .73);
      const arc = Math.sin(t * Math.PI) * (17 + random(index + 600) * 51);
      const angle = random(index + 800) * tau + t * 2;
      const x = mix(a.x, b.x, t) + Math.cos(angle) * arc;
      const y = mix(a.y, b.y, t) + Math.sin(angle) * arc;
      const color = a.rgb.map((value, channel) => Math.round(mix(value, b.rgb[channel], t)));
      ctx.fillStyle = 'rgb(' + color.join(',') + ')';
      ctx.globalAlpha = .62 + random(index + 12) * .37;
      ctx.fillText(glyphs[Math.floor(random(index * 13 + 21) * glyphs.length)], x, y);
    }
    ctx.globalAlpha = 1;
  }

  function show(state) {
    stage.dataset.state = state;
    letter.hidden = state !== 'letter';
  }

  const actions = document.querySelector('.actions');
  const script = words.length ? words : sealed;

  const replay = document.querySelector('#replay');
  function still(shape) {
    draw(shape);
    const snapshot = document.createElement('canvas');
    snapshot.width = width;
    snapshot.height = height;
    snapshot.getContext('2d').drawImage(canvas, 0, 0);
    return snapshot;
  }
  const envelopeStill = still(sealed);
  const flowerStill = still(flower);

  let onScreen = false;
  let lastTime;
  let elapsed;
  function schedule() {
    if (stage.dataset.state === 'opening' && onScreen && !document.hidden && frame === undefined) {
      frame = requestAnimationFrame(animate);
    }
  }
  function animate(now) {
    frame = undefined;
    if (document.hidden || !onScreen) return;
    // Give every phase screen time even if a tab was suspended or a frame was slow.
    elapsed += lastTime === undefined ? 0 : Math.min(64, now - lastTime);
    lastTime = now;
    const duration = motion.matches ? 1800 : 5800;
    if (elapsed >= duration) {
      draw(flower);
      show('flower');
      action.textContent = 'Read your letter';
      status.textContent = 'An ivory narcissus for Narges.';
      replay.hidden = false;
      actions.hidden = false;
      return;
    }
    if (motion.matches) {
      ctx.clearRect(0, 0, width, height);
      const blend = ease((elapsed - 450) / 1000);
      ctx.globalAlpha = 1 - blend;
      ctx.drawImage(envelopeStill, 0, 0);
      ctx.globalAlpha = blend;
      ctx.drawImage(flowerStill, 0, 0);
      ctx.globalAlpha = 1;
    } else if (elapsed >= 2700) {
      draw(script, flower, clamp((elapsed - 3100) / 2700));
    } else if (elapsed >= 900) {
      draw(sealed, script, clamp((elapsed - 900) / 1800));
    }
    schedule();
  }
  function playOpening() {
    actions.hidden = true;
    show('opening');
    draw(sealed);
    elapsed = 0;
    lastTime = undefined;
    schedule();
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      lastTime = undefined;
      schedule();
    }).observe(canvas);
  } else onScreen = true;
  document.addEventListener('visibilitychange', () => {
    lastTime = undefined;
    schedule();
  });
  replay.addEventListener('click', playOpening);

  action.addEventListener('click', () => {
    if (frame !== undefined) return;
    if (stage.dataset.state === 'letter') {
      playOpening();
    } else {
      show('letter');
      replay.hidden = true;
      action.textContent = 'Watch it bloom again';
      status.textContent = '';
      letter.focus({ preventScroll: true });
    }
  });
  playOpening();
} else {
  stage.dataset.state = "letter";
}
