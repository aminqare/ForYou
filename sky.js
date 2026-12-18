import { nebula, starSprite } from './atmosphere.js?v=6';

const TAU = Math.PI * 2;
const palette = ['#fff1cb', '#ffe2a9', '#ffb7d6', '#dbb4ff', '#bec8ff'];
const lerp = (a, b, t) => a + (b - a) * t;

function smooth(start, end, value) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

function randomize(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function heart(theta) {
  return [
    16 * Math.sin(theta) ** 3 / 16,
    (13 * Math.cos(theta) - 5 * Math.cos(2 * theta) - 2 * Math.cos(3 * theta) - Math.cos(4 * theta) + 1.8) / 16,
  ];
}

function projectedOrigin(point, angle, pitch, width, height, approach) {
  const [x, y, z] = point;
  const rotatedX = x * Math.cos(angle) - z * Math.sin(angle);
  const turnedZ = x * Math.sin(angle) + z * Math.cos(angle);
  const rotatedY = y * Math.cos(pitch) - turnedZ * Math.sin(pitch);
  const rotatedZ = y * Math.sin(pitch) + turnedZ * Math.cos(pitch);
  const scale = 3.12 * height / (2 * (7.8 - .58 * approach - rotatedZ));
  return [width / 2 + scale * rotatedX, height / 2 - scale * (rotatedY + .01)];
}

const orbits = [
  { axis: 1.44, eccentricity: .24, tilt: .32, phase: .65, color: '#ffd584' },
  { axis: 1.56, eccentricity: .16, tilt: -.30, phase: 2.62, color: '#f2a7ec' },
];

function orbitPoint(orbit, anomaly) {
  const x = orbit.axis * (Math.cos(anomaly) - orbit.eccentricity);
  const y = orbit.axis * Math.sqrt(1 - orbit.eccentricity ** 2) * Math.sin(anomaly) * .24;
  const c = Math.cos(orbit.tilt);
  const s = Math.sin(orbit.tilt);
  return [x * c - y * s, x * s + y * c];
}

// Kepler's equation lets each light move faster near the shared focus.
function orbitalAnomaly(mean, eccentricity) {
  let anomaly = mean;
  for (let step = 0; step < 4; step++) {
    anomaly -= (anomaly - eccentricity * Math.sin(anomaly) - mean) / (1 - eccentricity * Math.cos(anomaly));
  }
  return anomaly;
}

function nameStars(name, random) {
  const mask = document.createElement('canvas');
  mask.width = 225;
  mask.height = 112;
  const pen = mask.getContext('2d');
  if (!pen) return [];
  pen.font = 'bold 67px "Geeza Pro", "Noto Naskh Arabic", Tahoma, sans-serif';
  pen.direction = 'rtl';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(name, mask.width / 2, mask.height / 2);
  const pixels = pen.getImageData(0, 0, mask.width, mask.height).data;
  const stars = [];
  for (let y = 0; y < mask.height; y += 3) {
    for (let x = 0; x < mask.width; x += 3) {
      if (pixels[(y * mask.width + x) * 4 + 3] < 128) continue;
      stars.push({ x: (x - mask.width / 2) / 67, y: (y - mask.height / 2) / 67, phase: random() * TAU, delay: random() * .12 });
    }
  }
  return stars;
}

export function createSky(canvas, origins, name) {
  const context = canvas.getContext('2d');
  if (!context) return null;
  const random = randomize(7349);
  const dust = nebula();
  const sprites = palette.map(starSprite);
  const particles = Array.from({ length: 1580 }, (_, index) => {
    const outer = index < 475;
    const theta = outer ? index / 475 * TAU : random() * TAU;
    const spread = outer ? .94 + random() * .10 : .12 + Math.sqrt(random()) * .87;
    const [x, y] = heart(theta);
    const hue = Math.floor(random() * palette.length);
    return {
      origin: origins[Math.floor(random() * origins.length)],
      x: x * spread + .020 * (random() - .5),
      y: y * spread + .020 * (random() - .5),
      z: (random() - .5) * (outer ? .14 : .52),
      color: palette[hue],
      hue,
      theta,
      layer: index % 3,
      delay: random(),
      twist: random() * TAU,
      size: .34 + random() ** 4 * (outer ? 1.55 : 1.22),
      radiant: index % 31 === 0,
    };
  });
  const inscription = nameStars(name, random);
  const background = Array.from({ length: 300 }, (_, index) => ({
    x: random(), y: random(), size: .3 + random() ** 4 * 1.65, phase: random() * TAU, radiant: index % 39 === 0,
  }));

  return function draw({ amount, elapsed, angle, pitch, approach, featuredTrack }) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    const bitmapWidth = Math.round(width * density);
    const bitmapHeight = Math.round(height * density);
    if (canvas.width !== bitmapWidth || canvas.height !== bitmapHeight) {
      canvas.width = bitmapWidth;
      canvas.height = bitmapHeight;
    }
    context.setTransform(density, 0, 0, density, 0, 0);
    context.clearRect(0, 0, width, height);
    if (!amount) return;

    const night = smooth(.19, .86, amount);
    const light = smooth(.09, .31, amount);
    const scale = Math.min(width * .285, height * .267);
    const centerX = width * .5;
    const centerY = height * .38;
    const beat = 1 + .033 * Math.max(0, Math.sin(elapsed * 2.63)) ** 5;
    const turn = .12 * Math.sin(elapsed * .46) + .32 * Math.sin(angle * .68);
    const turnCos = Math.cos(turn);
    const turnSin = Math.sin(turn);

    function target(x, y, z) {
      const depth = z * turnCos + x * turnSin;
      const magnification = scale * beat * (1 + depth * .28);
      return [
        centerX + (x * turnCos - z * turnSin) * magnification,
        centerY - y * magnification + depth * .07 * scale,
      ];
    }

    if (night > 0) {
      context.globalAlpha = night * .86;
      context.drawImage(dust, -.10 * width + 7 * Math.sin(elapsed * .17), -.10 * height, width * 1.20, height * 1.02);

      const aura = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, scale * 1.65);
      aura.addColorStop(0, '#e786913f');
      aura.addColorStop(.53, '#9366d22a');
      aura.addColorStop(1, '#673db700');
      context.globalAlpha = night;
      context.fillStyle = aura;
      context.fillRect(0, 0, width, height);

      for (const star of background) {
        const twinkle = .39 + .29 * Math.sin(star.phase + elapsed * .89);
        const x = star.x * width + 3.7 * Math.cos(star.phase + elapsed * .33);
        const y = star.y * height;
        context.globalAlpha = night * twinkle * .72;
        context.fillStyle = star.phase < 2 ? '#ffe0bd' : '#c7c5ff';
        context.fillRect(x, y, star.size, star.size);
        if (star.radiant) context.drawImage(sprites[4], x - 13, y - 13, 26, 26);
      }

      orbits.forEach((orbit, index) => {
        const featured = index === featuredTrack;
        const mean = orbit.phase + elapsed * .69 / orbit.axis ** 1.5;
        const arrival = smooth(.69 + index * .085, .993, amount);
        const path = (point, radius, opacity) => {
          context.globalAlpha = opacity * night * arrival;
          context.fillStyle = orbit.color;
          context.beginPath();
          context.arc(centerX + point[0] * scale, centerY + point[1] * scale, radius, 0, TAU);
          context.fill();
        };
        context.lineWidth = featured ? 1.3 : .74;
        context.strokeStyle = orbit.color;
        context.globalAlpha = (featured ? .60 : .36) * night * arrival;
        context.beginPath();
        for (let step = 0; step <= 80; step++) {
          const [x, y] = orbitPoint(orbit, orbit.phase + step / 80 * TAU * arrival);
          context.lineTo(centerX + x * scale, centerY + y * scale);
        }
        context.stroke();
        if (featured) {
          // Equal intervals of mean anomaly sweep equal areas about the focus.
          context.fillStyle = orbit.color;
          for (let interval = 0; interval < 3; interval++) {
            context.globalAlpha = (.08 + interval * .055) * night * arrival;
            context.beginPath();
            context.moveTo(centerX, centerY);
            for (let division = 0; division <= 12; division++) {
              const timeStep = mean + (interval - 3 + division / 12) * .20;
              const sector = orbitPoint(orbit, orbitalAnomaly(timeStep, orbit.eccentricity));
              context.lineTo(centerX + sector[0] * scale, centerY + sector[1] * scale);
            }
            context.fill();
          }
        }
        for (let tail = 13; tail > 0; tail--) {
          const trail = orbitalAnomaly(mean - .044 * tail, orbit.eccentricity);
          path(orbitPoint(orbit, trail), .6 + (13 - tail) * .13, .64 - tail * .044);
        }
        const lightPoint = orbitPoint(orbit, orbitalAnomaly(mean, orbit.eccentricity));
        const flash = featured ? 54 : 39;
        context.globalAlpha = night * arrival;
        context.drawImage(sprites[index === 0 ? 1 : 2], centerX + lightPoint[0] * scale - flash / 2,
          centerY + lightPoint[1] * scale - flash / 2, flash, flash);
        path(lightPoint, 1.8, .8);
      });
    }

    context.globalCompositeOperation = 'lighter';

    const burst = smooth(.29, .46, amount) * (1 - smooth(.62, .80, amount));
    if (burst > 0) {
      for (let arm = 0; arm < 3; arm++) {
        const head = arm * TAU / 3 + TAU * amount * 1.51;
        context.lineWidth = 1.2;
        context.strokeStyle = palette[arm];
        for (let strand = 0; strand < 3; strand++) {
          context.globalAlpha = burst * (.35 - strand * .10);
          context.beginPath();
          for (let step = 0; step <= 38; step++) {
            const t = step / 38;
            const phase = head - (1 - t) * (2.78 + strand * .13);
            const distance = scale * (.34 + .96 * t) * (1 + .06 * strand);
            context.lineTo(centerX + distance * Math.cos(phase), centerY + scale * .31 - distance * .69 * Math.sin(phase));
          }
          context.stroke();
        }
        const x = centerX + scale * 1.30 * Math.cos(head);
        const y = centerY + scale * .31 - scale * .897 * Math.sin(head);
        context.globalAlpha = burst * .85;
        context.drawImage(sprites[arm], x - 21, y - 21, 42, 42);
      }
    }

    const seam = smooth(.67, .94, amount);
    if (seam > 0) {
      // Two filaments write the heart upward from its tip and meet at the cleft.
      for (const side of [-1, 1]) {
        context.beginPath();
        for (let step = 0; step <= 95; step++) {
          const theta = Math.PI * (1 + side * seam * step / 95);
          const [hx, hy] = heart(theta);
          const [x, y] = target(hx, hy, 0);
          context.lineTo(x, y);
        }
        context.lineWidth = 6;
        context.strokeStyle = '#f187ad';
        context.globalAlpha = seam * .14;
        context.stroke();
        context.lineWidth = 1.25;
        context.strokeStyle = '#ffe0b6';
        context.globalAlpha = seam * .56;
        context.stroke();
        const [hx, hy] = heart(Math.PI * (1 + side * seam));
        const [x, y] = target(hx, hy, 0);
        context.globalAlpha = seam * (1 - smooth(.92, 1, amount));
        context.drawImage(sprites[0], x - 30, y - 30, 60, 60);
      }
    }

    for (const star of particles) {
      let [x, y] = target(star.x, star.y, star.z);
      let travel = 1;
      if (amount < .998) {
        const [fromX, fromY] = projectedOrigin(star.origin, angle, pitch, width, height, approach);
        const sourceU = fromX / width;
        const sourceV = 1 - fromY / height;
        const release = .066 + .475 * sourceV + .065 * Math.sin(sourceU * 14 + sourceV * 5) + .064 * star.delay;
        const finish = .82 + .14 * (star.theta / TAU) + .027 * star.delay;
        travel = smooth(release, finish, amount);
        if (!travel) continue;
        const phase = star.layer * TAU / 3 + 7.6 * travel + .78 * star.twist;
        const arch = Math.sin(Math.PI * travel) ** 1.16;
        const distance = scale * (.64 + star.delay * .66) * arch;
        const veilX = centerX + Math.cos(phase) * distance;
        const veilY = centerY - Math.sin(phase) * distance * .73 + scale * .37;
        const rendezvous = smooth(.08, .43, travel) * (1 - smooth(.56, 1, travel));
        x = lerp(lerp(fromX, x, travel), veilX, rendezvous);
        y = lerp(lerp(fromY, y, travel), veilY, rendezvous);
      }
      const twinkle = .68 + .30 * Math.sin(elapsed * (1.3 + star.delay) + star.twist);
      const radius = star.size * (scale > 160 ? 1.06 : .94);
      context.globalAlpha = light * smooth(0, .17, travel) * twinkle;
      if (star.radiant) {
        const diameter = (12 + radius * 13) * (1 + burst * .33);
        context.drawImage(sprites[star.hue], x - diameter / 2, y - diameter / 2, diameter, diameter);
      } else {
        context.fillStyle = star.color;
        context.fillRect(x, y, radius, radius);
      }
    }
    const ink = smooth(.76, .91, amount) * (1 - .74 * smooth(.94, 1, amount));
    const fontScale = Math.min(scale * .60, 96);
    context.fillStyle = '#ffd9ab';
    for (const dot of inscription) {
      const settle = smooth(.74 + dot.delay * .72, .96 + dot.delay * .31, amount);
      const drift = (1 - settle) * scale * (.53 + dot.delay * 3);
      const x = centerX + dot.x * fontScale + Math.cos(dot.phase + settle * 3.2) * drift;
      const y = centerY + dot.y * fontScale + Math.sin(dot.phase + settle * 3.2) * drift;
      context.globalAlpha = ink * (.31 + .25 * Math.sin(dot.phase + elapsed));
      context.fillRect(x, y, 1.35, 1.35);
    }
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
  };
}
