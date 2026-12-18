'use strict';

const canvas = document.querySelector('canvas');
const context = canvas.getContext('2d');
const note = document.querySelector('dialog');
const openNote = document.querySelector('#open-note');
openNote.hidden = false;
openNote.addEventListener('click', () => note.showModal());

if (context) {
  const width = 600;
  const height = 650;
  const scale = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = width * scale;
  canvas.height = height * scale;
  context.scale(scale, scale);

  // Paint the botanical shapes into a mask, then sample it on a character grid.
  const mask = document.createElement('canvas');
  mask.width = width;
  mask.height = height;
  const paint = mask.getContext('2d');

  const flowers = [
    { x: 140, y: 216, size: 63, angle: -.30, tilt: .81 },
    { x: 240, y: 127, size: 70, angle: .19, tilt: .93 },
    { x: 375, y: 134, size: 64, angle: .37, tilt: .81 },
    { x: 462, y: 230, size: 67, angle: -.25, tilt: .85 },
    { x: 205, y: 308, size: 77, angle: -.22, tilt: .83 },
    { x: 345, y: 264, size: 82, angle: .23, tilt: .96 },
  ];

  for (const { x, y } of flowers) {
    paint.beginPath();
    paint.moveTo(x, y);
    paint.bezierCurveTo(x + (305 - x) * .5, y + 126, 260 + (x - 300) * .14, 470, 308, 596);
    paint.strokeStyle = x < 300 ? '#89a252' : '#688747';
    paint.lineWidth = 7;
    paint.stroke();
  }

  const leaves = [
    [283, 566, 128, 338, -1], [286, 537, 95, 393, -1], [309, 570, 478, 345, 1],
    [303, 548, 415, 364, 1], [278, 493, 177, 363, -1], [311, 591, 379, 449, 1],
    [299, 572, 244, 385, -1],
  ];

  for (const [x, y, tipX, tipY, side] of leaves) {
    const color = paint.createLinearGradient(x, y, tipX, tipY);
    color.addColorStop(0, '#45613c');
    color.addColorStop(.65, side > 0 ? '#91a65e' : '#6c8e54');
    color.addColorStop(1, '#b9bd73');
    paint.fillStyle = color;
    paint.beginPath();
    paint.moveTo(x, y);
    paint.quadraticCurveTo(x + side * 64, tipY + 30, tipX, tipY);
    paint.quadraticCurveTo(x + side * 53, y - 54, x, y);
    paint.fill();
  }

  for (const { x, y, size, angle, tilt } of flowers) {
    paint.save();
    paint.translate(x, y);
    paint.rotate(angle);
    paint.scale(size, size * tilt);
    for (let petal = 0; petal < 6; petal++) {
      paint.save();
      paint.rotate(petal * Math.PI / 3);
      const ivory = paint.createLinearGradient(0, -.08, 0, -1);
      ivory.addColorStop(0, '#a99750');
      ivory.addColorStop(.40, petal % 2 ? '#dfd3ab' : '#f0e4bd');
      ivory.addColorStop(.83, petal % 2 ? '#f4e9cc' : '#fff6dd');
      ivory.addColorStop(1, '#e7d9a8');
      paint.fillStyle = ivory;
      paint.beginPath();
      paint.moveTo(-.12, -.06);
      paint.bezierCurveTo(-.51, -.45, -.35, -.76, -.04, -.99);
      paint.bezierCurveTo(.11, -1.09, .48, -.58, .33, -.35);
      paint.quadraticCurveTo(.24, -.16, -.12, -.06);
      paint.fill();
      paint.restore();
    }

    const trumpet = paint.createRadialGradient(.025, .055, .04, .015, .025, .37);
    trumpet.addColorStop(0, '#8d471f');
    trumpet.addColorStop(.37, '#c6752d');
    trumpet.addColorStop(.68, '#e8a12e');
    trumpet.addColorStop(.86, '#ffd168');
    trumpet.addColorStop(1, '#e9a74a');
    paint.fillStyle = trumpet;
    paint.beginPath();
    for (let step = 0; step <= 96; step++) {
      const radians = step / 96 * Math.PI * 2;
      const rim = .327 + .022 * Math.cos(9 * radians);
      const rimX = Math.cos(radians) * rim + .015;
      const rimY = Math.sin(radians) * rim * .91 + .025;
      if (step === 0) paint.moveTo(rimX, rimY);
      else paint.lineTo(rimX, rimY);
    }
    paint.closePath();
    paint.fill();
    paint.restore();
  }

  // Two loops and ribbon ends gather the stems near the base.
  paint.strokeStyle = '#d3a171';
  paint.lineWidth = 4;
  paint.beginPath();
  paint.moveTo(289, 537);
  paint.bezierCurveTo(240, 507, 256, 489, 289, 537);
  paint.bezierCurveTo(314, 491, 346, 530, 289, 537);
  paint.quadraticCurveTo(273, 565, 252, 568);
  paint.moveTo(289, 537);
  paint.quadraticCurveTo(331, 552, 337, 574);
  paint.stroke();

  const pixels = paint.getImageData(0, 0, width, height).data;
  const glyphs = ['·', '∘', ':', '+', 'x', '*', '✦'];
  context.font = '10px ui-monospace, monospace';
  context.textAlign = 'center';
  context.textBaseline = 'middle';

  for (let y = 38; y < 612; y += 8) {
    for (let x = 34; x < 570; x += 7) {
      const offset = (y * width + x) * 4;
      const [r, g, b, alpha] = pixels.subarray(offset, offset + 4);
      const pattern = (x * 31 + y * 17 + (x * y) % 101) % 17;
      if (alpha < 110) {
        if (pattern === 1 && (x + 3 * y) % 7 < 2) {
          context.fillStyle = '#566049';
          context.fillText('·', x, y);
        }
        continue;
      }
      const brightness = (r * .21 + g * .72 + b * .07) / 255;
      const index = Math.min(6, 1 + Math.floor(brightness * 4 + (pattern % 3) * .6));
      context.fillStyle = `rgb(${r}, ${g}, ${b})`;
      context.fillText(glyphs[index], x, y);
    }
  }
}
