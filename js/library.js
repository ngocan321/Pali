'use strict';
/*
 * library.js — trang Thư viện (địa chỉ #thu-vien).
 * Mục lục lấy từ data/library.json (tools/build-catalogue.mjs tạo từ chính các file đã tải về máy).
 * Trang không chép nội dung kinh: mỗi bài mở bản dịch chính thức trên SuttaCentral (cùng bản với file đã tải);
 * Tam tạng tiếng Khmer mở theo tập PDF trên 5000-years.org.
 */
(function () {
  const I = window.I18N;
  const T = (k, vi, vars) => I.t(k, vi, vars);
  const sec = document.getElementById('thu-vien');
  const main = document.getElementById('trang-chinh');
  const foot = document.getElementById('nguon');
  const langsBox = document.getElementById('lib-langs');
  const info = document.getElementById('lib-info');
  const list = document.getElementById('lib-list');
  if (!sec || !main || !langsBox || !list) return;

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  let topLevel = true;
  try { topLevel = window.top === window.self; } catch (e) { topLevel = false; }
  const link = (href, text, cls) => {
    const a = el('a', cls, text);
    a.href = href;
    if (topLevel) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  };
  const num = (n) => n.toLocaleString(I.lang === 'vi' ? 'vi-VN' : I.lang);

  // ngôn ngữ của bản kinh (khác với ngôn ngữ giao diện): tiếng Việt, Anh, bản gốc Pali, Đức, Pháp, Hindi, Thái, Khmer
  const LIB_LANGS = [
    ['vi', 'Tiếng Việt'], ['en', 'English'], ['pli', 'Pāli'], ['de', 'Deutsch'],
    ['fr', 'Français'], ['hi', 'हिन्दी'], ['th', 'ไทย'], ['km', 'ខ្មែរ']
  ];
  // tên người dịch như SuttaCentral ghi
  const AUTHORS = {
    minh_chau: 'HT. Thích Minh Châu', indacanda: 'Bhikkhu Indacanda', sujato: 'Bhikkhu Sujato',
    ms: 'Mahāsaṅgīti Tipiṭaka', sabbamitta: 'Sabbamitta', siam_rath: 'Siam Rath',
    sankrityayan: 'Rahul Sankrityayan', trush: 'Trushant Majmudar',
    buddhavacanaorg: 'buddha-vacana.org', canonpaliorg: 'Canonpali.org', wijayaratna: 'Môhan Wijayaratna',
    xharde: 'Régis Xhardé', indavati: 'Indavati', leninan: 'Claude Le Ninan, Chandhana Le Ninan', hu: 'Fernand Hû',
    fl_robert: 'Florent Robert', maes: 'Christian Maës', tin: 'U Tin U (Myaung)', ko_lay: 'U Ko Lay',
    sekha: 'Rémy Zins', christelle: 'Christelle Ah-Mouck', marion: 'Marion Ah-Mouck'
  };
  const COLLS = [
    ['dn', 'Trường Bộ', 'Dīgha Nikāya'], ['mn', 'Trung Bộ', 'Majjhima Nikāya'], ['sn', 'Tương Ưng Bộ', 'Saṁyutta Nikāya'],
    ['an', 'Tăng Chi Bộ', 'Aṅguttara Nikāya'], ['kn', 'Tiểu Bộ', 'Khuddaka Nikāya']
  ];
  const KN_BOOKS = {
    kp: ['Tiểu Tụng', 'Khuddakapāṭha'], dhp: ['Pháp Cú', 'Dhammapada'], ud: ['Phật Tự Thuyết', 'Udāna'],
    iti: ['Phật Thuyết Như Vậy', 'Itivuttaka'], snp: ['Kinh Tập', 'Suttanipāta'], vv: ['Chuyện Thiên Cung', 'Vimānavatthu'],
    pv: ['Chuyện Ngạ Quỷ', 'Petavatthu'], thag: ['Trưởng Lão Tăng Kệ', 'Theragāthā'], thig: ['Trưởng Lão Ni Kệ', 'Therīgāthā'],
    'tha-ap': ['Thánh Nhân Ký Sự (Tăng)', 'Therāpadāna'], 'thi-ap': ['Thánh Nhân Ký Sự (Ni)', 'Therī-apadāna'],
    bv: ['Phật Sử', 'Buddhavaṁsa'], cp: ['Hạnh Tạng', 'Cariyāpiṭaka'], ja: ['Bổn Sanh', 'Jātaka'],
    mnd: ['Đại Nghĩa Thích', 'Mahāniddesa'], cnd: ['Tiểu Nghĩa Thích', 'Cūḷaniddesa'], ps: ['Phân Tích Đạo', 'Paṭisambhidāmagga'],
    ne: ['Cẩm Nang', 'Nettippakaraṇa'], pe: ['Tạng Luận', 'Peṭakopadesa'], mil: ['Mi Tiên Vấn Đáp', 'Milindapañha']
  };
  // 110 tập Tam tạng Khmer: Luật 1–13, Kinh 14–77, Vi Diệu Pháp 78–110 (theo AKP, thông tấn xã Campuchia)
  const KM_PARTS = [['km.vinaya', 'Luật tạng', 1, 13], ['km.sutta', 'Kinh tạng', 14, 77], ['km.abhi', 'Vi Diệu Pháp', 78, 110]];

  let data = null, loading = null;
  let libLang = null;      // null = theo ngôn ngữ giao diện
  const curLib = () => libLang || (LIB_LANGS.some(([c]) => c === I.lang) ? I.lang : 'vi');

  const load = () => loading || (loading = fetch('data/library.json').then((r) => {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }).then((j) => { data = j; return j; }).catch((e) => { loading = null; throw e; }));

  const collName = (c) => T('lib.c.' + c[0], c[1]);
  const unitName = (u) => {
    let m = u.match(/^sn(\d+)$/);
    if (m) return T('lib.sn', 'Tương Ưng {n}', { n: m[1] });
    m = u.match(/^an(\d+)$/);
    if (m) return T('lib.an', 'Chương {n} Pháp', { n: m[1] });
    const b = KN_BOOKS[u];
    if (!b) return u;
    return I.lang === 'vi' ? b[0] + ' · ' + b[1] : b[1];
  };
  // số hiệu bài cho gọn: sn12.1 -> 12.1 ; an1.1-10 -> 1.1–10 ; dhp1-20 -> 1–20
  const short = (uid, unit) => {
    const prefix = unit.replace(/\d+$/, '');
    return uid.slice(prefix.length).replace(/^\D+/, '').replace('-', '–');
  };
  const scUrl = (lang, uid, author) => `https://suttacentral.net/${uid}/${lang === 'pli' ? 'pli' : lang}/${author}`;

  // -------------------------------------------------------------------------------------------
  const renderLangs = () => {
    langsBox.textContent = '';
    const cur = curLib();
    for (const [code, name] of LIB_LANGS) {
      const b = el('button', 'lib-lang', code === 'pli' ? T('lib.pli', 'Pāli (bản gốc)') : name);
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(code === cur));
      b.lang = code === 'pli' ? 'pi' : code;
      b.addEventListener('click', () => { libLang = code; render(); });
      langsBox.appendChild(b);
    }
  };

  const renderKhmer = () => {
    info.textContent = T('lib.kmInfo', 'Tam tạng tiếng Khmer của Viện Phật học Phnom Penh (dịch từ năm 1929 đến 1969, 110 tập), bản gõ lại của chùa Panha Thom, đăng dạng PDF trên 5000-years.org. Bản này chưa tách theo từng bài kinh, nên mở theo tập.');
    for (const [key, vi, a, b] of KM_PARTS) {
      const d = el('details', 'lib-coll');
      const s = el('summary');
      s.appendChild(el('span', 'lib-cname', T(key, vi)));
      s.appendChild(el('span', 'lib-count', T('lib.vols', 'tập {a}–{b}', { a, b })));
      d.appendChild(s);
      const grid = el('div', 'lib-grid');
      for (let v = a; v <= b; v++) {
        grid.appendChild(link(`https://5000-years.org/kh/play/${data.KM[v - 1]}/${v - 1}`, T('lib.vol', 'Tập {n}', { n: v }), 'lib-chip'));
      }
      d.appendChild(grid);
      list.appendChild(d);
    }
  };

  const fillUnit = (box, lang, unit) => {
    const A = data.A[lang];
    const items = (data.L[lang][unit] || '').split(' ').filter(Boolean);
    const withTitles = unit === 'dn' || unit === 'mn';
    const wrap = el(withTitles ? 'ol' : 'div', withTitles ? 'lib-rows' : 'lib-grid');
    for (const it of items) {
      const [uid, ai] = it.split('~');
      const author = A[Number(ai || 0)];
      const n = short(uid, unit);
      if (withTitles) {
        const t = data.T[uid] || ['', ''];
        const li = el('li');
        const title = I.lang === 'vi' && t[0] ? t[0] + ' · ' + t[1] : t[1] || t[0];
        const a = link(scUrl(lang, uid, author), '', 'lib-row');
        a.appendChild(el('span', 'lib-n', n));
        a.appendChild(el('span', 'lib-t', title));
        if (A.length > 1) a.appendChild(el('span', 'lib-by', AUTHORS[author] || author));
        li.appendChild(a);
        wrap.appendChild(li);
      } else {
        const a = link(scUrl(lang, uid, author), n, 'lib-chip');
        if (A.length > 1) a.title = AUTHORS[author] || author;
        wrap.appendChild(a);
      }
    }
    box.appendChild(wrap);
  };

  const render = () => {
    renderLangs();
    list.textContent = '';
    info.textContent = '';
    if (!data) {
      info.textContent = T('lib.loading', 'Đang tải mục lục…');
      load().then(render).catch(() => { info.textContent = T('lib.fail', 'Không tải được mục lục. Hãy tải lại trang.'); });
      return;
    }
    const lang = curLib();
    if (lang === 'km') { renderKhmer(); return; }
    const L = data.L[lang] || {};
    const A = data.A[lang] || [];
    let total = 0;
    for (const s of Object.values(L)) total += s.split(' ').filter(Boolean).length;
    info.textContent = T('lib.info', '{n} bài · Bản dịch: {who} · Nguồn: SuttaCentral', {
      n: num(total), who: A.map((a) => AUTHORS[a] || a).join(', ')
    });
    if (lang === 'hi' || lang === 'fr') {
      info.appendChild(el('span', 'lib-note', ' ' + T('lib.partial', 'Bản dịch tiếng này chưa đủ cả bộ; chỉ có những bài liệt kê dưới đây.')));
    }

    for (const c of COLLS) {
      const units = data.units.filter(([coll, u]) => coll === c[0] && L[u]);
      if (!units.length) continue;
      const count = units.reduce((n, [, u]) => n + L[u].split(' ').filter(Boolean).length, 0);
      const d = el('details', 'lib-coll');
      const s = el('summary');
      s.appendChild(el('span', 'lib-cname', collName(c) + ' · ' + c[2]));
      s.appendChild(el('span', 'lib-count', num(count)));
      d.appendChild(s);
      d.addEventListener('toggle', () => {
        if (!d.open || d.dataset.done) return;
        d.dataset.done = '1';
        if (c[0] === 'dn' || c[0] === 'mn') { fillUnit(d, lang, c[0]); return; }
        for (const [, u] of units) {
          const ud = el('details', 'lib-unit');
          const us = el('summary');
          us.appendChild(el('span', 'lib-cname', unitName(u)));
          us.appendChild(el('span', 'lib-count', num(L[u].split(' ').filter(Boolean).length)));
          ud.appendChild(us);
          ud.addEventListener('toggle', () => {
            if (!ud.open || ud.dataset.done) return;
            ud.dataset.done = '1';
            fillUnit(ud, lang, u);
          });
          d.appendChild(ud);
        }
      });
      list.appendChild(d);
    }
  };

  // -------------------------------------------------------------------------------------------
  // Mở / đóng Thư viện theo địa chỉ: #thu-vien là Thư viện, mọi địa chỉ khác là trang chính
  const route = () => {
    const lib = location.hash === '#thu-vien';
    sec.hidden = !lib;
    main.hidden = lib;
    if (foot) foot.hidden = lib;
    document.body.classList.toggle('in-lib', lib);
    if (lib) {
      render();
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else if (location.hash.length > 1) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) requestAnimationFrame(() => target.scrollIntoView());
    }
  };
  window.addEventListener('hashchange', route);
  I.onChange(() => { if (!sec.hidden) render(); });
  route();
})();
