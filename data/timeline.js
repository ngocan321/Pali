'use strict';
/*
 * Dòng thời gian cuộc đời Đức Phật, mỗi nấc một năm.
 * Niên đại theo truyền thống Nam truyền: đản sinh 624 TCN, nhập Niết-bàn 544 TCN (khớp Phật lịch Việt Nam).
 * Giới học thuật hiện nay thường đặt muộn hơn: khoảng 563–483 TCN hoặc 480–400 TCN.
 *
 * Mỗi nguồn có loại (k):
 *   kinh = Kinh tạng   luat = Luật tạng   cg = Chú giải (viết muộn hơn kinh nhiều thế kỷ)
 *   su   = biên niên sử Sri Lanka           uoc = ước tính / suy ra
 * u = mã bài trên SuttaCentral (để mở bản Pali / Việt / Anh), không có thì không có liên kết.
 *
 * Phần lớn các năm KHÔNG được kinh ghi lại riêng. Ở những năm đó trang chỉ nêu bối cảnh của giai đoạn,
 * không thêm sự kiện cho đủ năm.
 */
(function () {
  const S = (k, t, u) => ({ k, t, u });
  const BV_A = S('cg', 'Chú giải Phật sử (Buddhavaṃsa-aṭṭhakathā)');
  const NIDANA = S('cg', 'Nidānakathā (phần mở đầu Chú giải Bổn sanh)');
  const AN_A = S('cg', 'Chú giải Tăng chi bộ (Manorathapūraṇī)');
  const DN16 = S('kinh', 'Kinh Đại Bát Niết-bàn · DN 16', 'dn16');
  const KD1 = S('luat', 'Luật tạng · Đại phẩm, chương 1', 'pli-tv-kd1');

  // Nơi an cư mùa mưa sau khi thành đạo, theo Chú giải Phật sử (đã đối chiếu bản Pali của VRI).
  // An cư thứ n rơi vào năm tuổi 34 + n.
  const VASSA = {
    1: ['isipatana', 'vườn Nai Isipatana, gần Bārāṇasī'],
    2: ['rajagaha', 'tịnh xá Trúc Lâm (Veḷuvana), Rājagaha'],
    3: ['rajagaha', 'Trúc Lâm, Rājagaha'],
    4: ['rajagaha', 'Trúc Lâm, Rājagaha'],
    5: ['vesali', 'giảng đường Kūṭāgārasālā, rừng Đại Lâm gần Vesālī'],
    6: ['makula', 'núi Makula'],
    7: ['tavatimsa', 'cõi trời Tāvatiṃsa'],
    8: ['bhesakala', 'rừng Bhesakaḷā gần Suṃsumāragira, xứ Bhagga'],
    9: ['kosambi', 'Kosambī'],
    10: ['parileyya', 'khu rừng Pārileyyaka'],
    11: ['nala', 'làng bà-la-môn Nāḷā'],
    12: ['veranja', 'Verañjā'],
    13: ['caliya', 'núi Cāliya'],
    14: ['savatthi', 'tịnh xá Jetavana, Sāvatthī'],
    15: ['kapilavatthu', 'Kapilavatthu'],
    16: ['alavi', 'Āḷavī'],
    17: ['rajagaha', 'Rājagaha'],
    18: ['caliya', 'núi Cāliya'],
    19: ['caliya', 'núi Cāliya'],
    20: ['rajagaha', 'Rājagaha']
  };
  for (let n = 21; n <= 44; n++) VASSA[n] = ['savatthi', 'Sāvatthī (Jetavana hoặc Đông Viên Pubbārāma)'];
  VASSA[45] = ['beluva', 'làng Beluva gần Vesālī'];

  // ---------------------------------------------------------------------------------------------
  // Sự kiện theo năm tuổi
  // ---------------------------------------------------------------------------------------------
  const EVENTS = {
    0: [
      { t: 'Đản sinh tại vườn Lumbinī', places: ['lumbini'],
        d: 'Bồ Tát sinh ra tại vườn Lumbinī, xứ Sakya, con của vua Suddhodana (Tịnh Phạn) và hoàng hậu Māyā. Kinh còn kể các điềm lạ lúc đản sinh.',
        src: [S('kinh', 'Kinh Nālaka · Snp 3.11', 'snp3.11'), S('kinh', 'Kinh Hy hữu vị tằng hữu · MN 123', 'mn123'), S('kinh', 'Kinh Đại bổn · DN 14 (tên cha mẹ)', 'dn14')] },
      { t: 'Đạo sĩ Asita xem tướng', places: ['kapilavatthu'],
        d: 'Đạo sĩ Asita đến thăm, thấy tướng của Bồ Tát thì vui mừng, rồi bật khóc vì biết mình đã già, không sống được đến ngày Ngài thành Phật.',
        src: [S('kinh', 'Kinh Nālaka · Snp 3.11', 'snp3.11')] },
      { t: 'Lễ đặt tên', places: ['kapilavatthu'],
        d: 'Theo chú giải, tám vị bà-la-môn được mời đến xem tướng. Vị trẻ nhất là Koṇḍañña đoan chắc Bồ Tát sẽ thành Phật, về sau chính vị này là người chứng quả đầu tiên. Tên Siddhattha (Tất-đạt-đa) cũng do chú giải ghi lại.',
        src: [NIDANA, AN_A] },
      { t: 'Hoàng hậu Māyā qua đời', places: ['kapilavatthu'],
        d: 'Bảy ngày sau khi sinh, hoàng hậu Māyā qua đời và sinh lên cõi trời Tusita. Em gái bà là Mahāpajāpatī Gotamī cho Bồ Tát bú mớm và nuôi nấng.',
        src: [S('kinh', 'Kinh Tuổi thọ ngắn · Ud 5.2', 'ud5.2'), S('kinh', 'Kinh Phân biệt cúng dường · MN 142', 'mn142')] }
    ],
    16: [
      { t: 'Thành hôn', places: ['kapilavatthu'],
        d: 'Theo chú giải, năm 16 tuổi, vua cha xây ba cung điện cho ba mùa và cưới cho Bồ Tát công chúa Yasodharā, người về sau được gọi là "mẹ của Rāhula". Chính Đức Phật có kể về ba cung điện ấy, nhưng không nói tuổi.',
        src: [NIDANA, S('kinh', 'Kinh Sukhumāla · AN 3.39', 'an3.39')] }
    ],
    29: [
      { t: 'Bốn cảnh', places: ['kapilavatthu'],
        d: 'Theo chú giải, Bồ Tát ra ngoài thành thấy người già, người bệnh, người chết và một vị sa-môn, từ đó quyết chí xuất gia. Trong kinh, chuyện bốn cảnh được kể về Đức Phật quá khứ Vipassī.',
        src: [NIDANA, S('kinh', 'Kinh Đại bổn · DN 14', 'dn14')] },
      { t: 'Rāhula ra đời', places: ['kapilavatthu'],
        d: 'Theo chú giải, ngay hôm ấy Bồ Tát nhận tin con trai chào đời, đặt tên là Rāhula.',
        src: [NIDANA] },
      { t: 'Xuất gia', places: ['kapilavatthu'],
        d: 'Ngài kể: “…khi Ta còn trẻ, niên thiếu, tóc đen nhánh, đầy đủ huyết khí của tuổi thanh xuân, trong thời vàng son cuộc đời, mặc dầu cha mẹ không bằng lòng, nước mắt đầy mặt, than khóc, Ta cạo bỏ râu tóc, đắp áo cà-sa, xuất gia, từ bỏ gia đình, sống không gia đình.” Trước lúc nhập Niết-bàn, Ngài nói: “Này Subhadda, năm hai mươi chín, Ta xuất gia hướng tìm chân thiện đạo.” Chú giải kể thêm chuyện Ngài cưỡi ngựa Kanthaka cùng Channa, vượt sông Anomā rồi tự cắt tóc.',
        src: [S('kinh', 'Kinh Thánh cầu · MN 26', 'mn26'), DN16, NIDANA] },
      { t: 'Gặp vua Bimbisāra', places: ['rajagaha'],
        d: 'Ngài khất thực ở Rājagaha. Vua Bimbisāra trông thấy, đến tận nơi mời Ngài ở lại nhận của cải, quyền bính. Ngài từ chối và nói mình đi tìm sự tinh tấn, không tìm dục lạc.',
        src: [S('kinh', 'Kinh Xuất gia · Snp 3.1', 'snp3.1')] }
    ],
    35: [
      { t: 'Thành đạo dưới cội Bồ-đề', places: ['uruvela'],
        d: 'Bên bờ sông Nerañjarā ở Uruvelā, Ngài ngồi dưới cội cây assattha (về sau gọi là cây Bồ-đề) và trong một đêm chứng ba minh: nhớ các đời trước, thấy chúng sinh chết đi tái sinh theo nghiệp, và đoạn tận lậu hoặc. Chú giải kể trước đó Ngài thọ bát cháo sữa của nàng Sujātā, và truyền thống đặt ngày ấy vào rằm tháng Vesākha.',
        src: [S('kinh', 'Kinh Đại kinh Saccaka · MN 36', 'mn36'), S('kinh', 'Kinh Thánh cầu · MN 26', 'mn26'), KD1, NIDANA] },
      { t: 'Bảy tuần sau thành đạo', places: ['uruvela'],
        d: 'Ngài ở lại quanh Uruvelā hưởng an lạc giải thoát. Hai thương nhân Tapussa và Bhallika dâng bánh và mật, trở thành hai cư sĩ đầu tiên quy y Phật và Pháp (khi ấy chưa có Tăng).',
        src: [KD1, S('kinh', 'Kinh Phật tự thuyết · Ud 1.1–1.4', 'ud1.1')] },
      { t: 'Phạm thiên thỉnh pháp', places: ['uruvela'],
        d: 'Ngài nghĩ Pháp này sâu xa, khó thấy, người đời ưa dục lạc khó hiểu được, nên muốn ở yên. Phạm thiên Sahampati xuất hiện thỉnh cầu: “Bạch Thế Tôn, hãy thuyết pháp! Bạch Thiện Thệ, hãy thuyết pháp! Có những chúng sanh ít nhiễm bụi trần sẽ bị nguy hại, nếu không được nghe Chánh pháp.” Ngài quán xét và nhận lời.',
        src: [S('kinh', 'Kinh Thỉnh cầu · SN 6.1', 'sn6.1'), S('kinh', 'MN 26', 'mn26')] },
      { t: 'Bài pháp đầu tiên ở vườn Nai', places: ['isipatana'],
        d: 'Tại Isipatana gần Bārāṇasī, Ngài giảng Kinh Chuyển Pháp Luân cho năm vị sa-môn từng tu khổ hạnh cùng Ngài, nói về Trung đạo và Bốn Sự Thật. Koṇḍañña thấy Pháp đầu tiên. Ít ngày sau, Ngài giảng Kinh Vô ngã tướng, cả năm vị chứng A-la-hán.',
        src: [S('kinh', 'Kinh Chuyển Pháp Luân · SN 56.11', 'sn56.11'), S('kinh', 'Kinh Vô ngã tướng · SN 22.59', 'sn22.59'), KD1] },
      { t: 'Yasa và sáu mươi vị A-la-hán', places: ['isipatana'],
        d: 'Yasa, con một nhà giàu ở Bārāṇasī, xuất gia cùng 54 người bạn. Khi đã có sáu mươi vị A-la-hán, Đức Phật gửi họ đi khắp nơi: “Này các Tỷ-kheo, hãy du hành vì hạnh phúc cho quần chúng, vì an lạc cho quần chúng, vì lòng thương tưởng cho đời…”',
        src: [KD1, S('kinh', 'Kinh Bẫy sập · SN 4.5', 'sn4.5')] },
      { t: 'Ba anh em Kassapa và Kinh Lửa cháy', places: ['uruvela', 'gayasisa'],
        d: 'Trở lại Uruvelā, Ngài cảm hóa ba anh em đạo sĩ thờ lửa họ Kassapa cùng một nghìn đệ tử. Tại Gayāsīsa, Ngài giảng: “Tất cả, này các Tỷ-kheo, đều bị bốc cháy… Bị bốc cháy bởi lửa tham, lửa sân, lửa si.”',
        src: [KD1, S('kinh', 'Kinh Lửa cháy · SN 35.28', 'sn35.28')] },
      { t: 'Vua Bimbisāra quy y, dâng Trúc Lâm', places: ['rajagaha'],
        d: 'Ngài trở lại Rājagaha. Vua Bimbisāra nghe pháp, chứng quả Nhập lưu, kể rằng năm điều ông mong mỏi từ thuở làm thái tử nay đã thành, rồi dâng vườn Trúc Lâm (Veḷuvana), tịnh xá đầu tiên của Tăng đoàn.',
        src: [KD1] },
      { t: 'Sāriputta và Moggallāna xuất gia', places: ['rajagaha'],
        d: 'Nghe tỳ-kheo Assaji đọc bài kệ về các pháp do duyên sinh, Sāriputta thấy Pháp, rồi cùng bạn là Moggallāna đến xin xuất gia. Hai vị trở thành hai đại đệ tử.',
        src: [KD1] }
    ],
    36: [
      { t: 'Trở về Kapilavatthu', places: ['rajagaha', 'kapilavatthu'],
        d: 'Theo chú giải, Ngài đi bộ từ Rājagaha về Kapilavatthu, mỗi ngày một do-tuần, mất hai tháng. Trước các thân tộc Sakya còn kiêu mạn, Ngài hiện song thông và thuyết Phật sử (Buddhavaṃsa).',
        src: [BV_A] },
      { t: 'Nanda và Rāhula xuất gia', places: ['kapilavatthu'],
        d: 'Theo chú giải, ngày thứ hai, em trai Ngài là Nanda xuất gia. Ngày thứ bảy, cậu bé Rāhula theo cha xin phần thừa kế và được Sāriputta cho xuất gia. Vua Suddhodana đau lòng, xin Đức Phật đặt quy định: phải có cha mẹ cho phép mới được xuất gia. Ngài chấp thuận.',
        src: [S('luat', 'Luật tạng · Đại phẩm 1.54', 'pli-tv-kd1'), AN_A] },
      { t: 'Các hoàng tử Sakya xuất gia', places: ['anupiya'],
        d: 'Ānanda, Anuruddha, Bhaddiya, Bhagu, Kimbila, Devadatta cùng người thợ cạo Upāli xin xuất gia khi Đức Phật ở Anupiyā. Các hoàng tử xin cho Upāli xuất gia trước để mình bỏ tính kiêu mạn dòng tộc. Năm xảy ra là suy theo trình tự trong chú giải.',
        src: [S('luat', 'Luật tạng · Tiểu phẩm, chương 7', 'pli-tv-kd17'), AN_A, S('uoc', 'Năm: ước tính')] },
      { t: 'Anāthapiṇḍika và tịnh xá Jetavana', places: ['rajagaha', 'savatthi'],
        d: 'Trưởng giả Anāthapiṇḍika (Cấp Cô Độc) gặp Đức Phật ở Rājagaha và quy y. Về Sāvatthī, ông mua khu vườn của thái tử Jeta bằng cách lót tiền vàng khắp mặt đất, dựng tịnh xá Jetavana. Theo trình tự của chú giải, việc này xảy ra ngay sau chuyến về Kapilavatthu.',
        src: [S('luat', 'Luật tạng · Tiểu phẩm, chương 6', 'pli-tv-kd16'), S('kinh', 'Kinh Sudatta · SN 10.8', 'sn10.8'), NIDANA, S('uoc', 'Năm: ước tính')] }
    ],
    38: [
      { t: 'Uggasena, người làm xiếc', places: ['rajagaha'],
        d: 'Theo chú giải, Uggasena, con một trưởng giả ở Rājagaha, mê một cô gái làm xiếc, cưới nàng rồi học nghề nhào lộn. Khi anh đang biểu diễn, Đức Phật vào thành và cả đám đông quay sang nhìn Ngài. Ngài thuyết pháp cho Uggasena, anh chứng A-la-hán ngay lúc ấy. Chú giải đặt chuyện này vào năm thứ tư sau thành đạo.',
        src: [S('cg', 'Chú giải Pháp cú · kệ 348', 'dhp334-359'), S('cg', 'Năm: theo chú giải (Thomas 1927, tr. 113)')] }
    ],
    39: [
      { t: 'Vua Suddhodana băng hà · Ni đoàn ra đời', places: ['vesali', 'kapilavatthu'],
        d: 'Chú giải Tăng chi kể: khi Đức Phật ở giảng đường Kūṭāgārasālā gần Vesālī, vua Suddhodana chứng A-la-hán rồi băng hà. Bà Mahāpajāpatī Gotamī cùng nhiều phụ nữ Sakya tự cạo tóc, đắp y, đi bộ đến Vesālī xin xuất gia. Nhờ Ānanda thưa thỉnh, Đức Phật chấp thuận với tám trọng pháp, và Ni đoàn ra đời. Đây là năm an cư duy nhất Ngài ở Kūṭāgārasālā, nên năm này là suy ra.',
        src: [S('luat', 'Luật tạng · Tiểu phẩm, chương 10', 'pli-tv-kd20'), S('kinh', 'Kinh Gotamī · AN 8.51', 'an8.51'), AN_A, S('uoc', 'Năm: suy từ danh sách an cư')] }
    ],
    40: [
      { t: 'Bình bát gỗ chiên-đàn · Song thông ở Sāvatthī', places: ['rajagaha', 'savatthi'],
        d: 'Một trưởng giả ở Rājagaha treo bình bát gỗ chiên-đàn trên ngọn tre cao, thách ai có thần thông thì bay lên lấy. Tôn giả Piṇḍola Bhāradvāja bay lên lấy xuống. Đức Phật quở trách, cấm tỳ-kheo phô thần thông trước người thế tục và cấm dùng bát gỗ. Chuyện này có trong Luật tạng. Chú giải kể tiếp: ngoại đạo nhân đó thách đấu thần thông, Đức Phật hẹn bốn tháng sau, rồi hiện song thông dưới cây xoài của người làm vườn Gaṇḍa ở Sāvatthī. Chú giải đặt chuyện này vào năm thứ sáu.',
        src: [S('luat', 'Luật tạng · Tiểu phẩm, chương 5', 'pli-tv-kd15'), S('cg', 'Chú giải Pháp cú · kệ 181', 'dhp179-196'), S('cg', 'Năm: theo chú giải (Thomas 1927, tr. 113–114)')] }
    ],
    41: [
      { t: 'An cư trên cõi trời Tāvatiṃsa', places: ['tavatimsa', 'sankassa'],
        d: 'Theo chú giải, mùa mưa năm này Ngài lên cõi trời Ba mươi ba, giảng Vi Diệu Pháp cho thân mẫu (khi ấy là một vị trời), rồi trở xuống cõi người tại Saṅkassa. Kinh tạng không chép chuyện này.',
        src: [BV_A, S('cg', 'Chú giải Vi Diệu Pháp (Atthasālinī), Chú giải Pháp cú')] },
      { t: 'Âm mưu của Ciñcā', places: ['savatthi'],
        d: 'Chú giải kể: khi danh tiếng Đức Phật lên cao, ngoại đạo xúi cô Ciñcā giả làm như mang thai với Ngài rồi đến tố cáo giữa hội chúng ở Jetavana. Cái bụng giả bằng gỗ rơi xuống, âm mưu bị lộ. Chú giải chỉ nói chuyện này xảy ra vào thời kỳ ấy, sau lần hiện song thông, không ghi năm.',
        src: [S('cg', 'Chú giải Pháp cú · kệ 176', 'dhp167-178'), S('uoc', 'Năm: ước tính (Thomas 1927, tr. 114)')] }
    ],
    42: [
      { t: 'Ở xứ Bhagga', places: ['bhesakala'],
        d: 'Tại rừng Bhesakaḷā có nhiều bài kinh dạy hai vợ chồng cư sĩ Nakulapitā và Nakulamātā, đôi vợ chồng nguyện kiếp sau vẫn được gặp lại nhau. Kinh không ghi năm.',
        src: [S('kinh', 'Kinh Nakulapitā · SN 22.1', 'sn22.1'), S('kinh', 'Kinh Sống hợp nhau · AN 4.55', 'an4.55')] }
    ],
    43: [
      { t: 'Māgandiya', places: ['kosambi'],
        d: 'Theo chú giải, một bà-la-môn muốn gả con gái là Māgandiya cho Đức Phật. Ngài từ chối, nói rằng ngay cả ba con gái của Māra Ngài còn không màng tới. Bài Kinh Māgandiya trong Kinh Tập ghi lại lời đáp này. Māgandiya mang hận, về sau làm vợ vua Udena ở Kosambī và bày mưu hại hoàng hậu Sāmāvatī, một nữ cư sĩ sùng kính Đức Phật. Kinh Phật tự thuyết có chép vụ cháy cung làm Sāmāvatī cùng năm trăm cung nữ thiệt mạng. Chú giải đặt chuyện cầu hôn vào năm thứ chín, năm Ngài an cư ở Kosambī.',
        src: [S('kinh', 'Kinh Māgandiya · Snp 4.9', 'snp4.9'), S('kinh', 'Kinh Udena · Ud 7.10', 'ud7.10'), AN_A, S('cg', 'Năm: theo chú giải (Thomas 1927, tr. 115)')] }
    ],
    44: [
      { t: 'Tranh cãi ở Kosambī', places: ['kosambi', 'parileyya'],
        d: 'Chư tăng ở Kosambī tranh cãi về một điều luật nhỏ, ba lần can cũng không nghe. Đức Phật một mình rời đi, ghé thăm Anuruddha, Nandiya, Kimbila đang sống hòa hợp “như nước với sữa”, rồi vào rừng Pārileyyaka. Ở đó có một voi chúa cũng lánh đàn sống một mình.',
        src: [S('luat', 'Luật tạng · Đại phẩm, chương 10', 'pli-tv-kd10'), S('kinh', 'Kinh Tùy phiền não · MN 128', 'mn128'), S('kinh', 'Kinh Con voi · Ud 4.5', 'ud4.5'), BV_A] }
    ],
    45: [
      { t: 'Bà-la-môn Kasibhāradvāja', places: ['nala'],
        d: 'Ở làng Ekanāḷā, xứ Magadha, một bà-la-môn đang cày ruộng chê Ngài không cày mà ăn. Ngài đáp: “Lòng tin là hạt giống, Khổ hạnh là mưa móc, Trí tuệ đối với Ta, Là cày và ách mang…” Kinh không ghi năm. Làng Ekanāḷā có lẽ chính là làng Nāḷā, nơi an cư năm này.',
        src: [S('kinh', 'Kinh Kasi · SN 7.11', 'sn7.11'), S('kinh', 'Kinh Kasibhāradvāja · Snp 1.4', 'snp1.4'), S('uoc', 'Năm: ước tính')] }
    ],
    46: [
      { t: 'Nạn đói ở Verañjā', places: ['veranja'],
        d: 'Bà-la-môn Verañja mời Đức Phật an cư rồi lại quên cúng dường. Gặp năm đói kém, chư tăng phải ăn lúa mạch dành cho ngựa do các lái buôn ngựa chia cho. Cũng ở đây, Sāriputta thỉnh Đức Phật chế định giới luật để Phạm hạnh được lâu dài.',
        src: [S('luat', 'Luật tạng · Phân tích giới, phần Verañjā', 'pli-tv-bu-vb-pj1'), S('kinh', 'Kinh Verañja · AN 8.11', 'an8.11'), BV_A] }
    ],
    47: [
      { t: 'Meghiya ở núi Cālikā', places: ['caliya'],
        d: 'Tỳ-kheo Meghiya khi ấy là thị giả. Đi khất thực ở làng Jantu về, thấy một rừng xoài đẹp bên bờ sông Kimikālā, ông xin vào đó ngồi thiền. Đức Phật bảo đợi vì chỉ có một mình Ngài, nhưng ông xin đến ba lần nên Ngài cho đi. Vào rừng, Meghiya bị các ý nghĩ ác bủa vây. Trở về, ông được Ngài dạy năm pháp đưa tâm giải thoát chưa thuần thục đến thuần thục, pháp thứ nhất là "làm bạn với thiện, thân hữu với thiện, giao thiệp với thiện". Kinh không ghi năm; chú giải đặt vào năm thứ mười ba, năm Ngài an cư ở núi Cāliya.',
        src: [S('kinh', 'Kinh Meghiya · AN 9.3', 'an9.3'), S('kinh', 'Ud 4.1', 'ud4.1'), S('cg', 'Năm: theo chú giải (Thomas 1927, tr. 118)')] }
    ],
    48: [
      { t: 'Rāhula thọ đại giới', places: ['savatthi'],
        d: 'Luật cấm truyền đại giới (upasampadā) cho người chưa đủ hai mươi tuổi. Theo truyền thống Pali, năm này Rāhula vừa đủ tuổi và được thọ đại giới ở Sāvatthī. Chú giải đặt vào năm thứ mười bốn.',
        src: [S('luat', 'Luật tạng · Ba-dật-đề 65', 'pli-tv-bu-vb-pc65'), S('cg', 'Năm: theo chú giải (Thomas 1927, tr. 119)')] }
    ],
    49: [
      { t: 'Cái chết của Suppabuddha', places: ['kapilavatthu'],
        d: 'Theo chú giải, Suppabuddha, cha của Yasodharā, giận Đức Phật vì đã bỏ con gái mình. Ông uống rượu say, ngồi chắn đường ở Kapilavatthu không cho Ngài đi qua. Đức Phật quay lại và nói với Ānanda rằng trong bảy ngày đất sẽ nuốt Suppabuddha dưới chân lâu đài. Ông lên ở tầng thứ bảy, cho người canh từng tầng. Ngày thứ bảy, con ngựa của ông sổng ra, ông chạy xuống bắt, và đất nứt ra nuốt ông. Chú giải đặt chuyện này vào năm thứ mười lăm.',
        src: [S('cg', 'Chú giải Pháp cú · kệ 128', 'dhp116-128'), S('cg', 'Năm: theo chú giải (Thomas 1927, tr. 119)')] }
    ],
    50: [
      { t: 'Cảm hóa dạ-xoa Āḷavaka', places: ['alavi'],
        d: 'Dạ-xoa Āḷavaka ba lần bắt Ngài ra vào, rồi dọa: “Nếu Ông không trả lời ta được, ta sẽ làm tâm Ông điên loạn, hay ta làm Ông bể tim, hay nắm lấy chân, ta sẽ quăng Ông qua bờ bên kia sông Hằng.” Ngài trả lời hết các câu hỏi, và dạ-xoa quy y. Chú giải ghi rõ chuyện này xảy ra trong năm an cư thứ 16.',
        src: [S('kinh', 'Kinh Āḷavaka · SN 10.12', 'sn10.12'), S('kinh', 'Snp 1.10', 'snp1.10'), BV_A] }
    ],
    51: [
      { t: 'Người nông dân nghèo ở Āḷavī', places: ['alavi'],
        d: 'Theo chú giải, một buổi sáng Đức Phật quán sát thế gian, thấy ở Āḷavī có một nông dân nghèo đã đủ duyên, nên Ngài đến đó. Người ấy mất cả ngày tìm con bò lạc, rồi nhịn đói đến nghe pháp. Đức Phật đợi anh đến, bảo cho anh ăn trước, đợi anh no và tâm lắng xuống rồi mới giảng Bốn Sự Thật. Anh chứng quả Nhập lưu. Chú giải đặt chuyện này vào năm thứ mười bảy.',
        src: [S('cg', 'Chú giải Pháp cú · kệ 203', 'dhp197-208'), S('cg', 'Năm: theo chú giải (Thomas 1927, tr. 120)')] }
    ],
    52: [
      { t: 'Cô con gái người thợ dệt ở Āḷavī', places: ['alavi'],
        d: 'Theo chú giải, ba năm trước cô đã nghe Đức Phật dạy niệm sự chết và thực hành từ đó. Lần này Ngài đi ba mươi do-tuần đến Āḷavī, đợi cô làm xong việc cho cha rồi mới thuyết pháp. Ngài hỏi bốn câu mà chỉ cô trả lời được, và cô chứng quả Nhập lưu. Về nhà, cô bị một bộ phận của khung cửi rơi trúng và qua đời. Chú giải đặt chuyện này vào năm thứ mười tám.',
        src: [S('cg', 'Chú giải Pháp cú · kệ 174', 'dhp167-178'), S('cg', 'Năm: theo chú giải (Thomas 1927, tr. 120)')] }
    ],
    54: [
      { t: 'Cảm hóa Aṅgulimāla', places: ['savatthi'],
        d: 'Tên cướp Aṅgulimāla ở xứ Kosala giết người, lấy ngón tay nạn nhân làm vòng đeo cổ. Đức Phật một mình đi về phía y. Y dùng hết sức đuổi theo mà không kịp Ngài đang đi bình thường. Nghe Ngài đáp, y vứt bỏ vũ khí, xin xuất gia, về sau chứng A-la-hán. Vua Pasenadi dẫn quân đi bắt y, đến chỗ Đức Phật thì thấy y đã thành tỳ-kheo. Kinh không ghi năm; chú giải đặt vào năm thứ hai mươi.',
        src: [S('kinh', 'Kinh Aṅgulimāla · MN 86', 'mn86'), S('cg', 'Chú giải Pháp cú · kệ 173', 'dhp167-178'), S('cg', 'Năm: theo chú giải (Thomas 1927, tr. 121)')] }
    ],
    55: [
      { t: 'Ānanda trở thành thị giả', places: ['caliya', 'savatthi'],
        d: 'Theo chú giải Tăng chi, suốt hai mươi năm đầu Đức Phật không có thị giả cố định: lúc thì Nāgasamāla, lúc Nāgita, Upavāna, Sunakkhatta, Cunda, Sāgata, Rādha, Meghiya. Sau lần Meghiya bỏ Ngài để vào rừng xoài ngồi thiền ở gần núi Cālikā, Ngài về Sāvatthī, nói rằng nay Ngài đã già và bảo chư tăng chọn cho Ngài một thị giả cố định. Ānanda nhận việc với tám điều kiện. Trong Trưởng lão Tăng kệ, ngài Ānanda nói: “Hai mươi lăm năm, tôi đã hầu cận đức Thế Tôn với tâm từ qua thân nghiệp, như chiếc bóng không có sự xa lìa.” (bản dịch Tỳ khưu Indacanda)',
        src: [AN_A, S('kinh', 'Kinh Meghiya · AN 9.3', 'an9.3'), S('kinh', 'Trưởng lão Tăng kệ · Thag 17.3', 'thag17.3')] }
    ],
    72: [
      { t: 'Devadatta chia rẽ Tăng đoàn', places: ['rajagaha', 'gayasisa'],
        d: 'Devadatta xin Đức Phật giao Tăng đoàn cho mình nhưng bị từ chối. Ông xúi thái tử Ajātasattu giết vua cha Bimbisāra, nhiều lần mưu hại Đức Phật (lăn đá từ núi, thả voi say Nāḷāgiri), rồi tách năm trăm tỳ-kheo trẻ về Gayāsīsa. Sāriputta và Moggallāna đến thuyết pháp và đưa họ trở về. Năm này là ước tính: biên niên sử Sri Lanka ghi Đức Phật nhập Niết-bàn vào năm thứ tám triều Ajātasattu.',
        src: [S('luat', 'Luật tạng · Tiểu phẩm, chương 7', 'pli-tv-kd17'), S('kinh', 'Kinh Sa-môn quả · DN 2', 'dn2'), S('su', 'Mahāvaṃsa 2.32'), S('uoc', 'Năm: ước tính')] }
    ],
    79: [
      { t: 'Rời Rājagaha lần cuối', places: ['rajagaha'],
        d: 'Vua Ajātasattu sai đại thần Vassakāra đến hỏi ý về việc đánh nước Vajji. Đức Phật nói bảy điều giúp một dân tộc không suy vong, rồi lên đường đi về phương bắc.',
        src: [DN16] },
      { t: 'Nāḷandā, Pāṭaligāma, vượt sông Hằng', places: ['nalanda', 'pataligama'],
        d: 'Ngài qua Ambalaṭṭhikā và Nāḷandā, rồi đến Pāṭaligāma, nơi đang xây thành lũy chống Vajji. Ngài nói nơi đây sẽ thành một đô thị lớn (về sau là Pāṭaliputta, kinh đô của vua Asoka), rồi vượt sông Hằng.',
        src: [DN16] },
      { t: 'Vesālī và nàng Ambapālī', places: ['vesali'],
        d: 'Ngài giảng Bốn Sự Thật ở Koṭigāma và “Pháp kính (Gương chánh pháp)” ở Nādikā. Đến Vesālī, kỹ nữ Ambapālī thỉnh Ngài thọ trai trước cả các vương tử Licchavi, rồi dâng vườn xoài của mình cho Tăng đoàn.',
        src: [DN16] },
      { t: 'Mùa an cư cuối cùng ở Beluva', places: ['beluva'],
        d: 'Ngài an cư ở làng Beluva và lâm bệnh nặng, đau đớn gần chết, nhưng nhẫn chịu vượt qua. Ngài nói với Ānanda: “Này Ānanda, Ta nay đã già, đã thành bậc trưởng thượng, đã đến tuổi lâm chung, đã đến tám mươi tuổi… Vậy nên, này Ānanda, hãy tự mình là ngọn đèn cho chính mình, hãy tự mình nương tựa chính mình, chớ nương tựa một gì khác. Dùng Chánh pháp làm ngọn đèn, dùng Chánh pháp làm chỗ nương tựa, chớ nương tựa một gì khác.” (Người xưa tính tuổi theo năm đang sống, nên Ngài nói tám mươi.)',
        src: [DN16] },
      { t: 'Sāriputta và Moggallāna ra đi', places: ['nalaka'],
        d: 'Sāriputta viên tịch tại làng Nālaka; theo chú giải, nửa tháng sau Moggallāna bị bọn cướp sát hại. Ở Ukkacelā, Đức Phật nói với chư tăng: “Này các Tỷ-kheo, chúng này của Ta được xem hình như trống không.” Chú giải đặt hai sự kiện này sau mùa an cư ở Beluva.',
        src: [S('kinh', 'Kinh Cunda · SN 47.13', 'sn47.13'), S('kinh', 'Kinh Ukkacelā · SN 47.14', 'sn47.14'), S('cg', 'Chú giải')] },
      { t: 'Vua Pasenadi gặp Ngài lần cuối', places: [],
        d: 'Vua Pasenadi nước Kosala đến đảnh lễ và nói: “Thế Tôn được tám mươi tuổi, con cũng được tám mươi tuổi.” Kinh không nói rõ năm, nhưng tuổi được nêu cho thấy đây là quãng cuối đời Ngài.',
        src: [S('kinh', 'Kinh Pháp trang nghiêm · MN 89', 'mn89'), S('uoc', 'Năm: ước tính')] }
    ],
    80: [
      { t: 'Xả bỏ thọ mạng ở điện Cāpāla', places: ['vesali'],
        d: 'Tại điện thờ Cāpāla ở Vesālī, Ngài quyết định: ba tháng nữa Như Lai sẽ nhập Niết-bàn. Đất rung chuyển. Ngài nhìn Vesālī “với cái nhìn của con voi chúa” và nói: “Này Ānanda, lần này là lần cuối cùng, Như Lai nhìn Vesālī.”',
        src: [DN16] },
      { t: 'Bốn cách đối chiếu lời Phật', places: ['bhoganagara'],
        d: 'Ở Bhoganagara, Ngài dạy: nếu có tỷ-kheo nói “Này Hiền giả, tôi tự thân nghe từ miệng Thế Tôn, tự thân lãnh thọ, như vậy là Pháp, như vậy là Luật, như vậy là lời dạy của vị Ðạo Sư”, thì hãy đối chiếu với Kinh và Luật. Không khớp thì bác bỏ, khớp thì nhận. Đây là nền tảng để giữ lời dạy nguyên bản.',
        src: [DN16] },
      { t: 'Bữa ăn cuối cùng ở Pāvā', places: ['pava'],
        d: 'Người thợ rèn Cunda cúng dường món sūkaramaddava (nghĩa còn tranh cãi: thịt heo mềm hoặc một loại nấm). Sau bữa ăn, Ngài bị lỵ ra máu, rất đau, nhưng vẫn đi tiếp về Kusinārā. Ngài dặn Ānanda nói với Cunda rằng bữa cúng dường ấy có phước lớn, để Cunda không ân hận.',
        src: [DN16] },
      { t: 'Nhập Niết-bàn ở Kusinārā', places: ['kusinara'],
        d: 'Nằm giữa hai cây sāla trong rừng Upavattana của người Malla, Ngài nhận du sĩ Subhadda làm đệ tử cuối cùng và dặn: “Này Ānanda, Pháp và Luật, Ta đã giảng dạy và trình bày, sau khi Ta diệt độ, chính Pháp và Luật ấy sẽ là Ðạo Sư của các Ngươi.” Lời cuối cùng: “Này các Tỷ-kheo, nay Ta khuyên dạy các ngươi: Các pháp hữu vi là vô thường, hãy tinh tấn, chớ có phóng dật.” (vayadhammā saṅkhārā, appamādena sampādethā). Truyền thống đặt ngày ấy vào rằm tháng Vesākha.',
        src: [DN16] },
      { t: 'Trà-tỳ và chia xá-lợi', places: ['makutabandhana'],
        d: 'Người Malla làm lễ trà-tỳ ở đền Makuṭabandhana. Giàn hỏa chỉ bốc cháy khi Mahākassapa từ Pāvā đến đảnh lễ. Xá-lợi được bà-la-môn Doṇa chia làm tám phần cho tám nước dựng tháp thờ.',
        src: [DN16] }
    ],
    81: [
      { t: 'Vì sao phải kết tập', places: ['kusinara'],
        d: 'Trên đường đến Kusinārā, Mahākassapa nghe một tỳ-kheo xuất gia lúc già tên Subhadda nói: “Thôi các Hiền giả, chớ có sầu não, chớ có khóc than. Chúng ta đã được thoát khỏi hoàn toàn vị Ðại Sa-môn ấy… Nay những gì chúng ta muốn, chúng ta làm, những gì chúng ta không muốn, chúng ta không làm.” Lo Pháp và Luật sẽ suy tàn, Mahākassapa đề nghị chư tăng cùng tụng đọc lại lời Phật dạy.',
        src: [S('luat', 'Luật tạng · Tiểu phẩm, chương 11', 'pli-tv-kd21'), DN16] },
      { t: 'Kết tập lần thứ nhất ở Rājagaha', places: ['rajagaha'],
        d: 'Năm trăm vị A-la-hán họp ở Rājagaha trong mùa an cư. Ānanda chứng A-la-hán ngay đêm trước ngày họp. Upāli được hỏi về Luật, Ānanda được hỏi về Kinh, và toàn thể cùng tụng đọc để ghi nhớ. Kinh điển lúc ấy chưa được chép thành văn. Theo chú giải, nơi họp là hang Sattapaṇṇi trên núi Vebhāra, do vua Ajātasattu bảo trợ.',
        src: [S('luat', 'Luật tạng · Tiểu phẩm, chương 11', 'pli-tv-kd21'), S('cg', 'Chú giải Luật (Samantapāsādikā)')] },
      { t: 'Trưởng lão Purāṇa', places: ['rajagaha'],
        d: 'Trưởng lão Purāṇa cùng năm trăm vị đến sau khi kết tập đã xong. Được mời chấp nhận bản kết tập, ngài khen chư vị đã kết tập khéo, nhưng nói rằng mình sẽ ghi nhớ đúng như chính mình đã nghe và nhận trực tiếp từ Đức Thế Tôn.',
        src: [S('luat', 'Luật tạng · Tiểu phẩm, chương 11', 'pli-tv-kd21')] }
    ]
  };

  // ---------------------------------------------------------------------------------------------
  // Giai đoạn không rõ năm cụ thể (hiện ở mọi năm trong khoảng)
  // ---------------------------------------------------------------------------------------------
  const PERIODS = [
    { from: 1, to: 15, title: 'Thời thơ ấu ở Kapilavatthu', places: ['kapilavatthu'],
      items: [
        { t: 'Thiền định đầu tiên dưới bóng cây', d: 'Khi còn nhỏ, trong lúc vua cha làm lễ cày ruộng, Bồ Tát ngồi dưới bóng cây hồng táo và tự nhiên nhập sơ thiền. Về sau, khi đã kiệt sức vì khổ hạnh, Ngài nhớ lại kinh nghiệm này và nhận ra con đường giác ngộ.',
          src: [S('kinh', 'Kinh Đại kinh Saccaka · MN 36', 'mn36'), NIDANA] },
        { t: 'Đời sống trong cung', d: 'Ngài kể mình được nuôi dưỡng rất sung túc: y phục bằng lụa Kāsi, có lọng che ngày đêm, ba cung điện cho mùa đông, mùa hè, mùa mưa.',
          src: [S('kinh', 'Kinh Sukhumāla · AN 3.39', 'an3.39')] }
      ] },
    { from: 17, to: 28, title: 'Đời sống vương giả', places: ['kapilavatthu'],
      items: [
        { t: 'Ba cung điện', d: 'Suốt bốn tháng mùa mưa, Ngài ở trong cung, có nữ nhạc hầu hạ, không xuống lầu. Ngay giữa sự sung túc ấy, Ngài suy nghĩ về già, bệnh, chết và tự nhủ: người phàm già đi mà lại ghê sợ khi thấy người khác già, điều đó không xứng với Ta.',
          src: [S('kinh', 'Kinh Sukhumāla · AN 3.39', 'an3.39')] }
      ] },
    { from: 29, to: 34, title: 'Sáu năm tầm đạo', places: ['rajagaha', 'uruvela'],
      items: [
        { t: 'Học với Āḷāra Kālāma và Uddaka Rāmaputta', d: 'Ngài nhanh chóng chứng được cảnh giới Vô sở hữu xứ, rồi Phi tưởng phi phi tưởng xứ, nhưng thấy đó chưa phải giải thoát nên ra đi.',
          src: [S('kinh', 'Kinh Thánh cầu · MN 26', 'mn26')] },
        { t: 'Khổ hạnh ở Uruvelā', d: 'Ngài nhịn thở, ăn mỗi ngày một chút đến khi thân chỉ còn da bọc xương: “Này Aggivessana, nếu Ta nghĩ: Ta hãy rờ da bụng, thì chính xương sống bị Ta nắm lấy.” Năm vị sa-môn đi theo hầu. Con số "sáu năm" là của chú giải.',
          src: [S('kinh', 'Kinh Đại kinh Saccaka · MN 36', 'mn36'), S('kinh', 'Kinh Đại sư tử hống · MN 12', 'mn12'), NIDANA] },
        { t: 'Từ bỏ khổ hạnh', d: 'Ngài nhận ra hành xác không dẫn đến giác ngộ, nên ăn uống trở lại cho có sức. Năm vị sa-môn cho rằng Ngài đã thối chí, bỏ đi Bārāṇasī.',
          src: [S('kinh', 'MN 36', 'mn36')] }
      ] },
    { from: 55, to: 78, title: 'Những năm ở Sāvatthī', places: ['savatthi'],
      items: [
        { t: 'An cư dài hạn ở Sāvatthī', d: 'Từ năm an cư thứ 21, Ngài thường an cư ở Sāvatthī: tại Jetavana của Anāthapiṇḍika và Đông Viên (Pubbārāma) của bà Visākhā. Phần lớn các bài kinh trong Tạng Pali được thuyết ở đây, nhưng kinh hầu như không ghi năm của từng bài.',
          src: [BV_A] },
        { t: 'Vua Pasenadi', d: 'Vị vua nước Kosala nhiều lần đến hỏi đạo. Cả một tương ưng gồm các cuộc đối thoại ấy. Kinh không ghi năm.',
          src: [S('kinh', 'Tương ưng Kosala · SN 3', 'sn3')] }
      ] }
  ];

  // ---------------------------------------------------------------------------------------------
  // Dựng danh sách năm
  // ---------------------------------------------------------------------------------------------
  const BIRTH = 624;
  const years = [];
  for (let age = 0; age <= 80; age++) {
    const y = { index: age, age, bce: BIRTH - age, label: `${BIRTH - age} TCN`, events: [], periods: [], vassa: null };
    if (age >= 35 && age <= 79) {
      const n = age - 34;
      const [place, where] = VASSA[n];
      y.vassa = { n, place, where };
    }
    years.push(y);
  }
  // nấc cuối: kỳ Kết tập (cùng năm nhập Niết-bàn, khoảng ba tháng sau)
  years.push({ index: 81, age: 80, bce: BIRTH - 80, label: `${BIRTH - 80} TCN`, events: [], periods: [], vassa: null, council: true });

  // mã để file dịch (data/i18n/*.js) tìm đúng mục: sự kiện "<nấc>.<thứ tự>", giai đoạn "<thứ tự>"
  for (const [k, list] of Object.entries(EVENTS)) list.forEach((ev, i) => { ev.key = k + '.' + i; });
  PERIODS.forEach((p, i) => { p.key = String(i); p.items.forEach((it, j) => { it.key = i + '.' + j; }); });

  for (const [k, list] of Object.entries(EVENTS)) years[Number(k)].events = list;
  for (const p of PERIODS) for (let a = p.from; a <= p.to; a++) years[a].periods.push(p);

  const tag = (y) => {
    if (y.council) return 'Kết tập lần thứ nhất';
    if (y.age === 0) return 'Năm Đản sinh';
    if (y.age === 29) return 'Năm xuất gia';
    if (y.age === 35) return 'Năm thành đạo';
    if (y.age === 80) return 'Năm nhập Niết-bàn';
    return '';
  };
  for (const y of years) y.tag = tag(y);

  // Mốc lớn trên thanh trượt
  const MILESTONES = [
    { index: 0, label: 'Đản sinh' },
    { index: 16, label: 'Thành hôn' },
    { index: 29, label: 'Xuất gia' },
    { index: 35, label: 'Thành đạo' },
    { index: 80, label: 'Niết-bàn' },
    { index: 81, label: 'Kết tập' }
  ];

  // Lộ trình vẽ trên bản đồ cho những năm có hành trình rõ ràng
  const ROUTES = {
    29: ['kapilavatthu', 'rajagaha'],
    35: ['uruvela', 'isipatana', 'uruvela', 'gayasisa', 'rajagaha'],
    36: ['rajagaha', 'kapilavatthu', 'rajagaha', 'savatthi'],
    79: ['rajagaha', 'nalanda', 'pataligama', 'vesali', 'beluva'],
    80: ['vesali', 'pava', 'kusinara'],
    81: ['kusinara', 'rajagaha']
  };

  window.TIMELINE = { years, milestones: MILESTONES, routes: ROUTES, birth: BIRTH };
})();
