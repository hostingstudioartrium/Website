// Draws one flat picture and shifts each pixel by its depth, so it looks 3D.
// Plain WebGL: there is no 3D model and no three.js.

const VERT = `
attribute vec2 p;
uniform vec2 fit;
varying vec2 uv;
void main() {
  uv = vec2(p.x, -p.y) * 0.5 + 0.5;
  gl_Position = vec4(p * fit, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;
varying vec2 uv;
uniform sampler2D colour;
uniform sampler2D depth;
uniform vec2 view;
const int STEPS = 40;
const float FOCUS = 0.45; // the depth that stays still

vec2 at(float z) { return uv + view * (z - FOCUS); }

void main() {
  // Walk from the nearest layer to the farthest until we meet the surface,
  // so near parts correctly cover what is behind them.
  float z = 1.0;
  float dz = 1.0 / float(STEPS);
  float prev = texture2D(depth, at(1.0)).r - 1.0;
  for (int i = 0; i < STEPS; i++) {
    if (prev >= 0.0) break;
    z -= dz;
    float now = texture2D(depth, at(z)).r - z;
    if (now >= 0.0) {
      z += dz * now / (now - prev);
      break;
    }
    prev = now;
  }
  vec2 s = at(clamp(z, 0.0, 1.0));
  vec2 inside = step(vec2(0.0), s) * step(s, vec2(1.0));
  gl_FragColor = texture2D(colour, s) * inside.x * inside.y;
}`;

export type Picture = { colour: HTMLImageElement; depth: HTMLImageElement };

export function createDepthRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;

  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const uFit = uniform("fit");
  const uView = uniform("view");
  gl.uniform1i(uniform("colour"), 0);
  gl.uniform1i(uniform("depth"), 1);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const textures = [0, 1].map((unit) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return texture;
  });

  let ratio = 0;

  return {
    setPicture({ colour, depth }: Picture) {
      [colour, depth].forEach((image, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      });
      ratio = colour.naturalWidth / colour.naturalHeight;
    },
    /** x and y are the shift between the nearest and farthest parts, as a fraction of the width */
    draw(x: number, y: number) {
      if (!ratio) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const box = w / h;
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uFit, Math.min(1, ratio / box), Math.min(1, box / ratio));
      gl.uniform2f(uView, x, y * ratio);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
    },
  };
}
