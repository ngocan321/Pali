'use strict';
/*
 * i18n.js — đổi ngôn ngữ cho cả trang.
 * Tiếng Việt là bản gốc (nằm sẵn trong index.html và data/*.js). Mỗi ngôn ngữ khác là một file data/i18n/<mã>.js,
 * chỉ nạp khi được chọn.
 * Câu trích kinh không bao giờ tự dịch: lấy nguyên văn bản dịch đã in của đúng ngôn ngữ đó (data/i18n/quotes.js).
 * Ngôn ngữ nào chưa có bản dịch câu ấy thì hiện bản Anh của Bhikkhu Sujato kèm ghi chú nói rõ điều đó.
 */
(function () {
  // [mã, tên đầy đủ, nhãn ngắn trên thanh điều hướng]
  const LANGS = [
    ['vi', 'Tiếng Việt', 'VIE'], ['en', 'English', 'ENG'], ['de', 'Deutsch', 'GER'],
    ['fr', 'Français', 'FRA'], ['hi', 'हिन्दी', 'HIN'], ['th', 'ไทย', 'THA'], ['km', 'ខ្មែរ', 'KHM']
  ];
  // các ngôn ngữ đã có file dịch đầy đủ; ngôn ngữ chưa xong không hiện trong menu
  const READY = ['vi', 'en', 'de'];

  const QUOTE_MARKS = { en: ['“', '”'], de: ['„', '“'], fr: ['« ', ' »'], hi: ['“', '”'], th: ['“', '”'], km: ['« ', ' »'] };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Lần đầu vào web: theo ngôn ngữ trình duyệt (navigator.languages, theo thứ tự người dùng xếp).
  // Trình duyệt dùng tiếng chưa có bản dịch thì hiện tiếng Anh. Đã tự chọn một lần thì nhớ lựa chọn đó.
  const fromBrowser = () => {
    const list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    for (const tag of list) {
      const code = String(tag).toLowerCase().split('-')[0];
      if (READY.includes(code)) return code;
    }
    return 'en';
  };
  let stored = null;
  try { stored = localStorage.getItem('kt-lang'); } catch (e) { /* trình duyệt chặn lưu trữ */ }
  if (!READY.includes(stored)) stored = fromBrowser();

  const loaded = {};
  const loadScript = (src) => loaded[src] || (loaded[src] = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => { delete loaded[src]; reject(new Error('không tải được ' + src)); };
    document.head.appendChild(s);
  }));

  const I18N = {
    langs: LANGS.filter(([c]) => READY.includes(c)),
    allLangs: LANGS,
    lang: 'vi',
    packs: {},          // các file data/i18n/<mã>.js tự ghi vào đây
    listeners: [],
    get pack() { return this.packs[this.lang] || {}; },

    // chuỗi giao diện: lấy theo ngôn ngữ đang chọn, không có thì dùng tiếng Việt truyền vào
    t(key, vi, vars) {
      let s = (this.pack.ui && this.pack.ui[key] != null) ? this.pack.ui[key] : vi;
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.split('{' + k + '}').join(v);
      return s;
    },

    // một câu trích kinh, có ngoặc theo kiểu của từng tiếng
    q(id, html) {
      const Q = (window.I18N_Q || {})[id];
      if (!Q) return '';
      const L = this.lang;
      const wrap = (lang, text) => {
        const [a, b] = QUOTE_MARKS[lang] || ['“', '”'];
        return a + (html ? esc(text) : text) + b;
      };
      if (Q[L]) return wrap(L, Q[L]);
      if (Q.en) return wrap('en', Q.en) + (html ? esc(this.t('qFallback', '')) : this.t('qFallback', ''));
      return '';
    },

    // câu trích không kèm ngoặc (dùng trong khung kệ, hỏi đáp)
    plain(id, html) {
      const Q = (window.I18N_Q || {})[id];
      if (!Q) return '';
      const L = this.lang;
      const text = Q[L] || Q.en || '';
      const note = Q[L] ? '' : this.t('qFallback', '');
      return html ? esc(text) + esc(note) : text + note;
    },

    // thay {q:mã} (có ngoặc) và {t:mã} (không ngoặc) trong một đoạn văn bằng câu trích tương ứng
    fill(str, html) {
      if (str == null) return '';
      return String(str)
        .replace(/\{q:([^}]+)\}/g, (_, id) => this.q(id, html))
        .replace(/\{t:([^}]+)\}/g, (_, id) => this.plain(id, html));
    },

    // chữ trong index.html: phần tử có data-i18n="khóa" lấy pack.html[khóa]; tiếng Việt giữ nguyên bản gốc
    applyStatic(root) {
      const pack = this.pack;
      for (const node of (root || document).querySelectorAll('[data-i18n]')) {
        if (node.dataset.viHtml == null) node.dataset.viHtml = node.innerHTML;
        const v = pack.html && pack.html[node.dataset.i18n];
        node.innerHTML = v != null ? this.fill(v, true) : node.dataset.viHtml;
      }
      for (const node of (root || document).querySelectorAll('[data-i18n-attr]')) {
        for (const pair of node.dataset.i18nAttr.split(';')) {
          const [attr, key] = pair.split(':');
          const store = 'vi' + attr.replace(/(^|-)(\w)/g, (_, d, c) => c.toUpperCase());
          if (node.dataset[store] == null) node.dataset[store] = node.getAttribute(attr) || '';
          const v = pack.attr && pack.attr[key];
          node.setAttribute(attr, v != null ? v : node.dataset[store]);
        }
      }
      document.documentElement.lang = this.lang;
      if (pack.title) document.title = pack.title; else if (this.viTitle) document.title = this.viTitle;
    },

    // remember = false: ngôn ngữ tự lấy theo trình duyệt, không ghi nhớ (người dùng đổi trình duyệt thì web đổi theo)
    async use(lang, remember = true) {
      if (!READY.includes(lang)) lang = 'vi';
      if (this.viTitle == null) this.viTitle = document.title;
      if (lang !== 'vi') {
        await loadScript('data/i18n/quotes.js');
        await loadScript(`data/i18n/${lang}.js`);
      }
      this.lang = lang;
      if (remember) try { localStorage.setItem('kt-lang', lang); } catch (e) { /* không lưu được thì thôi */ }
      this.applyStatic();
      for (const fn of this.listeners) { try { fn(lang); } catch (e) { console.error(e); } }
    },

    onChange(fn) { this.listeners.push(fn); },
    stored,
    esc
  };
  window.I18N = I18N;
})();
