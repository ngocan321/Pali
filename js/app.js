'use strict';
/*
 * app.js — dựng 4 phần của trang:
 *   I.   Mở đầu: giọt mực xanh rơi vào nước (sumi InkDrop), câu mở đầu hiện dần.
 *   II.  Bản đồ (Leaflet) + sông ngòi (Natural Earth) + thanh trượt thời gian, mỗi nấc một năm.
 *   III. Băng chuyền "những điều thường bị hiểu nhầm" (cuộn ngang gốc của trình duyệt, vuốt được),
 *        tự chuyển sau 6 giây, bấm "Xem nguồn" mới hiện giải thích.
 *   IV.  Tam Pháp Ấn: chữ Brāhmī rung rinh dưới nước (bộ lọc SVG trong index.html).
 * Mọi nội dung lấy từ data/*.js và được dựng bằng textContent, không chèn HTML lạ.
 */
(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  // Trang mở thẳng (không nằm trong khung của trang khác) thì liên kết ngoài mở tab mới.
  // Nằm trong khung (ví dụ khi xem trên claude.ai) thì để liên kết thường: khung đó tự mở ra ngoài.
  let topLevel = true;
  try { topLevel = window.top === window.self; } catch (e) { topLevel = false; }
  const external = (a) => {
    if (topLevel) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  };
  for (const a of document.querySelectorAll('a[href^="http"]')) external(a);

  // Đổi ngôn ngữ (js/i18n.js). Tiếng Việt là bản gốc trong data/*.js; các tiếng khác lấy từ data/i18n/<mã>.js.
  const I = window.I18N;
  const T = (key, vi, vars) => I.t(key, vi, vars);
  // nhãn ngắn (tên nguồn, nơi an cư, tên sông): tra theo đúng chuỗi tiếng Việt
  const TX = (vi) => { const d = I.pack.tx; return d && d[vi] != null ? d[vi] : vi; };

  const SC = 'https://suttacentral.net/';
  const KIND_VI = { kinh: 'Kinh tạng', luat: 'Luật tạng', cg: 'Chú giải', su: 'Biên niên sử', uoc: 'Ước tính', khac: 'Tư liệu khác' };

  const sourceChip = (s, kindFallback) => {
    const k = s.k || kindFallback || 'kinh';
    const label = TX(s.t);
    const chip = s.u ? el('a', `src src-${k}`, label) : el('span', `src src-${k}`, label);
    if (s.u) { chip.href = SC + s.u; external(chip); }
    chip.title = T('kind.' + k, KIND_VI[k] || '');
    return chip;
  };

  // ===========================================================================
  // I. MỞ ĐẦU
  // ===========================================================================
  const heroInk = document.getElementById('hero-ink');
  if (heroInk && window.SumiInk) {
    window.SumiInk.dropInk(heroInk, {
      drops: [[0.5, 0.05, 0.3], [0.44, 0.02, 1.9]],
      color: '#14301F',
      swirl: 0.75,
      seed: 7
    });
    // InkDrop của sumi không có lựa chọn cho mực tan, nó dừng ở khung cuối. Cách sumi tự làm mực biến mất
    // (InkFlick, src/core/flick.ts): mực giữ yên fadeAfter = 1,4 s rồi nhạt dần đều trong FADE = 0,8 s.
    // Áp đúng như vậy sau khi giọt cuối đã lắng: giọt thứ hai rơi ở giây 1,9 + 4,5 s lắng (DROP_SECONDS).
    // Quan sát cùng vùng nhìn với onceInView của sumi để đếm giờ từ đúng lúc mực bắt đầu rơi.
    const INK_SETTLE = 1.9 + 4.5, INK_HOLD = 1.4;
    const inkObs = new IntersectionObserver((entries) => {
      if (!entries.some((en) => en.isIntersecting)) return;
      inkObs.disconnect();
      setTimeout(() => heroInk.classList.add('tan'), (INK_SETTLE + INK_HOLD) * 1000);
    }, { rootMargin: '0px 0px -15% 0px' });
    inkObs.observe(heroInk);
    heroInk.addEventListener('transitionend', (e) => {
      if (e.propertyName === 'opacity' && heroInk.classList.contains('tan')) heroInk.style.visibility = 'hidden';
    });
  }

  // ===========================================================================
  // II. BẢN ĐỒ + DÒNG THỜI GIAN
  // ===========================================================================
  const TL = window.TIMELINE;
  const PLACES = window.PLACES;
  const range = document.getElementById('tl-range');
  const mapEl = document.getElementById('ban-do');
  const tlNow = document.getElementById('tl-now');
  const smallScreen = window.matchMedia('(max-width: 640px)');

  let map = null;
  const markers = {};
  let route = null;
  const riverSpans = [];
  let attrRivers = '', attrRelief = '';

  // Nhãn sông: chỉ ghi tên Pali khi cách đồng nhất đã được chấp nhận rộng rãi.
  const RIVER_LABELS = [
    { n: 'Ganges', t: 'Gaṅgā (sông Hằng)', at: [25.55, 84.0], big: true },
    { n: 'Yamuna', t: 'Yamunā', at: [26.1, 79.9] },
    { n: 'Ghäghara', t: 'Sarabhū (Ghaghara)', at: [26.75, 82.4] },
    { n: 'Gandak', t: 'Gandak', at: [26.6, 84.5] },
    { n: 'Son', t: 'Son', at: [24.95, 84.15] },
    { n: 'Sapt', t: 'Kosi', at: [26.1, 86.9] }
  ];

  const drawRivers = () => {
    const RIVERS = window.RIVERS || [];
    if (!RIVERS.length) return;
    map.createPane('song').style.zIndex = 350;
    map.createPane('tenSong').style.zIndex = 450;
    map.getPane('tenSong').style.pointerEvents = 'none';
    const weight = (r) => (r <= 3 ? 2.6 : r <= 6 ? 1.9 : r <= 7 ? 1.4 : 1.0);
    for (const rv of RIVERS) {
      // một vệt loang rất nhạt dưới nét chính cho giống mực thấm giấy
      if (rv.r <= 7) {
        L.polyline(rv.c, { pane: 'song', color: '#14301F', weight: weight(rv.r) + 5, opacity: 0.06, lineCap: 'round', lineJoin: 'round', interactive: false, smoothFactor: 1.5 }).addTo(map);
      }
      L.polyline(rv.c, { pane: 'song', color: '#14301F', weight: weight(rv.r), opacity: rv.r <= 7 ? 0.62 : 0.42, lineCap: 'round', lineJoin: 'round', interactive: false, smoothFactor: 1.5 }).addTo(map);
    }
    for (const lb of RIVER_LABELS) {
      // đặt nhãn vào đỉnh gần điểm mong muốn nhất trên đúng con sông đó
      let best = null, bd = Infinity;
      for (const rv of RIVERS) {
        if (rv.n !== lb.n) continue;
        for (const p of rv.c) {
          const d = (p[0] - lb.at[0]) ** 2 + (p[1] - lb.at[1]) ** 2;
          if (d < bd) { bd = d; best = p; }
        }
      }
      if (!best) continue;
      const icon = L.divIcon({ className: 'river-anchor', html: '', iconSize: [0, 0] });
      const m = L.marker(best, { pane: 'tenSong', icon, interactive: false, keyboard: false }).addTo(map);
      const span = el('span', 'river-label' + (lb.big ? ' big' : ''), TX(lb.t));
      m.getElement().appendChild(span);
      riverSpans.push([span, lb.t]);
    }
    attrRivers = T('map.rivers', 'Sông: Natural Earth');
    map.attributionControl.addAttribution(attrRivers);
  };

  // khung thông tin khi bấm vào một địa danh: dựng lúc mở để luôn đúng ngôn ngữ đang chọn
  const placePopup = (id) => {
    const p = PLACES[id];
    const tr = (I.pack.places && I.pack.places[id]) || [];
    const pop = el('div');
    pop.appendChild(el('b', null, p.name));
    const desc = tr[0] != null ? tr[0] : p.vi;
    if (desc) pop.appendChild(document.createTextNode(` · ${desc}`));
    pop.appendChild(el('br'));
    const today = tr[1] != null ? tr[1] : p.today;
    pop.appendChild(document.createTextNode(T('map.today', 'Nay: {x}', { x: today }) + (p.approx ? T('map.approx', ' (ước đoán)') : '')));
    const note = tr[2] != null ? tr[2] : p.note;
    if (note) { pop.appendChild(el('br')); pop.appendChild(el('span', null, note)); }
    return pop;
  };

  const reliefAttribution = () => {
    const gibs = '<a href="https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api"' +
      (topLevel ? ' target="_blank" rel="noopener"' : '') + '>GIBS</a>';
    return I.esc(T('map.relief', 'Nền: NASA Blue Marble qua')) + ' ' + gibs;
  };

  if (mapEl && window.L) {
    map = L.map(mapEl, {
      center: [26.2, 83.4],
      zoom: 7,
      minZoom: 5,
      maxZoom: 10,
      scrollWheelZoom: false,
      // trên điện thoại: một ngón cuộn trang, hai ngón kéo/phóng bản đồ (khỏi bị "kẹt" trong bản đồ)
      dragging: !L.Browser.mobile,
      zoomSnap: 0.25,
      maxBounds: [[17, 70], [33, 95]],
      attributionControl: true
    });
    // Nền: ảnh NASA Blue Marble có bóng địa hình, qua dịch vụ GIBS — phạm vi công cộng, không cần khóa.
    // Ảnh gốc chỉ tới mức phóng 8; mức 9–10 là phóng to ảnh mức 8.
    // Thử tải một ô ảnh trước: nơi chặn ảnh từ trang khác (ví dụ trang xem thử trên claude.ai) thì không thêm lớp này,
    // bản đồ chỉ còn sông vẽ mực trên giấy.
    const RELIEF = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg';
    mapEl.classList.add('no-relief');
    const probe = new Image();
    probe.onload = () => {
      mapEl.classList.remove('no-relief');
      L.tileLayer(RELIEF, { maxNativeZoom: 8, maxZoom: 10 }).addTo(map);
      attrRelief = reliefAttribution();
      map.attributionControl.addAttribution(attrRelief);
    };
    probe.src = RELIEF.replace('{z}', '7').replace('{y}', '54').replace('{x}', '93');
    drawRivers();
    // cuộn chuột để phóng to chỉ khi đã bấm vào bản đồ (tránh "kẹt" khi cuộn trang)
    map.on('click', () => map.scrollWheelZoom.enable());
    map.on('mouseout', () => map.scrollWheelZoom.disable());

    for (const r of window.REGIONS) {
      L.marker([r.lat, r.lng], {
        interactive: false, keyboard: false,
        icon: L.divIcon({ className: 'region', html: '', iconSize: [0, 0] })
      }).addTo(map).getElement().appendChild(el('span', 'region-label', r.name));
    }

    for (const [id, p] of Object.entries(PLACES)) {
      if (p.lat == null) continue;
      const m = L.marker([p.lat, p.lng], {
        title: p.name, keyboard: false, riseOnHover: true,
        icon: L.divIcon({ className: 'pin' + (p.approx ? ' approx' : ''), html: '<i></i>', iconSize: [26, 26] })
      }).addTo(map);
      m.bindPopup(() => placePopup(id), { maxWidth: 260 });
      markers[id] = m;
    }
  }

  // các điểm sát nhau (Lumbinī–Kapilavatthu, Kusinārā–Pāvā…) đặt nhãn về hai phía cho khỏi đè
  const LABEL_OFFSET = { right: [10, 0], left: [-10, 0], top: [0, -10], bottom: [0, 10] };
  const setLabel = (id, on) => {
    const m = markers[id];
    if (!m) return;
    const dir = PLACES[id].dir || 'right';
    m.unbindTooltip();
    // truyền phần tử DOM (không truyền chuỗi) để Leaflet không dùng innerHTML
    m.bindTooltip(el('span', null, PLACES[id].name), {
      permanent: on, direction: dir, offset: LABEL_OFFSET[dir],
      className: 'pin-label' + (on ? '' : ' off')
    });
  };

  const placeName = (id) => {
    const p = PLACES[id];
    if (!p) return id;
    return p.lat == null ? TX(p.name) + T('map.unknown', ' (chưa xác định vị trí)') : p.name;
  };

  const yearLabel = (y) => T('bce', '{y} TCN', { y: y.bce });

  const yearAge = (y) => {
    if (y.council) return T('y.council', 'Khoảng ba tháng sau khi Đức Phật nhập Niết-bàn');
    const parts = [T('y.age', '{n} tuổi', { n: y.age })];
    if (y.vassa) parts.push(T('y.since', 'năm thứ {n} sau thành đạo', { n: y.vassa.n }));
    return parts.join(' · ');
  };

  const yearTag = (y) => {
    if (y.council) return T('tag.council', 'Kết tập lần thứ nhất');
    if (y.age === 0) return T('tag.birth', 'Năm Đản sinh');
    if (y.age === 29) return T('tag.renounce', 'Năm xuất gia');
    if (y.age === 35) return T('tag.awaken', 'Năm thành đạo');
    if (y.age === 80) return T('tag.nibbana', 'Năm nhập Niết-bàn');
    return '';
  };

  // chữ của một sự kiện / mục theo ngôn ngữ đang chọn: [tên, nội dung]; {q:mã} thành câu trích kinh của đúng tiếng đó
  const evText = (dict, item) => {
    const tr = I.pack[dict] && I.pack[dict][item.key];
    return tr ? [tr[0], I.fill(tr[1])] : [item.t, item.d];
  };

  const renderPanel = (y) => {
    $('#yp-year').textContent = yearLabel(y);
    $('#yp-age').textContent = yearAge(y);
    $('#yp-tag').textContent = yearTag(y);
    const body = $('#yp-body');
    body.textContent = '';

    if (y.vassa) {
      const v = el('p', 'yp-vassa');
      v.appendChild(el('b', null, T('y.vassa', 'Mùa an cư thứ {n}: ', { n: y.vassa.n })));
      v.appendChild(document.createTextNode(TX(y.vassa.where)));
      const p = PLACES[y.vassa.place];
      if (p && p.lat == null && y.vassa.place !== 'tavatimsa') v.appendChild(document.createTextNode(T('map.unknown', ' (chưa xác định vị trí)')));
      const s = el('span', 'srcs');
      s.appendChild(sourceChip(y.vassa.n === 45
        ? { k: 'kinh', t: 'Kinh Đại Bát Niết-bàn · DN 16', u: 'dn16' }
        : { k: 'cg', t: 'Chú giải Phật sử' }));
      v.appendChild(s);
      body.appendChild(v);
    }

    if (y.events.length) {
      const ol = el('ol', 'ev');
      for (const ev of y.events) {
        const [title, text] = evText('ev', ev);
        const li = el('li');
        li.appendChild(el('h4', null, title));
        const where = (ev.places || []).map(placeName);
        if (where.length) li.appendChild(el('p', 'where', T('y.where', 'Nơi: ') + where.join(' · ')));
        li.appendChild(el('p', null, text));
        const s = el('div', 'srcs');
        for (const src of ev.src) s.appendChild(sourceChip(src));
        li.appendChild(s);
        ol.appendChild(li);
      }
      body.appendChild(ol);
    } else {
      body.appendChild(el('p', 'yp-empty', y.vassa
        ? T('y.emptyVassa', 'Ngoài nơi an cư, kinh và chú giải không ghi lại sự kiện riêng cho năm này.')
        : T('y.empty', 'Kinh và chú giải không ghi lại sự kiện riêng cho năm này.')));
    }

    // Chuyện không rõ năm: gấp lại, bấm mới mở
    for (const p of y.periods) {
      const box = el('details', 'yp-unk');
      const ptitle = (I.pack.per && I.pack.per[p.key]) || p.title;
      box.appendChild(el('summary', null, T('y.undated', 'Không rõ năm cụ thể: {t} ({n})', { t: ptitle, n: p.items.length })));
      body.appendChild(box);
      const ol = el('ol', 'ev');
      for (const it of p.items) {
        const [title, text] = evText('pi', it);
        const li = el('li');
        li.appendChild(el('h4', null, title));
        li.appendChild(el('p', null, text));
        const s = el('div', 'srcs');
        for (const src of it.src) s.appendChild(sourceChip(src));
        li.appendChild(s);
        ol.appendChild(li);
      }
      box.appendChild(ol);
    }
    body.scrollTop = 0;
  };

  const updateMap = (y) => {
    if (!map) return;
    const active = new Set();
    for (const ev of y.events) for (const id of ev.places || []) active.add(id);
    for (const p of y.periods) for (const id of p.places || []) active.add(id);
    if (y.vassa) active.add(y.vassa.place);
    const r = TL.routes[y.index];
    if (r) for (const id of r) active.add(id);

    const pts = [];
    for (const [id, m] of Object.entries(markers)) {
      const on = active.has(id);
      const node = m.getElement();
      if (node) node.classList.toggle('on', on);
      m.setZIndexOffset(on ? 1000 : 0);
      setLabel(id, on);
      if (on) pts.push(m.getLatLng());
    }

    if (route) { route.remove(); route = null; }
    if (r) {
      route = L.polyline(r.map((id) => [PLACES[id].lat, PLACES[id].lng]), {
        color: '#14301F', weight: 2, opacity: 0.8, dashArray: '2 7', lineCap: 'round', interactive: false
      }).addTo(map);
    }

    if (pts.length) {
      const b = L.latLngBounds(pts);
      // nhãn phần lớn nằm bên phải điểm nên chừa lề phải rộng hơn; màn nhỏ thì lề hẹp lại
      const sm = smallScreen.matches;
      const opts = { paddingTopLeft: sm ? [40, 36] : [70, 50], paddingBottomRight: sm ? [80, 36] : [120, 50], maxZoom: 7.5 };
      if (reduceMotion) map.fitBounds(b, opts);
      else map.flyToBounds(b, Object.assign({ duration: 0.9 }, opts));
    }
  };

  const marksBox = document.getElementById('tl-marks');
  const markEls = [];
  const MARKS = [
    { index: 0, k: 'mk.birth', label: 'Đản sinh', cls: 'edge-l' },
    { index: 16, k: 'mk.marriage', label: 'Thành hôn', cls: 'hide-sm' },
    { index: 29, k: 'mk.renounce', label: 'Xuất gia' },
    { index: 35, k: 'mk.awaken', label: 'Thành đạo' },
    { index: 80, k: 'mk.end', label: 'Niết-bàn · Kết tập', cls: 'edge-r' }
  ];
  if (marksBox && TL) {
    const max = TL.years.length - 1;
    MARKS.forEach((mk, i) => {
      const b = el('button', 'tl-mark ' + (mk.cls || ''), T(mk.k, mk.label));
      b.type = 'button';
      b.tabIndex = -1;
      b.style.left = (mk.index / max * 100) + '%';
      if (i % 2 === 1) b.classList.add('low');
      b.addEventListener('click', () => go(mk.index));
      marksBox.appendChild(b);
      markEls.push({ b, index: mk.index, mk });
    });
  }

  let current = -1;
  const go = (i) => {
    if (!TL) return;
    i = Math.max(0, Math.min(TL.years.length - 1, i));
    if (String(range.value) !== String(i)) range.value = i;
    const pct = (i / (TL.years.length - 1)) * 100;
    range.style.setProperty('--pct', pct + '%');
    if (i === current) return;
    current = i;
    const y = TL.years[i];
    range.setAttribute('aria-valuetext', `${yearLabel(y)}, ${yearAge(y)}`);
    if (tlNow) {
      // dòng năm ngay trên thanh trượt (chỉ hiện trên màn nhỏ, nơi khung chi tiết nằm dưới)
      tlNow.textContent = '';
      tlNow.appendChild(el('b', null, yearLabel(y)));
      tlNow.appendChild(el('span', null, yearAge(y)));
      const tag = yearTag(y);
      if (tag) tlNow.appendChild(el('span', 'tl-now-tag', tag));
    }
    for (const m of markEls) m.b.classList.toggle('is-on', m.index === i || (m.index === 80 && i === 81));
    renderPanel(y);
    updateMap(y);
  };

  if (range && TL) {
    let raf = 0;
    range.addEventListener('input', () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => go(Number(range.value)));
    });
    for (const b of document.querySelectorAll('.tl-step')) {
      b.addEventListener('click', () => go(current + Number(b.dataset.step)));
    }
    go(0);
  }

  // ===========================================================================
  // III. BĂNG CHUYỀN — cuộn ngang gốc (scroll-snap), vuốt tay mượt trên điện thoại
  // ===========================================================================
  const track = document.getElementById('car-track');
  const dotsBox = document.getElementById('car-dots');
  const pauseBtn = document.getElementById('car-pause');
  const carousel = $('.carousel');
  const scroller = $('.car-viewport');
  const FACTS = window.FACTS || [];
  const cards = [];
  const dots = [];
  let idx = 0;
  let userPaused = reduceMotion;
  let hovering = false;
  let focusedIn = false;
  let touching = false;
  let visible = false;
  let timer = 0;
  let touchTimer = 0;
  const DELAY = 6000;

  const anyOpen = () => cards.some((c) => c.open);

  const setOpen = (c, open) => {
    c.open = open;
    c.btn.setAttribute('aria-expanded', String(open));
    c.btnText.textContent = open ? T('m.less', 'Thu gọn') : T('m.more', 'Xem nguồn');
    c.more.classList.toggle('open', open);
    schedule();
  };

  const markActive = (i) => {
    if (i === idx && dots[i] && dots[i].getAttribute('aria-current') === 'true') return;
    const prev = cards[idx];
    idx = i;
    if (prev && prev !== cards[idx] && prev.open) setOpen(prev, false);
    dots.forEach((d, k) => {
      if (k === idx) d.setAttribute('aria-current', 'true');
      else d.removeAttribute('aria-current');
    });
    schedule();
  };

  const goTo = (i) => {
    if (!cards.length) return;
    const n = (i + cards.length) % cards.length;
    scroller.scrollTo({ left: cards[n].li.offsetLeft - cards[0].li.offsetLeft, behavior: reduceMotion ? 'auto' : 'smooth' });
    markActive(n);
  };

  const schedule = () => {
    clearTimeout(timer);
    const stop = userPaused || hovering || focusedIn || touching || !visible || anyOpen() || document.hidden;
    if (pauseBtn) {
      pauseBtn.textContent = userPaused ? T('m.play', 'Tự chạy') : T('m.pause', 'Tạm dừng');
      pauseBtn.setAttribute('aria-pressed', String(userPaused));
    }
    if (!stop) timer = setTimeout(() => goTo(idx + 1), DELAY);
  };

  // dựng (hoặc dựng lại khi đổi ngôn ngữ) toàn bộ thẻ và chấm chọn thẻ
  const buildCards = () => {
    track.textContent = '';
    dotsBox.textContent = '';
    cards.length = 0;
    dots.length = 0;
    const tr = I.pack.facts || [];
    FACTS.forEach((f0, k) => {
      const f = tr[k] ? { text: tr[k].text, more: tr[k].more.map((m) => I.fill(m)), src: f0.src } : f0;
      const li = el('li', 'card');
      li.setAttribute('role', 'group');
      li.setAttribute('aria-roledescription', T('m.card', 'thẻ'));
      li.setAttribute('aria-label', `${k + 1} / ${FACTS.length}`);
      li.appendChild(el('p', 'card-num', String(k + 1).padStart(2, '0')));
      li.appendChild(el('p', 'card-text', f.text));

      const btn = el('button', 'card-more-btn');
      btn.type = 'button';
      const btnText = el('span', null, T('m.more', 'Xem nguồn'));
      btn.appendChild(btnText);
      btn.appendChild(el('span', 'chev', '⌄'));
      btn.setAttribute('aria-expanded', 'false');
      const moreId = `the-${k + 1}-nguon`;
      btn.setAttribute('aria-controls', moreId);
      li.appendChild(btn);

      const more = el('div', 'card-more');
      more.id = moreId;
      const wrap = el('div');
      const inner = el('div', 'card-more-inner');
      for (const para of f.more) inner.appendChild(el('p', null, para));
      const s = el('div', 'srcs');
      for (const src of f.src) {
        const kind = src.k || (src.u ? (src.u.startsWith('pli-tv') ? 'luat' : 'kinh') : 'khac');
        s.appendChild(sourceChip(Object.assign({}, src, { k: kind })));
      }
      inner.appendChild(s);
      wrap.appendChild(inner);
      more.appendChild(wrap);
      li.appendChild(more);
      track.appendChild(li);

      const c = { li, btn, btnText, more, open: false };
      btn.addEventListener('click', () => setOpen(c, !c.open));
      cards.push(c);

      const d = el('button', 'car-dot');
      d.type = 'button';
      d.setAttribute('aria-label', T('m.dot', 'Thẻ {n}', { n: k + 1 }));
      d.addEventListener('click', () => goTo(k));
      dotsBox.appendChild(d);
      dots.push(d);
    });
  };

  if (track && scroller && FACTS.length) {
    buildCards();

    // thẻ đang xem = thẻ gần vị trí cuộn nhất (cả khi người xem tự vuốt)
    let scrollRaf = 0;
    scroller.addEventListener('scroll', () => {
      cancelAnimationFrame(scrollRaf);
      scrollRaf = requestAnimationFrame(() => {
        const w = scroller.clientWidth || 1;
        const i = Math.max(0, Math.min(cards.length - 1, Math.round(scroller.scrollLeft / w)));
        if (i !== idx) markActive(i);
      });
    }, { passive: true });

    $('.car-prev').addEventListener('click', () => goTo(idx - 1));
    $('.car-next').addEventListener('click', () => goTo(idx + 1));
    pauseBtn.addEventListener('click', () => { userPaused = !userPaused; schedule(); });
    carousel.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovering = true; schedule(); } });
    carousel.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hovering = false; schedule(); } });
    // đang chạm/vuốt thì dừng tự chạy, buông tay 4 giây sau mới chạy lại
    scroller.addEventListener('touchstart', () => { touching = true; clearTimeout(touchTimer); schedule(); }, { passive: true });
    scroller.addEventListener('touchend', () => {
      clearTimeout(touchTimer);
      touchTimer = setTimeout(() => { touching = false; schedule(); }, 4000);
    }, { passive: true });
    carousel.addEventListener('focusin', (e) => {
      // chỉ tính là "đang dùng bàn phím" khi khung viền focus hiện ra
      if (e.target.matches && e.target.matches(':focus-visible')) { focusedIn = true; schedule(); }
    });
    carousel.addEventListener('focusout', (e) => { if (!carousel.contains(e.relatedTarget)) { focusedIn = false; schedule(); } });
    carousel.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(idx - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(idx + 1); }
    });
    document.addEventListener('visibilitychange', schedule);

    new IntersectionObserver((entries) => {
      visible = entries.some((en) => en.isIntersecting);
      schedule();
    }, { threshold: 0.35 }).observe(carousel);

    markActive(0);
  }

  // ===========================================================================
  // IV. CHỮ DƯỚI NƯỚC
  // ===========================================================================
  const turb = document.getElementById('duoi-nuoc-song');
  const drift = document.getElementById('duoi-nuoc-troi');
  const disp = document.getElementById('duoi-nuoc-lech');
  const marksSec = document.getElementById('tam-phap-an');
  if (turb && drift && disp && marksSec && !reduceMotion) {
    let on = false, req = 0, odd = false;
    const t0 = performance.now();
    const tick = (now) => {
      // 30 lần/giây là đủ mượt cho mặt nước, đỡ nặng cho điện thoại
      odd = !odd;
      if (odd) {
        const t = (now - t0) / 1000;
        // sóng co giãn + trôi qua lại: chữ lăn tăn như nhìn qua mặt nước
        const fx = 0.009 + 0.002 * Math.sin(t * 1.1);
        const fy = 0.032 + 0.008 * Math.sin(t * 1.6 + 1.3);
        turb.setAttribute('baseFrequency', `${fx.toFixed(4)} ${fy.toFixed(4)}`);
        drift.setAttribute('dx', (Math.sin(t * 1.3) * 10).toFixed(2));
        drift.setAttribute('dy', (Math.cos(t * 0.9) * 5).toFixed(2));
        disp.setAttribute('scale', (16 + 5 * Math.sin(t * 2.1)).toFixed(2));
      }
      if (on) req = requestAnimationFrame(tick);
    };
    new IntersectionObserver((entries) => {
      const vis = entries.some((en) => en.isIntersecting);
      if (vis && !on) { on = true; req = requestAnimationFrame(tick); }
      if (!vis) { on = false; cancelAnimationFrame(req); }
    }).observe(marksSec);
  }

  // ===========================================================================
  // Đổi ngôn ngữ: ô chọn ở góc trái thanh điều hướng
  // ===========================================================================
  const langSel = document.getElementById('lang-select');
  if (langSel) {
    for (const [code, name] of I.langs) {
      const o = el('option', null, name);
      o.value = code;
      o.lang = code;
      langSel.appendChild(o);
    }
    langSel.value = I.lang;
    langSel.addEventListener('change', () => {
      I.use(langSel.value).catch((e) => { console.error(e); langSel.value = I.lang; });
    });
  }
  I.onChange(() => {
    if (langSel) langSel.value = I.lang;
    for (const a of document.querySelectorAll('a[href^="http"]')) external(a);
    for (const m of markEls) m.b.textContent = T(m.mk.k, m.mk.label);
    for (const [span, vi] of riverSpans) span.textContent = TX(vi);
    if (map) {
      const ac = map.attributionControl;
      ac.removeAttribution(attrRivers);
      attrRivers = T('map.rivers', 'Sông: Natural Earth');
      ac.addAttribution(attrRivers);
      if (attrRelief) { ac.removeAttribution(attrRelief); attrRelief = reliefAttribution(); ac.addAttribution(attrRelief); }
      map.closePopup();
    }
    if (TL && range) { const i = current; current = -1; go(i); }
    if (track && scroller && FACTS.length) {
      buildCards();
      scroller.scrollLeft = 0;
      idx = 0;
      markActive(0);
    }
  });
  // ngôn ngữ đã chọn ở lần xem trước
  if (I.stored !== 'vi') I.use(I.stored).catch((e) => console.error(e));

  // ===========================================================================
  // Mặt nước nền: js/lake.js chép nguyên từ dự án EB, bộ màu be
  // ===========================================================================
  if (typeof window.startLake === 'function') window.startLake('be');
})();
