/* 새 여행 화면(new/) 전용 Service Worker. 기존 /trip-planner/ 앱과 캐시는 건드리지 않는다. */
const CACHE_PREFIX = 'trip-new-';
const CACHE_VERSION = 'f8b8689d1e';
const SHELL_FILES = [
  './app.css?v=f8b8689d1e',
  './app.js?v=f8b8689d1e',
  './common.js?v=f8b8689d1e',
  './data/bangkok.js?v=f8b8689d1e',
  './data/battambang.js?v=f8b8689d1e',
  './data/cities.js?v=f8b8689d1e',
  './data/ho-chi-minh.js?v=f8b8689d1e',
  './data/kampot.js?v=f8b8689d1e',
  './data/kuala-lumpur.js?v=f8b8689d1e',
  './data/luang-prabang.js?v=f8b8689d1e',
  './data/phnom-penh.js?v=f8b8689d1e',
  './data/siem-reap.js?v=f8b8689d1e',
  './data/transit.js?v=f8b8689d1e',
  './data/trip.js?v=f8b8689d1e',
  './icon.svg',
  './index.html',
  './locate.js?v=f8b8689d1e',
  './manifest.webmanifest',
  './offline.js?v=f8b8689d1e',
  './story.js?v=f8b8689d1e',
  './sync.js?v=f8b8689d1e',
  './transit.js?v=f8b8689d1e',
  './trip.js?v=f8b8689d1e'
];
const PHOTO_FILES = [
  './photos/bangkok-ann-kua-gai/1.jpg?v=5afe17be',
  './photos/bangkok-ann-kua-gai/5.jpg?v=4abaeb26',
  './photos/bangkok-artist-house/1.jpg?v=2143e434',
  './photos/bangkok-artist-house/2.jpg?v=9f29c497',
  './photos/bangkok-artist-house/3.jpg?v=5dde702e',
  './photos/bangkok-ban-bat/1.jpg?v=b50a55c8',
  './photos/bangkok-ban-bat/2.jpg?v=ea41887d',
  './photos/bangkok-ban-bat/5.jpg?v=30d1fe1b',
  './photos/bangkok-bang-kachao/2.jpg?v=0e2c85ce',
  './photos/bangkok-bang-kachao/4.jpg?v=6f6dc81a',
  './photos/bangkok-bang-kachao/5.jpg?v=a7aa95f5',
  './photos/bangkok-bang-nam-phueng/3.jpg?v=e5e86b86',
  './photos/bangkok-bang-nam-phueng/5.jpg?v=1cd2ffcf',
  './photos/bangkok-boat-noodle/1.jpg?v=c26d65f1',
  './photos/bangkok-boat-noodle/2.jpg?v=4d1d4975',
  './photos/bangkok-charoen-saeng/1.jpg?v=f6ca2e4b',
  './photos/bangkok-charoen-saeng/3.jpg?v=40800037',
  './photos/bangkok-charoen-saeng/4.jpg?v=b572a49a',
  './photos/bangkok-chatuchak-weekend-market/1.jpg?v=9cd4b424',
  './photos/bangkok-chatuchak-weekend-market/2.jpg?v=d38188a9',
  './photos/bangkok-democracy/1.jpg?v=64a32171',
  './photos/bangkok-democracy/2.jpg?v=78dd27f0',
  './photos/bangkok-fai-ta-lu/1.jpg?v=47add54d',
  './photos/bangkok-fai-ta-lu/2.jpg?v=cc545cb8',
  './photos/bangkok-fai-ta-lu/3.jpg?v=34a86493',
  './photos/bangkok-go-ang/2.jpg?v=f63d5fca',
  './photos/bangkok-go-ang/3.jpg?v=a35be388',
  './photos/bangkok-go-ang/4.jpg?v=251ce669',
  './photos/bangkok-golden-mount/2.jpg?v=c437607a',
  './photos/bangkok-golden-mount/4.jpg?v=1f4509b2',
  './photos/bangkok-golden-mount/6.jpg?v=6bb7f028',
  './photos/bangkok-grand-palace/1.jpg?v=0d22a17c',
  './photos/bangkok-grand-palace/2.jpg?v=afc5b8b6',
  './photos/bangkok-grand-palace/3.jpg?v=3a8a680a',
  './photos/bangkok-grand-palace/4.jpg?v=c962bce7',
  './photos/bangkok-jeh-o/1.jpg?v=c284b4e1',
  './photos/bangkok-jeh-o/3.jpg?v=9d7ff901',
  './photos/bangkok-jeh-o/4.jpg?v=fd3d1764',
  './photos/bangkok-jek-pui/3.jpg?v=fc605490',
  './photos/bangkok-jek-pui/4.jpg?v=db1794cf',
  './photos/bangkok-jim-thompson/1.jpg?v=2aed47a5',
  './photos/bangkok-jim-thompson/2.jpg?v=2b667561',
  './photos/bangkok-k-panich/1.jpg?v=a1ae8a67',
  './photos/bangkok-k-panich/4.jpg?v=180a0c95',
  './photos/bangkok-karim-mataba/1.jpg?v=2cd356ab',
  './photos/bangkok-karim-mataba/5.jpg?v=1aa082f3',
  './photos/bangkok-khlong-toei/1.jpg?v=fe97bb04',
  './photos/bangkok-khlong-toei/6.jpg?v=b8fb086f',
  './photos/bangkok-krua-apsorn/3.jpg?v=1a66ff2d',
  './photos/bangkok-krua-apsorn/5.jpg?v=a60d5637',
  './photos/bangkok-kudichin-museum/1.jpg?v=a42e403f',
  './photos/bangkok-kudichin/3.jpg?v=de668d69',
  './photos/bangkok-kudichin/4.jpg?v=de2785f1',
  './photos/bangkok-lim-lao-ngow/1.jpg?v=bdeefac2',
  './photos/bangkok-lim-lao-ngow/3.jpg?v=3c72067b',
  './photos/bangkok-lim-lao-ngow/4.jpg?v=1c28699c',
  './photos/bangkok-loha-prasat/1.jpg?v=276df395',
  './photos/bangkok-loha-prasat/5.jpg?v=56de7a80',
  './photos/bangkok-loha-prasat/6.jpg?v=554748d4',
  './photos/bangkok-mahakan/1.jpg?v=ced386fb',
  './photos/bangkok-mahakan/2.jpg?v=0e79c9f7',
  './photos/bangkok-media/burmese-map.jpg?v=42c20d96',
  './photos/bangkok-media/khlong-1907.jpg?v=3ee05421',
  './photos/bangkok-media/moto-taxi.jpg?v=56e1424b',
  './photos/bangkok-media/sathon-1946.jpg?v=dde1789e',
  './photos/bangkok-media/silom-1967.jpg?v=b56ca6f6',
  './photos/bangkok-media/yaowarat-1945.jpg?v=f4d03205',
  './photos/bangkok-nai-ek/1.jpg?v=9f96f15f',
  './photos/bangkok-nai-ek/6.jpg?v=93fd0bc5',
  './photos/bangkok-nai-mong/3.jpg?v=843000e0',
  './photos/bangkok-nai-mong/6.jpg?v=c74f21cd',
  './photos/bangkok-national-museum/1.jpg?v=2d319123',
  './photos/bangkok-national-museum/3.jpg?v=262515fd',
  './photos/bangkok-national-museum/5.jpg?v=cd54a27c',
  './photos/bangkok-on-lok-yun/2.jpg?v=45e43b0d',
  './photos/bangkok-on-lok-yun/5.jpg?v=8522c111',
  './photos/bangkok-pak-khlong/4.jpg?v=ff9391c1',
  './photos/bangkok-pak-khlong/5.jpg?v=067b911f',
  './photos/bangkok-rajadamnern/3.jpg?v=8405b57c',
  './photos/bangkok-rajadamnern/4.jpg?v=d28afaac',
  './photos/bangkok-royal-barges/2.jpg?v=1622c16b',
  './photos/bangkok-royal-barges/4.jpg?v=f0a9f504',
  './photos/bangkok-royal-barges/6.jpg?v=5e563989',
  './photos/bangkok-rung-rueang/1.jpg?v=7c331fd4',
  './photos/bangkok-rung-rueang/3.jpg?v=02e0d330',
  './photos/bangkok-saensaep/1.jpg?v=71587270',
  './photos/bangkok-saensaep/2.jpg?v=ea404c6f',
  './photos/bangkok-saensaep/4.jpg?v=18d30677',
  './photos/bangkok-sampheng/1.jpg?v=32f88ff9',
  './photos/bangkok-sampheng/2.jpg?v=8609bbe9',
  './photos/bangkok-sampheng/5.jpg?v=fdcee171',
  './photos/bangkok-siriraj/4.jpg?v=fc16ae19',
  './photos/bangkok-siriraj/6.jpg?v=7795cf88',
  './photos/bangkok-song-wat/1.jpg?v=8932b0b3',
  './photos/bangkok-song-wat/4.jpg?v=e73e5bdc',
  './photos/bangkok-song-wat/6.jpg?v=5c1605ae',
  './photos/bangkok-tai-hong-kong/2.jpg?v=585114e0',
  './photos/bangkok-ten-suns/1.jpg?v=2ce45e20',
  './photos/bangkok-ten-suns/3.jpg?v=deddb100',
  './photos/bangkok-thanusingha/2.jpg?v=1f32e9b9',
  './photos/bangkok-thanusingha/4.jpg?v=20427151',
  './photos/bangkok-thipsamai/1.jpg?v=0bb38ea2',
  './photos/bangkok-thipsamai/4.jpg?v=39e104b4',
  './photos/bangkok-wat-arun/1.jpg?v=a1f8d558',
  './photos/bangkok-wat-arun/2.jpg?v=a0ddee62',
  './photos/bangkok-wat-arun/4.jpg?v=4a14f312',
  './photos/bangkok-wat-mangkon/2.jpg?v=a6635d89',
  './photos/bangkok-wat-mangkon/6.jpg?v=94fbba0f',
  './photos/bangkok-wat-pho/2.jpg?v=59b74ef7',
  './photos/bangkok-wat-pho/3.jpg?v=0947070b',
  './photos/bangkok-wat-pho/6.jpg?v=917dc2c0',
  './photos/bangkok-wat-traimit/1.jpg?v=58c823da',
  './photos/bangkok-wat-traimit/4.jpg?v=ec77d77a',
  './photos/bangkok-yaowarat/2.jpg?v=447c6fa6',
  './photos/bangkok-yaowarat/3.jpg?v=76edfeb5',
  './photos/bangkok-yaowarat/4.jpg?v=c7a7b29c',
  './photos/battambang-banan-bamboo-train/1.jpg?v=4a2ab071',
  './photos/battambang-banan-bamboo-train/5.jpg?v=1ad42b23',
  './photos/battambang-bat-cave-phnom-sampeau/1.jpg?v=36e392d8',
  './photos/battambang-bat-cave-phnom-sampeau/5.jpg?v=cc5bdeed',
  './photos/battambang-battambang-provincial-museum/1.jpg?v=82b7ddb1',
  './photos/battambang-battambang-provincial-museum/4.jpg?v=ab0a30f7',
  './photos/battambang-battambang-provincial-museum/5.jpg?v=0668aa52',
  './photos/battambang-cafe-eden/1.jpg?v=63aa82b8',
  './photos/battambang-cafe-eden/2.jpg?v=a2062eb8',
  './photos/battambang-cafe-hoc/1.jpg?v=81670911',
  './photos/battambang-cafe-hoc/2.jpg?v=b6a48da3',
  './photos/battambang-cafe-hoc/4.jpg?v=c0d98c77',
  './photos/battambang-coconut-lyly/1.jpg?v=7973ad59',
  './photos/battambang-coconut-lyly/2.jpg?v=44e22800',
  './photos/battambang-coconut-lyly/3.jpg?v=291e6238',
  './photos/battambang-jaan-bai/1.jpg?v=9a652d1c',
  './photos/battambang-jaan-bai/2.jpg?v=98d577a9',
  './photos/battambang-jaan-bai/3.jpg?v=e3ce9520',
  './photos/battambang-jaan-bai/5.jpg?v=9f4149fa',
  './photos/battambang-lan-chov-khorko-miteanh/1.jpg?v=cc34b81e',
  './photos/battambang-locals-restaurant-wat-kor/1.jpg?v=907b9a69',
  './photos/battambang-mee-kiew-bei-lveng/2.jpg?v=e798ce67',
  './photos/battambang-mee-kiew-bei-lveng/3.jpg?v=54d826c1',
  './photos/battambang-mee-kiew-bei-lveng/4.jpg?v=16073409',
  './photos/battambang-mrs-bun-roeung-ancient-house/2.jpg?v=caed0ceb',
  './photos/battambang-mrs-bun-roeung-ancient-house/3.jpg?v=eeb8618e',
  './photos/battambang-mrs-bun-roeung-ancient-house/4.jpg?v=58652580',
  './photos/battambang-old-governor-residence/1.jpg?v=b251740e',
  './photos/battambang-old-governor-residence/3.jpg?v=9ab6a8e7',
  './photos/battambang-old-governor-residence/4.jpg?v=d50b9a22',
  './photos/battambang-phare-ponleu-selpak/2.jpg?v=ceff7f29',
  './photos/battambang-phare-ponleu-selpak/4.jpg?v=29dbc223',
  './photos/battambang-phnom-banan-vineyard/1.jpg?v=45d4a27c',
  './photos/battambang-phnom-sampeau-killing-caves/1.jpg?v=b4bbf914',
  './photos/battambang-phnom-sampeau-killing-caves/2.jpg?v=5cc6db9c',
  './photos/battambang-phnom-sampeau-killing-caves/3.jpg?v=17f37b5e',
  './photos/battambang-psar-nat/1.jpg?v=6ed0bdf2',
  './photos/battambang-psar-nat/2.jpg?v=b3852299',
  './photos/battambang-psar-nat/3.jpg?v=fce35575',
  './photos/battambang-rice-paper-kralan-villages/3.jpg?v=51bedb31',
  './photos/battambang-rice-paper-kralan-villages/5.jpg?v=f9964c77',
  './photos/battambang-rice-paper-kralan-villages/6.jpg?v=840e68ac',
  './photos/battambang-romcheik-5-artspace/5.jpg?v=f5020e87',
  './photos/battambang-romcheik-5-artspace/6.jpg?v=f008149d',
  './photos/battambang-smokin-pot/5.jpg?v=f70c3cdb',
  './photos/battambang-smokin-pot/6.jpg?v=51419f89',
  './photos/battambang-wat-banan/1.jpg?v=ddce3fb7',
  './photos/battambang-wat-banan/2.jpg?v=2d3758cf',
  './photos/battambang-wat-banan/3.jpg?v=2aca1d90',
  './photos/battambang-wat-banan/4.jpg?v=2a9085d8',
  './photos/battambang-wat-banan/5.jpg?v=146ddb2a',
  './photos/battambang-wat-ek-phnom/1.jpg?v=0f768c88',
  './photos/battambang-wat-ek-phnom/3.jpg?v=28eea807',
  './photos/battambang-wat-ek-phnom/4.jpg?v=409a3d4e',
  './photos/battambang-wat-kor-village/2.jpg?v=caed0ceb',
  './photos/battambang-wat-samrong-knong/2.jpg?v=91de2fd0',
  './photos/battambang-wat-samrong-knong/5.jpg?v=2195597c',
  './photos/battambang-white-rose-restaurant/1.jpg?v=238a53e5',
  './photos/battambang-white-rose-restaurant/2.jpg?v=b276465b',
  './photos/battambang-white-rose-restaurant/3.jpg?v=285fce6c',
  './photos/chiang-mai-wat-chedi-luang/1.jpg?v=25b2e7da',
  './photos/chiang-mai-wat-phra-that-doi-suthep/1.jpg?v=4c047738',
  './photos/chiang-mai-wat-phra-that-doi-suthep/2.jpg?v=5effc988',
  './photos/george-town-armenian-street/1.jpg?v=d9b4c981',
  './photos/george-town-armenian-street/2.jpg?v=b4f2410b',
  './photos/hero-sea-0/1.jpg?v=26f8541f',
  './photos/hero-sea-0/2.jpg?v=3218b544',
  './photos/hero-sea-1/1.jpg?v=686805b6',
  './photos/hero-sea-1/2.jpg?v=ac506992',
  './photos/hero-sea-3/1.jpg?v=0273d823',
  './photos/hero-sea-3/2.jpg?v=a20b842f',
  './photos/hero-sea-32/1.jpg?v=db3b8577',
  './photos/hero-sea-32/2.jpg?v=6591a808',
  './photos/hero-sea-33/1.jpg?v=9096ac98',
  './photos/hero-sea-33/2.jpg?v=f0d2e723',
  './photos/hero-sea-34/1.jpg?v=4e63e99e',
  './photos/hero-sea-34/2.jpg?v=37521363',
  './photos/hero-sea-35/1.jpg?v=d36e7fde',
  './photos/hero-sea-35/2.jpg?v=bf09766c',
  './photos/hero-sea-4/1.jpg?v=f55fed19',
  './photos/hero-sea-4/2.jpg?v=22f7734d',
  './photos/hero-sea-43/1.jpg?v=02c534d7',
  './photos/hero-sea-43/2.jpg?v=54f5ec26',
  './photos/hero-sea-62/1.jpg?v=5e30421f',
  './photos/hero-sea-62/2.jpg?v=d2253a80',
  './photos/hero-sea-63/1.jpg?v=aed49b3a',
  './photos/hero-sea-63/2.jpg?v=d9e359a2',
  './photos/hero-sea-64/1.jpg?v=f45a2bbd',
  './photos/hero-sea-64/2.jpg?v=155ab867',
  './photos/hero-sea-65/1.jpg?v=8c06908f',
  './photos/hero-sea-65/2.jpg?v=339b1aa0',
  './photos/hero-sea-66/1.jpg?v=01ec694d',
  './photos/hero-sea-66/2.jpg?v=a4e8dd4f',
  './photos/hero-sea-67/1.jpg?v=56956868',
  './photos/hero-sea-67/2.jpg?v=dae8a420',
  './photos/hero-sea-68/1.jpg?v=c3461d11',
  './photos/hero-sea-69/1.jpg?v=a1b326df',
  './photos/hero-sea-69/2.jpg?v=7d2ad199',
  './photos/hero-sea-70/1.jpg?v=9fe898e8',
  './photos/hero-sea-70/2.jpg?v=7bd787fc',
  './photos/hero-sea-72/1.jpg?v=0ae04872',
  './photos/hero-sea-72/2.jpg?v=8e25dfe1',
  './photos/hero-sea-75/1.jpg?v=0aa9e1cd',
  './photos/hero-sea-75/2.jpg?v=1b016e49',
  './photos/hero-sea-77/1.jpg?v=ac3f61a1',
  './photos/hero-sea-77/2.jpg?v=628c005b',
  './photos/hero-sea-91/1.jpg?v=f3bcbed9',
  './photos/hero-sea-91/2.jpg?v=ab442a12',
  './photos/hero-sea-92/1.jpg?v=7a5ca4ba',
  './photos/hero-sea-92/2.jpg?v=00e5d020',
  './photos/hero-sea-93/1.jpg?v=0da0a2ef',
  './photos/hero-sea-93/2.jpg?v=f0afe4f6',
  './photos/hero-th-0/1.jpg?v=ec3b68b4',
  './photos/hero-th-1/1.jpg?v=b6158730',
  './photos/hero-th-1/2.jpg?v=1166ab9f',
  './photos/hero-th-100/1.jpg?v=c557d962',
  './photos/hero-th-100/2.jpg?v=d7c408dd',
  './photos/hero-th-101/1.jpg?v=a7f0a3b8',
  './photos/hero-th-101/2.jpg?v=0dd96bee',
  './photos/hero-th-102/1.jpg?v=347bc3c0',
  './photos/hero-th-102/2.jpg?v=9b73be1f',
  './photos/hero-th-105/1.jpg?v=70973604',
  './photos/hero-th-105/2.jpg?v=6081f1b7',
  './photos/hero-th-109/1.jpg?v=f00c2c43',
  './photos/hero-th-109/2.jpg?v=78fd16d8',
  './photos/hero-th-111/1.jpg?v=85971cd2',
  './photos/hero-th-111/2.jpg?v=98b3140e',
  './photos/hero-th-120/1.jpg?v=608817fd',
  './photos/hero-th-120/2.jpg?v=be64c339',
  './photos/hero-th-122/1.jpg?v=b14cd4e4',
  './photos/hero-th-124/1.jpg?v=46cddc5d',
  './photos/hero-th-124/2.jpg?v=246854ee',
  './photos/hero-th-30/1.jpg?v=de10dcd9',
  './photos/hero-th-30/2.jpg?v=95d42b0e',
  './photos/hero-th-32/1.jpg?v=fba30622',
  './photos/hero-th-32/2.jpg?v=8353a4c1',
  './photos/hero-th-33/1.jpg?v=29533ecc',
  './photos/hero-th-34/1.jpg?v=6c61cf8e',
  './photos/hero-th-35/1.jpg?v=5f805898',
  './photos/hero-th-35/2.jpg?v=a0b51f68',
  './photos/hero-th-36/1.jpg?v=72a13890',
  './photos/hero-th-36/2.jpg?v=5a0628b5',
  './photos/hero-th-37/1.jpg?v=08ae72be',
  './photos/hero-th-37/2.jpg?v=2093ac8b',
  './photos/hero-th-38/1.jpg?v=5f004d99',
  './photos/hero-th-38/2.jpg?v=145d60a4',
  './photos/hero-th-39/1.jpg?v=59013a96',
  './photos/hero-th-39/2.jpg?v=59553a37',
  './photos/hero-th-40/1.jpg?v=96041deb',
  './photos/hero-th-40/2.jpg?v=7692b30a',
  './photos/hero-th-51/1.jpg?v=b1d23312',
  './photos/hero-th-56/1.jpg?v=05e5e793',
  './photos/hero-th-56/2.jpg?v=acba227f',
  './photos/hero-th-66/1.jpg?v=0eff2b16',
  './photos/hero-th-66/2.jpg?v=caf5f3ce',
  './photos/hero-th-67/1.jpg?v=fd4a63f0',
  './photos/hero-th-67/2.jpg?v=aaafac9f',
  './photos/hero-th-68/1.jpg?v=b3e301f6',
  './photos/hero-th-7/1.jpg?v=a4d088e9',
  './photos/hero-th-71/1.jpg?v=c2b083ac',
  './photos/hero-th-71/2.jpg?v=a741166b',
  './photos/hero-th-74/1.jpg?v=3b8817f3',
  './photos/hero-th-75/1.jpg?v=8724a372',
  './photos/hero-th-75/2.jpg?v=c22c27c1',
  './photos/hero-th-76/1.jpg?v=982ce4a6',
  './photos/hero-th-76/2.jpg?v=a97845a8',
  './photos/hero-th-81/1.jpg?v=7a1eba5a',
  './photos/hero-th-81/2.jpg?v=47357d1e',
  './photos/hero-th-83/1.jpg?v=d2aaec77',
  './photos/hero-th-83/2.jpg?v=74538a17',
  './photos/hero-th-87/1.jpg?v=d54a60ce',
  './photos/hero-th-87/2.jpg?v=7e474de8',
  './photos/hero-th-88/1.jpg?v=76f851d5',
  './photos/hero-th-88/2.jpg?v=a38c4e25',
  './photos/hero-th-90/1.jpg?v=b335d6ab',
  './photos/hero-th-90/2.jpg?v=a3a32edc',
  './photos/hero-th-92/1.jpg?v=14ba008b',
  './photos/hero-th-92/2.jpg?v=9fbffdf1',
  './photos/hero-th-98/1.jpg?v=5a9d5e87',
  './photos/hero-th-99/1.jpg?v=0087ed65',
  './photos/hero-vn-29/1.jpg?v=59d005c5',
  './photos/hero-vn-33/1.jpg?v=21b6b3a7',
  './photos/hero-vn-33/2.jpg?v=d7685973',
  './photos/hero-vn-34/1.jpg?v=eb1dbc43',
  './photos/hero-vn-34/2.jpg?v=5aec7e64',
  './photos/hero-vn-37/1.jpg?v=c0edef96',
  './photos/hero-vn-37/2.jpg?v=91d25236',
  './photos/hero-vn-40/1.jpg?v=449678d7',
  './photos/hero-vn-40/2.jpg?v=a40c61cf',
  './photos/hero-vn-45/1.jpg?v=e65ffb82',
  './photos/hero-vn-45/2.jpg?v=c59f501f',
  './photos/hero-vn-50/1.jpg?v=717adac1',
  './photos/hero-vn-50/2.jpg?v=ef13f99e',
  './photos/hero-vn-54/1.jpg?v=9c272c16',
  './photos/hero-vn-54/2.jpg?v=862b9884',
  './photos/hero-vn-58/1.jpg?v=7c01f8a6',
  './photos/hero-vn-58/2.jpg?v=a0afbeff',
  './photos/hero-vn-61/1.jpg?v=c78eb363',
  './photos/hero-vn-63/1.jpg?v=f953c83a',
  './photos/hero-vn-63/2.jpg?v=85c247b7',
  './photos/hero-vn-64/1.jpg?v=029332db',
  './photos/hero-vn-64/2.jpg?v=61c63735',
  './photos/hero-vn-67/1.jpg?v=84005782',
  './photos/hero-vn-67/2.jpg?v=b6c0bc45',
  './photos/hero-vn-68/1.jpg?v=6366f12b',
  './photos/hero-vn-68/2.jpg?v=d307adb7',
  './photos/hero-vn-69/1.jpg?v=eec856ad',
  './photos/hero-vn-69/2.jpg?v=4f2dd80b',
  './photos/hero-vn-71/1.jpg?v=39880ace',
  './photos/hero-vn-74/1.jpg?v=ac0037a5',
  './photos/hero-vn-74/2.jpg?v=8f93424d',
  './photos/hero-vn-75/1.jpg?v=dc8571f1',
  './photos/hero-vn-79/1.jpg?v=352bacc9',
  './photos/hero-vn-79/2.jpg?v=1a6f1170',
  './photos/hero-vn-81/1.jpg?v=07103b71',
  './photos/hero-vn-81/2.jpg?v=a6d2bc1a',
  './photos/hero-vn-82/1.jpg?v=2d1f2e7b',
  './photos/hero-vn-82/2.jpg?v=a4a2daa9',
  './photos/hero-vn-86/1.jpg?v=77ab9730',
  './photos/hero-vn-86/2.jpg?v=62d38adc',
  './photos/hero-vn-88/1.jpg?v=7dcd26e9',
  './photos/hero-vn-88/2.jpg?v=72e497b5',
  './photos/ho-chi-minh-an-hoi-bronze/2.jpg?v=82edfda2',
  './photos/ho-chi-minh-an-hoi-bronze/3.jpg?v=d350c2a6',
  './photos/ho-chi-minh-an-hoi-bronze/7.jpg?v=7bbd22b9',
  './photos/ho-chi-minh-ba-den-mountain/4.jpg?v=e5afb876',
  './photos/ho-chi-minh-ba-ghien/2.jpg?v=3020c865',
  './photos/ho-chi-minh-ba-ghien/5.jpg?v=4615d2ec',
  './photos/ho-chi-minh-ba-ghien/6.jpg?v=3bc6bf79',
  './photos/ho-chi-minh-ba-hoa-market/2.jpg?v=e107bc44',
  './photos/ho-chi-minh-ba-hoa-market/3.jpg?v=37d06411',
  './photos/ho-chi-minh-ba-hoa-market/4.jpg?v=6e0815d4',
  './photos/ho-chi-minh-ba-huynh/1.jpg?v=170f10a5',
  './photos/ho-chi-minh-ba-huynh/2.jpg?v=ce9ddcab',
  './photos/ho-chi-minh-ba-huynh/3.jpg?v=1c5096be',
  './photos/ho-chi-minh-ba-huynh/6.jpg?v=5ed2c960',
  './photos/ho-chi-minh-banh-mi-bay-ho/1.jpg?v=95094cb9',
  './photos/ho-chi-minh-banh-mi-bay-ho/2.jpg?v=c6960f79',
  './photos/ho-chi-minh-banh-mi-bay-ho/3.jpg?v=90b92c65',
  './photos/ho-chi-minh-banh-xeo-46a/1.jpg?v=4842d1d1',
  './photos/ho-chi-minh-banh-xeo-46a/3.jpg?v=37d3b850',
  './photos/ho-chi-minh-banh-xeo-46a/6.jpg?v=5b6005e5',
  './photos/ho-chi-minh-ben-binh-dong/2.jpg?v=55e2c312',
  './photos/ho-chi-minh-ben-binh-dong/3.jpg?v=371f56a7',
  './photos/ho-chi-minh-ben-binh-dong/7.jpg?v=de4f8a4c',
  './photos/ho-chi-minh-ben-thanh-market/1.jpg?v=06a6baea',
  './photos/ho-chi-minh-ben-thanh-market/2.jpg?v=4dd0a031',
  './photos/ho-chi-minh-ben-thanh-market/4.jpg?v=3f68ff11',
  './photos/ho-chi-minh-binh-dien-market/1.jpg?v=b05929e0',
  './photos/ho-chi-minh-binh-dien-market/3.jpg?v=1f006984',
  './photos/ho-chi-minh-binh-dien-market/4.jpg?v=5c63f3b5',
  './photos/ho-chi-minh-binh-dien-market/7.jpg?v=871b833c',
  './photos/ho-chi-minh-binh-tay/1.jpg?v=3d63c277',
  './photos/ho-chi-minh-binh-tay/2.jpg?v=a81d7899',
  './photos/ho-chi-minh-binh-tay/3.jpg?v=f71e03c8',
  './photos/ho-chi-minh-binh-tay/5.jpg?v=f040333b',
  './photos/ho-chi-minh-bo-kho-ganh/1.jpg?v=e54843c7',
  './photos/ho-chi-minh-bo-kho-ganh/6.jpg?v=994c155d',
  './photos/ho-chi-minh-book-street/4.jpg?v=17143d17',
  './photos/ho-chi-minh-book-street/5.jpg?v=78f72adc',
  './photos/ho-chi-minh-book-street/6.jpg?v=6e2e1cc6',
  './photos/ho-chi-minh-bui-vien/3.jpg?v=008fbbba',
  './photos/ho-chi-minh-bui-vien/5.jpg?v=7e738f3f',
  './photos/ho-chi-minh-bui-vien/6.jpg?v=a9258ea0',
  './photos/ho-chi-minh-bunker/1.jpg?v=f96887ed',
  './photos/ho-chi-minh-bunker/4.jpg?v=ac6a606f',
  './photos/ho-chi-minh-buu-long/2.jpg?v=02ef8e32',
  './photos/ho-chi-minh-buu-long/3.jpg?v=ebb51dfb',
  './photos/ho-chi-minh-buu-long/6.jpg?v=9791ccbe',
  './photos/ho-chi-minh-cafe-apartment/1.jpg?v=9f58d863',
  './photos/ho-chi-minh-cafe-apartment/2.jpg?v=5a1713b4',
  './photos/ho-chi-minh-cafe-apartment/3.jpg?v=86e66f77',
  './photos/ho-chi-minh-can-gio-monkey/1.jpg?v=1efe0325',
  './photos/ho-chi-minh-can-gio-monkey/3.jpg?v=d296b69f',
  './photos/ho-chi-minh-can-gio-monkey/4.jpg?v=d7e58f0c',
  './photos/ho-chi-minh-cao-dai-holy-see/3.jpg?v=267ee9c7',
  './photos/ho-chi-minh-cha-tam/2.jpg?v=1ca75365',
  './photos/ho-chi-minh-cha-tam/3.jpg?v=4810cced',
  './photos/ho-chi-minh-cha-tam/4.jpg?v=97874855',
  './photos/ho-chi-minh-cheo-leo/4.jpg?v=34cfe989',
  './photos/ho-chi-minh-com-tam-de-tham/1.jpg?v=5ede17b3',
  './photos/ho-chi-minh-commando/1.jpg?v=01a7811a',
  './photos/ho-chi-minh-commando/2.jpg?v=f471c972',
  './photos/ho-chi-minh-con-phung/4.jpg?v=25e1fd04',
  './photos/ho-chi-minh-cu-chi-dinh/3.jpg?v=0bc35023',
  './photos/ho-chi-minh-cu-chi-dinh/4.jpg?v=1c617b4f',
  './photos/ho-chi-minh-cu-chi-dinh/5.jpg?v=8e9418a7',
  './photos/ho-chi-minh-cu-chi-dinh/6.jpg?v=9fbbc057',
  './photos/ho-chi-minh-cu-chi-duoc/1.jpg?v=d031cf28',
  './photos/ho-chi-minh-cu-chi-duoc/3.jpg?v=0869e5fe',
  './photos/ho-chi-minh-cu-chi-duoc/4.jpg?v=b3077744',
  './photos/ho-chi-minh-dam-sen-waterpark/1.jpg?v=ae9136d2',
  './photos/ho-chi-minh-dam-sen-waterpark/2.jpg?v=dc82fdb7',
  './photos/ho-chi-minh-dam-sen-waterpark/8.jpg?v=6cba5d25',
  './photos/ho-chi-minh-dan-sinh/3.jpg?v=ce025d49',
  './photos/ho-chi-minh-dan-sinh/4.jpg?v=7258456f',
  './photos/ho-chi-minh-dan-sinh/5.jpg?v=6b1086d1',
  './photos/ho-chi-minh-do-phu/5.jpg?v=5f44d609',
  './photos/ho-chi-minh-do-phu/6.jpg?v=f46e375e',
  './photos/ho-chi-minh-fine-arts/1.jpg?v=6ff25fd3',
  './photos/ho-chi-minh-fine-arts/3.jpg?v=700f4b3e',
  './photos/ho-chi-minh-fine-arts/4.jpg?v=c63d9016',
  './photos/ho-chi-minh-fine-arts/5.jpg?v=919e96c6',
  './photos/ho-chi-minh-fito/1.jpg?v=35e1355b',
  './photos/ho-chi-minh-giac-lam/3.jpg?v=0daa0c82',
  './photos/ho-chi-minh-giac-lam/5.jpg?v=81ff4a9e',
  './photos/ho-chi-minh-giac-lam/6.jpg?v=d03ab74f',
  './photos/ho-chi-minh-golden-dragon-puppet/4.jpg?v=ab2cb8e2',
  './photos/ho-chi-minh-golden-dragon-puppet/5.jpg?v=8ff0719f',
  './photos/ho-chi-minh-golden-dragon-puppet/6.jpg?v=7b4aaf6e',
  './photos/ho-chi-minh-hai-thuong/4.jpg?v=7e6f3b3d',
  './photos/ho-chi-minh-history-museum/1.jpg?v=93c7fe42',
  './photos/ho-chi-minh-history-museum/2.jpg?v=319b186c',
  './photos/ho-chi-minh-history-museum/4.jpg?v=58c0cd5c',
  './photos/ho-chi-minh-history-museum/5.jpg?v=44d7527e',
  './photos/ho-chi-minh-ho-con-rua/1.jpg?v=1f09b353',
  './photos/ho-chi-minh-ho-con-rua/2.jpg?v=8bc01b8f',
  './photos/ho-chi-minh-ho-con-rua/4.jpg?v=f5c8ce46',
  './photos/ho-chi-minh-ho-thi-ky/1.jpg?v=0684b5a0',
  './photos/ho-chi-minh-ho-thi-ky/2.jpg?v=f34efc59',
  './photos/ho-chi-minh-ho-thi-ky/5.jpg?v=a15b9984',
  './photos/ho-chi-minh-hoa-ma/2.jpg?v=552ded60',
  './photos/ho-chi-minh-hoa-ma/3.jpg?v=b8ab9c26',
  './photos/ho-chi-minh-hoa-ma/4.jpg?v=f9947bb3',
  './photos/ho-chi-minh-hoa-ma/6.jpg?v=be8e4a30',
  './photos/ho-chi-minh-hoang-hoa-tham-market/7.jpg?v=4226113b',
  './photos/ho-chi-minh-hoang-hoa-tham-market/8.jpg?v=f9c41967',
  './photos/ho-chi-minh-hong-phat/1.jpg?v=ee99ab75',
  './photos/ho-chi-minh-hong-phat/2.jpg?v=8da0dad9',
  './photos/ho-chi-minh-hong-phat/5.jpg?v=a1d3b195',
  './photos/ho-chi-minh-hong-phat/6.jpg?v=00df6f2a',
  './photos/ho-chi-minh-jade-emperor-pagoda/1.jpg?v=745f280a',
  './photos/ho-chi-minh-jade-emperor-pagoda/2.jpg?v=191eb57a',
  './photos/ho-chi-minh-jade-emperor-pagoda/3.jpg?v=19a3d0e2',
  './photos/ho-chi-minh-lai-thieu-pottery/2.jpg?v=049a3924',
  './photos/ho-chi-minh-lai-thieu-pottery/3.jpg?v=4cf3d976',
  './photos/ho-chi-minh-lai-thieu-pottery/6.jpg?v=529e7336',
  './photos/ho-chi-minh-lang-ong-ba-chieu/2.jpg?v=600a5800',
  './photos/ho-chi-minh-lang-ong-ba-chieu/5.jpg?v=2b35ceb5',
  './photos/ho-chi-minh-lang-ong-ba-chieu/6.jpg?v=fed9f856',
  './photos/ho-chi-minh-le-minh-xuan/1.jpg?v=23d5ead9',
  './photos/ho-chi-minh-le-minh-xuan/4.jpg?v=faad25cb',
  './photos/ho-chi-minh-le-minh-xuan/6.jpg?v=89e91b47',
  './photos/ho-chi-minh-le-thanh-ton-japan/5.jpg?v=3e6d8aaf',
  './photos/ho-chi-minh-mariamman/1.jpg?v=7b4f6b98',
  './photos/ho-chi-minh-mariamman/3.jpg?v=b2a3b1fa',
  './photos/ho-chi-minh-mariamman/6.jpg?v=3595a064',
  './photos/ho-chi-minh-mundo-lingo-saigon/5.jpg?v=1959cf5a',
  './photos/ho-chi-minh-mundo-lingo-saigon/8.jpg?v=e45c522b',
  './photos/ho-chi-minh-nguyen-hue/1.jpg?v=c137001d',
  './photos/ho-chi-minh-nguyen-hue/3.jpg?v=977016fd',
  './photos/ho-chi-minh-nguyen-hue/5.jpg?v=16045035',
  './photos/ho-chi-minh-nguyen-hue/6.jpg?v=abd72fc7',
  './photos/ho-chi-minh-nhat-tao-market/1.jpg?v=8e88f263',
  './photos/ho-chi-minh-nhat-tao-market/3.jpg?v=fd1f33bd',
  './photos/ho-chi-minh-nhat-tao-market/4.jpg?v=3096a5a1',
  './photos/ho-chi-minh-notre-dame/1.jpg?v=9dad3272',
  './photos/ho-chi-minh-notre-dame/5.jpg?v=6acc4bbf',
  './photos/ho-chi-minh-ong-bon/1.jpg?v=e50fd496',
  './photos/ho-chi-minh-ong-bon/4.jpg?v=038cf8b3',
  './photos/ho-chi-minh-ong-bon/5.jpg?v=43d80816',
  './photos/ho-chi-minh-opera/1.jpg?v=5c6d0a09',
  './photos/ho-chi-minh-opera/3.jpg?v=39d96181',
  './photos/ho-chi-minh-opera/5.jpg?v=28435a7d',
  './photos/ho-chi-minh-pho-le/1.jpg?v=dc188fe2',
  './photos/ho-chi-minh-pho-le/2.jpg?v=c0259bad',
  './photos/ho-chi-minh-pho-le/3.jpg?v=dc8863e6',
  './photos/ho-chi-minh-pho-mien-ga-ky-dong/2.jpg?v=b9c6b4d3',
  './photos/ho-chi-minh-pho-mien-ga-ky-dong/4.jpg?v=17f5a729',
  './photos/ho-chi-minh-pho-mien-ga-ky-dong/5.jpg?v=6f589a51',
  './photos/ho-chi-minh-pho-phuong/1.jpg?v=1b951bc4',
  './photos/ho-chi-minh-pho-phuong/2.jpg?v=7ccc7609',
  './photos/ho-chi-minh-pho-phuong/3.jpg?v=77455e98',
  './photos/ho-chi-minh-pho-phuong/4.jpg?v=520576cb',
  './photos/ho-chi-minh-phu-tho-circus/2.jpg?v=05e0117d',
  './photos/ho-chi-minh-phu-tho-circus/5.jpg?v=3f0c5b5f',
  './photos/ho-chi-minh-phu-tho-circus/7.jpg?v=08214fd2',
  './photos/ho-chi-minh-phuoc-an/2.jpg?v=8a1d3122',
  './photos/ho-chi-minh-phuoc-an/3.jpg?v=38bea580',
  './photos/ho-chi-minh-phuoc-an/5.jpg?v=7f68be18',
  './photos/ho-chi-minh-reunification-palace/1.jpg?v=f96f07a6',
  './photos/ho-chi-minh-reunification-palace/2.jpg?v=873161e1',
  './photos/ho-chi-minh-riverside/1.jpg?v=5fc5e5c2',
  './photos/ho-chi-minh-riverside/3.jpg?v=164989f0',
  './photos/ho-chi-minh-saigon-central-post-office/1.jpg?v=7d80078d',
  './photos/ho-chi-minh-saigon-central-post-office/4.jpg?v=cfc22a2e',
  './photos/ho-chi-minh-saigon-central-post-office/6.jpg?v=5e8596d5',
  './photos/ho-chi-minh-saigon-zoo/2.jpg?v=0c84ec4e',
  './photos/ho-chi-minh-saigon-zoo/5.jpg?v=501c13e7',
  './photos/ho-chi-minh-saigon-zoo/8.jpg?v=8fd8c92d',
  './photos/ho-chi-minh-suoi-tien/1.jpg?v=4f531df7',
  './photos/ho-chi-minh-suoi-tien/2.jpg?v=d3acc217',
  './photos/ho-chi-minh-suoi-tien/5.jpg?v=68825a71',
  './photos/ho-chi-minh-tan-dinh-church/1.jpg?v=834a861c',
  './photos/ho-chi-minh-tan-dinh-church/2.jpg?v=658f2f5b',
  './photos/ho-chi-minh-tan-dinh-church/5.jpg?v=bde5ddbe',
  './photos/ho-chi-minh-tan-dinh-market/4.jpg?v=458f4767',
  './photos/ho-chi-minh-tan-dinh-market/5.jpg?v=ef2919a3',
  './photos/ho-chi-minh-tan-dinh-market/7.jpg?v=5fdbc509',
  './photos/ho-chi-minh-tao-dan-park/1.jpg?v=da3fb5d1',
  './photos/ho-chi-minh-tao-dan-park/2.jpg?v=6e438f7e',
  './photos/ho-chi-minh-tao-dan-park/6.jpg?v=5788beed',
  './photos/ho-chi-minh-thao-dien/1.jpg?v=fee9735b',
  './photos/ho-chi-minh-thao-dien/3.jpg?v=c77e05fa',
  './photos/ho-chi-minh-thao-dien/8.jpg?v=611088c1',
  './photos/ho-chi-minh-thich-quang-duc/1.jpg?v=e0385378',
  './photos/ho-chi-minh-thich-quang-duc/3.jpg?v=87579681',
  './photos/ho-chi-minh-thich-quang-duc/4.jpg?v=b36619df',
  './photos/ho-chi-minh-thien-hau/1.jpg?v=a3af473c',
  './photos/ho-chi-minh-thien-hau/4.jpg?v=2d1f70ee',
  './photos/ho-chi-minh-thien-hau/6.jpg?v=85d94ad6',
  './photos/ho-chi-minh-thieu-ky/2.jpg?v=3e504c34',
  './photos/ho-chi-minh-thieu-ky/4.jpg?v=646f2819',
  './photos/ho-chi-minh-to-ky/4.jpg?v=f9d85d24',
  './photos/ho-chi-minh-tuong-binh-hiep/1.jpg?v=d1eb3290',
  './photos/ho-chi-minh-tuong-binh-hiep/4.jpg?v=d8fd9296',
  './photos/ho-chi-minh-tuong-binh-hiep/8.jpg?v=61d61ca0',
  './photos/ho-chi-minh-vinh-khanh/1.jpg?v=2c407aa2',
  './photos/ho-chi-minh-vinh-khanh/4.jpg?v=e0d9b5d9',
  './photos/ho-chi-minh-vinh-khanh/5.jpg?v=c7cbc356',
  './photos/ho-chi-minh-vinh-trang-pagoda/7.jpg?v=6e21bb58',
  './photos/ho-chi-minh-war-remnants-museum/1.jpg?v=93a4cd13',
  './photos/ho-chi-minh-war-remnants-museum/3.jpg?v=bc4f196c',
  './photos/ho-chi-minh-war-remnants-museum/4.jpg?v=1dc2515e',
  './photos/ho-chi-minh-waterbus/1.jpg?v=403e035a',
  './photos/ho-chi-minh-waterbus/2.jpg?v=b567f5f0',
  './photos/ho-chi-minh-waterbus/3.jpg?v=dfb444a5',
  './photos/ho-chi-minh-waterbus/4.jpg?v=7262ac80',
  './photos/ho-chi-minh-women/1.jpg?v=d46f876e',
  './photos/ho-chi-minh-women/3.jpg?v=fda1da03',
  './photos/ho-chi-minh-women/6.jpg?v=4965db98',
  './photos/ho-chi-minh-xa-loi/1.jpg?v=b28c785d',
  './photos/ho-chi-minh-xa-loi/2.jpg?v=5e3a4eb9',
  './photos/ho-chi-minh-xa-loi/4.jpg?v=50582445',
  './photos/ho-chi-minh-xa-loi/6.jpg?v=bf6595d8',
  './photos/ho-chi-minh-xoi-ga-number-one/2.jpg?v=303ef7cc',
  './photos/ho-chi-minh-xoi-ga-number-one/3.jpg?v=fce58e56',
  './photos/ho-chi-minh-xoi-ga-number-one/5.jpg?v=680891b7',
  './photos/ho-chi-minh-yet-kieu-pool/3.jpg?v=b5ab9e60',
  './photos/ho-chi-minh-yet-kieu-pool/5.jpg?v=5ffab0e5',
  './photos/ho-chi-minh-yet-kieu-pool/7.jpg?v=3cbd8161',
  './photos/ho-chi-minh-yoko-cafe/1.jpg?v=b31f1739',
  './photos/ho-chi-minh-yoko-cafe/2.jpg?v=16b15ed9',
  './photos/ho-chi-minh-yoko-cafe/6.jpg?v=edc30cb0',
  './photos/kampot-bampong-kampot/2.jpg?v=8c19bb07',
  './photos/kampot-bampong-kampot/3.jpg?v=c25c6ccd',
  './photos/kampot-bampong-kampot/5.jpg?v=1e68a53a',
  './photos/kampot-cafe-malay-kampot/1.jpg?v=087b9a6a',
  './photos/kampot-cafe-malay-kampot/2.jpg?v=9b9adcca',
  './photos/kampot-cafe-malay-kampot/3.jpg?v=28b14f1d',
  './photos/kampot-durian-roundabout/1.jpg?v=077be63b',
  './photos/kampot-eco-lotus-cooking-class/1.jpg?v=e54dfd6d',
  './photos/kampot-ecran-noodle-shop/2.jpg?v=0c03d6bf',
  './photos/kampot-ecran-noodle-shop/3.jpg?v=f1b021dc',
  './photos/kampot-ecran-noodle-shop/4.jpg?v=e43f0fc4',
  './photos/kampot-green-cathedral-kayak/1.jpg?v=e3c85f70',
  './photos/kampot-green-cathedral-kayak/3.jpg?v=cc678ef5',
  './photos/kampot-green-cathedral-kayak/4.jpg?v=9bd71eb7',
  './photos/kampot-kampong-trach-caves/3.jpg?v=67f7e03e',
  './photos/kampot-kampong-trach-caves/4.jpg?v=d11a5584',
  './photos/kampot-kampong-trach-caves/5.jpg?v=e8c24f2c',
  './photos/kampot-kampong-trach-caves/6.jpg?v=69e8b320',
  './photos/kampot-kampot-food-street/3.jpg?v=5f7a8445',
  './photos/kampot-kampot-food-street/5.jpg?v=091d3008',
  './photos/kampot-kampot-food-street/6.jpg?v=3518b233',
  './photos/kampot-kampot-night-market/6.jpg?v=20f6dcfc',
  './photos/kampot-kampot-old-fish-market/1.jpg?v=302a19f7',
  './photos/kampot-kampot-old-fish-market/3.jpg?v=b74103c7',
  './photos/kampot-kampot-old-fish-market/4.jpg?v=b7f65826',
  './photos/kampot-kampot-old-market/1.jpg?v=79e2ed15',
  './photos/kampot-kampot-old-market/2.jpg?v=8545759e',
  './photos/kampot-kampot-old-market/3.jpg?v=9e31c407',
  './photos/kampot-kampot-old-market/4.jpg?v=d39c6383',
  './photos/kampot-kampot-river-promenade/1.jpg?v=3b6b0693',
  './photos/kampot-kampot-salt-fields/1.jpg?v=93a44384',
  './photos/kampot-kampot-salt-fields/3.jpg?v=ec22645e',
  './photos/kampot-kep-beach/2.jpg?v=948b75c7',
  './photos/kampot-kep-beach/3.jpg?v=2cd38619',
  './photos/kampot-kep-beach/5.jpg?v=da22f2e4',
  './photos/kampot-kep-colonial-villa-ruins/1.jpg?v=db56f1f5',
  './photos/kampot-kep-colonial-villa-ruins/3.jpg?v=c9cac3f7',
  './photos/kampot-kep-colonial-villa-ruins/6.jpg?v=f992fc1a',
  './photos/kampot-kep-crab-market/3.jpg?v=cfe2d979',
  './photos/kampot-kep-crab-market/4.jpg?v=555f4c61',
  './photos/kampot-kep-crab-market/5.jpg?v=66f0faa6',
  './photos/kampot-kep-national-park/1.jpg?v=e6d02f8b',
  './photos/kampot-kep-national-park/2.jpg?v=1c7bd219',
  './photos/kampot-kep-national-park/5.jpg?v=72436abc',
  './photos/kampot-koh-tonsay-rabbit-island/3.jpg?v=b6c474c2',
  './photos/kampot-la-plantation-pepper/1.jpg?v=7f035b59',
  './photos/kampot-la-plantation-pepper/2.jpg?v=e3416821',
  './photos/kampot-la-plantation-pepper/3.jpg?v=d5f228d3',
  './photos/kampot-led-zep-cafe-kep/1.jpg?v=1bb9c953',
  './photos/kampot-led-zep-cafe-kep/2.jpg?v=acdc9759',
  './photos/kampot-led-zep-cafe-kep/3.jpg?v=96b77bfb',
  './photos/kampot-nom-tom-bread-cart/4.jpg?v=15488a98',
  './photos/kampot-nom-tom-bread-cart/5.jpg?v=3691b849',
  './photos/kampot-nom-tom-bread-cart/6.jpg?v=fd7d175c',
  './photos/kampot-phnom-chhnork-cave/1.jpg?v=71bdc8c8',
  './photos/kampot-phnom-chhnork-cave/2.jpg?v=95aea80e',
  './photos/kampot-phnom-chhnork-cave/3.jpg?v=2b2861e2',
  './photos/kampot-phnom-sorsia-cave/1.jpg?v=a4048652',
  './photos/kampot-phnom-sorsia-cave/5.jpg?v=dd8a55da',
  './photos/kampot-phnom-sorsia-cave/6.jpg?v=93f8e604',
  './photos/kampot-psar-samaki/5.jpg?v=bff088d6',
  './photos/kampot-psar-samaki/6.jpg?v=c478f3df',
  './photos/kampot-secret-lake/1.jpg?v=b94ee007',
  './photos/kampot-secret-lake/3.jpg?v=7a94ff30',
  './photos/kampot-trapeang-sangkae-mangrove/1.jpg?v=0a9c1189',
  './photos/kampot-trapeang-sangkae-mangrove/2.jpg?v=a45d97b9',
  './photos/kuala-lumpur-air-mata/1.jpg?v=ef27c149',
  './photos/kuala-lumpur-air-mata/4.jpg?v=b9c80402',
  './photos/kuala-lumpur-air-mata/5.jpg?v=b80dcb2c',
  './photos/kuala-lumpur-air-mata/6.jpg?v=c8392803',
  './photos/kuala-lumpur-balas/2.jpg?v=8e261143',
  './photos/kuala-lumpur-balas/4.jpg?v=553c0308',
  './photos/kuala-lumpur-balas/5.jpg?v=50aaa182',
  './photos/kuala-lumpur-balas/6.jpg?v=c4af0c42',
  './photos/kuala-lumpur-batu-caves/2.jpg?v=fea22587',
  './photos/kuala-lumpur-batu-caves/3.jpg?v=473f9662',
  './photos/kuala-lumpur-batu-caves/4.jpg?v=1eb0e717',
  './photos/kuala-lumpur-central-market/1.jpg?v=5991a7d0',
  './photos/kuala-lumpur-central-market/2.jpg?v=09715f04',
  './photos/kuala-lumpur-central-market/4.jpg?v=001f087d',
  './photos/kuala-lumpur-central-market/6.jpg?v=28170c09',
  './photos/kuala-lumpur-chow-kit/1.jpg?v=39f4f32d',
  './photos/kuala-lumpur-chow-kit/2.jpg?v=d68de34b',
  './photos/kuala-lumpur-chow-kit/6.jpg?v=8fc8d153',
  './photos/kuala-lumpur-connaught/2.jpg?v=09207fb1',
  './photos/kuala-lumpur-connaught/3.jpg?v=2543ec77',
  './photos/kuala-lumpur-connaught/4.jpg?v=e14234d0',
  './photos/kuala-lumpur-connaught/5.jpg?v=48cf83f7',
  './photos/kuala-lumpur-fireflies/1.jpg?v=708e9657',
  './photos/kuala-lumpur-fireflies/2.jpg?v=92d4430f',
  './photos/kuala-lumpur-fireflies/4.jpg?v=17ed6451',
  './photos/kuala-lumpur-forest-eco/1.jpg?v=1e0fd6e2',
  './photos/kuala-lumpur-forest-eco/2.jpg?v=2b3b8c82',
  './photos/kuala-lumpur-forest-eco/3.jpg?v=50da9738',
  './photos/kuala-lumpur-forest-eco/6.jpg?v=8f1244e7',
  './photos/kuala-lumpur-ho-kow/1.jpg?v=a164a809',
  './photos/kuala-lumpur-ho-kow/3.jpg?v=8f5e8fcb',
  './photos/kuala-lumpur-ho-kow/4.jpg?v=2d064956',
  './photos/kuala-lumpur-icc-pudu/2.jpg?v=e70f5fce',
  './photos/kuala-lumpur-icc-pudu/3.jpg?v=5aa08243',
  './photos/kuala-lumpur-icc-pudu/4.jpg?v=a29d13c5',
  './photos/kuala-lumpur-islamic-arts/2.jpg?v=1e1a6257',
  './photos/kuala-lumpur-islamic-arts/3.jpg?v=426988e3',
  './photos/kuala-lumpur-islamic-arts/5.jpg?v=66f20b03',
  './photos/kuala-lumpur-islamic-arts/6.jpg?v=6584b74a',
  './photos/kuala-lumpur-kampung-baru/1.jpg?v=3ad9a91b',
  './photos/kuala-lumpur-kampung-baru/2.jpg?v=b1abf671',
  './photos/kuala-lumpur-kampung-baru/3.jpg?v=69118367',
  './photos/kuala-lumpur-kampung-baru/5.jpg?v=03e26999',
  './photos/kuala-lumpur-kanching/1.jpg?v=efc91884',
  './photos/kuala-lumpur-kanching/2.jpg?v=7c32a8f8',
  './photos/kuala-lumpur-kanching/3.jpg?v=b80ee06e',
  './photos/kuala-lumpur-kin-kin/1.jpg?v=f34fe58c',
  './photos/kuala-lumpur-kin-kin/2.jpg?v=abe9fc8c',
  './photos/kuala-lumpur-kin-kin/3.jpg?v=4248ce36',
  './photos/kuala-lumpur-kin-kin/5.jpg?v=ddd3fabb',
  './photos/kuala-lumpur-koon-kee/1.jpg?v=a17c729f',
  './photos/kuala-lumpur-koon-kee/3.jpg?v=2fc03b15',
  './photos/kuala-lumpur-koon-kee/5.jpg?v=20d0cd73',
  './photos/kuala-lumpur-maha-vihara/1.jpg?v=db722e97',
  './photos/kuala-lumpur-maha-vihara/2.jpg?v=61cd12f1',
  './photos/kuala-lumpur-maha-vihara/6.jpg?v=74b36ad6',
  './photos/kuala-lumpur-masjid-jamek/1.jpg?v=2c4b0081',
  './photos/kuala-lumpur-masjid-jamek/2.jpg?v=7b9a7200',
  './photos/kuala-lumpur-masjid-jamek/3.jpg?v=73bde7e8',
  './photos/kuala-lumpur-masjid-jamek/5.jpg?v=832f2d8d',
  './photos/kuala-lumpur-maya-mess/1.jpg?v=9032ca86',
  './photos/kuala-lumpur-maya-mess/2.jpg?v=6e8755d1',
  './photos/kuala-lumpur-maya-mess/3.jpg?v=c64fd123',
  './photos/kuala-lumpur-maya-mess/6.jpg?v=40ed4ed2',
  './photos/kuala-lumpur-merdeka-square/1.jpg?v=c2bb2c40',
  './photos/kuala-lumpur-merdeka-square/3.jpg?v=55b3c4cc',
  './photos/kuala-lumpur-national-museum/1.jpg?v=9d0d4de6',
  './photos/kuala-lumpur-national-museum/2.jpg?v=0bb58073',
  './photos/kuala-lumpur-national-museum/4.jpg?v=47b41cd0',
  './photos/kuala-lumpur-old-station/1.jpg?v=b2485f54',
  './photos/kuala-lumpur-old-station/2.jpg?v=acf52ce3',
  './photos/kuala-lumpur-old-station/3.jpg?v=8166e211',
  './photos/kuala-lumpur-orang-asli/3.jpg?v=b4acacfe',
  './photos/kuala-lumpur-orang-asli/4.jpg?v=d73a9538',
  './photos/kuala-lumpur-orang-asli/5.jpg?v=c1d8d584',
  './photos/kuala-lumpur-orang-asli/6.jpg?v=6099f016',
  './photos/kuala-lumpur-petaling/2.jpg?v=3fa14e02',
  './photos/kuala-lumpur-petaling/3.jpg?v=3c9ea2ab',
  './photos/kuala-lumpur-petaling/4.jpg?v=db21a154',
  './photos/kuala-lumpur-petaling/6.jpg?v=012867a5',
  './photos/kuala-lumpur-petronas-twin-towers/1.jpg?v=c411b53a',
  './photos/kuala-lumpur-petronas-twin-towers/2.jpg?v=db53ba5c',
  './photos/kuala-lumpur-petronas-twin-towers/4.jpg?v=79ee9072',
  './photos/kuala-lumpur-petronas-twin-towers/5.jpg?v=22226a3c',
  './photos/kuala-lumpur-police-museum/1.jpg?v=d8aff8d0',
  './photos/kuala-lumpur-police-museum/3.jpg?v=99c8cbe6',
  './photos/kuala-lumpur-police-museum/4.jpg?v=c04de5aa',
  './photos/kuala-lumpur-police-museum/5.jpg?v=8a07be1b',
  './photos/kuala-lumpur-pulau-ketam/1.jpg?v=d34b16f6',
  './photos/kuala-lumpur-pulau-ketam/2.jpg?v=21710338',
  './photos/kuala-lumpur-pulau-ketam/3.jpg?v=5ccd7785',
  './photos/kuala-lumpur-river-of-life/1.jpg?v=5695dd0b',
  './photos/kuala-lumpur-river-of-life/2.jpg?v=e3a6da04',
  './photos/kuala-lumpur-river-of-life/3.jpg?v=6240c2a5',
  './photos/kuala-lumpur-shin-kee/2.jpg?v=f458d502',
  './photos/kuala-lumpur-shin-kee/3.jpg?v=928748b2',
  './photos/kuala-lumpur-shin-kee/4.jpg?v=5aeae577',
  './photos/kuala-lumpur-shin-kee/6.jpg?v=5ba83032',
  './photos/kuala-lumpur-sin-sze/2.jpg?v=cbde11e8',
  './photos/kuala-lumpur-sin-sze/3.jpg?v=1d048b5d',
  './photos/kuala-lumpur-sin-sze/4.jpg?v=ab1e24d6',
  './photos/kuala-lumpur-sin-sze/5.jpg?v=8c446ff4',
  './photos/kuala-lumpur-thean-hou/1.jpg?v=05a60e01',
  './photos/kuala-lumpur-thean-hou/2.jpg?v=3da7f997',
  './photos/kuala-lumpur-thean-hou/3.jpg?v=99c69211',
  './photos/kuala-lumpur-thean-hou/5.jpg?v=075c985d',
  './photos/kuala-lumpur-wanjo/1.jpg?v=01d3d480',
  './photos/kuala-lumpur-wanjo/2.jpg?v=37bc8bf1',
  './photos/kuala-lumpur-wanjo/4.jpg?v=27a07862',
  './photos/kuala-lumpur-wanjo/5.jpg?v=a87c57dd',
  './photos/kuala-lumpur-zhongshan/1.jpg?v=d6773932',
  './photos/kuala-lumpur-zhongshan/2.jpg?v=99c4d549',
  './photos/kuala-lumpur-zhongshan/4.jpg?v=578caf36',
  './photos/luang-prabang-ban-chan/2.jpg?v=332a4602',
  './photos/luang-prabang-ban-chan/3.jpg?v=4a8a23df',
  './photos/luang-prabang-ban-chan/4.jpg?v=6e0a1b23',
  './photos/luang-prabang-ban-chan/6.jpg?v=d4cdaed9',
  './photos/luang-prabang-bear/1.jpg?v=8a62c3fe',
  './photos/luang-prabang-bear/2.jpg?v=b8dccd4c',
  './photos/luang-prabang-bear/3.jpg?v=8c34a935',
  './photos/luang-prabang-bear/6.jpg?v=7a963c63',
  './photos/luang-prabang-big-brother-mouse/1.jpg?v=61c992c4',
  './photos/luang-prabang-big-brother-mouse/5.jpg?v=566fff57',
  './photos/luang-prabang-buffalo-dairy/1.jpg?v=7fb8f700',
  './photos/luang-prabang-buffalo-dairy/2.jpg?v=69aa9120',
  './photos/luang-prabang-buffalo-dairy/4.jpg?v=7faf774a',
  './photos/luang-prabang-buffalo-dairy/6.jpg?v=32c1cd41',
  './photos/luang-prabang-garavek/1.jpg?v=4a5104f0',
  './photos/luang-prabang-garavek/2.jpg?v=718d8b77',
  './photos/luang-prabang-garavek/3.jpg?v=42f878b4',
  './photos/luang-prabang-heuan-chan/1.jpg?v=f44f8831',
  './photos/luang-prabang-heuan-chan/2.jpg?v=d6c3eba0',
  './photos/luang-prabang-heuan-chan/3.jpg?v=24e22793',
  './photos/luang-prabang-heuan-chan/4.jpg?v=9abb762e',
  './photos/luang-prabang-khaiphaen/1.jpg?v=423923af',
  './photos/luang-prabang-khaiphaen/2.jpg?v=594b1a92',
  './photos/luang-prabang-khaiphaen/5.jpg?v=92e000a6',
  './photos/luang-prabang-khao-soi-sene/4.jpg?v=244d91df',
  './photos/luang-prabang-khao-soi-sene/5.jpg?v=5d783948',
  './photos/luang-prabang-khao-soi-sene/6.jpg?v=93eb8c16',
  './photos/luang-prabang-kuang-si-falls/1.jpg?v=fd5f02eb',
  './photos/luang-prabang-kuang-si-falls/3.jpg?v=09d42c98',
  './photos/luang-prabang-kuang-si-falls/5.jpg?v=773fcf38',
  './photos/luang-prabang-long-khoun/1.jpg?v=6eadd768',
  './photos/luang-prabang-long-khoun/3.jpg?v=a4178ee0',
  './photos/luang-prabang-long-khoun/4.jpg?v=0eaac0fe',
  './photos/luang-prabang-long-khoun/6.jpg?v=eb3fad66',
  './photos/luang-prabang-morning-market/1.jpg?v=ec397bba',
  './photos/luang-prabang-morning-market/2.jpg?v=98dad48b',
  './photos/luang-prabang-morning-market/4.jpg?v=2c39d88f',
  './photos/luang-prabang-morning-market/6.jpg?v=bbaf4f8d',
  './photos/luang-prabang-mount-phousi/1.jpg?v=dd42e739',
  './photos/luang-prabang-mount-phousi/2.jpg?v=11ce6162',
  './photos/luang-prabang-mount-phousi/3.jpg?v=98f5b790',
  './photos/luang-prabang-night-food/2.jpg?v=d9ee8f08',
  './photos/luang-prabang-night-food/4.jpg?v=ba649a62',
  './photos/luang-prabang-night-food/5.jpg?v=439d5713',
  './photos/luang-prabang-night-market/1.jpg?v=304426bf',
  './photos/luang-prabang-night-market/3.jpg?v=db13c465',
  './photos/luang-prabang-night-market/4.jpg?v=26c82760',
  './photos/luang-prabang-ock-pop-tok/1.jpg?v=7a21936a',
  './photos/luang-prabang-ock-pop-tok/3.jpg?v=01796cf5',
  './photos/luang-prabang-ock-pop-tok/4.jpg?v=a9d647a7',
  './photos/luang-prabang-ock-pop-tok/6.jpg?v=462ecb1b',
  './photos/luang-prabang-royal-palace/1.jpg?v=8cb7e110',
  './photos/luang-prabang-royal-palace/2.jpg?v=54d7a68a',
  './photos/luang-prabang-royal-palace/6.jpg?v=fe34f37e',
  './photos/luang-prabang-saffron/1.jpg?v=636d1cdc',
  './photos/luang-prabang-saffron/2.jpg?v=6ff868df',
  './photos/luang-prabang-saffron/5.jpg?v=0f92c0fb',
  './photos/luang-prabang-saffron/6.jpg?v=f7af717f',
  './photos/luang-prabang-taec/1.jpg?v=8e7d0c69',
  './photos/luang-prabang-taec/4.jpg?v=6a3bd002',
  './photos/luang-prabang-taec/5.jpg?v=09d8947b',
  './photos/luang-prabang-uxo/2.jpg?v=4a92c1fd',
  './photos/luang-prabang-uxo/3.jpg?v=d88a4cd8',
  './photos/luang-prabang-uxo/4.jpg?v=ae4f2627',
  './photos/luang-prabang-uxo/6.jpg?v=55052744',
  './photos/luang-prabang-wat-sen/1.jpg?v=983048e6',
  './photos/luang-prabang-wat-sen/3.jpg?v=ec28555d',
  './photos/luang-prabang-wat-sen/4.jpg?v=55a4413b',
  './photos/luang-prabang-wat-sen/5.jpg?v=12547a01',
  './photos/luang-prabang-wat-xieng-thong/1.jpg?v=2662011d',
  './photos/luang-prabang-wat-xieng-thong/2.jpg?v=64f5c0c9',
  './photos/luang-prabang-wat-xieng-thong/3.jpg?v=81f759cb',
  './photos/media-sea-3-1/1.jpg?v=0273d823',
  './photos/media-sea-3-1/2.jpg?v=c6426568',
  './photos/media-sea-34-1/1.jpg?v=c42d1dbe',
  './photos/media-sea-35-1/1.jpg?v=5d1eca52',
  './photos/media-sea-35-1/2.jpg?v=715476cf',
  './photos/media-sea-4-1/1.jpg?v=a3be72fe',
  './photos/media-sea-4-1/2.jpg?v=15560226',
  './photos/media-sea-43-1/1.jpg?v=02c534d7',
  './photos/media-sea-43-1/2.jpg?v=54f5ec26',
  './photos/media-sea-64-1/1.jpg?v=07268265',
  './photos/media-sea-64-1/2.jpg?v=f6aabab7',
  './photos/media-sea-65-1/1.jpg?v=109581d6',
  './photos/media-sea-65-1/2.jpg?v=21dd640e',
  './photos/media-sea-66-1/1.jpg?v=26906140',
  './photos/media-sea-66-1/2.jpg?v=9d38090c',
  './photos/media-sea-67-1/1.jpg?v=5c8b5f9e',
  './photos/media-sea-67-1/2.jpg?v=7e632a9e',
  './photos/media-sea-68-1/1.jpg?v=e3d3cc55',
  './photos/media-sea-68-1/2.jpg?v=0c3e65df',
  './photos/media-sea-68-2/1.jpg?v=77ed492a',
  './photos/media-sea-69-1/1.jpg?v=7d9518f7',
  './photos/media-sea-69-1/2.jpg?v=221a0c45',
  './photos/media-sea-70-1/1.jpg?v=84e615fd',
  './photos/media-sea-70-1/2.jpg?v=f4880dae',
  './photos/media-sea-72-1/1.jpg?v=8e25dfe1',
  './photos/media-sea-72-1/2.jpg?v=483e4f0b',
  './photos/media-sea-75-1/1.jpg?v=186dfdbe',
  './photos/media-sea-75-1/2.jpg?v=d16a94f6',
  './photos/media-sea-77-1/1.jpg?v=f1c23804',
  './photos/media-sea-77-1/2.jpg?v=30a67edc',
  './photos/media-sea-91-1/1.jpg?v=ab442a12',
  './photos/media-sea-91-1/2.jpg?v=72047494',
  './photos/media-sea-92-1/1.jpg?v=78135247',
  './photos/media-sea-92-1/2.jpg?v=6639daab',
  './photos/media-sea-93-1/1.jpg?v=284b2577',
  './photos/media-sea-93-1/2.jpg?v=b32d142d',
  './photos/media-th-1-1/1.jpg?v=1166ab9f',
  './photos/media-th-1-1/2.jpg?v=b6158730',
  './photos/media-th-100-1/1.jpg?v=8f26a7d6',
  './photos/media-th-100-1/2.jpg?v=23b490a9',
  './photos/media-th-101-1/1.jpg?v=242fee9f',
  './photos/media-th-101-1/2.jpg?v=8fec9579',
  './photos/media-th-102-1/1.jpg?v=08fe0441',
  './photos/media-th-102-1/2.jpg?v=1c7d1566',
  './photos/media-th-105-1/1.jpg?v=8f9d558b',
  './photos/media-th-105-2/1.jpg?v=f6a40bac',
  './photos/media-th-109-1/1.jpg?v=49db877c',
  './photos/media-th-109-1/2.jpg?v=96b54967',
  './photos/media-th-111-1/1.jpg?v=536a6591',
  './photos/media-th-111-1/2.jpg?v=85971cd2',
  './photos/media-th-120-1/1.jpg?v=bade5ea8',
  './photos/media-th-120-1/2.jpg?v=b1a71ccc',
  './photos/media-th-122-1/1.jpg?v=4cec9885',
  './photos/media-th-122-1/2.jpg?v=97949f47',
  './photos/media-th-122-3/1.jpg?v=7aa11c1d',
  './photos/media-th-124-1/1.jpg?v=46cddc5d',
  './photos/media-th-124-1/2.jpg?v=0673f713',
  './photos/media-th-30-1/1.jpg?v=f4c36218',
  './photos/media-th-30-1/2.jpg?v=bcb3d8f9',
  './photos/media-th-32-1/1.jpg?v=7e99e6c6',
  './photos/media-th-32-1/2.jpg?v=dda47ed3',
  './photos/media-th-33-1/1.jpg?v=243432ad',
  './photos/media-th-33-1/2.jpg?v=6288b4c7',
  './photos/media-th-33-2/1.jpg?v=e03f701b',
  './photos/media-th-34-1/1.jpg?v=6a190899',
  './photos/media-th-34-1/2.jpg?v=d01151db',
  './photos/media-th-34-2/1.jpg?v=72a645a0',
  './photos/media-th-35-1/1.jpg?v=b7590f58',
  './photos/media-th-35-1/2.jpg?v=0c90f62d',
  './photos/media-th-36-1/1.jpg?v=72a13890',
  './photos/media-th-36-1/2.jpg?v=152e1aaa',
  './photos/media-th-37-1/1.jpg?v=27b128d4',
  './photos/media-th-37-1/2.jpg?v=c9b8cd53',
  './photos/media-th-38-1/1.jpg?v=6c2f30be',
  './photos/media-th-38-1/2.jpg?v=02d1a002',
  './photos/media-th-39-1/1.jpg?v=7b76316b',
  './photos/media-th-39-1/2.jpg?v=c3512987',
  './photos/media-th-40-1/1.jpg?v=3505b590',
  './photos/media-th-40-1/2.jpg?v=1510a972',
  './photos/media-th-51-1/1.jpg?v=4e955756',
  './photos/media-th-51-1/2.jpg?v=7a3ae676',
  './photos/media-th-51-2/1.jpg?v=406e47e8',
  './photos/media-th-56-1/1.jpg?v=8de8a4a0',
  './photos/media-th-56-1/2.jpg?v=16cafc21',
  './photos/media-th-67-1/1.jpg?v=bc1e76a4',
  './photos/media-th-67-1/2.jpg?v=51c50eab',
  './photos/media-th-68-1/1.jpg?v=2052e081',
  './photos/media-th-68-1/2.jpg?v=81f71087',
  './photos/media-th-68-2/1.jpg?v=34537345',
  './photos/media-th-7-1/1.jpg?v=dd351d93',
  './photos/media-th-7-1/2.jpg?v=b17f46ee',
  './photos/media-th-7-2/1.jpg?v=74fca98b',
  './photos/media-th-71-1/1.jpg?v=ccd6fdb9',
  './photos/media-th-71-1/2.jpg?v=b15c93e4',
  './photos/media-th-74-1/1.jpg?v=143e6539',
  './photos/media-th-74-1/2.jpg?v=68120721',
  './photos/media-th-74-2/1.jpg?v=5f42d421',
  './photos/media-th-75-1/1.jpg?v=664067de',
  './photos/media-th-75-1/2.jpg?v=f1e7bf1e',
  './photos/media-th-76-1/1.jpg?v=233abd17',
  './photos/media-th-76-1/2.jpg?v=df0deb85',
  './photos/media-th-81-1/1.jpg?v=f354315f',
  './photos/media-th-81-1/2.jpg?v=d75ef450',
  './photos/media-th-83-1/1.jpg?v=60c3d94c',
  './photos/media-th-83-2/1.jpg?v=b8b7e167',
  './photos/media-th-87-1/1.jpg?v=3afbb913',
  './photos/media-th-87-1/2.jpg?v=833410bf',
  './photos/media-th-88-1/1.jpg?v=00e83460',
  './photos/media-th-88-1/2.jpg?v=3e784cfb',
  './photos/media-th-90-1/1.jpg?v=e3519061',
  './photos/media-th-90-1/2.jpg?v=65949762',
  './photos/media-th-92-1/1.jpg?v=23efaa3d',
  './photos/media-th-92-1/2.jpg?v=7a67222a',
  './photos/media-th-98-1/1.jpg?v=63831720',
  './photos/media-th-98-1/2.jpg?v=242029b0',
  './photos/media-th-98-2/1.jpg?v=84882023',
  './photos/media-th-99-1/1.jpg?v=90b190fb',
  './photos/media-th-99-2/1.jpg?v=0316edf6',
  './photos/media-th-99-3/1.jpg?v=68ad7407',
  './photos/media-vn-29-1/1.jpg?v=e57a288f',
  './photos/media-vn-29-1/2.jpg?v=b3552fc2',
  './photos/media-vn-29-2/1.jpg?v=640c76aa',
  './photos/media-vn-33-1/1.jpg?v=b8a31314',
  './photos/media-vn-33-1/2.jpg?v=9de639a8',
  './photos/media-vn-34-1/1.jpg?v=43687b5b',
  './photos/media-vn-34-1/2.jpg?v=f9db31b1',
  './photos/media-vn-37-1/1.jpg?v=44733c5d',
  './photos/media-vn-37-1/2.jpg?v=ee442870',
  './photos/media-vn-40-1/1.jpg?v=421a5fd9',
  './photos/media-vn-40-1/2.jpg?v=a06537a4',
  './photos/media-vn-45-1/1.jpg?v=3cdb48f3',
  './photos/media-vn-45-1/2.jpg?v=3fd85950',
  './photos/media-vn-50-1/1.jpg?v=9d7bdb99',
  './photos/media-vn-50-1/2.jpg?v=6c224b5d',
  './photos/media-vn-54-1/1.jpg?v=cd637d66',
  './photos/media-vn-54-1/2.jpg?v=e1568fc5',
  './photos/media-vn-58-1/1.jpg?v=3ce75973',
  './photos/media-vn-58-1/2.jpg?v=a4c637b1',
  './photos/media-vn-61-1/1.jpg?v=fd24047c',
  './photos/media-vn-61-1/2.jpg?v=9088cb44',
  './photos/media-vn-61-2/1.jpg?v=77c6495c',
  './photos/media-vn-63-1/1.jpg?v=b64bafe2',
  './photos/media-vn-63-1/2.jpg?v=f953c83a',
  './photos/media-vn-67-1/1.jpg?v=f7e9f1a1',
  './photos/media-vn-67-1/2.jpg?v=a21e724e',
  './photos/media-vn-68-1/1.jpg?v=6366f12b',
  './photos/media-vn-68-1/2.jpg?v=063c4f01',
  './photos/media-vn-69-1/1.jpg?v=65f62c5b',
  './photos/media-vn-69-1/2.jpg?v=88a24c41',
  './photos/media-vn-71-1/1.jpg?v=192fcd46',
  './photos/media-vn-71-1/2.jpg?v=3d03a5f9',
  './photos/media-vn-71-2/1.jpg?v=aa70d6d8',
  './photos/media-vn-74-1/1.jpg?v=e6ed243c',
  './photos/media-vn-74-1/2.jpg?v=64742645',
  './photos/media-vn-75-1/1.jpg?v=b0f64d60',
  './photos/media-vn-75-1/2.jpg?v=02c8d16b',
  './photos/media-vn-75-2/1.jpg?v=44a1f877',
  './photos/media-vn-79-1/1.jpg?v=c3baefca',
  './photos/media-vn-79-1/2.jpg?v=4e71f1ae',
  './photos/media-vn-81-1/1.jpg?v=5a4acb62',
  './photos/media-vn-81-1/2.jpg?v=1e9a270e',
  './photos/media-vn-82-1/1.jpg?v=ffb2dc0b',
  './photos/media-vn-82-1/2.jpg?v=7641160f',
  './photos/media-vn-86-1/1.jpg?v=3ea2899a',
  './photos/media-vn-86-1/2.jpg?v=39f66fda',
  './photos/media-vn-88-1/1.jpg?v=9b3cec1b',
  './photos/media-vn-88-1/2.jpg?v=64a94e5d',
  './photos/phnom-penh-bassac-lane/1.jpg?v=ca90eee2',
  './photos/phnom-penh-bassac-lane/3.jpg?v=92d4cbe7',
  './photos/phnom-penh-bophana-center/2.jpg?v=2c2bd702',
  './photos/phnom-penh-bophana-center/3.jpg?v=7f24232e',
  './photos/phnom-penh-bophana-center/4.jpg?v=65b7f565',
  './photos/phnom-penh-central-market/1.jpg?v=2c3da636',
  './photos/phnom-penh-central-market/2.jpg?v=1c255f5d',
  './photos/phnom-penh-central-market/3.jpg?v=56eaf3a3',
  './photos/phnom-penh-central-market/4.jpg?v=a0934104',
  './photos/phnom-penh-central-market/6.jpg?v=2833a600',
  './photos/phnom-penh-chaktomuk-walk-street/1.jpg?v=7c47bfc7',
  './photos/phnom-penh-chaktomuk-walk-street/3.jpg?v=faca6147',
  './photos/phnom-penh-chaktomuk-walk-street/4.jpg?v=7b45d303',
  './photos/phnom-penh-chaktomuk-walk-street/5.jpg?v=990bb82a',
  './photos/phnom-penh-chaktomuk-walk-street/6.jpg?v=c54f7c5b',
  './photos/phnom-penh-choeung-ek/1.jpg?v=b8c7c2f2',
  './photos/phnom-penh-choeung-ek/2.jpg?v=568d3349',
  './photos/phnom-penh-choeung-ek/3.jpg?v=d2a39de3',
  './photos/phnom-penh-choeung-ek/4.jpg?v=e89e5a46',
  './photos/phnom-penh-choeung-ek/5.jpg?v=e0c176ea',
  './photos/phnom-penh-choeung-ek/6.jpg?v=eb34d4e1',
  './photos/phnom-penh-factory-phnom-penh/1.jpg?v=1d90adae',
  './photos/phnom-penh-factory-phnom-penh/5.jpg?v=b810bb31',
  './photos/phnom-penh-factory-phnom-penh/6.jpg?v=894b02d0',
  './photos/phnom-penh-houb-houb/1.jpg?v=0aa33c26',
  './photos/phnom-penh-houb-houb/3.jpg?v=509cfbff',
  './photos/phnom-penh-houb-houb/4.jpg?v=b0efa72c',
  './photos/phnom-penh-houb-houb/5.jpg?v=3f1666cd',
  './photos/phnom-penh-independence-monument/1.jpg?v=cd58d50f',
  './photos/phnom-penh-independence-monument/4.jpg?v=3bf7fe5f',
  './photos/phnom-penh-khmer-noodles-st264/1.jpg?v=dce9173a',
  './photos/phnom-penh-khmer-noodles-st264/3.jpg?v=ce69a688',
  './photos/phnom-penh-khmer-noodles-st264/4.jpg?v=431c8db0',
  './photos/phnom-penh-koh-dach/2.jpg?v=2540571e',
  './photos/phnom-penh-koh-dach/3.jpg?v=bef4711b',
  './photos/phnom-penh-koh-dach/4.jpg?v=111660ff',
  './photos/phnom-penh-mekong-sunset-boat/1.jpg?v=2955b39c',
  './photos/phnom-penh-mekong-sunset-boat/3.jpg?v=65a2f28a',
  './photos/phnom-penh-meta-house/2.jpg?v=0c2a65e4',
  './photos/phnom-penh-meta-house/3.jpg?v=78ba06dd',
  './photos/phnom-penh-meta-house/4.jpg?v=a70c4317',
  './photos/phnom-penh-meta-house/6.jpg?v=7a59b660',
  './photos/phnom-penh-mony-charkvai/1.jpg?v=025de7a5',
  './photos/phnom-penh-national-museum/1.jpg?v=5dbbec7d',
  './photos/phnom-penh-national-museum/3.jpg?v=39691715',
  './photos/phnom-penh-national-museum/5.jpg?v=becdd395',
  './photos/phnom-penh-national-museum/6.jpg?v=f7d7d4bc',
  './photos/phnom-penh-olympic-stadium/1.jpg?v=b29afaf9',
  './photos/phnom-penh-olympic-stadium/2.jpg?v=522de03a',
  './photos/phnom-penh-olympic-stadium/4.jpg?v=71f703af',
  './photos/phnom-penh-olympic-stadium/5.jpg?v=06a643ea',
  './photos/phnom-penh-olympic-swimming-pool/1.jpg?v=09f6a466',
  './photos/phnom-penh-orussey-market/2.jpg?v=87c9273d',
  './photos/phnom-penh-orussey-market/3.jpg?v=bcd2b160',
  './photos/phnom-penh-orussey-market/6.jpg?v=bd7bdd47',
  './photos/phnom-penh-orussey-restaurant/1.jpg?v=3f35a559',
  './photos/phnom-penh-orussey-restaurant/3.jpg?v=923de580',
  './photos/phnom-penh-orussey-restaurant/6.jpg?v=25280d73',
  './photos/phnom-penh-oudong/1.jpg?v=19f83390',
  './photos/phnom-penh-oudong/5.jpg?v=ceb92bd8',
  './photos/phnom-penh-phnom-chisor/2.jpg?v=70b2a39c',
  './photos/phnom-penh-phnom-chisor/3.jpg?v=bc0fd873',
  './photos/phnom-penh-phnom-chisor/4.jpg?v=57cda484',
  './photos/phnom-penh-phnom-chisor/5.jpg?v=4c85e391',
  './photos/phnom-penh-phnom-penh-night-market/1.jpg?v=b318d45f',
  './photos/phnom-penh-phnom-penh-night-market/2.jpg?v=808d724b',
  './photos/phnom-penh-phnom-penh-night-market/3.jpg?v=3e96040a',
  './photos/phnom-penh-phnom-penh-night-market/6.jpg?v=2f1282e5',
  './photos/phnom-penh-phnom-penh-post-office/1.jpg?v=de979b7d',
  './photos/phnom-penh-phnom-penh-post-office/2.jpg?v=2494d28e',
  './photos/phnom-penh-phnom-penh-post-office/3.jpg?v=de6a1022',
  './photos/phnom-penh-phnom-penh-post-office/5.jpg?v=2eb2033d',
  './photos/phnom-penh-phnom-tamao/1.jpg?v=34633b5f',
  './photos/phnom-penh-phnom-tamao/4.jpg?v=4355aef5',
  './photos/phnom-penh-phnom-tamao/5.jpg?v=b33cf655',
  './photos/phnom-penh-phnom-tamao/6.jpg?v=ca7942dd',
  './photos/phnom-penh-romdeng-st240/3.jpg?v=17a0735d',
  './photos/phnom-penh-romdeng-st240/4.jpg?v=506ef4a9',
  './photos/phnom-penh-royal-palace/1.jpg?v=919c9931',
  './photos/phnom-penh-royal-palace/2.jpg?v=ab47fab6',
  './photos/phnom-penh-royal-palace/3.jpg?v=e4390aed',
  './photos/phnom-penh-royal-palace/5.jpg?v=0befd771',
  './photos/phnom-penh-russian-market/1.jpg?v=dcaf769e',
  './photos/phnom-penh-russian-market/2.jpg?v=fcc2dd1b',
  './photos/phnom-penh-russian-market/5.jpg?v=04f04483',
  './photos/phnom-penh-russian-market/6.jpg?v=c968f4af',
  './photos/phnom-penh-sacred-lotus-cafe/1.jpg?v=13fcef3d',
  './photos/phnom-penh-sacred-lotus-cafe/2.jpg?v=04736c0a',
  './photos/phnom-penh-sacred-lotus-cafe/3.jpg?v=36a05d55',
  './photos/phnom-penh-sacred-lotus-cafe/4.jpg?v=27abeedb',
  './photos/phnom-penh-sisowath-quay/1.jpg?v=9488d010',
  './photos/phnom-penh-sisowath-quay/2.jpg?v=21bd6e8f',
  './photos/phnom-penh-sisowath-quay/3.jpg?v=c42ba892',
  './photos/phnom-penh-sisowath-quay/4.jpg?v=d6e57f1d',
  './photos/phnom-penh-sophath-num-banh-chok/1.jpg?v=e517550e',
  './photos/phnom-penh-sophath-num-banh-chok/3.jpg?v=1c0ef7a2',
  './photos/phnom-penh-sophath-num-banh-chok/4.jpg?v=b6161f27',
  './photos/phnom-penh-sosoro-museum/1.jpg?v=9a117db4',
  './photos/phnom-penh-sosoro-museum/5.jpg?v=23722b21',
  './photos/phnom-penh-sovanna-bbq/1.jpg?v=edf6ca18',
  './photos/phnom-penh-sovanna-bbq/2.jpg?v=4f74f746',
  './photos/phnom-penh-sovanna-bbq/3.jpg?v=299ca7a2',
  './photos/phnom-penh-sovanna-bbq/4.jpg?v=4c394f92',
  './photos/phnom-penh-street-178-art/1.jpg?v=53cc90bb',
  './photos/phnom-penh-street-178-art/2.jpg?v=88267ff4',
  './photos/phnom-penh-street-178-art/3.jpg?v=5513a187',
  './photos/phnom-penh-thmor-da/5.jpg?v=1a9f4945',
  './photos/phnom-penh-thmor-da/6.jpg?v=4da247d3',
  './photos/phnom-penh-tonle-bati/1.jpg?v=3b0a9418',
  './photos/phnom-penh-tonle-bati/2.jpg?v=c2176922',
  './photos/phnom-penh-tuol-sleng/1.jpg?v=3ab04375',
  './photos/phnom-penh-tuol-sleng/4.jpg?v=24bd3bf7',
  './photos/phnom-penh-tuol-sleng/5.jpg?v=bbf974ed',
  './photos/phnom-penh-tuol-sleng/6.jpg?v=7b720d75',
  './photos/phnom-penh-wat-botum-park/2.jpg?v=fb64eb0c',
  './photos/phnom-penh-wat-langka-meditation/1.jpg?v=8f88bdf1',
  './photos/phnom-penh-wat-langka-meditation/5.jpg?v=3b0e8173',
  './photos/phnom-penh-wat-langka-meditation/6.jpg?v=e02e5e5b',
  './photos/phnom-penh-wat-ounalom/3.jpg?v=98155b24',
  './photos/phnom-penh-wat-ounalom/4.jpg?v=01e18505',
  './photos/phnom-penh-wat-ounalom/5.jpg?v=68ebdb6a',
  './photos/phnom-penh-wat-ounalom/6.jpg?v=e0ee8618',
  './photos/phnom-penh-wat-phnom/1.jpg?v=ba9ab344',
  './photos/phnom-penh-wat-phnom/2.jpg?v=93868b02',
  './photos/phnom-penh-wat-phnom/3.jpg?v=73976402',
  './photos/phnom-penh-wat-phnom/4.jpg?v=c9f34b5e',
  './photos/phnom-penh-wat-phnom/6.jpg?v=bfaa76dc',
  './photos/siem-reap-ang-chek/1.jpg?v=8c685a7c',
  './photos/siem-reap-ang-chek/2.jpg?v=c84e40c3',
  './photos/siem-reap-ang-chek/5.jpg?v=c748b32e',
  './photos/siem-reap-ang-chek/6.jpg?v=b7136344',
  './photos/siem-reap-angkor-wat/1.jpg?v=c25d89a6',
  './photos/siem-reap-angkor-wat/2.jpg?v=a41d9e49',
  './photos/siem-reap-angkor-wat/3.jpg?v=fccc2c05',
  './photos/siem-reap-apopo/1.jpg?v=6ad89ed2',
  './photos/siem-reap-apopo/3.jpg?v=43e89f8c',
  './photos/siem-reap-apopo/5.jpg?v=63b34eba',
  './photos/siem-reap-apopo/6.jpg?v=3c8f1eb5',
  './photos/siem-reap-artisans-angkor/1.jpg?v=8213cb2d',
  './photos/siem-reap-artisans-angkor/2.jpg?v=9c4322c5',
  './photos/siem-reap-artisans-angkor/3.jpg?v=ecf93fe3',
  './photos/siem-reap-artisans-angkor/4.jpg?v=023daf81',
  './photos/siem-reap-artisans-angkor/5.jpg?v=ce44964b',
  './photos/siem-reap-artisans-angkor/6.jpg?v=698a69d4',
  './photos/siem-reap-athvea/1.jpg?v=06a9aca5',
  './photos/siem-reap-athvea/2.jpg?v=304925dc',
  './photos/siem-reap-athvea/3.jpg?v=d3347f96',
  './photos/siem-reap-athvea/5.jpg?v=fbf170cb',
  './photos/siem-reap-bambu-stage/1.jpg?v=0f6e0418',
  './photos/siem-reap-bambu-stage/2.jpg?v=13452079',
  './photos/siem-reap-bambu-stage/5.jpg?v=9e4537de',
  './photos/siem-reap-bambu-stage/6.jpg?v=82b38875',
  './photos/siem-reap-baphuon/1.jpg?v=3bc38977',
  './photos/siem-reap-baphuon/3.jpg?v=b476b47e',
  './photos/siem-reap-baphuon/4.jpg?v=ac154608',
  './photos/siem-reap-baphuon/5.jpg?v=06757443',
  './photos/siem-reap-bean-embassy/1.jpg?v=b765873e',
  './photos/siem-reap-bean-embassy/2.jpg?v=6a45ceb9',
  './photos/siem-reap-bean-embassy/4.jpg?v=d6fbf36e',
  './photos/siem-reap-bean-embassy/5.jpg?v=ffaadc3d',
  './photos/siem-reap-beng-mealea/1.jpg?v=db7b363f',
  './photos/siem-reap-beng-mealea/2.jpg?v=f41ebafc',
  './photos/siem-reap-beng-mealea/5.jpg?v=46566494',
  './photos/siem-reap-beng-mealea/6.jpg?v=27824d99',
  './photos/siem-reap-botanical-garden/1.jpg?v=c8f657f3',
  './photos/siem-reap-botanical-garden/2.jpg?v=5c5fe58b',
  './photos/siem-reap-botanical-garden/3.jpg?v=c454aba3',
  './photos/siem-reap-botanical-garden/4.jpg?v=90d16997',
  './photos/siem-reap-butterfly-centre/2.jpg?v=ce5b4255',
  './photos/siem-reap-butterfly-centre/3.jpg?v=d8e075fb',
  './photos/siem-reap-butterfly-centre/6.jpg?v=4dfc142b',
  './photos/siem-reap-dumplings/1.jpg?v=b0692e20',
  './photos/siem-reap-dumplings/2.jpg?v=fa62c7f6',
  './photos/siem-reap-dumplings/3.jpg?v=0eda72f5',
  './photos/siem-reap-dumplings/6.jpg?v=72ba5799',
  './photos/siem-reap-kampong-khleang/1.jpg?v=58a1c42a',
  './photos/siem-reap-kampong-khleang/2.jpg?v=685da05d',
  './photos/siem-reap-kampong-khleang/3.jpg?v=4b9ba0f6',
  './photos/siem-reap-kampong-phluk/1.jpg?v=83be2740',
  './photos/siem-reap-kampong-phluk/3.jpg?v=79a1906f',
  './photos/siem-reap-kbal-spean/2.jpg?v=cccbef16',
  './photos/siem-reap-kbal-spean/4.jpg?v=6e1e278d',
  './photos/siem-reap-kbal-spean/5.jpg?v=34d3248d',
  './photos/siem-reap-kbal-spean/6.jpg?v=083b93c5',
  './photos/siem-reap-khmer-ceramics/1.jpg?v=dec8bb2f',
  './photos/siem-reap-khmer-grill/3.jpg?v=06531305',
  './photos/siem-reap-khmer-grill/4.jpg?v=ec822542',
  './photos/siem-reap-khmer-grill/5.jpg?v=554baf50',
  './photos/siem-reap-khmer-kitchen/1.jpg?v=ab40e558',
  './photos/siem-reap-khmer-kitchen/2.jpg?v=7a3065ba',
  './photos/siem-reap-khmer-kitchen/3.jpg?v=0e2bc479',
  './photos/siem-reap-khmer-taste/1.jpg?v=a2bae392',
  './photos/siem-reap-kitchen24/2.jpg?v=5bb9ea29',
  './photos/siem-reap-kitchen24/5.jpg?v=d89659ef',
  './photos/siem-reap-kulen/1.jpg?v=d17cea68',
  './photos/siem-reap-kulen/2.jpg?v=e68690db',
  './photos/siem-reap-kulen/4.jpg?v=3fb2a70c',
  './photos/siem-reap-kulen/6.jpg?v=044a5f2a',
  './photos/siem-reap-kun-khmer-club/1.jpg?v=81855598',
  './photos/siem-reap-landmine/1.jpg?v=70840ea0',
  './photos/siem-reap-landmine/3.jpg?v=d9e7cc02',
  './photos/siem-reap-landmine/5.jpg?v=b0abbdcc',
  './photos/siem-reap-landmine/6.jpg?v=e849cef9',
  './photos/siem-reap-lotus-farm/1.jpg?v=3244c2d8',
  './photos/siem-reap-lotus-farm/2.jpg?v=5149b11c',
  './photos/siem-reap-made-in-cambodia/4.jpg?v=f2685635',
  './photos/siem-reap-made-in-cambodia/5.jpg?v=bf28f141',
  './photos/siem-reap-neak-pean/1.jpg?v=1794b318',
  './photos/siem-reap-neak-pean/2.jpg?v=8e7ced79',
  './photos/siem-reap-neak-pean/3.jpg?v=66d065f1',
  './photos/siem-reap-neak-pean/5.jpg?v=33e5c30a',
  './photos/siem-reap-neary-khmer/2.jpg?v=57102034',
  './photos/siem-reap-neary-khmer/3.jpg?v=086249a7',
  './photos/siem-reap-neary-khmer/4.jpg?v=1660ac50',
  './photos/siem-reap-neary-khmer/5.jpg?v=fdc29415',
  './photos/siem-reap-old-market/1.jpg?v=73b28440',
  './photos/siem-reap-old-market/2.jpg?v=07e42b8f',
  './photos/siem-reap-old-market/3.jpg?v=e4675972',
  './photos/siem-reap-old-market/4.jpg?v=157df149',
  './photos/siem-reap-old-market/5.jpg?v=e4db27f1',
  './photos/siem-reap-peace-cafe/1.jpg?v=b6c25c97',
  './photos/siem-reap-phare/1.jpg?v=25f7948e',
  './photos/siem-reap-phare/2.jpg?v=729b4645',
  './photos/siem-reap-phare/3.jpg?v=11d05ab3',
  './photos/siem-reap-phare/6.jpg?v=b3b61b8b',
  './photos/siem-reap-phnom-krom/1.jpg?v=b89e1309',
  './photos/siem-reap-phnom-krom/2.jpg?v=b00ec856',
  './photos/siem-reap-phnom-krom/3.jpg?v=07a7e7ff',
  './photos/siem-reap-phnom-krom/6.jpg?v=0fd7afe5',
  './photos/siem-reap-phsar-leu/2.jpg?v=5dd912e0',
  './photos/siem-reap-phsar-leu/3.jpg?v=252246de',
  './photos/siem-reap-phsar-leu/5.jpg?v=cc74c3a7',
  './photos/siem-reap-phsar-leu/6.jpg?v=44752de6',
  './photos/siem-reap-pre-rup/1.jpg?v=cca875e5',
  './photos/siem-reap-pre-rup/3.jpg?v=1e98784d',
  './photos/siem-reap-pre-rup/4.jpg?v=54dcb40a',
  './photos/siem-reap-pre-rup/6.jpg?v=cf81dd2e',
  './photos/siem-reap-preah-dak/1.jpg?v=75aa1789',
  './photos/siem-reap-preah-dak/3.jpg?v=98b3d94a',
  './photos/siem-reap-preah-khan/1.jpg?v=0e50724f',
  './photos/siem-reap-preah-khan/3.jpg?v=29562b62',
  './photos/siem-reap-preah-khan/4.jpg?v=dd59af02',
  './photos/siem-reap-preah-ko/1.jpg?v=a6150715',
  './photos/siem-reap-preah-ko/3.jpg?v=aa12c833',
  './photos/siem-reap-preah-ko/4.jpg?v=01619eb0',
  './photos/siem-reap-preah-ko/5.jpg?v=adeed0c9',
  './photos/siem-reap-prom-rath/1.jpg?v=ba58ebd3',
  './photos/siem-reap-prom-rath/3.jpg?v=ccea221b',
  './photos/siem-reap-prom-rath/5.jpg?v=31cf42bf',
  './photos/siem-reap-prom-rath/6.jpg?v=92aa2404',
  './photos/siem-reap-pub-street/1.jpg?v=2a0c623d',
  './photos/siem-reap-pub-street/2.jpg?v=8e8cf281',
  './photos/siem-reap-pub-street/4.jpg?v=000f7a9b',
  './photos/siem-reap-pub-street/5.jpg?v=6842e1f5',
  './photos/siem-reap-riverside/2.jpg?v=e35e27c0',
  './photos/siem-reap-riverside/3.jpg?v=706af66f',
  './photos/siem-reap-riverside/4.jpg?v=4b4037a4',
  './photos/siem-reap-riverside/6.jpg?v=3ed08bc2',
  './photos/siem-reap-road-60/1.jpg?v=8eea34b9',
  './photos/siem-reap-road-60/5.jpg?v=f47f4186',
  './photos/siem-reap-roluos-bakong/1.jpg?v=dd8da045',
  './photos/siem-reap-roluos-bakong/2.jpg?v=750e11ef',
  './photos/siem-reap-roluos-bakong/3.jpg?v=c252287c',
  './photos/siem-reap-silk-farm/1.jpg?v=252a857c',
  './photos/siem-reap-silk-farm/2.jpg?v=fa17a6fe',
  './photos/siem-reap-silk-farm/3.jpg?v=48158bc8',
  './photos/siem-reap-silk-farm/6.jpg?v=197df611',
  './photos/siem-reap-sister-srey/1.jpg?v=730ea378',
  './photos/siem-reap-sombai/1.jpg?v=96ef64ac',
  './photos/siem-reap-sombai/2.jpg?v=0bda3d94',
  './photos/siem-reap-sombai/3.jpg?v=a230f4e7',
  './photos/siem-reap-sombai/4.jpg?v=43319d7c',
  './photos/siem-reap-ta-prohm/1.jpg?v=451a0af3',
  './photos/siem-reap-ta-prohm/2.jpg?v=6997bb2e',
  './photos/siem-reap-ta-prohm/5.jpg?v=fbc47b0f',
  './photos/siem-reap-tevy/1.jpg?v=b623292f',
  './photos/siem-reap-tevy/4.jpg?v=1acefb5f',
  './photos/siem-reap-tevy/6.jpg?v=ab6dc1a3',
  './photos/siem-reap-theams-gallery/2.jpg?v=600ae5ee',
  './photos/siem-reap-theams-gallery/3.jpg?v=18ffd25d',
  './photos/siem-reap-theams-gallery/5.jpg?v=011e22eb',
  './photos/siem-reap-theams-gallery/6.jpg?v=46630564',
  './photos/siem-reap-try-me/1.jpg?v=ba32bf1c',
  './photos/siem-reap-try-me/3.jpg?v=6a943b25',
  './photos/siem-reap-try-me/5.jpg?v=168d26ee',
  './photos/siem-reap-try-me/6.jpg?v=b6bb6b4e',
  './photos/siem-reap-war-museum/1.jpg?v=fc2e754f',
  './photos/siem-reap-war-museum/2.jpg?v=41d58ecd',
  './photos/siem-reap-war-museum/3.jpg?v=767e070a',
  './photos/siem-reap-war-museum/4.jpg?v=53e025d5',
  './photos/siem-reap-wat-bo/5.jpg?v=9e68ffb8',
  './photos/siem-reap-west-baray/1.jpg?v=82c0ba9c',
  './photos/siem-reap-west-baray/3.jpg?v=e90c52a1',
  './photos/siem-reap-west-baray/5.jpg?v=f97da863',
  './photos/t1-sea-1-luang-prabang-pak-ou-caves/1.jpg?v=1e6d20f5',
  './photos/t1-sea-1-luang-prabang-pak-ou-caves/4.jpg?v=d22e6bcb',
  './photos/t1-sea-1-luang-prabang-pak-ou-caves/6.jpg?v=04b4225e',
  './photos/t1-sea-1-luang-prabang-tad-sae/1.jpg?v=53acb023',
  './photos/t1-sea-1-luang-prabang-tad-sae/3.jpg?v=d6afce5d',
  './photos/t1-sea-1-luang-prabang-tad-sae/6.jpg?v=61e25800',
  './photos/t1-sea-1-luang-prabang-wat-mai/1.jpg?v=ad376f1e',
  './photos/t1-sea-1-luang-prabang-wat-mai/4.jpg?v=821a2916',
  './photos/t1-sea-1-luang-prabang-wat-mai/6.jpg?v=3d276e4c',
  './photos/t1-sea-1-luang-prabang-wat-wisunarat/2.jpg?v=db2ae1b8',
  './photos/t1-sea-1-luang-prabang-wat-wisunarat/3.jpg?v=5364ca82',
  './photos/t1-sea-1-siem-reap-angkor-national-museum/1.jpg?v=293d3ad8',
  './photos/t1-sea-1-siem-reap-angkor-national-museum/4.jpg?v=aa801190',
  './photos/t1-sea-1-siem-reap-banteay-srei/1.jpg?v=e87f10b2',
  './photos/t1-sea-1-siem-reap-banteay-srei/3.jpg?v=a1a170ea',
  './photos/t1-sea-1-siem-reap-banteay-srei/5.jpg?v=dfb15d84',
  './photos/t1-sea-1-siem-reap-bayon/1.jpg?v=dbdace0b',
  './photos/t1-sea-1-siem-reap-bayon/5.jpg?v=d01d3b4f',
  './photos/t1-sea-1-siem-reap-phnom-bakheng/1.jpg?v=86ef54e2',
  './photos/t1-sea-1-siem-reap-phnom-bakheng/6.jpg?v=529a3949',
  './photos/vientiane-pha-that-luang/1.jpg?v=ed0002c6',
  './photos/vientiane-pha-that-luang/2.jpg?v=fce47b71'
];
const CDN_FILES = [
  'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
  'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js',
  'https://unpkg.com/@maplibre/maplibre-gl-leaflet@0.0.22/leaflet-maplibre-gl.js'
];
const MAX_MAP_TILES = 1500;
const MAP_TRIM_EVERY_WRITES = 50;
const MAP_TRIM_INTERVAL_MS = 30000;
const NETWORK_TIMEOUT_MS = 3000;

const PHOTO_EXT_RE = /\.(?:jpg|jpeg|png|webp|gif)$/i;
const MAP_HOST_RE = /(?:^|\.)(?:openfreemap\.org|arcgisonline\.com)$/i;
const CDN_HOST_RE = /^(?:cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/i;

function classifyRequest(urlStr, method, hasAuth, scopeOrigin, scopePath) {
  if (String(method || 'GET').toUpperCase() !== 'GET') return 'bypass';
  if (hasAuth) return 'bypass';
  let u;
  try { u = new URL(urlStr); } catch { return 'bypass'; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return 'bypass';
  if (u.hostname === 'api.github.com') return 'bypass';
  if (MAP_HOST_RE.test(u.hostname)) return 'map';
  if (CDN_HOST_RE.test(u.hostname)) return 'cdn';
  const basePath = scopePath.endsWith('/') ? scopePath : scopePath + '/';
  if (u.origin === scopeOrigin) {
    if (u.pathname.startsWith(basePath)) {
      const rel = u.pathname.slice(basePath.length);
      if (/^photos\//i.test(rel) || PHOTO_EXT_RE.test(rel)) return 'photo';
      return 'shell';
    }
    if (PHOTO_EXT_RE.test(u.pathname)) return 'photo';
  }
  return 'bypass';
}

function classifyMapRequest(urlStr) {
  let u;
  try { u = new URL(urlStr); } catch { return 'map-tile'; }
  const p = u.pathname || '';
  if (/\.json$/i.test(p) || /^\/styles\//i.test(p) || /^\/planet\/?$/i.test(p)) {
    return 'map-json';
  }
  if (/^\/(?:fonts|glyphs|sprites)\//i.test(p)) {
    return 'map-asset';
  }
  return 'map-tile';
}

function canCacheResponse(kind, response) {
  if (!response) return false;
  if (response.type === 'opaque' || response.status === 0) {
    return kind === 'map' || kind === 'cdn';
  }
  return Boolean(response.ok);
}

function shouldWriteShellCache(urlStr, scopeOrigin, scopePath, shellFiles, hasCached) {
  if (!hasCached) return true;
  let u;
  try { u = new URL(urlStr); } catch { return false; }
  const basePath = scopePath.endsWith('/') ? scopePath : scopePath + '/';
  if (u.origin !== scopeOrigin || !u.pathname.startsWith(basePath)) return false;
  const rel = u.pathname.slice(basePath.length);
  if (!rel.startsWith('data/')) return false;
  const normList = (shellFiles || []).map(f => String(f || '').replace(/^\.\//, '').replace(/\?.*$/, ''));
  return !normList.includes(rel);
}

function shouldTrimMapCache(writesSinceTrim, nowMs, lastTrimAtMs) {
  if (writesSinceTrim >= MAP_TRIM_EVERY_WRITES) return true;
  if (lastTrimAtMs > 0 && nowMs - lastTrimAtMs >= MAP_TRIM_INTERVAL_MS) return true;
  return false;
}

function trimKeysToLimit(keys, maxEntries) {
  const list = Array.isArray(keys) ? keys : [];
  const limit = Math.max(0, Number(maxEntries) || 0);
  if (list.length <= limit) return [];
  return list.slice(0, list.length - limit);
}

function oldCachesToDelete(allNames, keepNames) {
  const keep = new Set(keepNames || []);
  return (allNames || []).filter(n => typeof n === 'string' && n.startsWith(CACHE_PREFIX) && !keep.has(n));
}

function stalePhotoUrls(cachedUrls, validPhotoFiles, scopeBaseUrl) {
  const valid = (validPhotoFiles || []).filter(f => f && f !== '__PHOTO_FILES__');
  if (!valid.length) return [];
  const validSet = new Set();
  for (const f of valid) {
    try { validSet.add(new URL(f, scopeBaseUrl).href); } catch {}
  }
  return (cachedUrls || []).filter(u => !validSet.has(u));
}

function isNavigationToShell(request, scopeOrigin, scopePath) {
  if (!request || request.mode !== 'navigate') return false;
  let u;
  try { u = new URL(request.url); } catch { return false; }
  const basePath = scopePath.endsWith('/') ? scopePath : scopePath + '/';
  return u.origin === scopeOrigin && (u.pathname === basePath || u.pathname === basePath + 'index.html');
}

const SwLogic = {
  CACHE_PREFIX,
  MAX_MAP_TILES,
  MAP_TRIM_EVERY_WRITES,
  MAP_TRIM_INTERVAL_MS,
  NETWORK_TIMEOUT_MS,
  classifyRequest,
  classifyMapRequest,
  canCacheResponse,
  shouldWriteShellCache,
  shouldTrimMapCache,
  trimKeysToLimit,
  oldCachesToDelete,
  stalePhotoUrls,
  isNavigationToShell
};
if (typeof module !== 'undefined' && module.exports) module.exports = SwLogic;

/* Service Worker 실행부 */
if (typeof self !== 'undefined' && typeof self.addEventListener === 'function' && typeof caches !== 'undefined') {
  const SHELL_CACHE = CACHE_PREFIX + 'shell-' + CACHE_VERSION;
  const PHOTO_CACHE = CACHE_PREFIX + 'photos';
  const MAP_CACHE = CACHE_PREFIX + 'map';
  const MAP_META_CACHE = CACHE_PREFIX + 'map-meta';

  const getScope = () => {
    const u = new URL(self.registration?.scope || self.location.href);
    const p = u.pathname.endsWith('/') ? u.pathname : u.pathname.replace(/[^/]*$/, '');
    return { origin: u.origin, path: p, base: u.origin + p };
  };

  const getShellList = () => {
    const list = SHELL_FILES.filter(f => f && f !== '__SHELL_FILES__');
    return list.length ? list : [
      './index.html', './app.css', './common.js', './transit.js', './story.js', './app.js', './trip.js',
      './offline.js', './locate.js', './sync.js', './manifest.webmanifest', './icon.svg',
      './data/trip.js', './data/cities.js', './data/transit.js'
    ];
  };

  let mapWritesSinceTrim = 0;
  let lastMapTrimAt = 0;

  const maybeTrimMapCache = async (cache) => {
    const now = Date.now();
    if (lastMapTrimAt === 0) lastMapTrimAt = now;
    mapWritesSinceTrim++;
    if (!shouldTrimMapCache(mapWritesSinceTrim, now, lastMapTrimAt)) return;
    mapWritesSinceTrim = 0;
    lastMapTrimAt = now;
    try {
      const keys = await cache.keys();
      const toDel = trimKeysToLimit(keys, MAX_MAP_TILES);
      for (const k of toDel) await cache.delete(k);
    } catch {}
  };

  const prunePhotos = async (validFiles) => {
    const list = Array.isArray(validFiles) && validFiles.length ? validFiles : PHOTO_FILES;
    const cleaned = list.filter(f => f && f !== '__PHOTO_FILES__');
    if (!cleaned.length) return;
    try {
      const { base } = getScope();
      const cache = await caches.open(PHOTO_CACHE);
      const keys = await cache.keys();
      const stale = new Set(stalePhotoUrls(keys.map(k => k.url), cleaned, base));
      for (const k of keys) {
        if (stale.has(k.url)) await cache.delete(k);
      }
    } catch {}
  };

  const networkFirstWithCache = async ({ req, cache, cacheKey, kind, ignoreSearch, fallbackKey, canWrite, offlineResponse }) => {
    const cached = await cache.match(cacheKey, ignoreSearch ? { ignoreSearch: true } : undefined)
      || (fallbackKey ? await cache.match(fallbackKey, { ignoreSearch: true }) : null);

    const handleNetRes = (res, hadCached) => {
      if (canCacheResponse(kind, res)) {
        if (canWrite(hadCached)) {
          cache.put(cacheKey, res.clone()).catch(() => {});
        }
        return res;
      }
      if (hadCached && cached) return cached;
      return res;
    };

    if (!cached) {
      try {
        const res = await fetch(req);
        return handleNetRes(res, false);
      } catch {
        return offlineResponse();
      }
    }

    const netPromise = fetch(req);
    let settled = false;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        resolve(cached);
      }, NETWORK_TIMEOUT_MS);

      netPromise.then(
        res => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve(handleNetRes(res, true));
          } else if (canCacheResponse(kind, res) && canWrite(true)) {
            cache.put(cacheKey, res.clone()).catch(() => {});
          }
        },
        () => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve(cached);
          }
        }
      );
    });
  };

  self.addEventListener('install', event => {
    event.waitUntil((async () => {
      const cache = await caches.open(SHELL_CACHE);
      const localFiles = getShellList();
      await Promise.all(localFiles.map(async f => {
        const res = await fetch(f, { cache: 'reload' });
        if (!canCacheResponse('shell', res)) {
          throw new Error(`shell precache failed: ${f} (${res ? res.status : 'no response'})`);
        }
        await cache.put(f, res);
      }));
      await Promise.allSettled(CDN_FILES.map(async u => {
        try {
          const res = await fetch(u, { mode: 'cors' });
          if (canCacheResponse('cdn', res)) { await cache.put(u, res); return; }
        } catch {}
        try {
          const res = await fetch(u, { mode: 'no-cors' });
          if (canCacheResponse('cdn', res)) await cache.put(u, res);
        } catch {}
      }));
      await self.skipWaiting();
    })());
  });

  self.addEventListener('activate', event => {
    event.waitUntil((async () => {
      const { origin, path } = getScope();
      const keys = await caches.keys();
      const del = oldCachesToDelete(keys, [SHELL_CACHE, PHOTO_CACHE, MAP_CACHE, MAP_META_CACHE]);
      const oldShellCaches = del.filter(n => n.startsWith(CACHE_PREFIX + 'shell-'));
      if (oldShellCaches.length) {
        const newShell = await caches.open(SHELL_CACHE);
        for (const oldName of oldShellCaches) {
          try {
            const oldCache = await caches.open(oldName);
            const oldKeys = await oldCache.keys();
            for (const req of oldKeys) {
              if (classifyRequest(req.url, 'GET', false, origin, path) !== 'cdn') continue;
              const exists = await newShell.match(req);
              if (!exists) {
                const oldRes = await oldCache.match(req);
                if (oldRes) await newShell.put(req, oldRes);
              }
            }
          } catch {}
        }
      }
      await Promise.all(del.map(k => caches.delete(k)));
      await prunePhotos();
      await self.clients.claim();
    })());
  });

  self.addEventListener('message', event => {
    const data = event?.data;
    if (data && data.type === 'PRUNE_PHOTOS') {
      event.waitUntil(prunePhotos(data.files));
    }
  });

  self.addEventListener('fetch', event => {
    const req = event.request;
    const { origin, path, base } = getScope();
    const kind = classifyRequest(req.url, req.method, req.headers.has('Authorization'), origin, path);
    if (kind === 'bypass') return;

    if (kind === 'shell') {
      event.respondWith((async () => {
        const cache = await caches.open(SHELL_CACHE);
        const isNav = isNavigationToShell(req, origin, path);
        const cacheKey = isNav ? new URL('index.html', base).href : req;
        const shellList = getShellList();
        return networkFirstWithCache({
          req,
          cache,
          cacheKey,
          kind: 'shell',
          ignoreSearch: isNav,
          fallbackKey: isNav ? './index.html' : null,
          canWrite: hadCached => shouldWriteShellCache(isNav ? cacheKey : req.url, origin, path, shellList, hadCached),
          offlineResponse: () => new Response('오프라인 상태입니다.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
        });
      })());
      return;
    }

    if (kind === 'photo') {
      event.respondWith((async () => {
        const cache = await caches.open(PHOTO_CACHE);
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (canCacheResponse('photo', res)) {
            cache.put(req, res.clone()).catch(() => {});
          }
          return res;
        } catch {
          return new Response('', { status: 504 });
        }
      })());
      return;
    }

    if (kind === 'map') {
      const mapKind = classifyMapRequest(req.url);
      if (mapKind === 'map-json') {
        event.respondWith((async () => {
          const cache = await caches.open(MAP_META_CACHE);
          return networkFirstWithCache({
            req,
            cache,
            cacheKey: req,
            kind: 'map',
            ignoreSearch: false,
            fallbackKey: null,
            canWrite: () => true,
            offlineResponse: () => new Response('', { status: 504 })
          });
        })());
        return;
      }
      if (mapKind === 'map-asset') {
        event.respondWith((async () => {
          const cache = await caches.open(MAP_META_CACHE);
          const cached = await cache.match(req);
          if (cached) return cached;
          try {
            const res = await fetch(req);
            if (canCacheResponse('map', res)) {
              cache.put(req, res.clone()).catch(() => {});
            }
            return res;
          } catch {
            return new Response('', { status: 504 });
          }
        })());
        return;
      }
      event.respondWith((async () => {
        const cache = await caches.open(MAP_CACHE);
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (canCacheResponse('map', res)) {
            cache.put(req, res.clone()).then(() => maybeTrimMapCache(cache)).catch(() => {});
          }
          return res;
        } catch {
          return new Response('', { status: 504 });
        }
      })());
      return;
    }

    if (kind === 'cdn') {
      event.respondWith((async () => {
        const cache = await caches.open(SHELL_CACHE);
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (canCacheResponse('cdn', res)) {
            cache.put(req, res.clone()).catch(() => {});
          }
          return res;
        } catch {
          return new Response('', { status: 504 });
        }
      })());
    }
  });
}
