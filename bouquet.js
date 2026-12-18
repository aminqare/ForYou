import { renderBouquet } from './renderer.js?v=4';
import { createSky } from './sky.js?v=5';

const canvas = document.querySelector('#artwork canvas');
const skyCanvas = document.querySelector('#sky');
const stage = document.querySelector('#artwork');
const skyName = document.querySelector('.sky-name');
const soundtrack = document.querySelector('.soundtrack');
const tracks = [...soundtrack.querySelectorAll('a')];
const dialog = document.querySelector('dialog');
const openNote = document.querySelector('#open-note');
const wish = document.querySelector('#wish');
const wishLabel = document.querySelector('#wish-label');
const artworkTitle = document.querySelector('#artwork-title');
const pause = document.querySelector('#pause');
const replay = document.querySelector('#replay');

openNote.hidden = false;
openNote.addEventListener('click', () => dialog.showModal());

const rest = { angle: 0, pitch: .25, time: 0 };
const camera = { ...rest };
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

try {
  const { draw, origins } = renderBouquet(canvas);
  const drawSky = createSky(skyCanvas, origins, skyName.textContent);
  canvas.hidden = false;
  document.querySelector('.fallback').hidden = true;
  document.querySelector('.motion').hidden = false;
  wish.hidden = !drawSky;

  let playing = !motionPreference.matches;
  let wishOpen = false;
  let skyAmount = 0;
  let skyTime = 0;
  let frame = 0;
  let previousTime;
  let pointer;
  let featuredTrack = -1;

  function updateControl() {
    pause.textContent = playing ? 'Pause' : 'Play';
  }

  function updateWish(open) {
    wishOpen = open;
    wish.toggleAttribute('data-night', open);
    wishLabel.textContent = open ? 'Back to flowers' : 'Make a wish';
    artworkTitle.textContent = open ? 'A little piece of the sky' : 'Narcissus';
    canvas.setAttribute('aria-label', open
      ? 'A heart-shaped constellation surrounds نرگس. Two stars trace elliptical orbits for luther and Die Hard. If I could, I’d give you the sky, too.'
      : 'A bouquet of ivory narcissus assembling and blooming in golden light. Drag or use the arrow keys to turn it.');
    if (motionPreference.matches) skyAmount = Number(open);
  }

  function render(now) {
    frame = 0;
    const elapsed = previousTime === undefined ? 0 : Math.min((now - previousTime) / 1000, .083);
    previousTime = now;
    const target = Number(wishOpen);
    if (skyAmount !== target) {
      skyAmount = wishOpen ? Math.min(1, skyAmount + elapsed / 2.9) : Math.max(0, skyAmount - elapsed / 1.7);
    }
    if (playing && !skyAmount && !wishOpen) camera.time += elapsed;
    if (playing && skyAmount) skyTime += elapsed;
    const rock = .39 * Math.sin((camera.time - 4.6) * .63);
    const angle = camera.angle + rock;
    if (skyAmount < 1) draw({ ...camera, angle, wish: skyAmount });
    if (drawSky) {
      skyCanvas.hidden = skyAmount === 0;
      canvas.style.opacity = skyAmount === 1 ? '0' : '1';
      if (skyAmount) drawSky({ amount: skyAmount, elapsed: skyTime, angle, pitch: camera.pitch, featuredTrack });
      const lyric = Math.max(0, (skyAmount - .83) / .17);
      stage.style.setProperty('--night', skyAmount);
      stage.style.setProperty('--sky-message', lyric);
      stage.style.setProperty('--name-reveal', Math.max(0, (skyAmount - .77) / .23));
      stage.style.setProperty('--track-reveal', Math.max(.76, lyric));
      soundtrack.hidden = skyAmount < .91;
      stage.style.setProperty('--message-rise', `${(1 - lyric) * 9}px`);
    }
    if (playing || skyAmount !== target) frame = requestAnimationFrame(render);
  }

  function refresh() {
    if (!frame) {
      previousTime = undefined;
      frame = requestAnimationFrame(render);
    }
  }

  function applyMotionPreference() {
    playing = !motionPreference.matches;
    if (!playing) {
      camera.time = Math.max(camera.time, 5);
      skyAmount = Number(wishOpen);
    }
    updateControl();
    refresh();
  }

  function highlightTrack() {
    featuredTrack = tracks.findIndex(track => track.matches(':hover, :focus-visible'));
    refresh();
  }

  soundtrack.addEventListener('focusin', highlightTrack);
  soundtrack.addEventListener('focusout', event => {
    if (!soundtrack.contains(event.relatedTarget)) {
      featuredTrack = -1;
      refresh();
    }
  });
  soundtrack.addEventListener('pointerover', highlightTrack);
  soundtrack.addEventListener('pointerleave', highlightTrack);

  wish.addEventListener('click', () => {
    if (!wishOpen) camera.time = Math.max(camera.time, 4.9);
    updateWish(!wishOpen);
    refresh();
  });
  pause.addEventListener('click', () => {
    playing = !playing;
    updateControl();
    refresh();
  });
  replay.addEventListener('click', () => {
    Object.assign(camera, { ...rest, time: motionPreference.matches ? 5 : 0 });
    updateWish(false);
    skyAmount = 0;
    skyTime = 0;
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
