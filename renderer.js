import { bouquetMesh } from './flowers.js';

const sceneVertex = `
attribute vec3 position;
attribute vec3 normal;
attribute vec3 pigment;
attribute vec3 pivot;
attribute float motion;
uniform vec2 turn;
uniform float aspect;
uniform mediump float time;
varying vec3 material;
varying vec3 lightNormal;
varying vec3 world;

mat2 rotate(float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, s, -s, c);
}

void main() {
  vec3 point = position;
  vec3 direction = normal;
  if (motion > 7.0) {
    float spin = motion * 3.2 + time * (0.7 + fract(motion));
    point = position - pivot;
    point.xz = rotate(spin) * point.xz;
    point.xy = rotate(spin * .37) * point.xy;
    direction.xz = rotate(spin) * direction.xz;
    direction.xy = rotate(spin * .37) * direction.xy;
    point += pivot;
    float driftHeight = mod(pivot.y + 2.75 - time * (.15 + fract(motion) * .24), 5.5) - 2.75;
    point.y += driftHeight - pivot.y;
    point.x += .22 * sin(point.y * 1.65 + motion + time * .7);
    point.z += .24 * cos(point.y * 1.17 + motion);
    point = mix(pivot, point, smoothstep(.4, 2., time));
  } else if (motion > .5) {
    float opening = smoothstep(motion * .29 - .18, motion * .29 + 1.68, time);
    point = position - pivot;
    point.xy *= mix(.20, 1., opening);
    point.z += length(point.xy) * (.82 - .82 * opening);
    point += pivot;
  }

  point.xz = rotate(motion > 7.0 ? turn.x * .25 : turn.x) * point.xz;
  point.yz = rotate(turn.y) * point.yz;
  if (motion <= 7.0) {
    direction.xz = rotate(turn.x) * direction.xz;
    direction.yz = rotate(turn.y) * direction.yz;
  }
  point.y += .036 * sin(time * 1.11);
  world = point;
  material = pigment;
  lightNormal = direction;
  float distance = 7.8 + 1.4 * (1.0 - smoothstep(0., 3.2, time)) - point.z;
  float lens = 3.06;
  gl_Position = vec4(point.x * lens / aspect, (point.y + .09) * lens, distance * 1.01 - .4, distance);
}`;

const sceneFragment = `
precision mediump float;
uniform mediump float time;
varying vec3 material;
varying vec3 lightNormal;
varying vec3 world;
void main() {
  vec3 normal = normalize(lightNormal) * (gl_FrontFacing ? 1. : -1.);
  vec3 lamp = normalize(vec3(-.62 + .34 * sin(time * .30), .94, .88));
  float direct = max(0., dot(normal, lamp));
  float rim = pow(max(0., dot(normal, normalize(vec3(.7, .45, -.85)))), 1.4);
  float sheen = pow(max(0., dot(normal, normalize(lamp + vec3(0., 0., 1.)))), 9.);
  float spot = 1.15 - .17 * length(world.xy * vec2(.65, .42) - vec2(-.24, .46));
  vec3 light = vec3(.46, .40, .33) + spot * (direct * vec3(.87, .80, .68) + rim * vec3(.29, .22, .14));
  gl_FragColor = vec4(material * light + sheen * vec3(.21, .13, .071), 1.);
}`;

const screenVertex = `
attribute vec2 corner;
varying vec2 uv;
void main() {
  uv = corner * .5 + .5;
  gl_Position = vec4(corner, 0., 1.);
}`;

const screenFragment = `
precision highp float;
uniform sampler2D image;
uniform sampler2D type;
uniform vec2 grid;
varying vec2 uv;
void main() {
  vec2 cell = floor(uv * grid);
  vec2 middle = (cell + .5) / grid;
  vec4 swatch = texture2D(image, middle);
  if (swatch.a < .18) {
    gl_FragColor = vec4(0.);
    return;
  }
  float luminance = dot(swatch.rgb, vec3(.24, .60, .16));
  float random = fract(sin(dot(cell, vec2(35.15, 97.77))) * 32141.73);
  float index = floor(clamp(1. + luminance * 7.7 + (random - .5) * .93, 0., 8.));
  vec2 local = fract(uv * grid);
  float ink = texture2D(type, vec2((index + local.x) / 9., 1. - local.y)).r;
  vec3 color = clamp(swatch.rgb * 1.21 + vec3(.03, .014, 0.), 0., 1.);
  gl_FragColor = vec4(color, (.13 + .87 * ink) * min(1., swatch.a * 1.6));
}`;

function program(gl, vertex, fragment) {
  const result = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(result, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(result);
  if (!gl.getProgramParameter(result, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(result));
  return result;
}

function texture(gl, unit) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  const result = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, result);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return result;
}

function glyphAtlas() {
  const glyphs = ['·', '.', ':', '+', '*', 'x', 'o', '%', '#'];
  const atlas = document.createElement('canvas');
  atlas.width = 20 * glyphs.length;
  atlas.height = 26;
  const paint = atlas.getContext('2d');
  paint.fillStyle = '#000';
  paint.fillRect(0, 0, atlas.width, atlas.height);
  paint.fillStyle = '#fff';
  paint.font = 'bold 25px monospace';
  paint.textAlign = 'center';
  paint.textBaseline = 'middle';
  glyphs.forEach((glyph, i) => paint.fillText(glyph, 10 + 20 * i, 13));
  return atlas;
}

export function renderBouquet(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: false });
  if (!gl) throw new Error('WebGL is unavailable.');

  const scene = program(gl, sceneVertex, sceneFragment);
  const screen = program(gl, screenVertex, screenFragment);
  const vertices = bouquetMesh();
  const stride = 13;
  const mesh = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  const attributes = ['position', 'normal', 'pigment', 'pivot', 'motion'].map((name, i) => ({
    location: gl.getAttribLocation(scene, name), count: i === 4 ? 1 : 3, offset: i * 12,
  }));
  const sceneUniforms = Object.fromEntries(['turn', 'aspect', 'time'].map(name => [name, gl.getUniformLocation(scene, name)]));

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(screen, 'corner');
  const grid = gl.getUniformLocation(screen, 'grid');

  texture(gl, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, glyphAtlas());
  const color = texture(gl, 0);
  const depth = gl.createRenderbuffer();
  const target = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);

  gl.useProgram(screen);
  gl.uniform1i(gl.getUniformLocation(screen, 'image'), 0);
  gl.uniform1i(gl.getUniformLocation(screen, 'type'), 1);
  gl.clearColor(0, 0, 0, 0);

  let targetWidth = 0;
  let targetHeight = 0;

  return ({ angle, pitch, time }) => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const pixelRatio = Math.min(devicePixelRatio || 1, 2);
    const displayWidth = Math.round(width * pixelRatio);
    const displayHeight = Math.round(height * pixelRatio);
    if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
      canvas.width = displayWidth;
      canvas.height = displayHeight;
    }

    const rows = Math.max(81, Math.min(134, Math.round(height / 4.7)));
    const columns = Math.round(rows * width / height * 1.36);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    if (targetWidth !== columns * 2 || targetHeight !== rows * 2) {
      targetWidth = columns * 2;
      targetHeight = rows * 2;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, targetWidth, targetHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, targetWidth, targetHeight);
    }

    gl.viewport(0, 0, targetWidth, targetHeight);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(scene);
    gl.uniform2f(sceneUniforms.turn, angle, pitch);
    gl.uniform1f(sceneUniforms.aspect, width / height);
    gl.uniform1f(sceneUniforms.time, time);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
    for (const { location, count, offset } of attributes) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, count, gl.FLOAT, false, stride * 4, offset);
    }
    gl.drawArrays(gl.TRIANGLES, 0, vertices.length / stride);
    for (const { location } of attributes) gl.disableVertexAttribArray(location);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, displayWidth, displayHeight);
    gl.disable(gl.DEPTH_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(screen);
    gl.uniform2f(grid, columns, rows);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disableVertexAttribArray(corner);
  };
}
