const TAU = Math.PI * 2;

function hash(x, y) {
  const n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  return ((Math.imul(n ^ (n >>> 13), 1274126177) >>> 0) % 65536) / 65536;
}

function noise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const u = x - ix;
  const v = y - iy;
  const a = u * u * (3 - 2 * u);
  const b = v * v * (3 - 2 * v);
  const north = hash(ix, iy) * (1 - a) + hash(ix + 1, iy) * a;
  const south = hash(ix, iy + 1) * (1 - a) + hash(ix + 1, iy + 1) * a;
  return north * (1 - b) + south * b;
}

function clouds(x, y) {
  return .53 * noise(x, y) + .27 * noise(x * 2.03 + 13, y * 2.03 - 3)
    + .13 * noise(x * 4.11 - 8, y * 4.11 + 7) + .07 * noise(x * 8.1, y * 8.1);
}

export function nebula() {
  const surface = document.createElement('canvas');
  surface.width = 355;
  surface.height = 287;
  const context = surface.getContext('2d');
  const image = context.createImageData(surface.width, surface.height);
  for (let py = 0; py < surface.height; py++) {
    for (let px = 0; px < surface.width; px++) {
      const x = px / surface.width * 2 - 1;
      const y = py / surface.height * 2 - 1;
      const grain = clouds(4.4 * x + 8, 4.4 * y + 8);
      const veil = clouds(3.8 * (x + .65 * grain) - 5, 3.8 * (y - .42 * grain));
      const lane = y + .39 * x - .16 * Math.sin(x * 5.4) + .47 * (veil - .5);
      const plume = Math.exp(-lane * lane * 14 - x * x * 1.65);
      const pockets = Math.max(0, clouds(x * 6 + 18, y * 6 - 17) - .33);
      const edge = Math.max(0, 1 - x * x - y * y * .84);
      const emission = plume * edge * Math.pow(pockets * 1.9, 1.34);
      const knot = plume * edge * Math.max(0, (grain - .57) * 2.5);
      const heat = .50 + .49 * Math.sin(x * 2.9 - y * 1.8 + veil);
      const pixel = (py * surface.width + px) * 4;
      image.data[pixel] = 41 + heat * 142 + knot * 61;
      image.data[pixel + 1] = 49 + heat * 48 + knot * 93;
      image.data[pixel + 2] = 167 - heat * 53 + knot * 58;
      image.data[pixel + 3] = emission * 177 + knot * 87;
    }
  }
  context.putImageData(image, 0, 0);
  return surface;
}

export function starSprite(color) {
  const surface = document.createElement('canvas');
  surface.width = surface.height = 96;
  const context = surface.getContext('2d');
  const halo = context.createRadialGradient(48, 48, 0, 48, 48, 46);
  halo.addColorStop(0, '#fff9e9');
  halo.addColorStop(.075, '#fff2da');
  halo.addColorStop(.16, color);
  halo.addColorStop(.33, `${color}42`);
  halo.addColorStop(.67, `${color}0c`);
  halo.addColorStop(1, `${color}00`);
  context.fillStyle = halo;
  context.fillRect(0, 0, 96, 96);
  context.fillStyle = color;
  context.globalAlpha = .58;
  for (let ray = 0; ray < 4; ray++) {
    const angle = ray * TAU / 4;
    const reach = ray % 2 ? 34 : 24;
    context.beginPath();
    context.moveTo(48 + Math.cos(angle) * 4, 48 + Math.sin(angle) * 4);
    context.lineTo(48 + Math.cos(angle + Math.PI / 2) * 1.4, 48 + Math.sin(angle + Math.PI / 2) * 1.4);
    context.lineTo(48 + Math.cos(angle) * reach, 48 + Math.sin(angle) * reach);
    context.lineTo(48 + Math.cos(angle - Math.PI / 2) * 1.4, 48 + Math.sin(angle - Math.PI / 2) * 1.4);
    context.fill();
  }
  return surface;
}
