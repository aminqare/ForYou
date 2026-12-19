const control = document.querySelector('#star-game');
const targets = document.querySelector('#stardust');
const dedication = document.querySelector('#sky-dedication');
const status = document.querySelector('#status');
const points = [[.22, .25], [.42, .16], [.60, .23], [.79, .32], [.36, .40]];
const colors = ['#ffdb95', '#ffafbd', '#b799fc', '#a7e0f3'];
let caught = [];
let started;
let finale;

function redraw() {
  document.dispatchEvent(new Event('garden-update'));
}

const buttons = points.map(([x, y], index) => {
  const button = document.createElement('button');
  button.className = 'wandering-star';
  button.type = 'button';
  button.style.left = x * 100 + '%';
  button.style.top = y * 100 + '%';
  button.textContent = '✦';
  button.setAttribute('aria-label', 'Catch star ' + (index + 1));
  targets.append(button);
  button.addEventListener('click', event => {
    const time = performance.now() / 1000;
    caught.push({ x, y, time, index });
    button.hidden = true;
    if (caught.length === points.length) {
      finale = time;
      targets.hidden = true;
      dedication.hidden = false;
      control.textContent = '✦ Play again';
      status.textContent = 'You caught all five stars. A heart for Narges.';
    } else {
      status.textContent = caught.length + ' of ' + points.length + ' stars caught.';
    }
    if (event.detail === 0) (buttons.find(next => !next.hidden) ?? control).focus();
    redraw();
  });
  return button;
});

control.addEventListener('click', event => {
  const wasPlaying = !targets.hidden;
  caught = [];
  finale = undefined;
  started = wasPlaying ? undefined : performance.now() / 1000;
  dedication.hidden = true;
  targets.hidden = wasPlaying;
  buttons.forEach(button => { button.hidden = wasPlaying; });
  control.textContent = wasPlaying ? '✦ Catch stars' : 'Close star game';
  status.textContent = wasPlaying ? '' : 'Catch five stars to light up the sky.';
  if (!wasPlaying && event.detail === 0) buttons[0].focus();
  redraw();
});

function heart(theta) {
  return [
    190 + 5.8 * 16 * Math.sin(theta) ** 3,
    133 - 4.2 * (13 * Math.cos(theta) - 5 * Math.cos(theta * 2) - 2 * Math.cos(theta * 3) - Math.cos(theta * 4)),
  ];
}

export function drawStarGame(ctx, time, still) {
  if (started === undefined) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const intro = time - started;
  if (!still && intro < 2.5) {
    for (let index = 0; index < 7; index++) {
      const travel = (intro - index * .17) / 1.3;
      if (travel < 0 || travel > 1) continue;
      const x = 415 - travel * 315 - index * 19;
      const y = 38 + travel * 122 + index * 8;
      const trail = ctx.createLinearGradient(x + 48, y - 19, x, y);
      trail.addColorStop(0, '#ffc38600');
      trail.addColorStop(1, colors[index % colors.length]);
      ctx.globalAlpha = Math.sin(Math.PI * travel) * .85;
      ctx.strokeStyle = trail;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 48, y - 19);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }
  for (const star of caught) {
    const travel = still ? .30 : Math.max(0, (time - star.time) / 1.4);
    if (travel >= 1) continue;
    ctx.globalAlpha = (1 - travel) ** 2;
    for (let spark = 0; spark < 18; spark++) {
      const angle = spark * 2.39996 + star.index;
      const radius = (14 + (spark % 7) * 8) * travel;
      ctx.fillStyle = colors[spark % colors.length];
      ctx.fillRect(star.x * 380 + Math.cos(angle) * radius,
        star.y * 420 + Math.sin(angle) * radius + 14 * travel ** 2, 2.5, 2.5);
    }
  }
  if (finale !== undefined) {
    const elapsed = Math.max(0, time - finale);
    const progress = still ? 1 : Math.min(1, elapsed / 1.55);
    ctx.beginPath();
    for (let index = 0; index <= 128; index++) {
      const theta = Math.PI + Math.PI * 2 * index / 128 * progress;
      const [x, y] = heart(theta);
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.globalAlpha = .6;
    ctx.strokeStyle = '#ffc099';
    ctx.shadowColor = '#ff758d';
    ctx.shadowBlur = 15;
    ctx.lineWidth = 1.7;
    ctx.stroke();
    ctx.shadowBlur = 0;
    for (let index = 0; index < 100 * progress; index++) {
      const [x, y] = heart(Math.PI + Math.PI * 2 * index / 100);
      ctx.globalAlpha = still ? .65 : .52 + .37 * Math.sin(elapsed * 3 + index * 1.7);
      ctx.fillStyle = colors[index % colors.length];
      ctx.fillRect(x, y, index % 8 === 0 ? 3 : 1.3, index % 8 === 0 ? 3 : 1.3);
    }
  }
  ctx.restore();
}
