'use strict';
/*
 * Địa danh thời Đức Phật, toạ độ theo địa điểm khảo cổ / địa danh hiện nay.
 * approx: true  -> vị trí còn tranh cãi hoặc chỉ ước đoán, bản đồ ghi rõ "ước đoán".
 * Không có lat/lng -> chưa xác định được vị trí, chỉ nêu tên trong danh sách sự kiện.
 */
window.PLACES = {
  lumbini:      { name: 'Lumbinī', vi: 'vườn Lâm-tỳ-ni', today: 'Rupandehi, Nepal', lat: 27.4833, lng: 83.2763,
                  note: 'Trụ đá vua Asoka (khoảng 249 TCN) khắc: "Đức Phật, bậc hiền triết dòng Sakya, sinh ra ở đây".' },
  kapilavatthu: { name: 'Kapilavatthu', vi: 'thành Ca-tỳ-la-vệ', today: 'Tilaurakot, Nepal', lat: 27.5745, lng: 83.0530, dir: "left", approx: true,
                  note: 'Còn tranh cãi giữa Tilaurakot (Nepal) và Piprahwa (Ấn Độ).' },
  uruvela:      { name: 'Uruvelā', vi: 'Ưu-lâu-tần-loa (Bồ-đề Đạo Tràng)', today: 'Bodh Gayā, Bihar', lat: 24.6961, lng: 84.9913 },
  isipatana:    { name: 'Isipatana', vi: 'vườn Nai (Lộc Uyển)', today: 'Sarnath, gần Varanasi', lat: 25.3811, lng: 83.0247 },
  gayasisa:     { name: 'Gayāsīsa', vi: 'núi Tượng Đầu', today: 'đồi Brahmayoni, Gaya', lat: 24.7720, lng: 84.9790, dir: "left", approx: true },
  rajagaha:     { name: 'Rājagaha', vi: 'thành Vương Xá', today: 'Rajgir, Bihar', lat: 25.0262, lng: 85.4167 },
  savatthi:     { name: 'Sāvatthī', vi: 'thành Xá-vệ', today: 'Saheth-Maheth, Uttar Pradesh', lat: 27.5168, lng: 82.0503 },
  vesali:       { name: 'Vesālī', vi: 'thành Tỳ-xá-ly', today: 'Vaishali, Bihar', lat: 25.9893, lng: 85.1297 },
  kosambi:      { name: 'Kosambī', vi: 'thành Kiều-thưởng-di', today: 'Kaushambi, Uttar Pradesh', lat: 25.3394, lng: 81.3903 },
  kusinara:     { name: 'Kusinārā', vi: 'Câu-thi-na', today: 'Kushinagar, Uttar Pradesh', lat: 26.7411, lng: 83.8885, dir: "left" },
  makutabandhana: { name: 'Makuṭabandhana', vi: 'nơi trà-tỳ', today: 'tháp Ramabhar, Kushinagar', lat: 26.7372, lng: 83.9035, dir: "top" },
  pava:         { name: 'Pāvā', vi: 'Ba-ba', today: 'có thể là Fazilnagar, Uttar Pradesh', lat: 26.6900, lng: 83.9800, approx: true },
  nalanda:      { name: 'Nāḷandā', vi: 'Na-lan-đà', today: 'Nalanda, Bihar', lat: 25.1358, lng: 85.4438, dir: "top" },
  nalaka:       { name: 'Nālaka', vi: 'làng của Sāriputta', today: 'gần Nalanda, Bihar', lat: 25.1150, lng: 85.4300, dir: "left", approx: true },
  pataligama:   { name: 'Pāṭaligāma', vi: 'về sau là Pāṭaliputta', today: 'Patna, Bihar', lat: 25.6110, lng: 85.1440 },
  sankassa:     { name: 'Saṅkassa', vi: 'Tăng-già-thi', today: 'Sankisa, Uttar Pradesh', lat: 27.3315, lng: 79.2705 },
  bhesakala:    { name: 'Suṃsumāragira', vi: 'rừng Bhesakaḷā, xứ Bhagga', today: 'có thể là vùng Chunar, Uttar Pradesh', lat: 25.1240, lng: 82.8800, approx: true },
  beluva:       { name: 'Beluva', vi: 'làng nhỏ gần Vesālī', today: 'gần Vaishali, Bihar', lat: 25.9500, lng: 85.0900, dir: "left", approx: true },

  // chưa xác định được vị trí
  makula:     { name: 'núi Makula', vi: 'núi Makula' },
  tavatimsa:  { name: 'Tāvatiṃsa', vi: 'cõi trời Ba mươi ba (không thuộc cõi người)' },
  parileyya:  { name: 'Pārileyyaka', vi: 'khu rừng Pārileyyaka' },
  nala:       { name: 'Nāḷā', vi: 'làng bà-la-môn Nāḷā (xứ Magadha)' },
  veranja:    { name: 'Verañjā', vi: 'thị trấn Verañjā' },
  caliya:     { name: 'núi Cāliya', vi: 'núi Cāliya' },
  alavi:      { name: 'Āḷavī', vi: 'Khoáng Dã' },
  anupiya:    { name: 'Anupiyā', vi: 'thị trấn của người Malla' },
  bhoganagara:{ name: 'Bhoganagara', vi: 'thị trấn Bhoga' },
  ukkacela:   { name: 'Ukkacelā', vi: 'làng bên sông Hằng, xứ Vajji' }
};

// Tên các xứ (mahājanapada) — chỉ là nhãn đặt ở vùng trung tâm, không vẽ biên giới vì biên giới thời đó không xác định được.
window.REGIONS = [
  { name: 'Sakka', vi: 'Sakya', lat: 27.80, lng: 82.78 },
  { name: 'Koliya', vi: 'Koliya', lat: 27.30, lng: 83.62 },
  { name: 'Kosala', vi: 'Kiều-tát-la', lat: 26.95, lng: 81.95 },
  { name: 'Malla', vi: 'Mạt-la', lat: 26.55, lng: 84.25 },
  { name: 'Vajji', vi: 'Bạt-kỳ', lat: 26.30, lng: 85.55 },
  { name: 'Magadha', vi: 'Ma-kiệt-đà', lat: 24.75, lng: 85.75 },
  { name: 'Kāsi', vi: 'Ca-thi', lat: 25.55, lng: 82.75 },
  { name: 'Vaṃsa', vi: 'Bạt-sa', lat: 25.55, lng: 81.30 },
  { name: 'Aṅga', vi: 'Ương-già', lat: 25.05, lng: 86.95 }
];
