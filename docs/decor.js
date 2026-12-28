/* 나뭇잎 섬 꾸미기와 벨 쓸 곳 - 규칙과 표 (웹 버전)
 *
 * 1. 섬 평가: 산장지기 다래가 내가 놓은 야외 가구와 내가 심은 꽃을 100점으로 보고 별 1~5개를 매긴다. 별은 내려가지 않는다.
 * 2. 손님 숙소: 온천 손님 산장의 방 여섯 칸을 벨로 열고, 손님 여덟 명의 취향(꼬리표)에 맞춰 꾸민다. 기한 · 벌 · 나쁜 평 없음.
 * 3. 꽃 교배: 나란히 심고 오늘 돌본 두 꽃에서 조합마다 하루 한 번 새 빛깔이 필 기회. 결과는 날짜 · 조합 · 자리로 정해지고 보장 횟수가 있다.
 * 4. 계절 옷: 세트 넷 × 세 부위를 벨로 산다. 실제 날짜의 주마다 한 세트씩 돌아가며 판다. 입은 부위마다 작은 효과 하나.
 *
 * 능력치 · 스트레스 · 육성 날짜 · 트로피 · 우정은 하나도 바꾸지 않는다. 주는 것은 벨 조금과 스탬프뿐이다.
 * 여기에는 계산과 문구만 있고 화면 · 입력 · 저장은 game.js 가 맡는다. 고친 것은 fx(할 일 목록)로 돌려주고 game.js 가 실제로 반영한다.
 * 데스크톱 버전의 src/decor.rs 와 반드시 같은 값을 내야 한다. 표와 문구(DATA)와 비교용 사례(CASES)는
 * tools/decor_gen.mjs 가 src/decor_data.json 으로 옮겨 적고, 데스크톱은 그 파일을 읽는다.
 * (tools/balance_check.mjs 가 데스크톱의 --decor-dump 출력과 parityDump() 를 비교한다.)
 */
(function (root) {
  'use strict';

  const MAP_W = 68, MAP_H = 54;
  const DAY_NO_MAX = 9999999;
  const COUNT_MAX = 999999;
  const ROOM_W = 10, ROOM_H = 8;
  const ROOMS = 6, GUESTS = 8, RECIPES = 7, OUTFITS = 12, BASE_FLOWERS = 5;
  /** 별 2~5개의 문턱 (0점부터 별 1개) */
  const STAR_AT = [25, 45, 65, 85];
  /** 별 2~5개에 한 번 받는 것: [벨, 스탬프] */
  const STAR_REWARD = [[150, 0], [250, 1], [400, 1], [600, 2]];
  /** 점수의 갈래: [하나에 몇 점, 상한] — 가짓수 · 고루 놓기 · 넉넉함 · 꽃 빛깔 · 돌봄 · 어울림 */
  const SCORE = [[3, 24], [4, 20], [1, 15], [2, 16], [1, 10], [3, 15]];
  /** 같은 가구는 몇 개까지 세는가 · 한 지역에 몇 개부터 '놓인 지역'인가 */
  const SAME_MAX = 2, REGION_MIN = 2;
  /** 숙박비: 기본 + 하트마다. 손님을 처음 배웅했을 때 한 번 받는 것 */
  const TIP_BASE = 5, TIP_HEART = 5;
  const FIRST_BELLS = 100, FIRST_STAMPS = 1;
  /** 방에서 가구를 놓을 수 없는 칸: 나가는 깔개 둘과 손님이 서는 칸 */
  const ROOM_BLOCK = [[4, 7], [5, 7], [7, 7]];
  const GUEST_AT = [7.5, 7.55];
  /** 산장: 건물 타일 · 문 앞 · 산장지기가 서는 곳 */
  const LODGE_TILE = [25, 11], LODGE_DOOR = [26, 13.3], KEEPER_SPOT = [27.6, 13.2];
  /** 처음 피운 빛깔마다 스탬프 · 일곱을 모두 피웠을 때 한 번 받는 벨 */
  const FOUND_STAMPS = 1, ALL_BELLS = 300;
  const STOCK_MAX = 99, TENDED_MAX = 600;
  /** 꽃다발 확률: 옷 한 부위마다 · 교배한 꽃을 되살렸을 때 · 상한 */
  const BOUQUET_PART = 0.02, BOUQUET_HYBRID = 0.05, BOUQUET_CAP = 0.9;
  /** 옷 한 부위마다: 공연 팁 % · 탐험 상자 벨 % · 축제 도장 벨 */
  const TIP_PCT = 3, CHEST_PCT = 5, STAMP_BELLS = 5;

  // ---- 표와 문구 (이 묶음이 그대로 데스크톱으로 간다) ----
  const DATA = {
    regions: ['마을', '동쪽 농장', '서쪽 사막', '남쪽 다도해', '북쪽 설산'],
    scoreNames: ['가짓수', '고루 놓기', '넉넉함', '꽃 빛깔', '돌봄', '어울림'],
    scoreHow: [
      '놓은 야외 가구의 서로 다른 종류마다 3점',
      '내 가구가 2개 이상 놓인 지역마다 4점 (다섯 지역)',
      '놓은 가구 하나에 1점 (같은 가구는 두 개까지만 세요)',
      '심은 꽃의 서로 다른 빛깔마다 2점',
      '오늘 물뿌리개로 돌본 내 꽃 한 송이에 1점',
      '바로 곁에 내 꽃이 있는 가구마다 3점',
    ],
    starLines: [
      '이제 막 꾸미기 시작한 섬이네요. 하나씩 놓아 봐요.',
      '손길이 닿은 섬이에요. 걸음이 즐거워요.',
      '구석구석 볼거리가 생겼어요!',
      '손님들이 사진을 찍고 싶어 할 섬이에요!',
      '섬 어디에 서도 그림 같아요. 정말 멋져요!',
    ],
    // 꽃: 앞의 다섯은 처음부터 있는 꽃(상점 없이 마음껏 심는다), 뒤의 일곱은 교배로 피우는 빛깔
    flowers: [
      { id: 'tulip_red', name: '빨간 튤립', color: '#ee565e' },
      { id: 'tulip_yellow', name: '노란 튤립', color: '#fcd440' },
      { id: 'cosmos_pink', name: '분홍 코스모스', color: '#f88eba' },
      { id: 'rose_white', name: '하얀 장미', color: '#fcfaf6' },
      { id: 'hyacinth_blue', name: '파란 히아신스', color: '#68a6f6' },
      { id: 'tulip_orange', name: '주황 튤립', color: '#f59a3c' },
      { id: 'rose_pink', name: '분홍 장미', color: '#f7a8c4' },
      { id: 'hyacinth_purple', name: '보라 히아신스', color: '#9a7ae0' },
      { id: 'cosmos_apricot', name: '살구 코스모스', color: '#f8c090' },
      { id: 'rose_sunset', name: '노을 장미', color: '#f0704a' },
      { id: 'hyacinth_star', name: '별빛 히아신스', color: '#c8d8ff' },
      { id: 'tulip_rainbow', name: '무지개 튤립', color: '#ff9ad5' },
    ],
    // 조합: a + b → 새 빛깔(꽃 번호 5 + 조합 번호). pct = 확률(%), sure = 이 횟수째에는 반드시 핀다
    recipes: [
      { a: 0, b: 1, pct: 30, sure: 4, tier: 1 },
      { a: 3, b: 0, pct: 30, sure: 4, tier: 1 },
      { a: 4, b: 2, pct: 30, sure: 4, tier: 1 },
      { a: 2, b: 1, pct: 30, sure: 4, tier: 1 },
      { a: 5, b: 6, pct: 20, sure: 5, tier: 2 },
      { a: 7, b: 8, pct: 20, sure: 5, tier: 2 },
      { a: 9, b: 10, pct: 15, sure: 6, tier: 3 },
    ],
    tags: ['포근함', '자연', '소리', '배움', '빛', '맛', '바다', '별'],
    // 실내 가구와 그 느낌(꼬리표 번호). 이름표(id)는 게임의 실내 가구 이름표와 같다.
    indoor: [
      { id: 'bed', name: '포근한 침대', tags: [0] },
      { id: 'table', name: '원목 테이블', tags: [5] },
      { id: 'plant', name: '화분 식물', tags: [1] },
      { id: 'musicbox', name: '축음기 오르골', tags: [2] },
      { id: 'bookshelf', name: '원목 책장', tags: [3] },
      { id: 'fireplace', name: '따스한 벽난로', tags: [0, 4] },
      { id: 'rug', name: '폭신한 러그', tags: [0] },
      { id: 'sofa', name: '티타임 소파', tags: [0] },
      { id: 'leaflamp', name: '나뭇잎 무드등', tags: [4, 1] },
      { id: 'stampframe', name: '스탬프 수집 액자', tags: [3] },
      { id: 'fishtank', name: '유리 어항', tags: [6, 1] },
      { id: 'bugframe', name: '나비 표본 액자', tags: [1, 3] },
      { id: 'starmobile', name: '별조각 모빌', tags: [7, 4] },
      { id: 'icelamp', name: '얼음 수정 등', tags: [4, 7] },
      { id: 'seachime', name: '바다 유리 풍경', tags: [6, 2] },
      { id: 'rockchair', name: '흔들의자', tags: [0] },
      { id: 'bdaycake', name: '생일 케이크', tags: [5] },
    ],
    wallpapers: ['cream', 'sakura', 'mint', 'starry'],
    floors: ['oak', 'check', 'tatami'],
    rooms: [
      { name: '첫눈 방', price: 1500 },
      { name: '솔바람 방', price: 5000 },
      { name: '물안개 방', price: 12000 },
      { name: '별보기 방', price: 25000 },
      { name: '단풍 방', price: 45000 },
      { name: '달맞이 방', price: 70000 },
    ],
    keeper: {
      name: '다래', title: '산장지기',
      hello: '어서 와요! 온천 손님 산장의 산장지기 다래예요. 방을 열고 꾸미면 손님을 모실 수 있어요.',
      rateIntro: '섬을 한 바퀴 둘러보고 별을 매겨 드릴게요. 낮아질 일은 없으니 마음 편히 물어보세요.',
      flower: '나란히 심은 꽃을 함께 돌보면 가끔 새 빛깔이 피어요. 서두를 것 없어요, 꽃은 기다려 주니까요.',
      outfit: '철마다 어울리는 옷을 한 주에 한 벌씩 걸어 둬요. 놓쳐도 네 주 뒤에 다시 돌아와요.',
      look: { body: 1, skin: '#f6d4b4', hair: '#7a4a2c', shirt: '#c8643c', hat: 4, face: 0, back: 0, scarf: 3 },
    },
    // 손님: likes = 좋아하는 꼬리표 셋. react = 하트 0~3 일 때의 말. story = 처음 배웅할 때의 이야기 세 줄. look = 그릴 때 쓰는 기존 파츠
    guests: [
      {
        name: '해솔', title: '여행 화가', likes: [1, 4, 0],
        hello: '그림 도구만 들고 왔어요. 초록빛이 보이고 불빛이 따뜻한, 포근한 방이면 붓이 절로 움직여요.',
        react: ['창밖 눈밭만 봐도 그릴 게 많네요. 잘 쉬고 있어요.', '마음이 놓이는 방이에요. 스케치북을 벌써 펼쳤어요.', '여기 앉으면 색이 술술 떠올라요. 고마워요!', '이 방을 통째로 그림에 담고 싶어요. 정말 좋아요!'],
        note: '눈 내린 창가와 따뜻한 방을 한 장에 그려 두고 갑니다. — 해솔',
        story: ['떠나는 아침, 해솔은 스케치북 한 장을 조심스레 뜯어 냈어요.', '눈 덮인 지붕 아래 노란 창 하나가 그려져 있었어요.', '"이 창이 제일 따뜻해 보여서요. 문 옆에 걸어 두세요."'],
        look: { body: 1, skin: '#f8dcc0', hair: '#5a3a28', shirt: '#6aa8d8', hat: 1, face: 0, back: 1, scarf: 1 },
      },
      {
        name: '가람', title: '떠돌이 악사', likes: [2, 0, 5],
        hello: '악기 하나 메고 섬을 돌아요. 소리가 흐르고, 푹 앉을 데가 있고, 따뜻한 밥상이 있으면 더 바랄 게 없지요.',
        react: ['조용해서 새 노래를 흥얼거리기 좋네요.', '좋은 방이네요. 한 곡 뽑고 싶어져요.', '발끝이 절로 박자를 타요. 고마워요!', '이 방이 곧 작은 공연장이에요. 최고예요!'],
        note: "이 산장에서 지은 노래에 '온천 왈츠'라는 이름을 붙였어요. — 가람",
        story: ['가람은 문 앞에서 악기를 꺼내 짧은 곡을 들려줬어요.', '온천 김처럼 느릿하고 포근한 가락이었어요.', '"제목은 아직 없어요. 다음에 올 때까지 생각해 둘게요."'],
        look: { body: 2, skin: '#e8c09a', hair: '#2e2a3a', shirt: '#8a5ac8', hat: 2, face: 0, back: 2, scarf: 4 },
      },
      {
        name: '슬기', title: '동화 작가', likes: [3, 0, 4],
        hello: '다음 동화를 쓰러 왔어요. 책이 곁에 있고, 포근하고, 불빛이 은은하면 글이 잘 써져요.',
        react: ['눈 오는 소리를 들으며 첫 줄을 고르고 있어요.', '아늑해요. 한 쪽은 벌써 썼어요.', '이야기가 술술 풀려요. 고마워요!', '이 방에서 한 권을 다 쓸 수 있겠어요. 정말 좋아요!'],
        note: '새 동화의 주인공이 묵는 산장은 이 방을 닮았답니다. — 슬기',
        story: ['슬기는 밤새 쓴 원고의 첫 장을 보여 줬어요.', "'눈 오는 섬의 작은 산장에는 다정한 주인이 살았습니다.'", '"주인공 이름은… 비밀이에요. 책이 나오면 보내 드릴게요."'],
        look: { body: 1, skin: '#f6d8c0', hair: '#a8643c', shirt: '#e8b04a', hat: 0, face: 1, back: 0, scarf: 2 },
      },
      {
        name: '고운', title: '찻집 할머니', likes: [5, 1, 0],
        hello: '찻집을 잠깐 닫고 쉬러 왔다우. 차 한 잔 놓을 상, 풀 내음, 포근한 자리면 족하지.',
        react: ['눈 구경이 좋구먼. 편히 쉬고 있다우.', '마음 쓴 게 보이는구먼. 고맙다우.', '차 맛이 절로 나는 방이야. 고맙다우!', '우리 찻집보다 아늑하구먼. 참 좋다우!'],
        note: '따뜻한 차 한 잔 같은 방이었다우. 또 오리다. — 고운',
        story: ['고운 할머니는 보자기에서 작은 찻잎 주머니를 꺼냈어요.', '"우리 찻집에서 제일 아끼는 거라우."', '"손님 올 때 한 잔씩 내 주구려. 방이 더 따뜻해질 게야."'],
        look: { body: 1, skin: '#f2d2b6', hair: '#d8d8de', shirt: '#7aa86a', hat: 0, face: 1, back: 0, scarf: 5 },
      },
      {
        name: '미리내', title: '별지기', likes: [7, 4, 3],
        hello: '설산의 밤하늘을 보러 왔어요. 별이 떠오르는 것, 고운 불빛, 펼쳐 볼 책이 있으면 밤이 짧아요.',
        react: ['창밖 하늘만으로도 볼 게 많아요. 잘 지내요.', '밤을 보내기 좋은 방이에요.', '별 이름을 적다 보니 날이 새겠어요. 고마워요!', '방 안에도 밤하늘이 있네요. 정말 좋아요!'],
        note: '이 방 창가에서 별똥별을 일곱 개 세었어요. — 미리내',
        story: ['미리내는 손으로 그린 별자리 쪽지를 내밀었어요.', '이 섬 위로 지나가는 별들에 작은 이름이 하나씩 붙어 있었어요.', '"저 별은 산장지기 별, 그 옆은… 당신 별이에요."'],
        look: { body: 0, skin: '#f4dcc8', hair: '#3a4a8a', shirt: '#2e3a66', hat: 3, face: 0, back: 3, scarf: 0 },
      },
      {
        name: '마루', title: '옛 선장', likes: [6, 5, 2],
        hello: '배에서 내린 지 오래라 바다가 그립구려. 바다 냄새 나는 것, 든든한 밥상, 귀가 즐거운 소리가 좋소.',
        react: ['뭍의 잠자리도 나쁘지 않구려. 잘 쉬오.', '정성이 보이는구려. 고맙소.', '파도 소리가 들리는 듯하오. 고맙소!', '내 배의 선실보다 낫구려. 참 좋소!'],
        note: '뭍에서도 바다를 만났소. 다음 항해 이야기는 여기서 풀겠소. — 마루',
        story: ['마루 선장은 낡은 나침반을 꺼내 한참 들여다봤어요.', '"바늘이 자꾸 이 섬을 가리키는구려."', '"길을 잃으면 여기로 오면 되겠소. 좋은 항구를 찾았소."'],
        look: { body: 2, skin: '#d8a880', hair: '#e8e8ee', shirt: '#2e5a8a', hat: 5, face: 2, back: 0, scarf: 0 },
      },
      {
        name: '도담', title: '꼬마 탐험가', likes: [1, 7, 5],
        hello: '섬을 다 탐험할 거예요! 풀이랑 벌레, 반짝이는 별, 맛있는 거! 그게 제일 좋아요!',
        react: ['눈밭에서 발자국 놀이 했어요! 재밌어요!', '우아, 좋은 방이다!', '탐험 기지로 딱이에요! 고마워요!', '여기가 내 비밀 기지예요! 최고예요!'],
        note: "탐험 지도에 여기를 '제일 좋은 곳'이라고 적었어요! — 도담",
        story: ['도담이는 주머니에서 반질반질한 조약돌을 꺼냈어요.', '"탐험에서 찾은 것 중에 제일 예쁜 거예요!"', '"다음엔 더 큰 걸 찾아올게요. 기지 잘 지켜 주세요!"'],
        look: { body: 0, skin: '#f8d8b8', hair: '#c87a3c', shirt: '#e8743c', hat: 1, face: 0, back: 4, scarf: 3 },
      },
      {
        name: '한결', title: '등대 기술자', likes: [4, 6, 3],
        hello: '등대 불을 손보는 사람입니다. 밝은 빛, 바다가 떠오르는 것, 들춰 볼 책이 있으면 마음이 놓입니다.',
        react: ['눈밭의 고요함도 좋군요. 잘 쉬고 있습니다.', '깔끔하고 좋은 방입니다.', '일 생각을 잊고 쉬었습니다. 고맙습니다!', '불빛 하나하나에 마음이 담겼군요. 정말 좋습니다!'],
        note: '이 방의 불빛은 등대만큼 따뜻했습니다. — 한결',
        story: ['한결은 떠나기 전에 문 앞 등을 꼼꼼히 닦아 줬어요.', '"불빛이 멀리서도 보이면 손님이 길을 잃지 않습니다."', '"이 산장은 이미 누군가의 등대군요."'],
        look: { body: 2, skin: '#eac8a4', hair: '#4a4a52', shirt: '#d8c04a', hat: 0, face: 2, back: 2, scarf: 1 },
      },
    ],
    // 계절 옷 세트: 주 번호를 4로 나눈 나머지의 세트를 그 주에 판다
    sets: [
      { name: '벚꽃 나들이', season: '봄', effect: '마른 꽃에 물을 줄 때 꽃다발 확률 +2%p', unit: '+2%p' },
      { name: '파도 소리', season: '여름', effect: '음악당 정식 공연의 팁 +3%', unit: '+3%' },
      { name: '단풍 길잡이', season: '가을', effect: '탐험 상자의 벨 +5%', unit: '+5%' },
      { name: '눈꽃 나들이', season: '겨울', effect: `계절 축제 도장 하나의 벨 +${STAMP_BELLS}`, unit: `+${fmtBell(STAMP_BELLS)}벨` },
    ],
    slotNames: ['머리 장식', '얼굴 파츠', '등 파츠', '목도리 색'],
    // 옷: set = 세트, slot = 부위(0 머리 · 2 등 · 3 목도리), part = 그 부위의 파츠 번호
    outfits: [
      { set: 0, slot: 3, part: 7, name: '벚꽃 분홍', price: 800 },
      { set: 0, slot: 0, part: 8, name: '벚꽃 밀짚모자', price: 1500 },
      { set: 0, slot: 2, part: 6, name: '꽃바구니 배낭', price: 2600 },
      { set: 1, slot: 3, part: 8, name: '바다 물빛', price: 900 },
      { set: 1, slot: 0, part: 9, name: '조개 머리띠', price: 1600 },
      { set: 1, slot: 2, part: 7, name: '소라 등가방', price: 2800 },
      { set: 2, slot: 3, part: 9, name: '단풍 주황', price: 1000 },
      { set: 2, slot: 0, part: 10, name: '도토리 모자', price: 1800 },
      { set: 2, slot: 2, part: 8, name: '밤송이 배낭', price: 3000 },
      { set: 3, slot: 3, part: 10, name: '눈꽃 하양', price: 1100 },
      { set: 3, slot: 0, part: 11, name: '털방울 모자', price: 2000 },
      { set: 3, slot: 2, part: 9, name: '눈송이 날개', price: 3300 },
    ],
    scarfColors: ['#f7b8cc', '#58c0d8', '#e8843c', '#f4f8ff'],
    ui: {
      tab: '꾸미기 (H)',
      tabShort: '꾸밈',
      views: ['섬 평가', '손님 숙소', '꽃 교배', '계절 옷'],
      lodgeName: '온천 손님 산장',
      clock: '기기의 시계가 지난번보다 앞선 날짜예요. 날짜가 따라올 때까지 배웅과 꽃 교배는 쉬어요.',
      rateBtn: '평가 받기',
      rateRule: '내가 놓은 야외 가구와 내가 심은 꽃만 봐요. 별은 한 번 받으면 내려가지 않아요.',
      rateNever: '아직 평가를 받아 본 적이 없어요.',
      tipHead: '다래의 귀띔',
      tipKinds: '아직 놓아 보지 않은 가구가 있어요. 새 가구를 하나 놓으면 +3점이에요.',
      tipSame: '같은 가구는 두 개까지만 세요. 다른 가구를 놓으면 하나에 +1점이에요.',
      tipNear: '가구 바로 곁에 꽃을 심어 보세요. 꽃 곁의 가구마다 +3점이에요.',
      tipFull: '더 바랄 게 없는 섬이에요. 손님들이 오래 머물고 싶어 해요!',
      rewardHead: '별마다 한 번 받는 선물',
      got: '받았어요',
      notYet: '아직',
      lodgeRule: '방을 열고 손님을 모셔요. 손님은 기한 없이 기다려 주고, 가구는 언제든 도로 가져갈 수 있어요.',
      lodgeTip: `숙박비는 하룻밤에 ${fmtBell(TIP_BASE)}벨 + 하트마다 ${fmtBell(TIP_HEART)}벨이에요. 손님을 처음 배웅하면 ${fmtBell(FIRST_BELLS)}벨과 스탬프 ${FIRST_STAMPS}개를 더 받아요.`,
      roomGo: '방 꾸미러 가기',
      invite: '손님 맞이하기',
      inviteBack: '고르기 닫기',
      inviteDo: '모시기',
      bye: '배웅하기',
      send: '다른 손님으로 바꾸기',
      noBed: '침대가 있으면 푹 잘 수 있을 거예요.',
      waitNight: '하룻밤 묵고 나면(새벽 5시가 지나면) 배웅할 수 있어요.',
      ready: '푹 쉬었대요. 배웅할 수 있어요!',
      empty: '비어 있어요. 손님을 맞이해 보세요.',
      locked: '앞 방을 먼저 열어요.',
      short: '벨이 모자라요.',
      busy: '다른 방에 묵고 있어요',
      bookHead: '방명록',
      bookNone: '아직 묵은 적이 없어요.',
      flowerRule: [
        '내가 심은 두 꽃을 위아래나 좌우로 나란히 두고, 오늘 둘 다 물뿌리개로 돌봐 주세요.',
        '조합마다 하루에 한 번 새 빛깔이 필 기회가 와요. 하루는 새벽 5시에 넘어가요.',
        '확률은 아래에 적힌 그대로이고, 적힌 횟수째에는 반드시 피어요. 핀 꽃은 꽃 주머니에 들어와요.',
      ],
      unknown: '???',
      unknownNote: '앞 단계의 두 빛깔을 피우면 알게 돼요',
      triedToday: '오늘은 이미 시도했어요',
      notTried: '오늘 아직 시도하지 않았어요',
      flowerRewards: `처음 피운 빛깔마다 스탬프 ${FOUND_STAMPS}개 · 일곱 빛깔을 모두 피우면 ${fmtBell(ALL_BELLS)}벨`,
      outfitRule: '한 주(월요일 새벽 5시부터)에 한 세트씩 팔아요. 산 옷은 언제든 입을 수 있고, 네 주마다 같은 세트가 다시 와요.',
      outfitEffect: '효과는 입고 있는 부위 수만큼만 들어요. 능력치나 승패에는 닿지 않아요.',
      weekNames: ['이번 주', '다음 주', '2주 뒤', '3주 뒤'],
      buy: '사기',
      wear: '입기',
      off: '벗기',
      owned: '가지고 있어요',
      closetHead: '내 옷장',
      closetNone: '아직 산 옷이 없어요.',
      lockWhere: '계절 옷 (수첩의 꾸미기 탭)',
      keeperHint: '산장지기 다래예요. Space/E로 섬 평가와 손님 숙소를 물어보세요.',
      guestSpot: '손님 자리',
      enter: '에 들어왔어요!',
      leave: '나가기',
      out: '나뭇잎 섬으로 나왔어요!',
      doorHint: '온천 손님 산장 앞이에요. Space/E로 들어갈 수 있어요.',
      doorHintNone: '온천 손님 산장 앞이에요. Space/E로 산장지기 다래에게 방을 물어보세요.',
      roomHint: '바닥을 눌러 가구를 놓고, 놓인 가구를 누르면 도로 가져가요.',
      roomBlocked: '여기는 손님이 서는 자리예요. 다른 칸에 놓아 주세요.',
      roomNoStock: '보유 수량이 부족해요! 도토리 상점에서 구매해 보세요.',
      roomPlaced: '손님 방에 가구를 놓았어요!',
      roomTaken: '가구를 가방으로 정리했어요!',
      exitMat: '섬으로 나가기',
      bookBtn: '숙소 수첩',
      stockNone: '꽃 주머니에 그 꽃이 없어요. 꽃 교배로 피워 보세요.',
    },
  };

  function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
  function int(v, def, lo, hi) { return isNum(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : def; }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function mix32(x) {
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    return (x ^ (x >>> 16)) >>> 0;
  }
  function mix(a, b) { return mix32((Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b + 1) | 0, 0x85EBCA6B)) | 0); }
  /** 받침이 있으면 a, 없으면 b 를 붙인다 (한글이 아니면 b) */
  /** 벨 액수는 어디서나 세 자리마다 쉼표를 찍는다 (윗줄의 벨 표시와 같은 모양). */
  function fmtBell(n) { return String(Math.trunc(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function part(word, a, b) {
    const c = word.charCodeAt(word.length - 1);
    return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0 ? a : b;
  }
  function josa(word, a, b) { return word + part(word, a, b); }
  function tileNo(tx, ty) { return ty * MAP_W + tx; }
  /** 지역 번호: 0 마을 · 1 동쪽 · 2 서쪽 · 3 남쪽 · 4 북쪽 (game.js 의 regionAt 과 같은 차례) */
  function regionOf(tx, ty) { return ty <= 15 ? 4 : ty >= 38 ? 3 : tx <= 19 ? 2 : tx >= 48 ? 1 : 0; }
  function indoorIdx(id) { return DATA.indoor.findIndex(f => f.id === id); }
  function flowerIdx(id) { return DATA.flowers.findIndex(f => f.id === id); }

  // ---- 상태 ----
  function emptyRoom() { return { wp: 0, fl: 0, guest: -1, since: 0, items: [] }; }
  function emptyState() {
    return {
      ver: 1,
      seenDay: 0,
      // best = 가장 높았던 점수 · paid = 별 2~5의 선물을 받았는가 · asked = 평가를 받아 본 적이 있는가
      rate: { best: 0, paid: [false, false, false, false], asked: false },
      // open = 연 방의 수 · rooms = 방마다 벽지 · 바닥 · 묵는 손님(-1 없음) · 온 날 · 가구 [x, y, 이름표]
      // book = 손님마다 묵은 횟수와 가장 높았던 하트
      lodge: { open: 0, rooms: [0, 1, 2, 3, 4, 5].map(emptyRoom), book: [0, 1, 2, 3, 4, 5, 6, 7].map(() => ({ n: 0, best: 0 })) },
      // day = 돌본 꽃을 적은 날 · tended = 그날 돌본 꽃의 타일 번호 · tried = 조합마다 마지막으로 시도한 날
      // miss = 잇달아 빗나간 횟수 · found = 피워 본 빛깔 · stock = 꽃 주머니 · all = 일곱을 모두 피운 선물을 받았는가
      flower: { day: 0, tended: [], tried: [0, 0, 0, 0, 0, 0, 0], miss: [0, 0, 0, 0, 0, 0, 0], found: [false, false, false, false, false, false, false], stock: [0, 0, 0, 0, 0, 0, 0], all: false },
      outfit: { own: [false, false, false, false, false, false, false, false, false, false, false, false] },
    };
  }
  function roomBlocked(x, y) { return ROOM_BLOCK.some(b => b[0] === x && b[1] === y); }
  /**
   * 저장된 기록을 다듬는다. 모양이 틀린 칸은 기본값.
   * 숙소의 가구는 모르는 이름표만 버리고, 자리가 틀렸거나 겹쳤거나 닫힌 방에 적힌 것은 refund(이름표 목록)로 돌려준다.
   */
  function normalizeFull(raw) {
    const out = emptyState();
    const refund = [];
    if (!isObj(raw)) return { state: out, refund };
    out.seenDay = int(raw.seenDay, 0, 0, DAY_NO_MAX);
    const rt = isObj(raw.rate) ? raw.rate : {};
    out.rate = { best: int(rt.best, 0, 0, 100), paid: [0, 1, 2, 3].map(i => arr(rt.paid)[i] === true), asked: rt.asked === true };
    const lg = isObj(raw.lodge) ? raw.lodge : {};
    out.lodge.open = int(lg.open, 0, 0, ROOMS);
    const staying = new Set();
    out.lodge.rooms = [0, 1, 2, 3, 4, 5].map(r => {
      const q = isObj(arr(lg.rooms)[r]) ? arr(lg.rooms)[r] : {};
      const room = emptyRoom();
      const opened = r < out.lodge.open;
      room.wp = int(q.wp, 0, 0, DATA.wallpapers.length - 1);
      room.fl = int(q.fl, 0, 0, DATA.floors.length - 1);
      const g = int(q.guest, -1, -1, GUESTS - 1);
      if (opened && g >= 0 && !staying.has(g)) { staying.add(g); room.guest = g; room.since = int(q.since, 0, 0, DAY_NO_MAX); }
      const used = new Set();
      for (const it of arr(q.items)) {
        if (!Array.isArray(it) || typeof it[2] !== 'string' || indoorIdx(it[2]) < 0) continue;
        const x = int(it[0], -1, -1, ROOM_W), y = int(it[1], -1, -1, ROOM_H);
        const ok = opened && isNum(it[0]) && isNum(it[1]) && x === it[0] && y === it[1] && x >= 0 && y >= 0 && x < ROOM_W && y < ROOM_H && !roomBlocked(x, y) && !used.has(y * ROOM_W + x);
        if (!ok) { refund.push(it[2]); continue; }
        used.add(y * ROOM_W + x);
        room.items.push([x, y, it[2]]);
      }
      return room;
    });
    out.lodge.book = [0, 1, 2, 3, 4, 5, 6, 7].map(g => {
      const q = isObj(arr(lg.book)[g]) ? arr(lg.book)[g] : {};
      const n = int(q.n, 0, 0, COUNT_MAX);
      return { n, best: n > 0 ? int(q.best, 0, 0, 3) : 0 };
    });
    const fw = isObj(raw.flower) ? raw.flower : {};
    const seven = (a, def, lo, hi) => [0, 1, 2, 3, 4, 5, 6].map(i => int(arr(a)[i], def, lo, hi));
    out.flower.day = int(fw.day, 0, 0, DAY_NO_MAX);
    const seen = new Set();
    for (const t of arr(fw.tended)) {
      if (!isNum(t) || Math.floor(t) !== t || t < 0 || t >= MAP_W * MAP_H || seen.has(t) || out.flower.tended.length >= TENDED_MAX) continue;
      seen.add(t); out.flower.tended.push(t);
    }
    out.flower.tried = seven(fw.tried, 0, 0, DAY_NO_MAX);
    out.flower.miss = seven(fw.miss, 0, 0, 0).map((_, r) => int(arr(fw.miss)[r], 0, 0, DATA.recipes[r].sure - 1));
    out.flower.found = [0, 1, 2, 3, 4, 5, 6].map(i => arr(fw.found)[i] === true);
    out.flower.stock = seven(fw.stock, 0, 0, STOCK_MAX);
    out.flower.all = fw.all === true && out.flower.found.every(Boolean);
    const of = isObj(raw.outfit) ? raw.outfit : {};
    out.outfit.own = DATA.outfits.map((_, k) => arr(of.own)[k] === true);
    return { state: out, refund };
  }
  function normalize(raw) { return normalizeFull(raw).state; }
  /** 시계가 지난번보다 뒤로 갔는가 (그동안에는 날짜로 세는 것들이 쉰다) */
  function clockOk(state, day) { return day >= state.seenDay; }
  /** 오늘 날짜를 적어 둔다 (본 적 있는 가장 큰 날짜는 내려가지 않는다). 날이 바뀌었으면 돌본 꽃 목록을 비운다. */
  function touchDay(state, day) {
    if (day > state.seenDay) state.seenDay = day;
    if (clockOk(state, day) && state.flower.day !== day) { state.flower.day = day; state.flower.tended = []; }
  }

  // ---- 섬 평가 ----
  /**
   * furn · flowers = 내가 놓은 야외 가구 · 내가 심은 꽃: [타일 x, 타일 y, 종류 번호]
   * → { parts: 갈래 여섯의 점수, total, regions: 지역마다의 내 가구 수, kinds, colors, tended, near }
   */
  function score(state, c) {
    const furn = arr(c.furn), flowers = arr(c.flowers);
    const perKind = new Map();
    const regions = [0, 0, 0, 0, 0];
    for (const f of furn) { perKind.set(f[2], (perKind.get(f[2]) || 0) + 1); regions[regionOf(f[0], f[1])]++; }
    let pieces = 0;
    for (const n of perKind.values()) pieces += Math.min(SAME_MAX, n);
    const colors = new Set(flowers.map(f => f[2])).size;
    const at = new Set(flowers.map(f => tileNo(f[0], f[1])));
    const today = state.flower.day === c.day ? new Set(state.flower.tended) : new Set();
    let tended = 0;
    for (const t of at) if (today.has(t)) tended++;
    let near = 0;
    for (const f of furn) {
      let hit = false;
      for (let dy = -1; dy <= 1 && !hit; dy++) for (let dx = -1; dx <= 1 && !hit; dx++) if ((dx || dy) && at.has(tileNo(f[0] + dx, f[1] + dy)) && f[0] + dx >= 0 && f[0] + dx < MAP_W) hit = true;
      if (hit) near++;
    }
    const counts = [perKind.size, regions.filter(n => n >= REGION_MIN).length, pieces, colors, tended, near];
    const parts = counts.map((n, i) => Math.min(SCORE[i][1], n * SCORE[i][0]));
    return { parts, total: parts.reduce((s, x) => s + x, 0), regions, kinds: perKind.size, colors, tended, near, furn: furn.length };
  }
  function starsOf(total) { return 1 + STAR_AT.filter(t => total >= t).length; }
  /** 다음에 무엇을 하면 좋은가: 한 걸음에 많이 오르는 갈래부터 둘까지 */
  function tips(state, c) {
    const s = score(state, c), U = DATA.ui, out = [];
    if (s.total >= 100) return [U.tipFull];
    if (s.parts[1] < SCORE[1][1]) {
      let best = -1;
      for (let r = 0; r < 5; r++) if (s.regions[r] < REGION_MIN && (best < 0 || s.regions[r] > s.regions[best])) best = r;
      if (best >= 0) out.push(`${DATA.regions[best]}에는 내 가구가 ${s.regions[best]}개예요. 두 개가 되면 +4점이에요.`);
    }
    if (s.parts[0] < SCORE[0][1]) out.push(U.tipKinds);
    if (s.parts[5] < SCORE[5][1]) out.push(U.tipNear);
    if (s.parts[3] < SCORE[3][1]) {
      const have = new Set(arr(c.flowers).map(f => f[2]));
      let k = -1;
      for (let i = 0; i < DATA.flowers.length && k < 0; i++) if (!have.has(i) && (i < BASE_FLOWERS || state.flower.stock[i - BASE_FLOWERS] > 0)) k = i;
      out.push(k >= 0 ? `'${DATA.flowers[k].name}'${part(DATA.flowers[k].name, '을', '를')} 심어 보세요. 새 빛깔마다 +2점이에요.` : '꽃 교배로 새 빛깔을 피워 심어 보세요. 새 빛깔마다 +2점이에요.');
    }
    if (s.parts[4] < SCORE[4][1]) out.push(`오늘 돌본 꽃이 ${s.tended}송이예요. 심은 꽃에 물뿌리개를 뿌려 주면 송이마다 +1점이에요.`);
    if (s.parts[2] < SCORE[2][1]) out.push(U.tipSame);
    return out.slice(0, 2);
  }
  function rewardText(i) {
    const [b, st] = STAR_REWARD[i];
    return st > 0 ? `${fmtBell(b)}벨 + 스탬프 ${st}개` : `${fmtBell(b)}벨`;
  }
  /** 평가를 받는다: 가장 높았던 점수를 올리고, 닿은 별의 선물 가운데 아직 받지 않은 것을 준다 */
  function rate(state, c) {
    const s = score(state, c), fx = [];
    state.rate.asked = true;
    if (s.total > state.rate.best) state.rate.best = s.total;
    const stars = starsOf(state.rate.best);
    let bells = 0, stamps = 0;
    for (let i = 0; i < 4; i++) if (stars >= i + 2 && !state.rate.paid[i]) { state.rate.paid[i] = true; bells += STAR_REWARD[i][0]; stamps += STAR_REWARD[i][1]; }
    if (bells > 0) fx.push(['bells', bells]);
    if (stamps > 0) fx.push(['stamps', stamps]);
    const gift = bells > 0 ? ` 선물로 ${fmtBell(bells)}벨${stamps > 0 ? `과 스탬프 ${stamps}개` : ''}를 받았어요!` : '';
    const text = `섬 평가: 오늘 ${s.total}점 · 별 ${stars}개!${gift}`;
    fx.push(['toast', text]);
    fx.push(['sfx', bells > 0 ? 'fanfare' : 'pop']);
    fx.push(['save']);
    return { fx, msg: [text] };
  }

  // ---- 손님 숙소 ----
  function roomTags(room) {
    const have = new Set();
    for (const it of room.items) for (const t of DATA.indoor[indoorIdx(it[2])].tags) have.add(t);
    return have;
  }
  function roomHasBed(room) { return room.items.some(it => it[2] === 'bed'); }
  function heartsOf(room, g) { const have = roomTags(room); return DATA.guests[g].likes.filter(t => have.has(t)).length; }
  function heartBar(n) { return '♥'.repeat(n) + '♡'.repeat(3 - n); }
  /** 섬에 심긴 교배한 꽃 가운데 번호가 가장 큰 것 (없으면 -1). 손님이 오는 길에 본 꽃으로 말한다 */
  function islandFlower(c) {
    let k = -1;
    for (const f of arr(c.flowers)) if (f[2] >= BASE_FLOWERS && f[2] < DATA.flowers.length && f[2] > k) k = f[2];
    return k;
  }
  /** 손님의 지금 반응: 실제로 놓인 가구의 이름을 넣어 말한다 */
  function reaction(state, r, c) {
    const room = state.lodge.rooms[r], g = room.guest;
    if (g < 0) return null;
    const G = DATA.guests[g], have = roomTags(room);
    const hearts = G.likes.filter(t => have.has(t)).length;
    const lines = [];
    for (const t of G.likes) {
      if (!have.has(t)) continue;
      const it = DATA.indoor.find(f => f.tags.includes(t) && room.items.some(x => x[2] === f.id));
      lines.push(`'${it.name}' 덕분에 ${DATA.tags[t]} 느낌이 나요.`);
    }
    const miss = G.likes.find(t => !have.has(t));
    if (miss !== undefined) lines.push(`'${DATA.tags[miss]}' 느낌이 나는 '${DATA.indoor.find(f => f.tags.includes(miss)).name}' 같은 게 있으면 더 좋겠어요.`);
    const bed = roomHasBed(room);
    if (!bed) lines.push(DATA.ui.noBed);
    const df = islandFlower(c);
    if (df >= 0) lines.push(`오는 길에 본 ${josa(DATA.flowers[df].name, '이', '가')} 참 곱더라고요.`);
    const ready = bed && clockOk(state, c.day) && c.day > room.since;
    return { hearts, say: G.react[hearts], lines, bed, ready, tip: TIP_BASE + TIP_HEART * hearts };
  }
  /** 방에 가구를 놓는다. stock = 가진 실내 가구 수 (DATA.indoor 차례) */
  function roomPlace(state, r, x, y, id, stock) {
    const U = DATA.ui;
    if (r < 0 || r >= state.lodge.open || x < 0 || y < 0 || x >= ROOM_W || y >= ROOM_H || Math.floor(x) !== x || Math.floor(y) !== y) return { ok: false, fx: [] };
    const k = indoorIdx(id), room = state.lodge.rooms[r];
    if (k < 0 || room.items.some(it => it[0] === x && it[1] === y)) return { ok: false, fx: [] };
    if (roomBlocked(x, y)) return { ok: false, fx: [['toast', U.roomBlocked]] };
    if (!(arr(stock)[k] > 0)) return { ok: false, fx: [['toast', U.roomNoStock]] };
    room.items.push([x, y, id]);
    return { ok: true, fx: [['indoor', id, -1], ['sfx', 'place'], ['toast', U.roomPlaced], ['save']] };
  }
  /** 방에 놓인 가구를 도로 가져간다 (손님이 있어도 된다) */
  function roomTake(state, r, x, y) {
    if (r < 0 || r >= ROOMS) return { ok: false, fx: [] };
    const room = state.lodge.rooms[r];
    const i = room.items.findIndex(it => it[0] === x && it[1] === y);
    if (i < 0) return { ok: false, fx: [] };
    const [it] = room.items.splice(i, 1);
    return { ok: true, fx: [['indoor', it[2], 1], ['sfx', 'pop'], ['toast', DATA.ui.roomTaken], ['save']] };
  }
  function roomTheme(state, r, wp, fl) {
    if (r < 0 || r >= state.lodge.open) return false;
    const room = state.lodge.rooms[r];
    if (wp >= 0 && wp < DATA.wallpapers.length) room.wp = wp;
    if (fl >= 0 && fl < DATA.floors.length) room.fl = fl;
    return true;
  }
  function guestRoom(state, g) { return state.lodge.rooms.findIndex(q => q.guest === g); }

  // ---- 꽃 교배 ----
  function recipeKnown(state, r) {
    const R = DATA.recipes[r];
    return R.tier === 1 || (state.flower.found[R.a - BASE_FLOWERS] && state.flower.found[R.b - BASE_FLOWERS]);
  }
  /** 그 조합의 짝 가운데 오늘 둘 다 돌본 것의 열쇠(두 타일 번호 가운데 작은 쪽)를 찾는다. 없으면 -1 */
  function pairKey(state, r, c) {
    const R = DATA.recipes[r];
    if (state.flower.day !== c.day) return -1;
    const tended = new Set(state.flower.tended);
    const kind = new Map();
    for (const f of arr(c.flowers)) { const t = tileNo(f[0], f[1]); if (tended.has(t)) kind.set(t, f[2]); }
    let best = -1;
    for (const [t, k] of kind) {
      if (k !== R.a) continue;
      const tx = t % MAP_W;
      const around = [t - MAP_W, t + MAP_W];
      if (tx > 0) around.push(t - 1);
      if (tx < MAP_W - 1) around.push(t + 1);
      for (const u of around) if (kind.get(u) === R.b) { const key = Math.min(t, u); if (best < 0 || key < best) best = key; }
    }
    return best;
  }
  /** 그 날 · 조합 · 자리의 주사위 (0 이상 1 미만). 같은 날 같은 자리면 늘 같은 값이다 */
  function rollOf(day, r, key) { return mix(mix(day, r), key) / 4294967296; }
  /**
   * 물뿌리개가 닿은 내 꽃의 타일을 적고, 시도할 수 있는 조합을 한 번씩 굴린다.
   * tiles = [[tx, ty], …] (물뿌리개가 닿은 내 꽃). c.flowers = 내가 심은 꽃 전부.
   */
  function tend(state, c, tiles) {
    const fx = [];
    touchDay(state, c.day);
    if (!clockOk(state, c.day)) return fx;
    const F = state.flower;
    const seen = new Set(F.tended);
    for (const p of arr(tiles)) {
      const t = tileNo(p[0], p[1]);
      if (p[0] < 0 || p[1] < 0 || p[0] >= MAP_W || p[1] >= MAP_H || seen.has(t) || F.tended.length >= TENDED_MAX) continue;
      seen.add(t); F.tended.push(t);
    }
    const bloomed = [], missed = [];
    let tried = false;
    for (let r = 0; r < RECIPES; r++) {
      if (F.tried[r] === c.day) continue;
      const key = pairKey(state, r, c);
      if (key < 0) continue;
      const R = DATA.recipes[r], name = DATA.flowers[BASE_FLOWERS + r].name;
      F.tried[r] = c.day;
      tried = true;
      const hit = F.miss[r] + 1 >= R.sure || rollOf(c.day, r, key) < R.pct / 100;
      if (!hit) {
        F.miss[r]++;
        missed.push(`${name}: ${F.miss[r]}번 빗나감 · ${R.sure}번째에는 꼭 피어요`);
        continue;
      }
      F.miss[r] = 0;
      F.stock[r] = Math.min(STOCK_MAX, F.stock[r] + 1);
      let text = `새 빛깔이 피었어요! '${name}' 한 송이가 꽃 주머니에 들어왔어요.`;
      if (!F.found[r]) {
        F.found[r] = true;
        fx.push(['stamps', FOUND_STAMPS]);
        text += ` 처음 피운 빛깔이라 스탬프 ${FOUND_STAMPS}개를 받았어요!`;
      }
      if (!F.all && F.found.every(Boolean)) {
        F.all = true;
        fx.push(['bells', ALL_BELLS]);
        text += ` 일곱 빛깔을 모두 피웠어요! ${fmtBell(ALL_BELLS)}벨을 받았어요!`;
      }
      bloomed.push(text);
    }
    if (bloomed.length) fx.push(['toast', bloomed.join(' ')], ['sfx', 'fanfare']);
    else if (missed.length) fx.push(['toast', `두 꽃이 사이좋게 자라고 있어요. 오늘은 새 빛깔이 피지 않았어요. (${missed.join(' / ')})`]);
    if (tried) fx.push(['save']);
    return fx;
  }
  /** 교배한 꽃(꽃 번호 5~11)을 심을 때 주머니에서 한 송이 꺼낸다 */
  function flowerTake(state, kind) {
    const r = kind - BASE_FLOWERS;
    if (r < 0 || r >= RECIPES || state.flower.stock[r] <= 0) return false;
    state.flower.stock[r]--;
    return true;
  }
  /** 교배한 꽃을 뽑으면 주머니로 돌아온다 */
  function flowerBack(state, kind) {
    const r = kind - BASE_FLOWERS;
    if (r < 0 || r >= RECIPES) return false;
    state.flower.stock[r] = Math.min(STOCK_MAX, state.flower.stock[r] + 1);
    return true;
  }
  /** 심을 수 있는 꽃인가 (처음부터 있는 꽃은 언제나) */
  function flowerHave(state, kind) { return kind >= 0 && (kind < BASE_FLOWERS || (kind < DATA.flowers.length && state.flower.stock[kind - BASE_FLOWERS] > 0)); }

  // ---- 계절 옷 ----
  function weekOf(day) { return Math.floor((day + 3) / 7); }
  function setOn(day) { return ((weekOf(day) % 4) + 4) % 4; }
  /** 그 세트가 다음에 팔리기 시작하는 날까지 남은 날 (이번 주면 0) */
  function setIn(day, set) {
    const weeks = ((set - setOn(day)) % 4 + 4) % 4;
    return weeks === 0 ? 0 : weeks * 7 - (((day + 3) % 7) + 7) % 7;
  }
  function outfitOf(slot, part) { return DATA.outfits.findIndex(o => o.slot === slot && o.part === part); }
  /** 그 부위의 그 파츠를 입을 수 있는가 (계절 옷이 아닌 번호는 여기서 따지지 않는다: true) */
  function partOk(state, slot, part) { const k = outfitOf(slot, part); return k < 0 || state.outfit.own[k]; }
  /** wear = [머리, 얼굴, 등, 목도리] 파츠 번호 → 세트마다 입고 있는(그리고 가진) 부위 수 */
  function wornCounts(state, wear) {
    const n = [0, 0, 0, 0];
    DATA.outfits.forEach((o, k) => { if (state.outfit.own[k] && arr(wear)[o.slot] === o.part) n[o.set]++; });
    return n;
  }
  function bouquetChance(base, parts, hybrid) { return Math.min(BOUQUET_CAP, base + BOUQUET_PART * parts + (hybrid ? BOUQUET_HYBRID : 0)); }
  function tipBonus(bells, parts) { return Math.floor(Math.max(0, bells) * TIP_PCT * parts / 100); }
  function chestBonus(bells, parts) { return Math.floor(Math.max(0, bells) * CHEST_PCT * parts / 100); }
  function stampBonus(parts) { return STAMP_BELLS * parts; }
  function effectLine(set, n) {
    const S = DATA.sets[set];
    const now = set === 0 ? `+${2 * n}%p` : set === 1 ? `+${TIP_PCT * n}%` : set === 2 ? `+${CHEST_PCT * n}%` : `+${fmtBell(STAMP_BELLS * n)}벨`;
    return `${S.effect} (부위마다 · 지금 ${n}부위: ${now})`;
  }
  function lockLabel(slot, part) {
    const k = outfitOf(slot, part);
    return k < 0 ? '' : `잠김 · ${DATA.outfits[k].name} · ${DATA.ui.lockWhere}`;
  }

  // ---- 화면에 보일 것 (한 줄에 하나씩 놓이는 조각들) ----
  // t: head 제목 · say 말(a 누가, b 말) · text 글 · note 작은 글 · bar 막대(a 이름, b 설명, v/m) · stars 별(v) ·
  //    row 줄(a 이름, b 설명, col 빛깔 점, lab+id 단추) · btn 단추(lab, id, b 곁의 글)
  function blk(t, o) { return Object.assign({ t, a: '', b: '', id: '', lab: '', on: true, v: 0, m: 0, col: '' }, o || {}); }
  function emptyView() { return { tab: 0, pick: -1, msg: [] }; }
  function rateBlocks(state, c, out) {
    const U = DATA.ui, K = DATA.keeper, s = score(state, c);
    const stars = starsOf(state.rate.best);
    out.push(blk('say', { a: `${K.title} ${K.name}`, b: state.rate.asked ? DATA.starLines[stars - 1] : K.rateIntro }));
    out.push(blk('stars', { v: state.rate.asked ? stars : 0, m: 5, a: state.rate.asked ? `별 ${stars}개 · 가장 높았던 점수 ${state.rate.best}점` : U.rateNever, b: `오늘 점수 ${s.total}점` }));
    DATA.scoreNames.forEach((name, i) => out.push(blk('bar', { a: name, b: DATA.scoreHow[i], v: s.parts[i], m: SCORE[i][1] })));
    out.push(blk('note', { a: U.rateRule }));
    out.push(blk('head', { a: U.tipHead }));
    for (const t of tips(state, c)) out.push(blk('text', { a: t }));
    out.push(blk('btn', { lab: U.rateBtn, id: 'rate' }));
    out.push(blk('head', { a: U.rewardHead }));
    STAR_REWARD.forEach((_, i) => out.push(blk('row', { a: `별 ${i + 2}개 (${STAR_AT[i]}점부터)`, b: `${rewardText(i)} · ${state.rate.paid[i] ? U.got : U.notYet}`, on: state.rate.paid[i] })));
  }
  function lodgeBlocks(state, view, c, out) {
    const U = DATA.ui, K = DATA.keeper, L = state.lodge;
    out.push(blk('say', { a: `${K.title} ${K.name}`, b: K.hello }));
    out.push(blk('note', { a: U.lodgeRule }));
    out.push(blk('note', { a: U.lodgeTip }));
    DATA.rooms.forEach((R, r) => {
      if (r > L.open) { out.push(blk('row', { a: R.name, b: `${fmtBell(R.price)}벨 · ${U.locked}`, on: false })); return; }
      if (r === L.open) {
        const can = c.bells >= R.price;
        out.push(blk('row', { a: R.name, b: can ? `${fmtBell(R.price)}벨` : `${fmtBell(R.price)}벨 · ${U.short} (지금 ${fmtBell(c.bells)}벨)`, lab: `${fmtBell(R.price)}벨로 열기`, id: 'open', on: can }));
        return;
      }
      const room = L.rooms[r];
      out.push(blk('head', { a: `${R.name} · 가구 ${room.items.length}개` }));
      if (room.guest < 0) {
        out.push(blk('row', { a: U.empty, lab: view.pick === r ? U.inviteBack : U.invite, id: view.pick === r ? 'unpick' : `pick:${r}` }));
        if (view.pick === r) {
          DATA.guests.forEach((G, g) => {
            const at = guestRoom(state, g);
            const likes = G.likes.map(t => DATA.tags[t]).join(' · ');
            out.push(blk('row', { a: `${G.title} ${G.name}`, b: at >= 0 ? `좋아하는 것: ${likes} · ${U.busy}` : `좋아하는 것: ${likes}`, lab: U.inviteDo, id: `guest:${r}:${g}`, on: at < 0 }));
          });
        }
      } else {
        const G = DATA.guests[room.guest], re = reaction(state, r, c);
        out.push(blk('say', { a: `${G.title} ${G.name} ${heartBar(re.hearts)}`, b: re.say }));
        out.push(blk('note', { a: `좋아하는 것: ${G.likes.map(t => DATA.tags[t]).join(' · ')}` }));
        for (const line of re.lines) out.push(blk('text', { a: line }));
        out.push(blk('btn', { lab: `${U.bye} (숙박비 ${fmtBell(re.tip)}벨)`, id: `bye:${r}`, on: re.ready, b: re.ready ? U.ready : !re.bed ? U.noBed : !clockOk(state, c.day) ? U.clock : U.waitNight }));
        out.push(blk('btn', { lab: U.send, id: `send:${r}` }));
      }
      out.push(blk('btn', { lab: U.roomGo, id: `room:${r}` }));
    });
    out.push(blk('head', { a: U.bookHead }));
    DATA.guests.forEach((G, g) => {
      const b = L.book[g];
      out.push(blk('row', { a: `${G.title} ${G.name}`, b: b.n > 0 ? `${b.n}번 묵음 · ${heartBar(b.best)} · ${G.note}` : U.bookNone, on: b.n > 0 }));
    });
  }
  function flowerBlocks(state, c, out) {
    const U = DATA.ui, K = DATA.keeper, F = state.flower;
    out.push(blk('say', { a: `${K.title} ${K.name}`, b: K.flower }));
    for (const line of U.flowerRule) out.push(blk('note', { a: line }));
    const mine = new Set(arr(c.flowers).map(f => tileNo(f[0], f[1])));
    const n = F.day === c.day ? F.tended.filter(t => mine.has(t)).length : 0;
    out.push(blk('text', { a: `오늘 돌본 내 꽃: ${n}송이 · 피워 본 빛깔 ${F.found.filter(Boolean).length}/${RECIPES}` }));
    DATA.recipes.forEach((R, r) => {
      const fl = DATA.flowers[BASE_FLOWERS + r], known = recipeKnown(state, r);
      const odds = `확률 ${R.pct}% · ${R.sure}번째에는 꼭 피어요 · 빗나감 ${F.miss[r]}번`;
      const parents = known ? `${DATA.flowers[R.a].name} + ${DATA.flowers[R.b].name}` : `${U.unknown} + ${U.unknown} (${U.unknownNote})`;
      const today = F.tried[r] === c.day ? U.triedToday : U.notTried;
      out.push(blk('row', { a: F.found[r] ? `${fl.name} · 꽃 주머니 ${F.stock[r]}송이` : known ? fl.name : U.unknown, b: `${parents} · ${odds} · ${today}`, col: F.found[r] || known ? fl.color : '', on: F.found[r] }));
    });
    out.push(blk('note', { a: U.flowerRewards }));
  }
  function outfitBlocks(state, c, out) {
    const U = DATA.ui, K = DATA.keeper;
    out.push(blk('say', { a: `${K.title} ${K.name}`, b: K.outfit }));
    out.push(blk('note', { a: U.outfitRule }));
    out.push(blk('note', { a: U.outfitEffect }));
    const now = setOn(c.day), worn = wornCounts(state, c.wear);
    for (let w = 0; w < 4; w++) {
      const set = (now + w) % 4, S = DATA.sets[set];
      const days = setIn(c.day, set);
      out.push(blk('head', { a: `${U.weekNames[w]}${w > 0 ? ` (${days}일 뒤)` : ''} · ${S.season} '${S.name}'` }));
      out.push(blk('note', { a: `입고 있을 때: ${S.effect} (부위마다)` }));
      DATA.outfits.forEach((o, k) => {
        if (o.set !== set) return;
        const own = state.outfit.own[k];
        const label = `${o.name} (${DATA.slotNames[o.slot]})`;
        if (own) out.push(blk('row', { a: label, b: U.owned, on: false, lab: '' }));
        else if (w === 0) out.push(blk('row', { a: label, b: c.bells >= o.price ? `${fmtBell(o.price)}벨` : `${fmtBell(o.price)}벨 · ${U.short}`, lab: `${fmtBell(o.price)}벨로 ${U.buy}`, id: `buy:${k}`, on: c.bells >= o.price }));
        else out.push(blk('row', { a: label, b: `${fmtBell(o.price)}벨`, on: false }));
      });
    }
    out.push(blk('head', { a: U.closetHead }));
    if (!state.outfit.own.some(Boolean)) out.push(blk('note', { a: U.closetNone }));
    DATA.outfits.forEach((o, k) => {
      if (!state.outfit.own[k]) return;
      const on = arr(c.wear)[o.slot] === o.part;
      out.push(blk('row', { a: `${o.name} (${DATA.slotNames[o.slot]})`, b: on ? '입고 있어요' : '', lab: on ? U.off : U.wear, id: `${on ? 'off' : 'wear'}:${k}` }));
    });
    for (let set = 0; set < 4; set++) if (worn[set] > 0) out.push(blk('text', { a: `${DATA.sets[set].name}: ${effectLine(set, worn[set])}` }));
  }
  /** 수첩의 꾸미기 탭. view = { tab: 0~3, pick: 손님을 고르는 방(-1 없음), msg: 방금 있었던 일의 글 } */
  function tabModel(state, view, c) {
    const U = DATA.ui, blocks = [];
    const tab = int(view && view.tab, 0, 0, 3);
    const v = { tab, pick: int(view && view.pick, -1, -1, ROOMS - 1), msg: arr(view && view.msg) };
    for (const m of v.msg) blocks.push(blk('text', { a: m, on: false }));
    if (!clockOk(state, c.day)) blocks.push(blk('note', { a: U.clock }));
    if (tab === 0) rateBlocks(state, c, blocks);
    else if (tab === 1) lodgeBlocks(state, v, c, blocks);
    else if (tab === 2) flowerBlocks(state, c, blocks);
    else outfitBlocks(state, c, blocks);
    return { tabs: U.views.map((label, i) => ({ label, on: i === tab })), blocks };
  }
  /** 단추를 눌렀을 때. → { fx, view } */
  function act(state, view, id, c) {
    const U = DATA.ui, fx = [];
    const v = { tab: int(view && view.tab, 0, 0, 3), pick: int(view && view.pick, -1, -1, ROOMS - 1), msg: [] };
    const [what, p1, p2] = String(id).split(':');
    const n1 = /^\d+$/.test(p1 || '') ? Number(p1) : -1, n2 = /^\d+$/.test(p2 || '') ? Number(p2) : -1;
    touchDay(state, c.day);
    const L = state.lodge;
    if (what === 'tab' && n1 >= 0 && n1 <= 3) { v.tab = n1; v.pick = -1; fx.push(['sfx', 'pop']); }
    else if (what === 'rate') { const r = rate(state, c); fx.push(...r.fx); v.msg = r.msg; }
    else if (what === 'open' && L.open < ROOMS) {
      const R = DATA.rooms[L.open];
      if (c.bells < R.price) fx.push(['toast', `${U.short} '${R.name}'${part(R.name, '은', '는')} ${fmtBell(R.price)}벨이에요.`]);
      else {
        L.open++;
        fx.push(['bells', -R.price], ['sfx', 'fanfare'], ['toast', `'${R.name}'의 문을 열었어요! 방을 꾸미고 손님을 맞이해 보세요.`], ['save']);
        v.msg = [`${DATA.keeper.name}: '${R.name}'이 열렸어요. 침대 하나만 있어도 손님이 묵을 수 있어요.`];
      }
    }
    else if (what === 'pick' && n1 >= 0 && n1 < L.open && L.rooms[n1].guest < 0) { v.pick = n1; fx.push(['sfx', 'pop']); }
    else if (what === 'unpick') { v.pick = -1; fx.push(['sfx', 'pop']); }
    else if (what === 'guest' && n1 >= 0 && n1 < L.open && n2 >= 0 && n2 < GUESTS && L.rooms[n1].guest < 0 && guestRoom(state, n2) < 0) {
      const G = DATA.guests[n2];
      L.rooms[n1].guest = n2; L.rooms[n1].since = c.day;
      v.pick = -1;
      v.msg = [`${G.name}: ${G.hello}`];
      fx.push(['sfx', 'chat'], ['toast', `${G.title} ${josa(G.name, '이', '가')} '${DATA.rooms[n1].name}'에 묵기로 했어요!`], ['save']);
    }
    else if (what === 'send' && n1 >= 0 && n1 < L.open && L.rooms[n1].guest >= 0) {
      const G = DATA.guests[L.rooms[n1].guest];
      L.rooms[n1].guest = -1; L.rooms[n1].since = 0;
      v.msg = [`${G.name}: 다음에 또 들를게요!`];
      fx.push(['sfx', 'pop'], ['save']);
    }
    else if (what === 'bye' && n1 >= 0 && n1 < L.open && L.rooms[n1].guest >= 0) {
      const room = L.rooms[n1], g = room.guest, G = DATA.guests[g], re = reaction(state, n1, c);
      if (!re.ready) fx.push(['toast', !re.bed ? U.noBed : !clockOk(state, c.day) ? U.clock : U.waitNight]);
      else {
        const first = L.book[g].n === 0;
        L.book[g].n = Math.min(COUNT_MAX, L.book[g].n + 1);
        if (re.hearts > L.book[g].best) L.book[g].best = re.hearts;
        room.guest = -1; room.since = 0;
        const bells = re.tip + (first ? FIRST_BELLS : 0);
        fx.push(['bells', bells]);
        if (first) fx.push(['stamps', FIRST_STAMPS]);
        fx.push(['sfx', first ? 'fanfare' : 'coin']);
        fx.push(['toast', first
          ? `${josa(G.name, '이', '가')} 고마워하며 떠났어요. 숙박비 ${fmtBell(re.tip)}벨에 첫 손님 선물 ${fmtBell(FIRST_BELLS)}벨과 스탬프 ${FIRST_STAMPS}개를 받았어요!`
          : `${josa(G.name, '이', '가')} 고마워하며 떠났어요. 숙박비 ${fmtBell(re.tip)}벨을 받았어요!`]);
        fx.push(['save']);
        v.msg = first ? [`${G.name} ${heartBar(re.hearts)} — ${re.say}`].concat(G.story) : [`${G.name} ${heartBar(re.hearts)} — ${re.say}`];
      }
    }
    else if (what === 'room' && n1 >= 0 && n1 < L.open) fx.push(['room', n1]);
    else if (what === 'buy' && n1 >= 0 && n1 < OUTFITS && !state.outfit.own[n1]) {
      const o = DATA.outfits[n1];
      if (o.set !== setOn(c.day)) fx.push(['toast', `'${o.name}'${part(o.name, '은', '는')} ${setIn(c.day, o.set)}일 뒤에 다시 팔아요.`]);
      else if (c.bells < o.price) fx.push(['toast', `${U.short} '${o.name}'${part(o.name, '은', '는')} ${fmtBell(o.price)}벨이에요.`]);
      else {
        state.outfit.own[n1] = true;
        fx.push(['bells', -o.price], ['sfx', 'coin'], ['toast', `'${o.name}'${part(o.name, '을', '를')} 샀어요! 내 옷장에서 바로 입어 볼 수 있어요.`], ['save']);
      }
    }
    else if (what === 'wear' && n1 >= 0 && n1 < OUTFITS && state.outfit.own[n1]) { const o = DATA.outfits[n1]; fx.push(['wear', o.slot, o.part], ['sfx', 'place'], ['save']); }
    else if (what === 'off' && n1 >= 0 && n1 < OUTFITS) { fx.push(['wear', DATA.outfits[n1].slot, 0], ['sfx', 'pop'], ['save']); }
    return { fx, view: v };
  }

  // ---- 값의 합 (문서와 점검에서 쓴다) ----
  function roomsTotal() { return DATA.rooms.reduce((s, r) => s + r.price, 0); }
  function outfitsTotal() { return DATA.outfits.reduce((s, o) => s + o.price, 0); }
  function onceBells() { return STAR_REWARD.reduce((s, r) => s + r[0], 0) + GUESTS * FIRST_BELLS + ALL_BELLS; }
  function onceStamps() { return STAR_REWARD.reduce((s, r) => s + r[1], 0) + GUESTS * FIRST_STAMPS + RECIPES * FOUND_STAMPS; }
  function dailyTipMax() { return ROOMS * (TIP_BASE + TIP_HEART * 3); }
  /** 손님마다, 주어진 가구 이름표들만으로 줄 수 있는 가장 많은 하트 */
  function heartsWith(ids) {
    const have = new Set();
    for (const id of ids) for (const t of DATA.indoor[indoorIdx(id)].tags) have.add(t);
    return DATA.guests.map(G => G.likes.filter(t => have.has(t)).length);
  }

  // ---- 두 버전이 같은 값을 내는지 비교할 사례 ----
  const CASES = (() => {
    const bench40 = [], tulips = [];
    for (let i = 0; i < 40; i++) bench40.push([22 + (i % 20), 22 + 2 * Math.floor(i / 20), 0]);
    for (let i = 0; i < 100; i++) tulips.push([22 + (i % 20), 21 + 2 * Math.floor(i / 20) + (i >= 40 ? 3 : 0) + (i >= 80 ? 2 : 0), 0]);
    const tulipTiles = tulips.map(f => f[1] * MAP_W + f[0]);
    // 다양하게 꾸민 섬: 상점 가구 6종 + 벤치 · 가로등 하나 더, 세 지역, 기본 꽃 5빛깔
    const variedFurn = [[24, 24, 0], [26, 24, 1], [28, 24, 2], [52, 24, 3], [54, 24, 4], [56, 24, 5], [10, 24, 0], [12, 24, 1]];
    const variedFlowers = [[24, 25, 0], [26, 25, 1], [28, 25, 2], [40, 30, 3], [41, 30, 4], [42, 30, 0]];
    // 가득 꾸민 섬: 8종 × 2개를 다섯 지역에, 꽃 8빛깔
    const fullFurn = [], fullFlowers = [];
    const spots = [[24, 24], [30, 24], [36, 24], [52, 24], [56, 24], [60, 24], [8, 24], [12, 24], [16, 24], [24, 42], [30, 42], [36, 42], [36, 12], [40, 12], [44, 12], [48, 12]];
    spots.forEach((p, i) => fullFurn.push([p[0], p[1], i % 8]));
    for (let i = 0; i < 10; i++) fullFlowers.push([spots[i][0], spots[i][1] + 1, i % 8 === 5 ? 9 : i % 8 === 6 ? 10 : i % 8 === 7 ? 11 : i % 8]);
    const D = 20800; // 2026-12-13 무렵의 날짜 번호
    const islands = [
      { name: '빈 섬', furn: [], flowers: [], tended: [] },
      { name: '벤치 40개', furn: bench40, flowers: [], tended: [] },
      { name: '벤치 40개 + 빨간 튤립 100송이', furn: bench40, flowers: tulips, tended: tulipTiles },
      { name: '다양하게 꾸민 섬', furn: variedFurn, flowers: variedFlowers, tended: variedFlowers.map(f => f[1] * MAP_W + f[0]) },
      { name: '가득 꾸민 섬', furn: fullFurn, flowers: fullFlowers, tended: fullFlowers.map(f => f[1] * MAP_W + f[0]) },
      { name: '튤립 100송이만', furn: [], flowers: tulips, tended: tulipTiles },
      { name: '가장자리', furn: [[0, 0, 3], [67, 53, 3], [0, 53, 7], [67, 0, 7]], flowers: [[1, 0, 2], [66, 53, 11], [0, 52, 5]], tended: [1] },
    ];
    const shopRoom = [[0, 0, 'bed'], [1, 0, 'table'], [2, 0, 'plant'], [3, 0, 'musicbox'], [4, 0, 'bookshelf'], [5, 0, 'fireplace'], [6, 0, 'rug'], [7, 0, 'sofa']];
    const allRoom = DATA.indoor.map((f, i) => [i % ROOM_W, 1 + Math.floor(i / ROOM_W), f.id]);
    const states = [
      null,
      {},
      { ver: 1, seenDay: D, rate: { best: 63, paid: [true, true, false, false], asked: true } },
      { ver: 1, seenDay: D, lodge: { open: 1, rooms: [{ wp: 1, fl: 2, guest: 0, since: D - 1, items: [[0, 0, 'bed'], [1, 0, 'plant']] }] } },
      { ver: 1, seenDay: D, lodge: { open: 3, rooms: [{ guest: 1, since: D, items: shopRoom }, { guest: 4, since: D - 3, items: allRoom }, { wp: 3, fl: 1, guest: -1, items: [[2, 2, 'sofa']] }], book: [{ n: 2, best: 3 }, { n: 0, best: 2 }, { n: 1, best: 0 }] } },
      { ver: 1, seenDay: D, lodge: { open: 6, rooms: [0, 1, 2, 3, 4, 5].map(r => ({ guest: r + 2, since: D - 1, items: r % 2 ? allRoom : shopRoom })), book: [0, 1, 2, 3, 4, 5, 6, 7].map(g => ({ n: g, best: g % 4 })) } },
      { ver: 1, seenDay: D, flower: { day: D, tended: [1700, 1701, 1702, 1769], tried: [D, 0, D - 1, 0, 0, 0, 0], miss: [3, 2, 1, 0, 4, 0, 5], found: [true, true, false, false, false, false, false], stock: [2, 1, 0, 0, 0, 0, 0] } },
      { ver: 1, seenDay: D, flower: { day: D - 1, tended: [5, 6], tried: [0, 0, 0, 0, 0, 0, 0], miss: [0, 0, 0, 0, 0, 0, 0], found: [true, true, true, true, true, true, true], stock: [3, 3, 3, 3, 2, 2, 1], all: true } },
      { ver: 1, seenDay: D, outfit: { own: [true, false, true, true, true, true, false, false, false, false, true, false] } },
      { ver: 1, seenDay: D + 5, rate: { best: 100, paid: [true, true, true, true], asked: true }, outfit: { own: DATA.outfits.map(() => true) } },
      // 틀린 모양: 겹친 가구 · 막힌 칸 · 모르는 이름표 · 닫힌 방의 가구 · 두 방에 같은 손님 · 범위를 벗어난 숫자
      {
        ver: 1, seenDay: -4, rate: { best: 999, paid: 'yes', asked: 1 },
        lodge: {
          open: 2.9, rooms: [
            { wp: 9, fl: -2, guest: 3, since: 'x', items: [[0, 0, 'bed'], [0, 0, 'sofa'], [4, 7, 'rug'], [7, 7, 'plant'], [1, 1, 'dragon'], [1.5, 1, 'table'], [10, 0, 'table'], 'bed', [2, 2], [3, 3, 'table']] },
            { guest: 3, since: D, items: [[5, 5, 'fishtank']] },
            { guest: 5, since: D, items: [[1, 1, 'bed'], [2, 1, 'icelamp']] },
          ], book: [{ n: -3, best: 9 }, { n: 4, best: 7 }, 'x'],
        },
        flower: { day: D, tended: [3, 3, -1, 99999, 2.5, 'a', 10], tried: [1, 2], miss: [9, 9, 9, 9, 9, 9, 9], found: [true, 1, true], stock: [500, -2, 3.7], all: true },
        outfit: { own: [1, true, 'true', true] },
      },
      'broken',
      { ver: 1, seenDay: D, rate: { best: 30, paid: [false, false, false, false], asked: false }, lodge: { open: 2, rooms: [{ guest: 6, since: D - 2, items: [[0, 0, 'bed'], [1, 0, 'plant'], [2, 0, 'starmobile'], [3, 0, 'bdaycake']] }, { guest: -1, items: [] }] }, flower: { day: D, tended: [], found: [true, false, false, false, false, false, false], stock: [1, 0, 0, 0, 0, 0, 0] } },
    ];
    const ctxs = [
      { day: D, bells: 0, furn: [], flowers: [], stock: DATA.indoor.map(() => 0), wear: [0, 0, 0, 0] },
      { day: D, bells: 1500, furn: variedFurn, flowers: variedFlowers, stock: DATA.indoor.map((_, i) => (i < 8 ? 2 : 0)), wear: [8, 0, 6, 7] },
      { day: D + 1, bells: 99999, furn: fullFurn, flowers: fullFlowers.concat([[26, 14, 9], [27, 15, 6]]), stock: DATA.indoor.map(() => 3), wear: [9, 1, 7, 10] },
      { day: D - 1, bells: 5000, furn: bench40, flowers: tulips, stock: DATA.indoor.map(() => 1), wear: [11, 0, 9, 10] },
      { day: D + 9, bells: 800, furn: variedFurn, flowers: [[23, 10, 5], [29, 16, 11], [30, 13, 8]], stock: DATA.indoor.map(() => 0), wear: [10, 2, 8, 9] },
      { day: D + 30, bells: 70000, furn: [], flowers: [[26, 13, 6]], stock: DATA.indoor.map(() => 9), wear: [3, 3, 3, 3] },
    ];
    // 꽃밭: 조합마다 한 짝씩 (y = 20, 22, …) — [x, y, 꽃 번호]
    const garden = [];
    DATA.recipes.forEach((R, r) => { garden.push([10, 20 + 2 * r, R.a], [11, 20 + 2 * r, R.b]); });
    // 세로 짝 · 맵 가장자리에서 줄이 넘어가는 자리(나란하지 않다) · 대각선(나란하지 않다)
    const edges = [[67, 30, 0], [0, 31, 1], [30, 40, 0], [30, 41, 1], [40, 40, 3], [41, 41, 0], [50, 40, 2], [50, 39, 4]];
    const flows = [
      // [상태 번호, 맥락 번호, [단추…]]
      [0, 0, ['rate', 'tab:1', 'open', 'room:0', 'pick:0', 'tab:2', 'tab:3', 'buy:0', 'wear:0', 'tab:9', 'nope', 'guest:0:0']],
      [0, 1, ['rate', 'rate', 'tab:1', 'open', 'open', 'pick:0', 'guest:0:2', 'guest:0:3', 'bye:0', 'send:0', 'pick:0', 'unpick', 'room:0', 'room:1']],
      [2, 2, ['rate', 'rate', 'tab:1', 'open', 'open', 'open', 'open', 'open', 'open', 'open', 'pick:5', 'guest:5:7', 'pick:4', 'guest:4:7', 'guest:4:6', 'bye:4', 'bye:5']],
      [3, 0, ['bye:0', 'tab:1']],
      [3, 1, ['bye:0', 'bye:0', 'pick:0', 'guest:0:0']],
      [3, 2, ['bye:0', 'pick:0', 'guest:0:0', 'bye:0']],
      [4, 2, ['bye:0', 'bye:1', 'bye:2', 'pick:2', 'guest:2:1', 'guest:2:4', 'guest:2:0', 'send:2', 'send:2', 'room:2', 'room:3']],
      [4, 3, ['bye:1', 'bye:0']],
      [5, 2, ['bye:0', 'bye:1', 'bye:2', 'bye:3', 'bye:4', 'bye:5', 'bye:5', 'open']],
      [5, 3, ['bye:0', 'send:1', 'pick:1', 'guest:1:3']],
      [8, 1, ['tab:3', 'buy:1', 'buy:0', 'buy:3', 'wear:0', 'wear:1', 'off:0', 'wear:5', 'off:5', 'wear:11']],
      [8, 4, ['buy:6', 'buy:7', 'buy:8', 'buy:1', 'buy:9']],
      [8, 5, ['buy:9', 'buy:11', 'buy:11', 'wear:11', 'off:11', 'buy:12', 'wear:12', 'buy:-1']],
      [12, 2, ['rate', 'bye:0', 'bye:0', 'tab:2']],
    ];
    // 꽃 돌보기: [상태 번호, [[날짜, 돌본 타일 [x, y]…, 꽃밭 이름]…]]
    const tends = [
      [0, [[D, garden.map(f => [f[0], f[1]]), 'garden'], [D, garden.map(f => [f[0], f[1]]), 'garden'], [D + 1, garden.map(f => [f[0], f[1]]), 'garden'], [D + 2, garden.slice(0, 2).map(f => [f[0], f[1]]), 'garden'], [D + 1, garden.map(f => [f[0], f[1]]), 'garden'], [D + 3, garden.map(f => [f[0], f[1]]), 'garden'], [D + 4, garden.map(f => [f[0], f[1]]), 'garden'], [D + 5, garden.map(f => [f[0], f[1]]), 'garden'], [D + 6, garden.map(f => [f[0], f[1]]), 'garden'], [D + 7, garden.map(f => [f[0], f[1]]), 'garden']]],
      [0, [[D, edges.map(f => [f[0], f[1]]), 'edges'], [D + 1, [[30, 40]], 'edges'], [D + 1, [[30, 41], [99, 0], [-1, 3]], 'edges']]],
      [6, [[20800, [[10, 20], [11, 20]], 'garden'], [20801, [[10, 20], [11, 20]], 'garden'], [20802, [[10, 20], [11, 20], [10, 22], [11, 22]], 'garden']]],
      [7, [[D, garden.map(f => [f[0], f[1]]), 'garden'], [D + 1, garden.map(f => [f[0], f[1]]), 'garden']]],
      [9, [[D, garden.map(f => [f[0], f[1]]), 'garden'], [D + 5, garden.map(f => [f[0], f[1]]), 'garden']]],
    ];
    const rooms = [
      // [상태 번호, 맥락 번호, [['p', 방, x, y, 이름표] | ['t', 방, x, y] | ['w', 방, 벽지, 바닥]]…]
      [3, 1, [['p', 0, 2, 2, 'sofa'], ['p', 0, 2, 2, 'bed'], ['p', 0, 4, 7, 'rug'], ['p', 0, 7, 7, 'rug'], ['p', 0, 9, 7, 'fishtank'], ['p', 0, 9, 7, 'rug'], ['p', 1, 0, 0, 'bed'], ['p', 0, -1, 0, 'bed'], ['p', 0, 0, 8, 'bed'], ['p', 0, 3, 3, 'dragon'], ['t', 0, 0, 0], ['t', 0, 0, 0], ['t', 0, 2, 2], ['t', 5, 0, 0], ['w', 0, 3, 1], ['w', 0, 9, -1], ['w', 3, 1, 1]]],
      [5, 2, [['t', 0, 0, 0], ['p', 0, 0, 0, 'icelamp'], ['t', 1, 6, 2], ['p', 5, 9, 6, 'bdaycake']]],
    ];
    return {
      day: D,
      islands, states, ctxs, flows, tends, rooms,
      gardens: { garden, edges },
      days: [1, 4, 5, 10, 11, 20453, 20454, D - 3, D - 2, D - 1, D, D + 1, D + 2, D + 3, D + 4, D + 5, D + 6, D + 7, D + 13, D + 14, D + 27, D + 28, DAY_NO_MAX],
      rolls: [[D, 0, 1370], [D, 1, 1370], [D + 1, 0, 1370], [D, 0, 1371], [1, 6, 0], [DAY_NO_MAX, 3, MAP_W * MAP_H - 1]],
      wears: [[0, 0, 0, 0], [8, 0, 6, 7], [9, 0, 7, 8], [10, 0, 8, 9], [11, 0, 9, 10], [8, 0, 7, 9], [11, 4, 6, 10], [1, 1, 1, 1]],
      words: ['해솔', '가람', '슬기', '고운', '미리내', '마루', '도담', '한결', '주황 튤립', '분홍 장미', '보라 히아신스', 'abc', '벨'],
    };
  })();

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function parityDump() {
    const full = CASES.states.map(normalizeFull);
    const states = full.map(f => f.state);
    const islandCtx = (I) => ({ day: CASES.day, bells: 0, furn: I.furn, flowers: I.flowers, stock: [], wear: [0, 0, 0, 0] });
    const islandState = (I) => { const s = emptyState(); s.flower.day = CASES.day; s.flower.tended = I.tended.slice(); return s; };
    return {
      rules: {
        starAt: STAR_AT, starReward: STAR_REWARD, score: SCORE, sameMax: SAME_MAX, regionMin: REGION_MIN, tipBase: TIP_BASE, tipHeart: TIP_HEART,
        firstBells: FIRST_BELLS, firstStamps: FIRST_STAMPS, roomBlock: ROOM_BLOCK, guestAt: GUEST_AT, lodgeTile: LODGE_TILE, lodgeDoor: LODGE_DOOR, keeperSpot: KEEPER_SPOT,
        foundStamps: FOUND_STAMPS, allBells: ALL_BELLS, stockMax: STOCK_MAX, tendedMax: TENDED_MAX,
        bouquetPart: BOUQUET_PART, bouquetHybrid: BOUQUET_HYBRID, bouquetCap: BOUQUET_CAP, tipPct: TIP_PCT, chestPct: CHEST_PCT, stampBells: STAMP_BELLS,
        rooms: ROOMS, guests: GUESTS, recipes: RECIPES, outfits: OUTFITS, baseFlowers: BASE_FLOWERS,
      },
      data: DATA,
      empty: emptyState(),
      normalized: states,
      refunds: full.map(f => f.refund),
      regions: [[0, 0], [19, 16], [20, 16], [47, 37], [48, 37], [30, 15], [30, 38], [19, 38], [48, 15], [67, 53]].map(p => regionOf(p[0], p[1])),
      josa: CASES.words.map(w => [josa(w, '이', '가'), josa(w, '을', '를')]),
      islands: CASES.islands.map(I => { const s = islandState(I), c = islandCtx(I); const sc = score(s, c); return [sc, starsOf(sc.total), tips(s, c)]; }),
      rates: CASES.islands.map(I => { const s = islandState(I), c = islandCtx(I); const a = rate(s, c); const b = rate(s, c); const lower = rate(s, islandCtx(CASES.islands[0])); return [a, b, lower, clone(s.rate)]; }),
      stars: [0, 24, 25, 44, 45, 64, 65, 84, 85, 100].map(starsOf),
      scores: states.map(s => CASES.ctxs.map(c => [score(s, c), tips(s, c)])),
      reactions: states.map(s => CASES.ctxs.map(c => [0, 1, 2, 3, 4, 5].map(r => reaction(s, r, c)))),
      islandFlowers: CASES.ctxs.map(islandFlower),
      hearts: [heartsWith(['bed', 'table', 'plant', 'musicbox', 'bookshelf', 'fireplace', 'rug', 'sofa']), heartsWith(DATA.indoor.map(f => f.id)), heartsWith(['bed'])],
      rooms: CASES.rooms.map(([si, ci, steps]) => {
        const s = clone(states[si]), c = CASES.ctxs[ci];
        return steps.map(st => {
          const r = st[0] === 'p' ? roomPlace(s, st[1], st[2], st[3], st[4], c.stock) : st[0] === 't' ? roomTake(s, st[1], st[2], st[3]) : { ok: roomTheme(s, st[1], st[2], st[3]), fx: [] };
          return [r, clone(s.lodge.rooms[Math.max(0, Math.min(ROOMS - 1, st[1]))])];
        });
      }),
      weeks: CASES.days.map(d => [weekOf(d), setOn(d), [0, 1, 2, 3].map(s => setIn(d, s))]),
      rolls: CASES.rolls.map(([d, r, k]) => rollOf(d, r, k)),
      tends: CASES.tends.map(([si, steps]) => {
        const s = clone(states[si]);
        return steps.map(([day, tiles, g]) => {
          const c = { day, bells: 0, furn: [], flowers: CASES.gardens[g], stock: [], wear: [0, 0, 0, 0] };
          const fx = tend(s, c, tiles);
          return [fx, clone(s.flower), s.seenDay, [0, 1, 2, 3, 4, 5, 6].map(r => [pairKey(s, r, c), recipeKnown(s, r)])];
        });
      }),
      bags: states.map(s => [4, 5, 6, 11, 12, -1].map(k => { const a = clone(s); const have = flowerHave(a, k); const took = flowerTake(a, k); const back = flowerBack(a, k); return [have, took, back, a.flower.stock]; })),
      parts: states.map(s => [[0, 0], [0, 7], [0, 8], [0, 11], [0, 12], [2, 6], [2, 9], [3, 7], [3, 10], [1, 3], [3, 6]].map(([slot, part]) => [outfitOf(slot, part), partOk(s, slot, part), lockLabel(slot, part)])),
      worn: states.map(s => CASES.wears.map(w => wornCounts(s, w))),
      effects: [0, 1, 2, 3].map(n => [bouquetChance(0.1, n, false), bouquetChance(0.35, n, true), bouquetChance(0.88, n, true), tipBonus(1000, n), tipBonus(333, n), chestBonus(260, n), chestBonus(-5, n), stampBonus(n), [0, 1, 2, 3].map(set => effectLine(set, n))]),
      tabs: states.map(s => CASES.ctxs.map(c => [0, 1, 2, 3].map(tab => tabModel(s, { tab, pick: tab === 1 ? 0 : -1, msg: tab === 0 ? ['알림'] : [] }, c)))),
      flows: CASES.flows.map(([si, ci, steps]) => {
        const s = clone(states[si]), c = clone(CASES.ctxs[ci]);
        let view = emptyView();
        return steps.map(id => {
          const r = act(s, view, id, c);
          view = r.view;
          // 벨은 fx 를 받은 쪽이 고친다: 사례에서도 그렇게 따라간다
          for (const f of r.fx) if (f[0] === 'bells') c.bells += f[1];
          return { fx: r.fx, view: r.view, model: tabModel(s, view, c), state: clone(s), bells: c.bells };
        });
      }),
      touch: states.map(s => CASES.days.slice(7, 13).map(d => { const k = clone(s); touchDay(k, d); return [k.seenDay, k.flower.day, k.flower.tended.length, clockOk(k, d - 1), clockOk(s, d)]; })),
      money: { rooms: roomsTotal(), outfits: outfitsTotal(), onceBells: onceBells(), onceStamps: onceStamps(), dailyTip: dailyTipMax() },
    };
  }

  const api = {
    MAP_W, MAP_H, ROOM_W, ROOM_H, ROOMS, GUESTS, RECIPES, OUTFITS, BASE_FLOWERS, STAR_AT, STAR_REWARD, SCORE, SAME_MAX, REGION_MIN,
    TIP_BASE, TIP_HEART, FIRST_BELLS, FIRST_STAMPS, ROOM_BLOCK, GUEST_AT, LODGE_TILE, LODGE_DOOR, KEEPER_SPOT,
    FOUND_STAMPS, ALL_BELLS, STOCK_MAX, TENDED_MAX, BOUQUET_PART, BOUQUET_HYBRID, BOUQUET_CAP, TIP_PCT, CHEST_PCT, STAMP_BELLS, DAY_NO_MAX,
    DATA, CASES, UI: DATA.ui,
    mix, part, josa, fmtBell, tileNo, regionOf, indoorIdx, flowerIdx,
    emptyState, normalize, normalizeFull, clockOk, touchDay,
    score, starsOf, tips, rate, rewardText,
    roomBlocked, roomTags, roomHasBed, heartsOf, heartBar, islandFlower, reaction, roomPlace, roomTake, roomTheme, guestRoom,
    recipeKnown, pairKey, rollOf, tend, flowerTake, flowerBack, flowerHave,
    weekOf, setOn, setIn, outfitOf, partOk, wornCounts, bouquetChance, tipBonus, chestBonus, stampBonus, effectLine, lockLabel,
    emptyView, tabModel, act,
    roomsTotal, outfitsTotal, onceBells, onceStamps, dailyTipMax, heartsWith,
    parityDump,
  };
  root.LeafDecor = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
