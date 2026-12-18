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

function projectedOrigin(point, angle, pitch, width, height) {
  const [x, y, z] = point;
  const rotatedX = x * Math.cos(angle) - z * Math.sin(angle);
  const turnedZ = x * Math.sin(angle) + z * Math.cos(angle);
  const rotatedY = y * Math.cos(pitch) - turnedZ * Math.sin(pitch);
  const rotatedZ = y * Math.sin(pitch) + turnedZ * Math.cos(pitch);
  const scale = 3.12 * height / (2 * (7.8 - rotatedZ));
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
  const particles = Array.from({ length: 1100 }, (_, index) => {
    const outer = index < 295;
    const theta = outer ? index / 295 * TAU : random() * TAU;
    const spread = outer ? .965 + random() * .070 : .12 + Math.sqrt(random()) * .88;
    const [x, y] = heart(theta);
    return {
      origin: origins[Math.floor(random() * origins.length)],
      x: x * spread + .012 * (random() - .5),
      y: y * spread + .014 * (random() - .5),
      z: (random() - .5) * (outer ? .11 : .38),
      color: palette[Math.floor(random() * (outer ? 3 : palette.length))],
      delay: random() * .40,
      twist: random() * TAU,
      size: .30 + random() ** 4 * (outer ? 1.70 : 1.44),
    };
  });
  const inscription = nameStars(name, random);
  const background = Array.from({ length: 155 }, () => ({
    x: random(), y: random(), size: .35 + random() ** 4 * 1.55, phase: random() * TAU,
  }));

  return function draw({ amount, elapsed, angle, pitch, featuredTrack }) {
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

    const night = smooth(.20, .91, amount);
    const light = smooth(.12, .39, amount);
    const scale = Math.min(width * .285, height * .267);
    const centerX = width * .5;
    const centerY = height * .38;
    const beat = 1 + .027 * Math.max(0, Math.sin(elapsed * 3.1)) ** 5;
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
      const aura = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, scale * 1.65);
      aura.addColorStop(0, '#bd528536');
      aura.addColorStop(.45, '#784bbb2b');
      aura.addColorStop(1, '#673db700');
      context.globalAlpha = night;
      context.fillStyle = aura;
      context.fillRect(0, 0, width, height);

      for (const star of background) {
        context.globalAlpha = night * (.23 + .19 * Math.sin(star.phase + elapsed * .79));
        context.fillStyle = star.phase < 2 ? '#ffe0bd' : '#c7c5ff';
        context.fillRect(star.x * width, star.y * height, star.size, star.size);
      }

      orbits.forEach((orbit, index) => {
        const featured = index === featuredTrack;
        const mean = orbit.phase + elapsed * .69 / orbit.axis ** 1.5;
        const arrival = smooth(.47 + index * .09, .95, amount);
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
        path(lightPoint, featured ? 13 : 8, .13);
        path(lightPoint, featured ? 7 : 4.8, .23);
        path(lightPoint, featured ? 3.7 : 2.7, 1);
      });
    }

    context.globalCompositeOperation = 'lighter';
    for (const star of particles) {
      const travel = smooth(star.delay, star.delay + .58, amount);
      if (!travel) continue;
      let [x, y] = target(star.x, star.y, star.z);
      if (travel < 1) {
        const [fromX, fromY] = projectedOrigin(star.origin, angle, pitch, width, height);
        const arch = Math.sin(Math.PI * travel) * scale * (.20 + star.delay);
        const phase = star.twist + travel * 4.3;
        x = lerp(fromX, x, travel) + arch * Math.cos(phase);
        y = lerp(fromY, y, travel) - arch * (.57 + Math.sin(phase) * .52);
      }
      const twinkle = .62 + .35 * Math.sin(elapsed * (1.3 + star.delay) + star.twist);
      const radius = star.size * (scale > 160 ? 1.06 : .94);
      context.globalAlpha = light * smooth(0, .11, travel) * twinkle;
      context.fillStyle = star.color;
      context.beginPath();
      context.arc(x, y, radius, 0, TAU);
      context.fill();
      if (radius > 1.32) {
        context.globalAlpha *= .18;
        context.beginPath();
        context.arc(x, y, radius * 2.6, 0, TAU);
        context.fill();
      }
    }
    const ink = smooth(.58, .76, amount) * (1 - .74 * smooth(.89, 1, amount));
    const fontScale = Math.min(scale * .60, 96);
    context.fillStyle = '#ffd9ab';
    for (const dot of inscription) {
      const settle = smooth(.54 + dot.delay, .94 + dot.delay * .38, amount);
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
