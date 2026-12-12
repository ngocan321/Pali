'use strict';
/*
 * lake.js — trang mixtape: mặt hồ tím Tyrian, gợn nước ánh vàng theo tay người xem.
 *
 * Làm theo kỹ thuật "Water Ripple Distortion" (cortiz2894/mouse-effects, kiểu hiệu ứng
 * hay gặp trên các web Awwwards / Codrops), viết lại bằng WebGL thuần cho EB:
 *   1. Mô phỏng sóng ping-pong có ĐỘ NHỚT + TẮT DẦN mạnh -> gợn chạy theo tay rồi lặng nhanh,
 *      không để lại vòng tròn chồng chất.
 *   2. Gợn được "bơm" dọc đường tay đi (8 điểm nội suy, lấy max chứ không cộng dồn),
 *      cường độ theo tốc độ tay.
 *   3. Gợn KHÚC XẠ hình bên dưới + tách màu nhẹ ở mép sóng + ánh sáng vàng mềm trên sườn sóng.
 *   4. Hình bên dưới: ánh nắng xuyên qua làn nước tím (caustics) chuyển động chậm — cho gợn
 *      có thứ thật để bẻ cong.
 * Không dùng thư viện ngoài (hợp CSP script-src 'self').
 */
// theme: 'tyrian' (tím Tyrian, ánh vàng — mặc định) | 'noir' (đen, ánh trắng)
// [Trang Kinh tạng Pali] File này chép nguyên từ dự án EB (EB/js/lake.js). Chỉ thêm bộ màu 'be':
// nước màu giấy be của trang, ánh trắng lấy đúng màu ánh của bộ 'noir'. Thuật toán, shader, thông số giữ nguyên.
window.startLake = function startLake(theme) {
  const PALETTE = theme === 'be'
    ? { top: [0.980, 0.965, 0.925], mid: [0.961, 0.941, 0.890], bot: [0.937, 0.910, 0.843], light: [0.92, 0.94, 1.0] }
    : theme === 'noir'
    ? { top: [0.085, 0.085, 0.09], mid: [0.045, 0.045, 0.05], bot: [0.0, 0.0, 0.0], light: [0.92, 0.94, 1.0] }
    : { top: [0.47, 0.04, 0.29], mid: [0.40, 0.01, 0.235], bot: [0.17, 0.0, 0.095], light: [1.0, 0.82, 0.32] };
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.createElement('canvas');
  canvas.className = 'lake-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(canvas, document.body.firstChild);

  const opts = { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false };
  let gl = canvas.getContext('webgl2', opts);
  const isGL2 = !!gl;
  if (!gl) gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
  // không có WebGL -> giữ nền tím của CSS
  if (!gl) { canvas.remove(); return; }

  // ---------------------------------------------------------------------------
  // Định dạng texture số thực để lưu mặt nước
  // ---------------------------------------------------------------------------
  const tryFormat = (internal, format, type, linear) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, 4, 4, 0, format, type, null);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb);
    gl.deleteTexture(t);
    return ok ? { internal, format, type, linear } : null;
  };
  let FMT = null;
  if (isGL2) {
    gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('EXT_color_buffer_half_float');
    FMT = tryFormat(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, true)
      || tryFormat(gl.RGBA32F, gl.RGBA, gl.FLOAT, !!gl.getExtension('OES_texture_float_linear'));
  } else {
    const hf = gl.getExtension('OES_texture_half_float');
    const hfl = gl.getExtension('OES_texture_half_float_linear');
    const f = gl.getExtension('OES_texture_float');
    const fl = gl.getExtension('OES_texture_float_linear');
    FMT = (hf && tryFormat(gl.RGBA, gl.RGBA, hf.HALF_FLOAT_OES, !!hfl))
      || (f && tryFormat(gl.RGBA, gl.RGBA, gl.FLOAT, !!fl));
  }
  if (!FMT) { canvas.remove(); return; }

  // ---------------------------------------------------------------------------
  // Shader
  // ---------------------------------------------------------------------------
  const PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  const VERT = 'attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }';

  // (1) Mặt nước: r = độ cao hiện tại, g = độ cao bước trước
  const SIM_FS = PREC + `
uniform sampler2D uState;
uniform vec2 uTexel;
uniform float uAspect;
uniform float uViscosity;
uniform float uDecay;
uniform vec2 uMouse;
uniform vec2 uPrevMouse;
uniform float uRadius;
uniform float uPush;
varying vec2 vUv;
void main(){
  vec4 st = texture2D(uState, vUv);
  float current = st.r;
  float prev = st.g;
  float neighbors = (texture2D(uState, vUv - vec2(uTexel.x, 0.0)).r
                   + texture2D(uState, vUv + vec2(uTexel.x, 0.0)).r
                   + texture2D(uState, vUv - vec2(0.0, uTexel.y)).r
                   + texture2D(uState, vUv + vec2(0.0, uTexel.y)).r) * 0.25;
  float wave = neighbors * 2.0 - prev;
  wave = mix(current, wave, uViscosity);
  wave *= uDecay;

  if (uPush > 0.0) {
    // dọc đường tay đi: lấy max để vệt đều, không đậm lên ở chỗ chồng nhau
    float ripple = 0.0;
    for (float i = 0.0; i <= 8.0; i += 1.0) {
      vec2 q = mix(uPrevMouse, uMouse, i / 8.0);
      vec2 d = vUv - q; d.x *= uAspect;
      float r = smoothstep(uRadius, 0.0, length(d));
      ripple = max(ripple, r * r);
    }
    wave += ripple * uPush;
  }
  gl_FragColor = vec4(wave, current, 0.0, 1.0);
}`;

  // (2) Hình dưới nước: làn nước tím + ánh nắng xuyên xuống (caustics) chuyển động chậm
  const BG_FS = PREC + `
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uTop, uMid, uBot, uLightCol;
varying vec2 vUv;
// simplex noise 2D — Ian McEwan, Ashima Arts / Stefan Gustavson (webgl-noise, MIT)
vec3 permute(vec3 x){ return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m; m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
// nắng dưới đáy nước: đường "sống" của nhiễu bị uốn (ridged, domain-warped) -> lưới sáng cong mềm
float caustic(vec2 p, float t){
  vec2 w = vec2(snoise(p * 0.6 + vec2(t * 0.11, 0.0)), snoise(p * 0.6 + vec2(4.3, -t * 0.09)));
  float n = snoise(p + w * 0.75 + vec2(0.0, t * 0.05));
  return pow(1.0 - abs(n), 7.0);
}
void main(){
  vec2 px = vUv * uRes;
  // nền: tím Tyrian sáng ở trên, sâu dần xuống dưới
  vec3 top = uTop;
  vec3 mid = uMid;
  vec3 bot = uBot;
  float y = 1.0 - vUv.y;
  vec3 col = y < 0.45 ? mix(top, mid, y / 0.45) : mix(mid, bot, (y - 0.45) / 0.55);
  // ánh nắng: 2 lớp lưới caustic khác cỡ, trôi lệch nhau
  vec2 p = px / vec2(210.0, 170.0);
  float c = caustic(p, uTime);
  float c2 = caustic(p * 1.9 + 7.0, uTime * 1.3 + 3.0);
  float light = (0.5 + 0.5 * smoothstep(1.0, 0.0, y)); // nắng đậm ở phía trên
  col += uLightCol * (c * 0.16 + c2 * 0.07) * light;
  gl_FragColor = vec4(col, 1.0);
}`;

  // (3) Ra màn hình: khúc xạ + tách màu + ánh vàng trên sườn sóng
  const RENDER_FS = PREC + `
uniform sampler2D uWater;
uniform sampler2D uImage;
uniform vec2 uTexel;
uniform float uNormal;
uniform float uDistortion;
uniform float uAberration;
uniform float uLight;
uniform float uSpecPow;
uniform vec3 uLightCol;
varying vec2 vUv;
void main(){
  float l = texture2D(uWater, vUv - vec2(uTexel.x, 0.0)).r;
  float r = texture2D(uWater, vUv + vec2(uTexel.x, 0.0)).r;
  float b = texture2D(uWater, vUv - vec2(0.0, uTexel.y)).r;
  float t = texture2D(uWater, vUv + vec2(0.0, uTexel.y)).r;
  vec3 n = normalize(vec3((l - r) * uNormal, (b - t) * uNormal, 1.0));
  float dev = length(n.xy);

  vec2 uv = clamp(vUv + n.xy * uDistortion, 0.001, 0.999);
  float ab = uAberration * (abs(n.x) + abs(n.y));
  vec3 col = vec3(texture2D(uImage, uv + vec2(ab, 0.0)).r,
                  texture2D(uImage, uv).g,
                  texture2D(uImage, uv - vec2(ab, 0.0)).b);

  float mask = smoothstep(0.01, 0.1, dev);
  vec3 L = normalize(vec3(-0.5, 0.6, 1.0));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(n, H), 0.0), uSpecPow) * mask;
  float fres = pow(1.0 - max(n.z, 0.0), 2.0) * mask;
  vec3 gold = uLightCol;
  col += gold * (spec * uLight + fres * uLight * 0.25);
  gl_FragColor = vec4(col, 1.0);
}`;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const program = (fs) => {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(p, i).name;
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  };
  let simP, bgP, renderP;
  try {
    simP = program(SIM_FS);
    bgP = program(BG_FS);
    renderP = program(RENDER_FS);
  } catch (err) { canvas.remove(); return; }

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // ---------------------------------------------------------------------------
  // Texture / framebuffer
  // ---------------------------------------------------------------------------
  const target = (w, h, fmt, filter) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, fmt.internal, w, h, 0, fmt.format, fmt.type, null);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { t, fb, w, h };
  };
  const free = (o) => { if (o) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.fb); } };
  const RGBA8 = { internal: gl.RGBA, format: gl.RGBA, type: gl.UNSIGNED_BYTE };

  let vw = 0, vh = 0, simA, simB, bg;
  const setup = () => {
    vw = canvas.clientWidth || window.innerWidth;
    vh = canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    // mặt nước: cạnh dài 512 ô (như bản gốc), cạnh kia theo tỉ lệ màn hình
    const k = 512 / Math.max(vw, vh);
    const sw = Math.max(64, Math.round(vw * k)), sh = Math.max(64, Math.round(vh * k));
    free(simA); free(simB); free(bg);
    const f = FMT.linear ? gl.LINEAR : gl.NEAREST;
    simA = target(sw, sh, FMT, f);
    simB = target(sw, sh, FMT, f);
    bg = target(Math.round(canvas.width * 0.6), Math.round(canvas.height * 0.6), RGBA8, gl.LINEAR);
  };

  // ---------------------------------------------------------------------------
  // Con trỏ / ngón tay
  // ---------------------------------------------------------------------------
  const SETTINGS = {
    radius: 0.036,      // bán kính gợn (theo chiều cao màn hình)
    intensity: 0.16,
    viscosity: 0.97,  // gần 1 = sóng lan xa hơn
    decay: 0.993,     // tắt chậm hơn -> gợn loang rộng
    normal: 50.0,
    distortion: 0.03,
    aberration: 0.003,
    light: 0.32,
    specPow: 8.0,
  };
  const mouse = { x: 0.5, y: 0.5, px: 0.5, py: 0.5, has: false };
  let tap = null; // chạm / bấm -> một giọt

  const setPointer = (cx, cy, fresh) => {
    const x = cx / vw, y = 1 - cy / vh;
    if (fresh || !mouse.has) { mouse.px = x; mouse.py = y; }
    mouse.x = x; mouse.y = y; mouse.has = true;
  };
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    setPointer(e.clientX, e.clientY, false);
  }, { passive: true });
  document.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    setPointer(e.clientX, e.clientY, e.pointerType === 'touch');
    tap = { x: e.clientX / vw, y: 1 - e.clientY / vh };
  }, { passive: true });
  document.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    if (t) setPointer(t.clientX, t.clientY, true);
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    if (t) setPointer(t.clientX, t.clientY, false);
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => { mouse.has = false; });

  // ---------------------------------------------------------------------------
  // Vẽ
  // ---------------------------------------------------------------------------
  const draw = (prog, out, w, h) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(prog.p);
  };

  const step = (push, ax, ay, bx, by, radius) => {
    draw(simP, simB, simB.w, simB.h);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, simA.t);
    gl.uniform1i(simP.u.uState, 0);
    gl.uniform2f(simP.u.uTexel, 1 / simA.w, 1 / simA.h);
    gl.uniform1f(simP.u.uAspect, vw / vh);
    gl.uniform1f(simP.u.uViscosity, SETTINGS.viscosity);
    gl.uniform1f(simP.u.uDecay, SETTINGS.decay);
    gl.uniform2f(simP.u.uMouse, bx, by);
    gl.uniform2f(simP.u.uPrevMouse, ax, ay);
    gl.uniform1f(simP.u.uRadius, radius);
    gl.uniform1f(simP.u.uPush, push);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const t = simA; simA = simB; simB = t;
  };

  const t0 = performance.now();
  let last = 0, acc = 0, lost = false;
  const STEP = 1000 / 60;

  const frame = (now) => {
    if (lost) return;
    if (!last) last = now;
    acc = Math.min(acc + (now - last), STEP * 4);
    last = now;

    // mô phỏng theo nhịp cố định 60 lần/giây (máy 120Hz không làm sóng chạy nhanh gấp đôi)
    while (acc >= STEP) {
      acc -= STEP;
      const dx = (mouse.x - mouse.px) * (vw / vh), dy = mouse.y - mouse.py;
      const vel = Math.sqrt(dx * dx + dy * dy);
      const push = mouse.has && vel > 0.0001 ? SETTINGS.intensity * Math.min(vel * 10, 1) : 0;
      if (tap) {
        step(0.9, tap.x, tap.y, tap.x, tap.y, SETTINGS.radius * 1.3);
        tap = null;
      }
      step(push, mouse.px, mouse.py, mouse.x, mouse.y, SETTINGS.radius);
      mouse.px = mouse.x; mouse.py = mouse.y;
    }

    // hình dưới nước
    draw(bgP, bg, bg.w, bg.h);
    gl.uniform2f(bgP.u.uRes, vw, vh);
    gl.uniform3fv(bgP.u.uTop, PALETTE.top);
    gl.uniform3fv(bgP.u.uMid, PALETTE.mid);
    gl.uniform3fv(bgP.u.uBot, PALETTE.bot);
    gl.uniform3fv(bgP.u.uLightCol, PALETTE.light);
    gl.uniform1f(bgP.u.uTime, reduceMotion ? 4.0 : (now - t0) / 1000);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // ra màn hình
    draw(renderP, null, canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, simA.t);
    gl.uniform1i(renderP.u.uWater, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, bg.t);
    gl.uniform1i(renderP.u.uImage, 1);
    gl.uniform2f(renderP.u.uTexel, 1 / simA.w, 1 / simA.h);
    gl.uniform1f(renderP.u.uNormal, SETTINGS.normal);
    gl.uniform1f(renderP.u.uDistortion, SETTINGS.distortion);
    gl.uniform1f(renderP.u.uAberration, SETTINGS.aberration);
    gl.uniform1f(renderP.u.uLight, SETTINGS.light);
    gl.uniform1f(renderP.u.uSpecPow, SETTINGS.specPow);
    gl.uniform3fv(renderP.u.uLightCol, PALETTE.light);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    requestAnimationFrame(frame);
  };

  let rt = 0;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      if (canvas.clientWidth === vw && canvas.clientHeight === vh) return;
      setup();
    }, 150);
  });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { window.location.reload(); });

  setup();
  requestAnimationFrame(frame);
  requestAnimationFrame(() => canvas.classList.add('is-on'));
};
