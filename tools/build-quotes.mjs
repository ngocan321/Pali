// Gom các câu trích kinh của trang theo từng ngôn ngữ: node tools/build-quotes.mjs -> data/i18n/quotes.js
// Pali, Anh (Sujato), Đức (Sabbamitta): lấy nguyên văn theo mã câu (segment) từ file đã tải.
// Thái, Pháp, Hindi (file HTML cũ, không có mã câu) và các cụm từ ngắn: chép tay nguyên văn vào tools/quotes-manual.json.
// Không tự dịch: ngôn ngữ nào không có bản dịch câu đó thì để trống, trang sẽ ghi rõ là chưa có.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from './find-seg.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// mã trích: [uid, đoạn câu]  — đoạn câu: 'a' hoặc 'a-b' hoặc 'a-b|c-d' (nối bằng " … ")
export const Q = {
  'mn26-xuatgia': ['mn26', '14.1'],
  'dn16-29': ['dn16', '5.27.5-5.27.6'],
  'sn6.1-thinh': ['sn6.1', '5.5-5.6'],
  'sn4.5-dulich': ['sn4.5', '2.3'],
  'sn35.28-chay': ['sn35.28', '1.3|1.7'],
  'mn128-suanuoc': ['mn128', '11.1'],          // chỉ dùng cụm "như nước với sữa": xem quotes-manual.json
  'sn7.11-hatgiong': ['sn7.11', '4.1-4.2'],
  'sn10.12-doa': ['sn10.12', '1.23'],
  'an9.3-banthien': ['an9.3', '10.3'],
  'thag17.3-bong': ['thag17.3', '28.1-28.4'],
  'dn16-guong': ['dn16', '2.8.3'],             // chỉ dùng tên "Gương chánh pháp": xem quotes-manual.json
  'dn16-gia': ['dn16', '2.25.9-2.25.10|2.26.1'],
  'dn16-voi': ['dn16', '4.1.2'],               // chỉ dùng cụm "cái nhìn của con voi chúa": xem quotes-manual.json
  'dn16-vesali': ['dn16', '4.1.3'],
  'dn16-nghe': ['dn16', '4.8.2-4.8.3'],
  'dn16-daosu': ['dn16', '6.1.5'],
  'dn16-cuoi': ['dn16', '6.7.2-6.7.3'],
  'dn16-subhadda': ['dn16', '6.20.3-6.20.5'],
  'sn47.14-trong': ['sn47.14', '2.2'],
  'mn89-tammuoi': ['mn89', '19.3'],
  'mn36-bung': ['mn36', '28.11'],
  'an5.43-cauxin': ['an5.43', '3.1'],
  'sn42.6-da': ['sn42.6', '5.3'],
  'dn1-ta': ['dn1', '2.5.3'],
  'dn1-chungta': ['dn1', '2.5.10-2.5.12'],
  'an3.61-taohoa': ['an3.61', '1.6'],
  'an3.61-tinhtan': ['an3.61', '5.1'],
  'mn22-kho': ['mn22', '37.5'],
  'mn75-khongbenh': ['mn75', '19.2-19.3'],
  'an6.44-doluong': ['an6.44', '9.6-9.9'],
  'dn2-odau': ['dn2', '11.2'],
  'sn7.9-troc': ['sn7.9', '1.8'],              // chỉ dùng câu nghĩ trong ngoặc: xem quotes-manual.json
  'an3.136-1': ['an3.136', '1.1-1.2'],
  'an3.136-2': ['an3.136', '1.6-1.7'],
  'an3.136-3': ['an3.136', '1.11-1.12'],
  'sn22.59-kho-h': ['sn22.59', '6.4'],
  'sn22.59-kho-d': ['sn22.59', '6.5'],
  'sn22.59-nga-h': ['sn22.59', '6.6-6.7'],
  'sn22.59-nga-d': ['sn22.59', '6.8']
};

const SRC = {
  pli: ['1_pali_goc', '_root-pli-ms.json'],
  en: ['2_tieng_anh_sujato', '_translation-en-sujato.json'],
  de: ['4_tieng_duc', '_translation-de-sabbamitta.json']
};

const range = (obj, uid, spec) => {
  const keys = Object.keys(obj);
  const parts = spec.split('|').map((r) => {
    const [a, b] = r.split('-');
    const i = keys.indexOf(`${uid}:${a}`), j = keys.indexOf(`${uid}:${b || a}`);
    if (i < 0 || j < 0) return null;
    return keys.slice(i, j + 1).map((k) => obj[k].trim()).filter(Boolean).join(' ');
  });
  if (parts.some((p) => p == null)) return null;
  return parts.join(' … ');
};

// bỏ ngoặc kép ở hai đầu (trang tự đặt ngoặc theo kiểu của từng tiếng)
const tidy = (s) => {
  let t = s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  t = t.replace(/^[“"‘'„‚«»\s]+/, '').replace(/[”"’'“‘«»\s]+$/, '');
  const open = (t.match(/[‘‚]/g) || []).length, close = (t.match(/[’]/g) || []).length;
  if (t.includes('‚')) { if ((t.match(/‚/g) || []).length > (t.match(/‘/g) || []).length) t += '‘'; }
  else if (open > close) t += '’';
  return t;
};

const out = {};
const missing = {};
for (const [id, [uid, spec]] of Object.entries(Q)) {
  out[id] = { u: uid };
  for (const [lang, [dir, suffix]] of Object.entries(SRC)) {
    const obj = load(dir, uid, suffix);
    const t = obj && range(obj, uid, spec);
    if (t) out[id][lang] = tidy(t); else (missing[lang] ||= []).push(id);
  }
}

const manualPath = path.join(ROOT, 'tools', 'quotes-manual.json');
const manual = fs.existsSync(manualPath) ? JSON.parse(fs.readFileSync(manualPath, 'utf8')) : {};
for (const [id, langs] of Object.entries(manual)) {
  if (id.startsWith('_')) continue;
  if (!out[id]) throw new Error('mã trích lạ trong quotes-manual.json: ' + id);
  for (const [lang, t] of Object.entries(langs)) {
    if (lang.startsWith('_')) continue;
    if (t === null) delete out[id][lang]; else out[id][lang] = t;
  }
}

const js = "'use strict';\n// Tạo bởi tools/build-quotes.mjs — đừng sửa tay. Nguyên văn các bản dịch đã in, không tự dịch.\n" +
  'window.I18N_Q = ' + JSON.stringify(out, null, 1) + ';\n';
fs.writeFileSync(path.join(ROOT, 'data', 'i18n', 'quotes.js'), js);
console.log('số câu trích:', Object.keys(out).length, '| thiếu theo tiếng:', JSON.stringify(missing));
if (process.argv.includes('--show')) for (const [id, q] of Object.entries(out)) console.log(id, '\n  en:', q.en, '\n  de:', q.de);
