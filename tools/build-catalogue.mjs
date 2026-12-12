// Tạo mục lục cho trang Thư viện: node tools/build-catalogue.mjs  ->  data/library.json
// Chỉ ghi mã bài (uid), người dịch và tên bài của Trường Bộ, Trung Bộ. Không chép nội dung kinh:
// mỗi bài mở trang chính thức của bản dịch trên SuttaCentral (cùng các file đã tải về máy).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Tên người dịch trong file HTML cũ của SuttaCentral -> mã người dịch trên SuttaCentral (lấy từ API của SuttaCentral)
const AUTHOR_UID = {
  'Thích Minh Châu': 'minh_chau', 'Bhikkhu Indacanda': 'indacanda', 'Siam Rath': 'siam_rath',
  'Rahul Sankrityayan': 'sankrityayan', 'Môhan Wijayaratna': 'wijayaratna', 'Claude Le Ninan, Chandhana Le Ninan': 'leninan',
  'Christian Maës': 'maes', 'Canonpali.org': 'canonpaliorg', 'Fernand Hû': 'hu', 'Florent Robert': 'fl_robert',
  'Indavati': 'indavati', 'Prof. U Ko Lay': 'ko_lay', 'Régis Xhardé': 'xharde', 'U Tin U (Myaung)': 'tin',
  'buddha-vacana.org': 'buddhavacanaorg'
};

// [ngôn ngữ, thư mục, kiểu]  kiểu: bilara = JSON theo câu, html = HTML cũ; tác giả của bilara cố định
const SOURCES = [
  ['pli', '1_pali_goc', 'bilara', 'ms'],
  ['vi', '3_tieng_viet', 'html'],
  ['en', '2_tieng_anh_sujato', 'bilara', 'sujato'],
  ['de', '4_tieng_duc', 'bilara', 'sabbamitta'],
  ['fr', '5_tieng_phap/scdata', 'html'],
  ['fr', '5_tieng_phap/bilara/sekha', 'bilara', 'sekha'],
  ['fr', '5_tieng_phap/bilara/christelle', 'bilara', 'christelle'],
  ['fr', '5_tieng_phap/bilara/marion', 'bilara', 'marion'],
  ['hi', '6_tieng_hindi/scdata', 'html'],
  ['hi', '6_tieng_hindi/bilara/trush', 'bilara', 'trush'],
  ['th', '7_tieng_thai', 'html']
];

const COLL_ORDER = ['dn', 'mn', 'sn', 'an', 'kn'];
const KN_ORDER = ['kp', 'dhp', 'ud', 'iti', 'snp', 'vv', 'pv', 'thag', 'thig', 'tha-ap', 'thi-ap', 'bv', 'cp', 'ja', 'mnd', 'cnd', 'ps', 'ne', 'pe', 'mil'];

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

// thứ tự tự nhiên của mã bài: an1.1-10 < an1.11-20 < an2.1
const key = (uid) => uid.split(/(\d+)/).map((s) => (/^\d+$/.test(s) ? s.padStart(6, '0') : s)).join('');

function unitOf(uid, rel) {
  const m = uid.match(/^(dn|mn)\d/);
  if (m) return [m[1], m[1]];
  const s = uid.match(/^(sn|an)(\d+)\./);
  if (s) return [s[1], s[1] + s[2]];
  const parts = rel.split(/[\\/]/);
  const k = parts.indexOf('kn');
  if (k >= 0 && parts[k + 1]) return ['kn', parts[k + 1]];
  return null;
}

const entries = {};   // lang -> unit -> Set("uid~author")
const authors = {};   // lang -> [author uid]
const titles = {};    // uid -> [vi, pli]  (chỉ DN, MN)
const unknownAuthors = new Set();
let skipped = 0;

for (const [lang, dir, kind, fixedAuthor] of SOURCES) {
  const abs = path.join(ROOT, dir);
  for (const file of walk(abs)) {
    const rel = path.relative(abs, file);
    let uid, author;
    if (kind === 'bilara') {
      if (!file.endsWith('.json')) continue;
      uid = path.basename(file).split('_')[0];
      author = fixedAuthor;
    } else {
      if (!file.endsWith('.html')) continue;
      uid = path.basename(file, '.html');
      const head = fs.readFileSync(file, 'utf8').slice(0, 1500);
      const name = (head.match(/<meta name='author' content='([^']*)'/) || [])[1];
      author = AUTHOR_UID[name];
      if (!author) { unknownAuthors.add(name + ' @ ' + rel); continue; }
    }
    const unit = unitOf(uid, rel);
    if (!unit) { skipped++; continue; }
    const [coll, u] = unit;
    const A = (authors[lang] ||= []);
    if (!A.includes(author)) A.push(author);
    const ai = A.indexOf(author);
    ((entries[lang] ||= {})[u] ||= new Set()).add(ai ? uid + '~' + ai : uid);

    // tên bài Trường Bộ, Trung Bộ: tiếng Việt (thẻ h1) và Pali (câu 0.2)
    if ((coll === 'dn' || coll === 'mn') && (lang === 'vi' || lang === 'pli')) {
      const t = (titles[uid] ||= ['', '']);
      if (lang === 'vi') {
        const h1 = (fs.readFileSync(file, 'utf8').match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || '';
        t[0] = h1.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').replace(/^\d+\.\s*/, '').trim();
      } else {
        const j = JSON.parse(fs.readFileSync(file, 'utf8'));
        const k0 = Object.keys(j).filter((k) => /:0\.\d+$/.test(k)).pop();
        t[1] = (j[k0] || '').trim();
      }
    }
  }
}

// danh sách đơn vị theo thứ tự: DN, MN, SN 1–56, AN 1–11, các tập Tiểu Bộ
const allUnits = new Set();
for (const l of Object.values(entries)) for (const u of Object.keys(l)) allUnits.add(u);
const units = [...allUnits].map((u) => {
  const coll = /^(dn|mn)$/.test(u) ? u : /^(sn|an)\d+$/.test(u) ? u.slice(0, 2) : 'kn';
  return [coll, u];
}).sort((a, b) => {
  const c = COLL_ORDER.indexOf(a[0]) - COLL_ORDER.indexOf(b[0]);
  if (c) return c;
  if (a[0] === 'kn') {
    const ia = KN_ORDER.indexOf(a[1]), ib = KN_ORDER.indexOf(b[1]);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a[1].localeCompare(b[1]);
  }
  return key(a[1]).localeCompare(key(b[1]));
});

const L = {};
for (const [lang, us] of Object.entries(entries)) {
  L[lang] = {};
  for (const [u, set] of Object.entries(us)) L[lang][u] = [...set].sort((a, b) => key(a).localeCompare(key(b))).join(' ');
}
const T = {};
for (const uid of Object.keys(titles).sort((a, b) => key(a).localeCompare(key(b)))) T[uid] = titles[uid];

// Tam tạng tiếng Khmer (Viện Phật học Phnom Penh, bản gõ lại của chùa Panha Thom), 110 tập PDF trên 5000-years.org.
// Mã từng tập lấy từ trang https://5000-years.org/en/albums/1616 ; tập n mở ở /kh/play/<mã>/<n-1>.
const KM = [55564,55565,55566,55567,55568,55569,55570,55621,55571,55572,55573,55574,55575,55576,55577,55578,55579,55580,55581,55582,
  55583,55584,55585,55586,55587,55588,55589,55590,55591,60643,55592,60625,60626,60627,60628,60629,60630,60631,60632,60633,
  60634,60635,55593,55594,55595,55596,55597,55598,55599,55600,55601,55602,55603,55604,60636,60637,60638,60639,60640,55605,
  55606,55607,55608,55609,55610,55611,55612,55613,55614,55615,55616,60641,55617,60644,55618,55619,55620,60645,60646,60647,
  60648,60649,60650,60651,60652,60653,60654,60655,60656,60657,60658,60659,60660,60661,60662,60663,65262,65263,65264,65265,
  65266,65267,65268,65269,65270,65271,65272,65273,65274,65275];

const out = { units, A: authors, L, T, KM };
fs.writeFileSync(path.join(ROOT, 'data', 'library.json'), JSON.stringify(out));

const count = (lang) => Object.values(entries[lang] || {}).reduce((n, s) => n + s.size, 0);
console.log('đơn vị:', units.length, '| bài theo tiếng:', Object.keys(entries).map((l) => l + ' ' + count(l)).join(', '));
console.log('người dịch:', JSON.stringify(authors));
console.log('bỏ qua (không thuộc bộ nào):', skipped, '| tên người dịch lạ:', [...unknownAuthors].slice(0, 5));
console.log('cỡ file:', fs.statSync(path.join(ROOT, 'data', 'library.json')).size, 'byte');
