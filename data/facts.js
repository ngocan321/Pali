'use strict';
/*
 * Những điều thường bị hiểu nhầm.
 * text  = câu ngắn hiện trên thẻ (giữ đúng lời của chủ trang)
 * more  = phần giải thích, chỉ hiện khi bấm "Xem nguồn"
 * src   = nguồn; u là mã bài trên SuttaCentral
 */
window.FACTS = [
  {
    text: 'Phật giáo không dạy cầu nguyện để giàu sang, cầu xin sự hạnh phúc.',
    more: [
      'Kinh Khả lạc (AN 5.43): sống lâu, sắc đẹp, an vui, danh tiếng và được sinh cõi trời là năm điều người đời mong muốn. Đức Phật dạy: “Này Gia chủ, năm pháp khả lạc, khả hỷ, khả ý khó tìm được ở đời này, Ta tuyên bố không phải do nhân cầu xin, không phải do nhân ước vọng mà có được.”',
      'Kinh Pacchābhūmaka (SN 42.6): ném một tảng đá xuống hồ sâu, dù cả đám đông cầu khẩn, chấp tay đi cùng khắp và nói: “Hãy đứng lên, tảng đá lớn! Hãy nổi lên, tảng đá lớn!”, tảng đá vẫn chìm. Người làm ác cũng vậy, lời cầu khấn không đưa họ lên cõi lành.',
      'Đức Phật có dạy người tại gia cách làm ra và giữ gìn của cải (AN 8.54): siêng năng, biết bảo vệ tài sản, gần bạn tốt, chi tiêu cân bằng. Không có điều nào là cầu khấn.'
    ],
    src: [
      { t: 'Kinh Khả lạc · AN 5.43', u: 'an5.43' },
      { t: 'Kinh Pacchābhūmaka · SN 42.6', u: 'sn42.6' },
      { t: 'Kinh Dīghajāṇu · AN 8.54', u: 'an8.54' }
    ]
  },
  {
    text: 'Phật giáo không có một đấng tối cao duy nhất sáng thế ra tất cả mọi thứ.',
    more: [
      'Kinh Phạm Võng (DN 1): sau một thời kỳ thế giới hoại, có một vị sinh ra đầu tiên ở cõi Phạm thiên. Khi các chúng sinh khác xuất hiện sau, vị ấy nghĩ: “Những loài hữu tình ấy do chính ta sanh ra.” Các chúng sinh kia thì nghĩ: “Chúng ta do vị Phạm thiên này hóa sanh. Vì sao vậy? Vì ta đã thấy vị này sanh trước ở đây rồi. Còn chúng ta thì sanh sau.” Đức Phật chỉ ra đây là một tà kiến.',
      'Kinh Sở y xứ (AN 3.61): Đức Phật bác bỏ quan điểm: “Phàm có cảm giác gì về con người này lãnh thọ lạc, khổ hay không khổ, không lạc, tất cả đều do nhân một tạo hóa tạo ra.” Ngài dạy: “…với những ai trở lại dựa vào vị tạo hóa tạo ra là lý do kiên thực, với những người ấy sẽ không có ước muốn, không có tinh tấn, không có ‘Ðây là việc phải làm’, hay ‘Ðây là việc không nên làm’.”',
      'Kinh Kevaddha (DN 11): một vị tỳ-kheo hỏi Đại Phạm thiên một câu về sự chấm dứt của bốn đại. Đại Phạm thiên không trả lời được, kéo vị ấy ra chỗ riêng và khuyên nên về hỏi Đức Phật.'
    ],
    src: [
      { t: 'Kinh Phạm Võng · DN 1', u: 'dn1' },
      { t: 'Kinh Sở y xứ · AN 3.61', u: 'an3.61' },
      { t: 'Kinh Kevaddha · DN 11', u: 'dn11' }
    ]
  },
  {
    text: 'Những thứ gì Phật giáo dạy là thoát khỏi khổ đau trần thế và đạt đến hạnh phúc thật sự.',
    more: [
      'Kinh Ví dụ con rắn (MN 22): “Chư Tỷ-kheo, xưa cũng như nay, Ta chỉ nói lên sự khổ và sự diệt khổ.”',
      'Bài pháp đầu tiên, Kinh Chuyển Pháp Luân (SN 56.11), là Bốn Sự Thật: khổ, nguyên nhân của khổ, sự chấm dứt khổ, và con đường đưa đến chấm dứt khổ.',
      'Kinh Māgandiya (MN 75): “Không bệnh, lợi tối thắng, Niết-bàn, lạc tối thắng.” Câu nibbānaṃ paramaṃ sukhaṃ cũng có trong Pháp Cú 203–204.'
    ],
    src: [
      { t: 'Kinh Ví dụ con rắn · MN 22', u: 'mn22' },
      { t: 'Kinh Chuyển Pháp Luân · SN 56.11', u: 'sn56.11' },
      { t: 'Kinh Māgandiya · MN 75', u: 'mn75' },
      { t: 'Pháp Cú 203–204 (Pali)', u: 'dhp197-208' }
    ]
  },
  {
    text: 'Không phải cứ có thần thông mới là Thánh. Không ai biết được người đối diện mình có phải là Thánh hay không trừ Đức Phật. Quỷ dữ và tà ma cũng có thần thông, hãy nhớ rằng là như vậy.',
    more: [
      'Kinh Migasālā (AN 6.44), lặp lại ở AN 10.75: “Do vậy, này Ananda, chớ có làm người đo lường các hạng người. Chớ có lấy sự đo lường của các hạng người. Này Ananda, tự đào hố cho mình là người đi lấy sự đo lường của các hạng người. Chỉ có Ta, này Ananda, mới có thể lấy sự đo lường của các hạng người này hay là người như Ta.”',
      'Devadatta có thần thông. Ông từng hóa thành một cậu bé quấn rắn ngồi trong lòng thái tử Ajātasattu để lấy lòng thái tử, rồi về sau mưu hại Đức Phật và chia rẽ Tăng đoàn (Luật tạng, Tiểu phẩm, chương 7).',
      'Kinh Kevaddha (DN 11): Đức Phật không tán thành dùng thần thông để thu phục người, vì người không tin sẽ bảo đó chỉ là một thứ bùa chú. Phép lạ Ngài đề cao là phép lạ của sự giáo hóa.',
      'Tương ưng Ma (SN 4): Ma vương nhiều lần biến thành voi chúa, rắn lớn, người nông dân… để quấy nhiễu Đức Phật và chư tăng.'
    ],
    src: [
      { t: 'Kinh Migasālā · AN 6.44', u: 'an6.44' },
      { t: 'AN 10.75', u: 'an10.75' },
      { t: 'Luật tạng · Tiểu phẩm, chương 7', u: 'pli-tv-kd17' },
      { t: 'Kinh Kevaddha · DN 11', u: 'dn11' },
      { t: 'Tương ưng Ma · SN 4', u: 'sn4.1' }
    ]
  },
  {
    text: 'Thân Đức Phật có thể không như những gì ta hình dung thời hiện đại (và cả trung đại). Hình mẫu Đức Phật có tóc là kết quả của việc người Ấn xưa tiếp thu văn hoá Hy Lạp.',
    more: [
      'Theo kinh, nhìn bề ngoài Đức Phật giống như mọi vị tăng khác. Trong Kinh Sa-môn quả (DN 2), vua Ajātasattu đến gặp Ngài đang ngồi giữa chúng tăng mà không nhận ra, phải hỏi ngự y Jīvaka: “Này khanh Jìvaka, Thế Tôn ở tại đâu?” Trong Kinh Phân biệt giới (MN 140), thầy Pukkusāti ngủ chung một phòng với Ngài mà không biết đó là Đức Phật.',
      'Kinh Sundarika (SN 7.9): bà-la-môn Sundarika Bhāradvāja thấy Ngài và nghĩ: “Ðầu vị này trọc, vị này là người trọc đầu.”',
      'Suốt khoảng bốn, năm trăm năm đầu, nghệ thuật Phật giáo không tạc hình Đức Phật. Trên các phù điêu ở Bhārhut và Sāñcī (thế kỷ 2–1 TCN), Ngài chỉ được biểu thị bằng bánh xe Pháp, cây Bồ-đề, dấu chân hay ngai trống.',
      'Tượng Phật đầu tiên xuất hiện khoảng thế kỷ 1–2 Công nguyên ở hai nơi. Ở Gandhāra (nay thuộc Pakistan, Afghanistan), văn hóa Hy Lạp du nhập gián tiếp qua các vương quốc Hy Lạp-Bactria và Ấn-Hy Lạp, ra đời sau cuộc chinh phạt của Alexander (327–325 TCN). Tượng ở đây có tóc lượn sóng, áo xếp nếp kiểu Hy Lạp. Ở Mathurā, tượng được tạc theo truyền thống Ấn Độ.'
    ],
    src: [
      { t: 'Kinh Sa-môn quả · DN 2', u: 'dn2' },
      { t: 'Kinh Phân biệt giới · MN 140', u: 'mn140' },
      { t: 'Kinh Sundarika · SN 7.9', u: 'sn7.9' },
      { t: 'Phù điêu Bhārhut, Sāñcī; điêu khắc Gandhāra, Mathurā' }
    ]
  },
  {
    text: 'Kinh điển ban đầu được truyền khẩu. Tạng Pali chỉ được viết thành văn khoảng thế kỷ 1 TCN, tại Aluvihāra, Sri Lanka.',
    more: [
      'Kỳ Kết tập lần thứ nhất (Luật tạng, Tiểu phẩm, chương 11) là một cuộc tụng đọc chung, không phải một buổi chép sách. Sau đó, các nhóm "người tụng" (bhāṇaka) chuyên thuộc lòng từng bộ, như nhóm tụng Trường bộ, nhóm tụng Trung bộ, và truyền lại qua nhiều thế hệ.',
      'Theo biên niên sử Sri Lanka (Dīpavaṃsa 20.20–21, Mahāvaṃsa 33.100–101), dưới triều vua Vaṭṭagāmaṇī Abhaya (thế kỷ 1 TCN), chư tăng lần đầu chép Tam tạng và chú giải vào sách. Tên tu viện Aluvihāra là do các nguồn Sri Lanka đời sau ghi lại.'
    ],
    src: [
      { t: 'Luật tạng · Tiểu phẩm, chương 11', u: 'pli-tv-kd21' },
      { t: 'Dīpavaṃsa 20.20–21', k: 'su' },
      { t: 'Mahāvaṃsa 33.100–101', k: 'su' }
    ]
  },
  {
    text: 'Đốt vàng mã không phải lời dạy của Đức Phật. Đây là tín ngưỡng dân gian Trung Hoa.',
    more: [
      'Trong Tam tạng Pali không có việc đốt giấy tiền, đồ mã cho người chết.',
      'Kinh Ngoài bức tường (Khp 7, Pv 1.5) dạy rằng ở cõi người đã khuất không có cày cấy, chăn nuôi hay buôn bán; họ sống nhờ những gì được hồi hướng từ đây. Khóc than, sầu muộn không giúp ích gì cho họ. Cách giúp mà kinh dạy là bố thí, cúng dường đến chư tăng rồi hồi hướng phước ấy cho người đã khuất.',
      'Tục đốt tiền giấy bắt nguồn từ Trung Hoa, phổ biến từ khoảng đời Đường, rồi theo giao lưu văn hóa vào Việt Nam.'
    ],
    src: [
      { t: 'Kinh Ngoài bức tường · Khp 7', u: 'kp7' },
      { t: 'Ngạ quỷ sự · Pv 1.5', u: 'pv5' }
    ]
  }
];
