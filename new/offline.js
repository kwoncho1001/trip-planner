/* 오프라인 등록, 상태 표시, 도시 사진 저장 (IIFE로 전역 이름 충돌 방지) */
(function () {
  const PHOTO_CACHE = 'trip-new-photos';
  const PHOTO_META = {"bangkok": {"files": ["photos/bangkok-ann-kua-gai/1.jpg?v=5afe17be", "photos/bangkok-ann-kua-gai/5.jpg?v=4abaeb26", "photos/bangkok-artist-house/1.jpg?v=2143e434", "photos/bangkok-artist-house/2.jpg?v=9f29c497", "photos/bangkok-artist-house/3.jpg?v=5dde702e", "photos/bangkok-ban-bat/1.jpg?v=b50a55c8", "photos/bangkok-ban-bat/2.jpg?v=ea41887d", "photos/bangkok-ban-bat/5.jpg?v=30d1fe1b", "photos/bangkok-bang-kachao/2.jpg?v=0e2c85ce", "photos/bangkok-bang-kachao/4.jpg?v=6f6dc81a", "photos/bangkok-bang-kachao/5.jpg?v=a7aa95f5", "photos/bangkok-bang-nam-phueng/3.jpg?v=e5e86b86", "photos/bangkok-bang-nam-phueng/5.jpg?v=1cd2ffcf", "photos/bangkok-boat-noodle/1.jpg?v=c26d65f1", "photos/bangkok-boat-noodle/2.jpg?v=4d1d4975", "photos/bangkok-charoen-saeng/1.jpg?v=f6ca2e4b", "photos/bangkok-charoen-saeng/3.jpg?v=40800037", "photos/bangkok-charoen-saeng/4.jpg?v=b572a49a", "photos/bangkok-chatuchak-weekend-market/1.jpg?v=9cd4b424", "photos/bangkok-chatuchak-weekend-market/2.jpg?v=d38188a9", "photos/bangkok-democracy/1.jpg?v=64a32171", "photos/bangkok-democracy/2.jpg?v=78dd27f0", "photos/bangkok-fai-ta-lu/1.jpg?v=47add54d", "photos/bangkok-fai-ta-lu/2.jpg?v=cc545cb8", "photos/bangkok-fai-ta-lu/3.jpg?v=34a86493", "photos/bangkok-go-ang/2.jpg?v=f63d5fca", "photos/bangkok-go-ang/3.jpg?v=a35be388", "photos/bangkok-go-ang/4.jpg?v=251ce669", "photos/bangkok-golden-mount/2.jpg?v=c437607a", "photos/bangkok-golden-mount/4.jpg?v=1f4509b2", "photos/bangkok-golden-mount/6.jpg?v=6bb7f028", "photos/bangkok-grand-palace/1.jpg?v=0d22a17c", "photos/bangkok-grand-palace/2.jpg?v=afc5b8b6", "photos/bangkok-grand-palace/3.jpg?v=3a8a680a", "photos/bangkok-grand-palace/4.jpg?v=c962bce7", "photos/bangkok-jeh-o/1.jpg?v=c284b4e1", "photos/bangkok-jeh-o/3.jpg?v=9d7ff901", "photos/bangkok-jeh-o/4.jpg?v=fd3d1764", "photos/bangkok-jek-pui/3.jpg?v=fc605490", "photos/bangkok-jek-pui/4.jpg?v=db1794cf", "photos/bangkok-jim-thompson/1.jpg?v=2aed47a5", "photos/bangkok-jim-thompson/2.jpg?v=2b667561", "photos/bangkok-k-panich/1.jpg?v=a1ae8a67", "photos/bangkok-k-panich/4.jpg?v=180a0c95", "photos/bangkok-karim-mataba/1.jpg?v=2cd356ab", "photos/bangkok-karim-mataba/5.jpg?v=1aa082f3", "photos/bangkok-khlong-toei/1.jpg?v=fe97bb04", "photos/bangkok-khlong-toei/6.jpg?v=b8fb086f", "photos/bangkok-krua-apsorn/3.jpg?v=1a66ff2d", "photos/bangkok-krua-apsorn/5.jpg?v=a60d5637", "photos/bangkok-kudichin-museum/1.jpg?v=a42e403f", "photos/bangkok-kudichin/3.jpg?v=de668d69", "photos/bangkok-kudichin/4.jpg?v=de2785f1", "photos/bangkok-lim-lao-ngow/1.jpg?v=bdeefac2", "photos/bangkok-lim-lao-ngow/3.jpg?v=3c72067b", "photos/bangkok-lim-lao-ngow/4.jpg?v=1c28699c", "photos/bangkok-loha-prasat/1.jpg?v=276df395", "photos/bangkok-loha-prasat/5.jpg?v=56de7a80", "photos/bangkok-loha-prasat/6.jpg?v=554748d4", "photos/bangkok-mahakan/1.jpg?v=ced386fb", "photos/bangkok-mahakan/2.jpg?v=0e79c9f7", "photos/bangkok-media/burmese-map.jpg?v=42c20d96", "photos/bangkok-media/khlong-1907.jpg?v=3ee05421", "photos/bangkok-media/moto-taxi.jpg?v=56e1424b", "photos/bangkok-media/sathon-1946.jpg?v=dde1789e", "photos/bangkok-media/silom-1967.jpg?v=b56ca6f6", "photos/bangkok-media/yaowarat-1945.jpg?v=f4d03205", "photos/bangkok-nai-ek/1.jpg?v=9f96f15f", "photos/bangkok-nai-ek/6.jpg?v=93fd0bc5", "photos/bangkok-nai-mong/3.jpg?v=843000e0", "photos/bangkok-nai-mong/6.jpg?v=c74f21cd", "photos/bangkok-national-museum/1.jpg?v=2d319123", "photos/bangkok-national-museum/3.jpg?v=262515fd", "photos/bangkok-national-museum/5.jpg?v=cd54a27c", "photos/bangkok-on-lok-yun/2.jpg?v=45e43b0d", "photos/bangkok-on-lok-yun/5.jpg?v=8522c111", "photos/bangkok-pak-khlong/4.jpg?v=ff9391c1", "photos/bangkok-pak-khlong/5.jpg?v=067b911f", "photos/bangkok-rajadamnern/3.jpg?v=8405b57c", "photos/bangkok-rajadamnern/4.jpg?v=d28afaac", "photos/bangkok-royal-barges/2.jpg?v=1622c16b", "photos/bangkok-royal-barges/4.jpg?v=f0a9f504", "photos/bangkok-royal-barges/6.jpg?v=5e563989", "photos/bangkok-rung-rueang/1.jpg?v=7c331fd4", "photos/bangkok-rung-rueang/3.jpg?v=02e0d330", "photos/bangkok-saensaep/1.jpg?v=71587270", "photos/bangkok-saensaep/2.jpg?v=ea404c6f", "photos/bangkok-saensaep/4.jpg?v=18d30677", "photos/bangkok-sampheng/1.jpg?v=32f88ff9", "photos/bangkok-sampheng/2.jpg?v=8609bbe9", "photos/bangkok-sampheng/5.jpg?v=fdcee171", "photos/bangkok-siriraj/4.jpg?v=fc16ae19", "photos/bangkok-siriraj/6.jpg?v=7795cf88", "photos/bangkok-song-wat/1.jpg?v=8932b0b3", "photos/bangkok-song-wat/4.jpg?v=e73e5bdc", "photos/bangkok-song-wat/6.jpg?v=5c1605ae", "photos/bangkok-tai-hong-kong/2.jpg?v=585114e0", "photos/bangkok-ten-suns/1.jpg?v=2ce45e20", "photos/bangkok-ten-suns/3.jpg?v=deddb100", "photos/bangkok-thanusingha/2.jpg?v=1f32e9b9", "photos/bangkok-thanusingha/4.jpg?v=20427151", "photos/bangkok-thipsamai/1.jpg?v=0bb38ea2", "photos/bangkok-thipsamai/4.jpg?v=39e104b4", "photos/bangkok-wat-arun/1.jpg?v=a1f8d558", "photos/bangkok-wat-arun/2.jpg?v=a0ddee62", "photos/bangkok-wat-arun/4.jpg?v=4a14f312", "photos/bangkok-wat-mangkon/2.jpg?v=a6635d89", "photos/bangkok-wat-mangkon/6.jpg?v=94fbba0f", "photos/bangkok-wat-pho/2.jpg?v=59b74ef7", "photos/bangkok-wat-pho/3.jpg?v=0947070b", "photos/bangkok-wat-pho/6.jpg?v=917dc2c0", "photos/bangkok-wat-traimit/1.jpg?v=58c823da", "photos/bangkok-wat-traimit/4.jpg?v=ec77d77a", "photos/bangkok-yaowarat/2.jpg?v=447c6fa6", "photos/bangkok-yaowarat/3.jpg?v=76edfeb5", "photos/bangkok-yaowarat/4.jpg?v=c7a7b29c"], "bytes": 15962668}, "ho-chi-minh": {"files": ["photos/ho-chi-minh-an-hoi-bronze/2.jpg?v=82edfda2", "photos/ho-chi-minh-an-hoi-bronze/3.jpg?v=d350c2a6", "photos/ho-chi-minh-an-hoi-bronze/7.jpg?v=7bbd22b9", "photos/ho-chi-minh-ba-den-mountain/2.jpg?v=020bac0a", "photos/ho-chi-minh-ba-den-mountain/3.jpg?v=b8dbda95", "photos/ho-chi-minh-ba-den-mountain/4.jpg?v=e5afb876", "photos/ho-chi-minh-ba-ghien/2.jpg?v=3020c865", "photos/ho-chi-minh-ba-ghien/5.jpg?v=4615d2ec", "photos/ho-chi-minh-ba-ghien/6.jpg?v=3bc6bf79", "photos/ho-chi-minh-ba-hoa-market/2.jpg?v=e107bc44", "photos/ho-chi-minh-ba-hoa-market/3.jpg?v=37d06411", "photos/ho-chi-minh-ba-hoa-market/4.jpg?v=6e0815d4", "photos/ho-chi-minh-ba-huynh/1.jpg?v=170f10a5", "photos/ho-chi-minh-ba-huynh/2.jpg?v=ce9ddcab", "photos/ho-chi-minh-ba-huynh/3.jpg?v=1c5096be", "photos/ho-chi-minh-ba-huynh/6.jpg?v=5ed2c960", "photos/ho-chi-minh-banh-mi-bay-ho/1.jpg?v=95094cb9", "photos/ho-chi-minh-banh-mi-bay-ho/2.jpg?v=c6960f79", "photos/ho-chi-minh-banh-mi-bay-ho/3.jpg?v=90b92c65", "photos/ho-chi-minh-banh-xeo-46a/1.jpg?v=4842d1d1", "photos/ho-chi-minh-banh-xeo-46a/3.jpg?v=37d3b850", "photos/ho-chi-minh-banh-xeo-46a/6.jpg?v=5b6005e5", "photos/ho-chi-minh-ben-binh-dong/2.jpg?v=55e2c312", "photos/ho-chi-minh-ben-binh-dong/3.jpg?v=371f56a7", "photos/ho-chi-minh-ben-binh-dong/7.jpg?v=de4f8a4c", "photos/ho-chi-minh-ben-thanh-market/1.jpg?v=06a6baea", "photos/ho-chi-minh-ben-thanh-market/2.jpg?v=4dd0a031", "photos/ho-chi-minh-ben-thanh-market/4.jpg?v=3f68ff11", "photos/ho-chi-minh-binh-dien-market/1.jpg?v=b05929e0", "photos/ho-chi-minh-binh-dien-market/3.jpg?v=1f006984", "photos/ho-chi-minh-binh-dien-market/4.jpg?v=5c63f3b5", "photos/ho-chi-minh-binh-dien-market/7.jpg?v=871b833c", "photos/ho-chi-minh-binh-tay/1.jpg?v=3d63c277", "photos/ho-chi-minh-binh-tay/2.jpg?v=a81d7899", "photos/ho-chi-minh-binh-tay/3.jpg?v=f71e03c8", "photos/ho-chi-minh-binh-tay/5.jpg?v=f040333b", "photos/ho-chi-minh-bo-kho-ganh/1.jpg?v=e54843c7", "photos/ho-chi-minh-bo-kho-ganh/6.jpg?v=994c155d", "photos/ho-chi-minh-book-street/4.jpg?v=17143d17", "photos/ho-chi-minh-book-street/5.jpg?v=78f72adc", "photos/ho-chi-minh-book-street/6.jpg?v=6e2e1cc6", "photos/ho-chi-minh-bui-vien/3.jpg?v=008fbbba", "photos/ho-chi-minh-bui-vien/5.jpg?v=7e738f3f", "photos/ho-chi-minh-bui-vien/6.jpg?v=a9258ea0", "photos/ho-chi-minh-bunker/1.jpg?v=f96887ed", "photos/ho-chi-minh-bunker/4.jpg?v=ac6a606f", "photos/ho-chi-minh-buu-long/2.jpg?v=02ef8e32", "photos/ho-chi-minh-buu-long/3.jpg?v=ebb51dfb", "photos/ho-chi-minh-buu-long/6.jpg?v=9791ccbe", "photos/ho-chi-minh-cafe-apartment/1.jpg?v=9f58d863", "photos/ho-chi-minh-cafe-apartment/2.jpg?v=5a1713b4", "photos/ho-chi-minh-cafe-apartment/3.jpg?v=86e66f77", "photos/ho-chi-minh-can-gio-monkey/1.jpg?v=1efe0325", "photos/ho-chi-minh-can-gio-monkey/3.jpg?v=d296b69f", "photos/ho-chi-minh-can-gio-monkey/4.jpg?v=d7e58f0c", "photos/ho-chi-minh-cao-dai-holy-see/3.jpg?v=267ee9c7", "photos/ho-chi-minh-cao-dai-holy-see/5.jpg?v=61ea595f", "photos/ho-chi-minh-cao-dai-holy-see/8.jpg?v=275f9e54", "photos/ho-chi-minh-cha-tam/2.jpg?v=1ca75365", "photos/ho-chi-minh-cha-tam/3.jpg?v=4810cced", "photos/ho-chi-minh-cha-tam/4.jpg?v=97874855", "photos/ho-chi-minh-cheo-leo/4.jpg?v=34cfe989", "photos/ho-chi-minh-com-tam-de-tham/1.jpg?v=5ede17b3", "photos/ho-chi-minh-commando/1.jpg?v=01a7811a", "photos/ho-chi-minh-commando/2.jpg?v=f471c972", "photos/ho-chi-minh-con-phung/1.jpg?v=7f08c312", "photos/ho-chi-minh-con-phung/2.jpg?v=635a88be", "photos/ho-chi-minh-con-phung/4.jpg?v=25e1fd04", "photos/ho-chi-minh-cu-chi-dinh/3.jpg?v=0bc35023", "photos/ho-chi-minh-cu-chi-dinh/4.jpg?v=1c617b4f", "photos/ho-chi-minh-cu-chi-dinh/5.jpg?v=8e9418a7", "photos/ho-chi-minh-cu-chi-dinh/6.jpg?v=9fbbc057", "photos/ho-chi-minh-cu-chi-duoc/1.jpg?v=d031cf28", "photos/ho-chi-minh-cu-chi-duoc/3.jpg?v=0869e5fe", "photos/ho-chi-minh-cu-chi-duoc/4.jpg?v=b3077744", "photos/ho-chi-minh-dam-sen-waterpark/1.jpg?v=ae9136d2", "photos/ho-chi-minh-dam-sen-waterpark/2.jpg?v=dc82fdb7", "photos/ho-chi-minh-dam-sen-waterpark/8.jpg?v=6cba5d25", "photos/ho-chi-minh-dan-sinh/3.jpg?v=ce025d49", "photos/ho-chi-minh-dan-sinh/4.jpg?v=7258456f", "photos/ho-chi-minh-dan-sinh/5.jpg?v=6b1086d1", "photos/ho-chi-minh-do-phu/5.jpg?v=5f44d609", "photos/ho-chi-minh-do-phu/6.jpg?v=f46e375e", "photos/ho-chi-minh-fine-arts/1.jpg?v=6ff25fd3", "photos/ho-chi-minh-fine-arts/3.jpg?v=700f4b3e", "photos/ho-chi-minh-fine-arts/4.jpg?v=c63d9016", "photos/ho-chi-minh-fine-arts/5.jpg?v=919e96c6", "photos/ho-chi-minh-fito/1.jpg?v=35e1355b", "photos/ho-chi-minh-giac-lam/3.jpg?v=0daa0c82", "photos/ho-chi-minh-giac-lam/5.jpg?v=81ff4a9e", "photos/ho-chi-minh-giac-lam/6.jpg?v=d03ab74f", "photos/ho-chi-minh-golden-dragon-puppet/4.jpg?v=ab2cb8e2", "photos/ho-chi-minh-golden-dragon-puppet/5.jpg?v=8ff0719f", "photos/ho-chi-minh-golden-dragon-puppet/6.jpg?v=7b4aaf6e", "photos/ho-chi-minh-hai-thuong/4.jpg?v=7e6f3b3d", "photos/ho-chi-minh-history-museum/1.jpg?v=93c7fe42", "photos/ho-chi-minh-history-museum/2.jpg?v=319b186c", "photos/ho-chi-minh-history-museum/4.jpg?v=58c0cd5c", "photos/ho-chi-minh-history-museum/5.jpg?v=44d7527e", "photos/ho-chi-minh-ho-con-rua/1.jpg?v=1f09b353", "photos/ho-chi-minh-ho-con-rua/2.jpg?v=8bc01b8f", "photos/ho-chi-minh-ho-con-rua/4.jpg?v=f5c8ce46", "photos/ho-chi-minh-ho-thi-ky/1.jpg?v=0684b5a0", "photos/ho-chi-minh-ho-thi-ky/2.jpg?v=f34efc59", "photos/ho-chi-minh-ho-thi-ky/5.jpg?v=a15b9984", "photos/ho-chi-minh-hoa-ma/2.jpg?v=552ded60", "photos/ho-chi-minh-hoa-ma/3.jpg?v=b8ab9c26", "photos/ho-chi-minh-hoa-ma/4.jpg?v=f9947bb3", "photos/ho-chi-minh-hoa-ma/6.jpg?v=be8e4a30", "photos/ho-chi-minh-hoang-hoa-tham-market/7.jpg?v=4226113b", "photos/ho-chi-minh-hoang-hoa-tham-market/8.jpg?v=f9c41967", "photos/ho-chi-minh-hong-phat/1.jpg?v=ee99ab75", "photos/ho-chi-minh-hong-phat/2.jpg?v=8da0dad9", "photos/ho-chi-minh-hong-phat/5.jpg?v=a1d3b195", "photos/ho-chi-minh-hong-phat/6.jpg?v=00df6f2a", "photos/ho-chi-minh-jade-emperor-pagoda/1.jpg?v=745f280a", "photos/ho-chi-minh-jade-emperor-pagoda/2.jpg?v=191eb57a", "photos/ho-chi-minh-jade-emperor-pagoda/3.jpg?v=19a3d0e2", "photos/ho-chi-minh-lai-thieu-pottery/2.jpg?v=049a3924", "photos/ho-chi-minh-lai-thieu-pottery/3.jpg?v=4cf3d976", "photos/ho-chi-minh-lai-thieu-pottery/6.jpg?v=529e7336", "photos/ho-chi-minh-lang-ong-ba-chieu/2.jpg?v=600a5800", "photos/ho-chi-minh-lang-ong-ba-chieu/5.jpg?v=2b35ceb5", "photos/ho-chi-minh-lang-ong-ba-chieu/6.jpg?v=fed9f856", "photos/ho-chi-minh-le-minh-xuan/1.jpg?v=23d5ead9", "photos/ho-chi-minh-le-minh-xuan/4.jpg?v=faad25cb", "photos/ho-chi-minh-le-minh-xuan/6.jpg?v=89e91b47", "photos/ho-chi-minh-le-thanh-ton-japan/5.jpg?v=3e6d8aaf", "photos/ho-chi-minh-mariamman/1.jpg?v=7b4f6b98", "photos/ho-chi-minh-mariamman/3.jpg?v=b2a3b1fa", "photos/ho-chi-minh-mariamman/6.jpg?v=3595a064", "photos/ho-chi-minh-mundo-lingo-saigon/5.jpg?v=1959cf5a", "photos/ho-chi-minh-mundo-lingo-saigon/8.jpg?v=e45c522b", "photos/ho-chi-minh-nguyen-hue/1.jpg?v=c137001d", "photos/ho-chi-minh-nguyen-hue/3.jpg?v=977016fd", "photos/ho-chi-minh-nguyen-hue/5.jpg?v=16045035", "photos/ho-chi-minh-nguyen-hue/6.jpg?v=abd72fc7", "photos/ho-chi-minh-nhat-tao-market/1.jpg?v=8e88f263", "photos/ho-chi-minh-nhat-tao-market/3.jpg?v=fd1f33bd", "photos/ho-chi-minh-nhat-tao-market/4.jpg?v=3096a5a1", "photos/ho-chi-minh-notre-dame/1.jpg?v=9dad3272", "photos/ho-chi-minh-notre-dame/5.jpg?v=6acc4bbf", "photos/ho-chi-minh-ong-bon/1.jpg?v=e50fd496", "photos/ho-chi-minh-ong-bon/4.jpg?v=038cf8b3", "photos/ho-chi-minh-ong-bon/5.jpg?v=43d80816", "photos/ho-chi-minh-opera/1.jpg?v=5c6d0a09", "photos/ho-chi-minh-opera/3.jpg?v=39d96181", "photos/ho-chi-minh-opera/5.jpg?v=28435a7d", "photos/ho-chi-minh-pho-le/1.jpg?v=dc188fe2", "photos/ho-chi-minh-pho-le/2.jpg?v=c0259bad", "photos/ho-chi-minh-pho-le/3.jpg?v=dc8863e6", "photos/ho-chi-minh-pho-mien-ga-ky-dong/2.jpg?v=b9c6b4d3", "photos/ho-chi-minh-pho-mien-ga-ky-dong/4.jpg?v=17f5a729", "photos/ho-chi-minh-pho-mien-ga-ky-dong/5.jpg?v=6f589a51", "photos/ho-chi-minh-pho-phuong/1.jpg?v=1b951bc4", "photos/ho-chi-minh-pho-phuong/2.jpg?v=7ccc7609", "photos/ho-chi-minh-pho-phuong/3.jpg?v=77455e98", "photos/ho-chi-minh-pho-phuong/4.jpg?v=520576cb", "photos/ho-chi-minh-phu-tho-circus/2.jpg?v=05e0117d", "photos/ho-chi-minh-phu-tho-circus/5.jpg?v=3f0c5b5f", "photos/ho-chi-minh-phu-tho-circus/7.jpg?v=08214fd2", "photos/ho-chi-minh-phuoc-an/2.jpg?v=8a1d3122", "photos/ho-chi-minh-phuoc-an/3.jpg?v=38bea580", "photos/ho-chi-minh-phuoc-an/5.jpg?v=7f68be18", "photos/ho-chi-minh-reunification-palace/1.jpg?v=f96f07a6", "photos/ho-chi-minh-reunification-palace/2.jpg?v=873161e1", "photos/ho-chi-minh-riverside/1.jpg?v=5fc5e5c2", "photos/ho-chi-minh-riverside/3.jpg?v=164989f0", "photos/ho-chi-minh-saigon-central-post-office/1.jpg?v=7d80078d", "photos/ho-chi-minh-saigon-central-post-office/4.jpg?v=cfc22a2e", "photos/ho-chi-minh-saigon-central-post-office/6.jpg?v=5e8596d5", "photos/ho-chi-minh-saigon-zoo/2.jpg?v=0c84ec4e", "photos/ho-chi-minh-saigon-zoo/5.jpg?v=501c13e7", "photos/ho-chi-minh-saigon-zoo/8.jpg?v=8fd8c92d", "photos/ho-chi-minh-suoi-tien/1.jpg?v=4f531df7", "photos/ho-chi-minh-suoi-tien/2.jpg?v=d3acc217", "photos/ho-chi-minh-suoi-tien/5.jpg?v=68825a71", "photos/ho-chi-minh-tan-dinh-church/1.jpg?v=834a861c", "photos/ho-chi-minh-tan-dinh-church/2.jpg?v=658f2f5b", "photos/ho-chi-minh-tan-dinh-church/5.jpg?v=bde5ddbe", "photos/ho-chi-minh-tan-dinh-market/4.jpg?v=458f4767", "photos/ho-chi-minh-tan-dinh-market/5.jpg?v=ef2919a3", "photos/ho-chi-minh-tan-dinh-market/7.jpg?v=5fdbc509", "photos/ho-chi-minh-tao-dan-park/1.jpg?v=da3fb5d1", "photos/ho-chi-minh-tao-dan-park/2.jpg?v=6e438f7e", "photos/ho-chi-minh-tao-dan-park/6.jpg?v=5788beed", "photos/ho-chi-minh-thao-dien/1.jpg?v=fee9735b", "photos/ho-chi-minh-thao-dien/3.jpg?v=c77e05fa", "photos/ho-chi-minh-thao-dien/8.jpg?v=611088c1", "photos/ho-chi-minh-thich-quang-duc/1.jpg?v=e0385378", "photos/ho-chi-minh-thich-quang-duc/3.jpg?v=87579681", "photos/ho-chi-minh-thich-quang-duc/4.jpg?v=b36619df", "photos/ho-chi-minh-thien-hau/1.jpg?v=a3af473c", "photos/ho-chi-minh-thien-hau/4.jpg?v=2d1f70ee", "photos/ho-chi-minh-thien-hau/6.jpg?v=85d94ad6", "photos/ho-chi-minh-thieu-ky/2.jpg?v=3e504c34", "photos/ho-chi-minh-thieu-ky/4.jpg?v=646f2819", "photos/ho-chi-minh-to-ky/4.jpg?v=f9d85d24", "photos/ho-chi-minh-tuong-binh-hiep/1.jpg?v=d1eb3290", "photos/ho-chi-minh-tuong-binh-hiep/4.jpg?v=d8fd9296", "photos/ho-chi-minh-tuong-binh-hiep/8.jpg?v=61d61ca0", "photos/ho-chi-minh-vinh-khanh/1.jpg?v=2c407aa2", "photos/ho-chi-minh-vinh-khanh/4.jpg?v=e0d9b5d9", "photos/ho-chi-minh-vinh-khanh/5.jpg?v=c7cbc356", "photos/ho-chi-minh-vinh-trang-pagoda/4.jpg?v=858cf3bc", "photos/ho-chi-minh-vinh-trang-pagoda/6.jpg?v=f7587593", "photos/ho-chi-minh-vinh-trang-pagoda/7.jpg?v=6e21bb58", "photos/ho-chi-minh-war-remnants-museum/1.jpg?v=93a4cd13", "photos/ho-chi-minh-war-remnants-museum/3.jpg?v=bc4f196c", "photos/ho-chi-minh-war-remnants-museum/4.jpg?v=1dc2515e", "photos/ho-chi-minh-waterbus/1.jpg?v=403e035a", "photos/ho-chi-minh-waterbus/2.jpg?v=b567f5f0", "photos/ho-chi-minh-waterbus/3.jpg?v=dfb444a5", "photos/ho-chi-minh-waterbus/4.jpg?v=7262ac80", "photos/ho-chi-minh-women/1.jpg?v=d46f876e", "photos/ho-chi-minh-women/3.jpg?v=fda1da03", "photos/ho-chi-minh-women/6.jpg?v=4965db98", "photos/ho-chi-minh-xa-loi/1.jpg?v=b28c785d", "photos/ho-chi-minh-xa-loi/2.jpg?v=5e3a4eb9", "photos/ho-chi-minh-xa-loi/4.jpg?v=50582445", "photos/ho-chi-minh-xa-loi/6.jpg?v=bf6595d8", "photos/ho-chi-minh-xoi-ga-number-one/2.jpg?v=303ef7cc", "photos/ho-chi-minh-xoi-ga-number-one/3.jpg?v=fce58e56", "photos/ho-chi-minh-xoi-ga-number-one/5.jpg?v=680891b7", "photos/ho-chi-minh-yet-kieu-pool/3.jpg?v=b5ab9e60", "photos/ho-chi-minh-yet-kieu-pool/5.jpg?v=5ffab0e5", "photos/ho-chi-minh-yet-kieu-pool/7.jpg?v=3cbd8161", "photos/ho-chi-minh-yoko-cafe/1.jpg?v=b31f1739", "photos/ho-chi-minh-yoko-cafe/2.jpg?v=16b15ed9", "photos/ho-chi-minh-yoko-cafe/6.jpg?v=edc30cb0"], "bytes": 30327196}, "kuala-lumpur": {"files": ["photos/kuala-lumpur-air-mata/1.jpg?v=ef27c149", "photos/kuala-lumpur-air-mata/4.jpg?v=b9c80402", "photos/kuala-lumpur-air-mata/5.jpg?v=b80dcb2c", "photos/kuala-lumpur-air-mata/6.jpg?v=c8392803", "photos/kuala-lumpur-balas/2.jpg?v=8e261143", "photos/kuala-lumpur-balas/4.jpg?v=553c0308", "photos/kuala-lumpur-balas/5.jpg?v=50aaa182", "photos/kuala-lumpur-balas/6.jpg?v=c4af0c42", "photos/kuala-lumpur-batu-caves/2.jpg?v=fea22587", "photos/kuala-lumpur-batu-caves/3.jpg?v=473f9662", "photos/kuala-lumpur-batu-caves/4.jpg?v=1eb0e717", "photos/kuala-lumpur-central-market/1.jpg?v=5991a7d0", "photos/kuala-lumpur-central-market/2.jpg?v=09715f04", "photos/kuala-lumpur-central-market/4.jpg?v=001f087d", "photos/kuala-lumpur-central-market/6.jpg?v=28170c09", "photos/kuala-lumpur-chow-kit/1.jpg?v=39f4f32d", "photos/kuala-lumpur-chow-kit/2.jpg?v=d68de34b", "photos/kuala-lumpur-chow-kit/6.jpg?v=8fc8d153", "photos/kuala-lumpur-connaught/2.jpg?v=09207fb1", "photos/kuala-lumpur-connaught/3.jpg?v=2543ec77", "photos/kuala-lumpur-connaught/4.jpg?v=e14234d0", "photos/kuala-lumpur-connaught/5.jpg?v=48cf83f7", "photos/kuala-lumpur-fireflies/1.jpg?v=708e9657", "photos/kuala-lumpur-fireflies/2.jpg?v=92d4430f", "photos/kuala-lumpur-fireflies/4.jpg?v=17ed6451", "photos/kuala-lumpur-forest-eco/1.jpg?v=1e0fd6e2", "photos/kuala-lumpur-forest-eco/2.jpg?v=2b3b8c82", "photos/kuala-lumpur-forest-eco/3.jpg?v=50da9738", "photos/kuala-lumpur-forest-eco/6.jpg?v=8f1244e7", "photos/kuala-lumpur-ho-kow/1.jpg?v=a164a809", "photos/kuala-lumpur-ho-kow/3.jpg?v=8f5e8fcb", "photos/kuala-lumpur-ho-kow/4.jpg?v=2d064956", "photos/kuala-lumpur-icc-pudu/2.jpg?v=e70f5fce", "photos/kuala-lumpur-icc-pudu/3.jpg?v=5aa08243", "photos/kuala-lumpur-icc-pudu/4.jpg?v=a29d13c5", "photos/kuala-lumpur-islamic-arts/2.jpg?v=1e1a6257", "photos/kuala-lumpur-islamic-arts/3.jpg?v=426988e3", "photos/kuala-lumpur-islamic-arts/5.jpg?v=66f20b03", "photos/kuala-lumpur-islamic-arts/6.jpg?v=6584b74a", "photos/kuala-lumpur-kampung-baru/1.jpg?v=3ad9a91b", "photos/kuala-lumpur-kampung-baru/2.jpg?v=b1abf671", "photos/kuala-lumpur-kampung-baru/3.jpg?v=69118367", "photos/kuala-lumpur-kampung-baru/5.jpg?v=03e26999", "photos/kuala-lumpur-kanching/1.jpg?v=efc91884", "photos/kuala-lumpur-kanching/2.jpg?v=7c32a8f8", "photos/kuala-lumpur-kanching/3.jpg?v=b80ee06e", "photos/kuala-lumpur-kin-kin/1.jpg?v=f34fe58c", "photos/kuala-lumpur-kin-kin/2.jpg?v=abe9fc8c", "photos/kuala-lumpur-kin-kin/3.jpg?v=4248ce36", "photos/kuala-lumpur-kin-kin/5.jpg?v=ddd3fabb", "photos/kuala-lumpur-koon-kee/1.jpg?v=a17c729f", "photos/kuala-lumpur-koon-kee/3.jpg?v=2fc03b15", "photos/kuala-lumpur-koon-kee/5.jpg?v=20d0cd73", "photos/kuala-lumpur-maha-vihara/1.jpg?v=db722e97", "photos/kuala-lumpur-maha-vihara/2.jpg?v=61cd12f1", "photos/kuala-lumpur-maha-vihara/6.jpg?v=74b36ad6", "photos/kuala-lumpur-masjid-jamek/1.jpg?v=2c4b0081", "photos/kuala-lumpur-masjid-jamek/2.jpg?v=7b9a7200", "photos/kuala-lumpur-masjid-jamek/3.jpg?v=73bde7e8", "photos/kuala-lumpur-masjid-jamek/5.jpg?v=832f2d8d", "photos/kuala-lumpur-maya-mess/1.jpg?v=9032ca86", "photos/kuala-lumpur-maya-mess/2.jpg?v=6e8755d1", "photos/kuala-lumpur-maya-mess/3.jpg?v=c64fd123", "photos/kuala-lumpur-maya-mess/6.jpg?v=40ed4ed2", "photos/kuala-lumpur-merdeka-square/1.jpg?v=c2bb2c40", "photos/kuala-lumpur-merdeka-square/3.jpg?v=55b3c4cc", "photos/kuala-lumpur-national-museum/1.jpg?v=9d0d4de6", "photos/kuala-lumpur-national-museum/2.jpg?v=0bb58073", "photos/kuala-lumpur-national-museum/4.jpg?v=47b41cd0", "photos/kuala-lumpur-old-station/1.jpg?v=b2485f54", "photos/kuala-lumpur-old-station/2.jpg?v=acf52ce3", "photos/kuala-lumpur-old-station/3.jpg?v=8166e211", "photos/kuala-lumpur-orang-asli/3.jpg?v=b4acacfe", "photos/kuala-lumpur-orang-asli/4.jpg?v=d73a9538", "photos/kuala-lumpur-orang-asli/5.jpg?v=c1d8d584", "photos/kuala-lumpur-orang-asli/6.jpg?v=6099f016", "photos/kuala-lumpur-petaling/2.jpg?v=3fa14e02", "photos/kuala-lumpur-petaling/3.jpg?v=3c9ea2ab", "photos/kuala-lumpur-petaling/4.jpg?v=db21a154", "photos/kuala-lumpur-petaling/6.jpg?v=012867a5", "photos/kuala-lumpur-petronas-twin-towers/2.jpg?v=db53ba5c", "photos/kuala-lumpur-petronas-twin-towers/4.jpg?v=79ee9072", "photos/kuala-lumpur-petronas-twin-towers/5.jpg?v=22226a3c", "photos/kuala-lumpur-police-museum/1.jpg?v=d8aff8d0", "photos/kuala-lumpur-police-museum/3.jpg?v=99c8cbe6", "photos/kuala-lumpur-police-museum/4.jpg?v=c04de5aa", "photos/kuala-lumpur-police-museum/5.jpg?v=8a07be1b", "photos/kuala-lumpur-pulau-ketam/1.jpg?v=d34b16f6", "photos/kuala-lumpur-pulau-ketam/2.jpg?v=21710338", "photos/kuala-lumpur-pulau-ketam/3.jpg?v=5ccd7785", "photos/kuala-lumpur-river-of-life/1.jpg?v=5695dd0b", "photos/kuala-lumpur-river-of-life/2.jpg?v=e3a6da04", "photos/kuala-lumpur-river-of-life/3.jpg?v=6240c2a5", "photos/kuala-lumpur-shin-kee/2.jpg?v=f458d502", "photos/kuala-lumpur-shin-kee/3.jpg?v=928748b2", "photos/kuala-lumpur-shin-kee/4.jpg?v=5aeae577", "photos/kuala-lumpur-shin-kee/6.jpg?v=5ba83032", "photos/kuala-lumpur-sin-sze/2.jpg?v=cbde11e8", "photos/kuala-lumpur-sin-sze/3.jpg?v=1d048b5d", "photos/kuala-lumpur-sin-sze/4.jpg?v=ab1e24d6", "photos/kuala-lumpur-sin-sze/5.jpg?v=8c446ff4", "photos/kuala-lumpur-thean-hou/1.jpg?v=05a60e01", "photos/kuala-lumpur-thean-hou/2.jpg?v=3da7f997", "photos/kuala-lumpur-thean-hou/3.jpg?v=99c69211", "photos/kuala-lumpur-thean-hou/5.jpg?v=075c985d", "photos/kuala-lumpur-wanjo/1.jpg?v=01d3d480", "photos/kuala-lumpur-wanjo/2.jpg?v=37bc8bf1", "photos/kuala-lumpur-wanjo/4.jpg?v=27a07862", "photos/kuala-lumpur-wanjo/5.jpg?v=a87c57dd", "photos/kuala-lumpur-zhongshan/1.jpg?v=d6773932", "photos/kuala-lumpur-zhongshan/2.jpg?v=99c4d549", "photos/kuala-lumpur-zhongshan/4.jpg?v=578caf36"], "bytes": 14977885}, "luang-prabang": {"files": ["photos/luang-prabang-ban-chan/2.jpg?v=332a4602", "photos/luang-prabang-ban-chan/3.jpg?v=4a8a23df", "photos/luang-prabang-ban-chan/4.jpg?v=6e0a1b23", "photos/luang-prabang-ban-chan/6.jpg?v=d4cdaed9", "photos/luang-prabang-bear/1.jpg?v=8a62c3fe", "photos/luang-prabang-bear/2.jpg?v=b8dccd4c", "photos/luang-prabang-bear/3.jpg?v=8c34a935", "photos/luang-prabang-bear/6.jpg?v=7a963c63", "photos/luang-prabang-big-brother-mouse/1.jpg?v=61c992c4", "photos/luang-prabang-big-brother-mouse/5.jpg?v=566fff57", "photos/luang-prabang-buffalo-dairy/1.jpg?v=7fb8f700", "photos/luang-prabang-buffalo-dairy/2.jpg?v=69aa9120", "photos/luang-prabang-buffalo-dairy/4.jpg?v=7faf774a", "photos/luang-prabang-buffalo-dairy/6.jpg?v=32c1cd41", "photos/luang-prabang-garavek/1.jpg?v=4a5104f0", "photos/luang-prabang-garavek/2.jpg?v=718d8b77", "photos/luang-prabang-garavek/3.jpg?v=42f878b4", "photos/luang-prabang-heuan-chan/1.jpg?v=f44f8831", "photos/luang-prabang-heuan-chan/2.jpg?v=d6c3eba0", "photos/luang-prabang-heuan-chan/3.jpg?v=24e22793", "photos/luang-prabang-heuan-chan/4.jpg?v=9abb762e", "photos/luang-prabang-khaiphaen/1.jpg?v=423923af", "photos/luang-prabang-khaiphaen/2.jpg?v=594b1a92", "photos/luang-prabang-khaiphaen/5.jpg?v=92e000a6", "photos/luang-prabang-khao-soi-sene/4.jpg?v=244d91df", "photos/luang-prabang-khao-soi-sene/5.jpg?v=5d783948", "photos/luang-prabang-khao-soi-sene/6.jpg?v=93eb8c16", "photos/luang-prabang-kuang-si-falls/1.jpg?v=fd5f02eb", "photos/luang-prabang-kuang-si-falls/3.jpg?v=09d42c98", "photos/luang-prabang-kuang-si-falls/5.jpg?v=773fcf38", "photos/luang-prabang-long-khoun/1.jpg?v=6eadd768", "photos/luang-prabang-long-khoun/3.jpg?v=a4178ee0", "photos/luang-prabang-long-khoun/4.jpg?v=0eaac0fe", "photos/luang-prabang-long-khoun/6.jpg?v=eb3fad66", "photos/luang-prabang-morning-market/1.jpg?v=ec397bba", "photos/luang-prabang-morning-market/2.jpg?v=98dad48b", "photos/luang-prabang-morning-market/4.jpg?v=2c39d88f", "photos/luang-prabang-morning-market/6.jpg?v=bbaf4f8d", "photos/luang-prabang-mount-phousi/1.jpg?v=dd42e739", "photos/luang-prabang-mount-phousi/2.jpg?v=11ce6162", "photos/luang-prabang-mount-phousi/3.jpg?v=98f5b790", "photos/luang-prabang-night-food/2.jpg?v=d9ee8f08", "photos/luang-prabang-night-food/4.jpg?v=ba649a62", "photos/luang-prabang-night-food/5.jpg?v=439d5713", "photos/luang-prabang-night-market/1.jpg?v=304426bf", "photos/luang-prabang-night-market/3.jpg?v=db13c465", "photos/luang-prabang-night-market/4.jpg?v=26c82760", "photos/luang-prabang-ock-pop-tok/1.jpg?v=7a21936a", "photos/luang-prabang-ock-pop-tok/3.jpg?v=01796cf5", "photos/luang-prabang-ock-pop-tok/4.jpg?v=a9d647a7", "photos/luang-prabang-ock-pop-tok/6.jpg?v=462ecb1b", "photos/luang-prabang-royal-palace/1.jpg?v=8cb7e110", "photos/luang-prabang-royal-palace/2.jpg?v=54d7a68a", "photos/luang-prabang-royal-palace/6.jpg?v=fe34f37e", "photos/luang-prabang-saffron/1.jpg?v=636d1cdc", "photos/luang-prabang-saffron/2.jpg?v=6ff868df", "photos/luang-prabang-saffron/5.jpg?v=0f92c0fb", "photos/luang-prabang-saffron/6.jpg?v=f7af717f", "photos/luang-prabang-taec/1.jpg?v=8e7d0c69", "photos/luang-prabang-taec/4.jpg?v=6a3bd002", "photos/luang-prabang-taec/5.jpg?v=09d8947b", "photos/luang-prabang-uxo/2.jpg?v=4a92c1fd", "photos/luang-prabang-uxo/3.jpg?v=d88a4cd8", "photos/luang-prabang-uxo/4.jpg?v=ae4f2627", "photos/luang-prabang-uxo/6.jpg?v=55052744", "photos/luang-prabang-wat-sen/1.jpg?v=983048e6", "photos/luang-prabang-wat-sen/3.jpg?v=ec28555d", "photos/luang-prabang-wat-sen/4.jpg?v=55a4413b", "photos/luang-prabang-wat-sen/5.jpg?v=12547a01", "photos/luang-prabang-wat-xieng-thong/1.jpg?v=2662011d", "photos/luang-prabang-wat-xieng-thong/2.jpg?v=64f5c0c9", "photos/luang-prabang-wat-xieng-thong/3.jpg?v=81f759cb", "photos/t1-sea-1-luang-prabang-pak-ou-caves/1.jpg?v=1e6d20f5", "photos/t1-sea-1-luang-prabang-pak-ou-caves/4.jpg?v=d22e6bcb", "photos/t1-sea-1-luang-prabang-pak-ou-caves/6.jpg?v=04b4225e", "photos/t1-sea-1-luang-prabang-tad-sae/1.jpg?v=53acb023", "photos/t1-sea-1-luang-prabang-tad-sae/3.jpg?v=d6afce5d", "photos/t1-sea-1-luang-prabang-tad-sae/6.jpg?v=61e25800", "photos/t1-sea-1-luang-prabang-wat-mai/1.jpg?v=ad376f1e", "photos/t1-sea-1-luang-prabang-wat-mai/4.jpg?v=821a2916", "photos/t1-sea-1-luang-prabang-wat-mai/6.jpg?v=3d276e4c", "photos/t1-sea-1-luang-prabang-wat-wisunarat/2.jpg?v=db2ae1b8", "photos/t1-sea-1-luang-prabang-wat-wisunarat/3.jpg?v=5364ca82"], "bytes": 11243310}, "siem-reap": {"files": ["photos/siem-reap-ang-chek/1.jpg?v=8c685a7c", "photos/siem-reap-ang-chek/2.jpg?v=c84e40c3", "photos/siem-reap-ang-chek/5.jpg?v=c748b32e", "photos/siem-reap-ang-chek/6.jpg?v=b7136344", "photos/siem-reap-angkor-wat/1.jpg?v=c25d89a6", "photos/siem-reap-angkor-wat/2.jpg?v=a41d9e49", "photos/siem-reap-angkor-wat/3.jpg?v=fccc2c05", "photos/siem-reap-apopo/1.jpg?v=6ad89ed2", "photos/siem-reap-apopo/3.jpg?v=43e89f8c", "photos/siem-reap-apopo/5.jpg?v=63b34eba", "photos/siem-reap-apopo/6.jpg?v=3c8f1eb5", "photos/siem-reap-athvea/1.jpg?v=06a9aca5", "photos/siem-reap-athvea/2.jpg?v=304925dc", "photos/siem-reap-athvea/3.jpg?v=d3347f96", "photos/siem-reap-athvea/5.jpg?v=fbf170cb", "photos/siem-reap-bambu-stage/1.jpg?v=0f6e0418", "photos/siem-reap-bambu-stage/2.jpg?v=13452079", "photos/siem-reap-bambu-stage/5.jpg?v=9e4537de", "photos/siem-reap-bambu-stage/6.jpg?v=82b38875", "photos/siem-reap-baphuon/1.jpg?v=3bc38977", "photos/siem-reap-baphuon/3.jpg?v=b476b47e", "photos/siem-reap-baphuon/4.jpg?v=ac154608", "photos/siem-reap-baphuon/5.jpg?v=06757443", "photos/siem-reap-bean-embassy/1.jpg?v=b765873e", "photos/siem-reap-bean-embassy/2.jpg?v=6a45ceb9", "photos/siem-reap-bean-embassy/4.jpg?v=d6fbf36e", "photos/siem-reap-bean-embassy/5.jpg?v=ffaadc3d", "photos/siem-reap-beng-mealea/1.jpg?v=db7b363f", "photos/siem-reap-beng-mealea/2.jpg?v=f41ebafc", "photos/siem-reap-beng-mealea/5.jpg?v=46566494", "photos/siem-reap-beng-mealea/6.jpg?v=27824d99", "photos/siem-reap-dumplings/1.jpg?v=b0692e20", "photos/siem-reap-dumplings/2.jpg?v=fa62c7f6", "photos/siem-reap-dumplings/3.jpg?v=0eda72f5", "photos/siem-reap-dumplings/6.jpg?v=72ba5799", "photos/siem-reap-kampong-khleang/1.jpg?v=58a1c42a", "photos/siem-reap-kampong-khleang/2.jpg?v=685da05d", "photos/siem-reap-kampong-khleang/3.jpg?v=4b9ba0f6", "photos/siem-reap-kampong-phluk/1.jpg?v=83be2740", "photos/siem-reap-kampong-phluk/3.jpg?v=79a1906f", "photos/siem-reap-kbal-spean/2.jpg?v=cccbef16", "photos/siem-reap-kbal-spean/4.jpg?v=6e1e278d", "photos/siem-reap-kbal-spean/5.jpg?v=34d3248d", "photos/siem-reap-kbal-spean/6.jpg?v=083b93c5", "photos/siem-reap-kitchen24/2.jpg?v=5bb9ea29", "photos/siem-reap-kitchen24/5.jpg?v=d89659ef", "photos/siem-reap-kulen/1.jpg?v=d17cea68", "photos/siem-reap-kulen/2.jpg?v=e68690db", "photos/siem-reap-kulen/4.jpg?v=3fb2a70c", "photos/siem-reap-kulen/6.jpg?v=044a5f2a", "photos/siem-reap-landmine/1.jpg?v=70840ea0", "photos/siem-reap-landmine/3.jpg?v=d9e7cc02", "photos/siem-reap-landmine/5.jpg?v=b0abbdcc", "photos/siem-reap-landmine/6.jpg?v=e849cef9", "photos/siem-reap-neak-pean/1.jpg?v=1794b318", "photos/siem-reap-neak-pean/2.jpg?v=8e7ced79", "photos/siem-reap-neak-pean/3.jpg?v=66d065f1", "photos/siem-reap-neak-pean/5.jpg?v=33e5c30a", "photos/siem-reap-phare/1.jpg?v=25f7948e", "photos/siem-reap-phare/2.jpg?v=729b4645", "photos/siem-reap-phare/3.jpg?v=11d05ab3", "photos/siem-reap-phare/6.jpg?v=b3b61b8b", "photos/siem-reap-phsar-leu/2.jpg?v=5dd912e0", "photos/siem-reap-phsar-leu/3.jpg?v=252246de", "photos/siem-reap-phsar-leu/5.jpg?v=cc74c3a7", "photos/siem-reap-phsar-leu/6.jpg?v=44752de6", "photos/siem-reap-pre-rup/1.jpg?v=cca875e5", "photos/siem-reap-pre-rup/3.jpg?v=1e98784d", "photos/siem-reap-pre-rup/4.jpg?v=54dcb40a", "photos/siem-reap-pre-rup/6.jpg?v=cf81dd2e", "photos/siem-reap-preah-khan/1.jpg?v=0e50724f", "photos/siem-reap-preah-khan/3.jpg?v=29562b62", "photos/siem-reap-preah-khan/4.jpg?v=dd59af02", "photos/siem-reap-preah-ko/1.jpg?v=a6150715", "photos/siem-reap-preah-ko/3.jpg?v=aa12c833", "photos/siem-reap-preah-ko/4.jpg?v=01619eb0", "photos/siem-reap-preah-ko/5.jpg?v=adeed0c9", "photos/siem-reap-prom-rath/1.jpg?v=ba58ebd3", "photos/siem-reap-prom-rath/3.jpg?v=ccea221b", "photos/siem-reap-prom-rath/5.jpg?v=31cf42bf", "photos/siem-reap-prom-rath/6.jpg?v=92aa2404", "photos/siem-reap-riverside/2.jpg?v=e35e27c0", "photos/siem-reap-riverside/3.jpg?v=706af66f", "photos/siem-reap-riverside/4.jpg?v=4b4037a4", "photos/siem-reap-riverside/6.jpg?v=3ed08bc2", "photos/siem-reap-roluos-bakong/1.jpg?v=dd8da045", "photos/siem-reap-roluos-bakong/2.jpg?v=750e11ef", "photos/siem-reap-roluos-bakong/3.jpg?v=c252287c", "photos/siem-reap-silk-farm/1.jpg?v=252a857c", "photos/siem-reap-silk-farm/2.jpg?v=fa17a6fe", "photos/siem-reap-silk-farm/3.jpg?v=48158bc8", "photos/siem-reap-silk-farm/6.jpg?v=197df611", "photos/siem-reap-ta-prohm/1.jpg?v=451a0af3", "photos/siem-reap-ta-prohm/2.jpg?v=6997bb2e", "photos/siem-reap-ta-prohm/5.jpg?v=fbc47b0f", "photos/siem-reap-tevy/1.jpg?v=b623292f", "photos/siem-reap-tevy/4.jpg?v=1acefb5f", "photos/siem-reap-tevy/6.jpg?v=ab6dc1a3", "photos/siem-reap-try-me/1.jpg?v=ba32bf1c", "photos/siem-reap-try-me/3.jpg?v=6a943b25", "photos/siem-reap-try-me/5.jpg?v=168d26ee", "photos/siem-reap-try-me/6.jpg?v=b6bb6b4e", "photos/siem-reap-war-museum/1.jpg?v=fc2e754f", "photos/siem-reap-war-museum/2.jpg?v=41d58ecd", "photos/siem-reap-war-museum/3.jpg?v=767e070a", "photos/siem-reap-war-museum/4.jpg?v=53e025d5", "photos/siem-reap-west-baray/1.jpg?v=82c0ba9c", "photos/siem-reap-west-baray/3.jpg?v=e90c52a1", "photos/siem-reap-west-baray/5.jpg?v=f97da863", "photos/t1-sea-1-siem-reap-angkor-national-museum/1.jpg?v=293d3ad8", "photos/t1-sea-1-siem-reap-angkor-national-museum/4.jpg?v=aa801190", "photos/t1-sea-1-siem-reap-banteay-srei/1.jpg?v=e87f10b2", "photos/t1-sea-1-siem-reap-banteay-srei/3.jpg?v=a1a170ea", "photos/t1-sea-1-siem-reap-banteay-srei/5.jpg?v=dfb15d84", "photos/t1-sea-1-siem-reap-bayon/1.jpg?v=dbdace0b", "photos/t1-sea-1-siem-reap-bayon/5.jpg?v=d01d3b4f", "photos/t1-sea-1-siem-reap-phnom-bakheng/1.jpg?v=86ef54e2", "photos/t1-sea-1-siem-reap-phnom-bakheng/6.jpg?v=529a3949"], "bytes": 16001675}};

  function shouldRegisterSw(loc) {
    if (!loc) return false;
    const search = String(loc.search || '');
    if (/(?:^|[?&])sw=1(?:&|$)/.test(search)) return true;
    const proto = String(loc.protocol || '');
    const host = String(loc.hostname || '').toLowerCase();
    if (proto !== 'https:') return false;
    if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]') return false;
    return true;
  }

  function formatBytes(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return '';
    if (n < 1024 * 1024) return `약 ${Math.max(1, Math.round(n / 1024))}KB`;
    const mb = n / (1024 * 1024);
    return `약 ${mb >= 10 ? Math.round(mb) : mb.toFixed(1).replace(/\.0$/, '')}MB`;
  }

  function collectCityPhotos(cityId, data, meta) {
    const m = meta && cityId ? meta[cityId] : null;
    if (m && Array.isArray(m.files)) {
      return { files: [...new Set(m.files.filter(Boolean))], bytes: Number(m.bytes) || 0, hasRealSize: true };
    }
    const set = new Set();
    const add = u => { if (typeof u === 'string' && u.trim()) set.add(u.trim()); };
    if (data) {
      add(data.cover);
      for (const p of data.places || []) {
        for (const ph of p?.photos || []) add(ph);
      }
      for (const s of data.stories || []) {
        add(s?.cover);
        for (const sc of s?.scenes || []) {
          for (const st of sc?.steps || []) add(st?.img);
          for (const cl of sc?.cols || []) add(cl?.img);
        }
      }
    }
    return { files: [...set], bytes: 0, hasRealSize: false };
  }

  const OfflineLogic = { PHOTO_CACHE, shouldRegisterSw, formatBytes, collectCityPhotos };
  if (typeof module !== 'undefined' && module.exports) module.exports = OfflineLogic;

  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  /* 1. Service Worker 등록 */
  if ('serviceWorker' in navigator && shouldRegisterSw(window.location)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
    });
  }

  /* 2. 오프라인 안내 줄 */
  function ensureOfflineBar() {
    let bar = document.getElementById('off-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'off-bar';
      bar.className = 'off-bar';
      bar.setAttribute('role', 'status');
      bar.textContent = '오프라인 · 저장된 내용으로 보는 중';
      const top = document.getElementById('top');
      if (top && top.parentNode) top.parentNode.insertBefore(bar, top.nextSibling);
      else document.body.prepend(bar);
    }
    bar.hidden = navigator.onLine !== false;
  }
  window.addEventListener('online', ensureOfflineBar);
  window.addEventListener('offline', ensureOfflineBar);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensureOfflineBar);
  else ensureOfflineBar();

  /* 3. 도시 사진 저장 UI (준비 페이지 #info/p) */
  let activeTask = null;

  function renderPhotoSaver(cityId, data) {
    const info = collectCityPhotos(cityId, data, PHOTO_META);
    const total = info.files.length;
    if (!total) return '';
    const sizeText = info.hasRealSize && info.bytes > 0 ? ` · ${formatBytes(info.bytes)}` : '';
    return `<section class="off-box" data-off-city="${cityId}">
      <div class="off-hd">
        <div>
          <b>오프라인 사진 저장</b>
          <p class="sub sm num">사진 ${total}장${sizeText}</p>
        </div>
        <div class="off-acts">
          <button type="button" class="btn main" data-off-save>사진 저장</button>
          <button type="button" class="btn" data-off-cancel hidden>취소</button>
        </div>
      </div>
      <p class="sub sm off-st" data-off-status>지도는 한 번 본 구역이 자동으로 저장됩니다.</p>
    </section>`;
  }

  async function mountPhotoSaver(root, cityId, data) {
    const box = root?.querySelector?.('[data-off-city]');
    if (!box) return;
    const btnSave = box.querySelector('[data-off-save]');
    const btnCancel = box.querySelector('[data-off-cancel]');
    const statusEl = box.querySelector('[data-off-status]');
    const info = collectCityPhotos(cityId, data, PHOTO_META);
    const files = info.files;
    const total = files.length;
    const mapNote = '지도는 한 번 본 구역이 자동으로 저장됩니다.';

    if (!('caches' in window)) {
      btnSave.disabled = true;
      statusEl.textContent = '이 브라우저에서는 오프라인 저장을 쓸 수 없습니다.';
      return;
    }

    const countCached = async () => {
      try {
        const cache = await caches.open(PHOTO_CACHE);
        let done = 0;
        for (const f of files) {
          const hit = await cache.match(f);
          if (hit) done++;
        }
        return done;
      } catch {
        return 0;
      }
    };

    const refreshState = async () => {
      const done = await countCached();
      if (done >= total) {
        btnSave.textContent = '사진 저장 완료';
        btnSave.classList.remove('main');
        btnSave.classList.add('on');
        statusEl.textContent = `${done}/${total} 저장됨 · ${mapNote}`;
      } else if (done > 0) {
        btnSave.textContent = '이어서 저장';
        btnSave.classList.add('main');
        btnSave.classList.remove('on');
        statusEl.textContent = `${done}/${total} 저장됨 · ${mapNote}`;
      } else {
        btnSave.textContent = '사진 저장';
        btnSave.classList.add('main');
        btnSave.classList.remove('on');
        statusEl.textContent = mapNote;
      }
    };

    await refreshState();

    btnCancel.onclick = () => {
      if (activeTask) activeTask.cancelled = true;
    };

    btnSave.onclick = async () => {
      if (activeTask && !activeTask.cancelled) return;
      if (navigator.onLine === false) {
        statusEl.textContent = '오프라인 상태입니다. 인터넷에 연결되면 저장할 수 있습니다.';
        return;
      }
      const task = { cancelled: false };
      activeTask = task;
      btnSave.disabled = true;
      btnCancel.hidden = false;

      try {
        const cache = await caches.open(PHOTO_CACHE);
        let done = 0;
        const missing = [];
        for (const f of files) {
          if (await cache.match(f)) done++;
          else missing.push(f);
        }
        statusEl.textContent = `${done}/${total} 저장 중…`;

        let quotaFull = false;
        let failed = 0;
        const CONC = 4;
        let idx = 0;

        const worker = async () => {
          while (idx < missing.length && !task.cancelled && !quotaFull) {
            const url = missing[idx++];
            try {
              const res = await fetch(url);
              if (res.ok) {
                await cache.put(url, res);
                done++;
              } else {
                failed++;
              }
            } catch (err) {
              if (err && (err.name === 'QuotaExceededError' || /quota/i.test(String(err.message || '')))) {
                quotaFull = true;
              } else {
                failed++;
              }
            }
            statusEl.textContent = `${done}/${total} 저장 중…`;
          }
        };

        await Promise.all(Array.from({ length: Math.min(CONC, missing.length) }, worker));

        if (quotaFull) {
          statusEl.textContent = `저장 공간이 부족합니다 (${done}/${total} 저장됨).`;
        } else if (task.cancelled) {
          statusEl.textContent = `저장을 멈췄습니다 (${done}/${total}). 다시 누르면 이어서 저장합니다.`;
          btnSave.textContent = '이어서 저장';
        } else if (done >= total) {
          btnSave.textContent = '사진 저장 완료';
          btnSave.classList.remove('main');
          btnSave.classList.add('on');
          statusEl.textContent = `${done}/${total} 저장 완료 · ${mapNote}`;
          if (PHOTO_META) {
            const allFiles = [...new Set(Object.values(PHOTO_META).flatMap(m => m?.files || []).filter(Boolean))];
            try {
              navigator.serviceWorker?.controller?.postMessage({ type: 'PRUNE_PHOTOS', files: allFiles });
            } catch {}
          }
        } else {
          btnSave.textContent = '이어서 저장';
          statusEl.textContent = `${done}/${total} 저장됨${failed ? ` (${failed}장 못 불러옴)` : ''} · ${mapNote}`;
        }
      } catch (err) {
        if (err && err.name === 'QuotaExceededError') {
          statusEl.textContent = '저장 공간이 부족합니다.';
        } else {
          statusEl.textContent = '저장 중 문제가 생겼습니다.';
        }
      } finally {
        btnSave.disabled = false;
        btnCancel.hidden = true;
        if (activeTask === task) activeTask = null;
      }
    };
  }

  window.TripOffline = {
    ...OfflineLogic,
    renderPhotoSaver,
    mountPhotoSaver
  };
})();
