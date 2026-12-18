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

  function surface(columns, rows, position, color, pivot = [0, 0, 0], motion = 0, growth = [0, 0, 0, 0]) {
    const vertices = [];
    for (let row = 0; row <= rows; row++) {
      for (let col = 0; col <= columns; col++) {
        const u = col / columns;
        const v = row / rows;
        const du = sub(position(u + .0005, v), position(u - .0005, v));
        const dv = sub(position(u, v + .0005), position(u, v - .0005));
        vertices.push([...position(u, v), ...unit(cross(du, dv)), ...color(u, v), ...pivot, motion, ...growth]);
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
    [-.96, 1.16, -.20, .40, [-.54, .40, .73], 1.1],
    [-.59, 1.65, -.32, .39, [-.31, .53, .62], -.3],
    [.02, 2.00, -.18, .40, [.03, .51, .84], .3],
    [.59, 1.66, -.27, .41, [.33, .55, .72], .6],
    [1.02, 1.12, .13, .39, [.58, .42, .65], .7],
    [-.49, 1.31, .39, .42, [-.34, .45, .82], .15],
    [.44, 1.37, .42, .41, [.29, .22, .93], -.05],
    [-.72, .67, .44, .37, [-.52, .32, .78], .49],
    [.00, .85, .75, .44, [-.09, .26, .96], .37],
    [.67, .68, .42, .39, [.56, .35, .74], .2],
  ];

  const bloomOrder = [3, 0, 2, 1, 4, 6, 5, 8, 9, 7];
  heads.forEach(([x, y, z, radius, normal, angle], index) => {
    const height = 1.38 + (y - 1.38) * .83;
    const origin = [x, height, z];
    const forward = unit(normal);
    const right = unit(cross([0, 1, 0], forward));
    const up = cross(forward, right);
    const world = (px, py, pz) => add(origin, mul(add(add(mul(right, px), mul(up, py)), mul(forward, pz)), radius * 1.16));

    const bloom = 1 + bloomOrder[index] * .17;
    const base = [x * .14, -1.88, z * .1];
    const end = add(origin, mul(forward, -.08));
    surface(8, 18, (u, v) => {
      const center = bezier(base, [x * .17, -.7, z * .2], [x * .85, height - .42, z * .82], end, v);
      const r = .022 - v * .009;
      return add(center, [Math.cos(u * TAU) * r, 0, Math.sin(u * TAU) * r]);
    }, u => mix([.20, .31, .10], [.41, .51, .19], .55 + Math.cos(TAU * u) * .35), origin, -bloom);
    for (let petal = 0; petal < 6; petal++) {
      const theta = (petal / 6) * TAU + angle;
      const sn = Math.sin(theta);
      const cs = Math.cos(theta);
      const innerWhorl = petal % 2;
      const petalLength = 1.03 - .10 * innerWhorl + .075 * Math.sin(index * 3.1 + petal * 7.47);
      surface(9, 16, (u, v) => {
        const across = 2 * u - 1;
        const width = .327 * Math.pow(Math.max(.001, Math.sin(Math.PI * v)), .69) * (1 + .16 * v);
        const distance = .09 + v * petalLength - .15 * across ** 2 * v;
        const sideways = width * across;
        const curl = .07 * innerWhorl - .19 * Math.sin(Math.PI * v) + .21 * v ** 3 + .15 * across ** 2 * v + .043 * Math.cos(petal * 2 + v * 8) * across;
        return world(distance * cs - sideways * sn, distance * sn + sideways * cs, curl);
      }, (u, v) => {
        const vein = .057 * Math.cos((u - .5) * 23) * Math.sin(v * Math.PI);
        const edge = Math.abs(2 * u - 1) ** 3;
        const throat = .18 * (1 - v) ** 3;
        return [1.0 - throat + vein, .973 - throat + vein - .058 * edge, .86 - throat * 1.4 + vein - .085 * edge];
      }, origin, bloom, [...forward, petal + 1]);
    }

    surface(38, 16, (u, v) => {
      const theta = u * TAU;
      const ripple = (.025 * Math.cos(theta * 9) + .012 * Math.cos(theta * 15)) * v ** 4;
      const cup = .145 + .285 * Math.max(0, v) ** 1.55 + ripple;
      return world(Math.cos(theta) * cup, Math.sin(theta) * cup, .035 + .48 * v + .034 * v ** 4 * Math.cos(theta * 9));
    }, (u, v) => {
      const rib = .075 * Math.cos(u * TAU * 15);
      return mix([.81, .39, .071], [1.0, .78 + rib, .22 + rib * .5], v ** .72);
    }, origin, bloom, [...forward, 7]);

    surface(32, 5, (u, v) => {
      const theta = u * TAU;
      const r = .157 * v;
      return world(Math.cos(theta) * r, Math.sin(theta) * r, .055 + .023 * Math.sin(v * 12));
    }, (_u, v) => mix([.95, .66, .21], [.48, .21, .05], v), origin, bloom, [...forward, 8]);

    for (let stamen = 0; stamen < 5; stamen++) {
      const direction = stamen * TAU / 5;
      surface(6, 6, (u, v) => {
        const r = .047 * Math.sin(v * Math.PI);
        return world(.09 * Math.cos(direction) + r * Math.cos(u * TAU), .09 * Math.sin(direction) + r * Math.sin(u * TAU), .09 + v * .17);
      }, () => [1, .83, .33], origin, bloom, [...forward, 8]);
    }

    // Motes leave the throat as the trumpet opens.
    for (let i = 0; i < 14; i++) {
      const phase = i * 2.399963 + angle;
      const drift = unit(add(mul(right, .72 * Math.cos(phase)), add(mul(up, .61 * Math.sin(phase)), mul(forward, .24 + (i % 5) * .12))));
      const size = .023 + (i % 4) * .009;
      const root = add(origin, mul(drift, .032 + .026 * (i % 6)));
      surface(2, 2, (u, v) => add(root, add(mul(right, (u - .5) * size), mul(up, (v - .5) * size * (1.7 - Math.abs(2 * u - 1))))),
        () => [1, .80, .31], origin, bloom, [...drift, 9 + i * .04]);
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
    }, (u, v) => mix([.20, .33, .105], [.43, .53, .20], .23 + .33 * u + .16 * v + .25 * Math.exp(-60 * (u - .5) ** 2)), tip, -(1.05 + i * .16));
  });

  // Small pale blossoms fill the gaps between the larger flower heads.
  for (let sprig = 0; sprig < 16; sprig++) {
    const angle = sprig * 2.39996;
    const reach = 1.02 + .19 * Math.sin(sprig * 2.28);
    const end = [reach * Math.cos(angle), 1.46 + .46 * Math.sin(sprig * 3.61), .62 * Math.sin(angle) - .12];
    const motion = -(1.54 + sprig * .061);
    const branch = t => bezier([end[0] * .06, -1.30, end[2] * .07], [end[0] * .42, -.23, end[2] * .45], [end[0] * .69, end[1] * .82, end[2] * .86], end, t);
    surface(5, 13, (u, v) => add(branch(v), [Math.cos(u * TAU) * .009, 0, Math.sin(u * TAU) * .009]),
      () => [.48, .55, .23], end, motion);
    for (let bud = 0; bud < 5; bud++) {
      const joint = branch(.72 + bud * .07);
      const a = bud * 2.4 + angle;
      const flower = add(joint, [.12 * Math.cos(a), .085, .085 * Math.sin(a)]);
      surface(5, 5, (u, v) => add(mix(joint, flower, v), [Math.sin(u * TAU) * .005, 0, Math.cos(u * TAU) * .005]),
        () => [.50, .59, .25], end, motion);
      surface(9, 6, (u, v) => {
        const size = .035 * Math.sin(v * Math.PI) * (1 + .16 * Math.cos(5 * u * TAU));
        return add(flower, [size * Math.cos(u * TAU), .036 * Math.cos(v * Math.PI), size * Math.sin(u * TAU)]);
      }, (u, v) => mix([.70, .52, .27], [1, .93, .73], .48 + .27 * Math.sin(u * TAU * 5) + .23 * v), end, motion);
    }
  }

  // The wrapper has two offset scalloped layers and a separately folded tail.
  for (let layer = 0; layer < 2; layer++) {
    surface(72, 24, (u, v) => {
      const theta = u * TAU + layer * .11;
      const front = Math.cos(theta);
      const opening = .86 - 1.34 * Math.max(0, front) ** 2.5 + .10 * Math.sin(theta);
      const corner = Math.abs(Math.sin(theta * (layer ? 3 : 2) + layer * .7));
      const top = opening - layer * .16 + .15 * corner ** 9 + .028 * Math.sin(theta * 14);
      const flare = Math.max(0, v) ** .95;
      const folds = (.063 + v * .045) * Math.sin(theta * 9 + v * 2) + .025 * Math.cos(theta * 17);
      const r = .155 + flare * (1.19 - .15 * layer) + folds * (.39 + v * .61);
      return [r * Math.sin(theta) + .055 * v, -1.49 + (top + 1.49) * v, r * (.59 + .09 * v) * front];
    }, (u, v) => {
      const folds = .11 * Math.sin(u * TAU * 9 + 2 * v);
      const linen = mix([.54, .33, .22], layer ? [.94 + folds, .78 + folds, .58 + folds] : [.89 + folds, .71 + folds, .50 + folds], .43 + v * .57);
      return mix(linen, [1, .90, .70], .68 * Math.max(0, (v - .94) / .06));
    }, [0, -1.49, 0], 4);
  }

  surface(66, 16, (u, v) => {
    const theta = u * TAU;
    const fold = Math.sin(theta * 9 + v) * .045 * v;
    const r = .14 + .22 * v + fold;
    return [Math.sin(theta) * r, -1.49 - .52 * v + .06 * Math.sin(theta * 6) * v ** 4, Math.cos(theta) * r * .72];
  }, (u, v) => mix([.54, .33, .22], [.91, .73, .49], .26 + v * .51 + .19 * Math.cos(u * TAU * 9)), [0, -1.49, 0], 4.3);

  const silk = (u, v) => mix([.64, .28, .36], [.99, .56, .64], .25 + v * .29 + .42 * Math.sin(Math.PI * u));

  surface(40, 5, (u, v) => [Math.sin(u * TAU) * .181, -1.487 + (v - .5) * .12, Math.cos(u * TAU) * .145], silk, [0, -1.49, .17], 5);
  for (const side of [-1, 1]) {
    surface(7, 26, (u, v) => {
      const r = (u - .5) * .16;
      const x = .62 * Math.max(0, Math.sin(v * Math.PI)) ** 1.3;
      return [side * (x + r * Math.cos(v * TAU)), -1.48 + .15 * Math.sin(v * TAU) + .14 * x + r * Math.sin(v * TAU), .17 + .22 * Math.sin(v * Math.PI) + .02 * r];
    }, silk, [0, -1.49, .17], 5);
    surface(7, 23, (u, v) => {
      const cut = .084 * Math.abs(2 * u - 1) * v ** 14;
      return [side * (.035 + .38 * v + .075 * Math.sin(v * TAU) + (u - .5) * (.17 - .025 * v)), -1.48 - .75 * v - cut, .17 + .09 * Math.sin(v * 6 + side) + .16 * v];
    }, silk, [0, -1.49, .17], 5);
  }
  surface(20, 10, (u, v) => {
    const r = Math.sin(Math.PI * v);
    return [.09 * r * Math.cos(u * TAU), -1.49 + .08 * Math.cos(v * Math.PI), .193 + .075 * r * Math.sin(u * TAU)];
  }, silk, [0, -1.49, .17], 5);

  for (let i = 0; i < 112; i++) {
    const random = seed => ((Math.sin(seed * 19.31 + 17.83) * 17315.475) % 1 + 1) % 1;
    const center = [(random(i * 3) - .5) * 4.8, (random(i * 3 + 1) - .5) * 5.5, (random(i * 3 + 2) - .5) * 2.8];
    const size = .025 + random(i + 52) * .097;
    surface(4, 5, (u, v) => {
      const centerline = (v - .5) * size * 1.7;
      const spread = (u - .5) * size * Math.sin(Math.PI * v);
      return add(center, [spread, centerline, .015 * Math.sin(u * Math.PI)]);
    }, () => i % 3 ? [1, .81, .55] : [1, .57, .66], center, 8 + i * .197);
  }

  return new Float32Array(data);
}
