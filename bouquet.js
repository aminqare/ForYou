import { renderBouquet } from './renderer.js?v=3';

const canvas = document.querySelector('canvas');
const dialog = document.querySelector('dialog');
const openNote = document.querySelector('#open-note');
const pause = document.querySelector('#pause');
const replay = document.querySelector('#replay');

openNote.hidden = false;
openNote.addEventListener('click', () => dialog.showModal());

const rest = { angle: 0, pitch: .25, time: 0 };
const camera = { ...rest };
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

try {
  const draw = renderBouquet(canvas);
  canvas.hidden = false;
  document.querySelector('.fallback').hidden = true;
  document.querySelector('.motion').hidden = false;

  let playing = !motionPreference.matches;
  let frame = 0;
  let previousTime;
  let pointer;

  function updateControl() {
    pause.textContent = playing ? 'Pause' : 'Play';
  }

  function render(now) {
    frame = 0;
    const elapsed = previousTime === undefined ? 0 : Math.min((now - previousTime) / 1000, .05);
    previousTime = now;
    if (playing) camera.time += elapsed;
    const rock = .39 * Math.sin((camera.time - 4.6) * .63);
    draw({ ...camera, angle: camera.angle + rock });
    if (playing) frame = requestAnimationFrame(render);
  }

  function refresh() {
    if (!frame) {
      previousTime = undefined;
      frame = requestAnimationFrame(render);
    }
  }

  function applyMotionPreference() {
    playing = !motionPreference.matches;
    if (!playing) camera.time = Math.max(camera.time, 5);
    updateControl();
    refresh();
  }

  pause.addEventListener('click', () => {
    playing = !playing;
    updateControl();
    refresh();
  });
  replay.addEventListener('click', () => {
    Object.assign(camera, { ...rest, time: motionPreference.matches ? 5 : 0 });
    playing = !motionPreference.matches;
    updateControl();
    refresh();
  });
  canvas.addEventListener('pointerdown', event => {
    pointer = { x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!pointer) return;
    camera.angle += (event.clientX - pointer.x) * .014;
    camera.pitch = Math.max(-.35, Math.min(.48, camera.pitch + (event.clientY - pointer.y) * .007));
    pointer = { x: event.clientX, y: event.clientY };
    refresh();
  });
  canvas.addEventListener('lostpointercapture', () => { pointer = undefined; });
  canvas.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    camera.angle += event.key === 'ArrowLeft' ? -.16 : .16;
    refresh();
  });

  new ResizeObserver(refresh).observe(canvas);
  motionPreference.addEventListener('change', applyMotionPreference);
  window.addEventListener('pageshow', refresh);
  applyMotionPreference();
} catch (error) {
  console.warn('Bouquet rendering is unavailable.', error);
}
