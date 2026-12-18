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

export function createSky(canvas, origins) {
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
  const background = Array.from({ length: 155 }, () => ({
    x: random(), y: random(), size: .35 + random() ** 4 * 1.55, phase: random() * TAU,
  }));

  return function draw({ amount, elapsed, angle, pitch }) {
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
    const scale = Math.min(width * .31, height * .30);
    const centerX = width * .5;
    const centerY = height * .45;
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

      // A pair of tilted rings traces the space around the heart.
      for (let ring = 0; ring < 2; ring++) {
        const tilt = ring ? -.31 : .29;
        const offset = ring ? .18 : -.08;
        context.lineWidth = .65;
        context.strokeStyle = ring ? '#9b89d7' : '#e7a5c3';
        context.globalAlpha = night * .22;
        context.beginPath();
        context.ellipse(centerX, centerY + offset * scale, scale * (1.37 + ring * .10), scale * .275, tilt, 0, TAU);
        context.stroke();
        for (let spark = 0; spark < 24; spark++) {
          const phase = spark * TAU / 24 + elapsed * (ring ? -.16 : .24);
          const x = scale * (1.37 + ring * .10) * Math.cos(phase);
          const y = scale * .275 * Math.sin(phase);
          const px = centerX + x * Math.cos(tilt) - y * Math.sin(tilt);
          const py = centerY + offset * scale + x * Math.sin(tilt) + y * Math.cos(tilt);
          context.globalAlpha = night * (.40 + .37 * Math.sin(phase * 3) ** 2);
          context.fillStyle = palette[(spark + ring) % palette.length];
          context.fillRect(px, py, spark % 5 === 0 ? 1.8 : .85, .95);
        }
      }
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
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
  };
}
