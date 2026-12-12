'use strict';
// Máy chủ tĩnh nhỏ để xem trang trên máy: node tools/serve.js  ->  http://localhost:4173
// Chỉ phục vụ file trong thư mục dự án, chặn đi ngược thư mục cha.
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT) || 4173;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8'
};
// imgSrc: bình thường cho phép ảnh địa hình NASA GIBS. Thêm ?csp=artifact vào địa chỉ trang để mô phỏng
// trang xem thử trên claude.ai (chỉ cho ảnh của chính trang), kiểm tra bản đồ khi không có ảnh địa hình.
const csp = (imgSrc) => [
  "default-src 'self'",
  "script-src 'self' https://cdn.jsdelivr.net",
  "style-src 'self' https://fonts.googleapis.com https://cdn.jsdelivr.net",
  "font-src https://fonts.gstatic.com",
  "img-src " + imgSrc,
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'none'"
].join('; ');
const HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy': csp("'self' data: https://gibs.earthdata.nasa.gov")
};
const HEADERS_ARTIFACT = Object.assign({}, HEADERS, { 'Content-Security-Policy': csp("'self' data: blob:") });

http.createServer((req, res) => {
  let rel, artifactMode = false;
  try {
    const u = new URL(req.url, 'http://x');
    rel = decodeURIComponent(u.pathname);
    artifactMode = u.searchParams.get('csp') === 'artifact';
  } catch { res.writeHead(400); return res.end(); }
  const headers = artifactMode ? HEADERS_ARTIFACT : HEADERS;
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.resolve(ROOT, '.' + rel);
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  const base = path.relative(ROOT, file).split(path.sep)[0];
  if (['tools', '.claude', 'tai-lieu', '1_pali_goc', '2_tieng_anh_sujato', '3_tieng_viet', '4_tieng_duc', '5_tieng_phap', '6_tieng_hindi', '7_tieng_thai'].includes(base)) { res.writeHead(404); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, headers); return res.end('404'); }
    res.writeHead(200, Object.assign({ 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' }, headers));
    res.end(buf);
  });
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}`));
