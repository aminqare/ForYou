const TAU = Math.PI * 2;
const add = (a, b) => a.map((value, i) => value + b[i]);
const sub = (a, b) => a.map((value, i) => value - b[i]);
const mul = (a, scale) => a.map(value => value * scale);
const mix = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => mul(v, 1 / (Math.hypot(...v) || 1));
const bezier = (a, b, c, d, t) => mix(mix(mix(a, b, t), mix(b, c, t), t), mix(mix(b, c, t), mix(c, d, t), t), t);

export function bouquetMesh() {
  const data = [];

  function surface(columns, rows, position, color, pivot = [0, 0, 0], motion = 0) {
    const vertices = [];
    for (let row = 0; row <= rows; row++) {
      for (let col = 0; col <= columns; col++) {
        const u = col / columns;
        const v = row / rows;
        const du = sub(position(u + .0005, v), position(u - .0005, v));
        const dv = sub(position(u, v + .0005), position(u, v - .0005));
        vertices.push([...position(u, v), ...unit(cross(du, dv)), ...color(u, v), ...pivot, motion]);
      }
    }
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const a = row * (columns + 1) + col;
        const c = a + columns + 1;
        data.push(...vertices[a], ...vertices[a + 1], ...vertices[c], ...vertices[a + 1], ...vertices[c + 1], ...vertices[c]);
      }
    }
  }

  // Each head has six tepals and a continuous, ruffled trumpet.
  const heads = [
    [-.82, 1.16, -.21, .37, [-.68, .45, .57], 1.1],
    [-.47, 1.66, -.32, .35, [-.34, .56, -.69], -.3],
    [.10, 1.89, -.10, .39, [.09, .63, .76], .3],
    [.67, 1.65, -.22, .36, [.65, .53, -.58], .6],
    [.91, 1.10, .17, .35, [.73, .46, .51], .7],
    [-.47, 1.26, .36, .37, [-.34, .45, .82], .15],
    [.44, 1.36, .46, .39, [.29, .22, .93], -.05],
    [-.65, .72, .33, .33, [-.76, .35, .60], .49],
    [.00, .92, .69, .40, [-.09, .26, .96], .37],
    [.68, .71, .37, .35, [.56, .35, .74], .2],
  ];

  heads.forEach(([x, y, z, radius, normal, angle], index) => {
    const origin = [x, y, z];
    const forward = unit(normal);
    const right = unit(cross([0, 1, 0], forward));
    const up = cross(forward, right);
    const world = (px, py, pz) => add(origin, mul(add(add(mul(right, px), mul(up, py)), mul(forward, pz)), radius));

    const base = [x * .14, -1.88, z * .1];
    const end = add(origin, mul(forward, -.08));
    surface(8, 18, (u, v) => {
      const center = bezier(base, [x * .17, -.7, z * .2], [x * .85, y - .42, z * .82], end, v);
      const r = .022 - v * .009;
      return add(center, [Math.cos(u * TAU) * r, 0, Math.sin(u * TAU) * r]);
    }, u => mix([.20, .31, .10], [.41, .51, .19], .55 + Math.cos(TAU * u) * .35));

    const bloom = 1 + index * .17;
    for (let petal = 0; petal < 6; petal++) {
      const theta = (petal / 6) * TAU + angle;
      const sn = Math.sin(theta);
      const cs = Math.cos(theta);
      const petalLength = .97 + .075 * Math.sin(index * 3.1 + petal * 7.47);
      surface(9, 16, (u, v) => {
        const across = 2 * u - 1;
        const width = .327 * Math.pow(Math.max(.001, Math.sin(Math.PI * v)), .69) * (1 + .16 * v);
        const distance = .09 + v * petalLength - .15 * across ** 2 * v;
        const sideways = width * across;
        const height = -.16 * Math.sin(Math.PI * v) + .18 * v ** 3 + .15 * across ** 2 * v + .036 * Math.cos(petal * 2 + v * 8) * across;
        return world(distance * cs - sideways * sn, distance * sn + sideways * cs, height);
      }, (u, v) => {
        const vein = .045 * Math.cos((u - .5) * 26) * Math.sin(v * Math.PI);
        const shade = .17 * (1 - v) ** 3 + .055 * Math.abs(2 * u - 1);
        return [.98 - shade + vein, .91 - shade + vein, .72 - shade + vein];
      }, origin, bloom);
    }

    surface(38, 16, (u, v) => {
      const theta = u * TAU;
      const ripple = (.025 * Math.cos(theta * 9) + .012 * Math.cos(theta * 15)) * v ** 4;
      const cup = .145 + .27 * Math.max(0, v) ** 1.55 + ripple;
      return world(Math.cos(theta) * cup, Math.sin(theta) * cup, .035 + .48 * v + .034 * v ** 4 * Math.cos(theta * 9));
    }, (u, v) => {
      const rib = .075 * Math.cos(u * TAU * 15);
      return mix([.76, .38, .052], [1.0, .72 + rib, .16 + rib * .5], v ** .72);
    }, origin, bloom);

    surface(32, 5, (u, v) => {
      const theta = u * TAU;
      const r = .157 * v;
      return world(Math.cos(theta) * r, Math.sin(theta) * r, .055 + .023 * Math.sin(v * 12));
    }, (_u, v) => mix([.95, .66, .21], [.48, .21, .05], v), origin, bloom);

    for (let stamen = 0; stamen < 5; stamen++) {
      const direction = stamen * TAU / 5;
      surface(6, 6, (u, v) => {
        const r = .047 * Math.sin(v * Math.PI);
        return world(.09 * Math.cos(direction) + r * Math.cos(u * TAU), .09 * Math.sin(direction) + r * Math.sin(u * TAU), .09 + v * .17);
      }, () => [1, .76, .27], origin, bloom);
    }
  });

  // Folded leaves taper from the knot into the flower heads.
  const leaves = [
    [-.91, .81, .49], [-1.03, .38, -.20], [-.56, 1.08, .06], [.86, .73, .34],
    [.77, .84, -.37], [-.38, .73, .51], [.50, .49, .54], [.04, 1.37, -.35],
  ];
  leaves.forEach((tip, i) => {
    const root = [tip[0] * .15, -1.48, tip[2] * .16];
    surface(8, 21, (u, v) => {
      const center = bezier(root, [tip[0] * .59, -.83, tip[2] * .46], [tip[0] * .78, tip[1] * .40, tip[2] * 1.48], tip, v);
      const spread = (2 * u - 1) * .19 * Math.max(0, Math.sin(Math.PI * v)) ** 1.05;
      return add(center, [spread, .175 * spread * (i % 2 ? 1 : -1), -.52 * Math.abs(spread) + .15 * spread]);
    }, (u, v) => mix([.20, .33, .105], [.43, .53, .20], .23 + .33 * u + .16 * v + .25 * Math.exp(-60 * (u - .5) ** 2)));
  });

  // The wrapper has two offset scalloped layers and a separately folded tail.
  for (let layer = 0; layer < 2; layer++) {
    surface(72, 24, (u, v) => {
      const theta = u * TAU + layer * .11;
      const front = Math.cos(theta);
      const opening = .58 - 1.01 * Math.max(0, front) ** 2.8;
      const top = opening - layer * .105 + .07 * Math.sin(5 * theta) + .027 * Math.sin(theta * 14);
      const flare = Math.max(0, v) ** .95;
      const folds = (.063 + v * .045) * Math.sin(theta * 9 + v * 2) + .025 * Math.cos(theta * 17);
      const r = .155 + flare * (.95 - .11 * layer) + folds * (.39 + v * .61);
      return [r * Math.sin(theta) + .055 * v, -1.49 + (top + 1.49) * v, r * (.59 + .09 * v) * front];
    }, (u, v) => {
      const folds = .11 * Math.sin(u * TAU * 9 + 2 * v);
      return mix([.38, .23, .15], layer ? [.78 + folds, .59 + folds, .39 + folds] : [.69 + folds, .49 + folds, .30 + folds], .38 + v * .62);
    });
  }

  surface(66, 16, (u, v) => {
    const theta = u * TAU;
    const fold = Math.sin(theta * 9 + v) * .045 * v;
    const r = .14 + .22 * v + fold;
    return [Math.sin(theta) * r, -1.49 - .52 * v + .06 * Math.sin(theta * 6) * v ** 4, Math.cos(theta) * r * .72];
  }, (u, v) => mix([.44, .28, .17], [.77, .56, .35], .20 + v * .46 + .19 * Math.cos(u * TAU * 9)));

  const silk = (u, v) => mix([.56, .23, .23], [.91, .49, .44], .25 + v * .29 + .42 * Math.sin(Math.PI * u));

  surface(40, 5, (u, v) => [Math.sin(u * TAU) * .181, -1.487 + (v - .5) * .12, Math.cos(u * TAU) * .145], silk);
  for (const side of [-1, 1]) {
    surface(7, 26, (u, v) => {
      const r = (u - .5) * .12;
      const x = .58 * Math.max(0, Math.sin(v * Math.PI)) ** 1.3;
      return [side * (x + r * Math.cos(v * TAU)), -1.48 + .15 * Math.sin(v * TAU) + .14 * x + r * Math.sin(v * TAU), .17 + .22 * Math.sin(v * Math.PI) + .02 * r];
    }, silk);
    surface(7, 23, (u, v) => {
      const cut = .084 * Math.abs(2 * u - 1) * v ** 14;
      return [side * (.035 + .38 * v + .075 * Math.sin(v * TAU) + (u - .5) * .117), -1.48 - .68 * v - cut, .17 + .09 * Math.sin(v * 6 + side) + .16 * v];
    }, silk);
  }
  surface(20, 10, (u, v) => {
    const r = Math.sin(Math.PI * v);
    return [.09 * r * Math.cos(u * TAU), -1.49 + .08 * Math.cos(v * Math.PI), .193 + .075 * r * Math.sin(u * TAU)];
  }, silk);

  for (let i = 0; i < 38; i++) {
    const random = seed => ((Math.sin(seed * 19.31 + 17.83) * 17315.475) % 1 + 1) % 1;
    const center = [(random(i * 3) - .5) * 4.8, (random(i * 3 + 1) - .5) * 5.5, (random(i * 3 + 2) - .5) * 2.8];
    const size = .02 + random(i + 52) * .055;
    surface(4, 5, (u, v) => {
      const centerline = (v - .5) * size * 1.7;
      const spread = (u - .5) * size * Math.sin(Math.PI * v);
      return add(center, [spread, centerline, .015 * Math.sin(u * Math.PI)]);
    }, () => i % 3 ? [.93, .62, .37] : [.91, .68, .55], center, 8 + i * .303);
  }

  return new Float32Array(data);
}
