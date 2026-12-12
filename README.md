# Pali · Kinh tạng Pali

Trang web tĩnh giới thiệu lời dạy nguyên thủy của Đức Phật theo Kinh tạng Pali (Theravāda):

- **Hành trình của Đức Thế Tôn**: bản đồ Bắc Ấn có sông ngòi và thanh thời gian, mỗi nấc một năm. Mỗi sự kiện ghi rõ nguồn: kinh, luật, chú giải hay ước tính.
- **Những điều thường bị hiểu nhầm**: các thẻ có trích dẫn kinh.
- **Tam Pháp Ấn**: tên các ấn viết bằng chữ Brāhmī.
- **Thư viện**: mục lục toàn bộ kinh theo ngôn ngữ. Mỗi bài mở bản dịch chính thức trên SuttaCentral.
- Đổi ngôn ngữ: Tiếng Việt, English, Deutsch.

**Nguyên tắc:** không tự dịch lời kinh. Mọi câu trích là nguyên văn bản dịch đã in của đúng ngôn ngữ đó.

## Chạy trên máy

Trang là HTML/CSS/JS thuần, không cần build:

```
node tools/serve.js
```

Sau đó mở http://localhost:4173.

Các script trong `tools/` dựng `data/library.json` và `data/i18n/quotes.js` từ kinh văn của SuttaCentral. Chúng cần các thư mục kinh đã tải (`1_pali_goc`, `2_tieng_anh_sujato`, …), các thư mục này không có trong kho. Có thể tải lại từ [bilara-data](https://github.com/suttacentral/bilara-data) và [sc-data](https://github.com/suttacentral/sc-data).

## Nguồn và giấy phép

- Mã: MIT (`LICENSE`).
- Lời văn của dự án: CC BY 4.0 (`LICENSE-CONTENT.md`).
- Kinh văn: [SuttaCentral](https://suttacentral.net). Bản Pali Mahāsaṅgīti; bản Anh của Bhikkhu Sujato; bản Việt của HT. Thích Minh Châu và Tỳ khưu Indacanda; bản Đức của Sabbamitta.
- Bản đồ: [Leaflet](https://leafletjs.com) (BSD-2), tải từ jsDelivr.
- Sông ngòi: [Natural Earth](https://www.naturalearthdata.com) (phạm vi công cộng).
- Nền địa hình: NASA Blue Marble qua GIBS.
- Chữ mở đầu hiện lên: hiệu ứng fadeInUp chép từ [Animate.css](https://github.com/animate-css/animate.css) 4.1.1 (MIT, © Daniel Eden).
- Nhiễu simplex: webgl-noise (MIT).
- Phông chữ: EB Garamond và Noto Sans Brahmi (OFL).

---

**English:** A static site about the early Buddhist teachings of the Pali Canon:
- an interactive timeline of the Buddha's life on a map;
- cards correcting common misconceptions;
- the three characteristics, written in Brāhmī script;
- a library index linking to the official translations on SuttaCentral.

All sutta quotations are verbatim published translations, never machine or self-translated.

Code: MIT. Project text: CC BY 4.0.
