// Tìm mã câu (segment) trong bản Pali/Anh: node tools/find-seg.mjs <uid> <biểu thức tìm trong bản Anh> [...cặp khác]
// In ra mã câu, câu Pali và câu tiếng Anh khớp.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const find = (dir, uid, suffix) => {
  const stack = [path.join(ROOT, dir)];
  while (stack.length) {
    const d = stack.pop();
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) stack.push(p);
      else if (e.name === uid + suffix) return p;
    }
  }
  return null;
};
export const load = (dir, uid, suffix) => { const f = find(dir, uid, suffix); return f ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };

if (process.argv[1] && process.argv[1].endsWith('find-seg.mjs')) {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 2) {
    const uid = args[i], re = new RegExp(args[i + 1], 'i');
    const en = load('2_tieng_anh_sujato', uid, '_translation-en-sujato.json') || {};
    const pli = load('1_pali_goc', uid, '_root-pli-ms.json') || {};
    const hits = Object.keys(en).filter((k) => re.test(en[k]) || re.test(pli[k] || ''));
    console.log(`== ${uid} /${args[i + 1]}/ : ${hits.length} câu`);
    for (const k of hits.slice(0, 6)) console.log(`  ${k}\n    pli: ${(pli[k] || '').trim()}\n    en : ${en[k].trim()}`);
  }
}
