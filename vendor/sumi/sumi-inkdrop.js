/*!
 * sumi — InkDrop (giọt mực rơi vào nước), bản gom sẵn cho trang tĩnh.
 * Nguồn: https://github.com/tengubyte/sumi (commit 74c557f), giấy phép MIT, (c) 2026 TenguByte.
 * Chỉ gồm các file: noiseGlsl.ts, fluidGlsl.ts, webgl.ts, fluid.ts, random.ts, splatGlsl.ts, splatShader.ts, dropFluid.ts, dropGlsl.ts, dropThrownGlsl.ts, dropWetGlsl.ts, splatterToneGlsl.ts, splatterGlsl.ts, dropTopGlsl.ts, play.ts, inkDrop.ts.
 * Đã bỏ kiểu TypeScript bằng node:module stripTypeScriptTypes; logic giữ nguyên, không sửa.
 */
(function () {
"use strict";
// ---- noiseGlsl.ts ----
const __mod_noiseGlsl = (() => {
const NOISE_GLSL = `
float hash2(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise2(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}
float clamp01(float x) {
  return clamp(x, 0.0, 1.0);
}
// A push of up to half a unit either way that changes slowly across p. Added to the coordinates a shape is
// drawn in, it bends the shape out of its circle or its straight line.
vec2 warp2(vec2 p) {
  return vec2(fbm(p), fbm(p + vec2(5.2, 1.3))) - 0.5;
}
`;

return { NOISE_GLSL };
})();

// ---- fluidGlsl.ts ----
const __mod_fluidGlsl = (() => {
const { NOISE_GLSL } = __mod_noiseGlsl;
const FLUID_VERTEX = `
attribute vec2 corner;
uniform vec2 texel;
varying vec2 uv, l, r, t, b;
void main() {
  uv = corner * 0.5 + 0.5;
  l = uv - vec2(texel.x, 0.0);
  r = uv + vec2(texel.x, 0.0);
  t = uv + vec2(0.0, texel.y);
  b = uv - vec2(0.0, texel.y);
  gl_Position = vec4(corner, 0.0, 1.0);
}`;
const HEAD = `
precision highp float;
varying vec2 uv, l, r, t, b;
`;
const ADVECT = `${HEAD}
uniform sampler2D vel, src;
uniform float dt, decay, aspect;
void main() {
  vec2 v = texture2D(vel, uv).xy;
  gl_FragColor = decay * texture2D(src, uv - dt * vec2(v.x / aspect, v.y));
}`;
const CURL = `${HEAD}
uniform sampler2D vel;
uniform float h;
void main() {
  float c = texture2D(vel, r).y - texture2D(vel, l).y - texture2D(vel, t).x + texture2D(vel, b).x;
  gl_FragColor = vec4(c / (2.0 * h), 0.0, 0.0, 1.0);
}`;
const FORCE = `${HEAD}
uniform sampler2D vel, curl, ink;
uniform float dt, eps, sink, h;
void main() {
  float c = texture2D(curl, uv).x;
  vec2 n = vec2(abs(texture2D(curl, t).x) - abs(texture2D(curl, b).x), abs(texture2D(curl, r).x) - abs(texture2D(curl, l).x));
  n /= length(n) + 1e-4;
  vec2 v = texture2D(vel, uv).xy + dt * eps * h * c * vec2(n.x, -n.y);
  v.y -= dt * sink * texture2D(ink, uv).a;
  gl_FragColor = vec4(v, 0.0, 1.0);
}`;
const DIVERGENCE = `${HEAD}
uniform sampler2D vel;
uniform float h;
void main() {
  vec2 c = texture2D(vel, uv).xy;
  float L = l.x < 0.0 ? -c.x : texture2D(vel, l).x;
  float R = r.x > 1.0 ? -c.x : texture2D(vel, r).x;
  float T = t.y > 1.0 ? -c.y : texture2D(vel, t).y;
  float B = b.y < 0.0 ? -c.y : texture2D(vel, b).y;
  gl_FragColor = vec4((R - L + T - B) / (2.0 * h), 0.0, 0.0, 1.0);
}`;
const JACOBI = `${HEAD}
uniform sampler2D p, div;
uniform float h;
void main() {
  float s = texture2D(p, l).x + texture2D(p, r).x + texture2D(p, t).x + texture2D(p, b).x;
  gl_FragColor = vec4((s - h * h * texture2D(div, uv).x) * 0.25, 0.0, 0.0, 1.0);
}`;
const PROJECT = `${HEAD}
uniform sampler2D p, vel;
uniform float h;
void main() {
  vec2 g = vec2(texture2D(p, r).x - texture2D(p, l).x, texture2D(p, t).x - texture2D(p, b).x) / (2.0 * h);
  gl_FragColor = vec4(texture2D(vel, uv).xy - g, 0.0, 1.0);
}`;
const SPLAT = `${HEAD}
${NOISE_GLSL}
uniform sampler2D src;
uniform vec2 at;
uniform float aspect, radius, rough, seed;
uniform vec4 add;
void main() {
  vec2 e = uv - at;
  e.x *= aspect;
  float g = exp(-dot(e, e) / (radius * radius));
  float n = mix(1.0, 0.4 + 1.2 * fbm(uv * vec2(aspect, 1.0) * 40.0 + seed), rough);
  gl_FragColor = texture2D(src, uv) + add * g * n;
}`;
const SHOW = `${HEAD}
uniform sampler2D ink;
uniform float strength, aspect;
void main() {
  vec4 i = texture2D(ink, uv);
  float d = max(i.a, 0.0);
  float wall = min(min(uv.x, 1.0 - uv.x) * aspect, min(uv.y, 1.0 - uv.y));
  float a = (1.0 - exp(-strength * d)) * smoothstep(0.0, 0.06, wall);
  gl_FragColor = vec4(clamp(i.rgb / max(d, 1e-4), 0.0, 1.0) * a, a);
}`;

return { FLUID_VERTEX, ADVECT, CURL, FORCE, DIVERGENCE, JACOBI, PROJECT, SPLAT, SHOW };
})();

// ---- webgl.ts ----
const __mod_webgl = (() => {
function compile(gl, type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) === true) return shader;
    gl.deleteShader(shader);
    return null;
}
function linkProgram(gl, vertexSource, fragmentSource) {
    const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
    if (!vertex || !fragment) return null;
    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (gl.getProgramParameter(program, gl.LINK_STATUS) === true) return program;
    gl.deleteProgram(program);
    return null;
}
function uploadTexture(gl, image, format, premultiply) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
    gl.texImage2D(gl.TEXTURE_2D, 0, format, format, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
}
function fitCanvas(gl, canvas, maxPixels = Infinity) {
    const area = Math.max(canvas.clientWidth * canvas.clientHeight, 1);
    const scale = Math.min(window.devicePixelRatio, 2, Math.sqrt(maxPixels / area));
    const width = Math.max(1, Math.round(canvas.clientWidth * scale));
    const height = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (canvas.width === width && canvas.height === height) return false;
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);
    return true;
}
const COVER_VERTEX = `
attribute vec2 corner;
void main() {
  gl_Position = vec4(corner, 0.0, 1.0);
}`;
function coverProgram(gl, fragmentSource) {
    const program = linkProgram(gl, COVER_VERTEX, fragmentSource);
    if (!program) return null;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
        -1,
        -1,
        3,
        -1,
        -1,
        3
    ]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "corner");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    return (name)=>gl.getUniformLocation(program, name);
}
function drawCover(gl) {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
}

return { linkProgram, uploadTexture, fitCanvas, COVER_VERTEX, coverProgram, drawCover };
})();

// ---- fluid.ts ----
const __mod_fluid = (() => {
const { ADVECT, CURL, DIVERGENCE, FLUID_VERTEX, FORCE, JACOBI, PROJECT, SHOW, SPLAT } = __mod_fluidGlsl;
const { linkProgram } = __mod_webgl;
class Pair {
    read;
    write;
    constructor(read, write){
        this.read = read;
        this.write = write;
    }
    swap() {
        [this.read, this.write] = [
            this.write,
            this.read
        ];
    }
}
const PASSES = {
    advect: ADVECT,
    curl: CURL,
    force: FORCE,
    divergence: DIVERGENCE,
    jacobi: JACOBI,
    project: PROJECT,
    splat: SPLAT,
    show: SHOW
};
const VELOCITY_ROWS = 160;
const INK_ROWS = 640;
const PRESSURE_STEPS = 24;
function target(gl, type, width, height) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, type, null);
    const buffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    if (complete) {
        gl.viewport(0, 0, width, height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return complete ? {
        texture,
        buffer,
        width,
        height
    } : null;
}
function program(gl, fragment) {
    const linked = linkProgram(gl, FLUID_VERTEX, fragment);
    if (!linked) return null;
    const found = new Map();
    const at = (name)=>{
        if (!found.has(name)) found.set(name, gl.getUniformLocation(linked, name));
        return found.get(name) ?? null;
    };
    return [
        linked,
        at
    ];
}
class Fluid {
    gl;
    programs;
    fields;
    aspect;
    constructor(gl, programs, fields, aspect){
        this.gl = gl;
        this.programs = programs;
        this.fields = fields;
        this.aspect = aspect;
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
            -1,
            -1,
            3,
            -1,
            -1,
            3
        ]), gl.STATIC_DRAW);
    }
    static open(gl, aspect) {
        const half = gl.getExtension("OES_texture_half_float");
        if (!half || !gl.getExtension("OES_texture_half_float_linear")) return null;
        gl.getExtension("EXT_color_buffer_half_float");
        const programs = {};
        for (const [pass, source] of Object.entries(PASSES)){
            const made = program(gl, source);
            if (!made) return null;
            programs[pass] = made;
        }
        const make = (rows)=>target(gl, half.HALF_FLOAT_OES, Math.max(1, Math.round(rows * aspect)), rows);
        const [a, b] = [
            make(INK_ROWS),
            make(INK_ROWS)
        ];
        const [c, d, e, f, g, h] = Array.from({
            length: 6
        }, ()=>make(VELOCITY_ROWS));
        if (!a || !b || !c || !d || !e || !f || !g || !h) return null;
        const fields = {
            ink: new Pair(a, b),
            velocity: new Pair(c, d),
            pressure: new Pair(e, f),
            divergence: g,
            curl: h
        };
        return new Fluid(gl, programs, fields, aspect);
    }
    splat(field, at, radius, add, rough = 0, seed = 0) {
        const pair = this.fields[field];
        this.run("splat", pair.write, {
            src: pair.read,
            at,
            aspect: this.aspect,
            radius,
            rough,
            seed,
            add
        });
        pair.swap();
    }
    step(dt, flow) {
        const { velocity, pressure, ink, divergence, curl } = this.fields;
        const { aspect } = this;
        const h = 1 / VELOCITY_ROWS;
        this.run("curl", curl, {
            vel: velocity.read,
            h
        });
        this.run("force", velocity.write, {
            vel: velocity.read,
            curl,
            ink: ink.read,
            dt,
            h,
            eps: flow.curl,
            sink: flow.sink
        });
        velocity.swap();
        this.run("divergence", divergence, {
            vel: velocity.read,
            h
        });
        for(let i = 0; i < PRESSURE_STEPS; i++){
            this.run("jacobi", pressure.write, {
                p: pressure.read,
                div: divergence,
                h
            });
            pressure.swap();
        }
        this.run("project", velocity.write, {
            p: pressure.read,
            vel: velocity.read,
            h
        });
        velocity.swap();
        this.run("advect", velocity.write, {
            vel: velocity.read,
            src: velocity.read,
            dt,
            decay: flow.velocityDecay,
            aspect
        });
        velocity.swap();
        this.run("advect", ink.write, {
            vel: velocity.read,
            src: ink.read,
            dt,
            decay: flow.inkDecay,
            aspect
        });
        ink.swap();
    }
    show(strength) {
        this.run("show", null, {
            ink: this.fields.ink.read,
            strength,
            aspect: this.aspect
        });
    }
    run(pass, out, uniforms) {
        const { gl } = this;
        const [linked, at] = this.programs[pass];
        gl.useProgram(linked);
        const corner = gl.getAttribLocation(linked, "corner");
        gl.enableVertexAttribArray(corner);
        gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
        let unit = 0;
        for (const [name, value] of Object.entries(uniforms)){
            if (typeof value === "number") gl.uniform1f(at(name), value);
            else if (!(value instanceof Float32Array)) {
                gl.activeTexture(gl.TEXTURE0 + unit);
                gl.bindTexture(gl.TEXTURE_2D, value.texture);
                gl.uniform1i(at(name), unit++);
            } else if (value.length === 2) gl.uniform2fv(at(name), value);
            else gl.uniform4fv(at(name), value);
        }
        const width = out ? out.width : gl.drawingBufferWidth;
        const height = out ? out.height : gl.drawingBufferHeight;
        gl.uniform2f(at("texel"), 1 / width, 1 / height);
        gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.buffer : null);
        gl.viewport(0, 0, width, height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
}

return { Fluid };
})();

// ---- random.ts ----
const __mod_random = (() => {
function random(seed) {
    let a = Math.floor(seed * 1000) >>> 0;
    return ()=>{
        a = a + 0x6d2b79f5 >>> 0;
        let t = a;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}

return { random };
})();

// ---- splatGlsl.ts ----
const __mod_splatGlsl = (() => {
const SPLAT_VERTEX = `
attribute vec2 corner;
void main() {
  gl_Position = vec4(corner, 0.0, 1.0);
}`;
const SPLAT_FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 res;
uniform vec2 size;
uniform float time;
uniform vec3 ink;
uniform vec3 under;
// Per splat. A: centre x, y, throw angle, radius. B: seed, finger spread, finger count.
// C: droplet count, reach, droplet spread, delay.
uniform vec4 R0;
uniform vec3 R1;
uniform vec4 R2;
uniform vec4 K0;
uniform vec3 K1;
uniform vec4 K2;
// Mist. M0: centre x, y, angle, cone (cosine floor). M1: reach, cell size, density (0 for none), delay.
uniform vec4 M0;
uniform vec4 M1;

// Sine-free value noise: sin() of large numbers loses precision on some phone GPUs.
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s;
}
float expoOut(float x) { return x >= 1.0 ? 1.0 : 1.0 - pow(2.0, -10.0 * max(x, 0.0)); }
float segment(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

// Negative inside the ink.
float splat(vec2 p, vec4 A, vec3 B, vec4 C) {
  float t = time - C.w;
  if (A.w <= 0.0 || t <= 0.0) return 1e4;
  vec2 c = A.xy;
  float radius = A.w;
  float s = B.x;
  vec2 dir = vec2(cos(A.z), sin(A.z));
  vec2 side = vec2(-dir.y, dir.x);
  // An angled hit stretches the pool along the throw.
  vec2 v = p - c;
  v = dir * dot(v, dir) / (1.0 + 0.35 * expoOut(t / 0.2)) + side * dot(v, side);
  float r = length(v);
  vec2 around = v / max(r, 1e-4);
  float rim = radius * (1.0 + 0.25 * (fbm(around * 1.3 + s) - 0.5) + 0.1 * (noise(around * 6.0 + s * 3.0) - 0.5));
  float d = r - rim * expoOut(t / 0.3);
  // Fingers grow longest along the throw; some shed a bead off the tip.
  for (int i = 0; i < 18; i++) {
    float fi = float(i);
    if (fi >= B.z) break;
    float ha = hash(vec2(fi, s));
    float hl = hash(vec2(s, fi + 3.0));
    float hw = hash(vec2(fi + 7.0, s * 1.7));
    float fa = A.z + (ha - 0.5) * B.y;
    float lean = pow(0.5 + 0.5 * cos(fa - A.z), 2.5);
    float len = radius * (0.4 + 2.8 * hl * lean) * expoOut(clamp((t - 0.02) / 0.5, 0.0, 1.0));
    float w = radius * (0.07 + 0.12 * hw);
    vec2 u = vec2(cos(fa), sin(fa));
    vec2 tip = c + u * (rim * 0.8 + len);
    d = smin(d, segment(p, c + u * rim * 0.4, tip, w, w * 0.3), radius * 0.14);
    float gap = radius * (0.15 + 0.35 * hl) * expoOut(clamp((t - 0.08) / 0.6, 0.0, 1.0));
    if (hw > 0.45) d = min(d, length(p - tip - u * gap) - w * (0.5 + 0.5 * hw));
  }
  // Droplets: a motion streak behind while flying; on landing they skid, narrow tail leading.
  for (int i = 0; i < 18; i++) {
    float fi = float(i);
    if (fi >= C.x) break;
    fi += 40.0;
    float ha = hash(vec2(fi, s));
    float hd = hash(vec2(s + 2.0, fi));
    float hr = hash(vec2(fi * 1.3, s + 5.0));
    float fa = A.z + (ha - 0.5) * C.z * (0.35 + hd);
    vec2 u = vec2(cos(fa), sin(fa));
    float dist = radius * (1.9 + 4.6 * hd) * C.y;
    float e = expoOut(clamp((t - 0.02) / (0.3 + 0.55 * hd), 0.0, 1.0));
    vec2 at = c + u * dist * e;
    float rr = radius * (0.025 + 0.11 * pow(hr, 3.0));
    float streak = dist * (1.0 - e) * 0.45;
    if (streak > 0.5) d = min(d, segment(p, at - u * streak, at, rr * 0.3, rr));
    d = min(d, segment(p, at, at + u * rr * (1.0 + 3.0 * hd) * e, rr, rr * 0.2));
  }
  return d;
}

// At most one speck per grid cell, inside the throw's cone, landing later the further out it is.
// Returns the speck's distance in x when it is the main ink, in y when it is the second.
vec2 mist(vec2 p) {
  if (M1.z <= 0.0) return vec2(1e4);
  float t = time - M1.w;
  vec2 cell = floor(p / M1.y);
  vec2 at = (cell + 0.2 + 0.6 * vec2(hash(cell + 3.1), hash(cell + 8.7))) * M1.y;
  vec2 f = at - M0.xy;
  float far = length(f);
  float cone = smoothstep(M0.w, M0.w + 0.2, dot(f / max(far, 1e-4), vec2(cos(M0.z), sin(M0.z))));
  float inside = cone * smoothstep(M1.x, M1.x * 0.25, far) * smoothstep(M1.x * 0.06, M1.x * 0.14, far);
  float landed = smoothstep(0.0, 0.35, t - 0.15 - far / M1.x * 0.45 - hash(cell + 2.0) * 0.2);
  float d = step(hash(cell) / M1.z, inside * landed) > 0.5 ? length(p - at) - 0.7 * (0.5 + hash(cell + 1.3)) : 1e4;
  return hash(cell + 4.0) < 0.3 ? vec2(1e4, d) : vec2(d, 1e4);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / res * size;
  float px = size.y / res.y;
  // Ragged at the pigment scale, so no edge is a clean vector line.
  float rough = (noise(p * 0.35) - 0.5) * 0.9 + (noise(p * 0.09) - 0.5) * 1.4;
  vec2 specks = mist(p);
  float dr = min(splat(p, R0, R1, R2) + rough, specks.x);
  float dk = min(splat(p, K0, K1, K2) + rough, specks.y);
  float kr = smoothstep(px, -px, dr);
  float kb = smoothstep(px, -px, dk);
  // Dried rims are darker; granulation breaks up flat colour; ink over ink only darkens.
  float grain = 0.88 + 0.24 * fbm(p * 0.7);
  vec3 r = ink * mix(1.0, 0.72, smoothstep(5.0, 0.0, -dr)) * grain;
  vec3 k = under * mix(1.0, 0.85, smoothstep(4.0, 0.0, -dk));
  gl_FragColor = vec4(r * kr * (1.0 - kb) + k * kb * (1.0 - kr) + r * k * kr * kb, kr + kb - kr * kb);
}`;

return { SPLAT_VERTEX, SPLAT_FRAGMENT };
})();

// ---- splatShader.ts ----
const __mod_splatShader = (() => {
const { SPLAT_FRAGMENT, SPLAT_VERTEX } = __mod_splatGlsl;
const { fitCanvas, linkProgram } = __mod_webgl;
const SPLAT_SECONDS = 2.2;
const rad = (deg)=>deg * Math.PI / 180;
function rgb(hex) {
    const n = /^#[0-9a-f]{6}$/i.test(hex) ? parseInt(hex.slice(1), 16) : 0;
    return [
        (n >> 16) / 255,
        (n >> 8 & 255) / 255,
        (n & 255) / 255
    ];
}
function splatUniforms(width, height, shape) {
    const { seed = 3.7, angle = 160, x = 1.04, y = 0.3, size = 0.12, underColor = "#161314", mist = 0.55 } = shape;
    const radius = size * width;
    const unit = radius / 44;
    const turn = rad(angle);
    const cx = x * width;
    const cy = y * height;
    const back = rad(angle - 160);
    const bx = 10 * unit * Math.cos(back) + 8 * unit * Math.sin(back);
    const by = 10 * unit * Math.sin(back) - 8 * unit * Math.cos(back);
    return {
        R0: [
            cx,
            cy,
            turn,
            radius
        ],
        R1: [
            seed,
            2.4,
            12
        ],
        R2: [
            16,
            0.9,
            1.3,
            0.06
        ],
        K0: underColor === null ? [
            0,
            0,
            0,
            0
        ] : [
            cx + bx,
            cy + by,
            turn + rad(6),
            unit * 26
        ],
        K1: [
            seed * 2.19,
            2,
            8
        ],
        K2: [
            6,
            0.7,
            1.1,
            0
        ],
        M0: [
            cx,
            cy,
            turn,
            0.55
        ],
        M1: [
            330 * unit,
            9,
            Math.min(Math.max(mist, 0), 1),
            0.05
        ]
    };
}
function splatPainter(canvas, shape = {}) {
    const gl = canvas.getContext("webgl", {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        depth: false
    });
    if (!gl) return null;
    const program = linkProgram(gl, SPLAT_VERTEX, SPLAT_FRAGMENT);
    if (!program) return null;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
        -1,
        -1,
        3,
        -1,
        -1,
        3
    ]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "corner");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    const at = (name)=>gl.getUniformLocation(program, name);
    const ink = rgb(shape.color ?? "#d8001a");
    gl.uniform3fv(at("ink"), ink);
    gl.uniform3fv(at("under"), shape.underColor === null ? ink : rgb(shape.underColor ?? "#161314"));
    return {
        draw (time) {
            fitCanvas(gl, canvas);
            gl.uniform2f(at("res"), canvas.width, canvas.height);
            gl.uniform2f(at("size"), canvas.clientWidth, canvas.clientHeight);
            gl.uniform1f(at("time"), time);
            for (const [name, value] of Object.entries(splatUniforms(canvas.clientWidth, canvas.clientHeight, shape))){
                if (value.length === 3) gl.uniform3fv(at(name), value);
                else gl.uniform4fv(at(name), value);
            }
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        dispose () {
            gl.getExtension("WEBGL_lose_context")?.loseContext();
        }
    };
}

return { SPLAT_SECONDS, rgb, splatUniforms, splatPainter };
})();

// ---- dropFluid.ts ----
const __mod_dropFluid = (() => {
const { Fluid } = __mod_fluid;
const { random } = __mod_random;
const { rgb } = __mod_splatShader;
const { fitCanvas } = __mod_webgl;
const STEP = 1 / 60;
const STRENGTH = 4;
const vec = (...values)=>Float32Array.from(values);
function land(fluid, drop, ink, seed, swirl) {
    const [x, top] = drop;
    const y = 1 - top;
    fluid.splat("ink", vec(x, y), 0.035, vec(...ink.map((c)=>c * 1.4), 1.4), 0.6, seed);
    fluid.splat("velocity", vec(x, y + 0.01), 0.03, vec(0, -0.12, 0, 0));
    const jitter = 0.01 * swirl;
    for(let k = 0; k < 6; k++){
        const at = vec(x + Math.sin(seed * 13 + k * 7.1) * 0.12, y - 0.05 - 0.08 * k + Math.cos(seed * 5 + k * 3.3) * 0.08);
        fluid.splat("velocity", at, 0.02, vec(Math.sin(k * 2.1 + seed) * jitter, Math.cos(k * 1.7 + seed) * jitter, 0, 0));
    }
}
function fluidPainter(canvas, gl, drops, options, run) {
    fitCanvas(gl, canvas);
    const aspect = Math.min(Math.max(canvas.clientWidth / Math.max(canvas.clientHeight, 1), 0.25), 4);
    const fluid = Fluid.open(gl, aspect);
    if (!fluid) return null;
    const seed = random(options.seed ?? 1)() * 50;
    const swirl = Math.min(Math.max(options.swirl ?? 0.6, 0), 2);
    const speed = Math.max(options.speed ?? 1, 0.05);
    const inks = drops.map(([, , , color])=>rgb(color ?? options.color ?? "#161314"));
    const flow = {
        curl: 10 * swirl,
        sink: 2,
        velocityDecay: 0.99,
        inkDecay: 0.9995
    };
    let clock = 0;
    const landed = new Set();
    const advance = (until)=>{
        while(clock < until){
            drops.forEach((drop, i)=>{
                if (landed.has(i) || clock < (drop[2] ?? 0)) return;
                landed.add(i);
                land(fluid, drop, inks[i] ?? [
                    0,
                    0,
                    0
                ], seed + i * 1.7, swirl);
            });
            fluid.step(STEP, flow);
            clock += STEP;
        }
    };
    return {
        duration: run / speed,
        draw (seconds) {
            fitCanvas(gl, canvas);
            advance(Math.min(seconds * speed, run));
            fluid.show(STRENGTH);
        },
        dispose () {
            gl.getExtension("WEBGL_lose_context")?.loseContext();
        }
    };
}

return { fluidPainter };
})();

// ---- dropGlsl.ts ----
const __mod_dropGlsl = (() => {
const { NOISE_GLSL } = __mod_noiseGlsl;
const DROP_SECONDS = 4.5;
const DROP_FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time;
uniform float seed;
uniform float swirl;
uniform vec4 drops[3];
uniform vec3 colors[3];
${NOISE_GLSL}
const float A = 0.05;
const float RC = 0.065;
const float G0 = 0.18;
const float T = 3.0;
const float SPREAD = 0.5;
const int K = 16;

// Value noise and its gradient from one look at four corners.
vec2 noiseGrad(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  vec2 du = 6.0 * f * (1.0 - f);
  float a = hash2(i);
  float b = hash2(i + vec2(1.0, 0.0));
  float c = hash2(i + vec2(0.0, 1.0));
  float k = a - b - c + hash2(i + vec2(1.0, 1.0));
  return du * vec2(b - a + k * u.y, c - a + k * u.x);
}

// How far the ring has sunk s seconds after landing. It widens as it slows, a = A (1 + SPREAD u) with
// u = 1 - exp(-s / T), and moves at the speed each core induces at the other, g / (4 pi a).
float sunk(float s) {
  return G0 * T / (12.566 * A * SPREAD) * log(1.0 + SPREAD * (1.0 - exp(-s / T))) * (1.0 - exp(-4.0 * A * A / (RC * RC)));
}

vec2 ringFlow(vec2 p, vec4 d, float tau, float aspect) {
  float s = tau - d.z;
  if (d.w < 0.5 || s < 0.0) return vec2(0.0);
  float a = A * (1.0 + SPREAD * (1.0 - exp(-s / T)));
  float g = G0 * exp(-s / T);
  vec2 r = p - vec2(d.x * aspect, d.y + sunk(s));
  vec2 v = vec2(0.0);
  for (int k = 0; k < 2; k++) {
    float sg = k == 0 ? 1.0 : -1.0;
    vec2 q = r + vec2(sg * a, 0.0);
    float r2 = dot(q, q) + 1e-6;
    v += sg * g / (6.2832 * r2) * (1.0 - exp(-r2 / (RC * RC))) * vec2(-q.y, q.x);
  }
  return v;
}

vec2 velocity(vec2 p, float tau, float aspect) {
  vec2 v = ringFlow(p, drops[0], tau, aspect) + ringFlow(p, drops[1], tau, aspect) + ringFlow(p, drops[2], tau, aspect);
  // Where the water moves, a curl of noise frays it. A curl has no divergence, so ink never bunches up.
  vec2 o = vec2(seed, tau * 0.25);
  vec2 grad = 10.0 * noiseGrad(p * 10.0 + o) + 10.0 * noiseGrad(p * 20.0 - o);
  return v + swirl * (0.002 + 0.6 * length(v)) * vec2(grad.y, -grad.x) * 0.06;
}

float blob(vec2 q, vec4 d, float aspect, float age) {
  vec2 t = q - vec2(d.x * aspect, d.y);
  float w = 0.006 + 0.018 * age;
  float body = smoothstep(0.055 + w, 0.055 - w, length(t));
  // A thin stem where the drop went in.
  float stem = 0.3 * smoothstep(0.004 + 0.3 * w, 0.0, abs(t.x)) * smoothstep(-0.04, -0.01, t.y) * step(t.y, 0.0);
  return max(body, stem);
}

void main() {
  float aspect = size.x / size.y;
  vec2 p = vec2(gl_FragCoord.x / size.y, 1.0 - gl_FragCoord.y / size.y);
  // Ink only ever reaches a box round each drop's path, so the rest of the canvas skips the trace.
  bool near = false;
  for (int j = 0; j < 3; j++) {
    vec4 d = drops[j];
    vec2 r = p - vec2(d.x * aspect, d.y);
    near = near || (d.w > 0.5 && time >= d.z && abs(r.x) < 0.24 && r.y > -0.12 && r.y < sunk(time - d.z) + 0.22);
  }
  if (!near) {
    gl_FragColor = vec4(0.0);
    return;
  }
  // The swirl is fastest just after landing and dies away, so steps are packed toward the start: equal
  // steps in 1 - exp(-t / T), each taken at its midpoint.
  float span = 1.0 - exp(-time / T);
  vec2 q = p;
  float tau = time;
  vec3 got = vec3(-1.0);
  for (int k = 0; k < K; k++) {
    float next = -T * log(1.0 - (1.0 - float(k + 1) / float(K)) * span);
    float h = tau - next;
    vec2 mid = q - 0.5 * h * velocity(q, tau, aspect);
    q -= h * velocity(mid, tau - 0.5 * h, aspect);
    tau = next;
    for (int j = 0; j < 3; j++) {
      vec4 d = drops[j];
      float g = j == 0 ? got.x : j == 1 ? got.y : got.z;
      if (d.w > 0.5 && time >= d.z && g < 0.0 && tau <= d.z + 1e-4) {
        float b = blob(q, d, aspect, time - d.z);
        if (j == 0) got.x = b; else if (j == 1) got.y = b; else got.z = b;
      }
    }
  }
  vec4 col = vec4(0.0);
  for (int j = 0; j < 3; j++) {
    float rho = max(j == 0 ? got.x : j == 1 ? got.y : got.z, 0.0);
    // The ink thins as it spreads, from near black to a grey wash.
    float sigma = 3.5 * (0.3 + 0.7 * exp(-max(time - drops[j].z, 0.0) / 3.0));
    float a = (1.0 - exp(-sigma * rho)) * 0.97;
    col = vec4(colors[j] * a, a) + col * (1.0 - a);
  }
  gl_FragColor = col;
}`;

return { DROP_SECONDS, DROP_FRAGMENT };
})();

// ---- dropThrownGlsl.ts ----
const __mod_dropThrownGlsl = (() => {
const THROWN_INK = {
    drop: `
  if (far > R * 3.8) return 0.0;
  vec2 w = v + R * 0.34 * warp2(v / R * 1.1 + s);
  vec2 n = w / max(length(w), 1e-6);
  float body = blot(w, R * grow, s, 0.2, 0.08) - R * 0.3 * thorns(n, s, 5.0) * (0.3 + 0.7 * thrown(n, s)) * grow;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float h = hash2(vec2(fi + 50.0, s));
    if (h < 0.5) continue;
    float a = TAU * hash2(vec2(s, fi + 50.0));
    body = smin(body, length(w - vec2(cos(a), sin(a)) * R * (0.85 + 0.45 * h) * grow) - R * (0.18 + 0.3 * (h - 0.5)) * grow, R * 0.1);
  }
  body += rough;
  float d = min(body, satellites(v, R, s, 16.0, 0.45, 1.35, 3.0, 0.32, age, 0.0, TAU, px) + rough * 0.3);
  float ink = shade(p, d, body, R, s, 0.5, R * 0.5, age, fib, aa);
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float h = hash2(vec2(s + 31.0, fi));
    float land = 0.06 + 0.1 * fi;
    if (h < 0.35 || age < land) continue;
    float a = TAU * hash2(vec2(fi + 31.0, s));
    float r = R * (0.3 + 0.35 * h);
    vec2 q = v - vec2(cos(a), sin(a)) * (R * 1.1 + r * (0.2 + 1.2 * hash2(vec2(fi, s + 37.0))));
    if (length(q) > r * 2.0) continue;
    float dq = blot(q + r * 0.3 * warp2(q / r * 1.3 + s + fi), r * sqrt(clamp01((age - land) / 0.1)), s + fi * 3.0, 0.25, 0.1) + rough;
    float pale = thinDrop(p, dq, r, s + fi, 0.28 + 0.3 * h, age - land, fib, aa);
    ink += pale * (1.0 - ink);
  }
  return ink;`,
    splash: `
  if (far > R * 6.2) return 0.0;
  vec2 w = v + R * 0.28 * warp2(v / R * 1.2 + s);
  vec2 n = w / max(length(w), 1e-6);
  float lean = thrown(n, s);
  float body = blot(w, R * 0.9 * grow, s, 0.3, 0.12) - R * ((0.25 + 0.6 * lean) * thorns(n, s, 7.0) + 0.22 * thorns(n, s + 5.0, 14.0)) * expoOut(age / 0.14);
  body = rays(v, body, R, s, 13.0, 2.4, 0.11, age, px);
  body = rays(v, body, R, s + 9.0, 64.0, 4.0, 0.03, age, px) + rough;
  float d = min(body, satellites(v, R, s, 30.0, 0.6, 1.6, 4.8, 0.24, age, 0.0, TAU, px) + rough * 0.3);
  float ring = smoothstep(R * 1.5, R * 2.2, far) * smoothstep(R * 5.5, R * 3.0, far);
  d = min(d, specks(p, 1.0 / 120.0, 0.3 * ring * (0.3 + lean) * smoothstep(0.4, 0.7, fbm(p * 7.0 + s)), age, s, px));
  return shade(p, d, body, R, s, 0.15, R * 0.1, age, fib, aa);`,
    flick: `
  if (far > R * 10.0) return 0.0;
  vec2 w = v + R * 0.22 * warp2(v / R * 1.4 + s);
  vec2 dab = vec2(dot(w, u) / 2.6, dot(w, side));
  vec2 n = dab / max(length(dab), 1e-6);
  // The bristles leave the paper at the far end of the dab, so that end frays.
  float body = blot(dab, R * 0.5 * grow, s, 0.3, 0.12) - R * 0.3 * thorns(n, s, 6.0) * smoothstep(-0.3, 0.7, n.x) * grow + rough;
  float turnSide = hash2(vec2(s, 9.0)) > 0.5 ? 1.0 : -1.0;
  float lines = 1e4;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float hl = hash2(vec2(s + 11.0, fi + 70.0));
    float hw = hash2(vec2(fi + 3.0, s + 13.0));
    vec2 ui = turn(u, (hash2(vec2(fi + 70.0, s)) - 0.5) * 0.9);
    vec2 si = vec2(-ui.y, ui.x);
    float len = R * (2.5 + 5.5 * hl);
    float bend = turnSide * (0.08 + 0.25 * hash2(vec2(s + 17.0, fi * 2.3)));
    float reach = len * expoOut((age - 0.01) / (0.1 + 0.1 * hl));
    float rw = R * (0.012 + 0.07 * hw * hw);
    vec2 prev = ui * R * 0.3;
    for (int k = 1; k <= 4; k++) {
      float f = float(k) / 4.0;
      vec2 next = ui * (R * 0.3 + reach * f) + si * bend * reach * f * f;
      lines = min(lines, segment(v, prev, next, max(rw * (0.2 + 0.8 * (f - 0.25)), px * 0.5), rw * (0.2 + 0.8 * f)));
      prev = next;
    }
    float rh = R * (0.09 + 0.2 * hw * hw) * smoothstep(0.75, 1.0, reach / len);
    vec2 tang = normalize(ui + si * 2.0 * bend);
    lines = smin(lines, segment(v, prev - tang * rh * 2.6, prev, rh * 0.3, rh), R * 0.04);
  }
  float d = min(min(body, lines + rough * 0.4), satellites(v, R, s, 10.0, 0.6, 2.0, 9.0, 0.25, age, dirA, 0.9, px) + rough * 0.3);
  return shade(p, d, body, R, s, 0.25, R * 0.2, age, fib, aa);`,
    spray: `
  float cloud = R * 3.0;
  if (far > cloud * 1.8) return 0.0;
  vec2 e = vec2(dot(v, u) / 1.5, dot(v, side)) + cloud * 0.35 * warp2(v / cloud * 2.0 + s);
  float fall = exp(-2.2 * dot(e, e) / (cloud * cloud));
  float clump = smoothstep(0.4, 0.72, fbm(p * 9.0 + s));
  float tooth = 0.55 * noise2(p * 240.0 + s) + 0.45 * fib;
  float cover = pow(fall, 1.2) * (0.45 + 0.55 * clump) * smoothstep(0.0, 0.25, age);
  float rubbed = 0.9 * smoothstep(-0.04, 0.04, tooth - 1.0 + 0.75 * cover);
  float d = specks(p, 1.0 / 150.0, min(fall * (0.06 + 0.6 * clump), 0.9), age, s, px);
  d = min(d, specks(p + 0.37, 1.0 / 60.0, fall * (0.08 + 0.4 * clump), age, s + 4.0, px));
  d = min(d, satellites(v, R, s, 14.0, 0.5, 0.8, 3.4, 0.3, age, 0.0, TAU, px));
  return max(shade(p, d, 1e4, R, s, 0.3, 0.0, age, fib, aa), rubbed);`
};

return { THROWN_INK };
})();

// ---- dropWetGlsl.ts ----
const __mod_dropWetGlsl = (() => {
const WET_INK = {
    bloom: `
  if (far > R * 2.8) return 0.0;
  float g = 0.35 + 0.65 * pow(clamp01(age / 2.2), 0.45);
  vec2 w = v + R * 0.45 * warp2(v / R * 1.2 + s);
  float d = 1e4;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    vec2 o = R * 1.1 * (vec2(hash2(vec2(fi, s)), hash2(vec2(s, fi + 1.0))) - 0.5);
    d = smin(d, length(w - o * g) - R * (0.32 + 0.3 * hash2(vec2(fi + 3.0, s))) * g, R * 0.25);
  }
  d += R * 0.14 * (fbm(v / R * 4.0 + s) - 0.5) + R * 0.07 * (abs(2.0 * noise2(v / R * 9.0 + s) - 1.0) - 0.5) + 0.012 * (fib - 0.5);
  float dry = smoothstep(0.6, 2.2, age);
  float f1 = d + R * g * (0.12 + 0.14 * noise2(v / R * 2.0 + s + 7.0));
  float f2 = d + R * g * (0.34 + 0.2 * noise2(v / R * 1.6 + s + 11.0));
  float broken = smoothstep(0.4, 0.65, noise2(p * 9.0 + s));
  float lines = (1.0 - smoothstep(0.0, R * 0.03, abs(f1))) * broken + (1.0 - smoothstep(0.0, R * 0.04, abs(f2))) * (1.0 - 0.6 * broken);
  float wash = 0.12 + 0.2 * fbm(p * 8.0 + s) + 0.1 * smoothstep(0.01, -0.01, f1) + 0.24 * smoothstep(0.02, -0.02, f2) * (0.4 + fbm(p * 4.0 + s + 3.0));
  wash *= 0.9 + 0.2 * fib;
  float edge = 0.22 * (1.0 - smoothstep(0.0, 0.02, -d)) * smoothstep(0.4, 0.6, noise2(p * 14.0 + s)) * (0.3 + 0.7 * dry);
  float damp = smoothstep(0.4, 0.7, noise2(p * 4.0 + s * 2.3));
  float a = min(wash + edge + 0.13 * dry * lines, 0.9) * smoothstep(0.012 + R * 0.14 * damp, -0.008, d);
  float wet = 0.08 * smoothstep(R * 0.12 * (0.3 + fib) * g, 0.0, d);
  return max(a, d > 0.0 ? wet : 0.0);`,
    drip: `
  if (far > R * 11.0) return 0.0;
  float runs = 1e4;
  float thin = 0.4;
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float h = hash2(vec2(s, fi + 4.0));
    if (i == 1 && h < 0.45) continue;
    float lane = s + fi * 5.0;
    vec2 start = side * R * 0.38 * fi * (h > 0.72 ? 1.0 : -1.0);
    float run = R * (4.5 + 3.5 * h) * (1.0 - 0.55 * fi) * expoOut((age - 0.15 - 0.2 * fi) / 1.6);
    vec2 q = v - start;
    float along = dot(q, u);
    float sc = clamp(along, 0.0, run);
    float share = sc / max(run, 1e-4);
    float wr = max(R * (0.045 + 0.13 * pow(noise2(vec2(sc / R * 0.8, lane + 2.0)), 2.0)) * (1.0 - 0.45 * smoothstep(0.0, 0.6, share)), px * 0.7);
    float dRun = length(vec2(along - sc, dot(q, side) - R * meander(sc / R, lane))) - wr;
    runs = min(runs, dRun);
    if (dRun < wr) thin = max(thin, smoothstep(0.12, 0.4, share) * (1.0 - smoothstep(0.8, 0.95, share)));
    float rb = R * (0.22 - 0.06 * fi) * smoothstep(0.0, R * 1.5, run);
    vec2 front = start + u * run + side * R * meander(run / R, lane);
    runs = smin(runs, segment(v, front - u * rb * 1.2, front + u * rb * 0.2, rb * 0.4, rb), R * 0.06);
  }
  vec2 w = v + R * 0.3 * warp2(v / R * 1.1 + s);
  float head = blot(w, R * 0.62 * grow, s, 0.2, 0.1) - R * 0.2 * thorns(w / max(length(w), 1e-6), s, 5.0) * grow;
  float body = smin(head, runs, R * 0.15) + rough;
  float d = min(body, satellites(v, R, s, 12.0, 0.45, 1.0, 2.2, 0.27, age, 0.0, TAU, px) + rough * 0.3);
  return shade(p, d, body, R, s, thin, R * 0.2, age, fib, aa);`,
    ring: `
  if (far > R * 3.0) return 0.0;
  vec2 w = v + R * 0.22 * warp2(v / R * 0.8 + s);
  float wr = length(w);
  vec2 n = w / max(wr, 1e-6);
  float edgeR = R * (1.0 + 0.1 * (noise2(n * 1.6 + s) - 0.5) + 0.04 * (noise2(n * 7.0 + s) - 0.5)) * grow;
  float dry = smoothstep(0.3, 1.8, age);
  float gap = smoothstep(0.52, 0.74, noise2(n * 2.6 + s * 4.0));
  float band = R * (0.012 + 0.15 * pow(noise2(n * 2.2 + s * 2.0), 2.5)) * (0.45 + 0.55 * dry) * (1.0 - gap);
  float rimD = abs(wr - edgeR + band) - band + gap * 3.0 * px;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float a = TAU * hash2(vec2(fi + 60.0, s));
    vec2 at = vec2(cos(a), sin(a));
    float hb = hash2(vec2(s, fi + 60.0));
    at *= R * (1.0 + 0.1 * (noise2(at * 1.6 + s) - 0.5)) * grow;
    rimD = smin(rimD, length(w - at) - R * (0.03 + 0.08 * hb * hb) * dry, R * 0.03);
  }
  rimD += rough * 0.5;
  float d = min(rimD, satellites(v, R, s, 14.0, 0.5, 1.15, 2.3, 0.2, age, 0.0, TAU, px));
  float within = smoothstep(aa, -aa, wr - edgeR);
  float inside = (mix(0.45, 0.04, dry) * (0.6 + 0.8 * fbm(p * 14.0 + s)) + 0.12 * dry * smoothstep(0.45, 0.7, fbm(p / R * 2.0 + s))) * within;
  float earlier = abs(wr - edgeR * (0.76 + 0.1 * noise2(n * 3.0 + s + 5.0))) - R * 0.01;
  float tide = 0.3 * dry * smoothstep(aa, -aa, earlier) * smoothstep(0.4, 0.6, noise2(n * 3.4 + s * 6.0));
  return max(shade(p, d, rimD, R, s, 0.5, R * 0.15, age, fib, aa), max(inside, tide));`
};

return { WET_INK };
})();

// ---- splatterToneGlsl.ts ----
const __mod_splatterToneGlsl = (() => {
const SPLATTER_TONE_GLSL = `
// Ink at a pixel. dAll is the distance to any ink (negative inside) and dBody to the main body, R across,
// which alone wicks a grey halo into the fibres. Wet, the ink is one black. As it dries it parts into tones:
// paler patches where it lay thin, more of them the more thin it is (0 to 1), and a darker line at the rim.
// Where the paper was damp the edge creeps out along the fibres; elsewhere it stays crisp.
float shade(vec2 p, float dAll, float dBody, float R, float s, float thin, float halo, float age, float fib, float aa) {
  float dry = smoothstep(0.3, 2.2, age);
  float damp = smoothstep(0.45, 0.75, noise2(p * 5.0 + s * 1.3));
  float creep = R * 0.11 * damp * pow(clamp01(age / 2.0), 0.45);
  // Only the body holds the water to creep, and it goes fibre by fibre, so the edge frays into hairs and
  // does not blur. What crept is thinner than what landed.
  float d = min(dAll, dBody - creep * (1.6 * fib - 0.3));
  float grain = 0.95 + 0.05 * noise2(p * 140.0);
  float pale = smoothstep(0.42, 0.66, fbm(p / R * 1.6 + s)) * smoothstep(0.0, R * 0.1, -dAll);
  float rim = 1.0 - smoothstep(0.0, R * 0.05 + 0.002, -dAll);
  float tone = grain * (1.0 - dry * thin * (0.12 + 0.6 * pale) * (0.6 + 0.8 * fib)) + 0.15 * rim * dry;
  tone *= 1.0 - 0.45 * smoothstep(0.0, creep + 1e-5, dAll);
  float body = clamp01(tone) * smoothstep(aa + creep * 0.1, -aa, d);
  float wick = halo * pow(clamp01((age - 0.1) / 1.2), 0.45) * (0.25 + 1.5 * fib);
  float wet = 0.24 * exp(-max(dBody, 0.0) / max(halo * 0.4, 1e-5)) * smoothstep(wick, wick - 2.0 * aa, dBody) * (0.6 + 0.8 * fib);
  return max(body, dBody > 0.0 ? wet : 0.0);
}

// A thin drop, d from its edge and R across: a grey wash tone strong, mottled where the pigment settled
// into the fibres, with the dark line that parts of its edge dry to.
float thinDrop(vec2 p, float d, float R, float s, float tone, float age, float fib, float aa) {
  float dry = smoothstep(0.3, 2.0, age);
  float mottle = 0.7 + 0.6 * fbm(p / R * 2.2 + s);
  float rim = (1.0 - smoothstep(0.0, R * 0.09, -d)) * smoothstep(0.3, 0.6, noise2(p / R * 3.0 + s));
  return clamp01(tone * mottle * (0.88 + 0.24 * fib) + (0.12 + 0.34 * dry) * rim) * smoothstep(aa + R * 0.05, -aa, d);
}
`;

return { SPLATTER_TONE_GLSL };
})();

// ---- splatterGlsl.ts ----
const __mod_splatterGlsl = (() => {
const { NOISE_GLSL } = __mod_noiseGlsl;
const { SPLATTER_TONE_GLSL } = __mod_splatterToneGlsl;
const SPLATTER_GLSL = `
precision highp float;
uniform vec2 size;
uniform float time;
uniform vec4 drops[3];
uniform vec3 colors[3];
// Radius as a share of the height, the way of travel in radians, and the seed.
uniform vec3 look;
${NOISE_GLSL}
const float TAU = 6.28318;

float expoOut(float x) { x = clamp01(x); return x >= 1.0 ? 1.0 : 1.0 - pow(2.0, -10.0 * x); }
float segment(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp01(dot(pa, ba) / max(dot(ba, ba), 1e-9));
  return length(pa - ba * h) - mix(ra, rb, h);
}
float smin(float a, float b, float k) {
  float h = clamp01(0.5 + 0.5 * (b - a) / k);
  return mix(b, a, h) - k * h * (1.0 - h);
}
vec2 turn(vec2 u, float a) { return vec2(u.x * cos(a) - u.y * sin(a), u.x * sin(a) + u.y * cos(a)); }
// The angle of v from dirA, -pi to pi.
float around(vec2 v, float dirA) { return mod(atan(v.y, v.x) - dirA + 3.14159, TAU) - 3.14159; }

// Washi fibres: fine streaks in two directions that trade places across the sheet.
float streaks(vec2 p, vec2 d) {
  vec2 q = vec2(dot(p, d), dot(p, vec2(-d.y, d.x)));
  return noise2(vec2(q.x * 25.0, q.y * 260.0));
}
float fibres(vec2 p) {
  float w = smoothstep(0.3, 0.7, noise2(p * 4.0 + 13.0));
  return 0.7 * mix(streaks(p, vec2(0.8, 0.6)), streaks(p + 3.1, vec2(-0.5, 0.87)), w) + 0.3 * noise2(p * 120.0);
}

// A blot round a circle of radius R: broad lobes and finer scallops.
float blot(vec2 v, float R, float s, float lobes, float scallop) {
  float r = length(v);
  vec2 n = v / max(r, 1e-6);
  return r - R * (1.0 + lobes * (noise2(n * 1.7 + s) - 0.5) + scallop * (noise2(n * 6.0 + s * 3.1) - 0.5));
}

// How much of the ink went the way n points, 0 to 1: a landing throws most of it to two or three sides.
float thrown(vec2 n, float s) {
  return smoothstep(0.25, 0.75, noise2(n * 1.4 + s * 1.9));
}

// Thorns round a rim by direction, 0 to 1: narrow, no two the same height, freq times six of them.
float thorns(vec2 n, float s, float freq) {
  float ridge = 1.0 - abs(2.0 * noise2(n * freq + s) - 1.0);
  return pow(ridge, 5.0) * (0.3 + 0.7 * noise2(n * 3.1 + s + 3.0));
}

// Drops thrown within a cone round dirA, up to two per sector, so a pixel only checks the sectors round its
// own direction. Most are small and a few big, and more of them fall where the ink was thrown; the small
// ones land first and furthest out, and each skids outward, so its tail is on the far side.
float satellites(vec2 v, float R, float s, float sectors, float keep, float nearR, float farR, float big, float age, float dirA, float cone, float px) {
  if (length(v) > R * (farR + 0.8)) return 1e4;
  float width = cone / sectors;
  float k0 = floor((around(v, dirA) + cone * 0.5) / width);
  bool full = cone > 6.2;
  float d = 1e4;
  for (int j = -1; j <= 1; j++) {
    float k = k0 + float(j);
    if (full) k = mod(k + sectors, sectors);
    else if (k < 0.0 || k >= sectors) continue;
    for (int m = 0; m < 2; m++) {
      vec2 id = vec2(k * 1.31 + float(m) * 17.7, s);
      float a = dirA - cone * 0.5 + (k + 0.15 + 0.7 * hash2(id + 0.13)) * width;
      vec2 u = vec2(cos(a), sin(a));
      if (hash2(id + 0.71) > keep * (0.35 + 1.3 * thrown(u, s))) continue;
      float hd = hash2(id + 0.37);
      float hr = hash2(id + 0.59);
      hr *= hr * hash2(id + 0.83);
      float land = 0.02 + 0.14 * hr;
      if (age < land) continue;
      float dist = R * mix(nearR, farR, pow(hd, 1.3));
      float r = max(R * big * (0.1 + 1.3 * hr) * mix(1.0, 0.45, hd), px * 0.7);
      float skid = (0.1 + 2.4 * hd * hd * hd) * smoothstep(land, land + 0.08, age);
      // The tail narrows no faster than the skid is long, or a drop that barely skidded would land as a half moon.
      d = min(d, segment(v, u * dist, u * (dist + r * skid), r, r * (1.0 - 0.7 * min(skid, 1.0))));
    }
  }
  return d;
}

// At most one speck per cell, landing at random in the first fifth of a second.
float specks(vec2 p, float cell, float density, float age, float s, float px) {
  vec2 k = floor(p / cell);
  if (hash2(k + s * 0.37 + 0.5) > density) return 1e4;
  if (age < 0.02 + 0.18 * hash2(k + 2.0)) return 1e4;
  // Anywhere in the cell, or the specks line up in rows; one near the edge loses a sliver.
  vec2 at = (k + 0.1 + 0.8 * vec2(hash2(k + s), hash2(k + s + 8.7))) * cell;
  float h = hash2(k + 1.3);
  return length(p - at) - max(cell * (0.06 + 0.32 * h * h * h), px * 0.75);
}

// Spikes thrown out of a splash, one to a sector reach radii long at most and wide radii thick. Most are
// short and a few long, the longest where the ink was thrown, and the thick ones stop sooner. None runs
// quite through the middle. The long ones pinch off two beads past the tip.
float rays(vec2 v, float d, float R, float s, float count, float reach, float wide, float age, float px) {
  float width = TAU / count;
  float k0 = floor(around(v, 0.0) / width);
  float grow = expoOut((age - 0.03) / 0.16);
  float pinch = smoothstep(0.1, 0.22, age);
  for (int j = -1; j <= 1; j++) {
    float k = mod(k0 + float(j) + count, count);
    vec2 id = vec2(k * 2.17, s);
    float ha = hash2(id + 0.21);
    float hl = hash2(id + 0.47);
    float hw = hash2(id + 0.73);
    float a = (k + 0.1 + 0.8 * ha) * width;
    vec2 u = vec2(cos(a), sin(a));
    vec2 side = vec2(-u.y, u.x);
    float len = R * reach * (0.06 + pow(hl, 2.4)) * (0.25 + 0.75 * thrown(u, s)) * mix(1.0, 0.55, hw) * grow;
    float w = R * wide * (0.25 + 0.75 * hw * hw);
    vec2 root = u * R * 0.45 + side * R * 0.3 * (hash2(id + 0.91) - 0.5);
    vec2 tip = u * (R * 0.8 + len) + side * len * 0.16 * (hash2(id + 0.33) - 0.5);
    d = smin(d, segment(v, root, tip, w, max(w * 0.12, px * 0.45)), R * 0.08);
    if (hl > 0.55) {
      vec2 t = normalize(tip - root);
      d = min(d, length(v - tip - t * 3.0 * w) - 0.6 * w * pinch);
      d = min(d, length(v - tip - t * (5.5 + 3.0 * ha) * w) - 0.35 * w * pinch);
    }
  }
  return d;
}

// How far a run of ink has strayed sideways x radii down its way, in radii: a slow lean one way and a small
// waver on top. lane tells one run from the next.
float meander(float x, float lane) {
  return 0.7 * (noise2(vec2(x * 0.2, lane)) - noise2(vec2(0.0, lane))) + 0.12 * (noise2(vec2(x * 1.3, lane + 9.0)) - 0.5) * smoothstep(0.0, 1.0, x);
}
${SPLATTER_TONE_GLSL}`;
const SPLATTER_MAIN = `
void main() {
  vec2 p = vec2(gl_FragCoord.x / size.y, 1.0 - gl_FragCoord.y / size.y);
  float aspect = size.x / size.y;
  float px = 1.0 / size.y;
  float fib = fibres(p);
  vec4 col = vec4(0.0);
  for (int j = 0; j < 3; j++) {
    vec4 d = drops[j];
    if (d.w < 0.5 || time < d.z) continue;
    float a = inkAt(p, vec2(d.x * aspect, d.y), look.x, look.y, look.z + float(j) * 7.3, time - d.z, fib, px);
    col = vec4(colors[j] * a, a) + col * (1.0 - a);
  }
  gl_FragColor = col;
}`;

return { SPLATTER_GLSL, SPLATTER_MAIN };
})();

// ---- dropTopGlsl.ts ----
const __mod_dropTopGlsl = (() => {
const { THROWN_INK } = __mod_dropThrownGlsl;
const { WET_INK } = __mod_dropWetGlsl;
const { SPLATTER_GLSL, SPLATTER_MAIN } = __mod_splatterGlsl;
const KIND_INK = {
    ...THROWN_INK,
    ...WET_INK
};
function dropTopFragment(kind) {
    return `${SPLATTER_GLSL}${inkAtGlsl(kind)}${SPLATTER_MAIN}`;
}
function inkAtGlsl(kind) {
    return `
float inkAt(vec2 p, vec2 c, float R, float dirA, float s, float age, float fib, float px) {
  vec2 u = vec2(cos(dirA), sin(dirA));
  vec2 side = vec2(-u.y, u.x);
  vec2 v = p - c;
  float far = length(v);
  float aa = 1.2 * px;
  float rough = ((noise2(p * 180.0) - 0.5) * 1.6 + (noise2(p * 45.0) - 0.5) * 2.4) / 500.0;
  // It lands in an eighth of a second, then creeps outward for a while as the paper drinks it.
  float grow = sqrt(clamp01(age / 0.12)) * (0.92 + 0.08 * pow(clamp01(age / 2.5), 0.45));
${KIND_INK[kind]}
}
`;
}

return { dropTopFragment, inkAtGlsl };
})();

// ---- play.ts ----
const __mod_play = (() => {
const prefersReducedMotion = ()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function onceInView(element, start) {
    let end;
    const observer = new IntersectionObserver((entries)=>{
        if (!entries.some((entry)=>entry.isIntersecting)) return;
        observer.disconnect();
        end = start();
    }, {
        rootMargin: "0px 0px -15% 0px"
    });
    observer.observe(element);
    return ()=>{
        observer.disconnect();
        end?.();
    };
}
function playClock(duration, delay, frame, done) {
    const begin = performance.now() + delay * 1000;
    let request = 0;
    const tick = (now)=>{
        if (now >= begin) {
            const seconds = Math.min((now - begin) / 1000, duration);
            frame(seconds);
            if (seconds >= duration) {
                done?.();
                return;
            }
        }
        request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return ()=>{
        cancelAnimationFrame(request);
    };
}
const playShare = (seconds, frame)=>new Promise((resolve)=>{
        playClock(seconds, 0, (s)=>{
            frame(seconds > 0 ? s / seconds : 1);
        }, resolve);
    });
function overlayCanvas(image) {
    const surface = document.createElement("canvas");
    surface.setAttribute("aria-hidden", "true");
    surface.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
    image.after(surface);
    return surface;
}
function playCanvas(canvas, create, delay = 0) {
    let painter = null;
    let time = 0;
    const stop = ()=>{
        canvas.hidden = true;
        painter?.dispose();
        painter = null;
    };
    const resize = new ResizeObserver(()=>{
        painter?.draw(time);
    });
    canvas.hidden = false;
    canvas.addEventListener("webglcontextlost", stop);
    const unwatch = onceInView(canvas, ()=>{
        painter = create();
        if (!painter) {
            stop();
            return undefined;
        }
        resize.observe(canvas);
        if (prefersReducedMotion() || painter.duration <= 0) {
            time = painter.duration;
            painter.draw(time);
            return undefined;
        }
        return playClock(painter.duration, delay, (seconds)=>{
            time = seconds;
            painter?.draw(time);
        });
    });
    return ()=>{
        unwatch();
        resize.disconnect();
        canvas.removeEventListener("webglcontextlost", stop);
        stop();
    };
}
function loopInView(canvas, create, delay) {
    let painter = null;
    let request = 0;
    let last = 0;
    let seconds = -delay;
    let running = false;
    const tick = (now)=>{
        seconds += Math.min((now - last) / 1000, 0.1);
        last = now;
        painter?.draw(Math.max(seconds, 0));
        request = requestAnimationFrame(tick);
    };
    const stop = ()=>{
        observer.disconnect();
        cancelAnimationFrame(request);
        canvas.hidden = true;
        painter?.dispose();
        painter = null;
    };
    const observer = new IntersectionObserver((entries)=>{
        const visible = entries.some((entry)=>entry.isIntersecting);
        if (visible && !running) {
            painter ??= create();
            if (!painter) {
                stop();
                return;
            }
            last = performance.now();
            request = requestAnimationFrame(tick);
        }
        if (!visible) cancelAnimationFrame(request);
        running = visible;
    });
    canvas.hidden = false;
    canvas.addEventListener("webglcontextlost", stop);
    observer.observe(canvas);
    return ()=>{
        canvas.removeEventListener("webglcontextlost", stop);
        stop();
    };
}

return { prefersReducedMotion, onceInView, playClock, playShare, overlayCanvas, playCanvas, loopInView };
})();

// ---- inkDrop.ts ----
const __mod_inkDrop = (() => {
const { fluidPainter } = __mod_dropFluid;
const { DROP_FRAGMENT, DROP_SECONDS } = __mod_dropGlsl;
const { dropTopFragment } = __mod_dropTopGlsl;
const { playCanvas } = __mod_play;
const { random } = __mod_random;
const { rgb } = __mod_splatShader;
const { coverProgram, drawCover, fitCanvas } = __mod_webgl;
const SPLATTER = {
    drop: {
        radius: 0.1,
        angle: 0,
        at: [
            0.5,
            0.5
        ]
    },
    splash: {
        radius: 0.08,
        angle: 0,
        at: [
            0.5,
            0.5
        ]
    },
    flick: {
        radius: 0.06,
        angle: -30,
        at: [
            0.25,
            0.7
        ]
    },
    spray: {
        radius: 0.1,
        angle: 0,
        at: [
            0.5,
            0.5
        ]
    },
    bloom: {
        radius: 0.22,
        angle: 0,
        at: [
            0.5,
            0.5
        ]
    },
    drip: {
        radius: 0.08,
        angle: 90,
        at: [
            0.5,
            0.2
        ]
    },
    ring: {
        radius: 0.15,
        angle: 0,
        at: [
            0.5,
            0.5
        ]
    }
};
const TOP_SECONDS = 3;
function dropSeconds(drops, settle = DROP_SECONDS) {
    return Math.max(0, ...drops.slice(0, 3).map(([, , start = 0])=>start)) + settle;
}
const MAX_PIXELS = 500_000;
function tracedPainter(canvas, gl, fragment, drops, options, run, look) {
    const at = coverProgram(gl, fragment);
    if (!at) return null;
    const packed = new Float32Array(12);
    const colors = new Float32Array(9);
    drops.forEach(([x, y, start = 0, color], i)=>{
        packed.set([
            x,
            y,
            Math.max(start, 0),
            1
        ], i * 4);
        colors.set(rgb(color ?? options.color ?? "#161314"), i * 3);
    });
    gl.uniform4fv(at("drops"), packed);
    gl.uniform3fv(at("colors"), colors);
    gl.uniform1f(at("seed"), random(options.seed ?? 1)() * 50);
    gl.uniform1f(at("swirl"), Math.min(Math.max(options.swirl ?? 0.6, 0), 2));
    if (look) gl.uniform3fv(at("look"), look);
    const speed = Math.max(options.speed ?? 1, 0.05);
    const uSize = at("size");
    const uTime = at("time");
    return {
        duration: run / speed,
        draw (seconds) {
            fitCanvas(gl, canvas, MAX_PIXELS);
            gl.uniform2f(uSize, canvas.width, canvas.height);
            gl.uniform1f(uTime, Math.min(Math.max(seconds * speed, 0.0001), run));
            drawCover(gl);
        },
        dispose () {
            gl.getExtension("WEBGL_lose_context")?.loseContext();
        }
    };
}
function dropPainter(canvas, options = {}) {
    const gl = canvas.getContext("webgl", {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        depth: false
    });
    if (!gl) return null;
    if (options.view === "top") {
        const kind = options.kind !== undefined && Object.hasOwn(SPLATTER, options.kind) ? options.kind : "splash";
        const splatter = SPLATTER[kind];
        const drops = (options.drops ?? [
            splatter.at
        ]).slice(0, 3);
        const radius = splatter.radius * Math.min(Math.max(options.size ?? 1, 0.2), 3);
        const angle = (options.angle ?? splatter.angle) * Math.PI / 180;
        const seed = random(options.seed ?? 1)() * 50;
        return tracedPainter(canvas, gl, dropTopFragment(kind), drops, options, dropSeconds(drops, TOP_SECONDS), [
            radius,
            angle,
            seed
        ]);
    }
    const drops = (options.drops ?? [
        [
            0.5,
            0.1
        ]
    ]).slice(0, 3);
    const run = dropSeconds(drops);
    return fluidPainter(canvas, gl, drops, options, run) ?? tracedPainter(canvas, gl, DROP_FRAGMENT, drops, options, run);
}
function dropInk(canvas, options = {}) {
    return playCanvas(canvas, ()=>dropPainter(canvas, options), options.delay ?? 0);
}

return { dropSeconds, dropPainter, dropInk };
})();

window.SumiInk = Object.freeze({ dropInk: __mod_inkDrop.dropInk });
})();
