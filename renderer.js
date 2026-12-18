import { bouquetMesh } from './flowers.js?v=7';

const sceneVertex = `
attribute vec3 position;
attribute vec3 normal;
attribute vec3 pigment;
attribute vec3 pivot;
attribute float motion;
attribute vec4 growth;
uniform vec2 turn;
uniform float aspect;
uniform float approach;
uniform mediump float time;
varying vec3 material;
varying vec3 lightNormal;
varying vec3 world;
varying float visibility;
varying float glow;

mat2 rotate(float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, s, -s, c);
}

vec3 hinge(vec3 v, vec3 axis, float angle) {
  return v * cos(angle) + cross(axis, v) * sin(angle) + axis * dot(axis, v) * (1. - cos(angle));
}

void main() {
  vec3 point = position;
  vec3 direction = normal;
  visibility = 1.;
  glow = 0.;
  if (motion > 7.0) {
    float id = (motion - 8.) / .197;
    float seed = fract(id * .61803);
    float flight = clamp((time - seed * 1.9) / 3.1, 0., 1.);
    float orbit = id * 2.39996 + flight * 8.7;
    float radius = .47 + flight * (1.85 + .42 * seed);
    vec3 rising = vec3(radius * cos(orbit), -2.95 + 5.85 * flight, radius * .69 * sin(orbit));
    float fall = fract(seed + (4.9 - time) * (.087 + .032 * seed));
    vec3 drifting = vec3(pivot.x + .22 * sin(fall * 6.28 + seed), fall * 5.8 - 2.9, pivot.z);
    float settle = smoothstep(3.65, 5.0, time);
    float duringRise = smoothstep(.01, .14, flight) * (1. - smoothstep(.78, 1., flight)) * (1. - settle);
    float duringFall = settle * (1. - step(33.5, id)) * smoothstep(0., .08, fall) * (1. - smoothstep(.91, 1., fall));
    visibility = max(duringRise, duringFall);
    float spin = seed * 7. + time * (1.1 + seed * 1.8);
    point -= pivot;
    point.xz = rotate(spin) * point.xz;
    point.xy = rotate(spin * .67) * point.xy;
    direction.xz = rotate(spin) * direction.xz;
    direction.xy = rotate(spin * .67) * direction.xy;
    point = point * (.46 + visibility * .54) + mix(rising, drifting, settle);
    glow = duringRise * .36;
  } else if (motion > 3.9 && motion < 4.7) {
    float progress = smoothstep(.16, 2.31, time);
    float paperY = motion < 4.15 ? (position.y - pivot.y) / 2.66 : (pivot.y - position.y) / .61;
    float seam = progress * 1.25 - paperY - .08 * sin(atan(point.x, point.z) * 13. + paperY * 32.) * (1. - progress);
    visibility = smoothstep(0., .105, seam);
    glow = .68 * exp(-abs(seam - .06) * 17.) * (1. - progress);
    point.xz *= mix(.54, 1., progress);
  } else if (motion > 4.7) {
    float sewing = smoothstep(2.05, 3.51, time);
    point = pivot + (point - pivot) * vec3(sewing, .26 + .74 * sewing, .6 + .4 * sewing);
    visibility = sewing;
    glow = sewing * (1. - sewing) * .78;
  } else {
    float delay = abs(motion) - 1.;
    float rise = smoothstep(.72 + delay * .29, 2.87 + delay * .44, time);
    visibility = smoothstep(.025, .24, rise);

    if (motion > .5) {
      float organ = growth.w;
      vec3 forward = growth.xyz;
      vec3 local = position - pivot;
      float start = 2.52 + delay * .82;
      float finish = 3.91 + delay * .86;
      if (organ < 6.5) {
        float beat = floor((organ - 1.) * .5) * .075 + mod(organ - 1., 2.) * .20;
        float opening = smoothstep(start + beat, finish + beat, time);
        float curl = 1.43 * (1. - opening) - .13 * sin(opening * 3.14159) * opening;
        vec3 radius = local - forward * dot(forward, local);
        vec3 axis = normalize(cross(radius, forward));
        vec3 neck = normalize(radius) * .054 * (1. - opening);
        point = pivot + neck + hinge(local - neck, axis, curl);
        direction = hinge(normal, axis, curl);
        glow = .30 * sin(opening * 3.14159) * smoothstep(.11, .49, length(radius));
      } else if (organ < 8.5) {
        float opening = smoothstep(start + .57, finish + .34, time);
        float lengthwise = dot(forward, local);
        vec3 radius = local - forward * lengthwise;
        point = pivot + forward * lengthwise * mix(.44, 1., opening) + radius * mix(.25, 1., opening);
        glow = .72 * sin(opening * 3.14159);
      } else {
        float release = start + .64 + (organ - 9.) * .87;
        float flight = clamp((time - release) / 1.57, 0., 1.);
        float pulse = smoothstep(0., .25, flight) * (1. - smoothstep(.61, 1., flight));
        point += forward * (.66 * flight) + vec3(.033 * sin(flight * 12. + organ * 21.), .28 * flight, .08 * flight);
        visibility *= pulse;
        glow = pulse * .81;
      }
    }

    // Stems and heads grow together from the knot, sharing the same transform.
    float yaw = (1. - rise) * (.40 + .16 * sin(delay * 7.));
    mat2 rising = rotate(yaw);
    point.xz = rising * point.xz * mix(.30, 1., rise);
    point.y = -1.49 + (point.y + 1.49) * mix(.14, 1., rise);
    direction.xz = rising * direction.xz;
    point.xz += .045 * smoothstep(-1.48, 1.6, position.y) * vec2(sin(time * 1.24 + pivot.x), cos(time * .93 + pivot.z));
  }

  point.xz = rotate(motion > 7.0 ? turn.x * .18 : turn.x) * point.xz;
  point.yz = rotate(turn.y) * point.yz;
  if (motion <= 7.0) {
    direction.xz = rotate(turn.x) * direction.xz;
    direction.yz = rotate(turn.y) * direction.yz;
  }
  point.y += .036 * sin(time * 1.11);
  world = point;
  material = pigment;
  lightNormal = direction;
  float distance = 7.8 + .74 * (1. - smoothstep(.15, 4.5, time)) - .58 * approach - point.z;
  float lens = 3.12 + .26 * (1. - smoothstep(.25, 4.6, time));
  float crane = .52 * (1. - smoothstep(.15, 3.6, time));
  gl_Position = vec4(point.x * lens / aspect, (point.y + .01 + crane) * lens, distance * 1.01 - .4, distance);
}`;

const sceneFragment = `
precision mediump float;
uniform mediump float time;
varying vec3 material;
varying vec3 lightNormal;
varying vec3 world;
varying float visibility;
varying float glow;
void main() {
  if (visibility < .12) discard;
  vec3 normal = normalize(lightNormal) * (gl_FrontFacing ? 1. : -1.);
  vec3 lamp = normalize(vec3(-.62 + .34 * sin(time * .30), .94, .88));
  float direct = max(0., dot(normal, lamp));
  float rim = pow(max(0., dot(normal, normalize(vec3(.7, .45, -.85)))), 1.4);
  float sheen = pow(max(0., dot(normal, normalize(lamp + vec3(0., 0., 1.)))), 9.);
  float spot = 1.15 - .17 * length(world.xy * vec2(.65, .42) - vec2(-.24, .46));
  float shaft = smoothstep(-.52, .69, sin(world.x * 2.1 + world.y * 1.5 - world.z * .5 + .65 * sin(time * .61)));
  vec3 light = vec3(.51, .47, .41) + spot * (direct * vec3(.82, .78, .72) + rim * vec3(.25, .20, .16));
  vec3 illuminated = material * light * (.80 + .26 * shaft) + vec3(1., .73, .33) * (sheen * .22 + glow);
  float depth = clamp(.58 + world.z * .105, .24, .94);
  gl_FragColor = vec4(illuminated * (.67 + .33 * visibility), depth);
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
uniform float wish;
uniform float softness;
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
  vec2 gap = 1. / grid;
  float neighbor = max(max(texture2D(image, middle + vec2(gap.x, 0.)).a, texture2D(image, middle - vec2(gap.x, 0.)).a),
                       max(texture2D(image, middle + vec2(0., gap.y)).a, texture2D(image, middle - vec2(0., gap.y)).a));
  float contact = 1. - .42 * smoothstep(.022, .145, neighbor - swatch.a);
  vec3 color = clamp(mix(swatch.rgb, texture2D(image, uv).rgb, softness) * (1.32 * contact) + vec3(.024, .014, .008), 0., 1.);
  float release = .066 + .475 * middle.y + .065 * sin(middle.x * 14. + middle.y * 5.) + .064 * random;
  float unweave = smoothstep(release, release + .17, wish);
  float seam = exp(-pow((wish - release + .015) / .048, 2.)) * smoothstep(.015, .079, wish);
  vec3 molten = mix(vec3(1., .51, .33), vec3(1., .94, .73), ink);
  color = mix(color, molten, .97 * seam);
  float opacity = max(mix(.19 + .81 * ink, .66 + .34 * ink, softness), seam * .79) * (1. - unweave);
  gl_FragColor = vec4(color, opacity);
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
  const stride = 17;
  const mesh = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  const attributes = [
    ['position', 3, 0], ['normal', 3, 3], ['pigment', 3, 6], ['pivot', 3, 9],
    ['motion', 1, 12], ['growth', 4, 13],
  ].map(([name, count, offset]) => ({ location: gl.getAttribLocation(scene, name), count, offset: offset * 4 }));
  const sceneUniforms = Object.fromEntries(['turn', 'aspect', 'time', 'approach'].map(name => [name, gl.getUniformLocation(scene, name)]));

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(screen, 'corner');
  const grid = gl.getUniformLocation(screen, 'grid');
  const wishUniform = gl.getUniformLocation(screen, 'wish');
  const softness = gl.getUniformLocation(screen, 'softness');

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

  function draw({ angle, pitch, time, wish, approach }) {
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

    const rows = Math.max(110, Math.min(190, Math.round(height / 3.35)));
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
    gl.uniform1f(sceneUniforms.approach, approach);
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
    gl.uniform1f(wishUniform, wish);
    gl.uniform1f(softness, width < 500 ? .84 : .42);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disableVertexAttribArray(corner);
  }

  const origins = [];
  for (let i = 0; i + stride < vertices.length; i += stride * 237) {
    if (vertices[i + 12] < 7) origins.push([vertices[i], vertices[i + 1], vertices[i + 2]]);
  }
  return { draw, origins };
}
