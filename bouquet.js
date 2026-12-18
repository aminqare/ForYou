import { renderBouquet } from './renderer.js?v=8';
import { createSky } from './sky.js?v=7';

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

const bloomReady = 6.15;
const rest = { angle: 0, pitch: .25, time: 0 };
const camera = { ...rest };
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

function ease(from, to, value) {
  const progress = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return progress * progress * (3 - 2 * progress);
}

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
      ? 'A heart-shaped constellation surrounds Narges. Two stars trace elliptical orbits for luther and Die Hard. If I could, I’d give you the sky, too.'
      : 'Ivory narcissus buds rise, unfold their petals, and scatter golden pollen. Drag or use the arrow keys to turn it.');
    if (motionPreference.matches) skyAmount = Number(open);
  }

  function render(now) {
    frame = 0;
    const elapsed = previousTime === undefined ? 0 : Math.min((now - previousTime) / 1000, .083);
    previousTime = now;
    const target = Number(wishOpen);
    if (wishOpen && !skyAmount && camera.time < bloomReady) {
      camera.time = Math.min(bloomReady, camera.time + elapsed * 3.45);
    } else if (skyAmount !== target) {
      skyAmount = wishOpen ? Math.min(1, skyAmount + elapsed / 5.15) : Math.max(0, skyAmount - elapsed / 2.7);
    }
    if (playing && !skyAmount && !wishOpen) camera.time += elapsed;
    if (playing && skyAmount) skyTime += elapsed;
    const orbit = .35 * Math.sin((camera.time - 5.6) * .59);
    const rock = -.24 * (1 - ease(.25, 3.8, camera.time)) + orbit * ease(2.05, 5.65, camera.time);
    const approach = ease(0, .39, skyAmount) * (1 - ease(.40, .80, skyAmount));
    const angle = camera.angle + rock + .28 * approach;
    const pitch = camera.pitch - .12 * approach + .08 * (1 - ease(.1, 4.5, camera.time));
    if (skyAmount < 1) draw({ time: camera.time, pitch, angle, wish: skyAmount, approach });
    if (drawSky) {
      skyCanvas.hidden = skyAmount === 0;
      canvas.style.opacity = skyAmount === 1 ? '0' : '1';
      if (skyAmount) drawSky({ amount: skyAmount, elapsed: skyTime, angle, pitch, approach, featuredTrack });
      const lyric = ease(.86, .995, skyAmount);
      stage.style.setProperty('--dawn', ease(.40, 2.65, camera.time));
      stage.style.setProperty('--warm-flare', ease(2.85, 4.41, camera.time) * (1 - ease(4.50, 5.93, camera.time)));
      stage.style.setProperty('--night', ease(.13, .93, skyAmount));
      stage.style.setProperty('--edge-light', approach);
      stage.style.setProperty('--sky-message', lyric);
      stage.style.setProperty('--name-reveal', ease(.855, 1, skyAmount));
      stage.style.setProperty('--track-reveal', ease(.91, .995, skyAmount));
      soundtrack.hidden = skyAmount < .942;
      stage.style.setProperty('--message-rise', `${(1 - lyric) * 11}px`);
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
      camera.time = Math.max(camera.time, bloomReady);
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
    if (!wishOpen && motionPreference.matches) camera.time = Math.max(camera.time, bloomReady);
    updateWish(!wishOpen);
    refresh();
  });
  pause.addEventListener('click', () => {
    playing = !playing;
    updateControl();
    refresh();
  });
  replay.addEventListener('click', () => {
    if (wishOpen) {
      skyAmount = motionPreference.matches ? 1 : 0;
    } else {
      Object.assign(camera, { ...rest, time: motionPreference.matches ? bloomReady : 0 });
      skyAmount = 0;
    }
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
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = undefined;
    } else refresh();
  });
  applyMotionPreference();
} catch (error) {
  console.warn('Bouquet rendering is unavailable.', error);
}
