// 나뭇잎 섬 이야기 - GitHub Pages 멀티플레이어 힐링 섬 생활 게임
// 집 내부 인테리어 꾸미기 + 계절별 축제 이벤트 + Web Audio 배경음악 & 효과음 포함
// 육성으로 올린 능력치가 섬 콘텐츠에 주는 효과(밸런스)의 공식과 표는 balance.js(LeafBalance)에 있다.
// 서쪽 투기장의 경기 내용은 arena_show.js(LeafArenaShow), 경기 장면 그리기는 arena_view.js(LeafArenaView)에 있다.
// 동쪽 농장 퀘스트(이야기 퀘스트·납품 주문·농부 등급)의 규칙과 문구는 farm_quest.js(LeafFarmQuest)에 있다.
// 계절 축제 한마당(축제 도장판·축제 무대·축제 등급)의 규칙과 문구는 festival.js(LeafFestival)에 있다.
// 남쪽 섬마을 음악당(악기 여섯 가지·자유 연주·곡 공연·숙련도)의 규칙과 문구는 music.js(LeafMusic)에 있다.
// 나뭇잎 수첩(섬 도감·박물관 기증·오늘의 할 일·스탬프 교환)의 규칙과 문구는 collection.js(LeafCollection)와 daily.js(LeafDaily)에 있다.
// 읽지 못한 저장의 원본 보관·지난 정상 저장·되돌리기의 판단과 문구는 save_guard.js(LeafSave)에 있다.
(() => {
  const B = window.LeafBalance;
  const S = window.LeafArenaShow;
  const AV = window.LeafArenaView;
  const FQ = window.LeafFarmQuest;
  const FS = window.LeafFestival;
  const MU = window.LeafMusic;
  const LC = window.LeafCollection;
  const LD = window.LeafDaily;
  const LE = window.LeafEnding;
  const LR = window.LeafRival;
  const LS = window.LeafSave;
  const LX = window.LeafExplore;
  const LN = window.LeafStar;
  const LK = window.LeafCraft;
  const LT = window.LeafStory;
  const LG = window.LeafDecor;
  const LF = window.LeafFriends;
  const LY = window.LeafSeasons;
  const MAP_W = 68;
  const MAP_H = 54;
  const VOX = 18;
  const VOY = 15;
  const TILE = 48;
  const ROOM_W = 10;
  const ROOM_H = 8;
  const ROOM_TILE = 58;

  const TILES = {
    OCEAN: 0, SAND: 1, GRASS: 2, PATH: 3, PLAZA: 4, RIVER: 5, BRIDGE: 6, PIER: 7,
    FOREST: 8, FARMLAND: 9, DESERT: 10, ARENA: 11, SNOW: 12, MOUNTAIN: 13,
  };

  const REGIONS = [
    {
      id: 'village', name: '중앙 · 나뭇잎 마을', bg: '#e2f6e0', fg: '#348244',
      tx: VOX + 13.0, ty: VOY + 12.6,
      desc: '내 집, 도토리 상점, 축제 광장과 동물 친구들이 사는 평화로운 본섬이에요. 광장 옆 축제 무대의 축제지기 라온에게 말을 걸어(F 키) 축제 도장판을 채우고 무대에 올라 보세요.',
    },
    {
      id: 'east', name: '동쪽 · 평원 숲 농장', bg: '#eaf6d4', fg: '#44802c',
      tx: 56.5, ty: 27.0,
      desc: '푸른 평원과 울창한 숲 사이에 황금 밀·당근·호박 밭이 펼쳐진 풍요로운 농장 지대! 밭에서 Space/E로 농작물을 수확하고, 농장지기 보리의 퀘스트(Q 키)를 도와 농부 등급을 올려 보세요.',
    },
    {
      id: 'west', name: '서쪽 · 사막 투기장', bg: '#feeed2', fg: '#b06222',
      tx: 11.25, ty: 30.625, // 경기장 남쪽 가장자리의 관람 자리 (경기 한복판에 떨어지지 않게)
      desc: '뜨거운 해변과 황금빛 사막 한가운데에 세워진 고대 석조 전투 투기장! 경기장 바닥에서 Space/E로 무술 대련에 도전할 수 있고, 투기장에 와서 위쪽 "투기장 관전" 버튼이나 V 키를 누르면 시범 경기를 관전할 수 있어요.',
    },
    {
      id: 'south', name: '남쪽 · 다도해 바다', bg: '#d8f4fc', fg: '#247ca6',
      tx: 31.5, ty: 42.5,
      desc: '에메랄드빛 바다 위에 6개의 작은 섬과 나무 다리가 이어진 다도해! 섬과 부두를 오가며 희귀 바다 물고기를 낚고, 부두 끝 섬마을 음악당에서 악사 소라와 여섯 가지 악기를 연주해 보세요 (M 키).',
    },
    {
      id: 'north', name: '북쪽 · 겨울 설산 산맥', bg: '#e8f2fe', fg: '#4068a8',
      tx: 31.5, ty: 10.2,
      desc: '일 년 내내 하얀 눈이 쌓인 높은 설산과 침엽수림 지대! 산장을 고쳐 만든 나뭇잎 박물관에서 박물관지기 솔에게 수집품을 기증하고(B 키), 설산에서 Space/E로 명상하면 스트레스가 확 풀려요.',
    },
  ];

  function regionAt(px, py) {
    const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
    if (ty <= 15) return REGIONS[4];
    if (ty >= 38) return REGIONS[3];
    if (tx <= 19) return REGIONS[2];
    if (tx >= 48) return REGIONS[1];
    return REGIONS[0];
  }

  const FLOWERS = [
    { id: 'tulip_red', name: '빨간 튤립', color: '#ee565e' },
    { id: 'tulip_yellow', name: '노란 튤립', color: '#fcd440' },
    { id: 'cosmos_pink', name: '분홍 코스모스', color: '#f88eba' },
    { id: 'rose_white', name: '하얀 장미', color: '#fcfaf6' },
    { id: 'hyacinth_blue', name: '파란 히아신스', color: '#68a6f6' },
    // 꽃 교배로 피우는 일곱 빛깔: 꽃 주머니에 든 만큼만 심을 수 있다 (규칙은 decor.js).
    ...LG.DATA.flowers.slice(LG.BASE_FLOWERS).map(f => ({ id: f.id, name: f.name, color: f.color, hybrid: true })),
  ];

  const FURNITURE_TYPES = [
    { id: 'bench', name: '통나무 벤치', cost: 250 },
    { id: 'lamp', name: '정원 가로등', cost: 320 },
    { id: 'campfire', name: '모닥불', cost: 280 },
    { id: 'arch', name: '꽃 아치', cost: 450 },
    { id: 'picnic', name: '피크닉 돗자리', cost: 200 },
    { id: 'sign', name: '나무 표지판', cost: 150 },
    // 나뭇잎 수첩의 한정 가구: 벨 상점에는 나오지 않고, 스탬프 교환으로만 얻는다.
    ...LD.LIMITED_FURN.filter(f => !f[2]).map(([id, name]) => ({ id, name, cost: 0, limited: true })),
    // 제작·요리로 직접 만드는 가구: 상점에는 나오지 않고, 가진 것만 보인다.
    ...LK.FURN.filter(f => !f.indoor).map(f => ({ id: f.id, name: f.name, cost: 0, limited: true })),
    // 주민 이야기의 가구: 떠돌이 목수의 주문 가구 (상점에는 나오지 않는다)
    ...LT.DATA.furn.filter(f => !f.indoor).map(f => ({ id: f.id, name: f.name, cost: 0, limited: true })),
  ];

  const INDOOR_TYPES = [
    { id: 'bed', name: '포근한 침대', cost: 360 },
    { id: 'table', name: '원목 테이블', cost: 220 },
    { id: 'plant', name: '화분 식물', cost: 160 },
    { id: 'musicbox', name: '축음기 오르골', cost: 300 },
    { id: 'bookshelf', name: '원목 책장', cost: 280 },
    { id: 'fireplace', name: '따스한 벽난로', cost: 420 },
    { id: 'rug', name: '폭신한 러그', cost: 190 },
    { id: 'sofa', name: '티타임 소파', cost: 340 },
    // 나뭇잎 수첩의 한정 가구: 스탬프 교환과 박물관 세트 보상으로만 얻는다.
    ...LD.LIMITED_FURN.filter(f => f[2]).map(([id, name]) => ({ id, name, cost: 0, limited: true })),
    // 제작·요리로 직접 만드는 가구
    ...LK.FURN.filter(f => f.indoor).map(f => ({ id: f.id, name: f.name, cost: 0, limited: true })),
    // 주민 이야기의 가구: 떠돌이 목수의 주문 가구와 생일 선물
    ...LT.DATA.furn.filter(f => f.indoor).map(f => ({ id: f.id, name: f.name, cost: 0, limited: true })),
  ];

  const WALLPAPERS = [
    { id: 'cream', name: '크림 원목', bg: '#f8ecd4', stripe: '#ecdcb8' },
    { id: 'sakura', name: '벚꽃 핑크', bg: '#fce2ea', stripe: '#f6cedc' },
    { id: 'mint', name: '민트 보태니컬', bg: '#daf2e4', stripe: '#c4e4d2' },
    { id: 'starry', name: '별빛 밤하늘', bg: '#2e3a66', stripe: '#3e4c7e' },
  ];

  const FLOORS = [
    { id: 'oak', name: '따뜻한 오크', c1: '#daae7c', c2: '#d2a472' },
    { id: 'check', name: '체크 타일', c1: '#f8f0de', c2: '#e0ceb2' },
    { id: 'tatami', name: '포근한 다다미', c1: '#c4ce8e', c2: '#bac686' },
  ];

  const SEASONS = [
    { id: 'spring', name: '봄 · 벚꽃 축제', short: '벚꽃 축제', badge: '#f286a8', desc: '분홍빛 벚꽃잎이 섬 가득 흩날리고 광장에 봄 축제 가랜드가 걸렸어요!' },
    { id: 'summer', name: '여름 · 불꽃놀이 축제', short: '불꽃 축제', badge: '#4cb272', desc: '신나는 여름 불꽃놀이가 펼쳐져요! 폭죽을 쏘며 친구들과 축하해 보세요!' },
    { id: 'autumn', name: '가을 · 단풍 수확제', short: '단풍 수확제', badge: '#e88438', desc: '단풍잎이 붉고 노랗게 물들고 광장에 수확 호박과 따스한 등불이 켜졌어요!' },
    { id: 'winter', name: '겨울 · 눈꽃 별빛 축제', short: '눈꽃 축제', badge: '#6cb0e8', desc: '하얀 눈이 소복이 쌓이고 광장에 귀여운 눈사람과 별빛 전구가 반짝여요!' },
  ];

  const TIMES = [
    { id: 'morning', label: '오전 9:15 · 상쾌한 아침', ocean: '#5cc6da', tint: 'rgba(235,252,245,0.08)', glow: false },
    { id: 'noon', label: '오후 2:30 · 화창한 낮', ocean: '#4cbcd4', tint: null, glow: false },
    { id: 'sunset', label: '오후 6:10 · 노을 지는 저녁', ocean: '#6898bc', tint: 'rgba(255,138,72,0.20)', glow: true },
    { id: 'night', label: '오후 9:40 · 별빛 밤', ocean: '#20446c', tint: 'rgba(18,28,72,0.38)', glow: true },
  ];

  const audio = new window.LeafAudio();

  // Preload illustrated PNG sprites (generated storybook assets + ComfyUI replaceable)
  const SPRITE_NAMES = [
    'cottage_home', 'cottage_shop', 'cottage_blue', 'cottage_orange',
    'tree_sakura', 'tree_fruit', 'tree_autumn', 'tree_pine', 'tree_winter',
    'villager_squirrel', 'villager_puppy', 'villager_cat', 'villager_bunny',
    'visitor_girl', 'visitor_boy', 'player_hero',
    'prop_flower_arch', 'prop_campfire', 'prop_picnic',
    'emote_wave', 'emote_heart', 'emote_joy', 'emote_music', 'emote_sparkle',
  ];
  const SPRITES = {};
  SPRITE_NAMES.forEach((name) => {
    const img = new Image();
    img.src = `assets/${name}.png`;
    SPRITES[name] = img;
  });

  function drawSpriteBottom(name, bx, by, heightPx, flipX = false) {
    const img = SPRITES[name];
    if (!img || !img.complete || img.naturalHeight === 0) return false;
    const w = heightPx * (img.naturalWidth / img.naturalHeight);
    ctx.save();
    ctx.translate(bx, by);
    if (flipX) ctx.scale(-1, 1);
    ctx.drawImage(img, -w / 2, -heightPx, w, heightPx);
    ctx.restore();
    return true;
  }

  // Canvas Setup
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const mmCanvas = document.getElementById('minimapCanvas');
  const mmCtx = mmCanvas.getContext('2d');

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  // 5-Region Expanded World Map (Village + East Forest Farm + West Desert Arena + South Archipelago + North Snow Peaks)
  const map = Array.from({ length: MAP_H }, () => Array(MAP_W).fill(TILES.OCEAN));
  const isWalkableTile = (t) => t !== TILES.OCEAN && t !== TILES.RIVER && t !== TILES.MOUNTAIN;

  // 1. Central Village
  for (let ly = 0; ly < 24; ly++) {
    for (let lx = 0; lx < 32; lx++) {
      const nx = (lx - 15.5) / 13.0, ny = (ly - 11.5) / 9.2;
      const dist = Math.hypot(nx, ny) + Math.sin(lx * 0.55) * 0.08 + Math.cos(ly * 0.7) * 0.07;
      if (dist < 0.86) map[VOY + ly][VOX + lx] = TILES.GRASS;
      else if (dist < 1.0) map[VOY + ly][VOX + lx] = TILES.SAND;
    }
  }
  for (let ly = 2; ly < 23; ly++) {
    const rx = ly < 8 ? 20 : ly < 14 ? 19 : ly < 18 ? 20 : 21;
    if (map[VOY + ly][VOX + rx] !== TILES.OCEAN) map[VOY + ly][VOX + rx] = TILES.RIVER;
    if (ly >= 5 && ly <= 17 && map[VOY + ly][VOX + rx + 1] !== TILES.OCEAN) map[VOY + ly][VOX + rx + 1] = TILES.RIVER;
  }
  for (let ly = 10; ly <= 13; ly++) for (let lx = 11; lx <= 15; lx++) map[VOY + ly][VOX + lx] = TILES.PLAZA;
  for (let lx = 5; lx <= 27; lx++) if (map[VOY + 12][VOX + lx] === TILES.GRASS || map[VOY + 12][VOX + lx] === TILES.SAND) map[VOY + 12][VOX + lx] = TILES.PATH;
  for (let ly = 11; ly <= 12; ly++) for (let lx = 19; lx <= 20; lx++) if (map[VOY + ly][VOX + lx] === TILES.RIVER) map[VOY + ly][VOX + lx] = TILES.BRIDGE;
  for (let ly = 4; ly <= 20; ly++) if (map[VOY + ly][VOX + 13] === TILES.GRASS || map[VOY + ly][VOX + 13] === TILES.SAND) map[VOY + ly][VOX + 13] = TILES.PATH;

  // 2. East: Plains & Forest Farm
  for (let y = 13; y <= 41; y++) {
    for (let x = 48; x <= 66; x++) {
      const d = Math.hypot((x - 57.5) / 8.6, (y - 27.0) / 12.6) + Math.sin(x * 0.45) * 0.06 + Math.cos(y * 0.5) * 0.07;
      if (d < 0.88) map[y][x] = (y <= 21 || y >= 33 || x >= 63) ? TILES.FOREST : TILES.GRASS;
      else if (d < 1.0) map[y][x] = TILES.SAND;
    }
  }
  [[52, 55, 23, 25], [58, 61, 23, 25], [52, 55, 29, 31], [58, 61, 29, 31]].forEach(([x0, x1, y0, y1]) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (map[y][x] === TILES.GRASS || map[y][x] === TILES.FOREST) map[y][x] = TILES.FARMLAND;
  });
  for (let x = 49; x <= 62; x++) if (isWalkableTile(map[27][x])) map[27][x] = TILES.PATH;
  for (let y = 19; y <= 35; y++) if (isWalkableTile(map[y][56])) map[y][56] = TILES.PATH;
  for (let y = 26; y <= 27; y++) for (let x = 44; x <= 50; x++) { if (map[y][x] === TILES.OCEAN || map[y][x] === TILES.RIVER) map[y][x] = TILES.BRIDGE; else if (y === 27) map[y][x] = TILES.PATH; }

  // 3. West: Beach & Desert Combat Arena
  for (let y = 13; y <= 41; y++) {
    for (let x = 1; x <= 20; x++) {
      const d = Math.hypot((x - 10.5) / 8.8, (y - 27.0) / 12.6) + Math.cos(x * 0.48) * 0.06 + Math.sin(y * 0.55) * 0.07;
      if (d < 0.78) map[y][x] = TILES.DESERT;
      else if (d < 1.0) map[y][x] = TILES.SAND;
    }
  }
  for (let y = 19; y <= 22; y++) for (let x = 13; x <= 16; x++) {
    const d = Math.hypot(x - 14.5, y - 20.5);
    if (d < 1.25) map[y][x] = TILES.RIVER;
    else if (d < 2.25 && map[y][x] !== TILES.OCEAN) map[y][x] = TILES.GRASS;
  }
  for (let y = 23; y <= 31; y++) for (let x = 5; x <= 14; x++) if (Math.hypot(x - 9.5, y - 27.0) <= 3.9) map[y][x] = TILES.ARENA;
  for (let x = 14; x <= 19; x++) if (isWalkableTile(map[27][x])) map[27][x] = TILES.PATH;
  for (let y = 26; y <= 27; y++) for (let x = 18; x <= 24; x++) { if (map[y][x] === TILES.OCEAN || map[y][x] === TILES.RIVER) map[y][x] = TILES.BRIDGE; else if (y === 27) map[y][x] = TILES.PATH; }

  // 4. South: Southern Archipelago Sea (6 Mini-Islands + Boardwalk Piers)
  // 마을 부두가 닿는 첫 섬(섬마을)은 음악당이 들어설 만큼 넓다.
  [[31.5, 42.5, 5.0, 3.2], [22.0, 44.0, 3.4, 2.8], [41.5, 44.0, 3.4, 2.8], [31.5, 49.0, 3.0, 2.4], [14.5, 48.0, 2.6, 2.2], [49.0, 48.0, 2.6, 2.2]].forEach(([cx, cy, rx, ry]) => {
    for (let y = 38; y <= 52; y++) for (let x = 10; x <= 54; x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (d < 0.62) map[y][x] = TILES.GRASS;
      else if (d < 1.0 && map[y][x] === TILES.OCEAN) map[y][x] = TILES.SAND;
    }
  });
  for (let y = 35; y <= 40; y++) { map[y][31] = TILES.PIER; map[y][32] = TILES.PIER; }
  for (let x = 25; x <= 29; x++) { if (map[43][x] === TILES.OCEAN) map[43][x] = TILES.PIER; if (map[44][x] === TILES.OCEAN) map[44][x] = TILES.PIER; }
  for (let x = 34; x <= 38; x++) { if (map[43][x] === TILES.OCEAN) map[43][x] = TILES.PIER; if (map[44][x] === TILES.OCEAN) map[44][x] = TILES.PIER; }
  for (let y = 44; y <= 47; y++) { if (map[y][31] === TILES.OCEAN) map[y][31] = TILES.PIER; if (map[y][32] === TILES.OCEAN) map[y][32] = TILES.PIER; }
  for (let x = 16; x <= 20; x++) { if (map[46][x] === TILES.OCEAN) map[46][x] = TILES.PIER; if (map[47][x] === TILES.OCEAN) map[47][x] = TILES.PIER; }
  for (let x = 44; x <= 47; x++) { if (map[46][x] === TILES.OCEAN) map[46][x] = TILES.PIER; if (map[47][x] === TILES.OCEAN) map[47][x] = TILES.PIER; }

  // 5. North: Winter Snow & High Mountain Range
  for (let y = 1; y <= 14; y++) {
    for (let x = 15; x <= 53; x++) {
      const d = Math.hypot((x - 34.0) / 18.2, (y - 7.8) / 6.4) + Math.sin(x * 0.42) * 0.08 + Math.cos(y * 0.6) * 0.07;
      if (d < 0.96) map[y][x] = TILES.SNOW;
    }
  }
  for (let y = 1; y <= 13; y++) for (let x = 16; x <= 52; x++) {
    if (map[y][x] !== TILES.SNOW) continue;
    const isPeak = y <= 3 || (x <= 22 && y <= 10 && ((x + y) % 3 !== 0 || y <= 5)) || (x >= 45 && y <= 10 && ((x + y) % 3 !== 0 || y <= 5)) || (y === 4 && (x < 29 || x > 39)) || (y === 5 && (x === 25 || x === 26 || x === 42 || x === 43));
    if (isPeak) map[y][x] = TILES.MOUNTAIN;
  }
  for (let y = 8; y <= 9; y++) for (let x = 24; x <= 26; x++) map[y][x] = TILES.RIVER;
  for (let y = 14; y <= 19; y++) { if (map[y][30] === TILES.OCEAN) map[y][30] = TILES.BRIDGE; if (map[y][31] === TILES.OCEAN) map[y][31] = TILES.BRIDGE; }
  for (let y = 7; y <= 15; y++) if (map[y][31] === TILES.SNOW || map[y][31] === TILES.GRASS || map[y][31] === TILES.SAND) map[y][31] = TILES.PATH;
  for (let x = 27; x <= 41; x++) if (map[10][x] === TILES.SNOW) map[10][x] = TILES.PATH;

  const cottages = [
    { tx: VOX + 9, ty: VOY + 6, roof: '#e26c66', wall: '#fcf5e5', label: '내 집', isShop: false, isHome: true },
    { tx: VOX + 15, ty: VOY + 6, roof: '#52a88e', wall: '#fdf3da', label: '도토리 상점', isShop: true, isHome: false },
    { tx: VOX + 23, ty: VOY + 7, roof: '#7898de', wall: '#f8f6ee', label: '밤토리의 집', isShop: false, isHome: false },
    { tx: VOX + 6, ty: VOY + 14, roof: '#e8a656', wall: '#fcf4e6', label: '복실이의 집', isShop: false, isHome: false },
    { tx: 55, ty: 18, roof: '#cc5242', wall: '#fcf2de', label: '동쪽 숲속 농장', isShop: false, isHome: false },
    { tx: 8, ty: 17, roof: '#d8a440', wall: '#faeace', label: '투기장 대기소', isShop: false, isHome: false },
    { tx: 30, ty: 48, roof: '#4898cc', wall: '#fcfcf8', label: '남쪽 군도 등대', isShop: false, isHome: false },
    { tx: LC.MUSEUM_TILE[0], ty: LC.MUSEUM_TILE[1], roof: '#4e76b2', wall: '#f2f6fc', label: LC.MUSEUM_LABEL, isShop: false, isHome: false, isMuseum: true },
    // 북쪽 온천 옆의 손님 숙소 (방과 손님은 decor.js)
    { tx: LG.LODGE_TILE[0], ty: LG.LODGE_TILE[1], roof: '#b8643c', wall: '#fbf3e2', label: LG.UI.lodgeName, isShop: false, isHome: false, isLodge: true },
  ];

  const trees = [
    [VOX + 6, VOY + 8, 'apple'], [VOX + 7, VOY + 10, 'apple'], [VOX + 9, VOY + 15, 'apple'], [VOX + 11, VOY + 16, 'peach'],
    [VOX + 16, VOY + 15, 'peach'], [VOX + 17, VOY + 9, 'orange'], [VOX + 22, VOY + 10, 'orange'], [VOX + 24, VOY + 13, 'apple'],
    [VOX + 25, VOY + 11, 'peach'], [VOX + 23, VOY + 15, 'orange'], [VOX + 8, VOY + 17, 'pine'], [VOX + 12, VOY + 5, 'pine'],
    [VOX + 18, VOY + 5, 'pine'], [VOX + 21, VOY + 5, 'pine'], [VOX + 5, VOY + 11, 'peach'], [VOX + 26, VOY + 9, 'pine'], [VOX + 17, VOY + 17, 'apple'],
    [52, 17, 'pine'], [59, 17, 'pine'], [62, 19, 'pine'], [64, 22, 'pine'], [64, 26, 'apple'], [64, 30, 'orange'],
    [52, 34, 'pine'], [55, 36, 'pine'], [59, 35, 'apple'], [62, 34, 'peach'], [51, 21, 'orange'], [62, 21, 'apple'],
    [12, 19, 'orange'], [17, 20, 'peach'], [15, 22, 'orange'],
    [21, 43, 'orange'], [23, 45, 'peach'], [41, 43, 'orange'], [43, 45, 'apple'], [14, 48, 'peach'], [49, 48, 'orange'],
    [21, 11, 'pine'], [24, 6, 'pine'], [28, 7, 'pine'], [29, 12, 'pine'], [33, 7, 'pine'], [40, 7, 'pine'], [42, 11, 'pine'], [45, 11, 'pine'], [38, 12, 'pine'],
  ].filter(([x, y]) => map[y][x] === TILES.GRASS || map[y][x] === TILES.FOREST || map[y][x] === TILES.SNOW).map(([tx, ty, kind], i) => ({
    // readyAt = 흔든 뒤 열매가 다시 열리는 시각(ms)
    id: i + 1, tx, ty, kind, fruits: kind === 'pine' ? 0 : 3, shake: 0, readyAt: 0,
  }));

  const flowers = [
    [VOX + 10, VOY + 10, 'tulip_red'], [VOX + 10, VOY + 11, 'tulip_yellow'], [VOX + 10, VOY + 13, 'cosmos_pink'],
    [VOX + 16, VOY + 10, 'hyacinth_blue'], [VOX + 16, VOY + 11, 'rose_white'], [VOX + 16, VOY + 13, 'tulip_yellow'],
    [VOX + 12, VOY + 14, 'cosmos_pink'], [VOX + 14, VOY + 14, 'tulip_red'], [VOX + 15, VOY + 14, 'hyacinth_blue'],
    [VOX + 8, VOY + 13, 'tulip_yellow'], [VOX + 9, VOY + 13, 'cosmos_pink'], [VOX + 22, VOY + 13, 'rose_white'],
    [VOX + 22, VOY + 14, 'hyacinth_blue'], [VOX + 11, VOY + 8, 'tulip_red'], [VOX + 14, VOY + 8, 'tulip_yellow'],
    [VOX + 18, VOY + 13, 'cosmos_pink'], [VOX + 18, VOY + 14, 'tulip_red'],
    [51, 25, 'tulip_yellow'], [51, 28, 'tulip_red'], [57, 22, 'cosmos_pink'], [57, 32, 'hyacinth_blue'],
    [33, 43, 'cosmos_pink'], [33, 42, 'tulip_yellow'], [22, 44, 'hyacinth_blue'], [42, 44, 'rose_white'],
  // 물을 준 꽃은 dry 초가 지나면 다시 마른다 (마른 꽃에 물을 줘야 보람이 있다).
  ].filter(([x, y]) => map[y][x] === TILES.GRASS || map[y][x] === TILES.FOREST).map(([tx, ty, kind]) => ({ tx, ty, kind, watered: (tx + ty) % 3 === 0, dry: B.FLOWER_DRY_SECS }));

  const furniture = [
    { tx: VOX + 11, ty: VOY + 10, kind: 'lamp' }, { tx: VOX + 15, ty: VOY + 10, kind: 'lamp' },
    { tx: VOX + 12, ty: VOY + 11, kind: 'bench' }, { tx: VOX + 14, ty: VOY + 11, kind: 'campfire' },
    { tx: VOX + 13, ty: VOY + 9, kind: 'arch' }, { tx: VOX + 17, ty: VOY + 11, kind: 'sign' },
    { tx: VOX + 15, ty: VOY + 16, kind: 'picnic' }, { tx: VOX + 12, ty: VOY + 19, kind: 'lamp' },
    { tx: 51, ty: 26, kind: 'sign' }, { tx: 57, ty: 26, kind: 'campfire' }, { tx: 54, ty: 21, kind: 'bench' }, { tx: 59, ty: 33, kind: 'picnic' },
    { tx: 15, ty: 26, kind: 'sign' }, { tx: 14, ty: 27, kind: 'arch' }, // 투기장 동쪽 입구 (선수가 이 아치 아래로 입장한다)
    { tx: 6, ty: 24, kind: 'campfire' }, { tx: 12, ty: 24, kind: 'campfire' }, { tx: 6, ty: 30, kind: 'campfire' }, { tx: 12, ty: 30, kind: 'campfire' }, { tx: 9, ty: 22, kind: 'lamp' },
    { tx: 33, ty: 41, kind: 'sign' }, { tx: 22, ty: 43, kind: 'campfire' }, { tx: 41, ty: 44, kind: 'picnic' }, { tx: 15, ty: 47, kind: 'bench' }, { tx: 48, ty: 47, kind: 'lamp' },
    { tx: 32, ty: 12, kind: 'sign' }, { tx: 34, ty: 9, kind: 'campfire' }, { tx: 38, ty: 10, kind: 'lamp' }, { tx: 29, ty: 9, kind: 'bench' },
  ];

  const fishList = [];
  for (let i = 0; i < 5; i++) fishList.push({ x: (VOX + 19.4 + Math.random()) * TILE, y: (VOY + 6 + i * 2.2) * TILE, angle: Math.random() * 6.28, size: 1.0, speed: 18, phase: i, ocean: false });
  [[28, 39.5], [35.5, 39.5], [27, 46.5], [36.5, 46.5], [18.5, 43], [45, 43], [24, 49.5], [39.5, 49.5], [31.5, 37.5], [17.5, 50.5]].forEach(([fx, fy], i) => {
    fishList.push({ x: fx * TILE, y: fy * TILE, angle: Math.random() * 6.28, size: 1.25, speed: 22, phase: i + 5, ocean: true });
  });

  // 나비: 자리·색은 여기서, 이름·판매가·희귀도는 밸런스 표(LeafBalance.BUGS)에서 같은 순서로 가져온다.
  const BUG_SPOTS = [
    [VOX + 10.5, VOY + 11.5, 0.5, '#ffe05c'], [VOX + 16.5, VOY + 11.0, 2.0, '#6ec8ff'],
    [VOX + 15.0, VOY + 15.0, 3.7, '#ff96be'], [VOX + 22.5, VOY + 13.5, 5.1, '#fffaf0'],
    [54.5, 24.5, 1.2, '#ffd648'], [60.5, 30.5, 4.1, '#88e892'],
    [22.5, 43.5, 2.8, '#60e2f6'], [41.5, 43.5, 5.5, '#ffa87a'],
  ];
  // hidden = 잡혔거나 놀라 달아나서 보이지 않는 남은 시간(초)
  const butterflies = BUG_SPOTS.map(([bx, by, phase, color], i) => ({
    x: bx * TILE, y: by * TILE, hx: bx * TILE, hy: by * TILE, phase, color,
    name: B.BUGS[i].name, price: B.BUGS[i].price, rarity: B.BUGS[i].rarity, hidden: 0,
    base: { name: B.BUGS[i].name, price: B.BUGS[i].price, rarity: B.BUGS[i].rarity, color }, off: false, only: -1,
  }));
  // 계절 도감의 채집 친구 가운데 한 곳에만 따로 나오는 것 (봄 · 여름 · 가을에 하나씩. 그 계절이 아니면 off)
  LY.DATA.species.forEach((sp) => {
    if (sp.kind !== 1 || !sp.at) return;
    butterflies.push({
      x: sp.at[0] * TILE, y: sp.at[1] * TILE, hx: sp.at[0] * TILE, hy: sp.at[1] * TILE, phase: sp.at[2], color: sp.color,
      name: sp.name, price: sp.price, rarity: sp.rarity, hidden: 0,
      base: { name: sp.name, price: sp.price, rarity: sp.rarity, color: sp.color }, off: true, only: sp.season,
    });
  });
  /** 지금 섬의 계절에 맞게 잠자리채로 잡을 것을 차린다: 겨울에는 나비 자리에 겨울 친구가, 다른 계절에는 그 계절의 친구가 한 곳에 나온다. */
  function netRefresh(season) {
    const slots = LY.netSlots(season);
    butterflies.forEach((b, i) => {
      const sp = i < slots.length && slots[i] >= 0 ? LY.DATA.species[slots[i]] : null;
      const src = sp || b.base;
      b.name = src.name; b.price = src.price; b.rarity = src.rarity; b.color = src.color;
      b.off = b.only >= 0 ? b.only !== season : (season === 3 && !sp);
    });
  }

  const villagers = [
    {
      name: '밤토리', species: 'squirrel', x: (VOX + 15.2) * TILE, y: (VOY + 11.4) * TILE, tx: (VOX + 15.2) * TILE, ty: (VOY + 11.4) * TILE,
      fx: -1, fy: 0.2, walk: 0, wait: 4.5, fur: '#c67e4c', shirt: '#f2c648', accent: '#f8e2c6',
      bubble: null, emote: { kind: 'joy', t: 8 },
      lines: ['동쪽 다리를 건너면 넓은 평원과 숲 농장이 있대, 도토리!', '서쪽 사막 투기장에서 무술 대련도 할 수 있대!', '서쪽 사막 투기장에 가서 위쪽 "투기장 관전" 버튼을 누르면 경기를 구경할 수 있대!', '미니맵이나 위쪽의 지역 이름을 누르면 5개 지역으로 바로 이동할 수 있어!'],
    },
    {
      name: '복실이', species: 'puppy', x: (VOX + 9.2) * TILE, y: (VOY + 13.8) * TILE, tx: (VOX + 9.2) * TILE, ty: (VOY + 13.8) * TILE,
      fx: 1, fy: 0, walk: 0, wait: 5, fur: '#f4d6a6', shirt: '#ec7680', accent: '#b0784a',
      bubble: { text: '꽃에 물을 주니까 향기가 솔솔~', t: 10 }, emote: { kind: 'heart', t: 8 },
      lines: ['꽃에 물을 주니까 향기가 솔솔~', '북쪽 설산 산맥엔 일 년 내내 하얀 눈이 내린대, 멍!', '남쪽 다도해 섬들 사이로 나무 다리가 쭉 이어져 있어!', '광장 옆 축제 무대에서 축제지기 라온이 도장판을 나눠 준대, 멍!'],
    },
    {
      name: '모찌', species: 'cat', x: (VOX + 18.0) * TILE, y: (VOY + 10.2) * TILE, tx: (VOX + 18.0) * TILE, ty: (VOY + 10.2) * TILE,
      fx: 1, fy: 0.2, walk: 0, wait: 5.2, fur: '#faf6f0', shirt: '#84b2e8', accent: '#f2b0bc',
      bubble: { text: '강가에서 낚시하기 딱 좋은 날이다냥~', t: 9 }, emote: null,
      lines: ['강가에서 낚시하기 딱 좋은 날이다냥~', '남쪽 다도해 바다엔 희귀한 황금 참치가 산다냥!', '북쪽 설산 온천 호수도 구경 가보자냥~'],
    },
    {
      name: '두부', species: 'bunny', x: (VOX + 14.0) * TILE, y: (VOY + 15.6) * TILE, tx: (VOX + 14.0) * TILE, ty: (VOY + 15.6) * TILE,
      fx: 0, fy: -1, walk: 0, wait: 4.8, fur: '#fcecf0', shirt: '#98ce92', accent: '#f6aabe',
      bubble: null, emote: { kind: 'music', t: 8 },
      lines: ['피크닉 돗자리에서 과일 나눠 먹을래, 깡총!', '동쪽 숲 농장에서 당근과 딸기를 수확할 수 있대!', '동쪽 농장의 농장지기 보리가 일손을 찾고 있대, 깡총!', '서쪽 사막 투기장은 모래와 오아시스가 진짜 멋져!', '남쪽 섬마을 음악당에서 악사 소라가 악기 연주를 가르쳐 준대, 깡총!'],
    },
  ];

  // 동쪽 농장의 농장지기와 의뢰 게시판. 농장지기는 헛간 옆에 늘 서 있다 (주민처럼 돌아다니지 않는다).
  const BOARD_X = FQ.BOARD_SPOT[0] * TILE, BOARD_Y = FQ.BOARD_SPOT[1] * TILE;
  const keeper = {
    name: FQ.KEEPER_NAME, x: FQ.KEEPER_SPOT[0] * TILE, y: FQ.KEEPER_SPOT[1] * TILE, fx: -0.5, fy: 0.9, walk: 0,
    skin: '#ffe0c4', hair: '#7a4a2a', shirt: '#7ab85a',
    ...FQ.KEEPER_LOOK,
    bubble: null, emote: null, greetWait: 0,
  };

  // 본섬 광장 옆 축제 무대의 축제지기. 무대 위에 늘 서서 축제 도장판과 무대를 안내한다.
  const host = {
    name: FS.HOST_NAME, x: FS.HOST_SPOT[0] * TILE, y: FS.HOST_SPOT[1] * TILE, fx: -0.3, fy: 1, walk: 0,
    skin: '#ffe0c4', hair: '#6a4a8a', shirt: '#f2849e',
    ...FS.HOST_LOOK,
    bubble: null, emote: null, greetWait: 0,
  };

  // 남쪽 섬마을 음악당의 악사. 무대 오른쪽에 늘 서서 우쿨렐레를 안고 악기 연주를 안내한다.
  const musician = {
    name: MU.NPC_NAME, x: MU.NPC_SPOT[0] * TILE, y: MU.NPC_SPOT[1] * TILE, fx: -1, fy: 0.6, walk: 0,
    skin: '#ffe0c4', hair: '#3a5a7a', shirt: '#5fb0c8',
    ...MU.NPC_LOOK,
    bubble: null, emote: null, greetWait: 0,
  };

  // 북쪽 설산 나뭇잎 박물관의 박물관지기. 박물관 문 옆에 늘 서서 섬 도감과 기증을 맡는다.
  const sol = {
    name: LC.KEEPER_NAME, x: LC.KEEPER_SPOT[0] * TILE, y: LC.KEEPER_SPOT[1] * TILE, fx: -0.4, fy: 1, walk: 0,
    skin: '#ffe0c4', hair: '#5a6a3a', shirt: '#6aa07a',
    ...LC.KEEPER_LOOK,
    bubble: null, emote: null, greetWait: 0,
  };
  // 온천 손님 산장의 산장지기. 산장 문 옆에 늘 서서 섬 평가와 손님 숙소를 맡는다.
  const darae = {
    name: `${LG.DATA.keeper.title} ${LG.DATA.keeper.name}`, x: LG.KEEPER_SPOT[0] * TILE, y: LG.KEEPER_SPOT[1] * TILE, fx: -0.4, fy: 1, walk: 0,
    skin: LG.DATA.keeper.look.skin, hair: LG.DATA.keeper.look.hair, shirt: LG.DATA.keeper.look.shirt,
    bodyStyle: LG.DATA.keeper.look.body, hat: LG.DATA.keeper.look.hat, facePart: LG.DATA.keeper.look.face, backPart: LG.DATA.keeper.look.back, scarfStyle: LG.DATA.keeper.look.scarf,
    bubble: null, emote: null,
  };

  const PART_BODY = ['나뭇잎 모험가', '밀짚모자 여행자', '화가 베레모'];
  const PART_HAT = ['기본', '꽃 왕관', '황금 왕관', '토끼 귀', '리본 핀', '별빛 헤일로'];
  const PART_FACE = ['없음', '동그란 안경', '하트 선글라스', '반짝 볼터치', '네잎클로버'];
  const PART_BACK = ['없음', '요정 날개', '천사 날개', '탐험 배낭', '벚꽃 오라'];
  const PART_SCARF = ['없음', '민트', '코랄핑크', '스카이블루', '레몬골드', '라벤더'];
  // 나뭇잎 수첩의 한정 파츠 (스탬프 교환·박물관 보상으로 풀린다). 번호는 기본 파츠 뒤에 이어진다.
  const PART_LISTS = [PART_HAT, PART_FACE, PART_BACK, PART_SCARF];
  LD.UNLOCKS.forEach(u => { PART_LISTS[u.slot][u.part] = u.label; });
  const PROF_THEMES = ['벚꽃 크림', '민트 포레스트', '해변 하늘', '별빛 로열'];
  const PROF_BADGES = ['나뭇잎', '하트', '별빛', '왕관', '음표', '꽃송이'];
  const PROF_HOBBIES = ['섬 탐험 & 낚시', '꽃 정원 가꾸기', '인테리어 장인', '축제 매니아', '육성 마스터'];

  function clampPartIdx(v, maxLen) {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) && n >= 0 && n < maxLen ? n : 0;
  }
  function sanitizeName(raw, fallback = '나뭇잎 주민', maxLen = 16) {
    if (typeof raw !== 'string') return fallback;
    const t = raw.trim();
    return t ? Array.from(t).slice(0, maxLen).join('') : fallback;
  }

  // Saved State + House Interior
  const localId = 'u_' + Math.random().toString(36).slice(2, 9);
  // 저장을 읽는다. 전체나 일부를 그대로 읽지 못하면, 무엇이든 덮어쓰기 전에 원본을 따로 보관한다 (save_guard.js).
  // 문제가 없는 저장은 예전과 똑같이 읽힌다.
  const saveStore = (() => { try { return window.localStorage || localStorage; } catch (_) { return null; } })();
  const saveInfo = LS.load(saveStore || { getItem() { throw new Error('no storage'); } }, Date.now());
  const saved = saveInfo.saved;
  // 읽지 못한 원본을 보관하지 못했으면, 플레이어가 안내 창에서 정할 때까지 저장을 멈춘다 (원본을 덮어쓰지 않게).
  let saveHold = saveInfo.hold;
  // 아직 확인하지 않은 저장 안내가 있는가
  let saveNotice = saveInfo.notice;

  // 나뭇잎 수첩 (섬 도감·박물관·오늘의 할 일·스탬프). 규칙은 collection.js / daily.js 에 있고 여기서는 상태만 든다.
  let journalTzOverride = null; // 시험용: 현지 시각 − UTC (분)
  function journalTzMin() {
    if (journalTzOverride !== null) return journalTzOverride;
    try { return -new Date().getTimezoneOffset(); } catch (_) { return 0; }
  }
  function journalTodayNo() { return LD.clampDay(LD.dayNo(Date.now(), journalTzMin())); }
  function normalizeJournal(raw) {
    return LS.normalizeJournal(raw, journalTodayNo());
  }
  let journal = normalizeJournal(saved?.journal);
  // 꾸미기와 벨 쓸 곳 (섬 평가 · 손님 숙소 · 꽃 교배 · 계절 옷). 규칙은 decor.js 에 있고 여기서는 상태만 든다.
  // 숙소에 놓였던 가구 가운데 자리가 틀린 것은 버리지 않고 가진 수로 돌려준다 (decorLoaded.refund).
  const decorLoaded = LG.normalizeFull(saved?.decor);
  let decor = decorLoaded.state;
  // 친구와 함께 (섬 열쇠 · 오늘 받은 시세 덤 · 카드에 담을 것 · 방명록). 규칙은 friends.js 에 있다.
  // 섬 열쇠는 처음 한 번 만들어 저장에 남긴다 (그 섬의 특산물이 여기서 정해진다).
  let friends = LF.normalize(saved?.friends);
  LF.ensureKey(friends, Math.random());
  // 들어가 있는 숙소의 방 (밖이거나 내 집 · 주민의 집이면 -1). 저장하지 않는다: 다시 불러오면 늘 밖에서 시작한다.
  let lodgeRoom = -1;
  LG.DATA.outfits.forEach(o => { PART_LISTS[o.slot][o.part] = o.name; });
  /** 그 파츠를 지금 쓸 수 있는가: 계절 옷은 산 것만, 그 밖의 한정 파츠는 수첩에서 푼 것만 */
  function partAllowed(slot, idx) {
    return LG.outfitOf(slot, idx) >= 0 ? LG.partOk(decor, slot, idx) : LD.partAllowed(slot, idx, journal.unlocks);
  }
  /** 저장된 파츠 번호: 범위를 벗어났거나 아직 풀지 않은 한정 파츠면 기본(0)으로 돌린다. slot: 0 머리, 1 얼굴, 2 등, 3 목도리 */
  function journalPartIdx(v, slot) {
    const idx = clampPartIdx(v, PART_LISTS[slot].length);
    return partAllowed(slot, idx) ? idx : 0;
  }

  const player = {
    name: sanitizeName(saved?.name, '나뭇잎 주민', 12),
    x: (VOX + 13.0) * TILE, y: (VOY + 12.6) * TILE, fx: 0.3, fy: 1.0, walk: 0, walkTarget: null,
    skin: '#ffe0c4', hair: '#603e2a', shirt: typeof saved?.shirt === 'string' && saved.shirt.trim() ? saved.shirt : '#4caf84',
    hat: journalPartIdx(saved?.hat, 0),
    bodyStyle: clampPartIdx(saved?.bodyStyle, PART_BODY.length),
    facePart: journalPartIdx(saved?.facePart, 1),
    backPart: journalPartIdx(saved?.backPart, 2),
    scarfStyle: journalPartIdx(saved?.scarfStyle, 3),
    bubble: { text: '벚꽃 축제 중인 나뭇잎 섬에 어서 와!', t: 10 }, emote: { kind: 'heart', t: 7 }, toolSwing: 0,
  };

  function normalizeProfile(raw) {
    const def = {
      bio: '벚꽃 향기 가득한 나뭇잎 섬에서 힐링 중~',
      hobby: '섬 탐험 & 낚시',
      themeIdx: 0,
      badgeIdx: 0,
    };
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return def;
    return {
      bio: typeof raw.bio === 'string' && raw.bio.trim() ? Array.from(raw.bio.trim()).slice(0, 80).join('') : def.bio,
      hobby: typeof raw.hobby === 'string' && raw.hobby.trim() ? Array.from(raw.hobby.trim()).slice(0, 40).join('') : def.hobby,
      themeIdx: clampPartIdx(raw.themeIdx, PROF_THEMES.length),
      badgeIdx: clampPartIdx(raw.badgeIdx, PROF_BADGES.length),
    };
  }
  let profile = normalizeProfile(saved?.profile);

  // 수집품의 기준 판매가는 밸런스 표가 기준이다 (예전 저장 데이터의 가격도 새 표에 맞춘다).
  // 다만 값이 내리기 전에 낚아 둔 물고기는 그때 값 그대로 둔다 (B.keptPrice): 플레이어가 이미 가진 것의 값은 바꾸지 않는다.
  const FRUIT_INFO = {
    apple: ['사과', B.FRUIT_PRICES[0]], peach: ['복숭아', B.FRUIT_PRICES[1]], orange: ['오렌지', B.FRUIT_PRICES[2]],
  };
  const ITEM_BASE_PRICE = new Map();
  B.FISH.forEach(pool => pool.forEach(f => ITEM_BASE_PRICE.set(f.name, f.price)));
  B.BUGS.forEach(b => ITEM_BASE_PRICE.set(b.name, b.price));
  LY.DATA.species.forEach(sp => ITEM_BASE_PRICE.set(sp.name, sp.price));
  for (let c = 0; c < 4; c++) for (let q = 0; q < 3; q++) ITEM_BASE_PRICE.set(B.cropItemName(c, q), B.cropPrice(c, q));
  Object.values(FRUIT_INFO).forEach(([name, price]) => ITEM_BASE_PRICE.set(name, price));
  ITEM_BASE_PRICE.set(B.BOUQUET_NAME, B.BOUQUET_PRICE);
  // 작물 수집품 이름 -> [작물 번호, 품질] (농장 퀘스트의 납품에서 가방의 작물을 셀 때 쓴다)
  const CROP_ITEM_SLOT = new Map();
  for (let c = 0; c < 4; c++) for (let q = 0; q < 3; q++) CROP_ITEM_SLOT.set(B.cropItemName(c, q), [c, q]);

  let bells = Math.max(0, Math.floor(Number(saved?.bells ?? 1250)) || 0);
  let inventory = (Array.isArray(saved?.inventory) ? saved.inventory : [{ name: '사과', count: 3 }, { name: '복숭아', count: 2 }])
    .filter(i => i && typeof i.name === 'string' && i.count > 0)
    .map(i => ({ name: i.name, count: Math.floor(i.count), price: itemLoadPrice(i.name, i.price) }));
  /** 저장에서 읽은 한 줄의 판매가: 값이 바뀌기 전에 얻은 물고기는 그 값, 표에 있는 것은 표 값, 표에 없는 것은 적힌 값 */
  function itemLoadPrice(name, stored) {
    const s = Math.max(0, Math.floor(Number(stored)) || 0);
    const kept = B.keptPrice(name, s);
    return kept >= 0 ? kept : (ITEM_BASE_PRICE.get(name) ?? s);
  }
  /** 이름은 같고 값이 다른 줄(값이 내리기 전에 낚아 둔 물고기)이 따로 있을 수 있다. 가방에 든 그 이름의 것을 모두 센다. */
  function bagCount(name) {
    let n = 0;
    for (const it of inventory) if (it.name === name) n += it.count;
    return n;
  }
  /** 가방에서 그 이름의 것을 n개 꺼낸다 (값싼 줄부터: 비싼 것이 남는다). 모자라면 아무것도 꺼내지 않고 false. */
  function bagTake(name, n) {
    if (n <= 0) return true;
    if (bagCount(name) < n) return false;
    const rows = inventory.filter(it => it.name === name).sort((p, q) => p.price - q.price);
    for (const r of rows) { const k = Math.min(n, r.count); r.count -= k; n -= k; if (n <= 0) break; }
    inventory = inventory.filter(it => it.count > 0);
    return true;
  }
  /** 그 줄이 값이 내리기 전에 얻어 예전 값 그대로인 줄인가 (가방과 상점에서 따로 알려 준다) */
  function bagOldPriced(it) { return B.keptPrice(it.name, it.price) === it.price; }
  /**
   * '모두 팔기'에서 줄마다 남길 개수 (박물관에 줄 새 수집품 하나). 같은 이름의 줄이 둘이면 값싼 줄에서 하나만 남긴다.
   */
  function bagSellKeep(keepNew) {
    const keep = inventory.map(() => 0);
    const left = new Map();
    const order = inventory.map((_, k) => k).sort((p, q) => inventory[p].price - inventory[q].price);
    for (const k of order) {
      const it = inventory[k], idx = LC.entryIndex(it.name);
      if (idx < 0) continue;
      if (!left.has(it.name)) left.set(it.name, LC.keepOnSell(journal.collection.state[idx], keepNew));
      const n = Math.min(it.count, left.get(it.name));
      keep[k] = n; left.set(it.name, left.get(it.name) - n);
    }
    return keep;
  }
  { // 같은 이름 · 같은 값의 줄은 하나로 모은다
    const merged = [];
    for (const it of inventory) { const ex = merged.find(m => m.name === it.name && m.price === it.price); if (ex) ex.count += it.count; else merged.push(it); }
    inventory = merged;
  }
  const VALID_FLOWER_IDS = new Set(FLOWERS.map(f => f.id));
  const VALID_FURN_IDS = new Set(FURNITURE_TYPES.map(f => f.id));
  const VALID_INDOOR_IDS = new Set(INDOOR_TYPES.map(f => f.id));
  const VALID_WALLPAPER_IDS = new Set(WALLPAPERS.map(w => w.id));
  const VALID_FLOOR_IDS = new Set(FLOORS.map(f => f.id));
  const DEFAULT_OWNED_FURN = { bench: 2, lamp: 1, campfire: 1, picnic: 1, arch: 0, sign: 0 };
  const DEFAULT_OWNED_INDOOR = { bed: 1, table: 1, plant: 2, musicbox: 1, bookshelf: 1, fireplace: 1, rug: 1, sofa: 1 };
  const DEFAULT_HOUSE_ITEMS = [
    { tx: 1, ty: 1, kind: 'bed' }, { tx: 4, ty: 1, kind: 'fireplace' },
    { tx: 7, ty: 1, kind: 'bookshelf' }, { tx: 8, ty: 1, kind: 'plant' },
    { tx: 4, ty: 4, kind: 'rug' }, { tx: 5, ty: 4, kind: 'table' },
    { tx: 7, ty: 4, kind: 'sofa' }, { tx: 2, ty: 5, kind: 'musicbox' },
  ];
  function canPlaceOutdoorFurnTile(t) {
    return t === TILES.GRASS || t === TILES.PLAZA || t === TILES.SAND || t === TILES.FOREST || t === TILES.DESERT || t === TILES.SNOW;
  }
  function isOutdoorTileOccupied(tx, ty) {
    if (furniture.some(f => f.tx === tx && f.ty === ty)) return true;
    if (trees.some(tr => tr.tx === tx && tr.ty === ty)) return true;
    const px = (tx + 0.5) * TILE, py = (ty + 0.5) * TILE;
    for (const c of cottages) {
      if (Math.abs(px - (c.tx + 1) * TILE) < TILE * 1.15 && Math.abs(py - (c.ty + 1) * TILE) < TILE * 0.78) return true;
    }
    if (Math.hypot(px - keeper.x, py - keeper.y) < 24 || Math.hypot(px - BOARD_X, py - BOARD_Y) < 24) return true;
    if (Math.hypot(px - host.x, py - host.y) < 24 || Math.hypot(px - musician.x, py - musician.y) < 24) return true;
    if (Math.hypot(px - sol.x, py - sol.y) < 24 || Math.hypot(px - darae.x, py - darae.y) < 24) return true;
    return false;
  }
  function normalizeOwnedFurn(raw) {
    const out = {};
    const hasSaved = raw && typeof raw === 'object' && !Array.isArray(raw);
    for (const f of FURNITURE_TYPES) {
      const def = DEFAULT_OWNED_FURN[f.id] || 0;
      if (!hasSaved || raw[f.id] === undefined) {
        out[f.id] = def;
      } else {
        const v = Number(raw[f.id]);
        out[f.id] = Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
      }
    }
    return out;
  }
  function normalizeOwnedIndoor(raw) {
    const out = {};
    const hasSaved = raw && typeof raw === 'object' && !Array.isArray(raw);
    for (const f of INDOOR_TYPES) {
      const def = DEFAULT_OWNED_INDOOR[f.id] || 0;
      if (!hasSaved || raw[f.id] === undefined) {
        out[f.id] = def;
      } else {
        const v = Number(raw[f.id]);
        out[f.id] = Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
      }
    }
    return out;
  }
  function normalizeHouse(raw) {
    const def = {
      wallpaper: 'cream',
      floor: 'oak',
      items: DEFAULT_HOUSE_ITEMS.map(it => ({ ...it })),
    };
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return def;
    const wallpaper = VALID_WALLPAPER_IDS.has(raw.wallpaper) ? raw.wallpaper : def.wallpaper;
    const floor = VALID_FLOOR_IDS.has(raw.floor) ? raw.floor : def.floor;
    let items;
    if (Array.isArray(raw.items)) {
      items = [];
      const seen = new Set();
      for (const it of raw.items) {
        if (!it || typeof it !== 'object') continue;
        const tx = Math.floor(Number(it.tx)), ty = Math.floor(Number(it.ty));
        if (!Number.isFinite(tx) || !Number.isFinite(ty)) continue;
        if (tx < 0 || ty < 0 || tx >= ROOM_W || ty >= ROOM_H) continue;
        if (ty === ROOM_H - 1 && (tx === 4 || tx === 5)) continue;
        if (!VALID_INDOOR_IDS.has(it.kind)) continue;
        const key = `${tx},${ty}`;
        if (seen.has(key)) continue;
        seen.add(key);
        items.push({ tx, ty, kind: it.kind });
      }
    } else if (raw.items === undefined) {
      items = def.items;
    } else {
      items = [];
    }
    return { wallpaper, floor, items };
  }
  function loadProgress(data = saved, refund = null) {
    // 사용자 배치 야외 가구·심은 꽃을 저장 데이터에서 복원한다 (이전 저장 데이터와 완전 호환).
    for (let i = furniture.length - 1; i >= 0; i--) if (furniture[i].custom) furniture.splice(i, 1);
    for (let i = flowers.length - 1; i >= 0; i--) if (flowers[i].custom) flowers.splice(i, 1);
    if (!data || typeof data !== 'object') return;
    if (Array.isArray(data.placedFurniture)) {
      for (const item of data.placedFurniture) {
        if (!item || typeof item !== 'object') continue;
        const tx = Math.floor(Number(item.tx)), ty = Math.floor(Number(item.ty));
        const kind = item.kind;
        if (!Number.isFinite(tx) || !Number.isFinite(ty)) continue;
        if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) continue;
        if (!VALID_FURN_IDS.has(kind)) continue;
        if (!canPlaceOutdoorFurnTile(tileAt(tx, ty))) continue;
        if (furniture.some(f => f.custom && f.tx === tx && f.ty === ty)) continue; // 같은 칸에 두 번 적힌 저장
        if (isOutdoorTileOccupied(tx, ty)) {
          // 자리가 막혔으면(새로 생긴 건물·주민 자리) 버리지 않고 가진 가구 수로 돌려준다.
          if (refund) refund[kind] = (refund[kind] || 0) + 1;
          continue;
        }
        furniture.push({ tx, ty, kind, custom: true });
      }
    }
    if (Array.isArray(data.plantedFlowers)) {
      for (const item of data.plantedFlowers) {
        if (!item || typeof item !== 'object') continue;
        const tx = Math.floor(Number(item.tx)), ty = Math.floor(Number(item.ty));
        const kind = item.kind;
        if (!Number.isFinite(tx) || !Number.isFinite(ty)) continue;
        if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) continue;
        if (!VALID_FLOWER_IDS.has(kind)) continue;
        if (tileAt(tx, ty) !== TILES.GRASS) continue;
        if (flowers.some(f => f.tx === tx && f.ty === ty)) continue;
        flowers.push({ tx, ty, kind, watered: true, dry: B.FLOWER_DRY_SECS, custom: true });
      }
    }
  }

  let ownedFurn = normalizeOwnedFurn(saved?.ownedFurn);
  let ownedIndoor = normalizeOwnedIndoor(saved?.ownedIndoor);
  let house = normalizeHouse(saved?.house);
  for (const id of decorLoaded.refund) if (id in ownedIndoor) ownedIndoor[id]++;
  loadProgress(saved, ownedFurn);

  /** 도감 번호별 가방 개수 (36칸) */
  function journalBag() {
    const bag = new Array(LC.ENTRY_COUNT).fill(0);
    for (const it of inventory) {
      const i = LC.entryIndex(it.name);
      if (i >= 0) bag[i] += it.count;
    }
    return bag;
  }
  /** 수첩이 처음 생길 때 한 번, 가방에 든 수집품을 도감에 옮겨 적는다 (보상 없음). 적은 가짓수를 돌려준다 (이미 했으면 -1). */
  function journalSeedFromBag() {
    const c = journal.collection;
    if (c.seeded) return -1;
    const bag = journalBag();
    let n = 0;
    for (let i = 0; i < LC.ENTRY_COUNT; i++) {
      if (bag[i] > 0 && c.state[i] === 0) { c.state[i] = 1; c.count[i] = Math.max(c.count[i], bag[i]); n++; }
    }
    c.seeded = true;
    return n;
  }
  const journalSeeded = journalSeedFromBag();

  // 육성 & 스케줄 상태 — 능력치가 섬 콘텐츠에 주는 효과의 공식과 표는 balance.js(LeafBalance)에 모여 있다.
  const STAT_KEYS = ['stamina', 'intellect', 'artistry', 'charm', 'social', 'grace'];
  const STAT_NAMES = ['체력', '지성', '감성', '매력', '사교', '기품'];
  const STAT_COLORS = ['#e86c5c', '#5c98e8', '#b87ce0', '#f280a8', '#56b87e', '#e8b23e'];
  // 컨디션(최상·좋음·피곤·지침)별 배경색과 글자색
  const COND_COLORS = [
    { bg: '#def6ea', fg: '#2a845c' }, { bg: '#ecf4d6', fg: '#62822c' },
    { bg: '#feeed2', fg: '#c4762a' }, { bg: '#fee0dc', fg: '#d03e38' },
  ];
  const KIND_LABEL = { class: '수업', job: '아르바이트', rest: '휴식' };
  // d = 기본 변화량 [체력, 지성, 감성, 매력, 사교, 기품, 스트레스], bell = 기본 벨 변화
  // key = 수업: 수강료 단계를 정하는 주 능력치 / 아르바이트: 급여를 올려 주는 관련 능력치
  const ACTIVITIES = [
    { id: 'library', kind: 'class', name: '도서관 공부', bell: -120, d: [0, 8, 1, 0, 0, 3, 6], key: 'intellect' },
    { id: 'art', kind: 'class', name: '미술·음악 레슨', bell: -140, d: [0, 1, 9, 4, 0, 2, 5], key: 'artistry' },
    { id: 'etiquette', kind: 'class', name: '섬 예절 교실', bell: -130, d: [0, 2, 0, 2, 4, 9, 5], key: 'grace' },
    { id: 'train', kind: 'class', name: '숲속 체력 훈련', bell: -100, d: [9, 0, 0, 2, 1, 1, 7], key: 'stamina' },
    { id: 'orchard', kind: 'job', name: '과수원 수확 알바', bell: 220, d: [5, 0, 0, 1, 2, 0, 8], key: 'stamina' },
    { id: 'shop', kind: 'job', name: '도토리 상점 알바', bell: 250, d: [1, 3, 0, 2, 6, 1, 9], key: 'social' },
    { id: 'flower', kind: 'job', name: '꽃집 정원 알바', bell: 200, d: [1, 0, 6, 3, 2, 2, 7], key: 'artistry' },
    { id: 'cafe', kind: 'job', name: '마을 카페 알바', bell: 240, d: [1, 1, 2, 6, 3, 3, 8], key: 'charm' },
    { id: 'picnic', kind: 'rest', name: '광장 피크닉 휴식', bell: 0, d: [3, 0, 2, 1, 2, 0, -24], key: null },
    { id: 'beach', kind: 'rest', name: '해변 바캉스 여행', bell: -180, d: [2, 0, 5, 4, 2, 2, -42], key: null },
  ];
  // 종목 순서는 LeafBalance.contestBaseScore 의 종목 번호(0~3)와 같다.
  const CONTESTS = [
    { id: 'art', name: '예술·음악 콩쿠르', formula: '감성×2 + 매력 + 기품', primary: 'artistry' },
    { id: 'charm', name: '매력·기품 콘테스트', formula: '매력×1.5 + 기품×1.5 + 사교', primary: 'charm' },
    { id: 'stamina', name: '섬 체력·무술 대회', formula: '체력×2 + 기품 + 사교', primary: 'stamina' },
    { id: 'quiz', name: '현자 지식 퀴즈 대회', formula: '지성×2 + 기품 + 감성', primary: 'intellect' },
  ];
  const REQUIRED_ISLAND_ACTIONS = 3;
  const SCHED_SLOT_SECS = 1.8;
  const SCHED_COOLDOWN_MS = 20000;
  const CONTEST_COOLDOWN_MS = 15000;
  const BALANCE_VER = 2;

  /** 동쪽 농장 퀘스트의 진행 상태 (육성 기록과 함께 저장되고, 함께 처음으로 돌아간다) */
  function defaultFarmQuest() {
    // chapter = 지금 하는 이야기 번호(다 마치면 8), prog = 그 이야기의 칸별 진행, rep = 농장 평판
    // orderReadyAt = 다음 납품 주문이 붙는 시각(ms), met = 농장지기와 인사를 나눴는가
    return { chapter: 0, prog: [0, 0, 0, 0], rep: 0, ordersDone: 0, orderReadyAt: 0, met: false };
  }
  function normalizeFarmQuest(q, now) {
    const d = defaultFarmQuest();
    if (!q || typeof q !== 'object') return d;
    const int = (v, hi) => (typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(hi, Math.floor(v))) : 0);
    d.chapter = int(q.chapter, FQ.CHAPTERS.length);
    const goal = d.chapter < FQ.CHAPTERS.length ? FQ.targets(FQ.CHAPTERS[d.chapter]) : [0, 0, 0, 0];
    const prog = Array.isArray(q.prog) ? q.prog : [];
    d.prog = [0, 1, 2, 3].map(i => int(prog[i], goal[i]));
    d.rep = int(q.rep, 99999);
    d.ordersDone = int(q.ordersDone, 999999);
    // 대기 시각은 주문 대기 시간을 넘지 않게 한다 (기기 시계가 바뀌어도 영영 잠기지 않도록).
    d.orderReadyAt = typeof q.orderReadyAt === 'number' && isFinite(q.orderReadyAt)
      ? Math.max(0, Math.min(q.orderReadyAt, now + FQ.ORDER_COOLDOWN_SECS * 1000)) : 0;
    d.met = q.met === true;
    return d;
  }

  /** 계절 축제 한마당의 진행 상태 (육성 기록과 함께 저장되고, 함께 처음으로 돌아간다) */
  function defaultFestival() {
    // cards = 계절별 도장판의 진행 값, best = 계절별 무대의 최고 메달(없으면 -1), shows = 무대에 오른 횟수, fame = 축제 명성
    // stageReadyAt = 무대에 다시 오를 수 있는 시각(ms), fireworkAt = 폭죽이 다시 도장판에 세어지는 시각(ms), met = 축제지기와 인사를 나눴는가
    return {
      cards: [0, 1, 2, 3].map(() => FS.emptyCard()), best: [-1, -1, -1, -1], shows: 0, fame: 0,
      stageReadyAt: 0, fireworkAt: 0, met: false,
    };
  }
  function normalizeFestival(f, now) {
    const d = defaultFestival();
    if (!f || typeof f !== 'object') return d;
    const int = (v, lo, hi) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : lo);
    // 대기 시각은 그 대기의 최대 길이를 넘지 않게 한다 (기기 시계가 바뀌어도 영영 잠기지 않도록).
    const ts = (v, maxSecs) => (typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(v, now + maxSecs * 1000)) : 0);
    const cards = Array.isArray(f.cards) ? f.cards : [];
    const best = Array.isArray(f.best) ? f.best : [];
    d.cards = [0, 1, 2, 3].map(s => FS.normalizeCard(s, Array.isArray(cards[s]) ? cards[s] : null));
    d.best = [0, 1, 2, 3].map(s => int(best[s], -1, FS.MEDAL_NAMES.length - 1));
    d.shows = int(f.shows, 0, 999999);
    d.fame = int(f.fame, 0, 999999);
    d.stageReadyAt = ts(f.stageReadyAt, FS.STAGE_COOLDOWN_SECS);
    d.fireworkAt = ts(f.fireworkAt, FS.FIREWORK_COUNT_SECS);
    d.met = f.met === true;
    return d;
  }

  function defaultGrowth() {
    return {
      day: 1, stamina: 25, intellect: 22, artistry: 26, charm: 24, social: 28, grace: 22, stress: 8,
      plan: ['art', 'cafe', 'picnic'],
      trophies: [],
      diary: [
        '1일차: 나뭇잎 섬에서 나만의 육성 일기를 시작했어요!',
        "팁: 능력치가 오르면 낚시·채집·농장·투기장·상점·콘테스트 성과가 함께 좋아져요! '능력 효과' 탭을 확인해 보세요.",
      ],
      islandActions: REQUIRED_ISLAND_ACTIONS, // 첫 3일 스케줄은 바로 실행할 수 있다
      nextScheduleAt: 0,
      nextContestAt: 0,
      contestLeague: [0, 0, 0, 0], // 종목별 현재 도전 리그 (0 새싹컵 ~ 4 전설컵)
      contestTickets: 1,           // 콘테스트 참가권 (3일 스케줄을 마칠 때마다 1장, 최대 3장)
      arenaRank: 0,                // 투기장 현재 도전 랭크 (0 ~ 4)
      arenaWins: 0,                // 현재 랭크에서 쌓은 승수 (3승이면 승급)
      friendship: [0, 0, 0, 0],    // 주민별 우정 점수 (20점 = 하트 1개, 최대 100점)
      // 다시 할 수 있게 되는 시각(ms). 새로고침으로 대기 시간을 건너뛸 수 없게 저장한다.
      cd: { arena: 0, meditate: 0, emote: 0, decor: 0, talk: [0, 0, 0, 0], practice: [0, 0, 0, 0, 0], music: 0 },
      // 승패는 정해졌지만 아직 경기 장면이 끝나지 않은 대련 (창을 닫았다 열면 이어서 결과를 반영한다)
      pendingDuel: null,
      farmQuest: defaultFarmQuest(),
      festival: defaultFestival(),
      music: MU.emptyState(),
      // 섬에서의 300일 발표회 진행 상태 (안내를 받았는가 · 미룬 날 · 연 날 · 본 엔딩)
      run: LE.emptyRun(),
      // 콘테스트 종목별 라이벌과의 인연
      rivals: LR.normalize(null),
      // 이번 세대에 능력치별로 그 수업·아르바이트를 마친 횟수 (엔딩에서 가장 높은 능력치가 같을 때 쓴다. 예전 저장에는 없다)
      acts: LE.emptyActs(),
      balanceVer: BALANCE_VER,
    };
  }

  /** 저장 데이터를 지금 규칙에 맞게 다듬는다. 예전 데이터는 능력치·벨을 그대로 두고 새 항목만 채운다. */
  function normalizeGrowth(g) {
    const d = defaultGrowth();
    if (!g || typeof g !== 'object') return d;
    const now = Date.now();
    const num = (v, fallback, lo, hi) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : fallback);
    // 대기 시각은 그 대기의 최대 길이를 넘지 않게 한다 (기기 시계가 바뀌어도 영영 잠기지 않도록).
    const ts = (v, maxSecs) => (typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(v, now + maxSecs * 1000)) : 0);
    const arr = (v) => (Array.isArray(v) ? v : []);
    const out = { ...d };
    STAT_KEYS.forEach(k => { out[k] = num(g[k], d[k], 0, 999); });
    out.stress = num(g.stress, d.stress, 0, 100);
    out.day = num(g.day, 1, 1, 9999999);
    out.plan = [0, 1, 2].map(i => (ACTIVITIES.some(a => a.id === arr(g.plan)[i]) ? g.plan[i] : d.plan[i]));
    out.trophies = arr(g.trophies).filter(t => typeof t === 'string').slice(0, 60);
    const diary = arr(g.diary).filter(l => typeof l === 'string');
    out.diary = diary.length ? diary.slice(-24) : d.diary;
    out.islandActions = num(g.islandActions, REQUIRED_ISLAND_ACTIONS, 0, REQUIRED_ISLAND_ACTIONS);
    out.nextScheduleAt = ts(g.nextScheduleAt, SCHED_SLOT_SECS * 3 + SCHED_COOLDOWN_MS / 1000);
    out.nextContestAt = ts(g.nextContestAt, CONTEST_COOLDOWN_MS / 1000);
    out.contestLeague = [0, 1, 2, 3].map(i => num(arr(g.contestLeague)[i], 0, 0, B.LEAGUES.length - 1));
    out.contestTickets = num(g.contestTickets, d.contestTickets, 0, B.CONTEST_MAX_TICKETS);
    out.arenaRank = num(g.arenaRank, 0, 0, B.ARENA_RANKS.length - 1);
    out.arenaWins = num(g.arenaWins, 0, 0, B.ARENA_WINS_TO_PROMOTE - 1);
    const maxPoints = B.FRIEND_POINTS_PER_HEART * B.FRIEND_MAX_HEARTS;
    out.friendship = [0, 1, 2, 3].map(i => num(arr(g.friendship)[i], 0, 0, maxPoints));
    const cd = g.cd && typeof g.cd === 'object' ? g.cd : {};
    out.cd = {
      arena: ts(cd.arena, B.ARENA_COOLDOWN_SECS),
      meditate: ts(cd.meditate, B.MEDITATE_COOLDOWN_SECS),
      emote: ts(cd.emote, B.EMOTE_COOLDOWN_SECS),
      decor: ts(cd.decor, B.DECOR_COOLDOWN_SECS),
      talk: [0, 1, 2, 3].map(i => ts(arr(cd.talk)[i], B.TALK_COOLDOWN_SECS)),
      practice: [0, 1, 2, 3, 4].map(i => ts(arr(cd.practice)[i], B.PRACTICE_COOLDOWN_SECS)),
      music: ts(cd.music, MU.AUDIENCE_REST_SECS),
    };
    const pd = g.pendingDuel;
    if (pd && typeof pd === 'object' && typeof pd.won === 'boolean'
      && [pd.rankIdx, pd.power, pd.enemyPower, pd.chance].every(v => typeof v === 'number' && isFinite(v))) {
      out.pendingDuel = {
        rankIdx: Math.max(0, Math.min(B.ARENA_RANKS.length - 1, Math.floor(pd.rankIdx))),
        won: pd.won, power: Math.max(0, pd.power), enemyPower: Math.max(0, pd.enemyPower),
        chance: Math.max(0, Math.min(1, pd.chance)),
      };
    }
    out.farmQuest = normalizeFarmQuest(g.farmQuest, now);
    out.festival = normalizeFestival(g.festival, now);
    out.music = MU.normalizeState(g.music);
    // 발표회 진행 상태와 라이벌 인연: 없거나 모양이 틀리면 그 부분만 새것으로 읽는다.
    out.run = LE.normalizeRun(g.run);
    out.rivals = LR.normalize(g.rivals);
    out.acts = LE.normalizeActs(g.acts);
    out.balanceVer = g.balanceVer;
    return out;
  }

  let growth = normalizeGrowth(saved?.growth);
  // 성장 엔딩 앨범 (세대 번호·본 엔딩·지난 기록): 수첩처럼 육성 기록과 따로 저장된다. 앨범이 생기기 전의 저장에는 없다.
  let album = LE.normalizeAlbum(saved?.album);
  // 모험(탐험 기록 · 별똥별 기록 · 재료와 도시락): 육성 기록과 따로 저장되고 새 세대에도 남는다.
  let explore = LX.normalize(saved?.explore);
  let stars = LN.normalize(saved?.stars);
  let craftBox = LK.normalize(saved?.craft);
  // 주민 이야기 (첫 안내 · 부탁 · 선물 · 생일 · 방문객). 규칙은 story.js 에 있고 여기서는 상태만 든다.
  // 저장이 아예 없는 새 섬에서만 첫 안내가 저절로 시작된다 (예전 저장에는 이 칸이 없어 시작하지 않는다).
  let story = saved ? LT.normalize(saved.story) : LT.emptyState(saveInfo.status === 'new' || saveInfo.status === 'nostorage');
  LK.capWood(craftBox, Date.now());
  // 밸런스 개편 전에 저장한 데이터로 이어서 할 때 한 번만 안내한다 (안내는 화면이 준비된 뒤에 띄운다).
  const cameFromOldBalance = !!saved?.growth && saved.growth.balanceVer !== BALANCE_VER;
  growth.balanceVer = BALANCE_VER;

  // 수확한 밭과 흔든 나무가 다시 자라는 시각(ms). 새로고침으로 되돌릴 수 없게 저장한다.
  const farmReadyAt = {};
  {
    const now = Date.now();
    const farmCap = now + B.FARM_REGROW_SECS * 1000;
    for (const [k, ts] of Object.entries(saved?.farm || {})) {
      if (typeof ts === 'number' && ts > now) farmReadyAt[k] = Math.min(ts, farmCap);
    }
    const treeCap = now + B.TREE_REGROW_SECS * 1000;
    for (const tr of trees) {
      const ts = saved?.treeTimers?.[tr.id];
      if (tr.kind !== 'pine' && typeof ts === 'number' && ts > now) { tr.fruits = 0; tr.readyAt = Math.min(ts, treeCap); }
    }
  }

  /** 그 시각(ms)까지 남은 초. 이미 지났으면 0. */
  function cdLeft(ts) { return Math.max(0, ((ts || 0) - Date.now()) / 1000); }
  /** 지금부터 secs 초 뒤의 시각(ms) */
  function cdAfter(secs) { return Date.now() + Math.round(secs * 1000); }
  function pct(x) { return Math.round(x * 100); }
  function esc(text) {
    return String(text).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function updateCondChip() {
    const el = document.getElementById('condChip');
    if (!el) return;
    const c = B.condition(growth.stress);
    el.textContent = `컨디션 ${B.CONDITION_NAMES[c]}`;
    el.style.background = COND_COLORS[c].bg;
    el.style.color = COND_COLORS[c].fg;
    el.title = `스트레스 ${growth.stress}/100 · 활동 성과 x${B.CONDITION_MULT[c].toFixed(2)}`;
  }

  function recordIslandAction() {
    if (growth.islandActions < REQUIRED_ISLAND_ACTIONS) {
      growth.islandActions++;
      if (growth.islandActions >= REQUIRED_ISLAND_ACTIONS) {
        addChat('육성', '섬 활동 3회 완료! 다음 3일 육성 스케줄을 실행할 수 있어요!', true);
      }
    }
  }
  function addGrowth(sta, int_, art, cha, soc, gra, str) {
    const clamp = (v, hi) => Math.max(0, Math.min(hi, v));
    growth.stamina = clamp(growth.stamina + sta, 999);
    growth.intellect = clamp(growth.intellect + int_, 999);
    growth.artistry = clamp(growth.artistry + art, 999);
    growth.charm = clamp(growth.charm + cha, 999);
    growth.social = clamp(growth.social + soc, 999);
    growth.grace = clamp(growth.grace + gra, 999);
    growth.stress = clamp(growth.stress + str, 100);
    updateCondChip();
  }
  /** [체력, 지성, 감성, 매력, 사교, 기품, 스트레스] 변화량 표 한 줄을 그대로 더한다. */
  function applyGain(g) { addGrowth(g[0], g[1], g[2], g[3], g[4], g[5], g[6]); }
  function addStat(statIdx, delta) {
    const g = [0, 0, 0, 0, 0, 0, 0];
    g[statIdx] = delta;
    applyGain(g);
  }
  /** 변화량을 "기품+1 스트레스-3" 처럼 적는다. */
  function gainText(g) {
    const names = [...STAT_NAMES, '스트레스'];
    const parts = [];
    for (let i = 0; i < 7; i++) {
      if (g[i] > 0) parts.push(`${names[i]}+${g[i]}`);
      else if (g[i] < 0) parts.push(`${names[i]}${g[i]}`);
    }
    return parts.join(' ');
  }
  /** 우정 하트 5칸을 "♥♥♡♡♡" 처럼 적는다. */
  function heartText(hearts) {
    const filled = Math.max(0, Math.min(B.FRIEND_MAX_HEARTS, hearts));
    return '♥'.repeat(filled) + '♡'.repeat(B.FRIEND_MAX_HEARTS - filled);
  }
  function pushDiary(line) {
    growth.diary.push(line);
    if (growth.diary.length > 24) growth.diary = growth.diary.slice(-24);
  }
  function addTrophy(trophy) {
    if (growth.trophies.includes(trophy)) return false;
    growth.trophies.push(trophy);
    return true;
  }

  /**
   * 섬 활동 한 번을 마쳤을 때 부른다 (0 낚시, 1 나비 채집, 2 농장 수확, 3 나무 흔들기, 4 꽃 물주기).
   * 스케줄 해금용 활동 횟수는 매번 세지만, 능력치·스트레스 "보람"은 같은 종류에 10초에 한 번만 반영된다.
   * 반영되었으면 그 변화량을 돌려준다.
   */
  function practice(kindIdx) {
    recordIslandAction();
    if (cdLeft(growth.cd.practice[kindIdx]) > 0) return null;
    growth.cd.practice[kindIdx] = cdAfter(B.PRACTICE_COOLDOWN_SECS);
    const g = B.PRACTICE_GAINS[kindIdx];
    applyGain(g);
    return g;
  }
  /** 감정표현·집 꾸미기처럼 잠깐씩만 능력치가 오르는 행동 */
  function tryTimedGain(key, secs, gain) {
    if (cdLeft(growth.cd[key]) > 0) return false;
    growth.cd[key] = cdAfter(secs);
    applyGain(gain);
    return true;
  }

  /**
   * 지금 능력치로 이 활동을 하면 실제로 얼마나 오르고 얼마가 드는지 계산한다.
   * 수업: 주 능력치 등급이 높을수록 상급반(수강료↑), 지성이 높을수록 성장량↑.
   * 아르바이트: 관련 능력치가 높을수록 급여↑. 스트레스 증가는 기품이 줄여 준다.
   */
  function activityPreview(act) {
    const deltas = act.d.slice();
    let bellDelta = act.bell;
    let tier = null;
    if (act.kind === 'class') {
      for (let i = 0; i < 6; i++) deltas[i] = B.scaledGain(deltas[i], growth.intellect);
      const stat = growth[act.key];
      tier = B.grade(stat);
      bellDelta = -B.tuition(-act.bell, stat);
    } else if (act.kind === 'job') {
      bellDelta = B.jobPay(act.bell, growth[act.key]);
    }
    deltas[6] = B.stressGain(act.d[6], growth.grace);
    return { deltas, bells: bellDelta, tier };
  }
  function previewSummary(pv) {
    const order = [0, 1, 2, 3, 4, 5].filter(i => pv.deltas[i] > 0).sort((a, b) => pv.deltas[b] - pv.deltas[a]);
    const parts = order.slice(0, 2).map(i => `${STAT_NAMES[i]}+${pv.deltas[i]}`);
    const stress = pv.deltas[6];
    const stressTxt = stress >= 0 ? `스트레스+${stress}` : `스트레스${stress}`;
    if (stress < 0) parts.unshift(stressTxt); else parts.push(stressTxt);
    const bellTxt = pv.bells > 0 ? `(+${LG.fmtBell(pv.bells)}벨)` : pv.bells < 0 ? `(${LG.fmtBell(pv.bells)}벨)` : '(무료)';
    return `${parts.join(' ')} ${bellTxt}`;
  }
  /** 스케줄 선택 칸에 보여 줄 활동 이름 (수업은 현재 반 단계를 함께 표시) */
  function activityLabel(act) {
    const pv = activityPreview(act);
    const cat = KIND_LABEL[act.kind];
    return pv.tier !== null
      ? `[${cat}·${B.CLASS_TIER_NAMES[pv.tier]}] ${act.name} — ${previewSummary(pv)}`
      : `[${cat}] ${act.name} — ${previewSummary(pv)}`;
  }

  function arenaPowerNow() { return B.arenaPower(growth.stamina, growth.grace, growth.intellect, growth.stress); }
  function arenaRankNow() { return B.ARENA_RANKS[Math.min(growth.arenaRank, B.ARENA_RANKS.length - 1)]; }
  function arenaWinChanceNow() { return B.arenaWinChance(arenaPowerNow(), arenaRankNow().power); }

  function growthRank() {
    const total = growth.stamina + growth.intellect + growth.artistry + growth.charm + growth.social + growth.grace;
    if (total >= 900 && growth.grace >= 170 && growth.charm >= 170) return ['전설의 나뭇잎 여왕·왕', '모든 능력치가 빛나는 섬 최고의 전설적인 지도자!'];
    if (growth.intellect >= 110 && growth.intellect >= growth.artistry && growth.intellect >= growth.stamina) return ['섬의 대현자', '지혜와 기품으로 마을의 수수께끼를 푸는 학자!'];
    if (growth.artistry >= 110 && growth.artistry >= growth.charm) return ['숲속의 천재 예술가', '그림과 음악으로 섬 주민들을 감동시키는 예술가!'];
    if (growth.charm >= 110 || growth.social >= 120) return ['마을 최고의 인기 스타', '웃음과 매력으로 모든 주민의 사랑을 받는 아이돌!'];
    if (growth.stamina >= 110) return ['든든한 섬의 수호기사', '강인한 체력과 용기로 나뭇잎 섬을 지키는 기사!'];
    if (bells >= 8000) return ['다정한 도토리 거상', '탁월한 장사 수완으로 섬 경제를 이끄는 큰손!'];
    return ['꿈꾸는 새싹 주민', '능력치 110(숙련 등급)을 넘기면 새로운 칭호가 열려요!'];
  }

  let isIndoors = false;
  let indoorX = 5.0, indoorY = 6.2;
  // 주민의 집에 들어가 있으면 그 주민의 번호 (내 집이거나 밖이면 -1). 저장하지 않는다: 다시 불러오면 늘 밖에서 시작한다.
  let visitRoom = -1;
  let indoorBrush = 'plant';
  let hoverRoomTile = null;

  // ---- 편의 설정: 기기에 따로 저장한다 (섬의 저장과 섞이지 않는다. 규칙은 seasons.js) ----
  const SETTINGS_KEY = 'leaf_island_settings';
  function settingsRead() {
    try { return LY.parseSettings(saveStore ? saveStore.getItem(SETTINGS_KEY) : null); } catch (_) { return LY.defaultSettings(); }
  }
  let settings = settingsRead();
  // 계절 도감 · 명절 기념품 (섬의 저장에 든다)
  let seasons = LY.normalize(saved?.seasons);
  /** 함께 있는 방의 계절 (없으면 -1). 메모리에만 둔다: 방이 내 설정을 바꾸지 못한다. */
  let roomSeason = -1;
  /** 보낸 사람 → 그 사람의 계절 소식을 마지막으로 받은 때 */
  const roomSeasonAt = new Map();
  // 지금 섬에 보이는 계절: 방의 계절 → 손으로 고른 계절 → 달력의 계절
  let seasonIdx = LY.seasonFor(settings.season, LY.clampDay(LD.dayNo(Date.now(), journalTzMin())));
  netRefresh(seasonIdx);
  audio.setSeason(SEASONS[seasonIdx].id);
  audio.setMuted(settings.mute);
  audio.setLevels(LY.volume(settings.music, false), LY.volume(settings.sfx, false));
  /** 켤 때의 인사: [축제 소식, 데모 방문객 하늘의 말] — 계절마다 */
  const SEASON_HELLO = [
    ['봄 벚꽃 축제가 열렸어요! 내 집 꾸미기도 해 보세요!', '벚꽃 축제 정말 예쁘다! 같이 폭죽 볼래?'],
    ['여름 불꽃놀이 축제가 열렸어요! 내 집 꾸미기도 해 보세요!', '불꽃놀이 축제다! 같이 폭죽 볼래?'],
    ['가을 단풍 수확제가 열렸어요! 내 집 꾸미기도 해 보세요!', '단풍이 정말 곱다! 같이 폭죽 볼래?'],
    ['겨울 눈꽃 별빛 축제가 열렸어요! 내 집 꾸미기도 해 보세요!', '눈꽃 축제 정말 예쁘다! 같이 폭죽 볼래?'],
  ];
  // 내 캐릭터의 첫 말풍선도 오늘의 계절에 맞춘다 (예전에는 늘 봄 인사였다).
  player.bubble.text = ['벚꽃 축제 중인 나뭇잎 섬에 어서 와!', '불꽃 축제 중인 나뭇잎 섬에 어서 와!', '단풍이 물든 나뭇잎 섬에 어서 와!', '눈꽃이 내리는 나뭇잎 섬에 어서 와!'][seasonIdx];
  let timeIdx = 1;
  let activeTool = 0;
  let selectedFlower = 'tulip_red';
  let selectedFurn = 'bench';
  let showDemoVisitors = settings.demo;
  let fishing = null;
  let drops = [];
  let particles = [];
  let fireworks = [];
  let camX = player.x, camY = player.y, zoom = 1.12, elapsed = 0;
  // 실제로 그리는 배율 (투기장 관전 중에는 카메라 연출에 따라 달라진다)
  let viewZoom = zoom;

  // 점검용으로 꾸민 장면(?open=quest&at=...)에서는 실제 진행 상황을 덮어쓰지 않는다.
  let saveDisabled = false;
  let saveFailTold = false;
  function saveProgress() {
    if (saveDisabled || saveHold) return;
    // 같은 저장을 쓰는 다른 탭이 오늘 받은 시세 덤을 내 장부에도 옮겨 적은 뒤에 적는다 (덤을 받은 기록이 지워지지 않게).
    friendsSync();
    seasonsSync();
    try {
      // 아직 다시 자라는 중인 밭과 나무만 적어 둔다.
      const now = Date.now();
      const farm = {};
      for (const k of Object.keys(farmReadyAt)) {
        if (farmReadyAt[k] > now) farm[k] = farmReadyAt[k]; else delete farmReadyAt[k];
      }
      const treeTimers = {};
      for (const tr of trees) if (tr.kind !== 'pine' && tr.fruits === 0 && tr.readyAt > now) treeTimers[tr.id] = tr.readyAt;
      const placedFurniture = furniture
        .filter(f => f.custom)
        .map(f => ({ tx: f.tx, ty: f.ty, kind: f.kind }));
      const plantedFlowers = flowers
        .filter(f => f.custom)
        .map(f => ({ tx: f.tx, ty: f.ty, kind: f.kind }));
      localStorage.setItem('leaf_island_save_v2', JSON.stringify({
        name: player.name, shirt: player.shirt, hat: player.hat,
        bodyStyle: player.bodyStyle, facePart: player.facePart, backPart: player.backPart, scarfStyle: player.scarfStyle,
        profile, bells, inventory, ownedFurn, ownedIndoor, house, growth, farm, treeTimers,
        placedFurniture, plantedFlowers, journal, album, explore, stars, craft: craftBox, story, decor, friends, seasons,
      }));
    } catch (_) {
      // 저장하지 못한 것을 한 번은 알린다 (저장 공간이 꽉 찼거나 막혀 있을 때).
      if (!saveFailTold) {
        saveFailTold = true;
        try { showToast(LS.UI.saveFail, 6000); } catch (__) { /* 화면이 준비되기 전이면 넘어간다 */ }
      }
    }
  }

  let lastRegionId = 'village';
  const remotes = new Map();
  remotes.set('demo_hana', {
    id: 'demo_hana', name: '하늘', x: (VOX + 17.5) * TILE, y: (VOY + 14.3) * TILE, tx: (VOX + 17.5) * TILE, ty: (VOY + 14.3) * TILE,
    fx: -1, fy: -0.2, walk: 0, skin: '#ffe4cc', hair: '#48342e', shirt: '#ee7e86',
    hat: 1, bodyStyle: 1, facePart: 3, backPart: 4, scarfStyle: 2,
    bubble: { text: SEASON_HELLO[seasonIdx][1], t: 12 }, emote: { kind: 'wave', t: 8 }, simulated: true, wait: 5.5,
  });
  remotes.set('demo_minsu', {
    id: 'demo_minsu', name: '민수', x: (VOX + 13.0) * TILE, y: (VOY + 9.4) * TILE, tx: (VOX + 13.0) * TILE, ty: (VOY + 9.4) * TILE,
    fx: 0, fy: 1, walk: 0, skin: '#fcdcc0', hair: '#343038', shirt: '#66a6e8',
    hat: 0, bodyStyle: 2, facePart: 1, backPart: 3, scarfStyle: 3,
    bubble: null, emote: { kind: 'sparkle', t: 8 }, simulated: true, wait: 5,
  });

  // ---- 말풍선 차례 ----
  // 동물 주민과 데모 방문객의 말풍선은 한 번에 둘까지만 보이고, 나머지 혼잣말은 차례를 기다린다.
  // 내 채팅과 함께 노는 친구의 말은 여기에 들지 않아 늦어지거나 빠지지 않고, 내가 말을 걸어 나온 대답은 바로 보인다(자리가 없으면 혼잣말 하나를 거둔다).
  const NPC_BUBBLE_MAX = 2;
  const BUBBLE_WAIT_SECS = 20; // 이보다 오래 기다린 혼잣말은 버린다
  /** 말풍선 차례를 함께 쓰는 이들: 동물 주민 넷과 (보이는) 데모 방문객 */
  function npcSpeakers() {
    const list = villagers.slice();
    if (showDemoVisitors) for (const r of remotes.values()) if (r.simulated) list.push(r);
    return list;
  }
  function npcBubbleCount() { return npcSpeakers().reduce((n, e) => n + (e.bubble ? 1 : 0), 0); }
  /** 혼잣말: 자리가 있으면 바로, 없으면 차례를 기다린다. */
  function sayAmbient(ent, text, t) {
    if (ent.bubble) return;
    if (npcBubbleCount() < NPC_BUBBLE_MAX) { ent.bubble = { text, t, ambient: true }; ent.waitBubble = null; }
    else ent.waitBubble = { text, t, left: BUBBLE_WAIT_SECS };
  }
  /** 내가 말을 걸어 나온 대답: 기다리지 않는다. 둘이 이미 떠 있으면 가장 곧 사라질 혼잣말(없으면 가장 오래된 대답)을 거둔다. */
  function sayReply(ent, text, t) {
    ent.bubble = null; ent.waitBubble = null;
    while (npcBubbleCount() >= NPC_BUBBLE_MAX) {
      const shown = npcSpeakers().filter(e => e.bubble);
      const pool = shown.some(e => e.bubble.ambient) ? shown.filter(e => e.bubble.ambient) : shown;
      pool.reduce((a, e) => (e.bubble.t < a.bubble.t ? e : a)).bubble = null;
    }
    ent.bubble = { text, t };
  }
  /** 매 프레임: 기다리는 혼잣말의 시간을 흘리고, 자리가 나면 차례대로 띄운다. 둘을 넘겨 떠 있으면(게임을 막 켰을 때) 뒤쪽을 차례로 돌린다. */
  function bubbleTurns(dt) {
    const list = npcSpeakers();
    let shown = 0;
    for (const e of list) {
      if (!e.bubble) continue;
      if (++shown > NPC_BUBBLE_MAX) { e.waitBubble = { text: e.bubble.text, t: e.bubble.t, left: BUBBLE_WAIT_SECS }; e.bubble = null; shown--; }
    }
    for (const e of list) {
      if (!e.waitBubble) continue;
      if (e.bubble) { e.waitBubble = null; continue; }
      e.waitBubble.left -= dt;
      if (e.waitBubble.left <= 0) { e.waitBubble = null; continue; }
      if (shown < NPC_BUBBLE_MAX) { e.bubble = { text: e.waitBubble.text, t: e.waitBubble.t, ambient: true }; e.waitBubble = null; shown++; }
    }
  }
  /**
   * 말풍선 자리 잡기 (그리는 순서대로: 앞의 것이 먼저 자리를 잡는다). boxes 와 avoid 는 { l, t, r, b } 네모.
   * 먼저 놓인 말풍선이나 avoid(내 캐릭터)와 겹치면 위로 한 칸·두 칸, 발밑, 위로 세 칸 순서로 옮겨 보고,
   * 어디에도 빈자리가 없으면 가장 덜 겹치는 자리에 둔다. 돌려주는 값은 말풍선마다 세로로 옮길 거리.
   */
  function bubblePlace(boxes, avoid) {
    const placed = [];
    const over = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
    return boxes.map((box, i) => {
      const h = box.b - box.t, step = h + 6;
      const tries = [0, -step, -2 * step, (box.below ?? 110) + h, -3 * step];
      let best = 0, bestCost = Infinity;
      for (const dy of tries) {
        const at = { l: box.l, r: box.r, t: box.t + dy, b: box.b + dy };
        let cost = 0;
        for (const p of placed) cost += over(at, p);
        if (!box.own) for (const a of avoid) cost += over(at, a);
        if (cost < bestCost) { best = dy; bestCost = cost; }
        if (cost === 0) break;
      }
      placed.push({ l: box.l, r: box.r, t: box.t + best, b: box.b + best });
      return best;
    });
  }
  let bubbleRects = []; // 방금 그린 말풍선들의 자리 (점검용)

  /**
   * 손가락으로 하는 화면인가 (안내의 'Space/E' 와 키 이름을 누르는 법으로 바꿔 적는 화면).
   * 주로 쓰는 입력이 손가락이면 그렇고, 마우스면(좁은 PC 창처럼 자판이 있는 화면) 아니다. 어느 쪽인지 알 수 없는 브라우저에서는 좁은 화면이면 그렇다고 본다.
   */
  function touchUi() {
    if (typeof window.matchMedia !== 'function') return false;
    if (window.matchMedia('(pointer: coarse)').matches) return true;
    if (window.matchMedia('(pointer: fine)').matches) return false;
    return window.matchMedia('(max-width: 920px)').matches;
  }
  /** 손가락 화면에서 바꿔 적을 말: 위에서부터 차례로 바꾼다 (맨 끝은 '(V 키)' · '(Esc)' 같은 괄호 속 키 이름을 지우는 규칙). */
  const FINGER_RULES = [
    [/Space\/E ?로/g, '내 캐릭터를 톡 눌러'],
    [/Space\/E/g, '내 캐릭터를 톡'],
    [/Space를 (눌러|누르세요)/g, '내 캐릭터를 톡 $1'],
    [/Space 또는 클릭/g, '내 캐릭터를 톡'],
    [/관전 모드! C 카메라 · Space 응원 · A\/D 승부 예측 · Esc 나가기/g, '관전 모드! 아래 버튼으로 카메라 · 응원 · 승부 예측 · 나가기를 골라요'],
    [/\(Space: 결과 바로 보기\)/g, "('결과 바로 보기' 버튼으로 건너뛸 수 있어요)"],
    [/V 키로 투기장 경기를 관전해/g, "아래쪽 '투기장 관전하기' 버튼으로 경기를 관전해"],
    [/V 키나 /g, ''],
    [/버튼이나 V 키를 누르면/g, '버튼을 누르면'],
    [/Q 키로 /g, "메뉴의 '퀘스트'에서 "],
    [/1~5 키나 패드/g, '패드'],
    [/ · Esc 끝내기/g, " · '끝내기' 버튼으로 마쳐요"],
    [/수첩의 앨범\(L\)/g, '수첩의 앨범 탭'],
    [/이동: WASD\/클릭 · 행동: 내 캐릭터를 톡/g, '이동: 땅을 톡 · 행동: 내 캐릭터를 톡'],
    [/\s*\((?:[A-Z]|Esc|Space|Enter)(?:\s*[·\/]\s*(?:[A-Z]|Esc|Space|Enter))*(?: 키)?\)/g, ''],
  ];
  /** 바꿀 것이 있을 만한 글인지 먼저 가려내는 식 (매 글자마다 규칙을 다 돌리지 않으려고) */
  const FINGER_SNIFF = /Space|Esc|WASD|[A-Z1-9] ?키|\((?:[A-Z]|Enter)[)\s·\/]/;
  /** 안내 줄의 'Space/E' 와 키 이름을 손가락 화면에서는 누르는 법으로 바꿔 적는다 (자판이 없는 휴대폰에서 다음에 할 일을 알 수 있게). */
  function hintForDevice(hint, touch) {
    if (!hint || !touch) return hint;
    let out = hint;
    for (const [from, to] of FINGER_RULES) out = out.replace(from, to);
    return out;
  }

  // ---- 좁은 화면(휴대폰·좁은 창)의 접는 화면 요소: 메뉴 · 채팅 · 감정표현 ----
  // 넓은 화면(921px 이상)에서는 이 단추들이 보이지 않고 배치도 예전 그대로다.
  // 좁은 화면에서는 위쪽 버튼 12개가 '메뉴' 단추 하나로 접히고(자주 쓰는 육성·가방·수첩은 옆에 따로 둔다),
  // 채팅은 안 읽은 말 수를 보여 주는 작은 단추로, 감정표현은 단추 하나로 접힌다. 모든 기능은 두 번 안에 닿는다.
  const foldEl = (id) => (typeof document.getElementById === 'function' ? document.getElementById(id) : null);
  const mediaIs = (q) => typeof window.matchMedia === 'function' && !!window.matchMedia(q).matches;
  /** 화면 요소를 접어 두는 좁은 화면인가 */
  function compactUi() { return mediaIs('(max-width: 920px)'); }
  let chatUnread = 0;
  const foldOpen = (name) => !!document.body && document.body.classList.contains(`${name}-open`);
  function foldSet(name, btnId, open, labels) {
    if (!document.body) return;
    document.body.classList.toggle(`${name}-open`, open);
    const b = foldEl(btnId);
    if (b && typeof b.setAttribute === 'function') {
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.setAttribute('aria-label', open ? labels[1] : labels[0]);
    }
  }
  function foldUnreadShow() {
    const badge = foldEl('chatUnread'), b = foldEl('btnChatToggle');
    if (badge) { badge.textContent = chatUnread > 9 ? '9+' : String(chatUnread); badge.classList.toggle('hidden', chatUnread <= 0); }
    if (b && typeof b.setAttribute === 'function' && !foldOpen('chat')) b.setAttribute('aria-label', chatUnread > 0 ? `채팅 열기 (안 읽은 말 ${chatUnread}개)` : '채팅 열기');
  }
  /** 메뉴를 열고 닫는다. byKey = 자판으로 눌렀는가 (그러면 초점을 메뉴 안팎으로 옮긴다). */
  function foldMenu(open, byKey = false) {
    if (open === foldOpen('menu')) return;
    if (open) { foldChat(false); foldEmote(false); clearHeldKeys(); player.walkTarget = null; }
    foldSet('menu', 'btnMenu', open, ['메뉴 열기', '메뉴 닫기']);
    foldDots();
    if (byKey) {
      const to = open ? (typeof document.querySelector === 'function' ? document.querySelector('#topMenu .pill-btn') : null) : foldEl('btnMenu');
      if (to && typeof to.focus === 'function') to.focus();
    }
    placeToast();
  }
  function foldChat(open, byKey = false) {
    if (open === foldOpen('chat')) return;
    if (open) { foldMenu(false); foldEmote(false); chatUnread = 0; }
    foldSet('chat', 'btnChatToggle', open, ['채팅 열기', '채팅 닫기']);
    foldUnreadShow();
    if (open) {
      chatLogEl.scrollTop = chatLogEl.scrollHeight;
      // 자판이 있는 좁은 창에서는 바로 쓸 수 있게 입력 칸에 초점을 둔다 (휴대폰에서는 화면 자판이 불쑥 올라오지 않게 그대로 둔다).
      const inp = foldEl('chatInput');
      if ((byKey || !touchUi()) && inp && typeof inp.focus === 'function') inp.focus();
    } else if (byKey) {
      const b = foldEl('btnChatToggle');
      if (b && typeof b.focus === 'function') b.focus();
    }
  }
  function foldEmote(open) {
    if (open === foldOpen('emote')) return;
    if (open) { foldMenu(false); foldChat(false); }
    foldSet('emote', 'btnEmoteToggle', open, ['감정표현 고르기', '감정표현 닫기']);
  }
  /** 열려 있는 접힌 요소를 모두 닫는다 (창을 열 때 · 집에 드나들 때 · 관전을 시작할 때). 닫은 것이 있으면 true. */
  function foldCloseAll() {
    const any = foldOpen('menu') || foldOpen('chat') || foldOpen('emote');
    foldMenu(false); foldChat(false); foldEmote(false);
    return any;
  }
  /** 새 채팅 줄이 왔을 때: 채팅이 접혀 있으면 안 읽은 말 수를 올린다. */
  function foldChatArrived() {
    if (!compactUi() || foldOpen('chat')) return;
    chatUnread = Math.min(99, chatUnread + 1);
    foldUnreadShow();
  }
  /** 접힌 메뉴 안의 알림 점을 밖에서도 보이게 한다: 바로가기 단추는 짝 버튼의 점을 따라가고, 메뉴 단추는 나머지 버튼 가운데 하나라도 점이 있으면 켠다. */
  function foldDots() {
    if (typeof document.querySelectorAll !== 'function') return;
    const twins = new Set();
    for (const q of document.querySelectorAll('#quickRow .quick-btn')) {
      const src = foldEl(q.dataset.for);
      twins.add(q.dataset.for);
      q.classList.toggle('notify', !!src && src.classList.contains('notify'));
    }
    let dot = false;
    for (const b of document.querySelectorAll('#topMenu .pill-btn')) if (b.classList.contains('notify') && !twins.has(b.id)) dot = true;
    const m = foldEl('btnMenu');
    if (!m) return;
    m.classList.toggle('notify', dot);
    if (typeof m.setAttribute === 'function' && !foldOpen('menu')) m.setAttribute('aria-label', dot ? '메뉴 열기 (새 알림이 있어요)' : '메뉴 열기');
  }
  /** 손가락 화면인지에 따라 몸통에 표시를 달아(움직이는 법 안내가 바뀐다) 화면의 키 이름을 누르는 법으로 바꾼다. 넓어지면 접힌 것을 편다. */
  function foldDevice() {
    if (!document.body) return;
    const finger = touchUi();
    document.body.classList.toggle('finger', finger);
    if (finger) fingerizeTree(document.body);
    if (!compactUi()) { foldCloseAll(); chatUnread = 0; foldUnreadShow(); }
  }
  /** 손가락 화면: 그 요소 아래에 적힌 키 이름을 누르는 법으로 바꿔 적는다 (사람이 쓴 채팅은 건드리지 않는다). */
  function fingerizeTree(root) {
    if (!root || typeof document.createTreeWalker !== 'function') return;
    const fix = (n) => {
      const p = n.parentElement;
      if (!p || (typeof p.closest === 'function' && p.closest('.chat-log, script, style'))) return;
      const v = n.nodeValue;
      if (!v || !FINGER_SNIFF.test(v)) return;
      const w = hintForDevice(v, true);
      if (w !== v) n.nodeValue = w;
    };
    if (root.nodeType === 3) { fix(root); return; }
    if (root.nodeType !== 1) return;
    const walker = document.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) fix(n);
  }
  function foldInit() {
    const on = (id, fn) => { const el = foldEl(id); if (el && typeof el.addEventListener === 'function') el.addEventListener('click', fn); };
    // e.detail === 0 이면 자판(Enter·Space)으로 누른 것이다.
    // 손가락 · 마우스로 눌렀으면 초점을 게임으로 돌려준다 (그래야 좁은 PC 창에서 곧바로 Space 가 단추가 아니라 게임의 행동으로 간다).
    const letGo = (e) => { const b = e && e.detail !== 0 && e.target && typeof e.target.closest === 'function' ? e.target.closest('button') : null; if (b && typeof b.blur === 'function') b.blur(); };
    on('btnMenu', (e) => { foldMenu(!foldOpen('menu'), !!e && e.detail === 0); letGo(e); });
    on('menuShade', () => foldMenu(false));
    on('btnChatToggle', (e) => { const inp = foldEl('chatInput'); foldChat(!foldOpen('chat'), !!e && e.detail === 0); if (!foldOpen('chat') || (typeof document !== 'undefined' && document.activeElement !== inp)) letGo(e); });
    on('btnEmoteToggle', (e) => { foldEmote(!foldOpen('emote')); letGo(e); });
    // 메뉴 안의 버튼을 누르면 메뉴가 닫힌다 ('시간'과 '소리'는 켜고 끄는 단추라 결과가 보이게 열어 둔다).
    on('topMenu', (e) => {
      const b = e && e.target && typeof e.target.closest === 'function' ? e.target.closest('.pill-btn') : null;
      if (b && b.id !== 'btnTime' && b.id !== 'btnSound') foldMenu(false);
      if (compactUi()) letGo(e);
    });
    if (typeof document.querySelectorAll === 'function') {
      for (const q of document.querySelectorAll('#quickRow .quick-btn')) {
        if (typeof q.addEventListener === 'function') q.addEventListener('click', () => { const src = foldEl(q.dataset.for); if (src && typeof src.click === 'function') src.click(); if (typeof q.blur === 'function') q.blur(); });
      }
      for (const c of document.querySelectorAll('.chip-btn[data-emote]')) if (typeof c.addEventListener === 'function') c.addEventListener('click', () => foldEmote(false));
    }
    if (typeof window.matchMedia === 'function') {
      for (const q of ['(max-width: 920px)', '(pointer: coarse)']) {
        const m = window.matchMedia(q);
        if (m && typeof m.addEventListener === 'function') m.addEventListener('change', foldDevice);
      }
    }
    // 나중에 그려지는 글(창 · 안내 줄 · 버튼)도 손가락 화면에서는 키 이름 대신 누르는 법으로 적히게 지켜본다.
    if (typeof window.MutationObserver === 'function' && document.body) {
      new window.MutationObserver((list) => {
        if (!document.body.classList.contains('finger')) return;
        for (const m of list) {
          if (m.type === 'characterData') fingerizeTree(m.target);
          else for (const n of m.addedNodes) fingerizeTree(n);
        }
      }).observe(document.body, { subtree: true, childList: true, characterData: true });
    }
    foldDevice();
    foldUnreadShow();
    foldDots();
  }

  // UI Helpers
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  /**
   * 안내가 위쪽 버튼 줄(관전 중에는 점수판)을 가리지 않게, 그 바로 아래에 띄울 자리를 잰다.
   * 화면 너비에 따라 위쪽 요소의 높이가 달라지므로 안내를 띄울 때마다 잰다.
   */
  function placeToast() {
    const root = document.documentElement;
    if (typeof document.querySelector !== 'function' || !root || !root.style || typeof root.style.setProperty !== 'function') return;
    const watching = document.body.classList.contains('spectating');
    let bottom = 0;
    for (const sel of (watching ? ['.sp-board'] : ['.top-left', '.top-right'])) {
      const el = document.querySelector(sel);
      const r = el && typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
      if (r && r.height > 0) bottom = Math.max(bottom, r.bottom);
    }
    // 잴 수 없을 때는 마지막으로 잰 자리를 그대로 쓴다.
    if (bottom > 0) root.style.setProperty('--toast-top', `${Math.round(bottom + 8)}px`);
  }
  /** 화면 위쪽에 안내를 잠깐 띄운다. ms = 띄워 두는 시간 */
  function showToast(msg, ms = 3200) {
    // 손가락 화면에서는 'Space' 로 적힌 누르는 법을 '내 캐릭터를 톡'으로 바꿔 보여 준다.
    toastEl.textContent = hintForDevice(msg, touchUi());
    placeToast();
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), ms);
  }

  const chatLogEl = document.getElementById('chatLog');
  function addChat(sender, text, isSys = false) {
    const div = document.createElement('div');
    div.className = 'chat-entry' + (isSys ? ' sys' : '');
    // 게임이 적는 알림 줄만 손가락 화면의 말로 바꾼다 (사람이 쓴 말은 그대로 둔다).
    div.textContent = `[${sender}] ${isSys ? hintForDevice(text, touchUi()) : text}`;
    chatLogEl.appendChild(div);
    while (chatLogEl.children.length > 30) chatLogEl.removeChild(chatLogEl.firstChild);
    chatLogEl.scrollTop = chatLogEl.scrollHeight;
    foldChatArrived();
  }
  addChat('축제', SEASON_HELLO[seasonIdx][0], true);
  addChat('하늘', SEASON_HELLO[seasonIdx][1]);
  addChat('밤토리', '오늘 바람이 참 포근하네, 도토리!');

  function updateStatusHud() {
    // Count ONLY real connected players (local player + non-simulated remote players)
    let realRemoteCount = 0;
    for (const r of remotes.values()) if (!r.simulated) realRemoteCount++;
    const s = SEASONS[seasonIdx];
    document.getElementById('islandTitle').textContent = isIndoors ? (visitRoom >= 0 ? LT.DATA.villagers[visitRoom].home.label : lodgeRoom >= 0 ? `${LG.UI.lodgeName} · ${LG.DATA.rooms[lodgeRoom].name}` : '내 집 인테리어') : '나뭇잎 섬 이야기';
    document.getElementById('seasonPill').textContent = s.short;
    document.getElementById('seasonEmblem').style.background = s.badge;
    document.getElementById('onlineCount').textContent = `접속 ${1 + realRemoteCount}명`;
    document.getElementById('bellsLabel').textContent = `${bells.toLocaleString()} 벨`;
    updateCondChip();
    // 별똥별 밤의 밤 시간에는 하늘이 실제로 밤이므로, '시간' 버튼의 겉모습 시간대 대신 별똥별 밤이라고 적는다.
    document.getElementById('timeLabel').textContent = advSkyLabel() || weatherSkyLabel() || TIMES[timeIdx].label;
    const reg = regionAt(player.x, player.y);
    const rp = document.getElementById('regionPill');
    if (rp) {
      rp.textContent = reg.name;
      rp.style.background = reg.bg;
      rp.style.color = reg.fg;
      rp.style.borderColor = reg.fg;
      rp.classList.toggle('hidden', isIndoors);
    }
    document.getElementById('btnHouse').textContent = isIndoors ? (visitRoom >= 0 ? LT.UI.leave : lodgeRoom >= 0 ? LG.UI.leave : '섬으로') : '내 집';
    document.getElementById('btnHouse').classList.toggle('active', isIndoors);
    // 방 안에서는 손가락으로 방을 끌어 옮긴다: 브라우저가 그 손짓을 화면 넘기기로 가져가지 않게 한다 (섬에서는 예전 그대로).
    if (canvas.style) canvas.style.touchAction = isIndoors ? 'none' : '';
    document.getElementById('outdoorDock').classList.toggle('hidden', isIndoors);
    document.getElementById('indoorDock').classList.toggle('hidden', !isIndoors || visitRoom >= 0);
    document.querySelector('.chat-panel').classList.toggle('hidden', isIndoors);
    const side = document.getElementById('hudSide');
    if (side) side.classList.toggle('hidden', isIndoors);
    document.querySelector('.minimap-wrap').classList.toggle('hidden', isIndoors);
  }

  function renderIndoorDock() {
    decorDockRow();
    const ip = document.getElementById('indoorItemPicker');
    ip.innerHTML = '';
    const clearBtn = document.createElement('button');
    clearBtn.className = 'pill-btn small' + (indoorBrush === null ? ' active' : '');
    clearBtn.textContent = '치우기';
    clearBtn.onclick = () => { indoorBrush = null; audio.playSfx('pop'); renderIndoorDock(); };
    ip.appendChild(clearBtn);
    INDOOR_TYPES.forEach(t => {
      // 한정 가구는 가진 것만 보여 준다.
      if (t.limited && !(ownedIndoor[t.id] > 0) && indoorBrush !== t.id) return;
      const b = document.createElement('button');
      b.className = 'pill-btn small' + (indoorBrush === t.id ? ' active' : '');
      b.textContent = `${t.name}(${ownedIndoor[t.id] || 0})`;
      b.onclick = () => { indoorBrush = t.id; audio.playSfx('pop'); renderIndoorDock(); };
      ip.appendChild(b);
    });

    const tp = document.getElementById('indoorThemePicker');
    tp.innerHTML = '<span class="hint-text">벽지:</span>';
    WALLPAPERS.forEach(w => {
      const b = document.createElement('button');
      b.className = 'chip-btn';
      if (roomThemeNow().wallpaper === w.id) b.style.background = '#54b27a', b.style.color = '#fff';
      b.textContent = w.name;
      b.onclick = () => { roomThemeSet(w.id, null); audio.playSfx('place'); saveProgress(); renderIndoorDock(); };
      tp.appendChild(b);
    });
    const flLbl = document.createElement('span');
    flLbl.className = 'hint-text';
    flLbl.textContent = ' 바닥:';
    tp.appendChild(flLbl);
    FLOORS.forEach(f => {
      const b = document.createElement('button');
      b.className = 'chip-btn';
      if (roomThemeNow().floor === f.id) b.style.background = '#54b27a', b.style.color = '#fff';
      b.textContent = f.name;
      b.onclick = () => { roomThemeSet(null, f.id); audio.playSfx('place'); saveProgress(); renderIndoorDock(); };
      tp.appendChild(b);
    });
  }

  function toggleHouse() {
    foldCloseAll();
    isIndoors = !isIndoors;
    fishing = null;
    player.walkTarget = null;
    audio.setIndoors(isIndoors);
    weatherSync();
    audio.playSfx('door');
    if (isIndoors) {
      indoorX = 5.0; indoorY = 6.2; roomPan = null;
      if (lodgeRoom >= 0) {
        // 손님 숙소의 방: 내 집과 같은 가구 더미에서 꺼내 놓는다.
        renderIndoorDock();
        showToast(`${LG.UI.lodgeName} · ${LG.DATA.rooms[lodgeRoom].name}${LG.UI.enter} ${LG.UI.roomHint}`, 4200);
      } else if (visitRoom >= 0) {
        // 주민의 집: 꾸미기 도구는 나오지 않는다.
        const V = LT.DATA.villagers[visitRoom];
        showToast(`${V.home.label}에 들어왔어요! ${hintForDevice(LT.UI.homeHint, touchUi())}`, 4200);
        addChat(V.name, V.homeHello);
        storyRefresh();
      } else {
        renderIndoorDock();
        showToast('내 집에 들어왔어요! 바닥을 클릭해 인테리어를 꾸며 보세요!');
      }
    } else if (lodgeRoom >= 0) {
      // 손님 숙소에서 나오면 산장 문 앞에 선다.
      lodgeRoom = -1;
      player.x = LG.LODGE_DOOR[0] * TILE; player.y = LG.LODGE_DOOR[1] * TILE;
      showToast(LG.UI.out);
    } else if (visitRoom >= 0) {
      // 주민의 집에서 나오면 그 집 문 앞에 선다.
      const t = LT.DATA.villagers[visitRoom].home.tile;
      visitRoom = -1;
      player.x = (t[0] + 1) * TILE; player.y = (t[1] + 2.3) * TILE;
      showToast('나뭇잎 섬으로 나왔어요!');
    } else {
      player.x = (VOX + 10.0) * TILE; player.y = (VOY + 8.4) * TILE;
      showToast('나뭇잎 섬으로 나왔어요!');
    }
    updateStatusHud();
  }

  // ---- 계절: 달력대로 · 손으로 고르기 · 방의 계절 (규칙은 seasons.js, 설계는 PLAN_SEASONS.md 4) ----
  function seasonsDay() { return LY.clampDay(LD.dayNo(advNow(), journalTzMin())); }
  /** 내 섬의 계절 (방과 상관없이): 손으로 골랐으면 그 계절, 아니면 오늘 날짜의 계절 */
  function seasonOwn() { return LY.seasonFor(settings.season, seasonsDay()); }
  /** seasonIdx 가 바뀐 뒤 화면 · 음악 · 잡을 것을 맞춘다. announce 면 예전처럼 축제가 시작됐다고 알린다. */
  function seasonShow(announce) {
    const s = SEASONS[seasonIdx];
    netRefresh(seasonIdx);
    audio.setSeason(s.id);
    weatherSync();
    updateStatusHud();
    if (announce) {
      audio.playSfx('fanfare');
      showToast(`${s.name}이(가) 시작되었어요!`);
      addChat('축제', `${s.name} - ${s.desc}`, true);
    }
    refreshFestivalModalIfOpen(); refreshQuestModalIfOpen(); refreshJournalModalIfOpen(); settingsRefresh();
  }
  /** 계절을 고른다: 0 달력대로 · 1~4 손으로 고른 계절. 기기 설정에 남기고, 방에 있으면 지금처럼 모두에게 알린다. */
  function seasonPick(mode) {
    const m = Math.floor(Number(mode));
    if (!Number.isFinite(m) || m < 0 || m > LY.MODE_MAX) return;
    settings.season = m;
    settingsSave();
    seasonIdx = seasonOwn();
    // 방에 있으면 예전처럼 모두에게 알린다 (혼자일 때는 받을 사람이 없다).
    // 손님이 고르면 방의 계절이 되고, 방장이 고르면 방장의 섬 계절이 곧 방의 계절이다 (달력대로면 달력을 따라 넘어간다).
    roomSeason = mp.role === 'client' ? seasonIdx : -1;
    mp.broadcast({ type: 'season', seasonIdx });
    seasonShow(true);
    addChat(LY.UI.who, (m === 0 ? LY.UI.pickCalendar : LY.UI.pickHand) + SEASONS[seasonIdx].name, true);
  }
  /** 예전 이름 그대로: 계절 번호(0~3)를 손으로 고른다. */
  function setSeason(idx) { seasonPick(Math.floor(Number(idx)) + 1); }
  /** 방에서 온 계절 소식: 방에 있는 동안만 그 계절을 보여 준다. 내 설정은 건드리지 않는다. */
  function seasonRoom(si, who) {
    const now = Date.now();
    if (!LY.roomSeasonOk(si, roomSeasonAt.get(who) || 0, now)) return;
    roomSeasonAt.set(who, now);
    roomSeason = si;
    if (seasonIdx === si) return;
    seasonIdx = si;
    seasonShow(true);
  }
  /** 방에서 나왔다: 방의 계절을 잊고 내 섬의 계절로 돌아온다. */
  function seasonRoomLeave() {
    roomSeasonAt.clear();
    const had = roomSeason >= 0;
    roomSeason = -1;
    const own = seasonOwn();
    if (own === seasonIdx) return;
    seasonIdx = own;
    seasonShow(false);
    if (had) addChat(LY.UI.who, LY.UI.roomLeft + SEASONS[own].name, true);
  }
  /** 날씨: 날짜로만 정해진다. 별똥별 밤의 밤 시간에는 늘 맑다. */
  function weatherNow() { return LY.weather(seasonsDay(), seasonIdx, advNightOpen()); }
  /** 지금 화면에 그릴 날씨: 북쪽 설산에서는 비 오는 날에도 눈이 내린다. */
  function weatherLook() {
    const wx = weatherNow();
    return wx === LY.WX_RAIN && regionAt(player.x, player.y).id === 'north' ? LY.WX_SNOW : wx;
  }
  function weatherSync() { audio.setRain(!isIndoors && weatherLook() === LY.WX_RAIN); }
  /** 비 · 눈이 오는 날에는 위쪽의 시간 글이 '화창한 낮' 대신 날씨를 말한다 (맑은 날에는 빈 글). */
  function weatherSkyLabel() {
    const wx = weatherNow();
    if (wx !== LY.WX_RAIN && wx !== LY.WX_SNOW) return '';
    const l = TIMES[timeIdx].label;
    return l.slice(0, l.indexOf(' · ') + 3) + (wx === LY.WX_RAIN ? '비 오는 ' : '눈 오는 ') + l.slice(l.lastIndexOf(' ') + 1);
  }
  /** 기기가 움직임을 줄이기를 바라는가 */
  const deviceReduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  /** 움직임을 줄일 것인가 (설정: 기기 설정대로 · 줄이기 · 그대로) */
  function motionLow() { return LY.motionReduced(settings.motion, deviceReduceMotion); }
  function textMul() { return LY.textScale(settings.text) / 100; }
  function settingsSave() {
    if (saveDisabled) return;
    try { if (saveStore) saveStore.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (_) { /* 적지 못해도 이번에는 그대로 쓴다 */ }
  }
  /** 설정을 화면 · 소리에 바로 적용한다. */
  function settingsApply() {
    audio.setMuted(settings.mute);
    audio.setLevels(LY.volume(settings.music, false), LY.volume(settings.sfx, false));
    showDemoVisitors = settings.demo;
    const root = document.documentElement;
    if (root && root.style && typeof root.style.setProperty === 'function') root.style.setProperty('--text-scale', String(textMul()));
    if (document.body && document.body.classList) {
      document.body.classList.toggle('text-big', settings.text === 1);
      document.body.classList.toggle('text-huge', settings.text === 2);
    }
    const sb = document.getElementById('btnSound');
    if (sb) { sb.textContent = settings.mute ? '소리 OFF' : '소리 ON'; sb.classList.toggle('active', !settings.mute); }
    const chk = document.getElementById('chkDemoVisitors');
    if (chk) chk.checked = settings.demo;
    weatherSync();
  }
  /** 같은 저장을 쓰는 다른 탭이 받은 기념품 · 도감 보상을 내 쪽에도 옮겨 적는다 (두 번 받지 못하게). */
  function seasonsSync() {
    if (saveDisabled) return;
    try {
      const raw = JSON.parse(localStorage.getItem('leaf_island_save_v2') || 'null');
      if (raw && typeof raw === 'object' && raw.seasons) LY.merge(seasons, LY.normalize(raw.seasons));
    } catch (_) { /* 읽지 못하면 내 것 그대로 */ }
  }
  /** 수집품이 가방에 들어왔다: 계절 도감의 것이면 적고, 다 채운 보상을 준다. 알림 끝에 붙일 글을 돌려준다. */
  function seasonsDiscover(name) {
    const i = LY.speciesIndex(name);
    if (i < 0) return '';
    seasonsSync();
    const res = LY.discover(seasons, i);
    if (res.bells > 0) bells += res.bells;
    if (res.stamps > 0) journal.stamps = LD.addStamps(journal.stamps, res.stamps);
    if (res.sets.length || res.all) { audio.playSfx('fanfare'); addChat(LY.UI.who, LY.discoverNote(res).replace(/^ · /, ''), true); updateStatusHud(); }
    return LY.discoverNote(res);
  }
  /** 기기에 적어 둔 '그 명절의 벨을 받은 해' */
  function seasonsDeviceGifts() { return LY.normalizeDeviceGifts(saveDeviceRead().gifts); }
  /** 수첩의 「기념품 받기」: 그 명절의 기념품을 받는다 (그날부터 엿새 뒤까지, 해마다 한 번). 저장과 기기에 곧바로 적는다. */
  function seasonsClaim(h) {
    if (saveDisabled || saveHold || saveNotice) return false;
    const day = seasonsDay();
    seasonsSync(); // 다른 탭이 방금 받았으면 여기서는 받지 못한다
    const dev = seasonsDeviceGifts();
    const res = LY.claimGift(seasons, day, h, dev[h]);
    if (!res.ok) { refreshJournalModalIfOpen(); return false; }
    if (res.bells > 0) {
      bells += res.bells; dev[h] = res.year;
      try { const d = saveDeviceRead(); d.gifts = dev; saveStore.setItem(SAVE_DEVICE_KEY, JSON.stringify(d)); } catch (_) { /* 적지 못해도 저장에는 남는다 */ }
    }
    const text = LY.giftText(h, res);
    addChat(LY.UI.who, text, true);
    showToast(text, 6000);
    audio.playSfx('fanfare');
    updateStatusHud();
    saveProgress();
    refreshJournalModalIfOpen();
    return true;
  }
  // ---- 설정 창 (소리 · 글자 크기 · 움직임 · 계절 · 데모 방문객). 기기에 따로 저장한다. ----
  function settingsModalOpen() { const m = document.getElementById('modalSettings'); return !!m && !m.classList.contains('hidden'); }
  function openSettings() { audio.playSfx('pop'); openModal('modalSettings'); }
  function settingsRefresh() { if (settingsModalOpen()) renderSettingsModal(); }
  function renderSettingsModal() {
    const U = LY.UI;
    setText(arenaEl('settingsTitle'), U.setHead);
    const pills = (key, names, cur) => names.map((n, i) =>
      `<button class="pill-btn set-pill${cur === i ? ' active' : ''}" data-set="${key}" data-v="${i}" aria-pressed="${cur === i}">${esc(n)}</button>`).join('');
    const vol = (key, label, v) => `<div class="set-row"><span class="set-label">${esc(label)}</span><span class="set-ctl">`
      + `<button class="pill-btn set-step" data-set="${key}" data-d="-1" aria-label="${esc(label)} −"${v <= 0 ? ' disabled' : ''}>−</button>`
      + `<span class="set-bar" role="img" aria-label="${v} / ${LY.VOL_MAX}"><i style="width:${v * 100 / LY.VOL_MAX}%"></i></span><b class="set-num">${v}</b>`
      + `<button class="pill-btn set-step" data-set="${key}" data-d="1" aria-label="${esc(label)} +"${v >= LY.VOL_MAX ? ' disabled' : ''}>+</button></span></div>`;
    const html = `<div class="set-row"><span class="set-label">${esc(settings.mute ? U.setMuteOn : U.setMuteOff)}</span><span class="set-ctl">`
      + `<button class="pill-btn set-pill${settings.mute ? ' active' : ''}" data-set="mute" aria-pressed="${settings.mute}">${esc(U.setMute)}</button></span></div>`
      + vol('music', U.setMusic, settings.music) + vol('sfx', U.setSfx, settings.sfx)
      + `<div class="set-row"><span class="set-label">${esc(U.setText)}</span><span class="set-ctl">${pills('text', U.setTextNames, settings.text)}</span></div>`
      + `<div class="small-note">${esc(U.setTextNote)}</div>`
      + `<div class="set-row"><span class="set-label">${esc(U.setMotion)}</span><span class="set-ctl">${pills('motion', U.setMotionNames, settings.motion)}</span></div>`
      + `<div class="small-note">${esc(U.setMotionNote)}</div>`
      + `<div class="set-row"><span class="set-label">${esc(U.setSeason)}</span><span class="set-ctl">${pills('season', [U.modeCalendar].concat(SEASONS.map(x => x.name)), settings.season)}</span></div>`
      + `<div class="small-note" id="settingsSeasonLine">${esc(LY.modeLine(settings.season, seasonsDay(), seasonIdx, roomSeason >= 0))}</div>`
      + `<div class="small-note">${esc(U.modeNote)}</div>`
      + `<div class="set-row"><span class="set-label">${esc(U.setDemo)}</span><span class="set-ctl">`
      + `<button class="pill-btn set-pill${settings.demo ? ' active' : ''}" data-set="demo" aria-pressed="${settings.demo}">${esc(settings.demo ? '켜짐' : '꺼짐')}</button></span></div>`
      + `<div class="small-note">${esc(U.setSaved)}</div>`;
    setHtml(arenaEl('settingsBody'), html);
  }
  function settingsClick(e) {
    const b = e.target && e.target.closest ? e.target.closest('[data-set]') : null;
    if (!b || b.disabled) return;
    const key = b.dataset.set, v = Number(b.dataset.v), d = Number(b.dataset.d);
    if (key === 'season') { if (v !== settings.season) seasonPick(v); renderSettingsModal(); return; }
    if (key === 'mute') settings.mute = !settings.mute;
    else if (key === 'music' || key === 'sfx') settings[key] = Math.max(0, Math.min(LY.VOL_MAX, settings[key] + (d < 0 ? -1 : 1)));
    else if (key === 'text' && v >= 0 && v < LY.TEXT_SIZES) settings.text = v;
    else if (key === 'motion' && v >= 0 && v < LY.MOTION_MODES) settings.motion = v;
    else if (key === 'demo') settings.demo = !settings.demo;
    else return;
    settingsSave();
    settingsApply();
    audio.playSfx('pop');
    updateStatusHud();
    renderSettingsModal();
  }
  let seasonsClock = 0, seasonsWx = -1;
  // 이번에 켠 동안 이미 알린 것 (저장에는 적지 않는다: 안내만으로 저장이 바뀌지 않게)
  let seasonsHolDay = 0, seasonsGiftDay = 0, seasonsWxTold = -1;
  // 배치 7 전의 저장(계절 칸이 없다)을 이 기기에서 처음 열었으면, 계절이 달력을 따른다고 한 번 알려 준다.
  // (첫 저장부터는 계절 칸이 생기므로 다시 나오지 않는다. 다른 알림을 가리지 않게 켜고 몇 초 뒤, 알림이 비었을 때 띄운다.)
  let seasonsIntroDue = !!saved && !(saved.seasons && typeof saved.seasons === 'object');
  let seasonsIntroWait = 6;
  /** 1초에 한 번: 달력이 넘어갔는지, 알릴 소식이 있는지 본다. 저장은 건드리지 않는다. */
  function seasonsTick(dt) {
    seasonsClock -= dt;
    if (seasonsClock > 0) return;
    seasonsClock = 1;
    const day = seasonsDay();
    // 방이 이미 끝났는데 방의 계절이 남아 있으면 내 섬의 계절로 돌아온다.
    if (roomSeason >= 0 && mp.role === 'solo') seasonRoomLeave();
    // 달력의 계절이 넘어갔다 (방의 계절을 따르는 중이 아닐 때)
    if (roomSeason < 0 && seasonOwn() !== seasonIdx) {
      seasonIdx = seasonOwn();
      seasonShow(false);
      const text = LY.UI.turned + SEASONS[seasonIdx].name;
      addChat(LY.UI.who, text, true); showToast(text, 5200);
      if (mp.role === 'host') mp.broadcast({ type: 'season', seasonIdx });
    }
    const wx = weatherLook();
    if (wx !== seasonsWx) { seasonsWx = wx; weatherSync(); updateStatusHud(); }
    if (saveDisabled) return;
    if (seasonsIntroDue && --seasonsIntroWait <= 0 && toastEl.classList.contains('hidden') && !isModalOpen()) {
      seasonsIntroDue = false;
      const text = `${LY.UI.intro} ${LY.UI.introNow}${SEASONS[seasonIdx].name}`;
      addChat(LY.UI.who, text, true); showToast(text, 8000);
    }
    if (LY.clockOk(seasons, day)) LY.touchDay(seasons, day);
    if (seasonsHolDay !== day) {
      seasonsHolDay = day;
      const hol = LY.holidayNotice(day);
      if (hol) addChat(LY.UI.who, hol, true);
    }
    const sky = weatherNow();
    if (sky !== seasonsWxTold) {
      seasonsWxTold = sky;
      const note = LY.weatherNotice(sky);
      if (note) addChat(LY.UI.who, note, true);
    }
    if (seasonsGiftDay !== day) {
      const note = LY.giftNotice(seasons, day);
      if (note) { seasonsGiftDay = day; addChat(LY.UI.who, note, true); showToast(note, 7000); }
    }
  }

  function spawnFirework(x, y, color) {
    fireworks.push({ x, y, age: 0, maxAge: 1.45, color });
  }

  /** 광장 하늘에 축제 폭죽 세 발. note = 안내 끝에 붙일 말 (축제 도장판 진행) */
  function launchFireworks(note = '') {
    if (isIndoors) toggleHouse();
    const palette = ['#ff7298', '#ffdc52', '#66e0ff', '#c090ff', '#80f6a8'];
    for (let i = 0; i < 3; i++) {
      const fx = (VOX + 11 + i * 2.4 + (Math.random() - 0.5)) * TILE;
      const fy = (VOY + 8.5 + Math.random() * 3.5) * TILE;
      const color = palette[Math.floor(Math.random() * palette.length)];
      spawnFirework(fx, fy, color);
      mp.broadcast({ type: 'firework', x: fx, y: fy, color });
    }
    audio.playSfx('firework');
    player.emote = { kind: 'joy', t: 4 };
    showToast('팡팡! 광장 하늘에 축제 불꽃이 터졌어요!' + note);
  }

  function myAppearanceMsg(type) {
    return {
      type, id: localId, name: player.name, x: player.x, y: player.y, fx: player.fx, fy: player.fy,
      shirt: player.shirt, hat: player.hat, bodyStyle: player.bodyStyle,
      facePart: player.facePart, backPart: player.backPart, scarfStyle: player.scarfStyle,
    };
  }

  // Multiplayer
  const mpStatusEl = document.getElementById('mpStatus');
  const mp = new window.LeafMultiplayer(
    localId,
    (msg) => {
      if (!msg || typeof msg !== 'object') return;   // 소식이 아닌 것은 버린다
      if (msg.type === 'peer_connected' || msg.type === 'connected_to_host') {
        mp.broadcast(myAppearanceMsg('hello'));
        return;
      }
      if (msg.type === 'hello') {
        if (!msg.id || msg.id === localId) return;
        const isNew = !remotes.has(msg.id);
        const rx = Number.isFinite(Number(msg.x)) ? Math.max(0, Math.min(MAP_W * TILE, Number(msg.x))) : (VOX + 13) * TILE;
        const ry = Number.isFinite(Number(msg.y)) ? Math.max(0, Math.min(MAP_H * TILE, Number(msg.y))) : (VOY + 12.6) * TILE;
        const rname = sanitizeName(msg.name, '친구', 16);
        remotes.set(msg.id, {
          id: msg.id, name: rname, x: rx, y: ry, tx: rx, ty: ry,
          fx: 0, fy: 1, walk: 0, skin: '#ffe0c4', hair: '#563a2a',
          shirt: typeof msg.shirt === 'string' ? msg.shirt : '#4caf84',
          hat: clampPartIdx(msg.hat, PART_HAT.length),
          bodyStyle: clampPartIdx(msg.bodyStyle, PART_BODY.length),
          facePart: clampPartIdx(msg.facePart, PART_FACE.length),
          backPart: clampPartIdx(msg.backPart, PART_BACK.length),
          scarfStyle: clampPartIdx(msg.scarfStyle, PART_SCARF.length),
          bubble: { text: '안녕! 놀러 왔어~', t: 6 }, emote: { kind: 'wave', t: 5 },
          simulated: false, lastSeen: performance.now(), away: false,
        });
        if (isNew) {
          audio.playSfx('door');
          addChat('방문', `${rname} 님이 나뭇잎 섬에 도착했어요!`, true);
          showToast(`${rname} 님이 섬에 놀러 왔어요!`);
          mp.broadcast(myAppearanceMsg('hello'));
          // 방장은 새 손님에게 이 방(내 섬)의 계절을 한 번 알려 준다 (기존 season 소식 그대로).
          if (mp.role === 'host') mp.broadcast({ type: 'season', seasonIdx });
        }
        updateStatusHud();
      } else if (msg.type === 'move' || msg.type === 'heartbeat') {
        if (!msg.id || msg.id === localId) return;
        const nowMs = performance.now();
        const r = remotes.get(msg.id);
        const mx = Number.isFinite(Number(msg.x)) ? Math.max(0, Math.min(MAP_W * TILE, Number(msg.x))) : null;
        const my = Number.isFinite(Number(msg.y)) ? Math.max(0, Math.min(MAP_H * TILE, Number(msg.y))) : null;
        const mfx = Number.isFinite(Number(msg.fx)) ? Math.max(-1, Math.min(1, Number(msg.fx))) : 0;
        const mfy = Number.isFinite(Number(msg.fy)) ? Math.max(-1, Math.min(1, Number(msg.fy))) : 1;
        if (r) {
          r.lastSeen = nowMs;
          // 살아 있다는 신호(heartbeat)에 실린 자리 비움 표시: 화면을 가린 친구는 한동안 그대로 둔다.
          if (msg.type === 'heartbeat' && msg.hb) {
            const away = msg.away === true;
            if (away && !r.away) addChat(LF.UI.who, `${r.name}${LF.UI.away}`, true);
            r.away = away;
          } else r.away = false;
          if (mx !== null && my !== null) { r.tx = mx; r.ty = my; r.fx = mfx; r.fy = mfy; }
          if (typeof msg.name === 'string' && msg.name.trim()) r.name = sanitizeName(msg.name, r.name, 16);
          if (msg.hat !== undefined) r.hat = clampPartIdx(msg.hat, PART_HAT.length);
          if (msg.bodyStyle !== undefined) r.bodyStyle = clampPartIdx(msg.bodyStyle, PART_BODY.length);
          if (msg.facePart !== undefined) r.facePart = clampPartIdx(msg.facePart, PART_FACE.length);
          if (msg.backPart !== undefined) r.backPart = clampPartIdx(msg.backPart, PART_BACK.length);
          if (msg.scarfStyle !== undefined) r.scarfStyle = clampPartIdx(msg.scarfStyle, PART_SCARF.length);
        } else {
          const sx = mx !== null ? mx : (VOX + 13) * TILE;
          const sy = my !== null ? my : (VOY + 12.6) * TILE;
          remotes.set(msg.id, {
            id: msg.id, name: sanitizeName(msg.name, '친구', 16), x: sx, y: sy,
            tx: sx, ty: sy, fx: mfx, fy: mfy,
            walk: 0, skin: '#ffe0c4', hair: '#563a2a', shirt: typeof msg.shirt === 'string' ? msg.shirt : '#68a8e8',
            hat: clampPartIdx(msg.hat, PART_HAT.length),
            bodyStyle: clampPartIdx(msg.bodyStyle, PART_BODY.length),
            facePart: clampPartIdx(msg.facePart, PART_FACE.length),
            backPart: clampPartIdx(msg.backPart, PART_BACK.length),
            scarfStyle: clampPartIdx(msg.scarfStyle, PART_SCARF.length),
            bubble: null, emote: null, simulated: false, lastSeen: nowMs,
          });
          updateStatusHud();
        }
      } else if (msg.type === 'disconnected') {
        // 방장이 나갔다 · 닫았다 · 끊겼다: 한 번의 안내와 함께 내 섬 그대로 혼자 모드로 돌아온다 (저장된 것은 바꾸지 않는다).
        roomEnded(ROOM_TEXT.hostLeft);
      } else if (msg.type === 'chat') {
        if (typeof msg.text !== 'string' || !msg.text.trim()) return;
        audio.playSfx('chat');
        const r = remotes.get(msg.id);
        if (r) r.bubble = { text: msg.text, t: 7 };
        addChat(sanitizeName(msg.name, '친구', 16), msg.text);
      } else if (msg.type === 'emote') {
        if (!['wave', 'heart', 'joy', 'music', 'sparkle'].includes(msg.emote)) return;
        const r = remotes.get(msg.id);
        if (r) r.emote = { kind: msg.emote, t: 4.5 };
        audio.playSfx(`emote_${msg.emote}`);
        if (msg.emote === 'sparkle') advOnRemoteSparkle(r);
      } else if (msg.type === 'flower') {
        const tx = Math.floor(Number(msg.tx)), ty = Math.floor(Number(msg.ty));
        if (Number.isFinite(tx) && Number.isFinite(ty) && tx >= 0 && ty >= 0 && tx < MAP_W && ty < MAP_H && VALID_FLOWER_IDS.has(msg.kind) && tileAt(tx, ty) === TILES.GRASS && !flowers.some(f => f.tx === tx && f.ty === ty)) {
          flowers.push({ tx, ty, kind: msg.kind, watered: true, dry: B.FLOWER_DRY_SECS, net: true });
        }
      } else if (msg.type === 'furniture') {
        const tx = Math.floor(Number(msg.tx)), ty = Math.floor(Number(msg.ty));
        if (Number.isFinite(tx) && Number.isFinite(ty) && tx >= 0 && ty >= 0 && tx < MAP_W && ty < MAP_H && VALID_FURN_IDS.has(msg.kind) && canPlaceOutdoorFurnTile(tileAt(tx, ty)) && !isOutdoorTileOccupied(tx, ty)) {
          furniture.push({ tx, ty, kind: msg.kind, net: true });
        }
      } else if (msg.type === 'season') {
        // 방의 계절: 방에 있는 동안만 보인다. 내 설정은 바뀌지 않는다 (seasonRoom 이 0~3 의 정수인지와 잦기를 본다).
        seasonRoom(msg.seasonIdx, String(msg.senderId || msg.id || ''));
      } else if (msg.type === 'firework') {
        const fx = Number(msg.x), fy = Number(msg.y);
        if (Number.isFinite(fx) && Number.isFinite(fy) && fx >= 0 && fy >= 0 && fx <= MAP_W * TILE && fy <= MAP_H * TILE) {
          spawnFirework(fx, fy, typeof msg.color === 'string' && msg.color ? msg.color : '#ffdc52');
          audio.playSfx('firework');
        }
      } else if (msg.type === 'duel') {
        arenaOnRemoteDuel(msg);
      } else if (msg.type === 'music' || msg.type === 'music_show' || msg.type === 'music_done') {
        musicOnRemote(msg);
      } else if (msg.type === 'card') {
        friendsOnCard(msg);
      } else if (msg.type === 'praise') {
        friendsOnPraise(msg);
      } else if (msg.type === 'leave') {
        remotes.delete(msg.id);
        updateStatusHud();
        if (friendsModalOpen()) friendsRender();
      }
    },
    (status) => { mpStatusEl.textContent = status; showToast(status); multiRefresh(); }
  );
  mp.nameOf = () => player.name;

  // 방이 끝났을 때의 안내 (글은 friends.js 에 있다)
  const ROOM_TEXT = LF.UI;
  /** 함께 놀던 방이 끝났다: 친구 캐릭터와 친구가 놓아 준 장식을 치우고 한 번만 알린다. 내 저장은 건드리지 않는다. */
  function roomEnded(text) {
    for (const [rid, r] of Array.from(remotes.entries())) if (!r.simulated) remotes.delete(rid);
    for (let k = furniture.length - 1; k >= 0; k--) if (furniture[k].net) furniture.splice(k, 1);
    for (let k = flowers.length - 1; k >= 0; k--) if (flowers[k].net) flowers.splice(k, 1);
    mpStatusEl.textContent = text;
    const box = document.getElementById('inviteBox');
    if (box) box.classList.add('hidden');
    const copy = document.getElementById('btnCopyLink');
    if (copy) copy.classList.add('hidden');
    showToast(text, 6500);
    addChat(LF.UI.who, text, true);
    updateStatusHud();
    friendsRoomEnded();
    seasonRoomLeave();
    multiRefresh();
  }
  /** 멀티 창의 나가기 버튼: 방에 있을 때만 보인다. */
  function multiRefresh() {
    const b = document.getElementById('btnLeaveIsland');
    if (!b) return;
    const inRoom = mp.role !== 'solo';
    b.classList.toggle('hidden', !inRoom);
    b.textContent = mp.role === 'host' ? ROOM_TEXT.leaveHost : ROOM_TEXT.leaveGuest;
    if (friendsModalOpen()) friendsRender();
  }
  function leaveRoom() {
    const was = mp.leave();
    if (was === 'solo') return;
    audio.playSfx('door');
    roomEnded(was === 'host' ? ROOM_TEXT.hostClosed : ROOM_TEXT.guestLeft);
  }

  setTimeout(() => {
    mp.broadcast(myAppearanceMsg('hello'));
    const inviteCode = new URLSearchParams(window.location.search).get('island');
    if (inviteCode) {
      document.getElementById('joinCodeInput').value = inviteCode;
      mp.joinIsland(inviteCode);
    }
  }, 500);

  // Collision & Helpers (strict water margin + full path check so NPCs NEVER walk on water!)
  function tileAt(tx, ty) { return (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) ? TILES.OCEAN : map[ty][tx]; }
  function isWaterTile(t) { return t === TILES.OCEAN || t === TILES.RIVER; }
  function isBlocked(px, py) {
    const t = tileAt(Math.floor(px / TILE), Math.floor(py / TILE));
    if (!isWalkableTile(t)) return true;
    const m = (t === TILES.BRIDGE || t === TILES.PIER) ? 4 : 10;
    for (const [ox, oy] of [[-m, 0], [m, 0], [0, -m], [0, m]]) {
      if (isWaterTile(tileAt(Math.floor((px + ox) / TILE), Math.floor((py + oy) / TILE)))) return true;
    }
    for (const c of cottages) if (Math.abs(px - (c.tx + 1) * TILE) < TILE * 1.15 && Math.abs(py - (c.ty + 1) * TILE) < TILE * 0.78) return true;
    for (const tr of trees) if (Math.hypot(px - (tr.tx + 0.5) * TILE, py - (tr.ty + 0.65) * TILE) < 16) return true;
    for (const f of furniture) if (f.kind !== 'picnic' && f.kind !== 'arch' && Math.hypot(px - (f.tx + 0.5) * TILE, py - (f.ty + 0.55) * TILE) < 15) return true;
    // 농장지기와 의뢰 게시판
    if (Math.hypot(px - keeper.x, py - keeper.y) < 14 || Math.hypot(px - BOARD_X, py - BOARD_Y) < 15) return true;
    // 축제 무대 위의 축제지기
    if (Math.hypot(px - host.x, py - host.y) < 14) return true;
    // 남쪽 섬마을 음악당의 악사 소라
    if (Math.hypot(px - musician.x, py - musician.y) < 14) return true;
    // 북쪽 설산 나뭇잎 박물관의 박물관지기 솔
    if (Math.hypot(px - sol.x, py - sol.y) < 14) return true;
    // 온천 손님 산장의 산장지기 다래
    if (Math.hypot(px - darae.x, py - darae.y) < 14) return true;
    // 오늘 와 있는 떠돌이 방문객
    if (storyVis >= 0 && Math.hypot(px - LT.DATA.visitSpot[0] * TILE, py - LT.DATA.visitSpot[1] * TILE) < 14
      && Math.hypot(player.x - LT.DATA.visitSpot[0] * TILE, player.y - LT.DATA.visitSpot[1] * TILE) >= 14) return true;
    return false;
  }
  function isPathClear(x0, y0, x1, y1) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(dist / 14));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (isBlocked(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return false;
    }
    return true;
  }
  /** 수집품을 가방에 넣는다. 도감에 처음 적힌 물건이면 그 행동의 안내 끝에 붙일 말을 돌려준다 (아니면 빈 글). */
  function addItem(name, price) {
    // 값이 같은 줄에만 보탠다. 예전 값으로 남아 있는 줄(값이 내리기 전에 낚아 둔 물고기)이 있으면 그 앞에 새 줄을 만든다.
    const ex = inventory.find(i => i.name === name && i.price === price);
    if (ex) ex.count++;
    else {
      const at = inventory.findIndex(i => i.name === name);
      if (at >= 0) inventory.splice(at, 0, { name, count: 1, price }); else inventory.push({ name, count: 1, price });
    }
    const note = journalDiscover(name) + seasonsDiscover(name);
    storyGuide(2);
    saveProgress();
    return note;
  }
  function spawnParticles(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) particles.push({ x: x + (Math.random() - 0.5) * 14, y: y + (Math.random() - 0.5) * 10, vx: (Math.random() - 0.5) * 60, vy: -15 - Math.random() * 35, life: 0.9, maxLife: 0.9, color });
  }

  // ---- 섬 활동: 육성으로 올린 능력치가 성과에 반영된다 (공식은 balance.js) ----

  /** 그 자리가 물이면 낚시터 번호(0 강·호수, 1 마을 앞바다, 2 남쪽 다도해), 아니면 null */
  function fishSpotAt(x, y) {
    const t = tileAt(Math.floor(x / TILE), Math.floor(y / TILE));
    if (t === TILES.RIVER) return 0;
    if (t === TILES.OCEAN) return regionAt(x, y).id === 'south' ? 2 : 1;
    return null;
  }

  /** 입질이 온 물고기를 낚아 올린다. 어종은 낚시터별 표에서 감성(행운)에 따라 뽑힌다. */
  function landFish(f) {
    const weights = B.fishWeights(f.spot, growth.artistry, growth.stress);
    // 한 낚시터에서 오래 헛걸음하면 아직 없는 어종이 나온다 (도감의 불운 구제).
    // 계절 물고기: 낚아 올릴 때 한 번 더 굴려 그 계절 · 그 낚시터의 것이 대신 낚인다 (그 번은 도감의 헛걸음 수를 건드리지 않는다).
    const seasonal = LY.fishRoll(seasonIdx, f.spot, weatherNow() !== LY.WX_CLEAR, Math.random());
    const fish = seasonal >= 0 ? LY.DATA.species[seasonal] : B.FISH[f.spot][journalMercyPick(LC.fishGroup(f.spot), weights, Math.random())];
    const found = addItem(fish.name, fish.price);
    if (fish.rarity >= 3) storyEvent(LT.EV.LEGEND);
    const gain = practice(0);
    const rare = fish.rarity >= 2;
    audio.playSfx(rare ? 'fanfare' : 'pickup');
    player.emote = { kind: rare ? 'sparkle' : 'joy', t: 3 };
    spawnParticles(f.bx, f.by, '#a8e8ff', 12);
    const sell = B.sellPrice(fish.price, growth.intellect);
    let msg = `[${B.RARITY_NAMES[fish.rarity]}] '${fish.name}'을(를) 낚았어요! (판매가 ${LG.fmtBell(sell)}벨)`;
    if (gain) msg += ` · ${gainText(gain)}`;
    msg += festRecord(FS.EV.FISH, 1);
    msg += found + journalEvent(LD.TASK.FISH, 1);
    if (f.spot === 2) msg += journalEvent(LD.TASK.SOUTH_FISH, 1);
    showToast(msg);
    if (rare) addChat('낚시', `${player.name} 님이 [${B.RARITY_NAMES[fish.rarity]}] ${fish.name}을(를) 낚았습니다!`, true);
    saveProgress();
  }

  /** 주민과 대화: 사교가 높을수록 우정이 빨리 쌓이고, 매력이 높을수록 선물을 자주 받는다. */
  function talkToVillager(idx) {
    const v = villagers[idx];
    // 지금 상황(우정 · 계절 · 시간 · 최근 일)에 맞는 말을 고른다. 같은 말을 잇달아 하지 않는다.
    const line = storyLine(idx);
    sayReply(v, line, 6.5);
    audio.playSfx('chat');
    addChat(v.name, line);
    storyGuide(1);
    // 같은 주민과는 25초에 한 번만 우정이 오른다.
    const wait = cdLeft(growth.cd.talk[idx]);
    if (wait > 0) {
      showToast(`${v.name}와(과) 수다를 떨었어요. (우정은 ${Math.ceil(wait)}초 뒤에 다시 올라요)`);
      saveProgress(); // 방금 들은 말(알게 된 취향 · 들은 소식)이 남도록
      return line;
    }
    growth.cd.talk[idx] = cdAfter(B.TALK_COOLDOWN_SECS);
    recordIslandAction();
    v.emote = { kind: 'heart', t: 4 };
    const maxPoints = B.FRIEND_POINTS_PER_HEART * B.FRIEND_MAX_HEARTS;
    const oldPoints = growth.friendship[idx];
    const before = B.friendshipHearts(oldPoints);
    growth.friendship[idx] = Math.min(maxPoints, oldPoints + B.friendshipGain(growth.social));
    const gained = growth.friendship[idx] - oldPoints;
    const hearts = B.friendshipHearts(growth.friendship[idx]);
    const newHeart = hearts > before;
    applyGain(B.GAIN_TALK);
    if (newHeart) applyGain(B.GAIN_NEW_HEART);
    let gift = 0;
    if (Math.random() < B.giftChance(growth.charm, hearts)) {
      gift = B.giftBells(growth.charm, hearts);
      bells += gift;
    }
    const bestFriend = newHeart && hearts >= B.FRIEND_MAX_HEARTS;
    if (bestFriend) {
      bells += B.BEST_FRIEND_BONUS;
      addTrophy(`${v.name}의 단짝 친구`);
      pushDiary(`${v.name}와(과) 단짝 친구가 되었어요! (우정 하트 5개 · 축하금 +${LG.fmtBell(B.BEST_FRIEND_BONUS)}벨)`);
    }
    const heartsTxt = heartText(hearts);
    let msg;
    if (bestFriend) msg = `${v.name}와(과) 단짝 친구가 되었어요! ${heartsTxt} 축하금 +${LG.fmtBell(B.BEST_FRIEND_BONUS)}벨 & 트로피!`;
    else if (newHeart) msg = `${v.name}와(과)의 우정 하트가 늘었어요! ${heartsTxt} (${gainText(B.GAIN_NEW_HEART)})`;
    else if (gained > 0) msg = `${v.name}와(과) 이야기했어요! 우정 +${gained} ${heartsTxt}`;
    else msg = `단짝 ${v.name}와(과) 즐겁게 이야기했어요! ${heartsTxt}`;
    if (gift > 0) { msg += ` · 선물로 ${LG.fmtBell(gift)}벨을 받았어요!`; audio.playSfx('coin'); }
    if (bestFriend) audio.playSfx('fanfare');
    msg += festRecord(FS.EV.TALK, 1);
    msg += journalEvent(LD.TASK.TALK, 1);
    showToast(msg);
    saveProgress(); updateStatusHud();
    return line;
  }

  /** 나무 흔들기: 체력이 높으면 덤으로 열매가 더 떨어진다. 열매는 90초 뒤에 다시 열린다. */
  function shakeTree(tr) {
    const tx = (tr.tx + 0.5) * TILE, ty = (tr.ty + 0.7) * TILE;
    tr.shake = 0.55;
    audio.playSfx('pop');
    spawnParticles(tx, ty - 28, '#68c65c', 10);
    if (tr.fruits <= 0) {
      // 소나무에서는 60초에 한 번 나무토막 하나를 줍는다 (제작 재료).
      const wood = tr.kind === 'pine' ? advShakePine() : null;
      showToast(wood || (tr.kind === 'pine' ? '솔잎이 살랑 흔들렸어요.' : '열매가 아직 자라는 중이에요. 나뭇잎만 살랑 흔들렸어요.'));
      return;
    }
    const count = tr.fruits;
    tr.fruits = 0;
    tr.readyAt = cdAfter(B.TREE_REGROW_SECS);
    const bonus = B.bonusFruitCount(growth.stamina, growth.stress, Math.random(), Math.random());
    const total = count + bonus;
    for (let k = 0; k < total; k++) {
      const a = k * 2.1 + 0.4;
      drops.push({ x: tx + Math.cos(a) * 14, y: ty + 14 + Math.sin(a) * 8, z: 32, vz: 76, vx: Math.cos(a) * 40, vy: Math.sin(a) * 20 + 18, kind: tr.kind });
    }
    const gain = practice(3);
    const fruitName = (FRUIT_INFO[tr.kind] || FRUIT_INFO.orange)[0];
    let msg = bonus > 0
      ? `힘껏 흔들어 ${fruitName} ${total}개가 떨어졌어요! (체력 덤 +${bonus}개)`
      : `나무를 흔들어 ${fruitName} ${total}개가 떨어졌어요!`;
    if (gain) msg += ` · ${gainText(gain)}`;
    if (tileInFarm(tr.tx, tr.ty)) msg += farmRecord({ type: FQ.EVENT.FRUIT, units: total }, null);
    msg += festRecord(FS.EV.FRUIT, total);
    msg += journalEvent(LD.TASK.FRUIT, total);
    showToast(msg);
    saveProgress();
  }

  /** 이 밭 타일의 작물이 다시 자랄 때까지 남은 시간(초). 밭이 아니면 null. */
  function farmSecondsLeft(tx, ty) {
    if (tileAt(tx, ty) !== TILES.FARMLAND) return null;
    return cdLeft(farmReadyAt[ty * MAP_W + tx]);
  }
  function farmReady(tx, ty) { return farmSecondsLeft(tx, ty) === 0; }
  /** 작물 성장도 (0.0 방금 수확 ~ 1.0 다 자람) */
  function farmGrowth(tx, ty) {
    return Math.max(0, Math.min(1, 1 - cdLeft(farmReadyAt[ty * MAP_W + tx]) / B.FARM_REGROW_SECS));
  }

  /**
   * 밭 수확: 앞쪽 타일 -> 발밑 타일 순으로 다 자란 작물을 찾는다. 수확한 밭은 180초 뒤에 다시 자란다.
   * 지성이 높을수록 상급·특상 작물이, 체력이 높을수록 2개 수확이 잘 나온다 (농부 등급이 오르면 2개 수확 확률에 덤이 붙는다).
   */
  function harvestCrop(candidates) {
    const ready = candidates.find(([x, y]) => farmReady(x, y));
    if (!ready) {
      let wait = Infinity;
      for (const [x, y] of candidates) {
        const s = farmSecondsLeft(x, y);
        if (s !== null) wait = Math.min(wait, s);
      }
      audio.playSfx('pop');
      showToast(`이 밭은 다시 자라는 중이에요! (약 ${Math.ceil(wait)}초 뒤 수확 가능) 다 자란 작물을 찾아보세요.`);
      return;
    }
    const [fx, fy] = ready;
    const crop = B.cropIndexForTile(fx, fy);
    // 한 작물에서 오래 헛걸음하면 아직 없는 품질이 나온다 (도감의 불운 구제).
    const quality = journalMercyPick(LC.cropGroup(crop), B.cropQualityWeights(growth.intellect, growth.stress), Math.random());
    const isDouble = Math.random() < FQ.doubleHarvestChance(growth.stamina, growth.stress, farmRank());
    const count = isDouble ? 2 : 1;
    const name = B.cropItemName(crop, quality), price = B.cropPrice(crop, quality);
    const bagBefore = farmBagCounts();
    let found = '';
    for (let i = 0; i < count; i++) found = addItem(name, price) || found;
    farmReadyAt[fy * MAP_W + fx] = cdAfter(B.FARM_REGROW_SECS);
    const gain = practice(2);
    audio.playSfx('pickup');
    player.emote = { kind: quality > 0 ? 'sparkle' : 'joy', t: 3 };
    spawnParticles((fx + 0.5) * TILE, (fy + 0.5) * TILE, '#f8d44a', 10);
    const sell = B.sellPrice(price, growth.intellect);
    let msg = `'${name}' ${count}개 수확! (개당 판매가 ${LG.fmtBell(sell)}벨)`;
    if (isDouble) msg += ' · 체력 덕분에 2개!';
    if (gain) msg += ` · ${gainText(gain)}`;
    msg += farmRecord({ type: FQ.EVENT.HARVEST, crop, quality, units: count }, bagBefore);
    msg += festRecord(FS.EV.HARVEST, count);
    msg += found + journalEvent(LD.TASK.HARVEST, count);
    showToast(msg);
    saveProgress();
  }

  // ---- 동쪽 농장 퀘스트: 농장지기 보리의 이야기 퀘스트 · 납품 주문 · 농부 등급 ----
  // 규칙·표·문구는 farm_quest.js(LeafFarmQuest)에 있고, 여기서는 게임 상태·화면과 잇는다.
  // 진행 상황은 육성 기록(growth.farmQuest)에 들어 있어서 함께 저장되고 함께 처음으로 돌아간다.

  /** 퀘스트 창 맨 위에 보여 줄 농장지기의 한마디 (없으면 지금 상황에 맞는 말을 고른다) */
  let questSay = null;
  /** 퀘스트 창에서 방금 한 일의 결과 { text, good } (창이 안내를 가리므로 창 안에도 적어 준다) */
  let questFlash = null;
  let questLastKey = '';

  function farmQ() { return growth.farmQuest; }
  function farmRank() { return FQ.rankFor(farmQ().rep); }
  /** 그 타일이 동쪽 농장 지역인가 */
  function tileInFarm(tx, ty) { return regionAt((tx + 0.5) * TILE, (ty + 0.5) * TILE).id === 'east'; }
  /** 지금 동쪽 농장에 서 있는가 (보상 받기와 납품은 농장에서만 할 수 있다) */
  function farmInRegion() { return !isIndoors && regionAt(player.x, player.y).id === 'east'; }
  /** 지금 하는 이야기 (다 마쳤으면 null) */
  function farmChapterDef() { const q = farmQ(); return q.chapter < FQ.CHAPTERS.length ? FQ.CHAPTERS[q.chapter] : null; }
  function farmOrderOpen() { return farmQ().chapter >= FQ.ORDER_UNLOCK_CHAPTER; }
  /** 다음 납품 주문이 붙을 때까지 남은 초 */
  function farmOrderWait() { return cdLeft(farmQ().orderReadyAt); }

  /** 가방에 든 작물을 [작물][품질] 개수로 센다. */
  function farmBagCounts() {
    const counts = FQ.emptyBag();
    for (const it of inventory) {
      const slot = CROP_ITEM_SLOT.get(it.name);
      if (slot) counts[slot[0]][slot[1]] += it.count;
    }
    return counts;
  }
  /** 가방에서 작물을 꺼낸다. take[작물][품질] = 꺼낼 개수 */
  function farmTakeFromBag(take) {
    for (let c = 0; c < 4; c++) {
      for (let q = 0; q < 3; q++) {
        if (take[c][q] <= 0) continue;
        const name = B.cropItemName(c, q);
        const it = inventory.find(i => i.name === name);
        if (it) it.count -= take[c][q];
      }
    }
    inventory = inventory.filter(i => i.count > 0);
  }
  /** 가방에 작물을 넣는다 (점검용 장면과 자동 점검에서 쓴다). */
  function farmGiveCrop(crop, quality, count) {
    for (let i = 0; i < count; i++) addItem(B.cropItemName(crop, quality), B.cropPrice(crop, quality));
  }

  /**
   * 동쪽 농장에서 한 일을 퀘스트에 반영하고, 그 일의 안내 끝에 붙일 말을 돌려준다 (달라진 게 없으면 빈 글).
   * bagBefore = 방금 얻은 작물을 가방에 넣기 전의 작물 개수 (수확일 때만 넘긴다).
   */
  function farmRecord(ev, bagBefore) {
    const q = farmQ();
    const def = farmChapterDef();
    if (def) {
      if (def.kind === FQ.KIND.DELIVER) {
        // 납품 퀘스트는 가방을 보고 판단한다: 방금 수확으로 다 모였으면 알려 준다.
        return bagBefore ? FQ.deliverNote(def.need, def.minQ, bagBefore, farmBagCounts()) : '';
      }
      const before = q.prog;
      q.prog = FQ.applyEvent(def, before, ev);
      return FQ.progressNote(def, before, q.prog);
    }
    // 이야기를 다 마친 뒤에는 지금 붙어 있는 납품 주문을 살핀다.
    if (bagBefore && farmOrderWait() <= 0) {
      const o = FQ.ORDERS[FQ.orderIndex(q.ordersDone)];
      return FQ.deliverNote(o.need, o.minQ, bagBefore, farmBagCounts());
    }
    return '';
  }

  /** 지금 이야기의 보상을 받을 수 있는가 (납품 퀘스트면 가방에 다 모였는가) */
  function farmClaimReady() {
    const def = farmChapterDef();
    if (!def) return false;
    if (def.kind === FQ.KIND.DELIVER) return !!FQ.deliverPlan(def.need, def.minQ, farmBagCounts());
    return FQ.isComplete(def, farmQ().prog);
  }
  /** 지금 붙어 있는 납품 주문을 넘길 수 있는가 */
  function farmOrderReady() {
    if (!farmOrderOpen() || farmOrderWait() > 0) return false;
    const o = FQ.ORDERS[FQ.orderIndex(farmQ().ordersDone)];
    return !!FQ.deliverPlan(o.need, o.minQ, farmBagCounts());
  }
  /** 농장지기 머리 위와 '퀘스트' 버튼에 알림을 띄울 때: 아직 인사 전, 받을 보상이 있을 때, 넘길 주문이 다 모였을 때 */
  function farmKeeperAlert() { return !farmQ().met || farmClaimReady() || farmOrderReady(); }

  /** 농장 평판을 올린다. 등급이 올랐으면 새 등급 번호를, 아니면 -1 을 돌려준다. */
  function farmAddRep(amount) {
    const q = farmQ();
    const before = FQ.rankFor(q.rep);
    q.rep += amount;
    const after = FQ.rankFor(q.rep);
    if (after <= before) return -1;
    pushDiary(FQ.rankDiary(after));
    if (after >= FQ.RANK_NAMES.length - 1) addTrophy(FQ.TOP_RANK_TROPHY);
    return after;
  }

  /** 퀘스트 창에서 한 일의 결과를 화면 안내와 창 안 양쪽에 알린다. */
  function farmTell(text, good) {
    questFlash = { text, good: !!good };
    showToast(text);
    if (!good) audio.playSfx('pop');
    refreshQuestModalIfOpen();
  }

  /** 이야기 퀘스트의 보상을 받는다 (납품 퀘스트면 가방의 작물을 건넨다). 동쪽 농장에서만 할 수 있다. */
  function farmClaim() {
    const q = farmQ();
    const def = farmChapterDef();
    if (!def) { farmTell(FQ.MSG_STORY_DONE, false); return false; }
    if (!farmInRegion()) { farmTell(FQ.MSG_NEED_REGION, false); return false; }
    if (def.kind === FQ.KIND.DELIVER) {
      const counts = farmBagCounts();
      const plan = FQ.deliverPlan(def.need, def.minQ, counts);
      if (!plan) { farmTell(FQ.shortageText(def.need, def.minQ, counts), false); return false; }
      farmTakeFromBag(plan);
    } else if (!FQ.isComplete(def, q.prog)) {
      farmTell(FQ.MSG_NOT_DONE, false);
      return false;
    }
    bells += def.bells;
    applyGain(def.gain);
    if (def.trophy) addTrophy(def.trophy);
    pushDiary(FQ.chapterDiary(def));
    const rankUp = farmAddRep(def.rep);
    q.chapter += 1;
    q.prog = [0, 0, 0, 0];
    q.met = true;
    audio.playSfx('fanfare');
    player.emote = { kind: 'sparkle', t: 3 };
    keeper.emote = { kind: 'heart', t: 4 };
    questSay = FQ.thanksLine(q.chapter);
    keeper.bubble = { text: questSay, t: 6.5 };
    spawnParticles(keeper.x, keeper.y - 30, '#ffd65c', 14);
    const msg = FQ.claimToast(def, rankUp);
    addChat('농장', msg, true);
    if (q.chapter >= FQ.CHAPTERS.length) addChat('농장', FQ.MSG_STORY_DONE, true);
    const festNote = festRecord(FS.EV.FARM_QUEST, 1) + journalEvent(LD.TASK.FARM, 1);
    saveProgress(); updateStatusHud(); refreshGrowthModalIfOpen();
    farmTell(msg + festNote, true);
    return true;
  }

  /** 납품 주문을 넘긴다. 동쪽 농장에서만 할 수 있고, 넘기면 다음 주문은 잠시 뒤에 붙는다. */
  function farmDeliverOrder() {
    const q = farmQ();
    if (!farmOrderOpen()) { farmTell(FQ.MSG_ORDER_LOCKED, false); return false; }
    const wait = farmOrderWait();
    if (wait > 0) { farmTell(FQ.orderWaitText(wait), false); return false; }
    if (!farmInRegion()) { farmTell(FQ.MSG_NEED_REGION, false); return false; }
    const idx = FQ.orderIndex(q.ordersDone);
    const o = FQ.ORDERS[idx];
    const counts = farmBagCounts();
    const plan = FQ.deliverPlan(o.need, o.minQ, counts);
    if (!plan) { farmTell(FQ.shortageText(o.need, o.minQ, counts), false); return false; }
    farmTakeFromBag(plan);
    // 보상은 넘기는 순간의 등급으로 셈한다.
    const rank = farmRank();
    bells += FQ.orderBells(idx, rank);
    applyGain(FQ.ORDER_GAIN);
    q.ordersDone += 1;
    q.orderReadyAt = cdAfter(FQ.ORDER_COOLDOWN_SECS);
    q.met = true;
    const rankUp = farmAddRep(FQ.ORDER_REP);
    const msg = FQ.orderToast(idx, rank, rankUp);
    addChat('농장', msg, true);
    if (q.ordersDone >= FQ.ORDER_TROPHY_AT && addTrophy(FQ.ORDER_TROPHY)) {
      pushDiary(FQ.orderTrophyDiary());
      addChat('농장', FQ.orderTrophyDiary(), true);
    }
    audio.playSfx(rankUp >= 0 ? 'fanfare' : 'coin');
    player.emote = { kind: 'joy', t: 3 };
    keeper.emote = { kind: 'heart', t: 4 };
    questSay = FQ.ORDER_THANKS;
    keeper.bubble = { text: questSay, t: 6.5 };
    spawnParticles(BOARD_X, BOARD_Y - 30, '#ffd65c', 12);
    const festNote = festRecord(FS.EV.FARM_QUEST, 1) + journalEvent(LD.TASK.FARM, 1);
    saveProgress(); updateStatusHud(); refreshGrowthModalIfOpen();
    farmTell(msg + festNote, true);
    return true;
  }

  /** 플레이어 가까이에 농장지기나 의뢰 게시판이 있으면 'keeper' 또는 'board', 없으면 null */
  function farmNearWhat() {
    if (isIndoors) return null;
    const dk = Math.hypot(keeper.x - player.x, keeper.y - player.y);
    const db = Math.hypot(BOARD_X - player.x, BOARD_Y - player.y);
    if (dk >= FQ.TALK_REACH && db >= FQ.TALK_REACH) return null;
    return db < dk ? 'board' : 'keeper';
  }

  /** 농장지기(또는 의뢰 게시판·헛간 문)에 말을 건다: 한마디를 듣고 퀘스트 창이 열린다. */
  function farmTalkKeeper() {
    const q = farmQ();
    const ready = farmChapterDef() ? farmClaimReady() : farmOrderReady();
    const line = FQ.keeperLine(q.chapter, ready, q.met);
    keeper.bubble = { text: line, t: 6.5 };
    keeper.emote = { kind: q.met ? 'joy' : 'wave', t: 3.5 };
    keeper.fx = player.x < keeper.x ? -1 : 1; // 말을 건 쪽을 바라본다
    audio.playSfx('chat');
    addChat(keeper.name, line);
    if (!q.met) { q.met = true; saveProgress(); }
    questSay = line;
    questFlash = null;
    openModal('modalQuest');
  }

  /** 퀘스트 창의 '동쪽 농장으로 이동': 농장지기 앞에 선다 (창은 그대로 열어 둔다). */
  function farmGoVisit() {
    if (arena.spectating) return;
    if (isIndoors) toggleHouse();
    player.x = FQ.VISIT_SPOT[0] * TILE; player.y = FQ.VISIT_SPOT[1] * TILE;
    const dx = keeper.x - player.x, dy = keeper.y - player.y, d = Math.hypot(dx, dy) || 1;
    player.fx = dx / d; player.fy = dy / d;
    player.walkTarget = null; fishing = null; lastRegionId = 'east';
    camX = player.x; camY = player.y;
    audio.playSfx('door');
    updateStatusHud();
    questFlash = { text: FQ.MSG_VISIT, good: true };
    showToast(FQ.MSG_VISIT + journalVisit());
    refreshQuestModalIfOpen();
  }

  function questModalOpen() {
    const el = arenaEl('modalQuest');
    return !!el && !el.classList.contains('hidden') && !backdrop.classList.contains('hidden');
  }
  function refreshQuestModalIfOpen() { if (questModalOpen()) renderQuestModal(); }
  /** 위쪽 '퀘스트' 버튼과 도구 줄의 '퀘스트 보기': 어디서든 퀘스트 창을 연다. */
  function farmOpenQuestModal() {
    questSay = null;
    questFlash = null;
    audio.playSfx('pop');
    openModal('modalQuest');
  }
  /** Q 키: 퀘스트 창을 열고 닫는다. */
  function farmToggleQuestModal() {
    if (questModalOpen()) { audio.playSfx('pop'); closeModals(); } else farmOpenQuestModal();
  }

  /** 지금 진행 상황 한 줄 */
  function farmTracker() {
    const q = farmQ();
    return FQ.trackerLine(q.chapter, q.prog, q.ordersDone, farmBagCounts(), farmOrderWait());
  }
  /** 동쪽 농장에 있을 때 도구 줄 위에 보여 줄 퀘스트 한 줄 (아니면 null) */
  function farmTeaser() { return (!farmInRegion() || arena.spectating) ? null : farmTracker(); }

  /** 농장지기의 말풍선·표정 시간을 흘려보내고, 아직 인사하지 않은 플레이어가 다가오면 손을 흔든다. */
  function farmTick(dt) {
    if (keeper.bubble) { keeper.bubble.t -= dt; if (keeper.bubble.t <= 0) keeper.bubble = null; }
    if (keeper.emote) { keeper.emote.t -= dt; if (keeper.emote.t <= 0) keeper.emote = null; }
    if (keeper.greetWait > 0) keeper.greetWait -= dt;
    if (keeper.greetWait <= 0 && !keeper.emote && !keeper.bubble && farmKeeperAlert() && !isIndoors
      && Math.hypot(keeper.x - player.x, keeper.y - player.y) < 170) {
      keeper.emote = { kind: 'wave', t: 2.6 };
      keeper.fx = player.x < keeper.x ? -1 : 1;
      keeper.greetWait = 18;
    }
  }

  /** 퀘스트 창을 다시 그려야 하는지 알아보는 열쇠 (진행·가방·서 있는 곳·계절이 바뀌면 달라진다) */
  function questRenderKey() {
    const q = farmQ();
    return JSON.stringify([
      q.chapter, q.prog, q.rep, q.ordersDone, q.met, farmOrderWait() > 0, farmBagCounts(), farmInRegion(), seasonIdx,
      questSay, questFlash && questFlash.text, festCard(), festStageWait() > 0,
    ]);
  }

  function renderQuestModal() {
    const body = arenaEl('questBody');
    if (!body) return;
    const q = farmQ();
    const U = FQ.UI;
    const counts = farmBagCounts();
    const inFarm = farmInRegion();
    const rank = farmRank();
    const def = farmChapterDef();
    const sum = (a) => a[0] + a[1] + a[2] + a[3];
    const bar = (ratio, color) =>
      `<div class="bar-track"><div class="bar-fill" style="width:${(Math.max(0, Math.min(1, ratio)) * 100).toFixed(1)}%;background:${color};"></div></div>`;
    const GREEN = '#6cae4a', GOLD = '#e8a52e';

    // 농장지기의 한마디와 방금 한 일의 결과
    const ready = def ? farmClaimReady() : farmOrderReady();
    let html = `<div class="quest-say"><b>${esc(FQ.KEEPER_NAME)}</b><span>${esc(questSay || FQ.keeperLine(q.chapter, ready, q.met))}</span></div>`;
    if (questFlash) html += `<div class="quest-flash${questFlash.good ? ' good' : ''}">${esc(questFlash.text)}</div>`;
    if (!inFarm) {
      html += `<div class="quest-away"><span>${esc(U.away)}</span><button class="pill-btn small accent" data-quest="visit">${esc(U.visit)}</button></div>`;
    }

    // 농부 등급
    html += '<div class="quest-rank">'
      + `<div class="quest-rank-head"><strong>${esc(FQ.rankHead(rank))}</strong><span class="small-note">${esc(FQ.rankLine(q.rep))}</span></div>`
      + bar(FQ.rankProgress(q.rep), GREEN)
      + `<div class="small-note">${esc(FQ.perkText(rank))}</div>`
      + '</div>';

    // 지금 하는 이야기
    html += `<div class="challenge-title"><h3>${esc(U.storyHead)}</h3><span class="gold-text">${esc(FQ.storyCount(q.chapter))}</span></div>`;
    if (def) {
      const isDeliver = def.kind === FQ.KIND.DELIVER;
      const filled = isDeliver ? FQ.deliverProgress(def.need, def.minQ, counts) : q.prog;
      const cur = isDeliver ? sum(filled) : FQ.progressTotal(def, q.prog);
      const goal = FQ.targetTotal(def);
      const can = farmClaimReady();
      const parts = FQ.partsText(def, filled);
      const state = can ? (isDeliver ? U.stateCanDeliver : U.stateReady) : U.stateNow;
      html += `<div class="quest-card${can ? ' ready' : ''}">`
        + `<div class="quest-card-head"><strong>${esc(FQ.chapterHead(q.chapter))}</strong><span class="quest-state${can ? ' ready' : ' now'}">${esc(state)}</span></div>`
        + `<p class="quest-story">${esc(def.story)}</p>`
        + `<div class="quest-line"><b>${esc(U.goal)}</b>${esc(FQ.objectiveText(def))}</div>`
        + `<div class="quest-progress">${bar(goal > 0 ? cur / goal : 0, can ? GOLD : GREEN)}<span>${cur}/${goal}</span></div>`
        + (parts ? `<div class="small-note">${esc(parts)}</div>` : '')
        + `<div class="quest-line gold-text"><b>${esc(U.reward)}</b>${esc(FQ.chapterReward(def))}</div>`
        + `<div class="quest-actions"><button class="pill-btn small accent" data-quest="claim"${can && inFarm ? '' : ' disabled'}>${esc(isDeliver ? U.claimDeliver : U.claim)}</button></div>`
        + '</div>';
    } else {
      html += `<div class="quest-card done"><p class="quest-story">${esc(U.storyDone)}</p></div>`;
    }

    // 납품 주문 게시판
    const open = farmOrderOpen();
    html += `<div class="challenge-title section"><h3>${esc(U.ordersHead)}</h3>`
      + (open ? `<span class="small-note">${esc(FQ.ordersDoneLine(q.ordersDone))}</span>` : '')
      + '</div>';
    if (!open) {
      html += `<p class="small-note">${esc(FQ.MSG_ORDER_LOCKED)}</p>`;
    } else {
      const wait = farmOrderWait();
      if (wait > 0) {
        html += `<div class="quest-card wait"><div class="quest-card-head"><strong>${esc(U.orderWaitHead)}</strong></div>`
          + `<div class="small-note" id="questOrderWait">${esc(FQ.orderWaitText(wait))}</div></div>`;
      } else {
        const idx = FQ.orderIndex(q.ordersDone), o = FQ.ORDERS[idx];
        const cur = sum(FQ.deliverProgress(o.need, o.minQ, counts)), goal = sum(o.need);
        const can = !!FQ.deliverPlan(o.need, o.minQ, counts);
        html += `<div class="quest-card${can ? ' ready' : ''}">`
          + `<div class="quest-card-head"><strong>${esc(FQ.orderHead(q.ordersDone))}</strong><span class="quest-state${can ? ' ready' : ' now'}">${esc(can ? U.stateCanDeliver : U.stateNow)}</span></div>`
          + `<div class="quest-line"><b>${esc(U.goal)}</b>${esc(FQ.needText(o.need, o.minQ))}</div>`
          + `<div class="quest-progress">${bar(cur / goal, can ? GOLD : GREEN)}<span>${cur}/${goal}</span></div>`
          + `<div class="small-note">${esc(FQ.needPartsText(o.need, o.minQ, counts))}</div>`
          + `<div class="quest-line gold-text"><b>${esc(U.reward)}</b>${esc(FQ.orderReward(idx, rank))}</div>`
          + `<div class="quest-actions"><button class="pill-btn small accent" data-quest="order"${can && inFarm ? '' : ' disabled'}>${esc(U.order)}</button></div>`
          + '</div>';
      }
      html += `<p class="small-note">${esc(U.orderInfo)}</p>`;
    }

    // 계절 축제와 이어지는 농장 미션 (축제 도장판)
    html += `<div class="challenge-title section"><h3>${esc(FS.UI.questHead)}</h3></div>`
      + '<div class="quest-card fest-link">'
      + `<div class="fest-status" id="questFestLine">${esc(festTracker())}</div>`
      + `<div class="small-note">${esc(FS.tagLine(seasonIdx, festCard(), FS.TAG.FARM))}</div>`
      + `<div class="quest-actions"><button class="pill-btn small" data-quest="festival">${esc(FS.UI.questButton)}</button></div>`
      + '</div>';

    // 이야기 목록
    html += `<div class="challenge-title section"><h3>${esc(U.listHead)}</h3></div><div class="quest-list">`;
    FQ.CHAPTERS.forEach((c, i) => {
      const st = i < q.chapter ? 'done' : i === q.chapter ? 'now' : 'later';
      const label = st === 'done' ? U.stateDone : st === 'now' ? U.stateNow : U.stateLater;
      html += `<div class="quest-row ${st}"><span class="quest-state ${st}">${esc(label)}</span>`
        + `<span class="quest-row-title">${esc(FQ.chapterHead(i))}</span>`
        + `<span class="small-note">${esc(FQ.objectiveText(c))}</span>`
        + `<span class="gold-text">+${LG.fmtBell(c.bells)}벨</span></div>`;
    });
    html += '</div>';

    setHtml(body, html);
    questLastKey = questRenderKey();
  }

  /** 농장 퀘스트 안내 줄, '퀘스트' 버튼의 알림 점, 열려 있는 퀘스트 창을 지금 상태에 맞춘다 (매 프레임). */
  function updateFarmHud() {
    const teaserEl = arenaEl('farmTeaser');
    if (teaserEl) {
      const teaser = farmTeaser();
      teaserEl.classList.toggle('hidden', !teaser);
      if (teaser) setText(arenaEl('farmTeaserText'), teaser);
    }
    const btn = arenaEl('btnQuest');
    if (btn) btn.classList.toggle('notify', farmKeeperAlert());
    if (!questModalOpen()) return;
    if (questRenderKey() !== questLastKey) renderQuestModal();
    const wait = farmOrderWait();
    if (wait > 0) {
      const waitEl = arenaEl('questBody').querySelector('#questOrderWait');
      if (waitEl) setText(waitEl, FQ.orderWaitText(wait));
    }
    const festEl = arenaEl('questBody').querySelector('#questFestLine');
    if (festEl) setText(festEl, festTracker());
  }

  /** 퀘스트 알림 표시: 통통 튀는 금빛 느낌표 */
  function drawQuestMark(x, y) {
    const py = y - Math.abs(Math.sin(elapsed * 4.2)) * 5;
    ctx.fillStyle = 'rgba(48,36,24,0.22)'; ctx.beginPath(); ctx.arc(x, py + 2, 11.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(x, py, 11.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a8701a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#6a3e0c'; ctx.font = 'bold 16px "Noto Sans KR", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', x, py + 5.5);
  }

  /** 농장지기: 캐릭터 파츠로 그린 사람 + 발치의 수확 바구니. 알릴 일이 있으면 머리 위에 느낌표가 뜬다. */
  function drawKeeper() {
    const bx = keeper.x + 27, by = keeper.y - 1;
    ctx.fillStyle = 'rgba(20,48,24,0.20)'; ctx.beginPath(); ctx.ellipse(bx, by + 5, 14, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    // 바구니 위로 솟은 작물 (밀·당근·딸기 빛깔)
    for (const [col, ox, oy] of [['#f6ce4a', -6, -10], ['#f48630', 0.5, -12.5], ['#ee4c6a', 6.5, -10]]) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(bx + ox, by + oy, 5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#58a84a'; ctx.beginPath(); ctx.arc(bx - 2.5, by - 14.5, 2.6, 0, Math.PI * 2); ctx.arc(bx + 3.5, by - 15.5, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c08a50'; roundRect(bx - 11.5, by - 9, 23, 14, 4); ctx.fill();
    ctx.strokeStyle = '#8a5c30'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx - 10.5, by - 4.5); ctx.lineTo(bx + 10.5, by - 4.5); ctx.moveTo(bx - 10.5, by); ctx.lineTo(bx + 10.5, by); ctx.stroke();
    drawHuman(keeper, false);
    if (!keeper.bubble && !keeper.emote && farmKeeperAlert()) drawQuestMark(keeper.x, keeper.y - 76);
  }

  /** 의뢰 게시판: 기둥 둘, 작은 지붕, 주문 쪽지. 넘길 주문이 다 모이면 쪽지가 금빛으로 반짝인다. */
  function drawQuestBoard() {
    const px = BOARD_X, py = BOARD_Y;
    ctx.fillStyle = 'rgba(20,48,24,0.20)'; ctx.beginPath(); ctx.ellipse(px, py + 4, 27, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5c36'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px - 19, py + 4); ctx.lineTo(px - 19, py - 41); ctx.moveTo(px + 19, py + 4); ctx.lineTo(px + 19, py - 41); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#e4c08c'; roundRect(px - 24, py - 41, 48, 29, 3); ctx.fill();
    ctx.strokeStyle = '#8a5c36'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#b4583e'; ctx.beginPath(); ctx.moveTo(px - 30, py - 40); ctx.lineTo(px, py - 54); ctx.lineTo(px + 30, py - 40); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a3e2a'; ctx.lineWidth = 1.4; ctx.stroke();
    // 쪽지: 주문이 아직 안 열렸으면 없고, 다음 주문을 기다리는 동안에는 한 장, 주문이 붙어 있으면 석 장
    const open = farmOrderOpen(), waiting = open && farmOrderWait() > 0, ready = farmOrderReady();
    const notes = !open ? 0 : waiting ? 1 : 3;
    const spots = [[-15, -36, '#fffdf2'], [-1, -34, '#fff2c4'], [9, -37, '#eaf6dc']];
    for (let i = 0; i < notes; i++) {
      const [ox, oy, col] = spots[i];
      const glow = ready && i === 1;
      ctx.fillStyle = glow ? '#ffd23e' : col; roundRect(px + ox, py + oy, 11, 14, 1.5); ctx.fill();
      ctx.strokeStyle = glow ? '#a8701a' : '#b89c74'; ctx.lineWidth = 1; ctx.stroke();
      ctx.strokeStyle = glow ? '#8a5a12' : '#a89a84'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px + ox + 2.5, py + oy + 5); ctx.lineTo(px + ox + 8.5, py + oy + 5); ctx.moveTo(px + ox + 2.5, py + oy + 8.5); ctx.lineTo(px + ox + 7, py + oy + 8.5); ctx.stroke();
      ctx.fillStyle = '#d8483c'; ctx.beginPath(); ctx.arc(px + ox + 5.5, py + oy + 1.6, 1.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,250,236,0.94)'; roundRect(px - 31, py + 7, 62, 17, 8.5); ctx.fill();
    ctx.strokeStyle = '#a8845c'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = '#563e2a'; ctx.font = 'bold 10.5px "Noto Sans KR", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(FQ.UI.boardLabel, px, py + 19.5);
    if (ready && !questModalOpen()) drawQuestMark(px, py - 68);
  }

  /**
   * 화면 점검용: 주소 끝에 ?open=farm 을 적으면 농장지기 앞에서, ?open=quest 를 적으면 퀘스트 창을 연 채로 시작한다.
   * &at=new|mid|ready|deliver|orders|wait|top 을 덧붙이면 그 장면에 맞게 꾸민 진행 상황을 보여 준다.
   * 꾸민 장면에서는 저장하지 않으므로 실제 진행 상황은 그대로다.
   */
  function farmOpenAtStart(openQuest, at) {
    const preset = at || '';
    const crops = (list) => {
      inventory = [];
      for (const [c, quality, n] of list) farmGiveCrop(c, quality, n);
    };
    if (preset) {
      saveDisabled = true;
      const q = defaultFarmQuest();
      q.met = preset !== 'new';
      if (preset === 'mid') { q.chapter = 1; q.prog = [2, 1, 2, 0]; q.rep = 10; }
      else if (preset === 'ready') { q.chapter = 2; q.prog = [4, 0, 0, 0]; q.rep = 25; }
      else if (preset === 'deliver') { q.chapter = 6; q.rep = 105; crops([[0, 0, 3], [1, 0, 2], [1, 1, 1], [2, 0, 3], [3, 0, 3]]); }
      else if (preset === 'orders') { q.chapter = 8; q.rep = 211; q.ordersDone = 3; crops([[0, 0, 4], [2, 1, 2], [3, 0, 4], [3, 1, 2]]); }
      else if (preset === 'wait') { q.chapter = 8; q.rep = 223; q.ordersDone = 4; q.orderReadyAt = cdAfter(42); crops([[0, 0, 2], [1, 0, 1]]); }
      else if (preset === 'top') { q.chapter = 8; q.rep = 355; q.ordersDone = 15; crops([[0, 0, 3], [1, 0, 3], [2, 0, 3], [3, 0, 3]]); }
      growth.farmQuest = q;
    }
    if (preset || !openQuest) {
      // 농장지기 앞에 선다
      player.x = FQ.VISIT_SPOT[0] * TILE; player.y = FQ.VISIT_SPOT[1] * TILE;
      const dx = keeper.x - player.x, dy = keeper.y - player.y, d = Math.hypot(dx, dy) || 1;
      player.fx = dx / d; player.fy = dy / d;
      player.bubble = null; player.emote = null;
      lastRegionId = 'east';
      camX = player.x; camY = player.y;
    }
    updateStatusHud();
    if (openQuest) { questSay = null; questFlash = null; openModal('modalQuest'); }
    updateFarmHud();
  }

  // ---- 계절 축제 한마당: 축제 도장판 · 축제 무대 · 축제 등급 ----
  // 규칙·표·문구는 festival.js(LeafFestival)에 있고, 여기서는 게임 상태·화면과 잇는다.
  // 섬 활동·육성(스케줄·콘테스트·투기장)·농장(수확·퀘스트·작물 건네기)을 하면 지금 계절의 도장판에 도장이 찍히고,
  // 무대 점수는 육성으로 키운 능력치와 컨디션, 모은 도장, 농부 등급, 축제 등급으로 정해진다.
  // 진행 상황은 육성 기록(growth.festival)에 들어 있어서 함께 저장되고 함께 처음으로 돌아간다.

  /** 축제 창 맨 위에 보여 줄 축제지기의 한마디 (없으면 지금 상황에 맞는 말을 고른다) */
  let festSay = null;
  /** 축제 창에서 방금 한 일의 결과 { text, good } (창이 안내를 가리므로 창 안에도 적어 준다) */
  let festFlash = null;
  let festLastKey = '';
  /** 방금 마친 무대의 연출 { t: 남은 시간, medal, score, season, left: 남은 폭죽, next: 다음 폭죽까지, petal: 다음 꽃가루까지 } */
  let festShow = null;

  const STAGE_X = FS.STAGE_SPOT[0] * TILE, STAGE_Y = FS.STAGE_SPOT[1] * TILE;
  const STAGE_HW = FS.STAGE_HALF[0] * TILE, STAGE_HH = FS.STAGE_HALF[1] * TILE;
  const PERFORM_X = FS.PERFORM_SPOT[0] * TILE, PERFORM_Y = FS.PERFORM_SPOT[1] * TILE;
  // 계절마다 다른 무대 빛깔: 삼각 깃발 넷, 뒷막, 융단, 융단 테두리, 꽃가루 둘
  const FEST_COLORS = [
    { flags: ['#ffb2cc', '#fff6ea', '#9ae0b0', '#ffe080'], curtain: '#e8769c', carpet: '#f8b4cc', trim: '#d85c88', petals: ['#ffbace', '#fff0f6'] },
    { flags: ['#ff6e7a', '#62cef4', '#ffd648', '#70de94'], curtain: '#3c86cc', carpet: '#7cc8f0', trim: '#2a6cac', petals: ['#ffdc52', '#66e0ff'] },
    { flags: ['#ec7636', '#f6bc40', '#c64c38', '#f6e2b0'], curtain: '#b8542e', carpet: '#eca45c', trim: '#94401e', petals: ['#ee7236', '#f6ba38'] },
    { flags: ['#8ac6f8', '#fcfeff', '#ffe074', '#ec6c7a'], curtain: '#4a70bc', carpet: '#a8c8f0', trim: '#34549a', petals: ['#f8fcff', '#cfe6ff'] },
  ];
  // 메달별 현수막 빛깔 (참가상, 동메달, 은메달, 금메달, 별빛 메달, 전설 메달)
  const MEDAL_COLORS = [
    { bg: '#f6f0e2', line: '#b8a888', fg: '#5a4a36' }, { bg: '#f2cca4', line: '#b0703c', fg: '#5a3414' },
    { bg: '#e8eef4', line: '#8a9aac', fg: '#36465a' }, { bg: '#ffe27a', line: '#c8961e', fg: '#6a440a' },
    { bg: '#dce6ff', line: '#6a84d8', fg: '#2c3e8a' }, { bg: '#f8d6ff', line: '#b05cd0', fg: '#6a2488' },
  ];
  const FIREWORK_PALETTE = ['#ff7298', '#ffdc52', '#66e0ff', '#c090ff', '#80f6a8'];

  function festQ() { return growth.festival; }
  function festRank() { return FS.rankFor(festQ().fame); }
  /** 지금 계절의 도장판 */
  function festCard() { return festQ().cards[seasonIdx]; }
  function festStamps() { return FS.stampCount(seasonIdx, festCard()); }
  /** 무대에 다시 오를 수 있을 때까지 남은 초 */
  function festStageWait() { return cdLeft(festQ().stageReadyAt); }
  /** 지금 본섬(축제 광장이 있는 나뭇잎 마을)에 서 있는가 (무대와 재료 건네기는 여기서만 할 수 있다) */
  function festInPlaza() { return !isIndoors && regionAt(player.x, player.y).id === 'village'; }
  /** 축제 열기: 모은 도장 · 농부 등급 · 축제 등급 */
  function festSpirit() { return FS.spirit(festStamps(), farmRank(), festRank()); }
  /** 지금 능력치로 셈한 이 계절 무대의 능력치 점수 */
  function festBase() { return FS.stageBase(seasonIdx, growth); }
  /** 이 계절에 건넬 작물이 가방에 몇 개 있는가 (품질은 가리지 않는다) */
  function festOfferHave() {
    const c = farmBagCounts()[FS.FESTIVALS[seasonIdx].offerCrop];
    return c[0] + c[1] + c[2];
  }
  function festOfferDone() {
    const i = FS.missionIndex(seasonIdx, FS.EV.OFFER);
    return i < 0 || FS.missionDone(seasonIdx, i, festCard());
  }
  /** 지금 재료를 건넬 수 있는가 (아직 안 건넸고 가방에 다 모였다) */
  function festOfferReady() { return !festOfferDone() && !!FQ.deliverPlan(FS.offerNeed(seasonIdx), 0, farmBagCounts()); }
  function festStageReady() { return festStamps() >= FS.STAGE_MIN_STAMPS && festStageWait() <= 0; }
  /** 축제지기 머리 위와 '축제' 버튼에 알림을 띄울 때: 아직 인사 전, 무대에 오를 수 있을 때, 건넬 재료가 다 모였을 때 */
  function festAlert() { return !festQ().met || festStageReady() || festOfferReady(); }
  /** 지금 진행 상황 한 줄 */
  function festTracker() { return FS.trackerLine(seasonIdx, festCard(), festStageWait()); }
  /** 무대 카드 아래에 적는 지금 상태 한 줄 */
  function festStageStatus() { return schedActiveSlot >= 0 ? FS.MSG_BUSY : festTracker(); }

  /** 축제 명성을 올린다. 등급이 올랐으면 새 등급 번호를, 아니면 -1 을 돌려준다. */
  function festAddFame(amount) {
    const q = festQ();
    const before = FS.rankFor(q.fame);
    q.fame += amount;
    const after = FS.rankFor(q.fame);
    if (after <= before) return -1;
    pushDiary(FS.rankDiary(after));
    if (after >= FS.RANK_NAMES.length - 1) addTrophy(FS.TOP_RANK_TROPHY);
    return after;
  }

  /**
   * 일 하나를 지금 계절의 도장판에 반영한다. 도장이 찍히면 그 자리에서 보상(벨·능력치·명성)을 준다.
   * 돌려주는 값: { mission, stamped, note: 안내 끝에 붙일 말, rankUp: 새 축제 등급(-1 이면 그대로) }, 달라진 게 없으면 null
   */
  function festApply(kind, units) {
    const q = festQ();
    const s = seasonIdx;
    const res = FS.applyEvent(s, q.cards[s], kind, units);
    if (res.mission < 0) return null;
    q.cards[s] = res.card;
    const i = res.mission;
    // 보상은 도장이 찍히는 순간의 등급으로 셈한다.
    const rank = festRank();
    let note = FS.progressNote(s, i, res.card[i], rank);
    let rankUp = -1;
    if (res.stamped) {
      const m = FS.FESTIVALS[s].missions[i];
      // 겨울 옷 '눈꽃 나들이': 축제 도장 하나의 벨이 입은 부위마다 조금 는다.
      const outfitStamp = LG.stampBonus(decorWorn()[3]);
      bells += FS.stampBells(rank) + outfitStamp;
      if (outfitStamp > 0) note += ` ('${LG.DATA.sets[3].name}' 옷 +${LG.fmtBell(outfitStamp)}벨)`;
      applyGain(m.gain);
      if (m.kind === FS.EV.OFFER) farmAddRep(FS.OFFER_FARM_REP);
      rankUp = festAddFame(FS.STAMP_FAME);
      const up = rankUp >= 0 ? FS.rankUpNote(rankUp) : '';
      note += up;
      addChat('축제', FS.stampChat(s, i, rank, festStamps()) + up, true);
      audio.playSfx('coin');
      host.emote = { kind: 'sparkle', t: 3.5 };
      updateStatusHud(); refreshGrowthModalIfOpen();
    }
    return { mission: i, stamped: res.stamped, note, rankUp };
  }
  /** 섬·육성·농장에서 한 일을 도장판에 반영하고, 그 일의 안내 끝에 붙일 말을 돌려준다 (달라진 게 없으면 빈 글). */
  function festRecord(kind, units) {
    const r = festApply(kind, units);
    return r ? r.note : '';
  }

  /** 축제 창에서 한 일의 결과를 화면 안내와 창 안 양쪽에 알린다. */
  function festTell(text, good, ms) {
    festFlash = { text, good: !!good };
    showToast(text, ms);
    if (!good) audio.playSfx('pop');
    refreshFestivalModalIfOpen();
  }

  /** 축제 창의 폭죽 버튼: 폭죽을 쏘고, 이 계절 도장판에 폭죽 미션이 남아 있으면 센다 (8초에 한 번). */
  function festFireworkButton() {
    const q = festQ();
    let note = '';
    const i = FS.missionIndex(seasonIdx, FS.EV.FIREWORK);
    if (i >= 0 && !FS.missionDone(seasonIdx, i, festCard())) {
      const wait = cdLeft(q.fireworkAt);
      if (wait > 0) note = FS.fireworkWaitNote(wait);
      else { q.fireworkAt = cdAfter(FS.FIREWORK_COUNT_SECS); note = festRecord(FS.EV.FIREWORK, 1); }
    }
    closeModals();
    launchFireworks(note);
    saveProgress();
  }

  /** 축제지기에게 이 계절의 농장 작물을 건넨다. 본섬 축제 광장에서만 할 수 있다. */
  function festOffer() {
    const s = seasonIdx;
    if (festOfferDone()) { festTell(FS.MSG_OFFER_DONE, false); return false; }
    if (!festInPlaza()) { festTell(FS.MSG_NEED_PLAZA, false); return false; }
    const need = FS.offerNeed(s);
    const plan = FQ.deliverPlan(need, 0, farmBagCounts());
    if (!plan) { festTell(FS.offerShortText(s, festOfferHave()), false); return false; }
    farmTakeFromBag(plan);
    const rank = festRank();
    const r = festApply(FS.EV.OFFER, need[FS.FESTIVALS[s].offerCrop]);
    festQ().met = true;
    host.emote = { kind: 'heart', t: 4 };
    host.fx = player.x < host.x ? -1 : 1;
    festSay = FS.OFFER_THANKS;
    host.bubble = { text: festSay, t: 6.5 };
    player.emote = { kind: 'joy', t: 3 };
    spawnParticles(host.x, host.y - 30, '#ffd65c', 14);
    let msg = FS.offerToast(s, rank);
    if (r && r.rankUp >= 0) msg += FS.rankUpNote(r.rankUp);
    saveProgress(); updateStatusHud(); refreshGrowthModalIfOpen(); refreshQuestModalIfOpen();
    festTell(msg, true);
    return true;
  }

  /** 무대 위 하늘에 축하 폭죽 하나 (같은 섬의 친구들 화면에도 터진다) */
  function festShowFirework() {
    const fx = STAGE_X + (Math.random() - 0.5) * 250, fy = STAGE_Y - 104 - Math.random() * 96;
    const color = FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)];
    spawnFirework(fx, fy, color);
    mp.broadcast({ type: 'firework', x: fx, y: fy, color });
    audio.playSfx('firework');
  }

  /**
   * 축제 무대에 오른다: 지금 능력치·컨디션·축제 열기로 점수를 내고 메달과 보상을 받는다.
   * 무대를 마치면 이 계절의 도장판은 처음부터 다시 채운다. 올랐으면 { score, medal, full, ticket, rankUp }, 못 올랐으면 null.
   */
  function festPerform() {
    const q = festQ();
    const s = seasonIdx;
    const stamps = festStamps();
    if (stamps < FS.STAGE_MIN_STAMPS) { festTell(FS.stageLockedText(stamps), false); return null; }
    const wait = festStageWait();
    if (wait > 0) { festTell(FS.stageWaitText(wait), false); return null; }
    if (schedActiveSlot >= 0) { festTell(FS.MSG_BUSY, false); return null; }
    if (!festInPlaza() || arena.spectating) { festTell(FS.MSG_NEED_PLAZA, false); return null; }
    const full = stamps >= FS.MISSION_COUNT;
    const score = FS.stageScore(festBase(), growth.stress, festSpirit(), Math.random());
    const medal = FS.medalFor(score);
    bells += FS.MEDAL_BELLS[medal];
    applyGain(FS.stageGain(s, medal));
    let fame = FS.MEDAL_FAME[medal];
    let ticket = false;
    if (full) {
      // 도장판 완성 덤: 콘테스트 참가권(가득 찼으면 벨) · 농장 평판 · 축제 명성
      if (growth.contestTickets < B.CONTEST_MAX_TICKETS) { growth.contestTickets++; ticket = true; }
      else bells += FS.FULL_TICKET_BELLS;
      farmAddRep(FS.FULL_FARM_REP);
      fame += FS.FULL_FAME;
    }
    q.cards[s] = FS.emptyCard();
    q.shows += 1;
    q.best[s] = Math.max(q.best[s], medal);
    q.stageReadyAt = cdAfter(FS.STAGE_COOLDOWN_SECS);
    q.met = true;
    recordIslandAction();
    const rankUp = festAddFame(fame);
    pushDiary(FS.stageDiary(s, score, medal));
    if (medal >= FS.GOLD_MEDAL) {
      addTrophy(FS.goldTrophy(s));
      if (q.best.every(b => b >= FS.GOLD_MEDAL) && addTrophy(FS.ALL_GOLD_TROPHY)) pushDiary(FS.allGoldDiary());
    }

    // 무대 위에 올라 관객을 바라본다. 외침은 같은 섬의 친구들에게도 보인다.
    player.x = PERFORM_X; player.y = PERFORM_Y;
    player.fx = 0.2; player.fy = 1; player.walk = 0; player.walkTarget = null; fishing = null;
    camX = player.x; camY = player.y;
    player.bubble = null;
    player.emote = { kind: medal >= FS.GOLD_MEDAL ? 'sparkle' : 'joy', t: FS.SHOW_SECS };
    const shout = FS.stageShout(s, medal);
    addChat(player.name, shout);
    mp.broadcast(myAppearanceMsg('move'));
    mp.broadcast({ type: 'chat', id: localId, name: player.name, text: shout });
    festSay = FS.hostCheer(medal);
    host.bubble = { text: festSay, t: FS.SHOW_SECS + 1.5 };
    host.emote = { kind: 'heart', t: FS.SHOW_SECS };
    host.fx = -1;
    spawnParticles(player.x, player.y - 30, '#ffd65c', 16);
    audio.playSfx('fanfare');
    // 축하 폭죽은 메달이 높을수록 많이, 하나씩 이어서 터진다.
    festShow = { t: FS.SHOW_SECS, medal, score, season: s, left: 2 + medal, next: 0, petal: 0 };
    const msg = FS.stageToast(s, score, medal, full, ticket, rankUp);
    addChat('축제', msg, true);
    saveProgress(); updateStatusHud(); refreshGrowthModalIfOpen(); refreshQuestModalIfOpen();
    festFlash = { text: msg, good: true };
    closeModals(); // 무대 장면이 보이게 창을 닫는다
    showToast(msg, FS.SHOW_TOAST_SECS * 1000);
    return { score, medal, full, ticket, rankUp };
  }

  /** 플레이어 가까이에 축제지기가 있는가 */
  function festNearHost() { return !isIndoors && Math.hypot(host.x - player.x, host.y - player.y) < FS.TALK_REACH; }

  /** 축제지기에게 말을 건다: 한마디를 듣고 축제 창이 열린다. */
  function festTalkHost() {
    const q = festQ();
    const line = FS.hostLine(seasonIdx, festStamps(), festStageWait(), q.met);
    host.bubble = { text: line, t: 6.5 };
    host.emote = { kind: q.met ? 'joy' : 'wave', t: 3.5 };
    host.fx = player.x < host.x ? -1 : 1; // 말을 건 쪽을 바라본다
    audio.playSfx('chat');
    addChat(host.name, line);
    if (!q.met) { q.met = true; saveProgress(); }
    festSay = line;
    festFlash = null;
    openModal('modalFestival');
  }

  /** 축제 창의 '축제 광장으로 이동': 축제 무대 앞에 선다 (창은 그대로 열어 둔다). */
  function festStandAtStage() {
    player.x = FS.VISIT_SPOT[0] * TILE; player.y = FS.VISIT_SPOT[1] * TILE;
    const dx = host.x - player.x, dy = host.y - player.y, d = Math.hypot(dx, dy) || 1;
    player.fx = dx / d; player.fy = dy / d;
    player.walkTarget = null; fishing = null; lastRegionId = 'village';
    camX = player.x; camY = player.y;
  }
  function festGoVisit() {
    if (arena.spectating) return;
    if (isIndoors) toggleHouse();
    festStandAtStage();
    audio.playSfx('door');
    updateStatusHud();
    festFlash = { text: FS.MSG_VISIT, good: true };
    showToast(FS.MSG_VISIT + journalVisit());
    refreshFestivalModalIfOpen();
  }

  function festModalOpen() {
    const el = arenaEl('modalFestival');
    return !!el && !el.classList.contains('hidden') && !backdrop.classList.contains('hidden');
  }
  function refreshFestivalModalIfOpen() { if (festModalOpen()) renderFestivalModal(); }
  /** 위쪽 '축제' 버튼, 퀘스트 창과 육성 창의 '축제 창 열기': 어디서든 축제 창을 연다. */
  function festOpenModal() {
    festSay = null;
    festFlash = null;
    audio.playSfx('pop');
    openModal('modalFestival');
  }
  /** F 키: 축제 창을 열고 닫는다. */
  function festToggleModal() {
    if (festModalOpen()) { audio.playSfx('pop'); closeModals(); } else festOpenModal();
  }

  /** 축제지기의 말풍선·표정과 무대 연출의 시간을 흘려보내고, 알릴 일이 있을 때 플레이어가 다가오면 손을 흔든다. */
  function festTick(dt) {
    if (host.bubble) { host.bubble.t -= dt; if (host.bubble.t <= 0) host.bubble = null; }
    if (host.emote) { host.emote.t -= dt; if (host.emote.t <= 0) host.emote = null; }
    if (host.greetWait > 0) host.greetWait -= dt;
    if (host.greetWait <= 0 && !host.emote && !host.bubble && festAlert() && !isIndoors
      && Math.hypot(host.x - player.x, host.y - player.y) < 170) {
      host.emote = { kind: 'wave', t: 2.6 };
      host.fx = player.x < host.x ? -1 : 1;
      host.greetWait = 18;
    }
    if (!festShow) return;
    festShow.t -= dt;
    festShow.next -= dt;
    while (festShow.left > 0 && festShow.next <= 0) {
      festShow.left -= 1;
      festShow.next += 0.42;
      festShowFirework();
    }
    // 무대 위로 계절 빛깔 꽃가루가 흩날린다.
    festShow.petal -= dt;
    if (festShow.petal <= 0) {
      festShow.petal = 0.06;
      const pal = FEST_COLORS[festShow.season].petals;
      particles.push({
        x: STAGE_X + (Math.random() - 0.5) * STAGE_HW * 2.2, y: STAGE_Y - 92 - Math.random() * 26,
        vx: (Math.random() - 0.5) * 26, vy: 34 + Math.random() * 22, life: 2.1, maxLife: 2.1,
        color: pal[Math.floor(Math.random() * pal.length)],
      });
    }
    if (festShow.t <= 0) festShow = null;
  }

  /** 축제 창을 다시 그려야 하는지 알아보는 열쇠 (도장·명성·가방·서 있는 곳·계절·능력치가 바뀌면 달라진다) */
  function festRenderKey() {
    const q = festQ();
    return JSON.stringify([
      seasonIdx, q.cards, q.best, q.shows, q.fame, q.met, festStageWait() > 0, farmBagCounts(), festInPlaza(), farmRank(),
      STAT_KEYS.map(k => growth[k]), growth.stress, schedActiveSlot >= 0, festSay, festFlash && festFlash.text,
    ]);
  }

  function renderFestivalModal() {
    const season = SEASONS[seasonIdx];
    document.getElementById('festivalDesc').textContent = `${season.name} — ${season.desc}`;
    const sp = document.getElementById('seasonPicker');
    sp.innerHTML = '';
    // 달력대로 + 네 계절. 켜진 단추 = 내가 고른 것 (방의 계절을 따르는 중이어도 내 설정을 보여 준다).
    const pick = (label, mode) => {
      const b = document.createElement('button');
      b.className = 'pill-btn small' + (settings.season === mode ? ' active' : '');
      b.textContent = label;
      b.dataset.mode = String(mode);
      b.onclick = () => { festSay = null; festFlash = null; seasonPick(mode); renderFestivalModal(); };
      sp.appendChild(b);
    };
    pick(LY.UI.modeCalendar, LY.MODE_CALENDAR);
    SEASONS.forEach((item, idx) => pick(item.name, idx + 1));
    {
      const b = document.createElement('button');
      b.className = 'pill-btn small';
      b.id = 'btnFestSettings';
      b.textContent = LY.UI.setOpen;
      b.onclick = () => openSettings();
      sp.appendChild(b);
    }
    const U = FS.UI;
    setText(arenaEl('festTitle'), U.title);
    setText(arenaEl('festSeasonHead'), U.seasonHead);
    setText(arenaEl('festSeasonInfo'), `${LY.modeLine(settings.season, seasonsDay(), seasonIdx, roomSeason >= 0)} · ${U.seasonInfo}`);
    setText(arenaEl('btnLaunchFirework'), U.fireworkButton);
    setText(arenaEl('festFireworkInfo'), U.fireworkInfo);

    const body = arenaEl('festivalBody');
    if (!body) return;
    const q = festQ(), si = seasonIdx, f = FS.FESTIVALS[si];
    const card = festCard(), stamps = festStamps(), rank = festRank();
    const wait = festStageWait(), inPlaza = festInPlaza();
    const bar = (ratio, color) =>
      `<div class="bar-track"><div class="bar-fill" style="width:${(Math.max(0, Math.min(1, ratio)) * 100).toFixed(1)}%;background:${color};"></div></div>`;
    const PINK = '#ee7ea4', GOLD = '#e8a52e';

    // 축제지기의 한마디와 방금 한 일의 결과
    let html = `<div class="quest-say fest-say"><b>${esc(FS.HOST_NAME)}</b><span>${esc(festSay || FS.hostLine(si, stamps, wait, q.met))}</span></div>`;
    if (festFlash) html += `<div class="quest-flash${festFlash.good ? ' good' : ''}">${esc(festFlash.text)}</div>`;
    if (!inPlaza) {
      html += `<div class="quest-away"><span>${esc(U.away)}</span><button class="pill-btn small accent" data-fest="visit">${esc(U.visit)}</button></div>`;
    }

    // 축제 등급
    html += '<div class="quest-rank fest-rank">'
      + `<div class="quest-rank-head"><strong>${esc(FS.rankHead(rank))}</strong><span class="small-note">${esc(FS.rankLine(q.fame))}</span></div>`
      + bar(FS.rankProgress(q.fame), PINK)
      + `<div class="small-note">${esc(FS.perkText(rank))}</div>`
      + '</div>';

    // 축제 도장판: 미션 5개 (섬 활동 · 육성 · 농장)
    html += `<div class="challenge-title section"><h3>${esc(f.name)} · ${esc(U.cardHead)}</h3><span class="gold-text">${esc(FS.cardCount(stamps))}</span></div>`
      + `<p class="small-note">${esc(FS.cardInfo())}</p><div class="fest-grid">`;
    const have = festOfferHave();
    f.missions.forEach((m, i) => {
      const done = FS.missionDone(si, i, card);
      const isOffer = m.kind === FS.EV.OFFER;
      const cur = done ? m.count : isOffer ? Math.min(m.count, have) : card[i];
      const canOffer = isOffer && !done && have >= m.count;
      const state = done ? U.stateStamped : canOffer ? U.stateCanOffer : U.stateNow;
      html += `<div class="quest-card fest-card${done ? ' stamped' : canOffer ? ' ready' : ''}${isOffer ? ' offer' : ''}">`
        + `<div class="quest-card-head"><span class="fest-name"><span class="fest-tag tag${m.tag}">${esc(FS.TAG_NAMES[m.tag])}</span><strong>${esc(m.title)}</strong></span>`
        + `<span class="quest-state${done ? ' done' : canOffer ? ' ready' : ' now'}">${esc(state)}</span></div>`
        + `<div class="quest-line"><b>${esc(U.goal)}</b>${esc(FS.missionGoal(si, i))}</div>`
        + `<div class="quest-progress">${bar(cur / m.count, done ? GOLD : PINK)}<span>${cur}/${m.count}</span></div>`
        + `<div class="quest-line gold-text"><b>${esc(U.reward)}</b>${esc(FS.stampReward(si, i, rank))}</div>`
        + (isOffer && !done
          ? `<div class="quest-actions"><button class="pill-btn small accent" data-fest="offer"${canOffer && inPlaza ? '' : ' disabled'}>${esc(U.offerButton)}</button></div>`
          : '')
        + '</div>';
    });
    html += '</div>';

    // 축제 무대: 육성으로 키운 능력치가 점수가 된다
    const base = festBase(), spirit = festSpirit();
    const range = FS.stageRange(base, growth.stress, spirit);
    const mLo = FS.medalFor(range[0]), mHi = FS.medalFor(range[1]);
    const canStage = stamps >= FS.STAGE_MIN_STAMPS && wait <= 0;
    const stageState = canStage ? U.stateStageReady : stamps < FS.STAGE_MIN_STAMPS ? U.stateStageLocked : U.stateStageWait;
    html += `<div class="challenge-title section"><h3>${esc(U.stageHead)}</h3><span class="small-note">${esc(FS.bestLine(q.best[si], q.shows))}</span></div>`
      + `<div class="quest-card fest-stage${canStage ? ' ready' : ''}">`
      + `<div class="quest-card-head"><strong>${esc(FS.stageTitle(si))}</strong><span class="quest-state${canStage ? ' ready' : ' now'}">${esc(stageState)}</span></div>`
      + `<p class="quest-story">${esc(f.story)}</p>`
      + `<div class="quest-line"><b>${esc(U.formula)}</b>${esc(FS.formulaText(si))}</div>`
      + `<div class="small-note">${esc(FS.scoreLine(base, growth.stress, spirit))}</div>`
      + `<div class="small-note">${esc(FS.spiritLine(stamps, farmRank(), rank))}</div>`
      + `<div class="fest-expect">${esc(FS.expectLine(base, growth.stress, spirit))}</div>`
      + `<div class="fest-status" id="festStageStatus">${esc(festStageStatus())}</div>`
      + `<div class="quest-actions"><button class="pill-btn accent" data-fest="stage"${canStage && inPlaza && schedActiveSlot < 0 ? '' : ' disabled'}>${esc(U.stageButton)}</button></div>`
      + `<div class="small-note">${esc(U.stageInfo)}</div>`
      + `<div class="small-note">${esc(FS.fullBonusInfo())}</div>`
      + '</div>';

    // 메달 기준: 지금 예상되는 메달은 강조하고, 이미 받아 본 메달에는 표시를 한다
    html += `<div class="challenge-title section"><h3>${esc(U.medalHead)}</h3></div><div class="fest-medals">`;
    FS.MEDAL_NAMES.forEach((_, m) => {
      const expected = m >= mLo && m <= mHi;
      html += `<div class="fest-medal medal${m}${expected ? ' expected' : ''}${q.best[si] >= m ? ' got' : ''}">${esc(FS.medalRow(si, m))}</div>`;
    });
    html += '</div>';

    setHtml(body, html);
    festLastKey = festRenderKey();
  }

  /** '축제' 버튼의 알림 점과 열려 있는 축제 창을 지금 상태에 맞춘다 (매 프레임). */
  function updateFestHud() {
    const btn = arenaEl('btnFestival');
    if (btn) btn.classList.toggle('notify', festAlert());
    if (!festModalOpen()) return;
    if (festRenderKey() !== festLastKey) renderFestivalModal();
    const body = arenaEl('festivalBody');
    const statusEl = body ? body.querySelector('#festStageStatus') : null;
    if (statusEl) setText(statusEl, festStageStatus());
  }

  /** 축제 무대의 바닥: 나무 단과 계절 빛깔 융단, 앞쪽 계단 (타일 위, 캐릭터 아래에 그린다) */
  function drawFestStageFloor() {
    const pal = FEST_COLORS[seasonIdx];
    const x0 = STAGE_X - STAGE_HW, y0 = STAGE_Y - STAGE_HH, w = STAGE_HW * 2, h = STAGE_HH * 2;
    ctx.fillStyle = 'rgba(24,52,32,0.20)'; roundRect(x0 - 5, y0 + 5, w + 10, h + 13, 9); ctx.fill();
    // 단의 앞면과 윗면
    ctx.fillStyle = '#96663e'; roundRect(x0, y0 + 8, w, h, 6); ctx.fill();
    ctx.fillStyle = '#e4be8c'; roundRect(x0, y0, w, h, 6); ctx.fill();
    ctx.strokeStyle = '#a87a4c'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(150,104,62,0.42)'; ctx.lineWidth = 1;
    for (let i = 1; i < 7; i++) {
      const lx = x0 + (w * i) / 7;
      ctx.beginPath(); ctx.moveTo(lx, y0 + 3); ctx.lineTo(lx, y0 + h - 3); ctx.stroke();
    }
    // 계절 빛깔 융단
    ctx.fillStyle = pal.carpet; roundRect(x0 + 9, y0 + h * 0.30, w - 18, h * 0.50, 5); ctx.fill();
    ctx.strokeStyle = pal.trim; ctx.lineWidth = 1.6; ctx.stroke();
    // 길 쪽으로 난 계단
    ctx.fillStyle = '#d2a674'; roundRect(STAGE_X - 17, y0 + h - 1, 34, 7, 2); ctx.fill();
    ctx.fillStyle = '#b88a58'; roundRect(STAGE_X - 21, y0 + h + 5, 42, 7, 2); ctx.fill();
  }

  /** 축제 무대의 뒷배경: 기둥 둘, 계절 빛깔 막, 삼각 깃발 줄, 이름표 (무대 뒤쪽 가장자리에 서 있다) */
  function drawFestStageBack() {
    const pal = FEST_COLORS[seasonIdx];
    const xl = STAGE_X - STAGE_HW + 5, xr = STAGE_X + STAGE_HW - 5, yb = STAGE_Y - STAGE_HH + 4, top = yb - 66;
    // 뒷막과 주름
    ctx.fillStyle = pal.curtain; roundRect(xl, top + 8, xr - xl, 47, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2;
    for (let i = 1; i < 7; i++) {
      const lx = xl + ((xr - xl) * i) / 7;
      ctx.beginPath(); ctx.moveTo(lx, top + 13); ctx.lineTo(lx, top + 51); ctx.stroke();
    }
    // 막 한가운데의 둥근 문장과 계절 무늬
    const ex = STAGE_X, ey = top + 33;
    ctx.fillStyle = 'rgba(255,252,240,0.94)'; ctx.beginPath(); ctx.arc(ex, ey, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = pal.trim; ctx.lineWidth = 1.6; ctx.stroke();
    if (seasonIdx === 0) {
      // 봄: 꽃잎 다섯 장
      ctx.fillStyle = '#f48aae';
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        ctx.beginPath(); ctx.arc(ex + Math.cos(a) * 5.2, ey + Math.sin(a) * 5.2, 3.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(ex, ey, 2.4, 0, Math.PI * 2); ctx.fill();
    } else if (seasonIdx === 1) {
      // 여름: 터지는 불꽃
      ctx.strokeStyle = '#ff6e7a'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * 3, ey + Math.sin(a) * 3); ctx.lineTo(ex + Math.cos(a) * 8.4, ey + Math.sin(a) * 8.4); ctx.stroke();
      }
      ctx.lineCap = 'butt';
      ctx.fillStyle = '#ffd648'; ctx.beginPath(); ctx.arc(ex, ey, 2.4, 0, Math.PI * 2); ctx.fill();
    } else if (seasonIdx === 2) {
      // 가을: 잘 익은 호박
      ctx.fillStyle = '#ee8024'; ctx.beginPath(); ctx.ellipse(ex, ey + 1.5, 7.4, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c05c12'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(ex, ey - 4); ctx.lineTo(ex, ey + 7); ctx.stroke();
      ctx.strokeStyle = '#4c9a3e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ex, ey - 4.5); ctx.lineTo(ex + 2, ey - 8); ctx.stroke();
    } else {
      // 겨울: 눈 결정
      ctx.strokeStyle = '#5a8ad8'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath(); ctx.moveTo(ex - Math.cos(a) * 8, ey - Math.sin(a) * 8); ctx.lineTo(ex + Math.cos(a) * 8, ey + Math.sin(a) * 8); ctx.stroke();
      }
      ctx.lineCap = 'butt';
    }
    // 기둥과 가로대
    ctx.strokeStyle = '#8a5c36'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(xl, yb); ctx.lineTo(xl, top); ctx.moveTo(xr, yb); ctx.lineTo(xr, top); ctx.stroke();
    ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(xl - 3, top + 5); ctx.lineTo(xr + 3, top + 5); ctx.stroke();
    ctx.lineCap = 'butt';
    // 삼각 깃발 줄
    for (let i = 0; i < 8; i++) {
      const fx = xl + 7 + ((xr - xl - 14) * i) / 7, sway = Math.sin(elapsed * 2.2 + i) * 1.3;
      ctx.fillStyle = pal.flags[i % pal.flags.length];
      ctx.beginPath(); ctx.moveTo(fx - 5.5, top + 7); ctx.lineTo(fx + 5.5, top + 7); ctx.lineTo(fx + sway, top + 18); ctx.closePath(); ctx.fill();
    }
    // 이름표
    ctx.fillStyle = 'rgba(255,250,236,0.95)'; roundRect(STAGE_X - 31, top - 17, 62, 17, 8.5); ctx.fill();
    ctx.strokeStyle = '#a8845c'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = '#563e2a'; ctx.font = 'bold 10.5px "Noto Sans KR", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(FS.UI.stageLabel, STAGE_X, top - 4.5);
  }

  /** 축제지기: 캐릭터 파츠로 그린 사람. 알릴 일이 있으면 머리 위에 느낌표가 뜬다. */
  function drawHost() {
    // 플레이어가 바로 옆(무대 위)에 서면 두 이름표가 겹치므로, 축제지기 이름표를 플레이어 이름표 바로 아래로 내린다.
    const dx = player.x - host.x, dy = player.y - host.y;
    drawHuman(host, false, Math.abs(dx) < 100 && Math.abs(dy) < 20 ? 21 + dy : 0);
    if (!host.bubble && !host.emote && festAlert()) drawQuestMark(host.x, host.y - 76);
  }

  /** 무대 연출: 무대에 선 플레이어를 비추는 조명과 무대 위의 결과 현수막 */
  function drawFestShow() {
    if (!festShow) return;
    const k = Math.max(0, Math.min(1, festShow.t / 0.6, (FS.SHOW_SECS - festShow.t) / 0.3));
    ctx.save();
    ctx.globalAlpha = 0.28 * k;
    ctx.fillStyle = '#fff6c8';
    ctx.beginPath(); ctx.moveTo(PERFORM_X - 9, PERFORM_Y - 152); ctx.lineTo(PERFORM_X + 9, PERFORM_Y - 152);
    ctx.lineTo(PERFORM_X + 34, PERFORM_Y + 4); ctx.lineTo(PERFORM_X - 34, PERFORM_Y + 4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(PERFORM_X, PERFORM_Y + 4, 34, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = k;
    const col = MEDAL_COLORS[Math.max(0, Math.min(MEDAL_COLORS.length - 1, festShow.medal))];
    const text = FS.showBanner(festShow.season, festShow.score, festShow.medal);
    ctx.font = 'bold 14px "Noto Sans KR", sans-serif';
    const w = Math.max(150, ctx.measureText(text).width + 34);
    const bx = STAGE_X, by = STAGE_Y - STAGE_HH - 128 - Math.sin(elapsed * 3.2) * 2.5;
    // 좁은 화면(휴대폰)에서는 위쪽의 결과 안내가 현수막 자리를 덮는다. 안내에 같은 결과가 적혀 있으니 그동안은 현수막을 그리지 않는다.
    if (!toastCovers(bx - w / 2, by - 15, w, 30)) {
      ctx.fillStyle = 'rgba(48,36,24,0.20)'; roundRect(bx - w / 2, by - 12, w, 30, 15); ctx.fill();
      ctx.fillStyle = col.bg; roundRect(bx - w / 2, by - 15, w, 30, 15); ctx.fill();
      ctx.strokeStyle = col.line; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = col.fg; ctx.textAlign = 'center'; ctx.fillText(text, bx, by + 5);
    }
    ctx.restore();
  }

  /** 화면 위쪽에 떠 있는 안내가 월드 좌표의 사각형(x, y, w, h)을 덮고 있는지 잰다. */
  function toastCovers(x, y, w, h) {
    const shown = toastEl && toastEl.classList && typeof toastEl.classList.contains === 'function'
      && !toastEl.classList.contains('hidden') && typeof toastEl.getBoundingClientRect === 'function';
    const r = shown ? toastEl.getBoundingClientRect() : null;
    if (!r || !(r.height > 0)) return false;
    const sx = (wx) => window.innerWidth / 2 + (wx - camX) * viewZoom;
    const sy = (wy) => window.innerHeight / 2 + (wy - camY) * viewZoom;
    return sx(x) < r.right + 4 && sx(x + w) > r.left - 4 && sy(y) < r.bottom + 4 && sy(y + h) > r.top - 4;
  }

  /**
   * 화면 점검용: 주소 끝에 ?open=festival 을 적으면 축제 창을 연 채로, ?open=stage 를 적으면 축제 무대 앞에서 시작한다.
   * &at=new|mid|offer|ready|full|wait|gold|show 와 &season=0~3 을 덧붙이면 그 장면에 맞게 꾸민 진행 상황을 보여 준다.
   * 꾸민 장면에서는 저장하지 않으므로 실제 진행 상황은 그대로다.
   */
  function festOpenAtStart(openWindow, at, seasonParam) {
    const preset = at || '';
    const wanted = parseInt(seasonParam, 10);
    if (wanted >= 0 && wanted < SEASONS.length) {
      // 주소로 고른 계절은 이번 화면에서만 손으로 고른 것으로 친다 (기기 설정에는 적지 않는다). 그래야 달력의 계절로 되돌아가지 않는다.
      settings.season = wanted + 1;
    }
    if (wanted >= 0 && wanted < SEASONS.length && wanted !== seasonIdx) {
      seasonIdx = wanted;
      netRefresh(seasonIdx);
      audio.setSeason(SEASONS[seasonIdx].id);
    }
    const s = seasonIdx;
    if (preset) {
      saveDisabled = true;
      const q = defaultFestival();
      q.met = preset !== 'new';
      const ms = FS.FESTIVALS[s].missions;
      // 앞에서부터 n 개는 도장을 찍고, half 면 그다음 미션을 절반쯤 채운다.
      const fill = (n, half) => ms.map((m, i) => (i < n ? m.count : i === n && half ? Math.floor(m.count / 2) : 0));
      const allStats = (v) => { STAT_KEYS.forEach(k => { growth[k] = v; }); };
      if (preset === 'mid') { q.cards[s] = fill(2, true); q.fame = 20; }
      else if (preset === 'offer') {
        q.cards[s] = fill(2, true); q.fame = 30;
        inventory = [];
        farmGiveCrop(FS.FESTIVALS[s].offerCrop, 0, FS.offerNeed(s)[FS.FESTIVALS[s].offerCrop]);
      } else if (preset === 'ready') { q.cards[s] = fill(3, false); q.fame = 45; }
      else if (preset === 'full' || preset === 'show') { q.cards[s] = fill(5, false); q.fame = 130; allStats(60); growth.stress = 20; }
      else if (preset === 'wait') { q.cards[s] = fill(3, false); q.fame = 70; q.best[s] = 1; q.shows = 2; q.stageReadyAt = cdAfter(75); }
      else if (preset === 'gold') { q.cards[s] = fill(5, false); q.fame = 320; q.best = [3, 2, 4, 1]; q.shows = 9; allStats(120); growth.stress = 20; }
      growth.festival = q;
    }
    // 축제 무대 앞에 선다
    festStandAtStage();
    player.bubble = null; player.emote = null;
    updateStatusHud();
    if (preset === 'show') festPerform();
    else if (openWindow) { festSay = null; festFlash = null; openModal('modalFestival'); }
    updateFestHud();
  }

  // ---- 나뭇잎 수첩: 섬 도감 · 나뭇잎 박물관 · 오늘의 할 일 · 스탬프 교환 ----
  // 규칙·표·문구는 collection.js(LeafCollection)와 daily.js(LeafDaily)에 있고, 여기서는 게임 상태·화면·소리와 잇는다.
  // 수첩은 벨·가구처럼 플레이어의 재산이라 육성 기록과 따로 저장되고, '처음부터 다시 육성하기'에도 그대로 남는다.

  const JOURNAL_MSG_EMOTE = '감정표현으로 인사했어요!';
  const JOURNAL_MSG_TALK = '박물관지기 솔과 이야기했어요!';
  /** 희귀도(작물은 품질)별 빛깔: 일반 · 고급 · 희귀 · 전설 */
  const JOURNAL_RARITY_COLORS = ['#7f93a3', '#3f8fd6', '#a45fd8', '#e09a16'];
  const JOURNAL_STAMP_SVG = '<svg class="stamp-ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.2" fill="#3f9a5c"/>'
    + '<path d="M8 3c2.7 1.4 3.7 3.8 2.7 6.6-.5 1.3-1.4 2.3-2.7 3-1.3-.7-2.2-1.7-2.7-3C4.3 6.8 5.3 4.4 8 3z" fill="#f2ffe2"/>'
    + '<path d="M8 5.2v6.6" stroke="#3f9a5c" stroke-width=".9" fill="none"/></svg>';
  /** 도감 칸의 그림: 물고기 · 나비 · 작물 · 열매 실루엣 (희귀도 색으로 칠한다) */
  const JOURNAL_CAT_SVG = [
    '<path d="M1 8c2-3.3 6.2-4.3 9.2-2.2L14.6 3v10l-4.4-2.8C7.2 12.3 3 11.3 1 8z"/><circle cx="4.6" cy="7.3" r=".9" fill="#fff"/>',
    '<path d="M8 8C6.2 3.2 1 2.4 1.4 6.4 1.7 9 5 9 8 8zM8 8c1.8-4.8 7-5.6 6.6-1.6C14.3 9 11 9 8 8zM8 8c-2.2.6-5 2.6-3.6 5 1 1.6 3.2-1 3.6-5zM8 8c2.2.6 5 2.6 3.6 5-1 1.6-3.2-1-3.6-5z"/>',
    '<path d="M8 15.2c-2.6-3-3.6-6-2.5-8.6h5c1.1 2.6.1 5.6-2.5 8.6z"/><path d="M7.4 6.2C6.6 4.2 5.2 3 3.2 2.8c.6 1.8 1.8 3 3.6 3.6zM8.6 6.2c.8-2 2.2-3.2 4.2-3.4-.6 1.8-1.8 3-3.6 3.6zM7.5 1h1v5h-1z"/>',
    '<circle cx="8" cy="9.6" r="5.3"/><path d="M8.2 4.6c.3-2 1.7-3.3 3.8-3.4-.2 2-1.6 3.3-3.8 3.4z"/>',
  ];

  /** 지금 보는 탭: 0 오늘의 할 일, 1 도감, 2 스탬프 교환 ('수첩' 버튼은 마지막에 본 탭으로 연다) */
  let journalTab = 0;
  /** 도감 탭 맨 위에 보여 줄 솔의 한마디 (없으면 지금 상황에 맞는 말을 고른다) */
  let journalSay = null;
  /** 수첩 창에서 방금 한 일의 결과 { text, good } */
  let journalFlash = null;
  /** 잠시 뒤에 따로 띄울 안내 { t: 남은 초, msg } (다섯 개를 모두 마쳤을 때) */
  let journalQueue = null;
  let journalClock = 0;
  let journalLastKey = '';
  /** 도감 탭에서 펼쳐 둔 갈래 (물고기 · 나비 · 작물 · 열매·꽃) */
  const journalCatOpen = [true, true, true, true];

  function journalWinter() { return SEASONS[seasonIdx].id === 'winter'; }
  function journalInNorth() { return !isIndoors && regionAt(player.x, player.y).id === 'north'; }
  /** 지금 가방에서 기증할 수 있는 도감 번호들 */
  function journalDonatable() { return LC.donatable(journal.collection.state, journalBag()); }
  /** '수첩' 버튼의 금빛 점: 기증할 것이 있음 · 오늘의 판을 아직 안 봄 · 솔과 인사 전 */
  function journalAlert() {
    return journalKeeperAlert() || journal.daily.seenDayNo !== journal.daily.dayNo || albumAlert() || advAlert();
  }
  /** 솔 머리 위와 미니맵의 금빛 표시: 기증할 것이 있거나 아직 인사 전 */
  function journalKeeperAlert() { return !journal.collection.met || journalDonatable().length > 0; }

  /** 가방에 들어온 물건을 도감에 적는다. 처음 적힌 물건이면 안내 끝에 붙일 말을 돌려준다. */
  function journalDiscover(name) {
    const i = LC.entryIndex(name);
    if (i < 0) return '';
    const c = journal.collection;
    c.count[i] = Math.min(LC.COUNT_MAX, c.count[i] + 1);
    if (c.state[i] !== 0) return '';
    c.state[i] = 1;
    return LC.discoveryNote(LC.foundCount(c.state));
  }
  /**
   * 불운 구제: 묶음(낚시터 3곳·작물 4종)에서 오래 헛걸음했으면 아직 없는 칸만 나오게 뽑는다.
   * 난수는 평소처럼 한 번만 쓴다. 돌려주는 값은 가중치 표의 칸 번호.
   */
  function journalMercyPick(group, weights, r) {
    const c = journal.collection;
    const needed = LC.neededMask(group, c.state, journalBag());
    const limit = LC.MERCY_LIMIT[group];
    const idx = LC.pickWithMercy(weights, needed, c.dry[group], limit, r);
    c.dry[group] = LC.afterCatch(c.dry[group], !!needed[idx], needed.some(Boolean), limit);
    return idx;
  }

  /** 오늘의 판에 반영된 결과를 상태·소리·안내로 옮기고, 그 행동의 안내 끝에 붙일 말을 돌려준다. */
  function journalSettle(r) {
    journal.daily = r.daily;
    if (r.slot < 0) return '';
    const taskId = r.daily.tasks[r.slot];
    if (!r.completed) return LD.progressNote(taskId, r.daily.prog[r.slot]);
    journal.stamps = LD.addStamps(journal.stamps, r.stamps);
    audio.playSfx('stamp');
    if (r.bonus) {
      // 그 행동의 안내를 읽을 틈을 준 뒤에 따로 알린다.
      journalQueue = { t: 3.3, msg: LD.MSG_ALL_DONE };
      addChat(LD.UI.title, LD.MSG_ALL_DONE, true);
    }
    return LD.doneNote(LD.doneCount(r.daily));
  }
  /** 섬에서 한 일을 오늘의 할 일에 반영한다. taskId = 할 일 번호(LD.TASK), units = 양. 안내 끝에 붙일 말을 돌려준다. */
  function journalEvent(taskId, units) { return journalSettle(LD.applyEvent(journal.daily, taskId, units)); }

  /** 날짜가 바뀌었는지 보고(1초마다), 지금 서 있는 지역을 '섬 한 바퀴'에 적고, 솔의 말풍선 시간을 흘려보낸다. */
  function journalTick(dt) {
    if (sol.bubble) { sol.bubble.t -= dt; if (sol.bubble.t <= 0) sol.bubble = null; }
    if (sol.emote) { sol.emote.t -= dt; if (sol.emote.t <= 0) sol.emote = null; }
    if (sol.greetWait > 0) sol.greetWait -= dt;
    if (sol.greetWait <= 0 && !sol.emote && !sol.bubble && journalKeeperAlert() && !isIndoors
      && Math.hypot(sol.x - player.x, sol.y - player.y) < 170) {
      sol.emote = { kind: 'wave', t: 2.6 };
      sol.fx = player.x < sol.x ? -1 : 1;
      sol.greetWait = 18;
    }
    if (journalQueue) {
      journalQueue.t -= dt;
      if (journalQueue.t <= 0) {
        const msg = journalQueue.msg;
        journalQueue = null;
        audio.playSfx('fanfare');
        showToast(msg, 4200);
      }
    }
    journalClock -= dt;
    if (journalClock <= 0) {
      journalClock = 1;
      const today = journalTodayNo();
      if (LD.roll(journal.daily.dayNo, today)) {
        journal.daily = LD.freshBoard(today, journal.daily.seenDayNo, journal.daily.totalDone);
        showToast(LD.MSG_NEW_DAY, 4200);
        saveProgress();
      }
    }
    // 걸어서 지역을 넘으면 이 프레임의 지역 도착 안내가, 빠른 이동과 '…으로 이동' 버튼은 그 자리의 안내가 '섬 한 바퀴'를 함께 적는다.
    // 여기는 그 밖의 길(꾸민 장면 등)로 새 지역에 서 있게 된 경우만 챙긴다. 그때도 지역 안내(관전·농장 안내)를 빼놓지 않는다.
    const here = regionAt(player.x, player.y);
    if (here.id === lastRegionId) {
      const note = journalVisit();
      if (note) showToast(regionArriveText(here) + note);
    }
  }
  /** 지역에 걸어서 도착했을 때의 안내 (서쪽은 관전하는 법, 동쪽은 농장 퀘스트 안내가 붙는다) */
  function regionArriveText(reg) {
    return reg.id === 'west'
      ? `${reg.name}에 도착했어요! V 키로 투기장 경기를 관전해 보세요!`
      : reg.id === 'east' ? `${reg.name}에 도착했어요!${FQ.arriveNote(farmQ().chapter)}`
        : `${reg.name}에 도착했어요!`;
  }
  /** 세계 지도의 빠른 이동으로 도착했을 때의 안내 */
  function regionTravelText(reg) {
    return reg.id === 'west'
      ? `${reg.name}${LX.euro(reg.name)} 이동했어요! V 키나 "투기장 관전하기" 버튼으로 경기를 관전해 보세요!`
      : reg.id === 'east' ? `${reg.name}${LX.euro(reg.name)} 이동했어요!${FQ.arriveNote(farmQ().chapter)}`
        : `${reg.name}${LX.euro(reg.name)} 이동했어요!`;
  }
  /**
   * 지금 서 있는 지역을 '섬 한 바퀴'에 적고, 안내 끝에 붙일 말을 돌려준다 (달라진 게 없으면 빈 글).
   * 판이 생길 때 서 있던 곳은 조용히 적는다.
   */
  function journalVisit() {
    if (isIndoors) return '';
    const fresh = journal.daily.visited === 0;
    const r = LD.applyVisit(journal.daily, REGIONS.indexOf(regionAt(player.x, player.y)));
    if (r.daily === journal.daily) return '';
    const note = journalSettle(r);
    // 스탬프를 받았을 때만 바로 저장한다 (들른 곳 기록은 다음 저장 때 함께 적힌다. 구경용 장면에서 저장이 생기지 않게).
    if (r.completed) saveProgress();
    return fresh && !r.completed ? '' : note;
  }

  /** 수첩 창에서 한 일의 결과를 창 안과 화면 위 안내에 함께 알린다. */
  function journalTell(text, good) {
    journalFlash = { text, good };
    showToast(text);
    refreshJournalModalIfOpen();
  }

  /** 플레이어 가까이에 박물관지기가 있는가 */
  function journalNearKeeper() { return !isIndoors && Math.hypot(sol.x - player.x, sol.y - player.y) < LC.TALK_REACH; }

  /** 박물관지기에게 말을 건다(박물관 문도 같다): 한마디를 듣고 수첩의 도감 탭이 열린다. */
  function journalTalkKeeper() {
    const c = journal.collection;
    const line = LC.keeperLine(c.state, journalDonatable().length, c.met, journalWinter());
    sol.bubble = { text: line, t: 6.5 };
    sol.emote = { kind: c.met ? 'joy' : 'wave', t: 3.5 };
    sol.fx = player.x < sol.x ? -1 : 1; // 말을 건 쪽을 바라본다
    audio.playSfx('chat');
    addChat(sol.name, line);
    c.met = true;
    const note = journalEvent(LD.TASK.MUSEUM, 1);
    if (note) showToast(JOURNAL_MSG_TALK + note);
    saveProgress();
    journalSay = line;
    journalFlash = null;
    journalTab = 1;
    openModal('modalJournal');
  }

  /** 수첩의 '박물관으로 이동': 박물관 앞, 솔 옆에 선다 (창은 그대로 열어 둔다). */
  function journalStandAtMuseum() {
    player.x = LC.VISIT_SPOT[0] * TILE; player.y = LC.VISIT_SPOT[1] * TILE;
    const dx = sol.x - player.x, dy = sol.y - player.y, d = Math.hypot(dx, dy) || 1;
    player.fx = dx / d; player.fy = dy / d;
    player.walkTarget = null; fishing = null; lastRegionId = 'north';
    camX = player.x; camY = player.y;
  }
  function journalGoVisit() {
    if (arena.spectating) return;
    if (isIndoors) toggleHouse();
    journalStandAtMuseum();
    audio.playSfx('door');
    updateStatusHud();
    journalFlash = { text: LC.MSG_VISIT, good: true };
    showToast(LC.MSG_VISIT + journalVisit());
    refreshJournalModalIfOpen();
  }

  /** 가방에서 그 수집품 1개를 꺼낸다. */
  function journalTakeFromBag(i) {
    return bagTake(LC.ENTRIES[i].name, 1);
  }
  /**
   * 칸을 다 채웠는데 아직 보상을 받지 않은 세트의 보상을 준다 (세트마다 한 번).
   * 벨·능력치·트로피·한정 물건을 주고 일기와 채팅에 적는다. 보상을 준 세트 번호들을 돌려준다.
   */
  function journalGrantSets() {
    const c = journal.collection;
    const ready = LC.setsReady(c.state, c.sets);
    for (const i of ready) {
      const s = LC.SETS[i];
      c.sets[i] = true;
      bells += s.bells;
      applyGain(s.gain);
      if (s.trophy) addTrophy(s.trophy);
      if (s.gift === 1) ownedIndoor.fishtank = (ownedIndoor.fishtank || 0) + 1;
      else if (s.gift === 2) ownedIndoor.bugframe = (ownedIndoor.bugframe || 0) + 1;
      else if (s.gift === 3) journal.unlocks[LD.MUSEUM_UNLOCK] = true;
      pushDiary(LC.setDiary(i));
      addChat(LC.MUSEUM_LABEL, LC.setToast(i), true);
    }
    if (ready.length) {
      const last = ready[ready.length - 1];
      const line = LC.setLine(last);
      journalSay = line;
      sol.bubble = { text: line, t: 7 };
      sol.emote = { kind: 'heart', t: 4 };
      player.emote = { kind: 'sparkle', t: 3 };
      spawnParticles(sol.x, sol.y - 30, '#ffd65c', 16);
      audio.playSfx('fanfare');
      if (isIndoors) renderIndoorDock();
      updateStatusHud(); refreshGrowthModalIfOpen();
    }
    return ready;
  }
  /** 수집품 하나를 박물관에 건넨다 (안내 없이 상태만 바꾼다). */
  function journalGive(i) {
    const c = journal.collection;
    if (c.state[i] === 2 || !journalTakeFromBag(i)) return false;
    c.state[i] = 2;
    if (c.count[i] === 0) c.count[i] = 1;
    journal.stamps = LD.addStamps(journal.stamps, 1);
    return true;
  }
  /** 도감 칸의 '기증': 북쪽 설산에서만 된다. 칸마다 한 번, 스탬프 1개. */
  function journalDonate(i) {
    const c = journal.collection;
    if (!(i >= 0 && i < LC.ENTRY_COUNT)) return false;
    if (!journalInNorth()) { journalTell(LC.MSG_NEED_REGION, false); return false; }
    if (c.state[i] === 2) { journalTell(LC.MSG_ALREADY, false); return false; }
    if (!journalGive(i)) { journalTell(LC.MSG_NOT_IN_BAG, false); return false; }
    c.met = true;
    const line = LC.donateLine(i);
    journalSay = line;
    sol.bubble = { text: line, t: 6.5 };
    sol.emote = { kind: LC.ENTRIES[i].rarity >= 2 ? 'sparkle' : 'joy', t: 3.5 };
    audio.playSfx('place');
    const sets = journalGrantSets();
    saveProgress();
    journalFlash = { text: LC.donateToast(i), good: true };
    showToast(sets.length ? LC.setToast(sets[sets.length - 1]) : LC.donateToast(i), sets.length ? 5200 : 3200);
    refreshJournalModalIfOpen();
    return true;
  }
  /** '모두 기증': 가방에 있는 새 수집품을 한 번에 건넨다. */
  function journalDonateAll() {
    if (!journalInNorth()) { journalTell(LC.MSG_NEED_REGION, false); return 0; }
    const list = journalDonatable();
    if (!list.length) { journalTell(LC.MSG_NOTHING, false); return 0; }
    let n = 0, best = list[0];
    for (const i of list) {
      if (!journalGive(i)) continue;
      n++;
      if (LC.ENTRIES[i].rarity > LC.ENTRIES[best].rarity) best = i;
    }
    journal.collection.met = true;
    const line = LC.donateLine(best);
    journalSay = line;
    sol.bubble = { text: line, t: 6.5 };
    sol.emote = { kind: 'joy', t: 3.5 };
    audio.playSfx('place');
    const sets = journalGrantSets();
    saveProgress();
    journalFlash = { text: LC.donateAllToast(n), good: true };
    showToast(sets.length ? LC.setToast(sets[sets.length - 1]) : LC.donateAllToast(n), sets.length ? 5200 : 3200);
    refreshJournalModalIfOpen();
    return n;
  }
  /** '처음부터 다시 육성하기' 뒤: 이미 채운 박물관 세트의 트로피만 다시 단다 (벨·능력치는 다시 주지 않는다). */
  function journalRestoreTrophies() {
    LC.SETS.forEach((s, i) => { if (s.trophy && journal.collection.sets[i]) addTrophy(s.trophy); });
  }

  /** 스탬프 교환: 꾸미기 파츠는 한 번, 가구는 여러 번. */
  function journalBuy(i) {
    const it = LD.SHOP[i];
    if (!it) return false;
    const st = LD.canBuy(i, journal.stamps, journal.unlocks);
    if (st === 2) { journalTell(LD.MSG_OWNED, false); return false; }
    if (st === 1) { journalTell(LD.buyShortToast(i, journal.stamps), false); return false; }
    journal.stamps -= it.cost;
    if (it.type === 0) journal.unlocks[it.unlock] = true;
    else if (it.type === 1) ownedFurn[it.furn] = (ownedFurn[it.furn] || 0) + 1;
    else ownedIndoor[it.furn] = (ownedIndoor[it.furn] || 0) + 1;
    audio.playSfx('coin');
    saveProgress();
    if (isIndoors) renderIndoorDock();
    journalTell(LD.buyToast(i), true);
    return true;
  }
  /** 한정 가구를 지금 몇 개 가졌는가 (가방에 든 수 + 놓아 둔 수) */
  function journalFurnOwned(it) {
    if (it.type === 1) return (ownedFurn[it.furn] || 0) + furniture.filter(f => f.custom && f.kind === it.furn).length;
    return (ownedIndoor[it.furn] || 0) + house.items.filter(h => h.kind === it.furn).length;
  }

  function journalModalOpen() {
    const el = arenaEl('modalJournal');
    return !!el && !el.classList.contains('hidden') && !backdrop.classList.contains('hidden');
  }
  function refreshJournalModalIfOpen() { if (journalModalOpen()) renderJournalModal(); }
  /** 수첩 창을 그 탭으로 연다 (tab 을 주지 않으면 마지막에 본 탭). */
  function journalOpenModal(tab) {
    if (tab === 0 || tab === 1 || tab === 2 || tab === 3 || tab === 4 || tab === 5 || tab === 6) journalTab = tab;
    storyTabFlash = null;
    storyGuide(6);
    journalSay = null;
    journalFlash = null;
    audio.playSfx('pop');
    openModal('modalJournal');
  }
  /** 수첩 창의 탭을 바꾼다. */
  function journalSetTab(tab) {
    if (tab !== 0 && tab !== 1 && tab !== 2 && tab !== 3 && tab !== 4 && tab !== 5 && tab !== 6) return;
    journalTab = tab;
    storyTabFlash = null;
    journalFlash = null;
    audio.playSfx('pop');
    renderJournalModal();
  }
  /** T(할 일)·B(도감)·L(앨범) 키: 닫혀 있으면 그 탭으로 열고, 그 탭을 보고 있으면 닫고, 다른 탭이면 그 탭으로 바꾼다. */
  function journalKey(tab) {
    if (!journalModalOpen()) journalOpenModal(tab);
    else if (journalTab === tab) { audio.playSfx('pop'); closeModals(); }
    else journalSetTab(tab);
  }

  function journalRenderKey() {
    const d = journal.daily;
    return JSON.stringify([
      journalTab, journal.stamps, journal.unlocks, journal.collection.state, journal.collection.count, journal.collection.sets,
      d.dayNo, d.prog, d.done, d.bonus, d.totalDone, journalBag(), journalInNorth(), journalWinter(),
      journalTab === 0 ? Math.ceil(LD.secsUntilNext(Date.now(), journalTzMin()) / 60) : 0,
      journalTab === 2 ? LD.SHOP.map(it => (it.type === 0 ? 0 : journalFurnOwned(it))) : 0,
      journalSay, journalFlash && journalFlash.text, journalCatOpen,
      journalTab === 3 ? albumRenderKey() : 0,
      journalTab === 4 ? advRenderKey() : 0,
      journalTab === 5 ? storyTabKey() : 0,
      journalTab === 6 ? decorTabKey() : 0,
      journalTab === 1 ? [seasons.found, seasons.sets, seasons.all, seasons.gift, seasons.keeps, seasonsDay(), seasonIdx] : 0,
    ]);
  }
  function journalBarHtml(value, max) {
    const p = Math.max(0, Math.min(100, Math.round(100 * value / Math.max(1, max))));
    return `<span class="journal-bar"><span style="width:${p}%"></span></span>`;
  }
  function journalTasksHtml() {
    const U = LD.UI, d = journal.daily;
    const doneToday = LD.doneCount(d);
    let html = `<div class="journal-head"><b>${esc(LD.headLine(d.dayNo, doneToday))}</b>`
      + `<span class="small-note">${esc(LD.untilText(LD.secsUntilNext(Date.now(), journalTzMin())))}</span></div>`
      + '<div class="journal-tasks">';
    d.tasks.forEach((taskId, slot) => {
      const t = LD.TASKS[taskId];
      const done = d.done[slot];
      html += `<div class="journal-task ${done ? 'done' : 'now'}">`
        + `<span class="jt-mark">${done ? '✔' : '▶'}</span>`
        + `<span class="jt-cat cat${t.cat}">${esc(LD.CAT_NAMES[t.cat])}</span>`
        + `<span class="jt-name">${esc(t.name)}</span>`
        + `<span class="jt-goal">${esc(t.goal)}</span>`
        + `<span class="jt-count">${d.prog[slot]}/${t.count}</span>`
        + `<span class="jt-state">${done ? esc(U.stateDone) : journalBarHtml(d.prog[slot], t.count)}</span>`;
      html += '</div>';
    });
    html += '</div>'
      + `<div class="journal-bonus${d.bonus ? ' got' : ''}"><span>${esc(d.bonus ? U.bonusGot : U.bonusInfo)}</span>`
      + `<span class="journal-bonus-bar">${journalBarHtml(doneToday, LD.BOARD_SIZE)} ${doneToday}/${LD.BOARD_SIZE}</span></div>`
      + `<div class="small-note">${esc(U.restInfo)}</div>`
      + `<div class="small-note">${esc(LD.totalDoneLine(d.totalDone))}</div>`;
    return html;
  }
  function journalCellHtml(i, bag) {
    const U = LC.UI, c = journal.collection, e = LC.ENTRIES[i];
    const st = c.state[i];
    const color = JOURNAL_RARITY_COLORS[Math.min(3, e.rarity)];
    let html = `<div class="journal-cell s${st}" data-entry="${i}">`
      + `<svg class="jc-icon" viewBox="0 0 16 16" aria-hidden="true" fill="${st === 0 ? '#c9d2d8' : color}">${JOURNAL_CAT_SVG[e.cat]}</svg>`
      + `<div class="jc-name">${esc(st === 0 ? U.unknown : e.name)}</div>`
      + `<div class="jc-grade" style="color:${color}">${esc(LC.gradeName(i))}</div>`;
    if (st === 0) html += `<div class="jc-info">${esc(e.place)}</div>`;
    else if (st === 2) html += `<div class="jc-state">${esc(U.shown)}</div><div class="jc-info">${esc(LC.countText(i, c.count[i]))}</div>`;
    else {
      html += bag[i] > 0
        ? `<button class="pill-btn small accent" data-journal="donate" data-entry="${i}">${esc(U.donate)}</button>`
        : `<div class="jc-info">${esc(U.notInBag)}</div>`;
      html += `<div class="jc-info">${esc(LC.countText(i, c.count[i]))}</div>`;
    }
    return html + '</div>';
  }
  function journalSetHtml(i) {
    const U = LC.UI, c = journal.collection, s = LC.SETS[i];
    const got = c.sets[i];
    return `<div class="journal-set${got ? ' got' : ''}"><span class="js-title">${esc(s.name)} ${LC.setProgress(c.state, i)}/${s.count}</span>`
      + `<span class="js-reward">${got ? esc(U.rewardGot) : `${esc(U.reward)}: ${esc(LC.setRewardText(i))}`}</span></div>`;
  }
  function journalBookHtml() {
    const U = LC.UI, c = journal.collection;
    const bag = journalBag();
    const list = LC.donatable(c.state, bag);
    const inNorth = journalInNorth();
    const say = journalSay || LC.keeperLine(c.state, list.length, c.met, journalWinter());
    let html = `<div class="quest-say"><b>${esc(LC.KEEPER_NAME)}</b><span>${esc(say)}</span></div>`
      + '<div class="journal-top">'
      + `<span class="journal-count">${esc(LC.countLine(c.state))}</span>`;
    if (list.length > 0) html += `<button class="pill-btn accent" data-journal="donateAll">${esc(LC.donateAllLabel(list.length))}</button>`;
    if (!inNorth) html += `<span class="small-note journal-away">${esc(U.away)}</span><button class="pill-btn" data-journal="visit">${esc(U.visit)}</button>`;
    html += '</div>';
    if (journalFlash) html += `<div class="quest-flash ${journalFlash.good ? 'good' : 'bad'}">${esc(journalFlash.text)}</div>`;
    LC.CAT_NAMES.forEach((name, cat) => {
      const [from, count] = LC.CAT_RANGE[cat];
      const open = journalCatOpen[cat];
      html += `<button class="journal-cat" data-journal="cat" data-cat="${cat}" aria-expanded="${open}">`
        + `<span class="jcat-mark">${open ? '▼' : '▶'}</span><b>${esc(name)} ${count}</b>`
        + `<span class="jcat-prog">${esc(LC.catProgress(cat, c.state))}</span>`
        + (cat === 1 && journalWinter() ? `<span class="jcat-note">${esc(LC.WINTER_NOTE)}</span>` : '')
        + '</button>';
      // 겨울에는 예전 나비 여덟 마리가 숨는다: 그 자리에서 계절을 고를 수 있게 한다.
      if (cat === 1 && journalWinter()) html += `<div class="jcat-season"><span class="small-note">${esc(LY.UI.winterNet)}</span><button class="pill-btn small" data-journal="season">${esc(LD.UI.seasonButton)}</button></div>`;
      if (!open) return;
      html += '<div class="journal-sets">';
      LC.CAT_SETS[cat].forEach(si => { html += journalSetHtml(si); });
      html += '</div><div class="journal-grid">';
      for (let k = 0; k < count; k++) html += journalCellHtml(from + k, bag);
      html += '</div>';
    });
    html += `<div class="challenge-title section"><h3>${esc(U.setsHead)}</h3></div>`
      + `<div class="journal-sets">${journalSetHtml(LC.FULL_SET)}</div>`
      + `<div class="small-note">${esc(U.flagInfo)}</div>`;
    return html + seasonsDexHtml();
  }
  /** 수첩 도감 탭의 아래쪽: 계절 도감 14칸과 명절 기념품 (기존 36칸과 따로 센다) */
  function seasonsDexHtml() {
    const U = LY.UI, day = seasonsDay();
    let html = `<div class="challenge-title section"><h3 id="seasonsDexHead">${esc(U.dexHead)}</h3></div>`
      + `<div class="small-note sdex-line">${esc(LY.dexHeadLine(seasons))}</div>`
      + `<div class="small-note">${esc(U.dexNote)} ${esc(U.fishRule)}</div><div class="sdex">`;
    for (const S of LY.dexView(seasons)) {
      html += `<div class="sdex-season${S.done ? ' got' : ''}${S.season === seasonIdx ? ' now' : ''}">`
        + `<div class="sdex-head"><b>${esc(S.name)}</b><span class="small-note">${esc(S.months)}</span><span class="sdex-reward">${esc(S.reward)}</span></div>`;
      for (const r of S.rows) {
        html += `<div class="sdex-row${r.found ? ' found' : ''}"><span class="sdex-dot" style="background:${r.found ? r.color : '#cfc8b8'}"></span>`
          + `<span class="sdex-name">${esc(r.name)}</span><span class="sdex-tag">${esc(r.tag)}</span>`
          + `<span class="sdex-where">${esc(r.where)}</span>`
          + `<span class="sdex-price">${r.found ? `${esc(r.price)} · ${r.n}${esc(U.dexTimes)}` : ''}</span></div>`;
      }
      html += '</div>';
    }
    html += `</div><div class="challenge-title section"><h3>${esc(U.holHead)}</h3></div><div class="small-note">${esc(U.holNote)}</div>`;
    if (!LY.clockOk(seasons, day)) html += `<div class="small-note warn">${esc(U.holPaused)}</div>`;
    html += '<div class="shol">';
    LY.holidayView(seasons, day).forEach((H, h) => {
      html += `<div class="shol-row${H.got ? ' got' : ''}"><span class="sdex-dot" style="background:${H.got ? H.color : '#cfc8b8'}"></span>`
        + `<span class="shol-name">${esc(H.name)}</span><span class="shol-keep">${esc(H.keep)}</span>`
        + `<span class="shol-note">${esc(H.note)}</span><span class="shol-when">${esc(H.when)}</span>`
        + (H.due ? `<button class="pill-btn small accent shol-claim" data-journal="gift" data-h="${h}">${esc(U.holClaim)}</button>` : '') + '</div>';
    });
    return html + '</div>';
  }
  function journalShopHtml() {
    const U = LD.UI;
    let html = `<div class="journal-head"><b>${esc(LD.stampLine(journal.stamps))}</b><span class="small-note">${esc(U.shopInfo)}</span></div>`;
    if (journalFlash) html += `<div class="quest-flash ${journalFlash.good ? 'good' : 'bad'}">${esc(journalFlash.text)}</div>`;
    html += '<div class="journal-shop">';
    LD.SHOP.forEach((it, i) => {
      const st = LD.canBuy(i, journal.stamps, journal.unlocks);
      html += `<div class="journal-shop-row${st === 2 ? ' owned' : ''}">`
        + `<span class="jshop-name">${esc(it.name)}</span>`
        + `<span class="jshop-kind">${esc(it.kind)}</span>`
        + `<span class="jshop-cost">${JOURNAL_STAMP_SVG}<b>${it.cost}</b></span>`
        + '<span class="jshop-act">'
        + (st === 0 ? `<button class="pill-btn small accent" data-journal="buy" data-item="${i}">${esc(U.buy)}</button>`
          : st === 2 ? `<span class="jshop-owned">${esc(U.owned)}</span>`
            : `<span class="jshop-short">${esc(LD.shortText(it.cost - journal.stamps))}</span>`)
        + '</span>'
        + `<span class="jshop-have">${it.type === 0 ? '' : esc(LD.ownedText(journalFurnOwned(it)))}</span>`
        + '</div>';
    });
    html += '</div>'
      + `<div class="small-note">${esc(U.museumOnly)}</div>`
      + `<div class="small-note">${esc(U.shopNote)}</div>`;
    return html;
  }
  function renderJournalModal() {
    const U = LD.UI;
    setText(arenaEl('journalTitle'), U.title);
    setHtml(arenaEl('journalStamps'), `${JOURNAL_STAMP_SVG}<b>${journal.stamps}</b>`);
    const tabs = [[U.tabTasks, U.tabTasksShort], [U.tabBook, U.tabBookShort], [U.tabShop, U.tabShopShort], [LE.UI.tab, LE.UI.tabShort], [LX.UI.tab, LX.UI.tabShort], [`${LT.UI.tab} (G)`, LT.UI.tab], [LG.UI.tab, LG.UI.tabShort]];
    setHtml(arenaEl('journalTabs'), tabs.map(([long, short], i) =>
      `<button class="pill-btn journal-tab${journalTab === i ? ' active' : ''}" data-journal="tab" data-tab="${i}">`
      + `<span class="long">${esc(long)}</span><span class="short">${esc(short)}</span></button>`).join(''));
    // 오늘의 판을 열어 봤으면 '수첩' 버튼의 알림 점을 끈다.
    if (journalTab === 0 && journal.daily.seenDayNo !== journal.daily.dayNo) {
      journal.daily.seenDayNo = journal.daily.dayNo;
      saveProgress();
    }
    // 보상을 아직 받지 못한 세트가 있으면(예전 저장을 고쳐 읽었을 때 등) 창을 열 때 챙겨 준다.
    if (LC.setsReady(journal.collection.state, journal.collection.sets).length && journalGrantSets().length) saveProgress();
    if (advGrantSets()) saveProgress();
    const body = arenaEl('journalBody');
    if (body) body.className = `modal-body journal-body tab${journalTab}`;
    setHtml(body, journalTab === 0 ? journalTasksHtml() : journalTab === 1 ? journalBookHtml() : journalTab === 2 ? journalShopHtml() : journalTab === 3 ? albumHtml() : journalTab === 4 ? advHtml() : journalTab === 5 ? storyTabHtml() : decorTabHtml());
    journalLastKey = journalRenderKey();
  }
  /** 수첩 창 안의 버튼 (탭·기증·모두 기증·이동·교환·계절 바꾸기·갈래 펼치기·앨범) */
  function journalClick(e) {
    const b = e.target && e.target.closest ? e.target.closest('[data-journal]') : null;
    if (!b) return;
    const act = b.dataset.journal;
    if (act === 'tab') journalSetTab(Number(b.dataset.tab));
    else if (act === 'donate') journalDonate(Number(b.dataset.entry));
    else if (act === 'donateAll') journalDonateAll();
    else if (act === 'visit') journalGoVisit();
    else if (act === 'buy') journalBuy(Number(b.dataset.item));
    else if (act === 'season') festOpenModal();
    else if (act === 'gift') seasonsClaim(Number(b.dataset.h));
    else if (act === 'albumHold') endingHold();
    else if (act === 'albumLater') endingSnooze();
    else if (act === 'albumView') endingSetView(Number(b.dataset.view));
    else if (act === 'albumStay') endingStay();
    else if (act === 'albumNewGen') endingNewGeneration();
    else if (act.startsWith('adv')) advClick(act, b);
    else if (act.startsWith('story')) storyTabClick(act, b);
    else if (act === 'decor') { if (!b.disabled) decorAct(b.dataset.id); }
    else if (act === 'cat') {
      const cat = Number(b.dataset.cat);
      if (cat >= 0 && cat < journalCatOpen.length) { journalCatOpen[cat] = !journalCatOpen[cat]; audio.playSfx('pop'); renderJournalModal(); }
    }
  }

  /** 북쪽 설산에 있을 때 도구 줄 위에 보여 줄 한 줄 (없으면 null) */
  function journalTeaser() {
    if (!journalInNorth() || arena.spectating || musicPlay) return null;
    return LC.teaserLine(journal.collection.state, journalDonatable().length);
  }
  /** '수첩' 버튼의 알림 점, 박물관 안내 줄, 열려 있는 수첩 창을 지금 상태에 맞춘다 (매 프레임). */
  function updateJournalHud() {
    const btn = arenaEl('btnJournal');
    if (btn) btn.classList.toggle('notify', journalAlert());
    const teaserEl = arenaEl('museumTeaser');
    if (teaserEl) {
      const teaser = journalTeaser();
      teaserEl.classList.toggle('hidden', !teaser);
      if (teaser) setText(arenaEl('museumTeaserText'), teaser);
    }
    if (!journalModalOpen()) return;
    if (journalRenderKey() !== journalLastKey) renderJournalModal();
  }

  /** 박물관지기 솔: 캐릭터 파츠로 그린 사람. 기증할 것이 있거나 아직 인사 전이면 머리 위에 느낌표가 뜬다. */
  function drawSol() {
    const dx = player.x - sol.x, dy = player.y - sol.y;
    drawHuman(sol, false, Math.abs(dx) < 100 && Math.abs(dy) < 20 ? 21 + dy : 0);
    if (!sol.bubble && !sol.emote && journalKeeperAlert()) drawQuestMark(sol.x, sol.y - 76);
  }

  /** 박물관 지붕의 깃발 4개(물고기·나비·작물·열매)와, 36칸을 다 채웠을 때 문 위에 다는 금빛 나뭇잎 장식 */
  function drawMuseumFlags(c) {
    const lit = LC.flagsLit(journal.collection.state);
    const colors = ['#4aa8e0', '#f08ab8', '#f0b040', '#e86a50'];
    const cx = (c.tx + 1) * TILE, top = (c.ty + 1) * TILE - 78;
    for (let i = 0; i < 4; i++) {
      const x = cx - 39 + i * 26, y = top + Math.abs(i - 1.5) * 9;
      ctx.fillStyle = '#7a5a3a';
      ctx.fillRect(x - 1, y, 2, 22);
      const wave = Math.sin(elapsed * 3 + i) * 1.5;
      ctx.beginPath();
      ctx.moveTo(x + 1, y + 1); ctx.lineTo(x + 14, y + 5 + wave); ctx.lineTo(x + 1, y + 10);
      ctx.closePath();
      ctx.fillStyle = lit[i] ? colors[i] : '#c4ccd4';
      ctx.fill();
      ctx.strokeStyle = lit[i] ? 'rgba(60,40,20,0.55)' : 'rgba(90,100,110,0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    if (LC.isComplete(journal.collection.state)) {
      const lx = cx, ly = (c.ty + 1) * TILE - 6;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.fillStyle = 'rgba(255,220,110,0.35)';
      ctx.beginPath(); ctx.arc(0, 0, 11 + Math.sin(elapsed * 2.4) * 1.5, 0, Math.PI * 2); ctx.fill();
      drawLeafShape(ctx, 0, 0, 9, '#f2c230', '#a87808');
      ctx.restore();
    }
  }

  /**
   * 화면 점검용: 주소 끝에 ?open=journal 을 적으면 수첩 창을 연 채로, ?open=museum 을 적으면 박물관 앞에서 시작한다.
   * &at=new|mid|donate|full|shop|done 을 덧붙이면 그 장면에 맞게 꾸민 수첩을 보여 준다
   * (items · room 은 한정 물건을 한눈에 보는 점검용 장면이다). 꾸민 장면에서는 저장하지 않으므로 실제 진행 상황은 그대로다.
   */
  function journalOpenAtStart(openWindow, at) {
    const preset = at || '';
    let tab = openWindow ? 0 : 1;
    if (preset) {
      saveDisabled = true;
      const today = journalTodayNo();
      const j = { ver: 1, stamps: 0, unlocks: LD.normalizeUnlocks(null), collection: LC.emptyState(), daily: LD.freshBoard(today, 0, 0) };
      const c = j.collection, d = j.daily;
      c.seeded = true;
      c.met = preset !== 'new';
      inventory = [{ name: '사과', count: 3, price: ITEM_BASE_PRICE.get('사과') }, { name: '복숭아', count: 2, price: ITEM_BASE_PRICE.get('복숭아') }];
      const give = (i, n) => {
        const e = LC.ENTRIES[i];
        const ex = inventory.find(x => x.name === e.name && x.price === e.price);
        if (ex) ex.count += n; else inventory.push({ name: e.name, count: n, price: e.price });
      };
      const mark = (list, st) => list.forEach(i => { c.state[i] = st; c.count[i] = 1 + (i * 5) % 12; });
      const finish = (n, half) => {
        d.tasks.forEach((taskId, slot) => {
          const goal = LD.TASKS[taskId].count;
          if (slot < n) { d.prog[slot] = goal; d.done[slot] = true; }
          else if (slot === n && half) d.prog[slot] = Math.floor(goal / 2);
        });
        d.totalDone = n;
        d.seenDayNo = d.dayNo;
      };
      if (preset === 'new') {
        mark([32, 33], 1);
      } else if (preset === 'full' || preset === 'items' || preset === 'room') {
        mark(c.state.map((_, i) => i), 2);
        c.sets = c.sets.map(() => true);
        j.unlocks = j.unlocks.map(() => true);
        j.stamps = 23;
        finish(5, false); d.bonus = true;
        LD.LIMITED_FURN.forEach(([id, , indoor]) => { if (indoor) ownedIndoor[id] = 1; else ownedFurn[id] = 1; });
      } else {
        // mid · donate · shop · done: 발견 14 · 기증 9, 가방에 기증할 것 3가지
        mark([0, 1, 4, 5, 12, 13, 20, 32, 33], 2);
        mark([2, 6, 8, 21, 23], 1);
        [2, 6, 8].forEach(i => give(i, 1));
        j.stamps = preset === 'shop' ? 40 : 12;
        if (preset === 'shop') { j.unlocks[0] = true; ownedFurn.leafpost = 1; }
        if (preset === 'done') { finish(5, false); d.bonus = true; j.stamps = 19; }
        else {
          // 완료 3 (첫째·둘째·넷째) · 진행 중 1 (셋째) · 시작 전 1 (다섯째)
          finish(2, false);
          const goal = (slot) => LD.TASKS[d.tasks[slot]].count;
          d.prog[2] = Math.floor(goal(2) / 2);
          d.prog[3] = goal(3); d.done[3] = true; d.totalDone = 3;
        }
      }
      journal = j;
      if (preset === 'full' || preset === 'items' || preset === 'room') journalRestoreTrophies();
      if (preset === 'full') { player.hat = 7; }
      if (preset === 'items') { player.hat = 6; player.facePart = 5; player.backPart = 5; player.scarfStyle = 6; }
      if (preset === 'full' || preset === 'items') {
        // 한정 야외 가구를 박물관 앞에 놓아 둔다.
        [['leafpost', 33, 9], ['birdhouse', 40, 9]].forEach(([kind, tx, ty]) => {
          if (!isOutdoorTileOccupied(tx, ty) && canPlaceOutdoorFurnTile(tileAt(tx, ty))) { furniture.push({ tx, ty, kind, custom: true }); ownedFurn[kind] = 0; }
        });
      }
      if (preset === 'room') {
        // 한정 실내 가구 4종을 방 한가운데에 나란히 놓는다.
        house.items = house.items.filter(it => !(it.ty === 3 && it.tx >= 2 && it.tx <= 7));
        [['leaflamp', 2], ['stampframe', 4], ['fishtank', 5], ['bugframe', 7]].forEach(([kind, tx]) => {
          house.items.push({ tx, ty: 3, kind }); ownedIndoor[kind] = 0;
        });
      }
      tab = preset === 'shop' ? 2 : (preset === 'donate' || preset === 'full') ? 1 : tab;
    }
    journalStandAtMuseum();
    player.bubble = null; player.emote = null;
    updateStatusHud();
    if (preset === 'room') { if (!isIndoors) toggleHouse(); }
    else if (openWindow) { journalTab = tab; journalSay = null; journalFlash = null; openModal('modalJournal'); }
    updateJournalHud();
  }

  // ---- 성장 엔딩·앨범 · 콘테스트 라이벌 ----
  // 규칙·표·문구는 ending.js(LeafEnding) · rival.js(LeafRival)에 있고, 여기서는 게임 상태·화면·소리와 잇는다.
  // 앨범(album)은 수첩처럼 육성 기록과 따로 저장되고, 발표회 진행 상태(growth.run)와 라이벌 인연(growth.rivals)은
  // 육성 기록과 함께 저장되고 함께 처음으로 돌아간다. 데스크톱 버전의 src/ending_app.rs 와 같은 일을 한다.

  /** 앨범 탭에서 지금 보는 것: 0 앨범, 1 엔딩 장면, 2 새 세대 확인 */
  let albumView = 0;
  /** 라이벌이 방금 답으로 돌려준 말 (종목별, 없으면 지금 상황에 맞는 한마디를 보여 준다) */
  let rivalSay = [null, null, null, null];

  function growthStats6() { return STAT_KEYS.map(k => growth[k]); }
  function endingDay() { return Math.min(growth.day, 9999999); }
  /** 지금의 육성 기록에서 엔딩 판정에 쓰는 값을 모은다. */
  function endingInput() {
    const legend = B.LEAGUES[B.LEAGUES.length - 1].name;
    const maxPoints = B.FRIEND_POINTS_PER_HEART * B.FRIEND_MAX_HEARTS;
    return {
      stats: growthStats6(),
      bestFriends: growth.friendship.filter(p => p >= maxPoints).length,
      trophies: growth.trophies.length,
      cups: growth.contestLeague.reduce((a, b) => a + b, 0)
        + CONTESTS.filter(c => growth.trophies.includes(`${c.name} ${legend} 우승`)).length,
      champion: growth.trophies.includes('투기장 챔피언 격파'),
      farmChapter: growth.farmQuest.chapter,
      farmOrders: growth.farmQuest.ordersDone,
      festGold: growth.festival.best.filter(b => b >= FS.GOLD_MEDAL).length,
      musicXp: Math.max(0, ...growth.music.xp),
      rivalTop: LR.topCount(growth.rivals),
      acts: growth.acts.slice(),
    };
  }
  /** 라이벌 네 명의 단계 코드 (0~4) */
  function endingRv() { return growth.rivals.map(b => LR.code(b)); }
  /** '수첩' 버튼에 금빛 점을 켤 것인가 (발표회를 열 수 있고 미뤄 두지 않았을 때) */
  function albumAlert() { return LE.alert(endingDay(), growth.run); }
  /**
   * 발표회를 열 수 있게 된 것을 한 번만 알린다 (이미 300일을 넘긴 예전 저장도 여기서 알린다).
   * 알리기만 하고, 아무것도 열거나 바꾸지 않는다.
   */
  function endingTick() {
    if (growth.run.invited || !albumAlert() || arena.spectating) return;
    // 다른 안내가 떠 있으면 그 안내가 사라진 뒤에 알린다.
    if (!toastEl.classList.contains('hidden')) return;
    growth.run.invited = true;
    addChat(LE.UI.tabShort, LE.MSG_INVITE, true);
    showToast(LE.MSG_INVITE, 6000);
    saveProgress();
  }
  /** 앨범 탭의 '발표회 열기': 엔딩을 정해 앨범에 적는다. 처음 본 엔딩이면 벨과 스탬프를 준다. */
  function endingHold() {
    const day = endingDay();
    if (!LE.ready(day, growth.run)) { journalTell(LE.MSG_NOT_READY, false); return null; }
    const ending = LE.choose(endingInput());
    const ex = LE.exFlags(LC.isComplete(journal.collection.state), bells);
    const first = LE.hold(album, growth.run, day, ending, growthStats6(), endingRv(), ex);
    storyEvent(LT.EV.ENDING);
    if (first) {
      bells += LE.FIRST_BELLS;
      journal.stamps = LD.addStamps(journal.stamps, LE.FIRST_STAMPS);
    }
    pushDiary(LE.holdDiary(day, ending));
    albumView = 1;
    audio.playSfx('fanfare');
    player.emote = { kind: 'sparkle', t: 4 };
    if (!isIndoors) launchFireworks();
    const msg = LE.holdToast(ending, first);
    addChat(LE.UI.tabShort, msg, true);
    // 엔딩은 정해진 자리에서 바로 저장한다 (창을 닫거나 새로고침해도 앨범에 남는다).
    saveProgress(); updateStatusHud(); refreshGrowthModalIfOpen();
    journalTell(msg, true);
    return { ending, first };
  }
  /** 앨범 탭의 '나중에': 알림만 미룬다. */
  function endingSnooze() {
    const day = endingDay();
    LE.snooze(growth.run, day);
    audio.playSfx('pop');
    saveProgress();
    journalTell(LE.snoozeToast(day), true);
  }
  /** 앨범 탭의 보기를 바꾼다 (엔딩 장면과 확인 화면은 이번 세대에 발표회를 연 뒤에만). */
  function endingSetView(view) {
    audio.playSfx('pop');
    journalFlash = null;
    if (view > 0 && growth.run.ending < 0) { albumView = 0; journalTell(LE.MSG_NEED_ENDING, false); return; }
    albumView = view === 1 || view === 2 ? view : 0;
    refreshJournalModalIfOpen();
  }
  /** 엔딩 장면의 '이 섬에서 계속 지내기': 아무것도 바꾸지 않는다. */
  function endingStay() {
    albumView = 0;
    audio.playSfx('pop');
    journalTell(LE.MSG_STAY, true);
  }
  /** 확인 화면의 'n세대로 시작하기'. 확인 화면을 보고 있을 때만 실행된다. */
  function endingNewGeneration() {
    if (growth.run.ending < 0) { albumView = 0; journalTell(LE.MSG_NEED_ENDING, false); return false; }
    if (albumView !== 2) { albumView = 2; refreshJournalModalIfOpen(); return false; }
    resetGrowthState(true);
    const msg = LE.genToast(album.gen);
    addChat(LE.UI.tabShort, msg, true);
    journalTell(msg, true);
    return true;
  }

  /** 단계 보상을 준다 (벨 · 그 종목 주 능력치 · 3단계면 트로피). 안내 글의 목록을 돌려준다. */
  function rivalGrant(k, due) {
    const notes = [];
    for (const st of due) {
      const [giftBells, giftStat] = LR.gift(st);
      bells += giftBells;
      addStat(LR.PRIMARY[k], giftStat);
      if (st >= 3) addTrophy(LR.RIVALS[k].trophy);
      pushDiary(LR.stageDiary(k, growth.rivals[k], st));
      notes.push(LR.stageToast(k, growth.rivals[k], st));
    }
    return notes;
  }
  /**
   * 콘테스트가 끝난 뒤: 그 종목 라이벌과의 인연에 적고, 라이벌의 한마디를 채팅에 남긴다.
   * 단계가 올라 보상을 받았으면 그 안내를 돌려준다 (없으면 빈 글). 승패·상금은 이미 정해진 뒤다.
   */
  function rivalAfterContest(k, won) {
    const notes = rivalGrant(k, LR.afterMatch(growth.rivals[k], won));
    rivalSay[k] = null;
    addChat(LR.RIVALS[k].name, LR.line(k, growth.rivals[k]));
    for (const n of notes) addChat(LR.UI.head, n, true);
    return notes.length ? ` ${notes[notes.length - 1]}` : '';
  }
  /** 라이벌 띠의 답 버튼 (0 우정, 1 승부) */
  function rivalReply(k, choice) {
    const b = growth.rivals[k];
    if (!b) return false;
    const c = choice === 1 ? 1 : 0;
    const due = LR.reply(b, c);
    if (!due) return false;
    const notes = rivalGrant(k, due);
    const line = LR.replyLine(k, c);
    rivalSay[k] = line;
    addChat(LR.RIVALS[k].name, line);
    for (const n of notes) addChat(LR.UI.head, n, true);
    if (notes.length) { audio.playSfx('fanfare'); showToast(notes[notes.length - 1]); }
    else audio.playSfx('chat');
    saveProgress(); updateStatusHud(); refreshGrowthModalIfOpen();
    return true;
  }
  /** 라이벌의 겉모습 (캐릭터 그리기에 넘길 모양) */
  function rivalLook(k) {
    const r = LR.RIVALS[k];
    return { bodyStyle: r.look[0], hat: r.look[1], facePart: r.look[2], backPart: r.look[3], scarfStyle: r.look[4] };
  }
  /** 도전 탭 종목 카드 안의 라이벌 띠: 얼굴 · 단계와 전적 · 예상 점수 · 한마디 · (답을 기다릴 때) 답 버튼 두 개 */
  function rivalStripHtml(k, rivalBase) {
    const b = growth.rivals[k];
    const say = rivalSay[k] || LR.line(k, b);
    return '<div class="rival-strip">'
      + '<div class="rival-row">'
      + `<canvas class="rival-face" width="38" height="46" data-rival="${k}"></canvas>`
      + '<div class="rival-text">'
      + `<b class="rival-head">${esc(LR.headLine(k, b))}</b>`
      + `<div class="small-note">${esc(LR.rangeLine(rivalBase))} · ${esc(LR.bondLine(b))}</div>`
      + `<div class="rival-say">"${esc(say)}"</div>`
      + '</div></div>'
      + (b.pending
        ? '<div class="rival-replies">'
          + `<button class="pill-btn small" data-rival-reply="${k}" data-choice="0">${esc(LR.UI.friendBtn)}</button>`
          + `<button class="pill-btn small" data-rival-reply="${k}" data-choice="1">${esc(LR.UI.rivalBtn)}</button>`
          + '</div>'
        : '')
      + '</div>';
  }
  /** 화면에 보이는 라이벌 얼굴 칸을 그린다 (매 프레임). */
  function rivalDrawFaces() {
    const modal = document.getElementById('modalGrowth');
    if (!modal || modal.classList.contains('hidden') || growthTab !== 2 || typeof document.querySelectorAll !== 'function') return;
    for (const cv of document.querySelectorAll('#growthPanelChallenge canvas.rival-face')) {
      const k = Number(cv.dataset.rival);
      if (!LR.RIVALS[k] || typeof cv.getContext !== 'function') continue;
      const c = cv.getContext('2d');
      c.clearRect(0, 0, cv.width, cv.height);
      drawCharacterWithParts(c, cv.width / 2, cv.height - 3, rivalLook(k), 0.62, false);
    }
  }

  function albumRenderKey() {
    return [albumView, growth.day, growth.run, album.gen, album.seen, album.records.length, growth.rivals, bells >= LE.RICH_BELLS];
  }
  function albumRgb(c, keep) {
    const mix = (v) => Math.round(255 - (255 - v) * keep);
    return `rgb(${mix(c[0])},${mix(c[1])},${mix(c[2])})`;
  }
  /** 이번 세대의 엔딩 (엔딩 장면에 쓴다). 아직 발표회를 열지 않았으면 null */
  function albumEnding() {
    const run = growth.run;
    if (run.ending < 0) return null;
    const idx = Math.min(run.ending, LE.FALLBACK);
    // 이번 세대의 발표회 기록 (앨범의 마지막 줄). 맞는 줄이 없으면 지금 상태로 보여 준다.
    const last = album.records[album.records.length - 1];
    const rec = last && last.ending === idx ? last : { gen: album.gen, day: run.heldDay, ending: idx, rv: endingRv(), ex: 0 };
    const e = LE.ENDINGS[idx];
    const epilogue = [0, 1, 2, 3].map(k => LR.epilogueLine(k, rec.rv[k])).filter(Boolean).concat(LE.extraLines(rec.ex));
    return { idx, title: LE.endingTitle(idx), sub: LE.recordLine(rec), color: e.color, lines: e.lines, epilogue, legacyLine: LE.legacyLine(idx) };
  }
  function albumEndingHtml(e) {
    const U = LE.UI;
    return `<div class="album-scene" style="--ac:${albumRgb(e.color, 1)};--ac-soft:${albumRgb(e.color, 0.34)}">`
      + `<div class="small-note">${esc(U.endingHead)}</div>`
      + `<canvas id="albumCanvas" class="album-canvas" width="440" height="150" data-color="${e.color.join(',')}"></canvas>`
      + `<h3 class="album-title">${esc(e.title)}</h3>`
      + `<div class="small-note">${esc(e.sub)}</div>`
      + `<div class="album-lines">${e.lines.map(l => `<p>${esc(l)}</p>`).join('')}</div>`
      + (e.epilogue.length
        ? `<h3 class="album-head">${esc(U.epilogueHead)}</h3><ul class="album-list">${e.epilogue.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`
        : '')
      + `<div class="album-legacy">${esc(e.legacyLine)}</div>`
      + '<div class="album-actions">'
      + `<button class="pill-btn accent" data-journal="albumStay">${esc(U.stayBtn)}</button>`
      + `<button class="pill-btn" data-journal="albumView" data-view="2">${esc(U.newGenBtn)}</button>`
      + '</div>'
      + `<div class="small-note">${esc(U.stayNote)}</div>`
      + '</div>';
  }
  function albumConfirmHtml() {
    const U = LE.UI;
    const list = (cls, head, items) => `<div class="album-box ${cls}"><b>${esc(head)}</b><ul class="album-list">${items.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`;
    return '<div class="album-confirm">'
      + `<h3 class="album-title">${esc(U.confirmTitle)}</h3>`
      + `<div class="small-note">${esc(U.confirmNote)}</div>`
      + `<div class="album-two">${list('keep', U.keepHead, LE.KEEP)}${list('clear', U.clearHead, LE.CLEAR)}</div>`
      + `<div class="album-legacy">${esc(LE.startLine(album.seen))}</div>`
      + `<div class="small-note">${esc(U.legacyNote)}</div>`
      + '<div class="album-actions">'
      + `<button class="pill-btn album-go" data-journal="albumNewGen">${esc(LE.genButton(album.gen))}</button>`
      + `<button class="pill-btn" data-journal="albumView" data-view="0">${esc(U.cancelBtn)}</button>`
      + '</div>'
      + '</div>';
  }
  /** 수첩의 앨범 탭: 발표회 초대장 · 엔딩 14칸 · 지난 기록 · 라이벌 요약, 그리고 엔딩 장면과 새 세대 확인 화면 */
  function albumHtml() {
    const U = LE.UI, run = growth.run, day = endingDay();
    const ending = albumEnding();
    const view = ending ? albumView : 0;
    let html = journalFlash ? `<div class="quest-flash ${journalFlash.good ? 'good' : 'bad'}">${esc(journalFlash.text)}</div>` : '';
    if (view === 1) return html + albumEndingHtml(ending);
    if (view === 2) return html + albumConfirmHtml();
    let btns = '';
    if (LE.ready(day, run)) {
      btns += `<button class="pill-btn accent" data-journal="albumHold">${esc(U.holdBtn)}</button>`;
      if (LE.alert(day, run)) btns += `<button class="pill-btn" data-journal="albumLater">${esc(U.laterBtn)}</button>`;
    }
    if (ending) {
      btns += `<button class="pill-btn" data-journal="albumView" data-view="1">${esc(U.viewBtn)}</button>`
        + `<button class="pill-btn" data-journal="albumView" data-view="2">${esc(U.newGenBtn)}</button>`;
    }
    html += '<div class="album-invite">'
      + `<h3>${esc(U.inviteTitle)}</h3>`
      + `<div class="album-invite-line">${esc(LE.inviteLine(day, run))}</div>`
      + (btns ? `<div class="album-actions">${btns}</div>` : '')
      + `<div class="small-note">${esc(U.inviteNote)}</div>`
      + '</div>'
      + `<div class="album-gen"><b>${esc(LE.genLine(album.gen, album.seen))}</b><div class="small-note">${esc(U.legacyNote)}</div></div>`
      + `<h3 class="album-head">${esc(U.gridHead)}</h3>`
      + '<div class="album-grid">'
      + LE.ENDINGS.map((e, i) => {
        const seen = album.seen[i] > 0;
        return `<div class="album-cell${seen ? ' seen' : ''}" style="--ac:${albumRgb(e.color, 1)};--ac-soft:${albumRgb(e.color, 0.22)}">`
          + `<div class="album-cell-top"><span class="album-dot"></span><b>${esc(seen ? e.name : U.unknown)}</b>`
          + (seen ? `<span class="small-note">${esc(LE.seenText(album.seen[i]))}</span>` : '')
          + '</div>'
          + `<div class="album-cell-sub">${esc(seen ? e.cond : e.hint)}</div>`
          + '</div>';
      }).join('')
      + '</div>'
      + `<div class="small-note album-tie">${esc(U.tieNote)}</div>`
      + `<h3 class="album-head">${esc(U.recordHead)}</h3>`
      + (album.records.length
        ? `<ul class="album-list">${album.records.slice().reverse().map(r => `<li>${esc(LE.recordLine(r))}</li>`).join('')}</ul>`
        : `<div class="small-note">${esc(U.noRecord)}</div>`)
      + `<h3 class="album-head">${esc(U.rivalHead)}</h3>`
      + `<ul class="album-list">${growth.rivals.map((b, k) => `<li>${esc(LR.summaryLine(k, b))}</li>`).join('')}</ul>`;
    return html;
  }
  /** 엔딩 장면의 그림: 엔딩 빛깔 바탕에 나뭇잎 훈장과 내 캐릭터 (매 프레임) */
  function albumDrawScene() {
    if (!journalModalOpen() || journalTab !== 3) return;
    const cv = document.getElementById('albumCanvas');
    if (!cv || typeof cv.getContext !== 'function') return;
    const color = String((cv.dataset && cv.dataset.color) || '140,200,140').split(',').map(Number);
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const w = Math.max(200, cv.clientWidth || 440), h = 150;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    const main = albumRgb(color, 1);
    c.fillStyle = albumRgb(color, 0.34);
    c.fillRect(0, 0, w, h);
    // 바닥의 언덕
    c.fillStyle = albumRgb(color, 0.58);
    c.beginPath(); c.arc(w / 2, h + 150, 210, 0, Math.PI * 2); c.fill();
    // 나뭇잎 훈장: 리본 두 가닥 · 꽃잎 모양 테두리 · 둥근 판
    const cx = w / 2, cy = 62;
    [[-15, albumRgb(color, 0.86)], [15, main]].forEach(([dx, col]) => {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(cx + dx - 11, cy + 22); c.lineTo(cx + dx + 11, cy + 22); c.lineTo(cx + dx * 1.9 + 9, cy + 74);
      c.lineTo(cx + dx * 1.9, cy + 64); c.lineTo(cx + dx * 1.9 - 9, cy + 74);
      c.closePath(); c.fill();
    });
    c.fillStyle = main;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + elapsed * 0.15;
      c.beginPath(); c.arc(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40, 11, 0, Math.PI * 2); c.fill();
    }
    c.beginPath(); c.arc(cx, cy, 40, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fffaec';
    c.beginPath(); c.arc(cx, cy, 31, 0, Math.PI * 2); c.fill();
    c.strokeStyle = albumRgb(color, 0.8); c.lineWidth = 1.6; c.stroke();
    // 반짝이
    c.fillStyle = 'rgba(255,255,255,0.82)';
    for (let i = 0; i < 7; i++) {
      const x = w * (0.08 + 0.14 * i), y = 22 + ((i * 37) % 60);
      const r = 1.6 + (Math.sin(elapsed * 2.2 + i * 1.7) * 0.5 + 0.5) * 2.2;
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
    drawCharacterWithParts(c, cx, h - 8, player, 1.5, false);
  }

  /** 점검용 장면에 쓰는 인연 (받을 보상은 이미 받은 것으로 둔다) */
  function albumPresetBond(friend, rivalry, wins, losses, pending, lastWon) {
    const b = { met: true, wins, losses, friend, rivalry, pending, lastWon, gift: 0 };
    b.gift = LR.stage(b);
    return b;
  }
  /** 300일차의 감성 집중 육성 기록 (데스크톱 버전 `preset_growth` 와 같은 값) */
  function albumPresetGrowth() {
    const g = defaultGrowth();
    Object.assign(g, { day: 300, stamina: 240, intellect: 150, artistry: 962, charm: 610, social: 370, grace: 420, stress: 22 });
    g.contestLeague = [2, 1, 0, 1];
    g.trophies = [
      '예술·음악 콩쿠르 새싹컵 우승', '예술·음악 콩쿠르 브론즈컵 우승', '매력·기품 콘테스트 새싹컵 우승', '현자 지식 퀴즈 대회 새싹컵 우승',
      LR.RIVALS[0].trophy,
    ];
    g.rivals = [
      albumPresetBond(18, 3, 5, 2, false, true), albumPresetBond(6, 3, 2, 1, false, false), LR.emptyBond(),
      albumPresetBond(6, 12, 2, 4, false, false),
    ];
    g.run.invited = true;
    return g;
  }
  /**
   * 화면 점검용: 주소 끝에 ?open=album 을 적으면 수첩의 앨범 탭을 연 채로 시작한다.
   * &at=new|ready|ending|confirm|full 을 덧붙이면 그 장면으로 꾸민다. ?open=rival 은 육성 창의 도전 탭에
   * 라이벌 띠가 여러 상태로 보이게 꾸민다. 꾸민 장면에서는 저장하지 않으므로 실제 진행 상황은 그대로다.
   */
  function albumOpenAtStart(what, at) {
    if (what === 'rival') {
      saveDisabled = true;
      growth = albumPresetGrowth();
      growth.day = 46;
      growth.contestTickets = 2;
      growth.rivals[0] = albumPresetBond(6, 0, 2, 1, true, true);
      growthTab = 2;
      updateStatusHud();
      openModal('modalGrowth');
      return;
    }
    const preset = at || '';
    if (preset) saveDisabled = true;
    if (preset === 'new') {
      album = LE.emptyAlbum();
      growth = defaultGrowth();
      growth.day = 37;
    } else if (preset === 'ready') {
      album = LE.emptyAlbum();
      growth = albumPresetGrowth();
    } else if (preset === 'ending' || preset === 'confirm') {
      album = LE.emptyAlbum();
      growth = albumPresetGrowth();
      bells = 9000;
      const first = LE.hold(album, growth.run, 300, LE.choose(endingInput()), growthStats6(), endingRv(), LE.exFlags(false, bells));
      if (first) { bells += LE.FIRST_BELLS; journal.stamps = LD.addStamps(journal.stamps, LE.FIRST_STAMPS); }
      albumView = preset === 'ending' ? 1 : 2;
    } else if (preset === 'full') {
      growth = albumPresetGrowth();
      growth.day = 64;
      const a = LE.emptyAlbum(), run = LE.emptyRun();
      for (let i = 0; i < LE.COUNT; i++) {
        a.gen = 1 + Math.floor(i / 3);
        LE.hold(a, run, 300 + (i % 3) * 20, (i * 5) % LE.COUNT, [0, 0, 0, 0, 0, 0], [0, 0, 0, 0], 0);
      }
      a.gen = 5;
      album = a;
    }
    journalTab = 3; journalSay = null; journalFlash = null;
    updateStatusHud();
    openModal('modalJournal');
    updateJournalHud();
  }

  // ---- 모험: 탐험 수행 · 별똥별 밤 · 제작·요리 ----
  // 규칙·표·문구는 explore.js(LeafExplore) · starnight.js(LeafStar) · craft.js(LeafCraft)에 있고, 여기서는 게임 상태·화면·소리와 잇는다.
  // 탐험 기록·별조각·재료와 도시락은 벨·가구처럼 플레이어의 재산이라 육성 기록과 따로 저장되고, 새 세대에도 그대로 남는다.
  // 능력치·스트레스·육성 날짜·트로피는 여기서 바꾸지 않는다 (읽기만 한다).

  /** 모험 탭에서 보는 것: 0 탐험, 1 별똥별 밤, 2 제작·요리 */
  let advView = 0;
  /** 떠날 때 챙길 도시락 (-1 없음) */
  let advMealPick = -1;
  /** '돌아가기'를 한 번 눌러 확인을 기다리는 중인가 */
  let advLeaveAsk = false;
  /** 결과 화면에 보여 줄, 이번 탐험에서 새로 배운 조리법 이름들 */
  let advLearned = [];
  /** 가까이 있는 친구가 마지막으로 반짝 감정표현을 한 시각 (ms, 없으면 0) */
  let advFriendSparkleAt = 0;
  let advClock = 0;
  /** 왼쪽 위 시간 칸이 지금 별똥별 밤을 보여 주고 있는가 */
  let advSkyOn = false;
  /** 점검용 장면과 자동 점검에서만 쓴다: 모험이 보는 시각을 이만큼(ms) 옮긴다. 평소에는 0. */
  let advNowShift = 0;

  function advNow() { return Date.now() + advNowShift; }
  function advToday() { return LN.clampDay(LN.dayNo(advNow(), journalTzMin())); }
  function advProgress() { return LX.progress(explore, stars); }
  function advClockOk() { return LN.clockOk(stars, advToday()); }
  function advBusy() { return arena.spectating || !!musicPlay; }
  function advTell(text, good) { journalTell(text, good); }
  /** 재료를 재료함에 넣는다. 99개를 넘는 만큼은 기준가의 벨로 바꾸고, 안내 끝에 붙일 말을 돌려준다. */
  function advGiveMat(m, n) {
    const over = LK.addMat(craftBox, m, n);
    if (over <= 0) return '';
    const got = over * LK.MATS[m].price;
    bells += got;
    return LK.overflowNote(m, over, got);
  }
  /** 기록이 바뀐 뒤: 새로 배운 조리법을 알리고 이름들을 돌려준다. */
  function advLearn(before) {
    const list = LK.newlyKnown(before, advProgress());
    const names = list.map(([k, i]) => LK.recipe(k, i).name);
    if (list.length) addChat('수첩', list.map(([k, i]) => LK.learnToast(k, i)).join(' / '), true);
    return names;
  }

  // -- 탐험 --
  function advInRegion(p) { return !isIndoors && regionAt(player.x, player.y).id === LX.PLACES[p].region; }
  function advTrailPos(p) { return [LX.PLACES[p].spot[0] * TILE, LX.PLACES[p].spot[1] * TILE]; }
  /** 가까이 있는 탐험 입구의 번호 (없으면 -1) */
  function advNearTrail() {
    if (isIndoors) return -1;
    for (let p = 0; p < LX.PLACE_COUNT; p++) {
      const [x, y] = advTrailPos(p);
      if (Math.hypot(x - player.x, y - player.y) < 92) return p;
    }
    return -1;
  }
  /** 맨손으로 Space/E 를 눌렀을 때 열 탐험 입구 (없으면 -1). 흔들 수 있는 나무가 입구보다 가까우면 나무에 양보한다. */
  function advHandTrail() {
    const p = advNearTrail();
    if (p < 0) return -1;
    const [x, y] = advTrailPos(p), dt = Math.hypot(x - player.x, y - player.y);
    for (const tr of trees) {
      const d = Math.hypot((tr.tx + 0.5) * TILE - player.x, (tr.ty + 0.7) * TILE - player.y);
      if (d < 68 && d < dt) return -1;
    }
    return p;
  }
  function advStandAt(tx, ty, regionId) {
    player.x = tx * TILE; player.y = ty * TILE;
    player.walkTarget = null; fishing = null; lastRegionId = regionId;
    camX = player.x; camY = player.y;
  }
  /** 모험 탭의 '…으로 이동': 그 곳의 입구 앞에 선다 (창은 그대로 열어 둔다). */
  function advGoVisit(p) {
    if (advBusy() || !(p >= 0 && p < LX.PLACE_COUNT)) return;
    if (isIndoors) toggleHouse();
    const pl = LX.PLACES[p];
    advStandAt(pl.stand[0], pl.stand[1], pl.region);
    const [x, y] = advTrailPos(p), d = Math.hypot(x - player.x, y - player.y) || 1;
    player.fx = (x - player.x) / d; player.fy = (y - player.y) / d;
    audio.playSfx('door');
    updateStatusHud();
    advTell(LX.visitToast(p), true);
  }
  /** 탐험 입구에서 Space/E·클릭: 수첩의 탐험 보기를 연다. */
  function advOpenTrail() {
    advView = 0;
    journalOpenModal(4);
  }
  function advStart(p) {
    if (advBusy()) { advTell(LX.UI.busy, false); return false; }
    const today = advToday();
    if (!LN.clockOk(stars, today)) { advTell(LX.UI.clock, false); return false; }
    const code = LX.startCode(explore, p, today);
    if (code) { advTell(LX.startFail(code), false); return false; }
    if (!advInRegion(p)) { advTell(LX.needRegion(p), false); return false; }
    let meal = advMealPick;
    if (meal >= 0 && !LK.takeDish(craftBox, meal)) meal = -1;
    const before = advProgress();
    const seed = Math.floor(Math.random() * 4294967296) >>> 0;
    if (!LX.start(explore, p, today, seed, meal)) return false;
    advMealPick = -1; advLeaveAsk = false;
    advLearned = advLearn(before);
    audio.playSfx('door');
    saveProgress();
    advTell(LX.startToast(p), true);
    return true;
  }
  /** 기력이 다했을 때: 잃는 것 없이 마을 광장으로 돌아온다. */
  function advSendHome() {
    if (isIndoors) return;
    advStandAt(LX.HOME_SPOT[0], LX.HOME_SPOT[1], 'village');
    updateStatusHud();
  }
  function advChoose(opt) {
    const before = advProgress();
    const r = LX.choose(explore, opt, growthStats6());
    if (!r) return null;
    advLeaveAsk = false;
    let note = '';
    if (r.mat >= 0) note = advGiveMat(r.mat, 1);
    if (r.ended) advSendHome();
    advLearned = advLearned.concat(advLearn(before));
    audio.playSfx(r.flee ? 'pop' : r.ok ? 'pickup' : 'chat');
    saveProgress();
    journalFlash = note ? { text: note.trim(), good: true } : null;
    if (r.ended) showToast(LX.doneTitle(explore));
    refreshJournalModalIfOpen();
    return r;
  }
  function advCamp(act, dish) {
    if (act === 1 && !(craftBox.dishes[dish] > 0)) { advTell(LX.UI.noDish, false); return false; }
    const before = advProgress();
    if (!LX.camp(explore, act, dish)) return false;
    if (act === 1) LK.takeDish(craftBox, dish);
    advLeaveAsk = false;
    advLearned = advLearned.concat(advLearn(before));
    audio.playSfx(act === 2 ? 'pop' : 'place');
    saveProgress();
    journalFlash = null;
    refreshJournalModalIfOpen();
    return true;
  }
  function advOpenChest() {
    const before = advProgress();
    const c = LX.openChest(explore);
    if (!c) return null;
    storyEvent(LT.EV.TRIP);
    advLeaveAsk = false;
    // 가을 옷 '단풍 길잡이': 탐험 상자의 벨이 입은 부위마다 조금 는다.
    const outfitChest = LG.chestBonus(c.bells, decorWorn()[2]);
    bells += c.bells + outfitChest;
    let note = outfitChest > 0 ? ` ('${LG.DATA.sets[2].name}' 옷 +${LG.fmtBell(outfitChest)}벨)` : '';
    c.mats.forEach((n, m) => { if (n > 0) note += advGiveMat(m, n); });
    if (c.star) note += advGiveMat(LK.MAT.STAR, 1);
    const told = [];
    if (c.treasure >= 0) {
      journal.stamps = LD.addStamps(journal.stamps, LX.FIND_STAMPS);
      told.push(LX.findToast(c.treasure));
    }
    const sets = LX.settleSets(explore);
    for (const p of sets.places) { bells += LX.SET_BELLS; told.push(LX.setToast(p)); }
    if (sets.all) { bells += LX.ALL_BELLS; journal.stamps = LD.addStamps(journal.stamps, LX.ALL_STAMPS); told.push(LX.allToast()); }
    advLearned = advLearned.concat(advLearn(before));
    audio.playSfx('fanfare');
    updateStatusHud();
    saveProgress();
    const text = (told.length ? told.join(' ') : LX.doneTitle(explore)) + note;
    journalFlash = { text, good: true };
    showToast(text, told.length ? 5200 : 3200);
    refreshJournalModalIfOpen();
    return c;
  }
  function advLeave() {
    if (!explore.trip || explore.trip.done !== 0) return false;
    if (!advLeaveAsk) { advLeaveAsk = true; audio.playSfx('pop'); refreshJournalModalIfOpen(); return false; }
    advLeaveAsk = false;
    LX.leave(explore);
    audio.playSfx('pop');
    saveProgress();
    journalFlash = null;
    refreshJournalModalIfOpen();
    return true;
  }
  function advClose() {
    if (!LX.close(explore)) return false;
    advLearned = []; advLeaveAsk = false;
    audio.playSfx('pop');
    saveProgress();
    journalFlash = null;
    refreshJournalModalIfOpen();
    return true;
  }
  /** 받지 못한 보물 보상이 있으면 챙긴다 (예전 저장을 고쳐 읽었을 때 등). */
  function advGrantSets() {
    const sets = LX.settleSets(explore);
    if (!sets.places.length && !sets.all) return false;
    bells += sets.places.length * LX.SET_BELLS;
    if (sets.all) { bells += LX.ALL_BELLS; journal.stamps = LD.addStamps(journal.stamps, LX.ALL_STAMPS); }
    updateStatusHud();
    return true;
  }

  // -- 별똥별 밤 --
  function advNightOpen() { return LN.nightOpen(stars, advNow(), journalTzMin()); }
  /** 별똥별 밤의 밤 시간이면 왼쪽 위 시간 칸에 적을 글 (아니면 빈 글) */
  function advSkyLabel() { return advNightOpen() ? LN.UI.skyLabel : ''; }
  /** 방 창밖의 빛깔: 별똥별 밤에는 밤하늘 */
  function advRoomWindow() { return advSkyLabel() ? '#202e58' : '#8ad4f8'; }
  /** 화면 위쪽 판들(상태 카드 · 버튼 줄)의 아래 끝 (px). 별은 그 아래의 하늘 창을 지나간다. */
  function advSkyTop() {
    let top = 0;
    if (typeof document.querySelectorAll === 'function') {
      for (const el of document.querySelectorAll('.top-hud .hud-card')) {
        const r = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
        if (r && r.width > 0 && r.height > 0) top = Math.max(top, r.bottom);
      }
    }
    return top > 0 ? top : 68;
  }
  /** 지금 하늘의 모습: 하늘 창 · 밤하늘 띠의 높이 · 지나가는 별의 머리 자리(px)와 밝기 (별이 없으면 star = null) */
  function advSky() {
    const W = window.innerWidth, H = window.innerHeight, top = advSkyTop();
    const win = LN.skyWindow(W, H, top), band = LN.bandHeight(W, H, top);
    const now = advNow(), ph = LN.starPhase(now);
    let star = null;
    if (ph >= 0) {
      const no = LN.starNo(now), at = (t) => { const [fx, fy] = LN.starAt(no, t); return [win[0] + fx * win[2], win[1] + fy * win[3]]; };
      const [x, y] = at(ph), [tx, ty] = at(Math.max(0, ph - 0.3));
      star = { no, phase: ph, x, y, tx, ty, fade: LN.starFade(ph), r: 12 };
    }
    return { open: advNightOpen(), top, win, band, star };
  }
  function advWish() {
    if (advBusy()) { advTell(LN.UI.busy, false); return false; }
    if (isIndoors) { advTell(LN.UI.indoor, false); return false; }
    const now = advNow(), tz = journalTzMin();
    const friend = advFriendSparkleAt > 0 && now - advFriendSparkleAt >= 0 && now - advFriendSparkleAt <= LN.TOGETHER_SECS * 1000;
    const before = advProgress();
    const r = LN.wish(stars, now, tz, friend);
    if (r.code) { advTell(LN.wishFail(r.code), false); return false; }
    // 소원은 기존의 반짝 감정표현으로 보인다 (새 소식 종류를 만들지 않는다. 예전 빌드의 친구에게도 반짝으로 보인다).
    player.emote = { kind: 'sparkle', t: 4.5 };
    audio.playSfx('emote_sparkle');
    spawnParticles(player.x, player.y - 34, '#ffe9a0', 12);
    mp.broadcast({ type: 'emote', id: localId, emote: 'sparkle' });
    advLearn(before);
    saveProgress();
    advTell(LN.wishToast(LN.wishesTonight(stars, advToday()), r.together), true);
    return true;
  }
  /** 다른 플레이어가 반짝 감정표현을 했다: 가까이 있으면 '함께 빈 소원'의 짝이 된다. */
  function advOnRemoteSparkle(r) {
    if (!r || r.simulated || isIndoors) return;
    if (Math.hypot(r.x - player.x, r.y - player.y) <= LN.TOGETHER_DIST) advFriendSparkleAt = advNow();
  }
  function advBeachPos(spot) { return [(LN.SPOTS[spot][0] + 0.5) * TILE, (LN.SPOTS[spot][1] + 0.5) * TILE]; }
  function advGoBeach() {
    if (advBusy()) return;
    if (isIndoors) toggleHouse();
    advStandAt(LN.BEACH_VISIT[0], LN.BEACH_VISIT[1], 'village');
    audio.playSfx('door');
    updateStatusHud();
    advTell(LN.beachLine(stars.beach.length), true);
  }
  /** 해변의 별조각 가까이 가면 줍는다. */
  function advPickNear() {
    if (isIndoors || !stars.beach.length) return;
    for (const spot of stars.beach.slice()) {
      const [x, y] = advBeachPos(spot);
      if (Math.hypot(x - player.x, y - player.y) >= LN.PICK_DIST) continue;
      const before = advProgress();
      if (!LN.pick(stars, spot)) continue;
      const note = advGiveMat(LK.MAT.STAR, 1);
      advLearn(before);
      audio.playSfx('pickup');
      spawnParticles(x, y - 8, '#ffe070', 10);
      saveProgress();
      showToast(LN.pickToast(craftBox.mats[LK.MAT.STAR]) + note);
      refreshJournalModalIfOpen();
    }
  }
  /** 날짜가 바뀌었는지, 지난 밤을 정산할 것이 있는지 1초에 한 번 본다. */
  function advDayCheck() {
    const now = advNow(), tz = journalTzMin(), today = advToday();
    if (!LN.clockOk(stars, today)) return;
    // 본 날짜·채비 충전·당일 알림은 다음 저장 때 함께 적힌다 (구경용 장면에서 저장이 생기지 않게). 별조각이 놓였을 때만 바로 저장한다.
    LN.touch(stars, today);
    LX.rollDay(explore, today);
    const r = LN.settle(stars, today);
    if (r.wished + r.drift > 0) {
      const msg = LN.settleToast(r);
      addChat('별똥별', msg, true);
      showToast(msg, 5200);
      if (!saveNotice) saveProgress();
    }
    if (LN.tellToday(stars, now, tz)) {
      addChat('별똥별', LN.isNight(now, tz) ? LN.UI.teaser : LN.dayNotice(), true);
      // 알린 날을 바로 적어 둔다: 새로고침해도 같은 알림이 다시 나오지 않는다 (구경용 장면에서는 저장이 꺼져 있다).
      // 읽지 못한 저장의 안내를 아직 확인하지 않았으면 적지 않는다 (플레이어가 정하기 전에 원본을 덮어쓰지 않게).
      if (!saveNotice) saveProgress();
    }
    // 별똥별 밤이 시작되거나 끝나면 왼쪽 위 시간 칸의 글을 바꾼다.
    const skyOn = advNightOpen();
    if (skyOn !== advSkyOn) { advSkyOn = skyOn; updateStatusHud(); }
  }
  function advTick(dt) {
    advClock -= dt;
    if (advClock <= 0) { advClock = 1; advDayCheck(); }
    advPickNear();
  }

  // -- 제작·요리 --
  /** 가방에서 재료로 쓸 수 있는 개수 (기증하려고 남기는 1개는 뺀다) */
  function advBagHave(name) {
    const have = bagCount(name);
    if (have <= 0) return 0;
    const idx = LC.entryIndex(name);
    const keep = idx < 0 ? 0 : LC.keepOnSell(journal.collection.state[idx], journal.collection.keepNew);
    return Math.max(0, have - keep);
  }
  /** 기증하려고 남기는 것이 있는 재료 줄인가 */
  function advIngKeeps(g) {
    if (g[0] === 0) return false;
    return LK.ingNames(g).some(name => { const have = bagCount(name); return have > 0 && advBagHave(name) < have; });
  }
  /** 지금 농장 이야기·납품 주문·축제 재료에 쓰이는 작물인가 */
  function advCropWanted(c) {
    const def = farmChapterDef();
    if (def && def.kind === FQ.KIND.DELIVER && def.need[c] > 0) return true;
    if (farmOrderOpen() && FQ.ORDERS[FQ.orderIndex(farmQ().ordersDone)].need[c] > 0) return true;
    return !festOfferDone() && FS.offerNeed(seasonIdx)[c] > 0;
  }
  function advFurnOwned(f) {
    return f.indoor
      ? (ownedIndoor[f.id] || 0) + house.items.filter(h => h.kind === f.id).length
      : (ownedFurn[f.id] || 0) + furniture.filter(x => x.custom && x.kind === f.id).length;
  }
  function advMake(kind, idx) {
    const r = LK.recipe(kind, idx);
    if (!r) return false;
    const code = LK.makeCode(craftBox, kind, idx, advProgress(), advBagHave);
    if (code) { advTell(LK.makeFail(code), false); return false; }
    const pl = LK.plan(craftBox, kind, idx, advBagHave);
    if (!pl.ok) { advTell(LK.UI.lack, false); return false; }
    for (const [name, n] of pl.take) bagTake(name, n);
    LK.commit(craftBox, kind, idx, pl);
    if (kind === 1) {
      if (r.indoor) ownedIndoor[r.id] = (ownedIndoor[r.id] || 0) + 1; else ownedFurn[r.id] = (ownedFurn[r.id] || 0) + 1;
      if (isIndoors) renderIndoorDock();
    }
    audio.playSfx('place');
    saveProgress();
    advTell(LK.makeToast(kind, idx), true);
    return true;
  }
  function advSellMat(m) {
    if (!LK.takeMat(craftBox, m, 1)) { advTell(LK.UI.noMat, false); return false; }
    const got = LK.matSellPrice(m, growth.intellect);
    bells += got;
    audio.playSfx('coin');
    updateStatusHud();
    saveProgress();
    advTell(LK.sellToast(m, got), true);
    return true;
  }
  /** 소나무를 흔들었을 때: 60초에 한 번 나무토막 1개. 안내를 돌려준다 (못 얻었으면 null). */
  function advShakePine() {
    const now = advNow();
    LK.capWood(craftBox, now);
    const full = craftBox.mats[LK.MAT.WOOD] >= LK.MAT_MAX;
    if (full || !LK.shakePine(craftBox, now)) return null;
    saveProgress();
    return LK.woodToast(craftBox.mats[LK.MAT.WOOD]);
  }

  // -- 화면 --
  function advMatDot(m) {
    const c = LK.MATS[m].color;
    return `<span class="adv-dot" style="background:rgb(${c[0]},${c[1]},${c[2]})"></span>`;
  }
  function advPips(n, max, on, off) { return on.repeat(Math.max(0, n)) + off.repeat(Math.max(0, max - n)); }
  function advMealPickHtml() {
    const U = LX.UI;
    const have = LK.DISHES.map((d, i) => i).filter(i => craftBox.dishes[i] > 0);
    if (advMealPick >= 0 && !(craftBox.dishes[advMealPick] > 0)) advMealPick = -1;
    let html = `<div class="adv-meal"><b>${esc(U.mealHead)}</b>`
      + `<button class="pill-btn small${advMealPick < 0 ? ' active' : ''}" data-journal="advMeal" data-dish="-1">${esc(U.mealNone)}</button>`;
    for (const i of have) {
      html += `<button class="pill-btn small${advMealPick === i ? ' active' : ''}" data-journal="advMeal" data-dish="${i}" title="${esc(LK.effectLine(i))}">`
        + `${esc(LK.DISHES[i].name)} ×${craftBox.dishes[i]}</button>`;
    }
    if (advMealPick >= 0) html += `<span class="small-note">${esc(LK.effectLine(advMealPick))}</span>`;
    else if (!have.length) html += `<span class="small-note">${esc(U.noDish)}</span>`;
    return html + '</div>';
  }
  function advPlaceCardHtml(p, left, ok) {
    const U = LX.UI, pl = LX.PLACES[p];
    const here = advInRegion(p);
    const c = pl.color;
    let html = `<div class="adv-card" style="--ac:rgb(${c[0]},${c[1]},${c[2]})">`
      + `<div class="adv-card-top"><b>${esc(pl.name)}</b><span class="adv-stars">${esc(LX.starText(pl.stars))}</span></div>`
      + `<div class="small-note">${esc(pl.intro)}</div>`
      + `<div class="adv-line"><b>${esc(U.oddsHead)}</b>${esc(LX.oddsLine(p, growthStats6(), advMealPick))}</div>`
      + `<div class="adv-line"><b>${esc(U.lootHead)}</b>${esc(LX.lootLine(p))}</div>`
      + `<div class="adv-line"><b>${esc(U.treasureHead)}</b>`
      + [0, 1, 2].map(k => `<span class="adv-tr${explore.found[p * 3 + k] ? ' got' : ''}">${esc(explore.found[p * 3 + k] ? LX.treasureName(p * 3 + k) : U.unknown)}</span>`).join('')
      + '</div>'
      + `<div class="small-note">${esc(LX.clearLine(explore.clears[p]))}</div>`
      + '<div class="adv-card-act">';
    if (here) {
      html += `<button class="pill-btn accent" data-journal="advGo" data-place="${p}"${left > 0 ? '' : ' disabled'}>${esc(U.goBtn)}</button>`
        // 떠날 수 없을 때는 버튼 옆에 까닭을 적는다 (채비를 다 씀 · 시계가 뒤로 감)
        + `<span class="small-note adv-go-note">${esc(left > 0 ? U.hereNote : ok ? LX.startFail(2) : U.clock)}</span>`;
    } else {
      html += `<button class="pill-btn" data-journal="advVisit" data-place="${p}">${esc(LX.visitBtn(p))}</button>`;
    }
    return html + '</div></div>';
  }
  function advTripHtml() {
    const U = LX.UI, t = explore.trip, pl = LX.PLACES[t.place], stats = growthStats6();
    const kind = LX.stepKind(explore);
    const c = pl.color;
    let html = `<div class="adv-trip" style="--ac:rgb(${c[0]},${c[1]},${c[2]})">`
      + `<canvas id="advCanvas" class="adv-canvas" width="440" height="120" data-place="${t.place}" data-step="${t.step}" data-done="${t.done}"></canvas>`
      + `<div class="adv-trip-head"><b>${esc(pl.name)}</b><span>${esc(LX.stepLine(explore))}</span></div>`
      + '<div class="adv-steps">'
      + LX.STEP_NAMES.map((n, i) => `<span class="adv-step${i < t.step ? ' past' : i === t.step && t.done === 0 ? ' now' : ''}">${esc(n)}</span>`).join('')
      + '</div>'
      + `<div class="adv-meter"><span>${esc(U.energy)} <b class="adv-energy">${advPips(t.energy, LX.ENERGY_MAX, '♥', '♡')}</b></span>`
      + `<span>${esc(U.marks)} <b class="adv-marks">${advPips(t.marks, LX.MARK_MAX, '●', '○')}</b></span></div>`;
    if (t.meal >= 0) html += `<div class="small-note adv-mealnow">${esc(LX.mealLine(t.meal))}</div>`;
    const last = LX.lastLine(explore);
    if (last) html += `<div class="adv-last ${t.last && (t.last.kind === 1 || t.last.ok) ? 'good' : 'bad'}">${esc(last)}</div>`;
    if (kind === 'event') {
      const ev = LX.currentEvent(explore);
      html += `<h3 class="adv-title">${esc(ev.t)}</h3><p class="adv-desc">${esc(ev.d)}</p><div class="adv-opts">`
        + [0, 1].map(o => `<button class="pill-btn accent adv-opt" data-journal="advOpt" data-opt="${o}">${esc(LX.optionLabel(explore, o, stats))}</button>`).join('')
        + `<button class="pill-btn adv-opt" data-journal="advOpt" data-opt="2">${esc(U.fleeBtn)} · ${esc(U.fleeNote)}</button>`
        + '</div>';
    } else if (kind === 'camp') {
      html += `<h3 class="adv-title">${esc(U.campTitle)}</h3><p class="adv-desc">${esc(U.campDesc)}</p><div class="adv-opts">`
        + `<button class="pill-btn accent adv-opt" data-journal="advCamp" data-act="0">${esc(U.campRest)} · ${esc(U.campRestNote)}</button>`;
      LK.DISHES.forEach((d, i) => {
        if (craftBox.dishes[i] > 0) html += `<button class="pill-btn adv-opt" data-journal="advCamp" data-act="1" data-dish="${i}">${esc(d.name)} ${esc(U.eatBtn)} · ${esc(LK.effectLine(i))}</button>`;
      });
      html += `<button class="pill-btn adv-opt" data-journal="advCamp" data-act="2">${esc(U.campPass)}</button></div>`
        + `<div class="small-note">${esc(U.campEat)}: ${esc(U.campEatNote)}</div>`;
    } else if (kind === 'chest') {
      html += `<h3 class="adv-title">${esc(U.chestTitle)}</h3><p class="adv-desc">${esc(U.chestDesc)}</p><div class="adv-opts">`
        + `<button class="pill-btn accent adv-opt" data-journal="advChest">${esc(LX.CHEST_NAMES[LX.chestTier(t.marks)])} · ${esc(U.chestBtn)}</button></div>`;
    }
    html += `<div class="adv-foot"><button class="pill-btn small${advLeaveAsk ? ' album-go' : ''}" data-journal="advLeave">${esc(advLeaveAsk ? U.leaveSure : U.leaveBtn)}</button>`
      + `<span class="small-note">${esc(U.rule)}</span></div>`;
    return html + '</div>';
  }
  function advDoneHtml() {
    const U = LX.UI, t = explore.trip, pl = LX.PLACES[t.place];
    const c = pl.color;
    let html = `<div class="adv-trip done${t.done === 1 ? ' clear' : ''}" style="--ac:rgb(${c[0]},${c[1]},${c[2]})">`
      + `<canvas id="advCanvas" class="adv-canvas" width="440" height="120" data-place="${t.place}" data-step="${t.step}" data-done="${t.done}"></canvas>`
      + `<h3 class="adv-title">${esc(LX.doneTitle(explore))}</h3>`;
    const last = LX.lastLine(explore);
    if (last && t.done !== 1) html += `<div class="adv-last ${t.last && (t.last.kind === 1 || t.last.ok) ? 'good' : 'bad'}">${esc(last)}</div>`;
    html += `<ul class="album-list adv-result">${LX.doneLines(explore).map(l => `<li>${esc(l)}</li>`).join('')}</ul>`;
    if (advLearned.length) html += `<div class="adv-line"><b>${esc(U.learnedHead)}</b>${esc(advLearned.join(' · '))}</div>`;
    html += `<div class="adv-opts"><button class="pill-btn accent adv-opt" data-journal="advOk">${esc(U.okBtn)}</button></div>`;
    return html + '</div>';
  }
  function advExploreHtml() {
    const U = LX.UI;
    if (explore.trip) return explore.trip.done === 0 ? advTripHtml() : advDoneHtml();
    const today = advToday();
    const ok = LN.clockOk(stars, today) && today >= explore.day;
    const left = ok ? LX.prepLeft(explore, today) : 0;
    let html = `<div class="journal-head"><b class="adv-prep">${esc(LX.prepLine(left))}</b><span class="small-note">${esc(ok ? U.prepNote : U.clock)}</span></div>`
      + advMealPickHtml()
      + '<div class="adv-cards">';
    for (let p = 0; p < LX.PLACE_COUNT; p++) html += advPlaceCardHtml(p, left, ok);
    html += '</div>'
      + `<div class="small-note">${esc(U.guardNote)} ${esc(U.rule)}</div>`
      + `<div class="small-note">${esc(U.treasureNote)} (${LX.foundCount(explore)}/${LX.TREASURE_COUNT})</div>`;
    return html;
  }
  function advStarHtml() {
    const U = LN.UI, now = advNow(), tz = journalTzMin(), today = advToday();
    const open = LN.nightOpen(stars, now, tz);
    const row = LN.weekRow(today), wd = LN.weekday(today);
    let html = `<div class="adv-star${open ? ' open' : ''}">`
      + `<div class="adv-star-status">${esc(LN.statusLine(stars, now, tz))}</div>`;
    if (LN.clockOk(stars, today) && LN.isMeteorDay(today)) html += `<div class="small-note">${esc(LN.nextAfter(today))}</div>`;
    html += `<div class="adv-line"><b>${esc(U.weekHead)}</b></div><div class="adv-week">`
      + row.map((on, i) => `<span class="adv-day${on ? ' on' : ''}${i === wd ? ' today' : ''}"><i>${esc(LN.WEEKDAYS[i])}</i><b>${on ? '★' : '·'}</b>${i === wd ? `<em>${esc(U.today)}</em>` : ''}</span>`).join('')
      + '</div>';
    if (open) {
      // 별이 지나가는 동안에만 눈에 띄고, 오늘 밤의 소원을 모두 빌었으면 누를 수 없다.
      const code = LN.wishCode(stars, now, tz);
      html += `<div class="adv-opts"><button class="pill-btn${code === 0 ? ' accent' : ''} adv-opt" data-journal="advWish"${code === 4 ? ' disabled' : ''}>${esc(U.wishKey)} · ${LN.wishesTonight(stars, today)}/${LN.WISH_MAX}</button></div>`;
    }
    html += `<div class="adv-line"><b>${esc(U.beachHead)}</b>${esc(LN.beachLine(stars.beach.length))}`
      + ` <button class="pill-btn small" data-journal="advBeach">${esc(U.beachBtn)}</button></div>`
      + `<div class="small-note">${esc(U.rule)}</div>`
      + `<div class="small-note">${esc(U.together)}</div>`;
    return html + '</div>';
  }
  function advIngHtml(g) {
    const have = g[0] === 0 ? craftBox.mats[g[1]] : LK.ingNames(g).reduce((s, name) => s + advBagHave(name), 0);
    const enough = have >= g[2];
    let note = '';
    if (advIngKeeps(g)) note += ` <em>${esc(LK.UI.keepNote)}</em>`;
    if (g[0] === 1 && advCropWanted(g[1])) note += ` <em class="warn">${esc(LK.UI.wantNote)}</em>`;
    return `<span class="adv-ing${enough ? '' : ' lack'}">${g[0] === 0 ? advMatDot(g[1]) : ''}${esc(LK.ingLabel(g))} <i>(${have})</i>${note}</span>`;
  }
  function advRecipeHtml(kind, idx, prog) {
    const U = LK.UI, r = LK.recipe(kind, idx);
    if (!LK.known(kind, idx, prog)) {
      return `<div class="adv-recipe unknown"><b>${esc(U.unknown)}</b><span class="small-note">${esc(LK.learnLine(kind, idx))}</span></div>`;
    }
    const code = LK.makeCode(craftBox, kind, idx, prog, advBagHave);
    const have = kind === 0 ? `${craftBox.dishes[idx]}/${LK.DISH_MAX}` : String(advFurnOwned(r));
    return `<div class="adv-recipe${code === 0 ? ' can' : ''}">`
      + `<div class="adv-recipe-top"><b>${esc(r.name)}</b><span class="small-note">${esc(U.have)} ${have}</span></div>`
      + `<div class="small-note">${esc(kind === 0 ? `${LK.effectLine(idx)} · ${U.effectFor}` : (r.indoor ? U.indoor : U.outdoor))}</div>`
      + `<div class="adv-ings">${r.ing.map(advIngHtml).join('')}</div>`
      + `<button class="pill-btn small accent" data-journal="advMake" data-kind="${kind}" data-idx="${idx}"${code === 0 ? '' : ' disabled'} title="${esc(code ? LK.makeFail(code) : '')}">${esc(U.makeBtn)}</button>`
      + (code === 3 ? `<span class="small-note">${esc(U.full)}</span>` : '')
      + '</div>';
  }
  function advCraftHtml() {
    const U = LK.UI, prog = advProgress();
    let html = `<h3 class="album-head">${esc(U.matHead)}</h3><div class="adv-mats">`;
    LK.MATS.forEach((m, i) => {
      const n = craftBox.mats[i];
      html += `<div class="adv-mat${n > 0 ? '' : ' none'}">${advMatDot(i)}<b>${esc(m.name)}</b><span class="adv-mat-n">×${n}</span>`
        + `<span class="small-note">${esc(m.from)}</span>`
        + `<button class="pill-btn small" data-journal="advSell" data-mat="${i}"${n > 0 ? '' : ' disabled'}>${esc(U.sellBtn)} (${LG.fmtBell(LK.matSellPrice(i, growth.intellect))}벨)</button></div>`;
    });
    html += `</div><div class="small-note">${esc(U.matNote)}</div>`
      + `<h3 class="album-head">${esc(U.dishHead)}</h3><div class="adv-recipes">`;
    for (let i = 0; i < LK.DISH_COUNT; i++) html += advRecipeHtml(0, i, prog);
    html += `</div><div class="small-note">${esc(U.dishNote)}</div>`
      + `<h3 class="album-head">${esc(U.furnHead)}</h3><div class="adv-recipes">`;
    for (let i = 0; i < LK.FURN_COUNT; i++) html += advRecipeHtml(1, i, prog);
    html += `</div><div class="small-note">${esc(U.furnNote)}</div>`;
    return html;
  }
  /** 수첩의 모험 탭 */
  function advHtml() {
    const views = [LX.UI.view, LN.UI.view, LK.UI.view];
    let html = '<div class="adv-views">'
      + views.map((v, i) => `<button class="pill-btn small${advView === i ? ' active' : ''}" data-journal="advView" data-view="${i}">${esc(v)}</button>`).join('')
      + `<span class="small-note adv-keys">${esc(LX.UI.keyNote)}</span></div>`;
    if (journalFlash) html += `<div class="quest-flash ${journalFlash.good ? 'good' : 'bad'}">${esc(journalFlash.text)}</div>`;
    return html + (advView === 1 ? advStarHtml() : advView === 2 ? advCraftHtml() : advExploreHtml());
  }
  function advRenderKey() {
    const now = advNow(), tz = journalTzMin();
    return [
      advView, advMealPick, advLeaveAsk, advLearned, explore, craftBox, stars.beach, stars.wishes, stars.night, stars.seenDay,
      advToday(), advView === 0 ? [growthStats6(), isIndoors ? '' : regionAt(player.x, player.y).id] : 0,
      advView === 1 ? [LN.nightOpen(stars, now, tz), LN.isNight(now, tz), LN.wishCode(stars, now, tz)] : 0,
      advView === 2 ? [journalBag(), inventory.length, ownedFurn, ownedIndoor, growth.intellect, journal.collection.keepNew] : 0,
    ];
  }
  /** 모험 탭의 버튼 */
  function advClick(act, b) {
    const num = (k) => Number(b.dataset[k]);
    if (act === 'advView') advSetView(num('view'));
    else if (act === 'advMeal') { advMealPick = num('dish') >= 0 && craftBox.dishes[num('dish')] > 0 ? num('dish') : -1; audio.playSfx('pop'); renderJournalModal(); }
    else if (act === 'advGo') advStart(num('place'));
    else if (act === 'advVisit') advGoVisit(num('place'));
    else if (act === 'advOpt') advChoose(num('opt'));
    else if (act === 'advCamp') advCamp(num('act'), b.dataset.dish === undefined ? -1 : num('dish'));
    else if (act === 'advChest') advOpenChest();
    else if (act === 'advLeave') advLeave();
    else if (act === 'advOk') advClose();
    else if (act === 'advWish') advWish();
    else if (act === 'advBeach') advGoBeach();
    else if (act === 'advMake') advMake(num('kind'), num('idx'));
    else if (act === 'advSell') advSellMat(num('mat'));
  }
  function advSetView(v) {
    if (v !== 0 && v !== 1 && v !== 2) return;
    advView = v; advLeaveAsk = false; journalFlash = null;
    audio.playSfx('pop');
    renderJournalModal();
  }
  /** X(탐험)·N(별똥별 밤)·K(제작·요리) 키. N 은 소원을 빌 수 있는 밤이면 바로 소원을 빈다. */
  function advKey(view) {
    if (view === 1 && !journalModalOpen() && advNightOpen() && !isIndoors) { advWish(); return; }
    if (journalModalOpen() && journalTab === 4) {
      if (advView === view) { audio.playSfx('pop'); closeModals(); } else advSetView(view);
      return;
    }
    advView = view; advLeaveAsk = false;
    if (journalModalOpen()) journalSetTab(4); else journalOpenModal(4);
  }
  /** '수첩' 버튼의 알림에 더할 것: 탐험을 한 번도 안 떠났을 때, 열어 보지 않은 결과가 있을 때 */
  function advAlert() {
    const today = advToday();
    return (LN.clockOk(stars, today) && LX.alert(explore, today)) || (!!explore.trip && explore.trip.done !== 0);
  }
  /** 도구 줄 위의 소원 줄 (별똥별 밤의 밤 시간에만) */
  function advTeaser() {
    if (isIndoors || arena.spectating || musicPlay || !advNightOpen()) return null;
    return LN.statusLine(stars, advNow(), journalTzMin());
  }
  function updateAdvHud() {
    const el = arenaEl('starTeaser');
    if (!el) return;
    const teaser = advTeaser();
    el.classList.toggle('hidden', !teaser);
    // 좁은 화면에서는 소원 줄을 따로 세우지 않는다: 도구 줄 끝의 소원 단추와 도움말 줄의 글로 보인다 (style.css 의 body.star-night).
    if (document.body && document.body.classList) document.body.classList.toggle('star-night', !!teaser);
    if (teaser) {
      setText(arenaEl('starTeaserText'), teaser);
      const code = LN.wishCode(stars, advNow(), journalTzMin());
      for (const id of ['btnWish', 'btnWishTool']) {
        const btn = arenaEl(id);
        if (!btn) continue;
        btn.classList.toggle('accent', code === 0);
        // 오늘 밤의 소원을 모두 빌었으면 누를 수 없다.
        btn.disabled = code === 4;
      }
    }
  }

  // -- 그림 --
  /** 탐험 창의 그림: 곳의 빛깔 바탕에 길과 내 캐릭터 (매 프레임) */
  function advDrawScene() {
    if (!journalModalOpen() || journalTab !== 4 || advView !== 0) return;
    const cv = document.getElementById('advCanvas');
    if (!cv || typeof cv.getContext !== 'function') return;
    const place = Number(cv.dataset && cv.dataset.place) || 0, step = Number(cv.dataset && cv.dataset.step) || 0, done = Number(cv.dataset && cv.dataset.done) || 0;
    const color = LX.PLACES[Math.max(0, Math.min(LX.PLACE_COUNT - 1, place))].color;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const w = Math.max(200, cv.clientWidth || 440), h = 120;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    c.fillStyle = albumRgb(color, 0.30); c.fillRect(0, 0, w, h);
    // 먼 풍경: 곳마다 다른 실루엣
    c.fillStyle = albumRgb(color, 0.55);
    if (place === 0) { for (let i = 0; i < 5; i++) { const x = (i + 0.5) * w / 5; c.beginPath(); c.moveTo(x - 46, h - 26); c.lineTo(x, 18 + (i % 2) * 14); c.lineTo(x + 46, h - 26); c.closePath(); c.fill(); } }
    else if (place === 1) { for (let i = 0; i < 4; i++) { const x = (i + 0.5) * w / 4; c.fillRect(x - 9, 34 + (i % 2) * 10, 18, h - 60 - (i % 2) * 10); c.fillRect(x - 15, 28 + (i % 2) * 10, 30, 8); } }
    else if (place === 2) { for (let i = 0; i < 7; i++) { const x = (i + 0.5) * w / 7; c.beginPath(); c.arc(x, 40 + (i % 3) * 8, 26, 0, Math.PI * 2); c.fill(); c.fillRect(x - 4, 50, 8, h - 76); } }
    else { c.beginPath(); c.moveTo(w * 0.2, h - 26); c.lineTo(w * 0.32, 46); c.lineTo(w * 0.74, 34); c.lineTo(w * 0.82, h - 26); c.closePath(); c.fill(); c.fillRect(w * 0.5 - 3, 8, 6, 40); c.beginPath(); c.moveTo(w * 0.5 + 3, 10); c.lineTo(w * 0.5 + 34, 20); c.lineTo(w * 0.5 + 3, 30); c.closePath(); c.fill(); }
    // 바닥과 길
    c.fillStyle = albumRgb(color, 0.78); c.fillRect(0, h - 26, w, 26);
    const x0 = 34, x1 = w - 34, gy = h - 26;
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 3; c.setLineDash([2, 7]); c.lineCap = 'round';
    c.beginPath(); c.moveTo(x0, gy + 9); c.lineTo(x1, gy + 9); c.stroke(); c.setLineDash([]);
    for (let i = 0; i <= LX.STEP_CHEST; i++) {
      const x = x0 + (x1 - x0) * i / LX.STEP_CHEST;
      c.fillStyle = i < step || done === 1 ? '#fffaec' : 'rgba(255,255,255,0.45)';
      c.beginPath(); c.arc(x, gy + 9, i === LX.STEP_CAMP || i === LX.STEP_CHEST ? 6 : 4.2, 0, Math.PI * 2); c.fill();
    }
    // 야영지의 모닥불
    const campX = x0 + (x1 - x0) * LX.STEP_CAMP / LX.STEP_CHEST;
    c.fillStyle = '#fc7e2e'; c.beginPath(); c.arc(campX, gy - 4 - Math.abs(Math.sin(elapsed * 6)) * 1.5, 5, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffd35a'; c.beginPath(); c.arc(campX, gy - 3, 2.6, 0, Math.PI * 2); c.fill();
    // 보물상자
    c.fillStyle = '#a8713c'; c.fillRect(x1 - 11, gy - 12, 22, 14);
    c.fillStyle = done === 1 ? '#ffe070' : '#d8a252'; c.fillRect(x1 - 11, gy - (done === 1 ? 20 : 15), 22, 5);
    c.fillStyle = '#ffe070'; c.fillRect(x1 - 2, gy - 8, 4, 5);
    // 내 캐릭터 (기력이 다했거나 돌아왔으면 길의 처음에 선다)
    const at = done === 2 || done === 3 ? 0 : Math.min(LX.STEP_CHEST, step);
    const px = x0 + (x1 - x0) * at / LX.STEP_CHEST;
    c.save();
    c.translate(px, gy + 4);
    drawCharacterWithParts(c, 0, 0, player, 0.62, false);
    c.restore();
  }
  /** 섬의 탐험 입구 그림 (길을 막지 않는다) */
  function drawAdvTrail(p) {
    const [px, py] = advTrailPos(p);
    const pl = LX.PLACES[p];
    ctx.fillStyle = 'rgba(20,30,40,0.16)'; ctx.beginPath(); ctx.ellipse(px, py + 4, 30, 9, 0, 0, Math.PI * 2); ctx.fill();
    if (p === 0) {
      // 설산 동굴: 눈 덮인 바위와 푸르게 빛나는 입구
      ctx.fillStyle = '#9aa8ba'; ctx.beginPath(); ctx.moveTo(px - 34, py + 4); ctx.lineTo(px - 22, py - 34); ctx.lineTo(px, py - 48); ctx.lineTo(px + 24, py - 32); ctx.lineTo(px + 34, py + 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f4f9fe'; ctx.beginPath(); ctx.moveTo(px - 22, py - 34); ctx.lineTo(px, py - 48); ctx.lineTo(px + 24, py - 32); ctx.lineTo(px + 10, py - 30); ctx.lineTo(px - 2, py - 38); ctx.lineTo(px - 12, py - 28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#243a5c'; ctx.beginPath(); ctx.moveTo(px - 14, py + 4); ctx.lineTo(px - 14, py - 12); ctx.arc(px, py - 12, 14, Math.PI, 0); ctx.lineTo(px + 14, py + 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(126,200,236,${(0.35 + 0.25 * Math.sin(elapsed * 2.2)).toFixed(2)})`; ctx.beginPath(); ctx.arc(px, py - 8, 8, 0, Math.PI * 2); ctx.fill();
    } else if (p === 1) {
      // 사막 유적: 무너진 아치와 쓰러진 기둥
      ctx.fillStyle = '#c8a06a'; ctx.fillRect(px - 26, py - 40, 11, 44); ctx.fillRect(px + 15, py - 28, 11, 32);
      ctx.fillStyle = '#b48c58'; ctx.fillRect(px - 30, py - 46, 19, 7); ctx.fillRect(px + 11, py - 33, 19, 6);
      ctx.strokeStyle = '#c8a06a'; ctx.lineWidth = 8; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(px - 2, py - 40, 19, Math.PI, Math.PI * 1.62); ctx.stroke();
      ctx.fillStyle = '#d6b27c'; roundRect(px + 2, py - 4, 26, 8, 3); ctx.fill();
      ctx.fillStyle = '#8a6a3e'; ctx.fillRect(px - 23, py - 30, 5, 2.5); ctx.fillRect(px - 23, py - 22, 5, 2.5); ctx.fillRect(px + 18, py - 20, 5, 2.5);
    } else if (p === 2) {
      // 깊은 숲: 속이 빈 큰 나무
      ctx.fillStyle = '#7a5434'; roundRect(px - 18, py - 40, 36, 46, 9); ctx.fill();
      ctx.fillStyle = '#3f7e44'; ctx.beginPath(); ctx.arc(px - 16, py - 44, 19, 0, Math.PI * 2); ctx.arc(px + 15, py - 46, 20, 0, Math.PI * 2); ctx.arc(px, py - 58, 21, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2a1c12'; ctx.beginPath(); ctx.moveTo(px - 9, py + 5); ctx.lineTo(px - 9, py - 12); ctx.arc(px, py - 12, 9, Math.PI, 0); ctx.lineTo(px + 9, py + 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(190,240,150,${(0.4 + 0.3 * Math.sin(elapsed * 2.6 + 1)).toFixed(2)})`; ctx.beginPath(); ctx.arc(px + 3, py - 10, 2.4, 0, Math.PI * 2); ctx.arc(px - 4, py - 3, 1.8, 0, Math.PI * 2); ctx.fill();
    } else {
      // 난파선: 기울어진 선체와 돛대, 펄럭이는 깃발 조각
      ctx.save(); ctx.translate(px, py); ctx.rotate(-0.16);
      ctx.fillStyle = '#8a5c36'; ctx.beginPath(); ctx.moveTo(-34, -12); ctx.lineTo(34, -16); ctx.lineTo(24, 6); ctx.lineTo(-26, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6c4526'; ctx.fillRect(-28, -6, 52, 3);
      ctx.fillStyle = '#5c3a20'; ctx.fillRect(-3, -60, 5, 48);
      const wave = Math.sin(elapsed * 3) * 3;
      ctx.fillStyle = '#e8eef2'; ctx.beginPath(); ctx.moveTo(2, -58); ctx.lineTo(24, -52 + wave); ctx.lineTo(2, -42); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#243a5c'; ctx.beginPath(); ctx.arc(-14, -4, 3.4, 0, Math.PI * 2); ctx.arc(8, -5, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // 이름표
    ctx.font = 'bold 10.5px "Noto Sans KR", sans-serif'; ctx.textAlign = 'center';
    const lw = ctx.measureText(pl.name).width + 14;
    ctx.fillStyle = 'rgba(40,52,60,0.82)'; roundRect(px - lw / 2, py + 9, lw, 16, 6); ctx.fill();
    ctx.fillStyle = '#fffaec'; ctx.fillText(pl.name, px, py + 21);
    if (advNearTrail() === p && activeTool === 0 && !arena.spectating) {
      ctx.fillStyle = '#ffe070'; ctx.beginPath(); ctx.arc(px, py - 70 + Math.sin(elapsed * 4) * 2, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  /** 해변에 놓인 별조각 */
  function drawAdvFragment(spot) {
    const [x, y] = advBeachPos(spot);
    const tw = 0.5 + 0.5 * Math.sin(elapsed * 3.4 + spot * 1.7);
    ctx.fillStyle = `rgba(255,236,150,${(0.22 + 0.22 * tw).toFixed(2)})`; ctx.beginPath(); ctx.arc(x, y - 4, 13 + tw * 3, 0, Math.PI * 2); ctx.fill();
    drawAdvStarShape(ctx, x, y - 4, 7.5, '#f6ce54', '#fff6c8');
  }
  function drawAdvStarShape(c, x, y, r, fill, core) {
    c.fillStyle = fill;
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 === 0 ? r : r * 0.45;
      if (i === 0) c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath(); c.fill();
    c.fillStyle = core; c.beginPath(); c.arc(x, y, r * 0.28, 0, Math.PI * 2); c.fill();
  }
  /** 별똥별 밤: 화면 위쪽의 밤하늘 띠와 지나가는 별똥별 ('시간' 버튼과 상관없이 실제 밤에만) */
  function drawAdvSky(W, H) {
    if (arena.spectating || !advNightOpen()) return;
    // 섬 전체에 옅은 밤빛을 깔고, 위쪽 절반 가까이를 밤하늘로 물들인다.
    ctx.fillStyle = 'rgba(16,24,70,0.22)'; ctx.fillRect(0, 0, W, H);
    const sky = advSky(), bh = sky.band;
    const g = ctx.createLinearGradient(0, 0, 0, bh);
    g.addColorStop(0, 'rgba(12,18,58,0.9)'); g.addColorStop(0.55, 'rgba(22,34,90,0.5)'); g.addColorStop(1, 'rgba(22,34,84,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, bh);
    for (let i = 0; i < 70; i++) {
      const sx = ((i * 197 + 61) % 1000) / 1000 * W, sy = ((i * 331 + 17) % 1000) / 1000 * bh * 0.8;
      const tw = 0.45 + 0.45 * Math.sin(elapsed * (1.2 + (i % 5) * 0.4) + i);
      ctx.fillStyle = `rgba(255,250,224,${(tw * (1 - sy / bh)).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(sx, sy, i % 7 === 0 ? 2.2 : 1.4, 0, Math.PI * 2); ctx.fill();
    }
    // 별똥별: 위쪽 판들 바로 아래의 하늘 창을 지나간다 (판이나 소원 줄에 가리지 않는다).
    const st = sky.star;
    if (!st) return;
    const { x: hx, y: hy, tx, ty, fade } = st;
    const tail = ctx.createLinearGradient(tx, ty, hx, hy);
    tail.addColorStop(0, 'rgba(255,244,190,0)'); tail.addColorStop(1, `rgba(255,244,190,${(0.95 * fade).toFixed(2)})`);
    ctx.strokeStyle = tail; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.globalAlpha = fade;
    ctx.fillStyle = 'rgba(255,244,190,0.28)'; ctx.beginPath(); ctx.arc(hx, hy, st.r * 1.9, 0, Math.PI * 2); ctx.fill();
    drawAdvStarShape(ctx, hx, hy, st.r, '#fff2b0', '#ffffff');
    ctx.globalAlpha = 1;
  }

  /** 점검용: ?open=adventure&at=new|trip|camp|result|fail|star|beach|craft|items 로 꾸민 장면을 연다 (저장하지 않는다). */
  function advOpenAtStart(at) {
    const preset = at || '';
    if (preset) saveDisabled = true;
    let open = true;
    if (preset === 'star') {
      // 낮에 열어 봐도 별똥별 밤이 보이게, 모험의 시계만 다음 별똥별 밤의 밤 9시로 옮긴다.
      const tz = journalTzMin(), real = LN.clampDay(LN.dayNo(Date.now(), tz));
      const night = real + LN.daysToNext(real);
      advNowShift = night * LN.DAY_MS + (LN.DAY_START_HOUR + 16) * 3600000 - tz * 60000 - Date.now();
    }
    const today = advToday();
    advView = 0; advMealPick = -1; advLeaveAsk = false; advLearned = [];
    if (preset) {
      explore = LX.emptyState(); stars = LN.emptyState(); craftBox = LK.emptyState();
      stars.seenDay = today; stars.settled = LN.lastBefore(today); stars.toldDay = today;
      explore.day = today;
    }
    const stats = (v) => { STAT_KEYS.forEach(k => { growth[k] = v; }); };
    /** 정해진 씨앗으로 걸음을 n 번 나아간다 (사건은 첫째 접근, 야영은 쉬기) */
    const walk = (n) => {
      for (let i = 0; i < n && explore.trip && explore.trip.done === 0; i++) {
        const kind = LX.stepKind(explore);
        if (kind === 'event') { const r = LX.choose(explore, 0, growthStats6()); if (r && r.mat >= 0) LK.addMat(craftBox, r.mat, 1); }
        else if (kind === 'camp') LX.camp(explore, 0, -1);
        else LX.openChest(explore);
      }
    };
    if (preset === 'new') {
      stats(25);
      advStandAt(LX.PLACES[2].stand[0], LX.PLACES[2].stand[1], 'east');
    } else if (preset === 'trip' || preset === 'camp') {
      stats(preset === 'trip' ? 60 : 110);
      craftBox.dishes[0] = 1; craftBox.dishes[4] = 2;
      advStandAt(LX.PLACES[2].stand[0], LX.PLACES[2].stand[1], 'east');
      LX.start(explore, 2, today, 2024, preset === 'trip' ? 4 : -1);
      walk(preset === 'trip' ? 1 : 2);
    } else if (preset === 'result') {
      stats(999);
      explore.clears = [1, 0, 2, 0]; explore.trips = 5; explore.camps = 5;
      advStandAt(LX.PLACES[0].stand[0], LX.PLACES[0].stand[1], 'north');
      // 큰 상자와 보물이 함께 나오는 씨앗을 찾는다.
      for (let seed = 1; seed < 400; seed++) {
        const probe = LX.normalize(JSON.parse(JSON.stringify(explore)));
        LX.start(probe, 0, today, seed, -1);
        while (probe.trip.done === 0) { const k = LX.stepKind(probe); if (k === 'event') LX.choose(probe, 0, growthStats6()); else if (k === 'camp') LX.camp(probe, 0, -1); else LX.openChest(probe); }
        if (probe.trip.done === 1 && probe.trip.chest.tier === 2 && probe.trip.chest.treasure >= 0) { LX.start(explore, 0, today, seed, -1); break; }
      }
      if (!explore.trip) LX.start(explore, 0, today, 1, -1);
      walk(5);
      const before = LX.progress(LX.emptyState(), stars);
      advOpenChest();
      advLearned = LK.newlyKnown(before, advProgress()).map(([k, i]) => LK.recipe(k, i).name);
      journalFlash = null;
    } else if (preset === 'fail') {
      stats(0);
      advStandAt(LX.PLACES[0].stand[0], LX.PLACES[0].stand[1], 'north');
      for (let seed = 1; seed < 400; seed++) {
        const probe = LX.emptyState();
        LX.start(probe, 0, today, seed, -1);
        while (probe.trip.done === 0) { const k = LX.stepKind(probe); if (k === 'event') LX.choose(probe, 0, growthStats6()); else if (k === 'camp') LX.camp(probe, 2, -1); else LX.openChest(probe); }
        if (probe.trip.done === 2 && probe.trip.loot.some(n => n > 0)) {
          LX.start(explore, 0, today, seed, -1);
          while (explore.trip.done === 0) { const k = LX.stepKind(explore); if (k === 'event') { const r = LX.choose(explore, 0, growthStats6()); if (r.mat >= 0) LK.addMat(craftBox, r.mat, 1); } else LX.camp(explore, 2, -1); }
          break;
        }
      }
      advSendHome();
    } else if (preset === 'star') {
      advView = 1;
      stars.night = today; stars.wishes = 3; stars.together = 1; stars.wishTotal = 3;
      advStandAt(LN.BEACH_VISIT[0], LN.BEACH_VISIT[1], 'village');
      open = false;
    } else if (preset === 'beach') {
      advView = 1;
      LN.place(stars, 5, 7);
      stars.wishTotal = 4; stars.pickTotal = 2; craftBox.mats[LK.MAT.STAR] = 2;
      advStandAt(LN.BEACH_VISIT[0], LN.BEACH_VISIT[1], 'village');
      open = false;
    } else if (preset === 'craft') {
      advView = 2;
      craftBox.mats = [14, 5, 4, 3, 6, 2]; craftBox.dishes = [1, 0, 2, 0, 5, 0, 1];
      explore.trips = 9; explore.camps = 7; explore.clears = [1, 0, 3, 1];
      stars.wishTotal = 6; stars.pickTotal = 5;
      inventory = [];
      farmGiveCrop(3, 0, 3); farmGiveCrop(1, 0, 2); farmGiveCrop(0, 0, 4); farmGiveCrop(2, 1, 2);
      ['사과', '복숭아', '오렌지', '붕어', '붕어', '은어'].forEach(name => addItem(name, ITEM_BASE_PRICE.get(name) || 0));
    } else if (preset === 'items') {
      // 새 가구 6가지: 야외 셋은 마을 광장 옆에, 실내 셋은 방 한가운데에 놓는다.
      [['logswing', 28, 28], ['starlantern', 30, 29], ['runecairn', 33, 29]].forEach(([kind, tx, ty]) => {
        if (!isOutdoorTileOccupied(tx, ty) && canPlaceOutdoorFurnTile(tileAt(tx, ty))) furniture.push({ tx, ty, kind, custom: true });
      });
      house.items = house.items.filter(it => !(it.ty === 3 && it.tx >= 2 && it.tx <= 7));
      [['starmobile', 3], ['icelamp', 5], ['seachime', 7]].forEach(([kind, tx]) => { house.items.push({ tx, ty: 3, kind }); });
      advStandAt(30.5, 30.2, 'village');
      open = false;
    }
    player.bubble = null; player.emote = null;
    updateStatusHud();
    if (open) { journalTab = 4; journalSay = null; if (preset !== 'result') journalFlash = null; openModal('modalJournal'); }
    updateJournalHud();
    updateAdvHud();
  }

  // ---- 남쪽 섬마을 음악당: 악기 여섯 가지 · 자유 연주 · 곡 공연 · 숙련도 ----
  // 규칙·표·문구는 music.js(LeafMusic)에 있고, 여기서는 게임 상태·화면·소리와 잇는다.
  // 진행 상황은 육성 기록(growth.music)에 들어 있어서 함께 저장되고 함께 처음으로 돌아간다.
  // 공연 뒤 관객이 쉬는 시간은 다른 대기 시간처럼 growth.cd.music 에 적어 둔다.

  const MUSIC_STAGE_X = MU.STAGE_SPOT[0] * TILE, MUSIC_STAGE_Y = MU.STAGE_SPOT[1] * TILE;
  const MUSIC_STAGE_HW = MU.STAGE_HALF[0] * TILE, MUSIC_STAGE_HH = MU.STAGE_HALF[1] * TILE;
  const MUSIC_PLAY_X = MU.PLAY_SPOT[0] * TILE, MUSIC_PLAY_Y = MU.PLAY_SPOT[1] * TILE;
  // 등급별 결과 현수막 빛깔 (D, C, B, A, S)
  const MUSIC_GRADE_COLORS = [
    { bg: '#eef0f4', line: '#9aa4b4', fg: '#46505e' }, { bg: '#e4f4ff', line: '#6aaee0', fg: '#24557c' },
    { bg: '#e6f8e8', line: '#6cc07a', fg: '#2a6234' }, { bg: '#fff0c8', line: '#e0a640', fg: '#6a4410' },
    { bg: '#ffe4f0', line: '#e0609a', fg: '#7a1e4c' },
  ];
  // 관객이 흔드는 작은 응원 깃발의 빛깔 (분홍, 하늘)
  const MUSIC_FLAG_COLORS = [[255, 143, 163], [124, 195, 242]];
  /** 음악당 창에서 고른 악기 */
  let musicInst = 2;
  /** 음악당 창 맨 위에 보여 줄 악사의 한마디 (없으면 지금 상황에 맞는 말을 고른다) */
  let musicSay = null;
  /** 음악당 창에서 방금 한 일의 결과 { text, good } */
  let musicFlash = null;
  let musicLastKey = '';
  /**
   * 지금 하는 연주 { sess, start: 시작 시각(ms), beat: 다음 박자 번호, ended, result, endedAt, until: 결과를 내리는 시각(ms) }
   * 곡 연주(sess.song >= 0)는 무대 한가운데에 서서 하고, 자유 연주는 선 자리에서 한다.
   */
  let musicPlay = null;
  /** 연주하는 사람 머리 위로 떠오르는 음표 { x, y, t, color, sx } */
  const musicNotes = [];
  /** 패드마다 누른 빛이 남은 시간 (초) */
  const musicPadGlow = [0, 0, 0, 0, 0];
  /** 다른 사람이 마지막으로 섬마을에서 연주한 시각 (ms). JAM_SECS 안이면 함께 연주한 것(합주)이다. */
  let musicJamAt = -Infinity;
  /** 관객의 들뜸 (0~1): 콤보가 이어지면 오르고 놓치면 가라앉는다 */
  let musicHype = 0.05;
  /** 방금 '완벽해요'를 냈을 때의 박수 (0~1) */
  let musicCheer = 0;

  function musicQ() { return growth.music; }
  /** 관객이 다시 들으러 올 때까지 남은 초 (0 이면 기다리는 중) */
  function musicRest() { return cdLeft(growth.cd.music); }
  /** 지금 남쪽 섬마을(다도해)에 서 있는가 (연주는 여기서만 할 수 있다) */
  function musicInSouth() { return !isIndoors && regionAt(player.x, player.y).id === 'south'; }
  /** 그 악기를 너그럽게 해 주는 능력치의 지금 값 */
  function musicStatOf(inst) { return growth[STAT_KEYS[MU.INSTRUMENTS[inst].stat]]; }
  function musicLevel(inst) { return MU.instLevel(musicQ(), inst); }
  function musicJamOn() { return performance.now() - musicJamAt < MU.JAM_SECS * 1000; }
  function musicNearNpc() { return !isIndoors && Math.hypot(musician.x - player.x, musician.y - player.y) < MU.TALK_REACH; }
  /** 악사 머리 위에 알림을 띄울 때: 아직 인사 전 */
  function musicAlert() { return !musicQ().met; }
  function musicPlaying() { return !!musicPlay && !musicPlay.ended; }
  /** 곡을 연주하는 동안에는 무대에서 걷지 않는다 */
  function musicLocksMove() { return musicPlaying() && musicPlay.sess.song >= 0; }
  /** 연주를 시작한 때부터 흐른 초 (탭이 숨겨진 동안은 흐르지 않는다) */
  function musicNow() {
    if (!musicPlay) return 0;
    const now = musicPlay.hiddenAt !== null ? musicPlay.hiddenAt : performance.now();
    return Math.max(0, (now - musicPlay.start) / 1000);
  }
  /** 고른 악기가 없어졌으면(육성을 처음부터 다시 했을 때) 가진 악기 가운데 첫 번째로 바꾼다 */
  function musicFixInst() {
    const q = musicQ();
    if (!q.owned[musicInst]) musicInst = Math.max(0, q.owned.indexOf(true));
    return musicInst;
  }

  /** 악기 한 음을 울린다 (vol: 크기 배율) */
  function musicSound(inst, lane, vol = 1) {
    const it = MU.INSTRUMENTS[inst];
    if (it && typeof audio.playInstrument === 'function') audio.playInstrument(it.sound, it.hz[lane], vol);
  }
  /** 연주하는 사람 머리 위로 음표 하나가 떠오른다 */
  function musicFloat(x, y, lane) {
    musicNotes.push({ x: x + (Math.random() - 0.5) * 18, y: y - 64, t: 1.3, color: MU.LANE_COLORS[lane], sx: (Math.random() - 0.5) * 24 });
    if (musicNotes.length > 40) musicNotes.shift();
  }

  /** 악사에게 말을 건다: 한마디를 듣고 음악당 창이 열린다. */
  function musicTalkNpc() {
    const q = musicQ();
    const line = MU.npcLine(q, musicRest());
    musician.bubble = { text: line, t: 6.5 };
    musician.emote = { kind: q.met ? 'music' : 'wave', t: 3.5 };
    musician.fx = player.x < musician.x ? -1 : 1; // 말을 건 쪽을 바라본다
    audio.playSfx('chat');
    addChat(musician.name, line);
    if (!q.met) { q.met = true; saveProgress(); }
    musicSay = line;
    musicFlash = null;
    openModal('modalMusic');
  }

  function musicModalOpen() {
    const el = arenaEl('modalMusic');
    return !!el && !el.classList.contains('hidden') && !backdrop.classList.contains('hidden');
  }
  function refreshMusicModalIfOpen() { if (musicModalOpen()) renderMusicModal(); }
  /** 음악당 창을 연다 (남쪽 섬마을에서만). 열지 못하면 까닭을 알려 주고 false. */
  function musicOpenModal() {
    if (arena.spectating || musicPlaying()) return false;
    if (!musicInSouth()) { showToast(MU.MSG_AWAY); return false; }
    musicSay = null;
    musicFlash = null;
    audio.playSfx('pop');
    openModal('modalMusic');
    return true;
  }
  /** M 키: 음악당 창을 열고 닫는다. */
  function musicToggleModal() {
    if (musicModalOpen()) { audio.playSfx('pop'); closeModals(); } else musicOpenModal();
  }

  /** 음악당 창에서 악기를 고른다 (고른 악기 소리를 한 번 들려준다). */
  function musicSelect(inst) {
    if (!(inst >= 0 && inst < MU.INSTRUMENTS.length) || !musicQ().owned[inst]) return false;
    musicInst = inst;
    musicSound(inst, 2, 0.8);
    musicFlash = null;
    refreshMusicModalIfOpen();
    return true;
  }

  /** 악기를 산다. */
  function musicBuy(inst) {
    if (!(inst >= 0 && inst < MU.INSTRUMENTS.length)) return null;
    const r = MU.buy(musicQ(), inst, bells);
    if (r.ok) {
      bells = r.bells;
      musicInst = inst;
      audio.playSfx('coin');
      musicSound(inst, 2, 0.9);
      saveProgress();
      updateStatusHud();
    } else audio.playSfx('pop');
    musicFlash = { text: r.msg, good: r.ok };
    showToast(r.msg);
    refreshMusicModalIfOpen();
    return r;
  }

  /** 연주를 시작한다 (song 이 -1 이면 자유 연주). 시작하지 못하면 까닭을 알려 주고 false. */
  function musicStart(song) {
    if (arena.spectating || musicPlaying()) return false;
    const fail = (msg) => {
      musicFlash = { text: msg, good: false };
      showToast(msg);
      refreshMusicModalIfOpen();
      return false;
    };
    if (!musicInSouth()) return fail(MU.MSG_AWAY);
    if (schedActiveSlot >= 0) return fail(MU.MSG_BUSY);
    const q = musicQ(), inst = musicFixInst();
    const block = MU.playBlock(q, inst, song);
    if (block) return fail(block);
    const practice = song >= 0 && musicRest() > 0;
    fishing = null;
    player.walkTarget = null;
    if (song >= 0) {
      // 무대 한가운데에 서서 관객 쪽을 바라본다.
      player.x = MUSIC_PLAY_X; player.y = MUSIC_PLAY_Y;
      player.fx = 0; player.fy = 1;
    }
    const sess = MU.newSession(inst, song, practice, musicStatOf(inst), musicLevel(inst));
    musicPlay = { sess, start: performance.now(), beat: 0, ended: false, result: null, endedAt: 0, until: 0, hiddenAt: null };
    musicHype = 0.25;
    musicCheer = 0;
    musicPadGlow.fill(0);
    closeModals();
    document.body.classList.add('music-playing');
    renderMusicPlayHud(true);
    player.bubble = null;
    player.emote = { kind: 'music', t: 2.5 };
    musician.emote = { kind: 'music', t: 3 };
    if (song >= 0) {
      showToast(MU.startText(inst, song, practice), 4200);
      if (!practice) {
        addChat('음악당', MU.showChat(player.name, inst, song), true);
        mp.broadcast({ type: 'music_show', id: localId, name: player.name, inst, song });
      }
    } else showToast(MU.freeStartText(inst), 4200);
    return true;
  }

  /** 패드 하나를 누른다 (1~5 키, 패드 버튼). 곡 연주면 판정(2 완벽, 1 좋아요, -1 판정할 음표 없음)을 돌려준다. */
  function musicPress(lane) {
    if (!musicPlaying() || !(lane >= 0 && lane < MU.LANES)) return -1;
    const s = musicPlay.sess;
    musicSound(s.inst, lane, 1);
    musicPadGlow[lane] = 0.18;
    musicFloat(player.x, player.y, lane);
    mp.broadcast({ type: 'music', id: localId, inst: s.inst, lane });
    if (s.song < 0) return -1;
    const j = MU.press(s, lane, musicNow());
    if (j === 2) musicCheer = 1;
    renderMusicPlayHud(false);
    return j;
  }

  /** 곡이 끝났다: 등급과 보상을 정하고 결과를 보여 준다. */
  function musicFinish() {
    if (!musicPlaying() || musicPlay.sess.song < 0) return null;
    const s = musicPlay.sess;
    const r = MU.finish(musicQ(), s.inst, s.song, s.perfect, s.good, s.miss, growth, musicJamOn(), s.practice, player.name);
    if (r.bells > 0) bells += r.bells;
    // 여름 옷 '파도 소리': 정식 공연의 팁이 입은 부위마다 조금 는다.
    const outfitTip = s.practice ? 0 : LG.tipBonus(r.bells, decorWorn()[1]);
    if (outfitTip > 0) { bells += outfitTip; showToast(`'${LG.DATA.sets[1].name}' 옷 덕분에 팁을 ${LG.fmtBell(outfitTip)}벨 더 받았어요!`); }
    applyGain(r.gain);
    r.diary.forEach(pushDiary);
    if (r.trophy) addTrophy(r.trophy);
    if (!s.practice) growth.cd.music = cdAfter(MU.AUDIENCE_REST_SECS);
    recordIslandAction();
    musicPlay.ended = true;
    musicPlay.result = r;
    storySong();
    musicPlay.endedAt = performance.now();
    musicPlay.until = musicPlay.endedAt + MU.RESULT_SECS * 1000;
    if (r.chat) {
      addChat('음악당', r.chat, true);
      mp.broadcast({ type: 'music_done', id: localId, name: player.name, inst: s.inst, song: s.song, grade: r.grade, fullCombo: r.fullCombo });
    }
    audio.playSfx(r.grade >= 3 ? 'fanfare' : 'coin');
    player.emote = { kind: r.grade >= 3 ? 'joy' : 'music', t: 3 };
    musician.emote = { kind: r.grade >= 3 ? 'heart' : 'joy', t: 3 };
    musicCheer = r.grade >= 2 ? 1 : 0.4;
    if (r.grade >= 3) spawnParticles(player.x, player.y - 30, '#ffd65c', 16);
    const journalNote = journalEvent(LD.TASK.SONG, 1);
    saveProgress();
    updateStatusHud();
    refreshGrowthModalIfOpen();
    showToast(r.toast + journalNote, 5200);
    renderMusicPlayHud(true);
    return r;
  }

  /** 연주 화면을 내리고 평소 도구 줄로 돌아간다. */
  function musicEndPlay() {
    musicPlay = null;
    document.body.classList.remove('music-playing');
    renderMusicPlayHud(true);
  }
  /** 연주를 그만둔다 (Esc, '그만하기'). 곡 연주를 도중에 그만두면 보상이 없다. */
  function musicStop() {
    if (!musicPlay) return;
    const wasSong = musicPlay.sess.song >= 0, ended = musicPlay.ended;
    musicEndPlay();
    if (!ended) showToast(wasSong ? MU.MSG_STOPPED : MU.MSG_FREE_END);
  }

  /** 연주 중의 키: 1~5 패드, Esc 그만하기. 연주하는 동안에는 다른 창과 행동을 열지 않는다. 다룬 키면 true. */
  function musicKey(e) {
    const code = e.code;
    const m = /^(?:Digit|Numpad)([1-9])$/.exec(code);
    if (m) {
      const lane = Number(m[1]) - 1;
      if (!e.repeat && lane < MU.LANES) musicPress(lane);
      return true;
    }
    if (code === 'Escape') { musicStop(); return true; }
    if (musicPlay.ended && (code === 'Space' || code === 'KeyE' || code === 'Enter')) { musicEndPlay(); return true; }
    return code === 'KeyM' || code === 'Space' || code === 'KeyE' || code === 'KeyV' || code === 'KeyQ' || code === 'KeyF';
  }

  /** 다른 사람의 연주 소식: 같은 섬마을에 있으면 소리가 들리고 합주가 된다. 공연 소식은 채팅에 적는다. */
  function musicOnRemote(msg) {
    if (!msg || typeof msg.id !== 'string' || !msg.id || msg.id === localId) return;
    const inst = Math.floor(Number(msg.inst));
    if (!(inst >= 0 && inst < MU.INSTRUMENTS.length)) return;
    const r = remotes.get(msg.id);
    const rawName = typeof msg.name === 'string' && msg.name.trim() ? msg.name.trim() : (r && r.name) || '친구';
    const name = Array.from(rawName).slice(0, 16).join('');
    if (msg.type === 'music') {
      const lane = Math.floor(Number(msg.lane));
      if (!(lane >= 0 && lane < MU.LANES) || !r) return;
      r.musicInst = inst;
      r.musicAt = performance.now();
      musicFloat(r.x, r.y, lane);
      if (musicInSouth() && regionAt(r.x, r.y).id === 'south') {
        musicSound(inst, lane, 0.55);
        musicJamAt = performance.now();
      }
      return;
    }
    const song = Math.floor(Number(msg.song));
    if (!(song >= 0 && song < MU.SONGS.length)) return;
    if (msg.type === 'music_show') addChat('음악당', MU.showChat(name, inst, song), true);
    else if (msg.type === 'music_done') {
      const grade = Math.floor(Number(msg.grade));
      if (!(grade >= 0 && grade < MU.GRADE_NAMES.length)) return;
      addChat('음악당', MU.resultChat(name, inst, song, grade, msg.fullCombo === true), true);
    }
  }

  /** 악사의 말풍선·표정, 떠오르는 음표, 관객의 들뜸, 연주의 박자와 판정을 흘려보낸다. */
  function musicTick(dt) {
    if (musician.bubble) { musician.bubble.t -= dt; if (musician.bubble.t <= 0) musician.bubble = null; }
    if (musician.emote) { musician.emote.t -= dt; if (musician.emote.t <= 0) musician.emote = null; }
    if (musician.greetWait > 0) musician.greetWait -= dt;
    if (musician.greetWait <= 0 && !musician.emote && !musician.bubble && musicAlert() && !isIndoors
      && Math.hypot(musician.x - player.x, musician.y - player.y) < 170) {
      musician.emote = { kind: 'wave', t: 2.6 };
      musician.fx = player.x < musician.x ? -1 : 1;
      musician.greetWait = 18;
    }
    for (let i = musicNotes.length - 1; i >= 0; i--) {
      const n = musicNotes[i];
      n.t -= dt; n.y -= 34 * dt; n.x += n.sx * dt;
      if (n.t <= 0) musicNotes.splice(i, 1);
    }
    for (let i = 0; i < musicPadGlow.length; i++) musicPadGlow[i] = Math.max(0, musicPadGlow[i] - dt);
    musicCheer = Math.max(0, musicCheer - dt * 1.6);
    const sess = musicPlay ? musicPlay.sess : null;
    const goal = !sess ? (musicJamOn() ? 0.3 : 0.05) : sess.song < 0 ? 0.3 : 0.2 + Math.min(0.75, sess.combo * 0.05);
    musicHype += (goal - musicHype) * Math.min(1, dt * 3);
    if (!musicPlay) return;
    if (musicPlay.ended) {
      if (performance.now() >= musicPlay.until) musicEndPlay();
      return;
    }
    // 섬마을을 떠나거나 집에 들어가거나 관전을 시작하면 연주를 멈춘다.
    if (!musicInSouth() || arena.spectating) { musicStop(); return; }
    if (sess.song < 0) return;
    if (document.hidden) {
      if (musicPlay.hiddenAt === null) musicPlay.hiddenAt = performance.now();
      return;
    }
    if (musicPlay.hiddenAt !== null) {
      musicPlay.start += Math.max(0, performance.now() - musicPlay.hiddenAt);
      musicPlay.hiddenAt = null;
    }
    const t = musicNow();
    // 박자 소리: 첫 음 네 박 앞부터 마지막 음까지, 곧 올 박자를 미리 걸어 둔다.
    const beatSecs = MU.halfBeatSecs(MU.SONGS[sess.song].bpm) * 2;
    const lastNote = sess.times[sess.times.length - 1];
    while (musicPlay.beat < 999) {
      const bt = MU.INTRO_SECS + (musicPlay.beat - 4) * beatSecs;
      if (bt > lastNote + 0.01 || bt - t > 0.12) break;
      if (bt >= t - 0.05 && typeof audio.playBeat === 'function') audio.playBeat(musicPlay.beat % 4 === 0, Math.max(0, bt - t));
      musicPlay.beat += 1;
    }
    if (MU.tick(sess, t) > 0) renderMusicPlayHud(false);
    if (MU.sessionDone(sess, t)) musicFinish();
  }

  /** 남쪽 섬마을에서 아래쪽에 보여 주는 음악당 소식 (없으면 null) */
  function musicTeaser() { return (!musicInSouth() || arena.spectating || musicPlay) ? null : MU.teaserText(musicRest()); }

  /** 음악당 창을 다시 그려야 하는지 알아보는 열쇠 */
  function musicRenderKey() {
    return JSON.stringify([
      musicQ(), musicInst, musicRest() > 0, bells, STAT_KEYS.map(k => growth[k]), growth.stress, musicInSouth(),
      schedActiveSlot >= 0, musicSay, musicFlash && musicFlash.text,
    ]);
  }

  function renderMusicModal() {
    const U = MU.UI;
    setText(arenaEl('musicTitle'), U.title);
    const body = arenaEl('musicBody');
    if (!body) return;
    const q = musicQ(), inst = musicFixInst(), it = MU.INSTRUMENTS[inst];
    const rest = musicRest(), level = musicLevel(inst), inSouth = musicInSouth(), busy = schedActiveSlot >= 0;
    const bar = (ratio, color) =>
      `<div class="bar-track"><div class="bar-fill" style="width:${(Math.max(0, Math.min(1, ratio)) * 100).toFixed(1)}%;background:${color};"></div></div>`;

    // 악사의 한마디와 방금 한 일의 결과, 관객 소식
    let html = `<div class="quest-say music-say"><b>${esc(MU.NPC_NAME)}</b><span>${esc(musicSay || MU.npcLine(q, rest))}</span></div>`;
    if (musicFlash) html += `<div class="quest-flash${musicFlash.good ? ' good' : ''}">${esc(musicFlash.text)}</div>`;
    if (!inSouth) html += `<div class="quest-away"><span>${esc(MU.MSG_AWAY)}</span></div>`;
    html += `<div class="music-audience${rest > 0 ? ' resting' : ''}" id="musicAudience">${esc(MU.audienceText(rest))}</div>`;

    // 악기 고르기: 능력치 하나마다 악기 하나
    html += `<div class="challenge-title section"><h3>${esc(U.instHead)}</h3><span class="small-note">${MU.ownedCount(q)}/${MU.INSTRUMENTS.length}</span></div><div class="music-grid">`;
    MU.INSTRUMENTS.forEach((ins, i) => {
      const owned = q.owned[i], sel = i === inst, xp = q.xp[i];
      const lv = MU.levelFor(xp), next = MU.nextLevelAt(xp), from = MU.LEVEL_XP[lv];
      const ratio = next < 0 ? 1 : (xp - from) / (next - from);
      const state = sel ? U.selected : owned ? U.owned : `${LG.fmtBell(ins.price)}벨`;
      html += `<div class="music-card${sel ? ' selected' : ''}${owned ? '' : ' locked'}" style="--inst:${ins.color}">`
        + `<div class="music-card-head"><strong><span class="music-dot" style="background:${ins.color}"></span>${esc(ins.name)}</strong>`
        + `<span class="quest-state${sel ? ' ready' : owned ? ' done' : ' now'}">${esc(state)}</span></div>`
        + `<div class="small-note">${esc(ins.desc)}</div>`
        + `<div class="quest-progress">${bar(ratio, ins.color)}<span>${esc(MU.levelLine(xp))}</span></div>`
        + `<div class="small-note">${esc(MU.instLine(i, musicStatOf(i)))}</div>`
        + '<div class="quest-actions">'
        + (owned
          ? `<button class="pill-btn small${sel ? ' active' : ''}" data-music="pick" data-inst="${i}"${sel ? ' disabled' : ''}>${esc(sel ? U.selected : U.choose)}</button>`
          : `<button class="pill-btn small accent" data-music="buy" data-inst="${i}">${esc(`${U.buy} (${LG.fmtBell(ins.price)}벨)`)}</button>`)
        + '</div></div>';
    });
    html += '</div>';

    // 곡 고르기: 숙련도가 오르면 어려운 곡이 열린다. 관객이 쉬는 동안에는 연습이 된다.
    const practice = rest > 0;
    html += `<div class="challenge-title section"><h3>${esc(U.songHead)} · ${esc(it.name)}</h3><span class="small-note">${esc(MU.levelLine(q.xp[inst]))}</span></div>`
      + `<p class="small-note">${esc(U.playHint)}</p><div class="music-songs">`;
    MU.SONGS.forEach((_, si) => {
      const block = MU.playBlock(q, inst, si);
      const can = !block && inSouth && !busy;
      html += `<div class="music-song${block ? ' locked' : ''}">`
        + `<div class="music-song-main"><strong>${esc(MU.songTitle(si))}</strong><span class="small-note">${esc(MU.songInfo(si, q.best[inst][si]))}</span>`
        + `<span class="small-note gold-text">${esc(block || MU.rewardPreview(inst, si, growth, level, practice))}</span></div>`
        + `<button class="pill-btn small${practice ? '' : ' accent'}" data-music="song" data-song="${si}"${can ? '' : ' disabled'}>${esc(practice ? U.practice : U.perform)}</button>`
        + '</div>';
    });
    html += '</div>';

    // 자유 연주와 내 능력치가 주는 효과
    html += `<div class="music-free"><button class="pill-btn accent" data-music="free"${inSouth && !busy ? '' : ' disabled'}>${esc(`${U.free} · ${it.name}`)}</button>`
      + `<span class="small-note">${esc(U.freeHint)}</span></div>`;
    html += `<div class="challenge-title section"><h3>${esc(U.effectHead)}</h3></div>`
      + `<div class="small-note music-effect">${esc(MU.effectLine(inst, growth, level))}</div>`;
    setHtml(body, html);
    musicLastKey = musicRenderKey();
  }

  /** 연주 화면(제목·점수·판정·패드 빛)을 지금 상태에 맞춘다. full 이면 제목과 버튼 글자까지 다시 적는다. */
  function renderMusicPlayHud(full) {
    const box = arenaEl('musicPlay');
    if (!box) return;
    box.classList.toggle('hidden', !musicPlay);
    if (!musicPlay) return;
    const s = musicPlay.sess, it = MU.INSTRUMENTS[s.inst], isSong = s.song >= 0, U = MU.UI;
    if (full) {
      setText(arenaEl('musicPlayTitle'), isSong ? `${MU.songTitle(s.song)} · ${it.name}${s.practice ? ` (${U.practice})` : ''}` : `${U.free} · ${it.name}`);
      setText(arenaEl('btnMusicStop'), isSong && !musicPlay.ended ? U.stop : U.freeStop);
      setText(arenaEl('musicPlayHint'), isSong ? U.playHint : U.freeHint);
      box.classList.toggle('free', !isSong);
    }
    let judge = '', judgeKind = -1;
    if (musicPlay.ended && musicPlay.result) {
      judge = `${U.resultHead} · ${MU.resultBanner(musicPlay.result.grade, musicPlay.result.acc)}`;
      judgeKind = 2;
    } else if (isSong) {
      const t = musicNow();
      if (s.last >= 0 && t - s.lastAt < 0.7) { judge = MU.judgeLine(s.last, s.combo); judgeKind = s.last; }
      else if (t < s.times[0] - 0.3) judge = U.ready;
    }
    const je = arenaEl('musicJudge');
    setText(je, judge);
    if (je) for (let k = 0; k < 3; k++) je.classList.toggle(`j${k}`, judgeKind === k);
    setText(arenaEl('musicPlayScore'), isSong ? MU.scoreLine(s.perfect, s.good, s.miss, s.times.length) : '');
    const pads = arenaEl('musicPads');
    if (pads) pads.querySelectorAll('[data-pad]').forEach(b => b.classList.toggle('lit', musicPadGlow[Number(b.dataset.pad)] > 0));
  }

  /** '#rrggbb' 빛깔을 투명도가 있는 rgba 로 */
  function hexAlpha(hex, a) {
    const n = parseInt(String(hex).replace('#', ''), 16) || 0;
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  }

  /** 곡 연주의 음표 줄: 음표가 위에서 내려와 아래쪽 선에 닿을 때 누른다. */
  function drawMusicLanes() {
    const cv = arenaEl('musicLanes');
    if (!cv || !musicPlay || musicPlay.sess.song < 0) return;
    const W = cv.clientWidth === undefined ? 340 : cv.clientWidth, H = cv.clientHeight === undefined ? 150 : cv.clientHeight;
    if (!(W > 0 && H > 0)) return;
    const c = cv.getContext('2d');
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const pw = Math.round(W * dpr), ph = Math.round(H * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const s = musicPlay.sess, t = musicNow(), lw = W / MU.LANES, lineY = H - 20, top = 8;
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#16284a'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < MU.LANES; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.08)';
      c.fillRect(i * lw, 0, lw, H);
      if (musicPadGlow[i] > 0) { c.fillStyle = hexAlpha(MU.LANE_COLORS[i], musicPadGlow[i] * 1.6); c.fillRect(i * lw, 0, lw, H); }
    }
    // 곡이 얼마나 지났는지 (맨 위의 가는 줄)
    const end = MU.songEnd(s.song);
    c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(0, 0, W, 3);
    c.fillStyle = '#ffd36a'; c.fillRect(0, 0, W * Math.max(0, Math.min(1, t / end)), 3);
    // 판정선과 패드 자리
    c.fillStyle = 'rgba(255,246,216,0.9)'; c.fillRect(0, lineY - 1.5, W, 3);
    for (let i = 0; i < MU.LANES; i++) {
      c.strokeStyle = hexAlpha(MU.LANE_COLORS[i], 0.9); c.lineWidth = 2;
      c.beginPath(); c.arc((i + 0.5) * lw, lineY, 11, 0, Math.PI * 2); c.stroke();
    }
    // 내려오는 음표 (맞힌 음표는 사라지고, 놓친 음표는 흐려진 채 지나간다)
    for (let i = 0; i < s.times.length; i++) {
      const ahead = s.times[i] - t;
      if (ahead > MU.LEAD_SECS + 0.1) break;
      const j = s.judged[i];
      if (j > 0) continue;
      const y = lineY - (ahead / MU.LEAD_SECS) * (lineY - top);
      if (y > H + 12) continue;
      const x = (s.lanes[i] + 0.5) * lw;
      c.globalAlpha = j === 0 ? 0.35 : 1;
      c.fillStyle = j === 0 ? '#8a94a8' : MU.LANE_COLORS[s.lanes[i]];
      c.beginPath(); c.arc(x, y, 10, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2; c.stroke();
      c.globalAlpha = 1;
    }
    // 방금 맞힌 자리에 퍼지는 고리
    const ringAge = t - s.lastAt;
    if (s.last > 0 && ringAge >= 0 && ringAge < 0.25 && s.lastLane >= 0) {
      const k = 1 - ringAge / 0.25;
      c.globalAlpha = k;
      c.strokeStyle = s.last === 2 ? '#ffe46a' : '#9fe0ff'; c.lineWidth = 3;
      c.beginPath(); c.arc((s.lastLane + 0.5) * lw, lineY, 12 + (1 - k) * 10, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = 1;
    }
  }

  /** 음악당 소식 줄, 연주 화면, 열려 있는 음악당 창을 지금 상태에 맞춘다 (매 프레임). */
  function updateMusicHud() {
    const teaserEl = arenaEl('musicTeaser');
    if (teaserEl) {
      const teaser = musicTeaser();
      teaserEl.classList.toggle('hidden', !teaser);
      if (teaser) setText(arenaEl('musicTeaserText'), teaser);
    }
    if (musicPlay) { renderMusicPlayHud(false); drawMusicLanes(); }
    if (!musicModalOpen()) return;
    if (musicRenderKey() !== musicLastKey) renderMusicModal();
    const el = arenaEl('musicBody').querySelector('#musicAudience');
    if (el) setText(el, MU.audienceText(musicRest()));
  }

  /** 악기 그림 하나 (c: 그릴 곳, x·y: 가운데, s: 크기 배율, tilt: 기울기) */
  function drawInstrumentIcon(c, inst, x, y, s, tilt = 0) {
    const col = MU.INSTRUMENTS[inst].color;
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.scale(s, s);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    if (inst === 0) {
      // 젬베: 위가 넓은 잔 모양 나무 북, 가죽 면과 엮은 줄
      c.fillStyle = col; c.strokeStyle = '#7a4420'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(-8, -9); c.lineTo(8, -9); c.lineTo(3.2, 1); c.lineTo(5.6, 9); c.lineTo(-5.6, 9); c.lineTo(-3.2, 1); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = '#f6e2c0'; c.lineWidth = 0.9;
      c.beginPath();
      for (let i = 0; i < 4; i++) { c.moveTo(-6.4 + i * 3.6, -8.4); c.lineTo(-4.6 + i * 3.6, -1.5); }
      c.stroke();
      c.fillStyle = '#f6ead2'; c.strokeStyle = '#a87a4c'; c.lineWidth = 1;
      c.beginPath(); c.ellipse(0, -9, 8.6, 2.8, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    } else if (inst === 1) {
      // 실로폰: 나무 틀 위에 길이가 다른 다섯 빛깔 건반과 채 둘
      c.fillStyle = '#8a5c36'; c.beginPath(); c.roundRect(-11, -6, 22, 12, 2); c.fill();
      MU.LANE_COLORS.forEach((lc, i) => {
        const bh = 10.5 - i * 1.3;
        c.fillStyle = lc; c.beginPath(); c.roundRect(-9.6 + i * 4.3, -bh / 2, 3.3, bh, 1); c.fill();
      });
      c.strokeStyle = '#f2e4c8'; c.lineWidth = 1.1;
      c.beginPath(); c.moveTo(3, -12); c.lineTo(9, -5); c.moveTo(-3, -12.5); c.lineTo(2.5, -6.5); c.stroke();
      c.fillStyle = '#e83e58';
      c.beginPath(); c.arc(3, -12, 1.7, 0, Math.PI * 2); c.arc(-3, -12.5, 1.7, 0, Math.PI * 2); c.fill();
    } else if (inst === 2) {
      // 우쿨렐레: 8자 몸통, 울림 구멍, 긴 목과 머리
      c.fillStyle = '#8a5030'; c.beginPath(); c.roundRect(-1.6, -16, 3.2, 11, 1); c.fill();
      c.fillStyle = '#5a3420'; c.beginPath(); c.roundRect(-2.5, -19.5, 5, 4.5, 1.2); c.fill();
      c.fillStyle = '#8a4430';
      c.beginPath(); c.ellipse(0, 2, 8.4, 7.3, 0, 0, Math.PI * 2); c.ellipse(0, -5, 6.3, 5.4, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = col;
      c.beginPath(); c.ellipse(0, 2, 7.3, 6.3, 0, 0, Math.PI * 2); c.ellipse(0, -5, 5.3, 4.5, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#3a2418'; c.beginPath(); c.arc(0, -1.4, 2.3, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#5a3420'; c.fillRect(-3, 5, 6, 1.6);
      c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 0.5;
      c.beginPath(); c.moveTo(-0.8, -17); c.lineTo(-0.8, 5.5); c.moveTo(0.8, -17); c.lineTo(0.8, 5.5); c.stroke();
    } else if (inst === 3) {
      // 오카리나: 둥근 흙 피리, 부는 곳과 구멍
      c.fillStyle = col; c.strokeStyle = '#2e5e8a'; c.lineWidth = 1.1;
      c.beginPath(); c.roundRect(6, -8, 5.5, 4.2, 1.5); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(0, 0, 9.5, 6.4, -0.25, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#21486e';
      for (const [hx, hy] of [[-4.5, -0.6], [-1.4, -2.2], [1.8, -2.6], [-2.6, 2.6], [1, 2.2]]) { c.beginPath(); c.arc(hx, hy, 1.1, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(-3.5, -3.4, 3, 1.3, -0.3, 0, Math.PI * 2); c.fill();
    } else if (inst === 4) {
      // 핸드벨: 금빛 종, 나무 손잡이, 추
      c.fillStyle = '#7a4a2a'; c.beginPath(); c.roundRect(-1.8, -16, 3.6, 8, 1.4); c.fill();
      c.fillStyle = col; c.strokeStyle = '#9a7414'; c.lineWidth = 1.1;
      c.beginPath(); c.moveTo(-3.6, -8.5); c.quadraticCurveTo(-5.2, -2.5, -8.6, 5); c.lineTo(8.6, 5); c.quadraticCurveTo(5.2, -2.5, 3.6, -8.5); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#b08a1a'; c.beginPath(); c.ellipse(0, 5, 8.6, 2, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#6a4a10'; c.beginPath(); c.arc(0, 7.6, 1.8, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(-3, -1.5, 1.2, 3.6, 0.3, 0, Math.PI * 2); c.fill();
    } else {
      // 하프: 휜 나무 틀과 다섯 줄
      c.strokeStyle = 'rgba(255,250,235,0.95)'; c.lineWidth = 0.7;
      c.beginPath();
      for (let i = 0; i < 5; i++) {
        const sx = -4.6 + i * 2.6;
        c.moveTo(sx, -11 + (sx + 7) * 0.32); c.lineTo(sx, -6 + (sx - 8) * (-17 / 13) - 0.6);
      }
      c.stroke();
      c.strokeStyle = col; c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(-7, 11); c.lineTo(-7, -12); c.quadraticCurveTo(1.5, -15, 8, -6); c.lineTo(-5, 11); c.closePath(); c.stroke();
      c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(-7, -12.5, 1.9, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  /** 손에 든 악기 (연주하면 박자에 맞춰 살짝 흔들린다) */
  function drawHeldInstrument(p, inst, playing = true) {
    if (!(inst >= 0 && inst < MU.INSTRUMENTS.length)) return;
    const left = p.fx < -0.25;
    const bob = Math.abs(Math.sin(p.walk || 0)) * 3.8;
    const sway = playing ? Math.sin(elapsed * 7 + (p.x || 0) * 0.01) * 0.12 : 0;
    drawInstrumentIcon(ctx, inst, p.x + (left ? -9 : 9), p.y - 16 - bob, 0.85, (left ? 0.35 : -0.35) + sway);
  }
  /** 친구가 방금 연주했으면 그 악기를 든 모습으로 그린다 */
  function musicDrawRemoteHeld(r) {
    if (r.musicAt && performance.now() - r.musicAt < 2500) drawHeldInstrument(r, r.musicInst, true);
  }

  /** 섬마을 음악당의 무대: 바닷바람에 바랜 나무 마루와 관객 쪽 계단 (타일 위, 캐릭터 아래에 그린다) */
  function drawMusicStageFloor() {
    const x0 = MUSIC_STAGE_X - MUSIC_STAGE_HW, y0 = MUSIC_STAGE_Y - MUSIC_STAGE_HH, w = MUSIC_STAGE_HW * 2, h = MUSIC_STAGE_HH * 2;
    ctx.fillStyle = 'rgba(20,46,60,0.20)'; roundRect(x0 - 5, y0 + 5, w + 10, h + 13, 10); ctx.fill();
    ctx.fillStyle = '#8c6a48'; roundRect(x0, y0 + 8, w, h, 8); ctx.fill();
    ctx.fillStyle = '#e2cca4'; roundRect(x0, y0, w, h, 8); ctx.fill();
    ctx.strokeStyle = '#a8865e'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(140,104,70,0.4)'; ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const ly = y0 + (h * i) / 4;
      ctx.beginPath(); ctx.moveTo(x0 + 5, ly); ctx.lineTo(x0 + w - 5, ly); ctx.stroke();
    }
    // 앞쪽 가장자리의 바다색 밧줄
    ctx.strokeStyle = '#4c9cc8'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(x0 + 9, y0 + h - 3.5); ctx.lineTo(x0 + w - 9, y0 + h - 3.5); ctx.stroke();
    ctx.setLineDash([]);
    // 관객 쪽으로 난 계단
    ctx.fillStyle = '#d4b88e'; roundRect(MUSIC_STAGE_X - 17, y0 + h - 1, 34, 7, 2); ctx.fill();
    ctx.fillStyle = '#b8966a'; roundRect(MUSIC_STAGE_X - 21, y0 + h + 5, 42, 7, 2); ctx.fill();
    // 곡을 연주하는 동안에는 무대 한가운데에 은은한 조명
    if (musicPlaying() && musicPlay.sess.song >= 0) {
      ctx.fillStyle = `rgba(255,246,200,${(0.2 + 0.15 * musicHype).toFixed(3)})`;
      ctx.beginPath(); ctx.ellipse(MUSIC_PLAY_X, MUSIC_PLAY_Y + 3, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  /** 음악당의 뒷배경: 다섯 빛깔 띠의 조개껍데기 지붕, 전구 줄, 이름표, 무대 소품 (무대 뒤쪽 가장자리에 서 있다) */
  function drawMusicStageBack() {
    const cxm = MUSIC_STAGE_X, yb = MUSIC_STAGE_Y - MUSIC_STAGE_HH + 6;
    const rad = MUSIC_STAGE_HW - 4, ry = 0.78;
    ctx.fillStyle = 'rgba(20,46,60,0.16)';
    ctx.beginPath(); ctx.ellipse(cxm + 3, yb + 2, rad, rad * ry, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 5; i++) {
      const r = rad - i * 6.5;
      ctx.fillStyle = MU.LANE_COLORS[i];
      ctx.beginPath(); ctx.ellipse(cxm, yb, r, r * ry, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill();
    }
    const inner = rad - 5 * 6.5;
    ctx.fillStyle = '#fff8ec';
    ctx.beginPath(); ctx.ellipse(cxm, yb, inner, inner * ry, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill();
    // 조개껍데기의 골
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let k = 1; k < 8; k++) {
      const a = Math.PI + (k * Math.PI) / 8;
      ctx.moveTo(cxm + Math.cos(a) * inner, yb + Math.sin(a) * inner * ry);
      ctx.lineTo(cxm + Math.cos(a) * rad, yb + Math.sin(a) * rad * ry);
    }
    ctx.stroke();
    ctx.strokeStyle = '#3e7ea8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cxm, yb, rad, rad * ry, 0, Math.PI, Math.PI * 2); ctx.stroke();
    // 지붕 가장자리의 작은 전구 (저녁과 밤에는 환하게 빛난다)
    const glow = TIMES[timeIdx].glow;
    for (let k = 0; k < 9; k++) {
      const a = Math.PI + ((k + 0.5) * Math.PI) / 9;
      const lx = cxm + Math.cos(a) * (rad + 3), ly = yb + Math.sin(a) * (rad + 3) * ry;
      if (glow) { ctx.fillStyle = 'rgba(255,230,140,0.35)'; ctx.beginPath(); ctx.arc(lx, ly, 5.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = glow ? '#fff3a0' : MU.LANE_COLORS[k % MU.LANES];
      ctx.beginPath(); ctx.arc(lx, ly, 2.3, 0, Math.PI * 2); ctx.fill();
    }
    // 이름표
    const top = yb - rad * ry;
    ctx.fillStyle = 'rgba(255,250,236,0.96)'; roundRect(cxm - 38, top - 17, 76, 17, 8.5); ctx.fill();
    ctx.strokeStyle = '#4c8cb8'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = '#244e6e'; ctx.font = 'bold 10.5px "Noto Sans KR", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(MU.PLACE_NAME, cxm, top - 4.5);
    // 무대 소품: 왼쪽 젬베, 오른쪽 하프
    drawInstrumentIcon(ctx, 0, cxm - rad + 12, yb + 5, 1.15);
    drawInstrumentIcon(ctx, 5, cxm + rad - 12, yb + 1, 1.25);
  }

  /** 음악당 관객 한 명 (i: 자리 번호). 관객이 쉬는 동안에는 양옆 두 명만 남아 있다. */
  function drawMusicListener(i, x, y) {
    // 앞줄 관객 셋은 관객이 쉬는 동안 자리를 비운다 (방금 끝난 공연의 결과를 보여 주는 동안에는 남아서 박수를 친다).
    const applauding = musicPlay && musicPlay.ended && musicPlay.result && !musicPlay.result.practice;
    if (i < 3 && musicRest() > 0 && !applauding) return;
    AV.drawSpectator(ctx, x, y, 40 + i, i >= 3, { clock: elapsed, hype: musicHype, cheer: musicCheer, flagColors: MUSIC_FLAG_COLORS });
  }

  /** 악사 소라: 캐릭터 파츠로 그린 사람이 우쿨렐레를 안고 있다. 아직 인사 전이면 머리 위에 느낌표가 뜬다. */
  function drawMusician() {
    const dx = player.x - musician.x, dy = player.y - musician.y;
    drawHuman(musician, false, Math.abs(dx) < 100 && Math.abs(dy) < 20 ? 21 + dy : 0);
    drawHeldInstrument(musician, 2, musicPlaying() || musicJamOn());
    if (!musician.bubble && !musician.emote && musicAlert()) drawQuestMark(musician.x, musician.y - 76);
  }

  /** 떠오르는 음표 */
  function drawMusicNotes() {
    for (const n of musicNotes) {
      ctx.globalAlpha = Math.max(0, Math.min(1, n.t / 0.5));
      ctx.fillStyle = n.color; ctx.strokeStyle = n.color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(n.x, n.y, 4.6, 3.4, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(n.x + 4, n.y - 1); ctx.lineTo(n.x + 4, n.y - 15); ctx.quadraticCurveTo(n.x + 9, n.y - 12, n.x + 10, n.y - 7); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** 곡을 마친 뒤 무대 위에 뜨는 결과 현수막 */
  function drawMusicResult() {
    if (!musicPlay || !musicPlay.ended || !musicPlay.result) return;
    const r = musicPlay.result;
    const since = (performance.now() - musicPlay.endedAt) / 1000, left = (musicPlay.until - performance.now()) / 1000;
    const k = Math.max(0, Math.min(1, since / 0.3, left / 0.5));
    if (!(k > 0)) return;
    const col = MUSIC_GRADE_COLORS[Math.max(0, Math.min(MUSIC_GRADE_COLORS.length - 1, r.grade))];
    const text = MU.resultBanner(r.grade, r.acc) + (r.fullCombo ? ' · 풀콤보!' : '');
    ctx.save();
    ctx.globalAlpha = k;
    ctx.font = 'bold 14px "Noto Sans KR", sans-serif';
    const w = Math.max(150, ctx.measureText(text).width + 34);
    const bx = MUSIC_STAGE_X, by = MUSIC_STAGE_Y - MUSIC_STAGE_HH - 118 - Math.sin(elapsed * 3.2) * 2.5;
    if (!toastCovers(bx - w / 2, by - 15, w, 30)) {
      ctx.fillStyle = 'rgba(24,40,60,0.20)'; roundRect(bx - w / 2, by - 12, w, 30, 15); ctx.fill();
      ctx.fillStyle = col.bg; roundRect(bx - w / 2, by - 15, w, 30, 15); ctx.fill();
      ctx.strokeStyle = col.line; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = col.fg; ctx.textAlign = 'center'; ctx.fillText(text, bx, by + 5);
    }
    ctx.restore();
  }

  /**
   * 화면 점검용: 주소 끝에 ?open=music 을 적으면 음악당 창을 연 채로, ?open=musichall 을 적으면 음악당 앞에서 시작한다.
   * &at=new|mid|rest|master|play|free|result 를 덧붙이면 그 장면에 맞게 꾸민 진행 상황을 보여 준다.
   * 꾸민 장면에서는 저장하지 않으므로 실제 진행 상황은 그대로다.
   */
  function musicOpenAtStart(openWindow, at) {
    const preset = at || '';
    if (preset) {
      saveDisabled = true;
      const q = MU.emptyState();
      q.met = preset !== 'new';
      if (preset === 'master') {
        q.owned = q.owned.map(() => true);
        q.xp = [820, 430, 905, 260, 190, 95];
        q.best = q.best.map((row, i) => row.map((_, s) => Math.max(-1, 4 - ((i + s) % 4))));
        q.shows = 42;
        STAT_KEYS.forEach(k => { growth[k] = 180; });
        growth.stress = 12;
        bells = Math.max(bells, 6000);
      } else if (preset !== 'new') {
        q.owned[1] = true;
        q.xp = [40, 75, 130, 0, 0, 0];
        q.best[2][0] = 3; q.best[2][1] = 2; q.best[1][0] = 2;
        q.shows = 4;
        STAT_KEYS.forEach(k => { growth[k] = Math.max(growth[k], 45); });
      }
      growth.music = q;
      growth.cd.music = preset === 'rest' ? cdAfter(64) : 0;
      musicInst = 2;
    }
    // 음악당 앞, 악사 곁에 선다
    player.x = (MU.NPC_SPOT[0] - 0.9) * TILE; player.y = (MU.NPC_SPOT[1] + 0.9) * TILE;
    const dx = musician.x - player.x, dy = musician.y - player.y, d = Math.hypot(dx, dy) || 1;
    player.fx = dx / d; player.fy = dy / d;
    player.walkTarget = null; fishing = null; lastRegionId = 'south';
    camX = player.x; camY = player.y;
    player.bubble = null; player.emote = null;
    updateStatusHud();
    if (preset === 'play' || preset === 'result') {
      if (musicStart(2) && preset === 'play') {
        // 곡 중간쯤의 장면: 6초 전에 시작한 것으로 치고, 그 사이의 음표는 거의 다 맞힌 것으로 한다.
        const s = musicPlay.sess, back = 6;
        musicPlay.start -= back * 1000;
        s.times.forEach((tm, i) => { if (tm < back - 0.05 && i !== 3) MU.press(s, s.lanes[i], tm + (i === 5 ? 0.08 : 0)); });
        MU.tick(s, back);
      } else if (musicPlay) {
        // 곡을 다 친 뒤의 장면: 곡 길이만큼 전에 시작한 것으로 친다.
        const s = musicPlay.sess;
        musicPlay.start -= (s.times[s.times.length - 1] + MU.OUTRO_SECS) * 1000;
        s.times.forEach((tm, i) => MU.press(s, s.lanes[i], tm + (i % 7 === 3 ? 0.07 : 0)));
        musicFinish();
        if (musicPlay) musicPlay.until = performance.now() + 60000; // 점검용: 결과를 오래 보여 준다
      }
    } else if (preset === 'free') {
      if (musicStart(-1)) [0, 2, 4].forEach(l => musicPress(l));
    } else if (openWindow) { musicSay = null; musicFlash = null; openModal('modalMusic'); }
    updateMusicHud();
  }

  /** 투기장 대련 시작: 대기 시간·컨디션을 확인하고 승패를 정한다. 보상은 경기가 끝날 때 준다. */
  function arenaDuelBegin() {
    const wait = cdLeft(growth.cd.arena);
    if (wait > 0) {
      showToast(`숨을 고르는 중이에요! ${Math.ceil(wait)}초 뒤에 다시 대련할 수 있어요.`);
      return null;
    }
    if (growth.stress >= B.ARENA_STRESS_LIMIT) {
      showToast(`너무 지쳐서 대련할 수 없어요! (스트레스 ${B.ARENA_STRESS_LIMIT} 이상) 휴식이나 설산 명상으로 회복하세요.`);
      return null;
    }
    growth.cd.arena = cdAfter(B.ARENA_COOLDOWN_SECS);
    recordIslandAction();
    const rankIdx = Math.min(growth.arenaRank, B.ARENA_RANKS.length - 1);
    const rank = B.ARENA_RANKS[rankIdx];
    const power = arenaPowerNow();
    const chance = B.arenaWinChance(power, rank.power);
    const won = Math.random() < chance;
    return { rankIdx, won, power, enemyPower: rank.power, chance };
  }

  /** 투기장 대련 마무리: 정해진 승패대로 상금·능력치·스트레스·승급을 반영한다. */
  function arenaDuelFinish(ticket) {
    growth.pendingDuel = null;
    const last = B.ARENA_RANKS.length - 1;
    const rankIdx = Math.min(ticket.rankIdx, last);
    const rank = B.ARENA_RANKS[rankIdx];
    const chancePct = pct(ticket.chance), myPower = Math.round(ticket.power), enemyPower = Math.round(rank.power);
    let msg, promoted = false;
    if (ticket.won) {
      bells += rank.prize;
      const tired = B.stressGain(B.ARENA_STRESS_WIN, growth.grace);
      applyGain(B.GAIN_ARENA_WIN);
      addGrowth(0, 0, 0, 0, 0, 0, tired);
      growth.arenaWins++;
      if (rankIdx < last && growth.arenaWins >= B.ARENA_WINS_TO_PROMOTE) {
        growth.arenaRank = rankIdx + 1;
        growth.arenaWins = 0;
        promoted = true;
        const next = B.ARENA_RANKS[rankIdx + 1];
        msg = `투기장 승급! '${rank.name}'을(를) 3번 꺾었어요! 상금 +${LG.fmtBell(rank.prize)}벨 — 다음 상대는 '${next.name}' (전투력 ${Math.round(next.power)})`;
        pushDiary(msg);
      } else if (rankIdx === last) {
        if (addTrophy('투기장 챔피언 격파')) pushDiary('전설의 투기장 챔피언을 꺾고 사막의 영웅이 되었어요!');
        msg = `'${rank.name}' 격파! (내 전투력 ${myPower} vs ${enemyPower} · 승률 ${chancePct}%) 상금 +${LG.fmtBell(rank.prize)}벨 & 체력+2 기품+1`;
      } else {
        msg = `대련 승리! '${rank.name}' (내 전투력 ${myPower} vs ${enemyPower} · 승률 ${chancePct}%) 상금 +${LG.fmtBell(rank.prize)}벨 · 승급까지 ${growth.arenaWins}/${B.ARENA_WINS_TO_PROMOTE}승`;
      }
    } else {
      const consolation = B.arenaConsolation(rank.prize);
      bells += consolation;
      const tired = B.stressGain(B.ARENA_STRESS_LOSE, growth.grace);
      applyGain(B.GAIN_ARENA_LOSE);
      addGrowth(0, 0, 0, 0, 0, 0, tired);
      msg = `'${rank.name}'에게 아쉽게 패배... (내 전투력 ${myPower} vs ${enemyPower} · 승률 ${chancePct}%) 격려금 +${LG.fmtBell(consolation)}벨 — 체력을 키워 다시 도전해요!`;
    }
    msg += festRecord(FS.EV.ARENA, 1);
    msg += journalEvent(LD.TASK.ARENA, 1);
    return { won: ticket.won, promoted, msg };
  }

  // ---------------------------------------------------------------------------
  // 서쪽 투기장: 시범 경기와 관전 모드
  // 경기 내용(대본)은 arena_show.js 가 만들고, 그리기는 arena_view.js 가 맡는다.
  // 여기서는 어떤 경기를 보여 줄지 정하고 효과·보상·카메라·입력을 처리한다 (데스크톱의 arena_app.rs 와 같다).
  // ---------------------------------------------------------------------------
  const ARENA_X = S.ARENA_CX, ARENA_Y = S.ARENA_CY;
  const CAM_LABELS = ['자동', '전체', '근접'];
  const VIEW_EXHIBITION = 'exhibition', VIEW_REST = 'rest', VIEW_MY_DUEL = 'myDuel', VIEW_REMOTE_DUEL = 'remoteDuel';
  // 관전할 때 내 캐릭터가 서는 자리: 경기장 남쪽 가장자리 (선수들이 싸우는 곳 밖)
  const WATCH_SPOT = [ARENA_X + S.WATCH_SPOT[0], ARENA_Y + S.WATCH_SPOT[1]];
  const clampNum = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  // 움직임을 줄여 달라고 설정한 기기에서는 화면 흔들림·번쩍임·집중선을 쓰지 않는다.
  // 투기장 밖에서 관전하려고 할 때의 안내 (데스크톱의 arena_app.rs 와 같은 문구)
  const ARENA_AWAY_MSG = '투기장 관전은 서쪽 사막 투기장에 가야 할 수 있어요! 미니맵이나 위쪽의 지역 이름을 눌러 투기장으로 이동해 보세요.';

  const arena = {
    spectating: false,
    autoEntered: false, // 내 대련 때문에 자동으로 관전 화면에 들어왔는가 (끝나면 원래 화면으로 돌아간다)
    camMode: 0,         // 0 자동, 1 전체, 2 근접
    zoomAdjust: 1,      // 관전 중 마우스 휠로 조절하는 배율
    myDuel: null,
    remoteDuel: null,
    exh: null,          // 지금 주기의 시범 경기 { matchup, script, sides }
    next: null,         // 다음 주기의 시범 경기 { cycle, matchup, sides }
    view: null,         // 이번 프레임에 투기장에서 벌어지고 있는 일
    fxKey: null,
    fxStage: -1,
    floaters: [],
    impacts: [],
    commentary: [],
    predict: null,      // 내 승부 예측 { cycle, side, koTime, winner, winnerName, prize }
    watchKey: null,
    watchSecs: 0,
    watchPaid: false,
    cheerCd: 0,
    cheerFx: 0,
    debug: null,        // 화면 점검용: 멈춰 있는 시계 { clock }
    muted: false,       // 점검용 장면을 준비하는 동안에는 소리와 흩날리는 입자를 내지 않는다
    lastClock: null,
    toasts: [],         // 한 프레임에 겹친 안내를 한 줄로 모아 보여 준다
    crowd: S.crowdSpots().map(([x, y]) => [ARENA_X + x, ARENA_Y + y]),
    duelCounter: 0,
  };

  function arenaSay(line) {
    const c = arena.commentary;
    if (c[c.length - 1] === line) return;
    c.push(line);
    if (c.length > 4) c.shift();
  }

  /** 경기 시계 (초). 시범 경기는 실제 시각을 따라가므로 같은 섬의 모두가 같은 장면을 본다. */
  function arenaNow() {
    return arena.debug ? arena.debug.clock : Date.now() / 1000;
  }

  function arenaInRegion() { return !isIndoors && regionAt(player.x, player.y).id === 'west'; }

  /** [효과음 크기, 입자 효과를 낼지]: 관전 중이면 또렷하게, 근처에 있으면 작게, 멀면 없음. */
  function arenaPresence() {
    if (isIndoors) return [0, false];
    let vol = 1;
    if (!arena.spectating) {
      const dist = Math.hypot(player.x - ARENA_X, player.y - ARENA_Y);
      if (dist >= 760) return [0, false];
      vol = 0.42 * (1 - dist / 1100);
    }
    return [arena.muted ? 0 : vol, true];
  }

  function arenaExhibitionSides(m) {
    const name = (i) => B.ARENA_RANKS[m.idx[i]].name;
    return {
      names: [name(0), name(1)],
      looks: [AV.gladiatorLook(m.idx[0]), AV.gladiatorLook(m.idx[1])],
      colors: [S.RANK_COLORS[m.idx[0]], S.RANK_COLORS[m.idx[1]]],
      specials: [S.SPECIAL_NAMES[m.idx[0]], S.SPECIAL_NAMES[m.idx[1]]],
      powers: m.power, chance: m.chance, payout: m.payout,
    };
  }

  function arenaDuelSides(name, look, rankIdx, power) {
    const rank = clampNum(rankIdx, 0, B.ARENA_RANKS.length - 1);
    const enemy = B.ARENA_RANKS[rank];
    const chance = B.arenaWinChance(power, enemy.power);
    return {
      names: [name, enemy.name],
      looks: [look, AV.gladiatorLook(rank)],
      colors: [S.PLAYER_COLOR, S.RANK_COLORS[rank]],
      specials: [S.PLAYER_SPECIAL, S.SPECIAL_NAMES[rank]],
      powers: [power, enemy.power], chance: [chance, 1 - chance], payout: [0, 0],
    };
  }

  /** 효과를 한 번씩만 터뜨리기 위한 "장면 번호". 시간이 흐를수록 커진다. */
  function arenaStageOf(frame, t) {
    switch (frame.phase) {
      case S.PHASE.INTRO: return t >= 1.90 ? 2 : t >= 1.30 ? 1 : 0;
      case S.PHASE.FIGHT: {
        const sub = frame.u >= S.U_HIT ? 2 : frame.u >= S.U_WIND ? 1 : 0;
        return 10 + Math.max(0, frame.beat) * 10 + sub;
      }
      case S.PHASE.KO: return frame.u * S.KO_SECS >= 0.6 ? 10001 : 10000;
      case S.PHASE.RESULT: return 10002;
      default: return 10003;
    }
  }

  // ---- 관전 모드 드나들기 ----

  function arenaToggleSpectate() {
    if (arena.spectating) arenaExitSpectate();
    else arenaGoWatch();
  }

  /** 선수들이 싸우는 자리 안에 서 있는가 (관전할 때는 여기서 비켜 준다) */
  function arenaInFightZone(x, y) {
    return Math.abs(x - ARENA_X) < S.FIGHT_ZONE[0] && Math.abs(y - ARENA_Y) < S.FIGHT_ZONE[1];
  }

  function arenaStandAtWatchSpot() {
    player.x = WATCH_SPOT[0]; player.y = WATCH_SPOT[1];
    player.fx = 0; player.fy = -1;
    player.walkTarget = null;
    player.bubble = null;
    player.emote = null;
  }

  /**
   * 위쪽 '투기장 관전' 버튼과 V 키: 서쪽 사막 투기장에 와 있을 때만 관전을 시작한다.
   * 다른 곳(또는 집 안)에서는 관전하지 않고 투기장으로 가는 법을 알려 준다.
   */
  function arenaGoWatch() {
    if (arena.spectating) return;
    if (!arenaInRegion()) {
      showToast(ARENA_AWAY_MSG);
      return;
    }
    closeModals();
    arenaEnterSpectate(false);
  }

  function arenaEnterSpectate(auto) {
    if (arena.spectating || isIndoors) return;
    foldCloseAll();
    arena.spectating = true;
    arena.autoEntered = !!auto;
    arena.watchSecs = 0;
    closeModals();
    fishing = null;
    player.walkTarget = null;
    player.walk = 0;
    document.body.classList.add('spectating');
    // 선수들이 싸우는 자리에 서 있었다면 관람 자리로 비켜 선다.
    if (!auto && arenaInFightZone(player.x, player.y)) arenaStandAtWatchSpot();
    updateArenaHud(); // 점수판을 먼저 띄워야 안내가 그 아래에 자리 잡는다
    if (!auto) {
      audio.playSfx('door');
      showToast('관전 모드! C 카메라 · Space 응원 · A/D 승부 예측 · Esc 나가기');
    }
  }

  function arenaLeaveSpectate() {
    arena.spectating = false;
    arena.autoEntered = false;
    document.body.classList.remove('spectating');
    // 점검용으로 멈춰 둔 장면에서 나오면 실제 경기 일정으로 돌아간다.
    if (arena.debug) {
      arena.debug = null;
      arena.lastClock = null;
      if (arena.myDuel && arena.myDuel.preview) arena.myDuel = null;
    }
    updateArenaHud();
  }

  function arenaExitSpectate() {
    if (!arena.spectating || arena.myDuel) return;
    arenaLeaveSpectate();
    audio.playSfx('pop');
  }

  // ---- 내 대련 (도전 경기) ----

  /**
   * 투기장 바닥에서 맨손 행동: 현재 랭크 상대에게 도전한다.
   * 승패는 이 순간 밸런스 공식으로 정해지고, 그 결과로 끝나는 경기를 관전 화면으로 보여 준다.
   */
  function arenaChallenge() {
    if (arena.myDuel) return;
    if (schedActiveSlot >= 0) {
      showToast('육성 스케줄을 진행하는 동안에는 투기장 대련에 출전할 수 없어요!');
      return;
    }
    const now = arenaNow();
    const rd = arena.remoteDuel;
    if (rd && now - rd.start < S.totalSecs(rd.script, S.RESULT_SECS_DUEL)) {
      showToast(`지금은 ${rd.sides.names[0]} 님의 도전 경기가 진행 중이에요. 끝나면 도전할 수 있어요!`);
      return;
    }
    const ticket = arenaDuelBegin();
    if (!ticket) return;
    // 경기 도중에 창을 닫아도 정해진 결과가 사라지지 않게 적어 둔다.
    growth.pendingDuel = ticket;
    saveProgress();
    const seed = Math.floor(Math.random() * 4294967296) >>> 0;
    const from = [clampNum(player.x - ARENA_X, -184, 184), clampNum(player.y - ARENA_Y, -74, 74)];
    arenaStartMyDuel(ticket, seed, from, now);
    mp.broadcast({
      type: 'duel', id: localId, name: player.name, seed, rank: ticket.rankIdx,
      power: ticket.power, won: ticket.won, fromX: from[0], fromY: from[1],
    });
    showToast(`'${arena.myDuel.sides.names[1]}'에게 도전! 경기가 시작됩니다 (Space: 결과 바로 보기)`);
  }

  function arenaStartMyDuel(ticket, seed, from, now) {
    const script = S.buildScript(seed, ticket.power, ticket.enemyPower, ticket.won ? 0 : 1, S.DUEL_BEATS, [from, [S.GATE_X, 0]]);
    arena.duelCounter++;
    arena.myDuel = {
      script, start: now, ticket, applied: false, preview: false,
      key: `m${arena.duelCounter}`,
      sides: arenaDuelSides(player.name, AV.playerLook(player), ticket.rankIdx, ticket.power),
      // 경기 전에 서 있던 자리 (끝난 자리가 막혀 있으면 여기로 돌아온다)
      returnPos: [player.x, player.y],
    };
    player.bubble = null;
    player.emote = null;
    fishing = null;
    player.walkTarget = null;
    if (!arena.spectating) arenaEnterSpectate(true);
  }

  /** 내 대련의 남은 장면을 건너뛰고 결과로 간다. */
  function arenaSkip() {
    const d = arena.myDuel;
    if (!d) return;
    const now = arenaNow();
    const t = now - d.start;
    const ko = S.koTime(d.script);
    if (t >= 1.0 && t < ko - 0.05) d.start = now - (ko - 0.02);
  }

  /** 경기가 끝난 순간: 정해져 있던 승패대로 상금·능력치를 반영한다. */
  function arenaApplyMyDuel(d) {
    d.applied = true;
    if (d.preview) return;
    const out = arenaDuelFinish(d.ticket);
    audio.playSfx(out.won ? 'fanfare' : 'pop');
    if (out.promoted) addChat('투기장', out.msg, true);
    arena.toasts.push(out.msg);
    saveProgress();
    updateStatusHud();
  }

  /** 경기 장면이 다 끝났다: 선수로 나갔던 내 캐릭터를 경기가 끝난 자리에 세운다. */
  function arenaEndMyDuel() {
    const d = arena.myDuel;
    if (!d) return;
    arena.myDuel = null;
    if (!d.applied) arenaApplyMyDuel(d);
    const total = S.totalSecs(d.script, S.RESULT_SECS_DUEL);
    const last = S.frameAt(d.script, total + 1, S.RESULT_SECS_DUEL);
    const ex = ARENA_X + last.pose[0].x, ey = ARENA_Y + last.pose[0].y;
    if (isBlocked(ex, ey)) { player.x = d.returnPos[0]; player.y = d.returnPos[1]; }
    else { player.x = ex; player.y = ey; }
    player.fx = 0; player.fy = 1;
    player.walkTarget = null; player.walk = 0;
    if (d.ticket.won) player.emote = { kind: 'sparkle', t: 3.5 };
    else spawnParticles(player.x, player.y - 18, '#dec6a0', 6);
    if (arena.autoEntered) arenaLeaveSpectate();
  }

  /** 다른 플레이어의 도전 경기 소식을 받았다. 같은 씨앗 값으로 모두가 같은 경기 장면을 본다. */
  function arenaOnRemoteDuel(msg) {
    if (!msg || typeof msg.id !== 'string' || !msg.id || msg.id === localId) return;
    const ok = (v) => typeof v === 'number' && Number.isFinite(v);
    if (!ok(msg.power) || !ok(msg.fromX) || !ok(msg.fromY)) return;
    const rank = clampNum(Math.floor(Number(msg.rank)) || 0, 0, B.ARENA_RANKS.length - 1);
    const power = clampNum(msg.power, 0, 5000);
    const seed = (Number(msg.seed) || 0) >>> 0;
    const enemy = B.ARENA_RANKS[rank];
    const from = [clampNum(msg.fromX, -184, 184), clampNum(msg.fromY, -74, 74)];
    const script = S.buildScript(seed, power, enemy.power, msg.won ? 0 : 1, S.DUEL_BEATS, [from, [S.GATE_X, 0]]);
    const r = remotes.get(msg.id);
    const rawName = typeof msg.name === 'string' && msg.name.trim() ? msg.name.trim() : (r && r.name) || '친구';
    const name = Array.from(rawName).slice(0, 16).join('');
    arena.duelCounter++;
    addChat('투기장', `${name} 님이 '${enemy.name}'에게 도전합니다!`, true);
    arena.remoteDuel = {
      script, start: arenaNow(), id: msg.id, key: `d${arena.duelCounter}`,
      sides: arenaDuelSides(name, AV.playerLook(r), rank, power), announced: false,
    };
  }

  // ---- 응원과 승부 예측 ----

  function arenaCheer() {
    if (arena.cheerCd > 0 || arena.myDuel) return;
    arena.cheerCd = 1.1;
    arena.cheerFx = 1;
    audio.playSfx('emote_joy');
    audio.playSfx('arena_cheer', 0.5);
    player.emote = { kind: 'joy', t: 2.6 };
    spawnParticles(player.x, player.y - 40, '#ffd660', 7);
    for (let i = 0; i < 4; i++) {
      const [sx, sy] = arena.crowd[Math.floor(Math.random() * arena.crowd.length) % arena.crowd.length];
      spawnParticles(sx, sy - 34, '#ffaabe', 3);
    }
    mp.broadcast({ type: 'emote', id: localId, emote: 'joy' });
    // 응원의 보람도 감정표현처럼 잠깐씩만 능력치에 반영된다.
    if (tryTimedGain('emote', B.EMOTE_COOLDOWN_SECS, B.GAIN_EMOTE)) {
      showToast(`신나게 응원했어요! (${gainText(B.GAIN_EMOTE)})` + journalEvent(LD.TASK.EMOTE, 1));
      saveProgress();
    }
  }

  function arenaPredict(sideIn) {
    const side = sideIn ? 1 : 0;
    const view = arena.view;
    if (!view) return;
    let cycle, matchup, script, sides;
    if (view.kind === VIEW_EXHIBITION) {
      if (view.tc >= S.PREDICT_LOCK_SECS) {
        showToast('이번 경기의 예측은 마감됐어요. 다음 경기를 기다려 주세요!');
        return;
      }
      cycle = view.cycle; matchup = arena.exh.matchup; script = arena.exh.script; sides = view.sides;
    } else if (view.kind === VIEW_REST) {
      if (!arena.next) return;
      cycle = arena.next.cycle; matchup = arena.next.matchup; script = S.exhibitionScript(matchup); sides = arena.next.sides;
    } else {
      showToast('도전 경기에서는 승부 예측을 받지 않아요.');
      return;
    }
    arena.predict = {
      cycle, side,
      koTime: S.koTime(script),
      winner: script.winner,
      winnerName: B.ARENA_RANKS[matchup.idx[script.winner]].name,
      prize: matchup.payout[side],
    };
    audio.playSfx('place');
    showToast(`'${sides.names[side]}'의 승리를 예측했어요! 맞히면 +${LG.fmtBell(sides.payout[side])}벨`);
  }

  /** 예측한 경기의 승패가 났으면 결과를 알려 준다 (그 장면을 보고 있지 않아도). */
  function arenaResolvePrediction(now) {
    const p = arena.predict;
    if (!p) return;
    const [cur, tc] = S.cycleOf(now);
    if (cur === ((p.cycle + 4294967295) % 4294967296)) return; // 아직 시작 전
    if (cur === p.cycle && tc < p.koTime) return;
    arena.predict = null;
    if (p.winner === p.side) {
      bells += p.prize;
      audio.playSfx('coin');
      arena.toasts.push(`예측 적중! '${p.winnerName}' 승리 · +${LG.fmtBell(p.prize)}벨`);
      saveProgress();
      updateStatusHud();
    } else {
      arena.toasts.push(`예측이 빗나갔어요. '${p.winnerName}'의 승리!`);
    }
  }

  // ---- 매 프레임 ----

  function arenaTick(dt) {
    const now = arenaNow();

    // 내 대련: 결과 반영과 마무리
    const mine = arena.myDuel;
    if (mine) {
      const t = now - mine.start;
      if (!mine.applied && t >= S.koTime(mine.script) + 0.5) arenaApplyMyDuel(mine);
      if (t >= S.totalSecs(mine.script, S.RESULT_SECS_DUEL)) arenaEndMyDuel();
    }
    // 다른 플레이어의 도전 경기: 끝나면 치운다.
    const rd = arena.remoteDuel;
    if (rd && now - rd.start >= S.totalSecs(rd.script, S.RESULT_SECS_DUEL)) arena.remoteDuel = null;

    // 시범 경기 일정
    const [cycle, tc] = S.cycleOf(now);
    if (!arena.exh || arena.exh.matchup.cycle !== cycle) {
      const matchup = arena.next && arena.next.cycle === cycle ? arena.next.matchup : S.matchup(cycle);
      arena.exh = { matchup, script: S.exhibitionScript(matchup), sides: arenaExhibitionSides(matchup) };
    }
    const nextCycle = (cycle + 1) % 4294967296;
    if (!arena.next || arena.next.cycle !== nextCycle) {
      const matchup = S.matchup(nextCycle);
      arena.next = { cycle: nextCycle, matchup, sides: arenaExhibitionSides(matchup) };
    }

    // 지금 보여 줄 장면: 내 대련 > 다른 플레이어의 도전 경기 > 시범 경기(또는 쉬는 시간)
    let view;
    const duel = arena.myDuel || arena.remoteDuel;
    if (duel) {
      const t = now - duel.start;
      view = {
        kind: arena.myDuel ? VIEW_MY_DUEL : VIEW_REMOTE_DUEL,
        key: duel.key, script: duel.script, t,
        frame: S.frameAt(duel.script, t, S.RESULT_SECS_DUEL),
        sides: duel.sides, cycle, tc, next: null, restT: 0, restLeft: 0,
      };
    } else {
      const exh = arena.exh;
      const total = S.totalSecs(exh.script, S.RESULT_SECS_SHOW);
      const resting = tc >= total;
      view = {
        kind: resting ? VIEW_REST : VIEW_EXHIBITION,
        key: (resting ? 'r' : 'e') + cycle,
        script: exh.script, t: tc,
        frame: S.frameAt(exh.script, tc, S.RESULT_SECS_SHOW),
        sides: exh.sides, cycle, tc,
        next: resting ? arena.next.sides : null,
        restT: Math.max(0, tc - total),
        restLeft: Math.max(0, S.CYCLE_SECS - tc),
      };
    }

    // 장면이 바뀌는 순간마다 효과를 한 번씩 터뜨린다.
    const stage = view.kind === VIEW_REST ? 20000 : arenaStageOf(view.frame, view.t);
    if (arena.fxKey !== view.key) {
      arena.fxKey = view.key;
      arena.fxStage = stage;
      arena.floaters.length = 0;
      arena.impacts.length = 0;
      arenaOnViewStart(view);
    } else if (stage > arena.fxStage) {
      arena.fxStage = stage;
      arenaFireStage(view, stage);
    }

    // 지켜본 시간
    if (arena.watchKey !== view.key) {
      arena.watchKey = view.key;
      arena.watchSecs = 0;
      arena.watchPaid = false;
    }
    if (arena.spectating && (view.kind === VIEW_EXHIBITION || view.kind === VIEW_REMOTE_DUEL)
      && (view.frame.phase === S.PHASE.INTRO || view.frame.phase === S.PHASE.FIGHT)) {
      arena.watchSecs += dt;
    }

    arenaResolvePrediction(now);

    // 효과 수명 (점검용 시계로 볼 때는 그 시계의 속도를 따른다)
    const fxDt = arena.debug ? Math.max(0, now - (arena.lastClock === null ? now : arena.lastClock)) : dt;
    arena.lastClock = now;
    for (const f of arena.floaters) f.age += fxDt;
    arena.floaters = arena.floaters.filter(f => f.age < f.life);
    for (const f of arena.impacts) f.age += fxDt;
    arena.impacts = arena.impacts.filter(f => f.age < AV.impactLife(f.kind));
    arena.cheerCd = Math.max(0, arena.cheerCd - dt);
    arena.cheerFx = Math.max(0, arena.cheerFx - dt * 1.6);

    // 관전 중에 투기장을 떠날 일이 생기면(집에 들어가기 등) 관전을 끝낸다.
    if (arena.spectating && isIndoors && !arena.myDuel) arenaLeaveSpectate();

    // 같은 순간에 겹친 안내(관람 보람 + 예측 결과 등)는 한 줄로 모아 보여 준다.
    if (arena.toasts.length > 0) {
      showToast(arena.toasts.join(' · '));
      arena.toasts.length = 0;
    }

    arena.view = view;
  }

  /** 새 경기(또는 쉬는 시간)가 화면에 잡힌 순간의 중계 */
  function arenaOnViewStart(view) {
    const names = view.sides.names;
    if (view.kind === VIEW_REST) {
      if (view.next) arenaSay(`다음 경기는 ${view.next.names[0]} 대 ${view.next.names[1]}! 승부를 예측해 보세요.`);
    } else if (view.kind === VIEW_EXHIBITION) {
      if (view.frame.phase === S.PHASE.INTRO) arenaSay(`${names[0]} 선수와 ${names[1]} 선수가 입장합니다!`);
      else arenaSay(`${names[0]} 대 ${names[1]}, 경기가 한창입니다!`);
    } else {
      arena.commentary.length = 0;
      arenaSay(`도전자 ${names[0]}, '${names[1]}'에게 도전합니다!`);
    }
  }

  function arenaConfetti(count) {
    if (arena.muted) return;
    const palette = ['#ff7896', '#ffd660', '#78d6ff', '#96eca0', '#cea0ff'];
    const spots = arena.crowd.length;
    for (let i = 0; i < count; i++) {
      const [sx, sy] = arena.crowd[Math.floor(Math.random() * spots) % spots];
      spawnParticles(sx, sy - 36, palette[Math.floor(Math.random() * palette.length) % palette.length], 3);
    }
  }

  function arenaFireStage(view, stage) {
    const [vol, showFx] = arenaPresence();
    const f = view.frame;
    const names = view.sides.names;
    const pos = (side) => [ARENA_X + f.pose[side].x, ARENA_Y + f.pose[side].y];
    const impact = (x, y, kind, dir, color, seed) => arena.impacts.push({ x, y, kind, age: 0, dir, color, seed });
    const winner = view.script.winner;

    if (stage === 1) {
      arenaSay(S.introLine(names[0], names[1]));
      audio.playSfx('pop', vol * 0.8);
    } else if (stage === 2) {
      arenaSay(S.startLine());
      audio.playSfx('arena_gong', vol);
    } else if (stage === 10000) {
      const loser = 1 - winner;
      const [lx, ly] = pos(loser);
      arenaSay(S.koLine(names[loser]));
      audio.playSfx('arena_ko', vol);
      audio.playSfx('arena_cheer', vol * 0.85);
      if (showFx) {
        impact(lx, ly - 26, 'ko', loser === 0 ? -1 : 1, view.sides.colors[winner], view.t);
        arenaConfetti(9);
      }
      // 끝까지 지켜본 보람
      if (arena.spectating && view.kind !== VIEW_MY_DUEL && !arena.watchPaid && arena.watchSecs >= S.WATCH_MIN_SECS) {
        arena.watchPaid = true;
        const before = growth.islandActions;
        addGrowth(0, 0, 0, 0, 0, 0, -S.WATCH_STRESS_RELIEF);
        recordIslandAction();
        let msg = `경기 관람으로 기분 전환! 스트레스 -${S.WATCH_STRESS_RELIEF}`;
        if (growth.islandActions > before) msg += ' · 섬 활동 +1';
        arena.toasts.push(msg);
        saveProgress();
      }
      if (view.kind === VIEW_REMOTE_DUEL && arena.remoteDuel && !arena.remoteDuel.announced) {
        arena.remoteDuel.announced = true;
        addChat('투기장', winner === 0
          ? `${names[0]} 님이 '${names[1]}'을(를) 꺾었습니다!`
          : `${names[0]} 님이 '${names[1]}'에게 아쉽게 졌습니다.`, true);
      }
    } else if (stage === 10001) {
      if (view.kind !== VIEW_MY_DUEL) audio.playSfx('fanfare', vol * 0.8);
      if (showFx) {
        const wx = pos(winner)[0];
        if (!arena.muted) {
          spawnFirework(wx - 40, ARENA_Y - 170, AV.rgb(AV.lighten(view.sides.colors[winner], 0.25)));
          spawnFirework(wx + 52, ARENA_Y - 196, '#ffe282');
        }
        arenaConfetti(6);
      }
    } else if (stage === 10002) {
      arenaSay(S.resultLine(names[winner], S.closeCall(view.script)));
    } else if (stage >= 10 && stage < 10000) {
      const i = Math.floor((stage - 10) / 10);
      const sub = (stage - 10) % 10;
      const b = view.script.beats[i];
      if (!b) return;
      const K = S.KIND;
      const atk = b.atk, def = 1 - atk;
      const dir = atk === 0 ? 1 : -1;
      const [ax, ay] = pos(atk);
      const [dx, dy] = pos(def);
      if (sub === 0) {
        if (b.kind === K.SPECIAL) audio.playSfx('arena_charge', vol);
      } else if (sub === 1) {
        audio.playSfx('arena_whoosh', vol * 0.8);
        if (showFx) impact(ax, ay, 'dust', dir, [226, 198, 150], 0);
      } else {
        arenaSay(S.beatLine(b, names[atk], names[def], view.sides.specials[atk]));
        const seed = view.t * 7.3 + i;
        const chest = [dx - dir * 8, dy - 24];
        let sfx, kind, text, color, size, at;
        if (b.kind === K.HIT) {
          sfx = 'arena_hit'; kind = 'hit'; text = `-${b.dmg}`; color = [255, 244, 214]; size = 15; at = chest;
        } else if (b.kind === K.CRIT) {
          sfx = 'arena_crit'; kind = 'crit'; text = `치명타! -${b.dmg}`; color = [255, 186, 72]; size = 19; at = chest;
        } else if (b.kind === K.GUARD) {
          sfx = 'arena_guard'; kind = 'guard'; text = b.dmg > 0 ? `막기 -${b.dmg}` : '막기!'; color = [168, 220, 255]; size = 13.5;
          at = [dx - dir * 15, dy - 22];
        } else if (b.kind === K.DODGE) {
          const c = view.script.centers[i];
          sfx = 'arena_whoosh'; kind = 'whiff'; text = '회피!'; color = [176, 244, 214]; size = 14;
          at = [ARENA_X + c[0] + (def === 0 ? -1 : 1) * S.HALF_GAP, ARENA_Y + c[1] - 24];
        } else if (b.kind === K.CLASH) {
          sfx = 'arena_clash'; kind = 'clash'; text = '챙!'; color = [255, 226, 120]; size = 14;
          at = [(ax + dx) * 0.5, (ay + dy) * 0.5 - 30];
        } else {
          sfx = 'arena_special'; kind = 'special'; text = `필살! -${b.dmg}`; color = AV.lighten(view.sides.colors[atk], 0.35); size = 22; at = chest;
        }
        const big = b.kind === K.CRIT || b.kind === K.SPECIAL;
        audio.playSfx(sfx, vol * (b.kind === K.DODGE ? 0.55 : 1));
        if (big) audio.playSfx('arena_cheer', vol * 0.6);
        if (showFx) {
          // 방패 빛은 공격이 날아온 쪽을 향한다.
          impact(at[0], at[1], kind, b.kind === K.GUARD ? -dir : dir, view.sides.colors[atk], seed);
          const floatAt = b.kind === K.CLASH ? [at[0], at[1] - 18] : [dx, dy - 58];
          arena.floaters.push({ x: floatAt[0], y: floatAt[1], text, color, age: 0, life: 0.95, size });
          const sparks = b.kind === K.HIT ? 5 : b.kind === K.CRIT ? 10 : b.kind === K.SPECIAL ? 16 : b.kind === K.CLASH ? 6 : 0;
          if (sparks > 0 && !arena.muted) spawnParticles(at[0], at[1], '#ffecaa', sparks);
          if (S.lands(b.kind)) impact(dx, dy, 'dust', -dir, [226, 198, 150], 0);
          if (big) arenaConfetti(b.kind === K.SPECIAL ? 8 : 4);
        }
      }
    }
  }

  // ---- 카메라와 입력 ----

  /** 평소에는 내 캐릭터를 따라가고, 관전 중에는 싸움을 따라가며 큰 장면에서 화면을 당긴다. */
  function arenaCamera(dt) {
    const W = window.innerWidth, H = window.innerHeight;
    if (arena.spectating && !isIndoors) {
      const v = arena.view;
      const live = !!v && v.kind !== VIEW_REST;
      const fx = live ? v.frame.focus[0] : 0, fy = live ? v.frame.focus[1] : 0;
      const kick = live && !motionLow() ? v.frame.zoomKick : 0;
      // 휴대폰처럼 좁은 화면, 눕힌 휴대폰처럼 낮은 화면에서는 경기장이 다 들어오게 더 멀리서 본다
      const fit = clampNum(Math.min(W * 0.67 / 440, H / 330), 0.95, 2.5);
      let tx, ty, tz, speed;
      if (arena.camMode === 0) {
        tx = ARENA_X + fx * 0.85; ty = ARENA_Y + fy * 0.7 - 17; tz = fit * (1 + 0.14 * kick); speed = 5.5;
      } else if (arena.camMode === 1) {
        tx = ARENA_X; ty = ARENA_Y - 8; tz = clampNum(Math.min(W / 640, H / 680), 0.9, 1.8); speed = 4;
      } else {
        tx = ARENA_X + fx; ty = ARENA_Y + fy - 22; tz = fit * 1.28 * (1 + 0.16 * kick); speed = 8;
      }
      tz *= arena.zoomAdjust;
      const k = Math.min(1, dt * speed);
      camX += (tx - camX) * k;
      camY += (ty - camY) * k;
      viewZoom += (tz - viewZoom) * Math.min(1, dt * 6);
    } else {
      camX += (clampNum(player.x, 240, MAP_W * TILE - 240) - camX) * Math.min(1, dt * 5);
      // 휴대폰처럼 좁은 화면에서는 위·아래 화면 요소에 가리지 않는 빈 곳의 한가운데에 내 캐릭터가 오도록 카메라를 그만큼 내려 잡는다.
      const focusY = player.y + viewShiftY() / viewZoom;
      camY += (clampNum(focusY, 180, MAP_H * TILE - 180) - camY) * Math.min(1, dt * 5);
      const dz = zoom - viewZoom;
      if (Math.abs(dz) < 0.002) viewZoom = zoom;
      else viewZoom += dz * Math.min(1, dt * 9);
    }
  }

  /**
   * 좁은 화면(위·아래 화면 요소를 차곡차곡 쌓는 배치)에서, 화면 요소에 가리지 않는 빈 곳의 한가운데가
   * 화면 한가운데보다 얼마나 위에 있는지 (픽셀). 넓은 화면에서는 0.
   * 아래 묶음(채팅·도구 줄·안내 줄)이 높아질수록 캐릭터가 그 뒤에 가려지지 않게 카메라를 맞추는 데 쓴다.
   */
  let viewShiftCache = 0, viewShiftAt = -1;
  function viewShiftY() {
    if (viewShiftAt >= 0 && (elapsed - viewShiftAt < 0.2 || foldOpen('menu'))) return viewShiftCache; // 메뉴를 펼친 동안에는 카메라를 움직이지 않는다
    viewShiftAt = elapsed;
    viewShiftCache = 0;
    if (typeof window.matchMedia !== 'function' || !window.matchMedia('(max-width: 920px)').matches) {
      // 넓은 화면: 곡을 연주하는 동안에만, 무대와 관객이 연주판 위쪽 빈 곳에 오도록 카메라를 내려 잡는다.
      if (!musicPlay || musicPlay.sess.song < 0) return 0;
      const panel = document.getElementById('musicPlay');
      const pr = panel ? panel.getBoundingClientRect() : null;
      if (!pr || !(pr.height > 0)) return 0;
      let freeTop = 0;
      for (const sel of ['.top-left', '.top-right']) {
        const el = document.querySelector(sel);
        const r = el ? el.getBoundingClientRect() : null;
        if (r && r.height > 0) freeTop = Math.max(freeTop, r.bottom);
      }
      const H = window.innerHeight;
      viewShiftCache = clampNum(H / 2 - (freeTop + Math.max(freeTop, pr.top)) / 2, 0, H * 0.3);
      return viewShiftCache;
    }
    const topEl = document.querySelector('.top-hud'), bottomEl = document.querySelector('.bottom-hud');
    if (!topEl || !bottomEl) return 0;
    const top = topEl.getBoundingClientRect(), bottom = bottomEl.getBoundingClientRect();
    if (!(top.height > 0) || !(bottom.height > 0)) return 0;
    const H = window.innerHeight;
    const freeTop = clampNum(top.top + top.height, 0, H);
    const freeBottom = clampNum(bottom.top, freeTop, H);
    // 빈 곳이 너무 좁으면(캐릭터 하나도 안 들어가면) 그 안에서라도 위쪽에 붙지 않게 조금만 옮긴다.
    viewShiftCache = clampNum(H / 2 - (freeTop + freeBottom) / 2, -H * 0.3, H * 0.3);
    return viewShiftCache;
  }

  /** 타격 순간의 화면 흔들림 (관전 중에만) */
  function arenaShake() {
    if (!arena.spectating || motionLow()) return [0, 0];
    const v = arena.view;
    const amp = (v && v.kind !== VIEW_REST ? v.frame.shake : 0) * 0.55;
    if (amp <= 0.01) return [0, 0];
    return [Math.sin(elapsed * 71) * amp, Math.cos(elapsed * 59) * amp * 0.7];
  }

  function arenaCycleCam() {
    arena.camMode = (arena.camMode + 1) % CAM_LABELS.length;
    audio.playSfx('pop');
  }

  /** 관전 중의 키 입력. 관전용 키였으면 true. */
  function arenaKey(code, repeat) {
    const isAct = code === 'Space' || code === 'KeyE';
    const isLeft = code === 'KeyA' || code === 'ArrowLeft';
    const isRight = code === 'KeyD' || code === 'ArrowRight';
    if (!(isAct || isLeft || isRight || code === 'KeyC' || code === 'KeyV' || code === 'Escape')) return false;
    if (repeat) return true; // 누르고 있어서 반복된 입력은 한 번으로 친다
    if (code === 'KeyC') { arenaCycleCam(); return true; }
    if (arena.myDuel) {
      if (arena.myDuel.preview && code === 'Escape') arenaLeaveSpectate(); // 점검용 미리보기 끝내기
      else if (isAct || code === 'Escape') arenaSkip();
      return true;
    }
    if (code === 'Escape' || code === 'KeyV') arenaExitSpectate();
    else if (isAct) arenaCheer();
    else if (isLeft) arenaPredict(0);
    else if (isRight) arenaPredict(1);
    return true;
  }

  // ---- 화면에 넘길 내용 ----

  /** 이번 프레임에 투기장에 그릴 것 전부 */
  function arenaScene() {
    const a = arena;
    const scene = {
      fighters: [],
      flagColors: [S.RANK_COLORS[0], S.RANK_COLORS[1]],
      hype: 0.25,
      banner: null,
      floaters: a.floaters,
      impacts: a.impacts,
      flashScreen: 0,
      speedLines: 0,
      focus: [ARENA_X, ARENA_Y],
      spectating: a.spectating,
      hideLocal: !!a.myDuel,
      hideRemote: a.remoteDuel ? a.remoteDuel.id : null,
      crowd: a.crowd,
      clock: arenaNow() % 3600,
      cheer: a.cheerFx,
    };
    const view = a.view;
    if (!view) return scene;
    const showBar = !a.spectating;
    const fighter = (side, sides, x, y, act, phase, alpha) => ({
      x: ARENA_X + x, y: ARENA_Y + y, act, phase, flash: 0, lift: 0, aura: 0, side,
      look: sides.looks[side], name: sides.names[side], color: sides.colors[side],
      hp: 100, alpha, showBar, t: view.t, slash: -1, slashScale: 1,
    });

    if (view.kind === VIEW_REST) {
      // 방금 끝난 경기의 선수들은 사라지고, 다음 선수들이 입구에서 몸을 푼다.
      const out = 1 - clampNum(view.restT / 0.9, 0, 1);
      if (out > 0.01) {
        for (let side = 0; side < 2; side++) {
          const p = view.frame.pose[side];
          const f = fighter(side, view.sides, p.x, p.y, p.act, p.phase, out);
          f.lift = p.lift; f.hp = view.frame.hp[side]; f.showBar = false;
          scene.fighters.push(f);
        }
      }
      if (view.next) {
        const fadeIn = clampNum((view.restT - 0.7) / 0.8, 0, 1);
        if (fadeIn > 0.01) {
          const gates = S.defaultGates();
          const beat = arenaNow() * 1.2;
          const idle = beat - Math.floor(beat);
          for (let side = 0; side < 2; side++) {
            const f = fighter(side, view.next, gates[side][0], gates[side][1], S.ACT.IDLE, idle, fadeIn);
            f.showBar = false;
            scene.fighters.push(f);
          }
        }
        scene.flagColors = view.next.colors;
      }
      scene.hype = 0.22;
      return scene;
    }

    const fr = view.frame;
    const beat = fr.phase === S.PHASE.FIGHT && fr.beat >= 0 ? view.script.beats[fr.beat] : null;
    for (let side = 0; side < 2; side++) {
      const p = fr.pose[side];
      // 도전 경기의 상대 선수는 입구에서 서서히 나타난다.
      const alpha = view.kind !== VIEW_EXHIBITION && side === 1 ? clampNum(view.t / 0.35, 0, 1) : 1;
      const f = fighter(side, view.sides, p.x, p.y, p.act, p.phase, alpha);
      f.flash = p.flash; f.lift = p.lift; f.aura = p.aura; f.hp = fr.hp[side];
      if (beat && beat.atk === side && beat.kind !== S.KIND.CLASH) {
        const from = S.U_HIT - 0.03, to = S.U_HIT + 0.29;
        if (fr.u >= from && fr.u <= to) {
          f.slash = (fr.u - from) / (to - from);
          f.slashScale = beat.kind === S.KIND.SPECIAL ? 1.55 : beat.kind === S.KIND.CRIT ? 1.25 : 1;
        }
      }
      scene.fighters.push(f);
    }
    scene.flagColors = view.sides.colors;
    scene.hype = fr.hype;
    scene.focus = [ARENA_X + fr.focus[0], ARENA_Y + fr.focus[1]];
    if (!motionLow()) {
      scene.flashScreen = fr.flashScreen;
      if (beat && beat.kind === S.KIND.SPECIAL && fr.u < S.U_HIT) scene.speedLines = fr.zoomKick;
    }
    const winner = view.script.winner;
    const age = fr.bannerAge;
    if (fr.banner === S.BANNER.READY) scene.banner = { text: '준비...', age, color: [255, 244, 214] };
    else if (fr.banner === S.BANNER.FIGHT && age < 0.9) scene.banner = { text: '시작!', age, color: [255, 214, 96] };
    else if (fr.banner === S.BANNER.KO && age < 1.6) scene.banner = { text: 'K.O.!', age, color: [255, 128, 104] };
    else if (fr.banner === S.BANNER.WINNER) {
      scene.banner = { text: `${view.sides.names[winner]} 승리!`, age, color: AV.lighten(view.sides.colors[winner], 0.45) };
    }
    return scene;
  }

  /** 관전 화면의 점수판·중계·버튼에 넣을 내용 (관전 중이 아니면 null) */
  function arenaHudData() {
    const view = arena.view;
    if (!arena.spectating || !view) return null;
    const hud = {
      tag: '', status: '', names: ['', ''], notes: ['', ''], hp: [100, 100],
      colors: [S.RANK_COLORS[0], S.RANK_COLORS[1]], winner: -1,
      canPredict: false, predictOpen: false, predicted: -1,
      commentary: arena.commentary, camLabel: CAM_LABELS[arena.camMode], isMyDuel: false, canSkip: false,
    };
    const predictedFor = (cycle) => (arena.predict && arena.predict.cycle === cycle ? arena.predict.side : -1);
    if (view.kind === VIEW_REST) {
      const next = view.next || view.sides;
      const nextCycle = (view.cycle + 1) % 4294967296;
      hud.tag = `시범 경기 · 제 ${S.matchNumber(nextCycle)} 경기`;
      hud.status = `다음 경기까지 ${Math.ceil(view.restLeft)}초`;
      hud.names = next.names; hud.colors = next.colors;
      hud.notes = [0, 1].map(s => `승률 ${pct(next.chance[s])}% · 적중 시 +${LG.fmtBell(next.payout[s])}벨`);
      hud.canPredict = true; hud.predictOpen = true;
      hud.predicted = predictedFor(nextCycle);
    } else if (view.kind === VIEW_EXHIBITION) {
      hud.tag = `시범 경기 · 제 ${S.matchNumber(view.cycle)} 경기`;
      hud.names = view.sides.names; hud.colors = view.sides.colors;
      hud.hp = view.frame.hp;
      hud.notes = [0, 1].map(s => `승률 ${pct(view.sides.chance[s])}% · 적중 시 +${LG.fmtBell(view.sides.payout[s])}벨`);
      hud.canPredict = true;
      hud.predictOpen = view.tc < S.PREDICT_LOCK_SECS;
      hud.predicted = predictedFor(view.cycle);
    } else {
      hud.isMyDuel = view.kind === VIEW_MY_DUEL;
      hud.tag = hud.isMyDuel ? '도전 경기 · 내 대련' : `도전 경기 · ${view.sides.names[0]} 님`;
      hud.names = view.sides.names; hud.colors = view.sides.colors;
      hud.hp = view.frame.hp;
      hud.notes = [0, 1].map(s => `전투력 ${Math.round(view.sides.powers[s])} · 승률 ${pct(view.sides.chance[s])}%`);
      hud.canSkip = hud.isMyDuel && view.t >= 1.0 && view.t < S.koTime(view.script) - 0.05;
    }
    if (view.kind !== VIEW_REST) {
      const ph = view.frame.phase;
      if (ph === S.PHASE.INTRO) hud.status = view.t < 1.3 ? '선수 입장' : '준비';
      else if (ph === S.PHASE.FIGHT) hud.status = view.frame.beat >= 0 ? `제 ${view.frame.beat + 1} 합` : '경기 중';
      else if (ph === S.PHASE.KO) hud.status = 'K.O.!';
      else hud.status = '경기 종료';
      if (ph === S.PHASE.KO || ph === S.PHASE.RESULT || ph === S.PHASE.DONE) hud.winner = view.script.winner;
    }
    return hud;
  }

  /** 투기장 지역에 있을 때 관전 버튼 옆에 보여 줄 한 줄 소식 (아니면 null) */
  function arenaTeaser() {
    const view = arena.view;
    if (arena.spectating || !view || !arenaInRegion()) return null;
    if (view.kind === VIEW_REST) {
      const next = view.next || view.sides;
      return `다음 경기: ${next.names[0]} 대 ${next.names[1]} · ${Math.ceil(view.restLeft)}초 후`;
    }
    if (view.kind === VIEW_EXHIBITION) return `지금 경기: ${view.sides.names[0]} 대 ${view.sides.names[1]}`;
    return `도전 경기: ${view.sides.names[0]} 대 ${view.sides.names[1]}`;
  }

  const arenaEls = {};
  function arenaEl(id) { return arenaEls[id] || (arenaEls[id] = document.getElementById(id)); }

  /** 관전 안내 줄과 관전 화면(점수판·중계·버튼)을 지금 상태에 맞춘다. */
  function updateArenaHud() {
    // 위쪽 '투기장 관전' 버튼은 서쪽 사막 투기장에 있을 때만 쓸 수 있다 (밖에서는 흐리게 보이고, 누르면 가는 법을 알려 준다).
    const watchBtn = arenaEl('btnArenaWatch');
    if (watchBtn) {
      const locked = !arena.spectating && !arenaInRegion();
      if (watchBtn._locked !== locked) {
        watchBtn._locked = locked;
        watchBtn.classList.toggle('locked', locked);
        watchBtn.setAttribute('aria-disabled', locked ? 'true' : 'false');
      }
    }
    const hudEl = arenaEl('spectatorHud'), teaserEl = arenaEl('arenaTeaser');
    if (!hudEl || !teaserEl) return;
    const teaser = arenaTeaser();
    teaserEl.classList.toggle('hidden', !teaser);
    if (teaser) setText(arenaEl('arenaTeaserText'), teaser);
    const hud = arenaHudData();
    hudEl.classList.toggle('hidden', !hud);
    if (!hud) return;

    setText(arenaEl('spTag'), hud.tag);
    setText(arenaEl('spStatus'), hud.status);
    for (let side = 0; side < 2; side++) {
      const won = hud.winner === side, lost = hud.winner >= 0 && !won;
      let label = hud.names[side];
      if (won) label = side === 0 ? `${label} · 승리!` : `승리! · ${label}`;
      const nameEl = arenaEl(`spName${side}`);
      setText(nameEl, label);
      nameEl.classList.toggle('won', won);
      nameEl.classList.toggle('lost', lost);
      const color = AV.rgb(hud.colors[side]);
      arenaEl(`spChip${side}`).style.background = color;
      arenaEl(`spHp${side}`).style.borderColor = color;
      arenaEl(`spPick${side}`).classList.toggle('hidden', hud.predicted !== side);
      const ratio = clampNum(hud.hp[side] / 100, 0, 1);
      const fill = arenaEl(`spHpFill${side}`);
      fill.style.width = `${(ratio * 100).toFixed(1)}%`;
      fill.classList.toggle('warn', ratio <= 0.5 && ratio > 0.25);
      fill.classList.toggle('danger', ratio <= 0.25); // 위험할 때는 깜빡인다
      setText(arenaEl(`spHpNum${side}`), String(Math.max(0, Math.round(hud.hp[side]))));
      setText(arenaEl(`spNote${side}`), hud.notes[side]);
    }

    // 중계: 최근 세 줄 (맨 아래가 가장 새 줄)
    const lines = hud.commentary.slice(-3);
    for (let i = 0; i < 3; i++) {
      const el = arenaEl(`spLine${i}`);
      const text = lines[lines.length - 3 + i] || '';
      if (el._lastText !== text && i === 2 && text) {
        // 새 중계가 올라올 때 살짝 튀어 오르게 한다.
        el.style.animation = 'none';
        void el.offsetWidth;
        el.style.animation = '';
      }
      setText(el, text);
    }

    setText(arenaEl('spPredictLabel'), hud.predictOpen ? '승부 예측:' : '예측 마감');
    arenaEl('spPredictLabel').classList.toggle('hidden', !hud.canPredict);
    for (let side = 0; side < 2; side++) {
      const b = arenaEl(`spPredict${side}`);
      b.classList.toggle('hidden', !hud.canPredict);
      b.classList.toggle('active', hud.predicted === side);
      b.disabled = !hud.predictOpen;
    }
    setText(arenaEl('spCam'), `카메라: ${hud.camLabel} (C)`);
    arenaEl('spSkip').classList.toggle('hidden', !hud.isMyDuel);
    arenaEl('spSkip').disabled = !hud.canSkip;
    arenaEl('spCheer').classList.toggle('hidden', hud.isMyDuel);
    arenaEl('spExit').classList.toggle('hidden', hud.isMyDuel);
  }

  // 관전 버튼들 (누른 뒤에는 초점을 풀어서, 이어서 누르는 Space 가 같은 버튼을 다시 누르지 않게 한다)
  {
    const bind = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', (e) => { fn(); if (e && e.currentTarget && e.currentTarget.blur) e.currentTarget.blur(); });
    };
    bind('btnSpectate', () => arenaEnterSpectate(false));
    bind('btnArenaWatch', arenaGoWatch);
    bind('spPredict0', () => arenaPredict(0));
    bind('spPredict1', () => arenaPredict(1));
    bind('spCam', arenaCycleCam);
    bind('spCheer', arenaCheer);
    bind('spSkip', arenaSkip);
    bind('spExit', arenaExitSpectate);
  }

  /**
   * 화면 점검용: 주소 끝에 ?open=arena&at=fight 처럼 적으면 정해진 경기 장면에서 시작한다.
   * at = world(관전하지 않고 옆에 서 있기) / intro / fight / special / ko / result / rest / duel(내 대련) / t<초>
   * 저장 데이터는 건드리지 않는다.
   */
  function arenaOpenAtStart(modeIn) {
    const mode = modeIn || 'fight';
    // 치명타가 들어 있는, 보기 좋은 경기를 하나 고른다 (데스크톱의 점검용 장면과 같은 경기).
    let pick = null;
    for (let c = 100; c < 600 && !pick; c++) {
      const script = S.exhibitionScript(S.matchup(c));
      const i = script.beats.findIndex(b => b.kind === S.KIND.CRIT);
      if (i >= 2 && i + 2 < script.beats.length) pick = { cycle: c, script, beat: i };
    }
    if (!pick) pick = { cycle: 100, script: S.exhibitionScript(S.matchup(100)), beat: 2 };
    const atBeat = (i) => S.INTRO_SECS + (i + 0.53) * S.BEAT_SECS;
    const script = pick.script;
    let t;
    if (mode === 'intro') t = 1.62;
    else if (mode === 'special') t = atBeat(script.beats.length - 1);
    else if (mode === 'ko') t = S.koTime(script) + 0.34;
    else if (mode === 'result') t = S.resultTime(script) + 0.9;
    else if (mode === 'rest') t = S.totalSecs(script, S.RESULT_SECS_SHOW) + 2.4;
    else if (/^t\d/.test(mode)) t = clampNum(parseFloat(mode.slice(1)) || 0, 0, 27.9);
    else t = atBeat(pick.beat);
    const atShot = pick.cycle * S.CYCLE_SECS + t;
    const lead = 1.4;
    arena.debug = { clock: atShot - lead };
    arena.lastClock = null;
    player.bubble = null;
    player.emote = null;
    lastRegionId = 'west';
    player.fx = 0; player.fy = -1;

    if (mode === 'duel') {
      // 투기장 바닥에서 바로 도전한 장면 (보상도 대기 시간도 없는 미리보기)
      player.x = ARENA_X - 120; player.y = ARENA_Y + 44;
      const rankIdx = Math.min(growth.arenaRank, B.ARENA_RANKS.length - 1);
      const power = arenaPowerNow();
      const ticket = { rankIdx, won: true, power, enemyPower: B.ARENA_RANKS[rankIdx].power, chance: arenaWinChanceNow() };
      arenaStartMyDuel(ticket, 20261210, [-120, 44], atShot);
      const d = arena.myDuel;
      d.preview = true;
      // 내 공격이 들어가는 순간이 보이도록 경기 시작 시각을 맞춘다.
      let i = d.script.beats.findIndex(b => b.atk === 0 && S.lands(b.kind));
      if (i < 0) i = 1;
      d.start = atShot - atBeat(i);
    } else {
      // 남쪽 관중석 사이에 서서 구경한다.
      player.x = ARENA_X + 84; player.y = ARENA_Y + 238;
      if (mode !== 'world') arenaEnterSpectate(true);
      arena.autoEntered = false;
    }
    // 그 장면에 이르기까지의 1.4초를 미리 돌려서 타격 효과와 떠오르는 숫자가 제 나이로 보이게 한 뒤, 시계를 멈춘다.
    arena.muted = true;
    const steps = 84;
    for (let i = 1; i <= steps; i++) {
      arena.debug.clock = atShot - lead + lead * i / steps;
      arenaTick(lead / steps);
    }
    arena.muted = false;
    camX = player.x; camY = player.y;
    arenaCamera(1);
    updateStatusHud();
    updateArenaHud();
  }

  /** 설산 명상: 기품이 높을수록 스트레스가 더 많이 풀린다 (40초에 한 번). */
  function meditate() {
    const wait = cdLeft(growth.cd.meditate);
    if (wait > 0) {
      showToast(`방금 명상을 마쳤어요. ${Math.ceil(wait)}초 뒤에 다시 마음을 가다듬을 수 있어요.`);
      return;
    }
    growth.cd.meditate = cdAfter(B.MEDITATE_COOLDOWN_SECS);
    recordIslandAction();
    const relief = B.meditationRelief(growth.grace);
    applyGain(B.GAIN_MEDITATE);
    addGrowth(0, 0, 0, 0, 0, 0, -relief);
    audio.playSfx('emote_music');
    player.emote = { kind: 'heart', t: 3.5 };
    spawnParticles(player.x, player.y - 24, '#d8f0ff', 12);
    showToast(`북쪽 설산의 맑은 눈바람 속에서 명상했어요! (스트레스 -${relief} · ${gainText(B.GAIN_MEDITATE)})` + festRecord(FS.EV.MEDITATE, 1) + journalEvent(LD.TASK.MEDITATE, 1));
    saveProgress();
  }

  function castFishingLine() {
    const bx = player.x + player.fx * 76, by = player.y + player.fy * 76;
    const spot = fishSpotAt(bx, by);
    if (spot === null) {
      showToast('강가나 남쪽 바다 부두를 바라보고 낚싯대를 던져 보세요!');
      return;
    }
    audio.playSfx('splash');
    const wait = B.FISH_WAIT_MIN + Math.random() * (B.FISH_WAIT_MAX - B.FISH_WAIT_MIN);
    fishing = { bx, by, wait, biting: false, window: 0, spot };
    showToast(`${B.FISH_SPOT_NAMES[spot]}에 찌를 던졌어요! 물고기가 물면 Space를 누르세요!`);
  }

  /** 잠자리채: 감성이 높을수록 잘 잡힌다. 놓치면 나비가 잠깐 달아난다. */
  function swingNet(rx, ry) {
    const b = butterflies.find(bf => !bf.off && bf.hidden <= 0 && Math.hypot(bf.x - rx, bf.y - ry) < 54);
    if (!b) {
      audio.playSfx('pop');
      showToast(SEASONS[seasonIdx].id === 'winter' ? `잠자리채를 휘둘렀어요! ${LY.UI.winterNet} 가까이에서 잡아 보세요.` : '잠자리채를 휘둘렀어요! 나비 가까이에서 잡아 보세요.');
      return;
    }
    const chance = B.bugCatchChance(b.rarity, growth.artistry, growth.stress);
    const chancePct = pct(chance);
    if (Math.random() < chance) {
      b.hidden = B.BUG_RESPAWN_SECS;
      const found = addItem(b.name, b.price);
      const gain = practice(1);
      audio.playSfx(b.rarity >= 2 ? 'fanfare' : 'pickup');
      spawnParticles(b.x, b.y, '#ffe870', 10);
      player.emote = { kind: 'sparkle', t: 3 };
      const sell = B.sellPrice(b.price, growth.intellect);
      let msg = `[${B.RARITY_NAMES[Math.min(3, b.rarity)]}] '${b.name}'을(를) 잡았어요! (판매가 ${LG.fmtBell(sell)}벨 · 포획률 ${chancePct}%)`;
      if (gain) msg += ` · ${gainText(gain)}`;
      if (regionAt(b.hx, b.hy).id === 'east') msg += farmRecord({ type: FQ.EVENT.BUG, units: 1 }, null);
      msg += festRecord(FS.EV.BUG, 1);
      msg += found + journalEvent(LD.TASK.BUG, 1);
      showToast(msg);
      saveProgress();
    } else {
      b.hidden = B.BUG_FLEE_SECS;
      audio.playSfx('pop');
      spawnParticles(b.x, b.y, '#fff4c8', 5);
      showToast(`앗! '${b.name}'이(가) 팔랑 달아났어요. (포획률 ${chancePct}% · 감성이 높을수록 잘 잡혀요)`);
    }
  }

  /** 물뿌리개: 마른 꽃에 물을 주면 보람이 있고, 감성이 높을수록 꽃다발을 얻기 쉽다. */
  function waterFlowers(rx, ry) {
    audio.playSfx('splash');
    spawnParticles(rx, ry, '#76cefc', 10);
    let inReach = false, revived = false, revivedCount = 0, revivedInFarm = 0, revivedHybrid = false;
    const tended = []; // 물뿌리개가 닿은 내 꽃 (오늘 돌본 꽃 · 꽃 교배)
    for (const f of flowers) {
      if (Math.hypot((f.tx + 0.5) * TILE - rx, (f.ty + 0.5) * TILE - ry) < 54) {
        inReach = true;
        if (f.custom) tended.push([f.tx, f.ty]);
        if (!f.watered) {
          f.watered = true; f.dry = B.FLOWER_DRY_SECS; revived = true; revivedCount++;
          if (f.custom && DECOR_FLOWER_NO.get(f.kind) >= LG.BASE_FLOWERS) revivedHybrid = true;
          if (tileInFarm(f.tx, f.ty)) revivedInFarm++;
        }
      }
    }
    if (revived) {
      // 봄 옷을 입었거나 교배한 꽃을 되살렸으면 꽃다발 확률이 조금 오른다 (상한은 그대로).
      const gotBouquet = Math.random() < LG.bouquetChance(B.bouquetChance(growth.artistry, growth.stress), decorWorn()[0], revivedHybrid);
      const gain = practice(4);
      let msg, found = '';
      if (gotBouquet) {
        found = addItem(B.BOUQUET_NAME, B.BOUQUET_PRICE);
        audio.playSfx('pickup');
        msg = `꽃이 활짝 피어 '${B.BOUQUET_NAME}'을(를) 얻었어요!`;
      } else {
        msg = '목마른 꽃에 물을 듬뿍 주었어요! 반짝반짝!';
      }
      if (gain) msg += ` · ${gainText(gain)}`;
      if (revivedInFarm > 0) msg += farmRecord({ type: FQ.EVENT.WATER, units: revivedInFarm }, null);
      msg += festRecord(FS.EV.WATER, revivedCount);
      msg += found + journalEvent(LD.TASK.WATER, revivedCount);
      showToast(msg);
      saveProgress();
    } else if (inReach) {
      showToast('이미 촉촉한 꽃이에요. 꽃이 마르면 다시 물을 주세요!');
    } else {
      showToast('물뿌리개를 뿌렸어요! 꽃 가까이에서 물을 주세요.');
    }
    decorTend(tended);
  }

  /**
   * 맨손으로 말을 걸 상대. 제자리를 지키는 역할 주민(축제지기 · 섬마을 악사 · 박물관지기 · 농장지기와 의뢰 게시판)이
   * 말 걸 거리 안에 있으면, 더 가까이 지나가던 주민이 있어도 그 역할 주민이 먼저다 (화면의 안내 줄도 그 역할 주민을 가리킨다).
   * 돌아다니는 주민에게는 역할 주민에게서 떨어져 서서 말을 건다. 돌려주는 값: 'host' | 'musician' | 'curator' | 'farm' | 주민 번호 | null
   */
  function talkTarget() {
    if (festNearHost()) return 'host';
    if (musicNearNpc()) return 'musician';
    if (journalNearKeeper()) return 'curator';
    if (farmNearWhat()) return 'farm';
    if (decorNearKeeper()) return 'lodge';
    if (storyNearVisitor()) return 'visitor';
    const vIdx = villagers.findIndex(v => Math.hypot(v.x - player.x, v.y - player.y) < 70);
    return vIdx >= 0 ? vIdx : null;
  }

  /** 맨손 도구: 역할 주민(축제지기·악사·박물관지기·농장지기와 의뢰 게시판) -> 지나가던 주민 -> 탐험 입구 -> 집·상점·농장 헛간 문 -> 나무 흔들기 -> 지역 특수 행동(밭 수확, 투기장 도전, 설산 명상) 순으로 시도한다. */
  function useHand(rx, ry) {
    const who = talkTarget();
    if (who !== null) storyGuide(1);
    if (who === 'host') { festTalkHost(); storyCarry(7); return; }
    if (who === 'musician') { musicTalkNpc(); storyCarry(6); return; }
    if (who === 'curator') { journalTalkKeeper(); storyCarry(4); return; }
    if (who === 'farm') { farmTalkKeeper(); storyCarry(5); return; }
    if (who === 'lodge') { decorTalkKeeper(); return; }
    if (who === 'visitor') { storyOpen({ t: 1, i: storyVis }); return; }
    if (who !== null) { storyHand(who); return; }
    if (advHandTrail() >= 0) { advOpenTrail(); return; }
    for (const c of cottages) {
      if (Math.hypot((c.tx + 1) * TILE - player.x, (c.ty + 1.8) * TILE - player.y) < 76) {
        if (c.isHome) { toggleHouse(); return; }
        if (c.isShop) { audio.playSfx('door'); openModal('modalShop'); return; }
        if (c.isMuseum) { journalTalkKeeper(); storyCarry(4); return; }
        if (c.isLodge) { decorDoor(); return; }
        if (c.label.includes('농장')) { farmTalkKeeper(); storyCarry(5); return; }
      }
    }
    for (const tr of trees) {
      if (Math.hypot((tr.tx + 0.5) * TILE - player.x, (tr.ty + 0.7) * TILE - player.y) < 68) { shakeTree(tr); return; }
    }
    // 주민의 집 (밤토리 · 복실이의 집, 모찌의 등대, 두부의 대기소): 손 닿는 나무가 없을 때 문 앞에서 들어간다
    { const hv = storyNearHome(); if (hv >= 0) { storyEnterHome(hv); return; } }
    const cur = [Math.floor(player.x / TILE), Math.floor(player.y / TILE)];
    const front = [Math.floor(rx / TILE), Math.floor(ry / TILE)];
    const under = tileAt(cur[0], cur[1]), ahead = tileAt(front[0], front[1]);
    if (under === TILES.FARMLAND || ahead === TILES.FARMLAND) harvestCrop([front, cur]);
    else if (under === TILES.ARENA || ahead === TILES.ARENA) arenaChallenge();
    else if (regionAt(player.x, player.y).id === 'north') meditate();
    else showToast('나무, 주민, 축제지기, 내 집 문, 농장 밭과 농장지기, 사막 투기장 근처에서 사용해 보세요!');
  }

  /** 지금 든 도구와 서 있는 곳에서 능력치가 주는 효과를 한 줄로 알려 준다 (없으면 null). */
  function contextHint() {
    if (fishing) return fishing.biting ? '물고기가 물었어요! 지금 Space를 눌러 당기세요!' : '찌가 움직이길 기다리는 중...';
    if (isIndoors || arena.spectating || musicPlay || !backdrop.classList.contains('hidden')) return null;
    if (activeTool === 0) {
      const nearFarm = farmNearWhat();
      if (talkTarget() === 'visitor') return `${LT.DATA.visitors[storyVis].title} ${LT.DATA.visitors[storyVis].name} 님이 와 있어요. Space/E로 말을 걸어 보세요.`;
      {
        const near = talkTarget();
        if (typeof near === 'number' && storyMarks[near] === 1 && !compactUi()) return `${villagers[near].name}에게 부탁이 있대요. 주민을 눌러 들어 보세요 (R)`;
      }
      if (nearFarm) return nearFarm === 'board' ? FQ.HINT_BOARD : FQ.HINT_KEEPER;
      if (festNearHost()) return FS.HINT_HOST;
      if (musicNearNpc()) return MU.HINT_NPC;
      if (journalNearKeeper()) return LC.HINT_KEEPER;
      if (decorNearKeeper()) return LG.UI.keeperHint;
      if (decorNearDoor() && talkTarget() === null) return decor.lodge.open > 0 ? LG.UI.doorHint : LG.UI.doorHintNone;
      if (advHandTrail() >= 0) return LX.UI.hint;
      { const hv = storyDoorHere(); if (hv >= 0 && talkTarget() === null) return `${LT.DATA.villagers[hv].home.label} 앞이에요. Space/E로 들어가 놀러 갈 수 있어요.`; }
      const rx = player.x + player.fx * 42, ry = player.y + player.fy * 42;
      const cur = [Math.floor(player.x / TILE), Math.floor(player.y / TILE)];
      const front = [Math.floor(rx / TILE), Math.floor(ry / TILE)];
      const under = tileAt(cur[0], cur[1]), ahead = tileAt(front[0], front[1]);
      if (under === TILES.FARMLAND || ahead === TILES.FARMLAND) {
        if (farmReady(front[0], front[1]) || farmReady(cur[0], cur[1])) {
          return `밭 수확 (Space/E) · 상급 이상 ${pct(B.cropFineChance(growth.intellect, growth.stress))}% · 2개 수확 ${pct(FQ.doubleHarvestChance(growth.stamina, growth.stress, farmRank()))}%`;
        }
        return '이 밭은 다시 자라는 중이에요. 다 자란 작물을 찾아보세요!';
      }
      if (under === TILES.ARENA || ahead === TILES.ARENA) {
        const wait = cdLeft(growth.cd.arena);
        if (wait > 0) return `투기장 · 숨 고르는 중 (${Math.ceil(wait)}초)`;
        const rank = arenaRankNow();
        return `투기장 대련 (Space/E) · 상대 '${rank.name}' · 승률 ${pct(arenaWinChanceNow())}% · 상금 ${LG.fmtBell(rank.prize)}벨`;
      }
      if (regionAt(player.x, player.y).id === 'north') {
        const wait = cdLeft(growth.cd.meditate);
        if (wait > 0) return `설산 명상 · 다시 하려면 ${Math.ceil(wait)}초`;
        return `설산 명상 (Space/E) · 스트레스 -${B.meditationRelief(growth.grace)}`;
      }
      return null;
    }
    if (activeTool === 1) {
      const spot = fishSpotAt(player.x + player.fx * 76, player.y + player.fy * 76);
      if (spot === null) return null;
      return `${B.FISH_SPOT_NAMES[spot]} 낚시터 (Space/E) · 희귀 어종 ${pct(B.fishRareChance(spot, growth.artistry, growth.stress))}% · 입질 판정 ${B.biteWindow(spot, growth.grace).toFixed(1)}초`;
    }
    if (activeTool === 2) {
      let best = null, bestDist = 130;
      for (const b of butterflies) {
        if (b.off || b.hidden > 0) continue;
        const d = Math.hypot(b.x - player.x, b.y - player.y);
        if (d < bestDist) { bestDist = d; best = b; }
      }
      if (!best) return null;
      return `'${best.name}' [${B.RARITY_NAMES[Math.min(3, best.rarity)]}] 포획률 ${pct(B.bugCatchChance(best.rarity, growth.artistry, growth.stress))}% · 가까이에서 Space/E`;
    }
    return null;
  }

  function performAction() {
    if (isIndoors || arena.spectating) return;
    if (fishing) {
      const f = fishing;
      fishing = null;
      if (f.biting) landFish(f);
      else { audio.playSfx('pop'); showToast('낚싯줄을 거두었어요.'); }
      return;
    }

    player.toolSwing = 1;
    const rx = player.x + player.fx * 42, ry = player.y + player.fy * 42;

    if (activeTool === 0) {
      useHand(rx, ry);
    } else if (activeTool === 1) {
      castFishingLine();
    } else if (activeTool === 2) {
      swingNet(rx, ry);
    } else if (activeTool === 3) {
      waterFlowers(rx, ry);
    } else if (activeTool === 4) {
      const tx = Math.floor(rx / TILE), ty = Math.floor(ry / TILE);
      const existingFlIdx = flowers.findIndex(f => f.custom && f.tx === tx && f.ty === ty);
      const hybridNo = DECOR_FLOWER_NO.get(selectedFlower);
      if (existingFlIdx >= 0) {
        const [pulled] = flowers.splice(existingFlIdx, 1);
        // 교배한 꽃은 꽃 주머니로 돌아온다.
        const back = LG.flowerBack(decor, DECOR_FLOWER_NO.get(pulled.kind));
        audio.playSfx('pop');
        saveProgress();
        showToast(back ? '심었던 꽃을 뽑아 꽃 주머니에 넣었어요!' : '심었던 꽃을 뽑아 정리했어요!');
      } else if (tileAt(tx, ty) === TILES.GRASS && !flowers.some(f => f.tx === tx && f.ty === ty)) {
        if (hybridNo >= LG.BASE_FLOWERS && !LG.flowerTake(decor, hybridNo)) { showToast(LG.UI.stockNone); return; }
        flowers.push({ tx, ty, kind: selectedFlower, watered: true, dry: B.FLOWER_DRY_SECS, custom: true });
        audio.playSfx('place');
        mp.broadcast({ type: 'flower', tx, ty, kind: selectedFlower });
        saveProgress();
        spawnParticles((tx + 0.5) * TILE, (ty + 0.5) * TILE, '#ffd282', 8);
        showToast('예쁜 꽃을 심었어요!');
      } else showToast('빈 잔디 위에서 꽃을 심을 수 있어요!');
    } else if (activeTool === 5) {
      const tx = Math.floor(rx / TILE), ty = Math.floor(ry / TILE);
      const existingFurnIdx = furniture.findIndex(f => f.custom && f.tx === tx && f.ty === ty);
      if (existingFurnIdx >= 0) {
        const [removed] = furniture.splice(existingFurnIdx, 1);
        ownedFurn[removed.kind] = (ownedFurn[removed.kind] || 0) + 1;
        audio.playSfx('pop');
        saveProgress();
        const meta = FURNITURE_TYPES.find(k => k.id === removed.kind);
        showToast(`${meta ? meta.name : '가구'}을(를) 가방으로 정리했어요!`);
      } else {
        const t = tileAt(tx, ty);
        const occupied = isOutdoorTileOccupied(tx, ty);
        if (canPlaceOutdoorFurnTile(t) && !occupied && (ownedFurn[selectedFurn] || 0) > 0) {
          ownedFurn[selectedFurn]--;
          furniture.push({ tx, ty, kind: selectedFurn, custom: true });
          audio.playSfx('place');
          mp.broadcast({ type: 'furniture', tx, ty, kind: selectedFurn });
          saveProgress();
          showToast('가구를 섬에 배치했어요!');
          storyGuide(4);
          storyRefresh();
        } else if (occupied) {
          showToast('이미 다른 가구나 시설이 있는 자리예요!');
        } else {
          showToast('가구가 부족하거나 놓을 수 없는 자리예요!');
        }
      }
    }
  }

  function roomOrigin() {
    const W = window.innerWidth, H = window.innerHeight;
    const rw = ROOM_W * ROOM_TILE, rh = ROOM_H * ROOM_TILE, wallH = 82;
    return { ox: W / 2 - rw / 2, oy: H / 2 - (rh + wallH) / 2 + wallH, rw, rh, wallH };
  }
  // 좁은 화면에서 방을 끌어 옮긴 거리 (화면 px). 방에 들어갈 때마다 비운다 (null = 나가는 깔개가 보이게 맞춘 처음 자리).
  let roomPan = null;
  let roomDrag = null;
  /** 한 칸이 이보다 작아지지 않는다 (손가락으로 누를 수 있는 크기) */
  const ROOM_TILE_MIN = 40;
  /**
   * 방을 화면에 맞추는 배율과 옮김: 화면 좌표 = 방 좌표 × s + (dx, dy).
   * 방이 화면에 다 들어가면 s = 1, 옮김 0 (넓은 화면은 예전 그대로). 좁으면 한 칸 40px 까지 줄이고, 그래도 넘치면 끌어서 옮긴다.
   * minX ~ maxX, minY ~ maxY = 끌 수 있는 범위.
   */
  function roomView() {
    const W = window.innerWidth, H = window.innerHeight;
    const { ox, oy, rw, rh, wallH } = roomOrigin();
    const l = ox - 10, t = oy - wallH - 10, lw = rw + 20, lh = rh + wallH + 20;
    // 아래 줄(가구 고르기)이 가리는 만큼은 방을 보여 줄 수 없는 곳으로 친다.
    let bottom = H;
    const dock = document.getElementById('indoorDock');
    if (dock && !dock.classList.contains('hidden') && typeof dock.getBoundingClientRect === 'function') {
      const r = dock.getBoundingClientRect();
      if (r && r.top > H * 0.35 && r.top < H) bottom = r.top;
    }
    // 방이 화면에 다 들어가고 아래 줄에도 가리지 않으면 예전 그대로 (넓은 화면의 보통 때)
    if (lw <= W && lh <= H && t + lh <= bottom + 1) return { s: 1, dx: 0, dy: 0, minX: 0, maxX: 0, minY: 0, maxY: 0, pan: false };
    // 넓은 화면에서는 위쪽 버튼 줄 아래에 맞춘다 (좁은 화면은 끌어서 본다).
    const top = compactUi() ? 0 : 72;
    const room = Math.max(120, bottom - top);
    const s = Math.min(1, Math.max(ROOM_TILE_MIN / ROOM_TILE, Math.min(W / lw, room / lh)));
    const sw = lw * s, sh = lh * s;
    // 다 들어가는 쪽은 가운데에, 넘치는 쪽은 끌 수 있게 (처음에는 나가는 깔개가 보이는 쪽)
    const cx = W / 2 - (l + lw / 2) * s, cy = top + room / 2 - (t + lh / 2) * s;
    const minX = sw <= W ? cx : W - (l + lw) * s, maxX = sw <= W ? cx : -l * s;
    const minY = sh <= room ? cy : bottom - (t + lh) * s, maxY = sh <= room ? cy : top - t * s;
    const want = roomPan || { x: cx, y: minY };
    const dx = Math.max(minX, Math.min(maxX, want.x)), dy = Math.max(minY, Math.min(maxY, want.y));
    return { s, dx, dy, minX, maxX, minY, maxY, pan: sw > W || sh > room };
  }
  /** 화면에서 누른 자리 → 방 좌표 */
  function roomFromScreen(px, py) { const v = roomView(); return [(px - v.dx) / v.s, (py - v.dy) / v.s]; }
  /** 방 좌표 → 화면 자리 */
  function roomToScreen(lx, ly) { const v = roomView(); return [lx * v.s + v.dx, ly * v.s + v.dy]; }

  // Input Handling
  const keys = {};
  function clearHeldKeys() {
    for (const k of Object.keys(keys)) keys[k] = false;
  }
  function isModalOpen() {
    return !!backdrop && !backdrop.classList.contains('hidden');
  }
  function isTextInputFocused() {
    const el = document.activeElement;
    if (!el) return false;
    const tag = (el.tagName || '').toUpperCase();
    if (tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) return true;
    if (tag === 'INPUT') {
      const t = (el.type || 'text').toLowerCase();
      return t !== 'checkbox' && t !== 'radio' && t !== 'button' && t !== 'submit' && t !== 'reset';
    }
    return false;
  }
  window.addEventListener('keydown', (e) => {
    // 좁은 화면에서 열어 둔 메뉴·채팅·감정표현은 Esc 로 닫는다 (채팅을 쓰는 중이어도).
    if (e.code === 'Escape' && !e.repeat && !isModalOpen() && (foldOpen('menu') || foldOpen('chat') || foldOpen('emote'))) {
      e.preventDefault();
      const viaMenu = foldOpen('menu'), viaChat = foldOpen('chat');
      if (viaMenu) foldMenu(false, true); else if (viaChat) foldChat(false, true); else foldEmote(false);
      return;
    }
    if (isTextInputFocused()) return;
    // 자판으로 접는 단추(메뉴 · 바로가기 · 채팅 · 감정표현)에 초점을 두고 Space/Enter 를 누르면 그 단추만 눌린다 (게임 속 행동은 하지 않는다).
    if ((e.code === 'Space' || e.code === 'Enter') && compactUi() && e.target && typeof e.target.closest === 'function' && e.target.closest('#quickRow, #topMenu, #hudSide')) return;
    // 투기장 관전 중: 이동·행동 대신 관전용 키(카메라·응원·예측·나가기)만 받는다.
    if (arena.spectating) {
      if (arenaKey(e.code, !!e.repeat)) e.preventDefault();
      return;
    }
    // 악기 연주 중: 1~5 키는 패드, Esc 는 그만하기. 연주하는 동안에는 다른 창과 행동을 열지 않는다.
    if (musicPlay) {
      if (musicKey(e)) { e.preventDefault(); return; }
      if (!isModalOpen()) keys[e.code] = true;
      return;
    }
    // 모달 창이 열려 있을 때: 배경 이동·행동·도구 단축키(WASD, 방향키, Space, E, 1~6)를 차단하고
    // Esc 닫기와 현재 열린 전용 모달 토글(Q/F/M)만 허용한다.
    if (isModalOpen()) {
      if (e.code === 'Escape' && !e.repeat) {
        e.preventDefault();
        audio.playSfx('pop');
        closeModals();
        return;
      }
      if (e.code === 'KeyQ' && !e.repeat && questModalOpen()) { farmToggleQuestModal(); return; }
      if (e.code === 'KeyF' && !e.repeat && festModalOpen()) { festToggleModal(); return; }
      if (e.code === 'KeyO' && !e.repeat && settingsModalOpen()) { audio.playSfx('pop'); closeModals(); return; }
      if (e.code === 'KeyM' && !e.repeat && musicModalOpen()) { musicToggleModal(); return; }
      // T·B: 수첩 창이 열려 있으면 같은 탭의 키는 닫고, 다른 탭의 키는 그 탭으로 바꾼다.
      if ((e.code === 'KeyT' || e.code === 'KeyB') && !e.repeat && journalModalOpen()) { journalKey(e.code === 'KeyT' ? 0 : 1); return; }
      // L: 수첩의 앨범 (T·B 와 같은 규칙)
      if (e.code === 'KeyL' && !e.repeat && journalModalOpen()) { journalKey(3); return; }
      // G: 수첩의 주민 탭
      if (e.code === 'KeyG' && !e.repeat && journalModalOpen()) { journalKey(5); return; }
      // H: 수첩의 꾸미기 탭
      if (e.code === 'KeyH' && !e.repeat && journalModalOpen()) { journalKey(6); return; }
      // X·N·K: 수첩의 모험 탭 (탐험 · 별똥별 밤 · 제작·요리)
      if ((e.code === 'KeyX' || e.code === 'KeyN' || e.code === 'KeyK') && !e.repeat && journalModalOpen()) { advKey(e.code === 'KeyX' ? 0 : e.code === 'KeyN' ? 1 : 2); return; }
      return;
    }
    keys[e.code] = true;
    // M: 남쪽 섬마을 음악당 창 여닫기 (실내·타 지역에서도 안내 토스트 출력)
    if (e.code === 'KeyM' && !e.repeat) { musicToggleModal(); return; }
    // Q: 동쪽 농장 퀘스트 창 여닫기 (어디서든)
    if (e.code === 'KeyQ' && !e.repeat) { farmToggleQuestModal(); return; }
    // F: 계절 축제 창 여닫기 (어디서든)
    if (e.code === 'KeyF' && !e.repeat) { festToggleModal(); return; }
    // O: 설정 창 (어디서든)
    if (e.code === 'KeyO' && !e.repeat) { openSettings(); return; }
    // T: 수첩의 오늘의 할 일, B: 수첩의 도감 (어디서든)
    if ((e.code === 'KeyT' || e.code === 'KeyB') && !e.repeat) { journalKey(e.code === 'KeyT' ? 0 : 1); return; }
    // L: 수첩의 앨범 (어디서든)
    if (e.code === 'KeyL' && !e.repeat) { journalKey(3); return; }
    // X: 탐험, N: 별똥별 밤(빌 수 있으면 바로 소원), K: 제작·요리 (어디서든)
    if ((e.code === 'KeyX' || e.code === 'KeyN' || e.code === 'KeyK') && !e.repeat) { advKey(e.code === 'KeyX' ? 0 : e.code === 'KeyN' ? 1 : 2); return; }
    // G: 수첩의 주민 탭 (어디서든), R: 가까이 있는 주민 · 방문객의 창
    if (e.code === 'KeyG' && !e.repeat) { journalKey(5); return; }
    // H: 수첩의 꾸미기 탭 (어디서든)
    if (e.code === 'KeyH' && !e.repeat) { LG.touchDay(decor, decorDay()); journalKey(6); return; }
    // 손님 숙소의 방 안: Esc 로 나간다
    if (isIndoors && lodgeRoom >= 0 && e.code === 'Escape' && !e.repeat) { toggleHouse(); return; }
    if (e.code === 'KeyR' && !e.repeat) { storyKey(); return; }
    // 주민의 집 안: Esc 로 나간다 · Space · E 로 집주인에게 말을 건다
    if (isIndoors && visitRoom >= 0 && e.code === 'Escape' && !e.repeat) { toggleHouse(); return; }
    if (isIndoors && visitRoom >= 0 && (e.code === 'Space' || e.code === 'KeyE') && !e.repeat) { e.preventDefault(); storyOpen({ t: 0, i: visitRoom }); return; }
    if (!isIndoors && e.code === 'KeyV' && !e.repeat) { arenaToggleSpectate(); return; }
    if (!isIndoors && (e.code === 'Space' || e.code === 'KeyE')) { e.preventDefault(); performAction(); }
    if (!isIndoors && e.code.startsWith('Digit')) {
      const idx = parseInt(e.code.slice(5), 10) - 1;
      if (idx >= 0 && idx < 6) selectTool(idx);
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('blur', clearHeldKeys);
  if (typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        clearHeldKeys();
        if (musicPlaying() && musicPlay.sess.song >= 0 && musicPlay.hiddenAt === null) {
          musicPlay.hiddenAt = performance.now();
        }
      } else if (musicPlay && musicPlay.hiddenAt !== null) {
        musicPlay.start += Math.max(0, performance.now() - musicPlay.hiddenAt);
        musicPlay.hiddenAt = null;
        if (!musicPlay.ended && musicPlay.sess.song >= 0) {
          showToast('화면에 돌아와 악기 연주를 이어가요!');
        }
      }
    });
  }

  // 좁은 화면의 방: 끌면 방이 옮겨지고, 톡 누르면 놓거나 치운다 (끌고 난 뒤의 누름은 삼킨다).
  canvas.addEventListener('pointerdown', (e) => {
    roomDrag = null;
    if (!isIndoors) return;
    const v = roomView();
    if (v.pan) roomDrag = { x: e.clientX, y: e.clientY, dx: v.dx, dy: v.dy, moved: false };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!roomDrag || !isIndoors) return;
    const mx = e.clientX - roomDrag.x, my = e.clientY - roomDrag.y;
    if (!roomDrag.moved && Math.hypot(mx, my) < 10) return;
    roomDrag.moved = true;
    roomPan = { x: roomDrag.dx + mx, y: roomDrag.dy + my };
  });
  canvas.addEventListener('mousemove', (e) => {
    if (!isIndoors) { hoverRoomTile = null; return; }
    const { ox, oy } = roomOrigin();
    const [lx, ly] = roomFromScreen(e.clientX, e.clientY);
    const gx = Math.floor((lx - ox) / ROOM_TILE);
    const gy = Math.floor((ly - oy) / ROOM_TILE);
    hoverRoomTile = (gx >= 0 && gy >= 0 && gx < ROOM_W && gy < ROOM_H) ? { x: gx, y: gy } : null;
  });

  canvas.addEventListener('click', (e) => {
    if (isIndoors) {
      // 방을 끌어 옮긴 손짓이었으면 누른 것으로 치지 않는다.
      if (roomDrag && roomDrag.moved) { roomDrag = null; return; }
      roomDrag = null;
      const { ox, oy } = roomOrigin();
      const [lx, ly] = roomFromScreen(e.clientX, e.clientY);
      const gx = Math.floor((lx - ox) / ROOM_TILE);
      const gy = Math.floor((ly - oy) / ROOM_TILE);
      // 손님을 누르면(머리가 방 위쪽 벽에 걸쳐도) 숙소 수첩의 그 방이 열린다.
      if (lodgeRoom >= 0 && decorGuestHit(lx, ly)) { decorOpen(1); return; }
      if (gx < 0 || gy < 0 || gx >= ROOM_W || gy >= ROOM_H) return;
      if (gy === ROOM_H - 1 && (gx === 4 || gx === 5)) { toggleHouse(); return; }
      if (visitRoom >= 0) {
        // 주민의 집: 집주인을 누르면 창이 열리고, 가구는 건드리지 않는다.
        const mine = Math.hypot(lx - (ox + indoorX * ROOM_TILE), ly - (oy + indoorY * ROOM_TILE - ROOM_TILE * 0.4)) < ROOM_TILE * 0.7;
        if (storyHostHit(e.clientX, e.clientY) || mine) storyOpen({ t: 0, i: visitRoom });
        return;
      }
      if (lodgeRoom >= 0) { decorRoomClick(gx, gy); return; }
      const exIdx = house.items.findIndex(it => it.tx === gx && it.ty === gy);
      if (exIdx >= 0) {
        const [rem] = house.items.splice(exIdx, 1);
        ownedIndoor[rem.kind] = (ownedIndoor[rem.kind] || 0) + 1;
        audio.playSfx('pop');
        saveProgress();
        renderIndoorDock();
        showToast('가구를 가방으로 정리했어요!');
      } else if (indoorBrush) {
        if ((ownedIndoor[indoorBrush] || 0) > 0) {
          ownedIndoor[indoorBrush]--;
          house.items.push({ tx: gx, ty: gy, kind: indoorBrush });
          // 집 꾸미기의 보람은 잠깐씩만 능력치에 반영된다 (연속 배치로 올릴 수 없다).
          const cozy = tryTimedGain('decor', B.DECOR_COOLDOWN_SECS, B.GAIN_DECOR);
          audio.playSfx('place');
          saveProgress();
          renderIndoorDock();
          showToast(cozy ? `실내 가구를 예쁘게 배치했어요! (${gainText(B.GAIN_DECOR)})` : '실내 가구를 예쁘게 배치했어요!');
          storyGuide(4);
        } else showToast('보유 수량이 부족해요! 도토리 상점에서 구매해 보세요.');
      }
      return;
    }
    if (arena.spectating) return; // 관전 중에는 걷지 않는다
    if (musicPlay) {
      // 연주하는 동안에는 NPC 모달·도구 사용을 막고 자유 연주에서만 클릭 이동을 허용한다.
      if (!musicLocksMove() && musicPlaying()) {
        const rect = canvas.getBoundingClientRect();
        const wx = camX + (e.clientX - rect.width / 2) / viewZoom;
        const wy = camY + (e.clientY - rect.height / 2) / viewZoom;
        player.walkTarget = { x: wx, y: wy };
      }
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const wx = camX + (e.clientX - rect.width / 2) / viewZoom;
    const wy = camY + (e.clientY - rect.height / 2) / viewZoom;
    // 가까이 있는 농장지기나 의뢰 게시판을 직접 누르면 바로 말을 건다.
    if (farmNearWhat() && (Math.hypot(wx - keeper.x, wy - (keeper.y - 24)) < 34 || Math.hypot(wx - BOARD_X, wy - (BOARD_Y - 22)) < 34)) {
      farmTalkKeeper(); storyCarry(5); storyGuide(1);
      return;
    }
    // 가까이 있는 축제지기를 직접 눌러도 바로 말을 건다.
    if (festNearHost() && Math.hypot(wx - host.x, wy - (host.y - 24)) < 34) {
      festTalkHost(); storyCarry(7); storyGuide(1);
      return;
    }
    // 가까이 있는 섬마을 악사를 직접 눌러도 바로 말을 건다.
    if (musicNearNpc() && Math.hypot(wx - musician.x, wy - (musician.y - 24)) < 34) {
      musicTalkNpc(); storyCarry(6); storyGuide(1);
      return;
    }
    // 가까이 있는 박물관지기를 직접 눌러도 바로 말을 건다.
    if (journalNearKeeper() && Math.hypot(wx - sol.x, wy - (sol.y - 24)) < 34) {
      journalTalkKeeper(); storyCarry(4); storyGuide(1);
      return;
    }
    // 가까이 있는 산장지기를 직접 눌러도 바로 말을 건다.
    if (decorNearKeeper() && Math.hypot(wx - darae.x, wy - (darae.y - 24)) < 34) {
      decorTalkKeeper(); storyGuide(1);
      return;
    }
    // 가까이 있는 떠돌이 방문객이나 동물 주민을 직접 누르면 그 창이 열린다 (역할 주민이 가까이 있으면 그쪽이 먼저다).
    if (talkTarget() === 'visitor' && Math.hypot(wx - LT.DATA.visitSpot[0] * TILE, wy - (LT.DATA.visitSpot[1] * TILE - 24)) < 34) {
      storyOpen({ t: 1, i: storyVis });
      return;
    }
    {
      const who = talkTarget();
      if (typeof who === 'number' || who === 'visitor') {
        const hit = villagers.findIndex(v => Math.hypot(v.x - player.x, v.y - player.y) < 70 && Math.hypot(wx - v.x, wy - (v.y - 24)) < 34);
        if (hit >= 0) { storyOpen({ t: 0, i: hit }); return; }
      }
    }
    // 가까이 있는 탐험 입구를 직접 눌러도 탐험 수첩이 열린다.
    const trail = advNearTrail();
    if (trail >= 0) {
      const [ax, ay] = advTrailPos(trail);
      if (Math.hypot(wx - ax, wy - (ay - 22)) < 44) { advOpenTrail(); return; }
    }
    if (Math.hypot(wx - player.x, wy - player.y) < 58) performAction();
    else player.walkTarget = { x: wx, y: wy };
  });

  canvas.addEventListener('wheel', (e) => {
    if (isIndoors) return;
    // 관전 중에는 카메라 연출 위에 배율만 조절한다.
    if (arena.spectating) arena.zoomAdjust = Math.max(0.72, Math.min(1.4, arena.zoomAdjust - e.deltaY * 0.0008));
    else zoom = Math.max(0.75, Math.min(1.65, zoom - e.deltaY * 0.0008));
  }, { passive: true });

  // =====================================================================
  // 주민 이야기: 첫 안내 · 주민의 말 · 부탁 · 선물 · 생일 · 집 방문 · 떠돌이 방문객
  // 규칙과 문구는 story.js(LeafStory)에 있고, 여기서는 화면에 그리고 벨·가방·우정에 반영하는 일만 한다.
  // 모두 내 화면에서만 일어난다 (함께 노는 친구에게 보내는 것이 없다).
  // =====================================================================
  const STORY_SPECIES = ['squirrel', 'puppy', 'cat', 'bunny'];
  let storyWho = null;            // 열려 있는 창의 상대: { t: 0 주민 | 1 방문객, i }
  let storyView = { id: 'main' }; // 창의 지금 화면
  let storyVis = -1;              // 오늘 와 있는 방문객 (없으면 -1). 1초마다 다시 본다.
  let storyMarks = [0, 0, 0, 0];  // 주민 머리 위의 표시 (1초마다 다시 본다)
  let storyLooks = [];            // 지금 섬에 놓여 있는 찾을 물건들
  let storyClock = 0;
  let storyWalkFrom = null;
  let storyTabFlash = null;
  function storyDay() { return LT.clampDay(LD.dayNo(advNow(), journalTzMin())); }
  function storyHearts() { return [0, 1, 2, 3].map(i => B.friendshipHearts(growth.friendship[i] || 0)); }
  /** 그 주민의 집 문 앞 (px) */
  function storyDoor(v) { const t = LT.DATA.villagers[v].home.tile; return [(t[0] + 1) * TILE, (t[1] + 1.8) * TILE]; }
  /** 그 주민의 집 가까이에 내가 놓은 야외 가구가 있는가 */
  function storyPlaced(v) {
    const [dx, dy] = storyDoor(v);
    return furniture.some(f => f.custom && Math.hypot((f.tx + 0.5) * TILE - dx, (f.ty + 0.5) * TILE - dy) <= LT.PLACE_DIST);
  }
  /** 가방에서 건넬 수 있는 줄들 (값싼 줄부터, 박물관에 주려고 남기는 하나는 값싼 줄에서 뺀다): [[이름, 값, 개수]] */
  function storyRows(names) {
    const out = [];
    for (const name of names) {
      let keep = bagCount(name) - advBagHave(name);
      const rows = inventory.filter(it => it.name === name).sort((p, q) => p.price - q.price);
      for (const r of rows) {
        const k = Math.min(keep, r.count);
        keep -= k;
        if (r.count - k > 0) out.push([r.name, B.sellPrice(r.price, growth.intellect), r.count - k]);
      }
    }
    return out.sort((p, q) => p[1] - q[1]);
  }
  /** 그 이름 · 그 판매가의 줄에서 n개를 꺼낸다 (그런 줄이 없으면 값싼 줄부터). 박물관에 주려고 남기는 하나는 값싼 줄에 남는다. */
  function storyTake(name, price, n) {
    const keep = bagCount(name) - advBagHave(name);
    const rows = inventory.filter(it => it.name === name).sort((p, q) => p.price - q.price);
    let skip = keep;
    let row = null;
    for (const r of rows) { const free = r.count - Math.min(skip, r.count); skip -= Math.min(skip, r.count); if (!row && free >= n && B.sellPrice(r.price, growth.intellect) === price) row = r; }
    if (!row) return bagTake(name, n);
    row.count -= n;
    inventory = inventory.filter(it => it.count > 0);
    return true;
  }
  function storyFurnOwned(f) {
    return f.indoor
      ? (ownedIndoor[f.id] || 0) + house.items.filter(h => h.kind === f.id).length
      : (ownedFurn[f.id] || 0) + furniture.filter(x => x.custom && x.kind === f.id).length;
  }
  /** 길잡이 여울이 알려 주는 것: 아직 못 찾은 도감 칸 · 보물이 남은 탐험지 · 다음 별똥별 밤 */
  function storyTips() {
    const tips = [];
    const i = journal.collection.state.findIndex(s => s === 0);
    tips.push(i >= 0 ? `아직 못 찾은 도감 칸: ${LC.ENTRIES[i].name} — ${LC.ENTRIES[i].hint}` : '도감은 모두 찾았구나. 대단해!');
    const place = [0, 1, 2, 3].find(p => LX.placeFound(explore, p) < 3);
    tips.push(place !== undefined ? `보물이 남은 탐험지: ${LK.PLACE_NAMES[place]} (${LX.placeFound(explore, place)}/3 찾음)` : '탐험 보물은 열두 가지를 모두 찾았구나!');
    tips.push(LN.nextAfter(advToday()));
    return tips;
  }
  /** story.js 에 넘길 지금의 상황 */
  function storyCtx() {
    const prog = advProgress();
    const gifts = [];
    const seen = new Set();
    for (const it of inventory.slice().sort((p, q) => p.price - q.price)) {
      if (seen.has(it.name)) continue;
      seen.add(it.name);
      const n = advBagHave(it.name);
      if (n > 0) {
        const row = storyRows([it.name])[0];
        const raw = inventory.filter(x => x.name === it.name && B.sellPrice(x.price, growth.intellect) === row[1])[0];
        gifts.push({ k: 0, id: 0, name: it.name, n, price: row[1], old: !!raw && bagOldPriced(raw) });
      }
    }
    LK.DISHES.forEach((d, id) => { if (craftBox.dishes[id] > 0) gifts.push({ k: 1, id, name: d.name, n: craftBox.dishes[id], price: 0, old: false }); });
    LK.MATS.forEach((m, id) => { if (craftBox.mats[id] > 0) gifts.push({ k: 2, id, name: m.name, n: craftBox.mats[id], price: 0, old: false }); });
    return {
      day: storyDay(), hearts: storyHearts(), season: seasonIdx, time: advNightOpen() ? 3 : timeIdx,
      meteor: LN.clockOk(stars, advToday()) && LN.isMeteorDay(advToday()), fest: festStamps() > 0, bells,
      goods: LT.DATA.goods.map((_, g) => storyRows(LT.goodNames(g))),
      dishes: craftBox.dishes.slice(), mats: craftBox.mats.slice(),
      dishKnown: LK.DISHES.map((_, d) => LK.known(0, d, prog)),
      placed: [0, 1, 2, 3].map(storyPlaced), gifts,
      furnOwn: LT.DATA.furn.map(storyFurnOwned),
      cook: LK.DISHES.map((_, d) => (craftBox.dishes[d] >= LK.DISH_MAX ? 3 : LK.plan(craftBox, 0, d, advBagHave).ok ? 0 : 2)),
      tips: storyVis === 2 ? storyTips() : [],
    };
  }
  /**
   * 우정을 더한다. 대화로 오를 때와 똑같이 새 하트의 능력치와 단짝 축하(벨 · 트로피)를 한 번씩만 받는다.
   * 돌려주는 값: 안내 끝에 붙일 말
   */
  function storyAddFriend(idx, pts) {
    const v = villagers[idx];
    const maxPoints = B.FRIEND_POINTS_PER_HEART * B.FRIEND_MAX_HEARTS;
    const old = growth.friendship[idx] || 0;
    const before = B.friendshipHearts(old);
    growth.friendship[idx] = Math.min(maxPoints, old + Math.max(0, pts));
    const hearts = B.friendshipHearts(growth.friendship[idx]);
    if (hearts <= before) return '';
    applyGain(B.GAIN_NEW_HEART);
    v.emote = { kind: 'heart', t: 4 };
    if (hearts >= B.FRIEND_MAX_HEARTS) {
      bells += B.BEST_FRIEND_BONUS;
      addTrophy(`${v.name}의 단짝 친구`);
      pushDiary(`${v.name}와(과) 단짝 친구가 되었어요! (우정 하트 5개 · 축하금 +${LG.fmtBell(B.BEST_FRIEND_BONUS)}벨)`);
      audio.playSfx('fanfare');
      return ` ${v.name}와(과) 단짝 친구가 되었어요! ${heartText(hearts)} 축하금 +${LG.fmtBell(B.BEST_FRIEND_BONUS)}벨 & 트로피!`;
    }
    return ` ${v.name}와(과)의 우정 하트가 늘었어요! ${heartText(hearts)} (${gainText(B.GAIN_NEW_HEART)})`;
  }
  /** story.js 가 돌려준 할 일(fx)을 게임에 반영한다. */
  function storyApply(fx) {
    let talk = -1, close = false, toast = '', extra = '';
    for (const f of fx) {
      const k = f[0];
      if (k === 'talk') talk = f[1];
      else if (k === 'friend') extra += storyAddFriend(f[1], f[2]);
      else if (k === 'bells') bells = Math.max(0, bells + f[1]);
      else if (k === 'stamps') journal.stamps = LD.addStamps(journal.stamps, f[1]);
      else if (k === 'take') storyTake(f[1], f[2], f[3]);
      else if (k === 'dish') { if (f[2] < 0) LK.takeDish(craftBox, f[1]); }
      else if (k === 'mat') { if (f[2] < 0) LK.takeMat(craftBox, f[1], -f[2]); else LK.addMat(craftBox, f[1], f[2]); }
      else if (k === 'furn') {
        const d = LT.DATA.furn.find(x => x.id === f[1]);
        if (d) { if (d.indoor) ownedIndoor[d.id] = (ownedIndoor[d.id] || 0) + 1; else ownedFurn[d.id] = (ownedFurn[d.id] || 0) + 1; }
        if (isIndoors && visitRoom < 0) renderIndoorDock();
      } else if (k === 'cook') {
        const pl = LK.plan(craftBox, 0, f[1], advBagHave);
        if (pl.ok) { for (const [name, n] of pl.take) bagTake(name, n); LK.commit(craftBox, 0, f[1], pl); }
      } else if (k === 'say') { if (visitRoom < 0 && !isIndoors) sayReply(villagers[f[1]], f[2], 6.5); }
      else if (k === 'toast') toast = f[1];
      else if (k === 'chat') addChat(f[1], f[2], f[1] === '주민');
      else if (k === 'sfx') audio.playSfx(f[1]);
      else if (k === 'close') close = true;
    }
    if (toast || extra) showToast((toast + extra).trim(), 4600);
    return { talk, close };
  }
  function storyModalOpen() {
    const el = arenaEl('modalStory');
    return !!el && !el.classList.contains('hidden') && !backdrop.classList.contains('hidden');
  }
  /** 잔치 장면: 주민 넷이 케이크 둘레에 모인다 (있는 그림만 쓴다). */
  function storyDrawParty(cv, who) {
    const c = cv && cv.getContext ? cv.getContext('2d') : null;
    if (!c) return;
    const W = cv.width, H = cv.height;
    c.fillStyle = '#fff4dc'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#f2dcb4'; c.fillRect(0, H - 26, W, 26);
    const cols = ['#ff8fa8', '#ffd45c', '#7cc8f0', '#9ad88a', '#c8a0f0'];
    for (let i = 0; i < 46; i++) { c.fillStyle = cols[i % 5]; c.fillRect((i * 53) % W, (i * 29) % (H - 34), 5, 3); }
    for (let i = 0; i < 9; i++) { c.fillStyle = cols[i % 5]; c.beginPath(); c.moveTo(18 + i * (W - 36) / 8, 4); c.lineTo(8 + i * (W - 36) / 8, 4); c.lineTo(13 + i * (W - 36) / 8, 18); c.fill(); }
    const cx = W / 2, cy = H - 30;
    c.fillStyle = '#fff'; c.fillRect(cx - 24, cy - 22, 48, 22);
    c.fillStyle = '#ff9eb4'; c.fillRect(cx - 24, cy - 26, 48, 7);
    c.fillStyle = '#f4c85c'; for (const ox of [-12, 0, 12]) { c.fillRect(cx + ox - 1.5, cy - 38, 3, 12); c.beginPath(); c.arc(cx + ox, cy - 41, 3, 0, Math.PI * 2); c.fill(); }
    const order = [who, ...[0, 1, 2, 3].filter(i => i !== who)];
    const xs = [cx - 62, cx + 62, cx - 116, cx + 116];
    order.forEach((v, k) => {
      const img = SPRITES[`villager_${STORY_SPECIES[v]}`];
      const h = k === 0 ? 62 : 52;
      if (img && img.complete && img.naturalHeight > 0) { const w = h * img.naturalWidth / img.naturalHeight; c.drawImage(img, xs[k] - w / 2, H - 16 - h, w, h); }
      else { c.fillStyle = ['#c88a5a', '#e8c890', '#f0f0f0', '#fbe6ee'][v]; c.beginPath(); c.arc(xs[k], H - 40, 18, 0, Math.PI * 2); c.fill(); }
    });
  }
  function renderStoryModal() {
    const body = arenaEl('storyBody');
    if (!body || !storyWho) return;
    const w = LT.windowOf(story, storyWho, storyView, storyCtx());
    setText(arenaEl('storyTitle'), w.title);
    let html = `<div class="story-sub">${esc(w.sub)}</div>`;
    if (w.scene === 'party') html += `<div class="story-scene"><canvas id="storyScene" width="320" height="118" aria-label="${esc(LT.UI.party)}"></canvas></div>`;
    html += '<div class="story-lines">' + w.lines.map((l, i) => `<p${i === 0 ? ' class="first"' : ''}>${esc(l)}</p>`).join('') + '</div>';
    html += '<div class="story-rows">' + w.rows.map(r =>
      `<button class="pill-btn story-row${r.id === 'close' || r.id === 'main' ? ' quiet' : ''}" data-story="${esc(r.id)}"${r.on ? '' : ' disabled'}>`
      + `<span class="lbl">${esc(r.label)}</span>${r.note ? `<span class="note">${esc(r.note)}</span>` : ''}</button>`).join('') + '</div>';
    setHtml(body, html);
    if (w.scene === 'party') storyDrawParty(document.getElementById('storyScene'), storyWho.i);
  }
  /** 주민이나 방문객의 창을 연다. */
  function storyOpen(who, said) {
    if (fishing || arena.spectating || musicPlay) return;
    LT.touchDay(story, storyDay());
    storyWho = who;
    storyView = { id: 'main', said: said || undefined };
    storyGuide(1);
    audio.playSfx('pop');
    openModal('modalStory');
    renderStoryModal();
  }
  /** 창에서 한 줄을 눌렀다. */
  function storyAct(id) {
    if (!storyWho) return;
    const c = storyCtx();
    const r = LT.act(story, storyWho, id, c);
    const out = storyApply(r.fx);
    storyView = r.view;
    storyRefresh();
    updateStatusHud();
    saveProgress();
    if (out.talk >= 0) {
      closeModals();
      const who = storyWho;
      const line = talkToVillager(out.talk);
      // 집 안에서는 말풍선이 보이지 않으므로 창에 말을 적는다.
      if (visitRoom >= 0 && isIndoors) storyOpen(who, line);
      return;
    }
    if (out.close) { closeModals(); return; }
    renderStoryModal();
  }
  /** 그 주민이 지금 할 말을 고르고, 했다고 적는다 (우정은 건드리지 않는다). */
  function storyLine(idx) {
    // 명절 · 비 · 눈 오는 날에는 가끔 그날의 한마디를 한다 (seasons.js).
    const special = LY.specialLine(seasonsDay(), weatherNow(), idx, Math.random());
    if (special) return special;
    const pick = LT.pickLine(story, idx, storyCtx(), Math.random());
    if (LT.saidLine(story, idx, pick)) {
      const V = LT.DATA.villagers[idx];
      addChat('주민', `수첩에 적었어요: ${V.name}의 취향 — ${LT.likeName(V.likes[pick.like])}`, true);
    }
    return pick.text;
  }
  /** 1초마다: 오늘의 방문객 · 머리 위 표시 · 찾을 물건을 다시 본다. */
  function storyRefresh() {
    const day = storyDay();
    storyVis = LT.clockOk(story, day) ? LT.visitorOn(day) : -1;
    const c = storyCtx();
    storyMarks = [0, 1, 2, 3].map(v => LT.markOf(story, v, c));
    storyLooks = LT.lookSpots(story);
  }
  /** 첫 안내: 플레이어가 실제로 한 일을 적는다. */
  function storyGuide(what, amount) {
    if (story.guide.st !== 1) return;
    const r = LT.guideMark(story, what, amount);
    if (r.step < 0 && !r.finished) return;
    if (r.pay > 0) bells += r.pay;
    const next = LT.guideCard(story, touchUi());
    let msg = r.finished ? LT.guideFinishToast(r.pay) : LT.guideDoneToast(r.step);
    if (next) msg += ` 다음: ${next.text}`;
    // 걸음이 끝난 것은 채팅 칸과 안내 줄로 알린다 (방금 한 행동의 안내 글을 가리지 않게). 다 마쳤을 때만 따로 크게 알린다.
    addChat('안내', msg, true);
    lastContextHint = undefined; // 안내 줄을 새로 쓴다
    if (r.finished) {
      audio.playSfx('fanfare');
      showToast(msg, 5200);
      updateStatusHud();
      saveProgress(); // 받은 벨을 바로 적어 둔다. 그 밖의 걸음은 다음 저장 때 함께 적힌다.
    }
  }
  /** 다른 주민이 맡긴 것을 역할 주민(4 솔 · 5 보리 · 6 소라 · 7 라온)에게 전한다. */
  function storyCarry(target) {
    const notes = LT.carryDeliver(story, target);
    if (!notes.length) return false;
    audio.playSfx('pickup');
    notes.forEach(n => addChat('주민', n, true));
    showToast(notes.join(' '), 5200);
    storyRefresh();
    saveProgress();
    return true;
  }
  /** 최근에 있었던 일을 적는다 (주민들이 한 번씩 그 이야기를 한다). */
  function storyEvent(e) { if (LT.noteEvent(story, e, storyDay())) saveProgress(); }
  function storySong() {
    const notes = LT.songPlayed(story);
    if (!notes.length) return;
    notes.forEach(n => addChat('주민', n, true));
    storyRefresh();
    saveProgress();
  }
  /** 가까이(70px) 있는 방문객이 있는가 */
  function storyNearVisitor() {
    if (storyVis < 0 || isIndoors) return false;
    const [vx, vy] = LT.DATA.visitSpot;
    return Math.hypot(vx * TILE - player.x, vy * TILE - player.y) < 70;
  }
  /** 문 앞에 서 있는 주민의 집 (없으면 -1) */
  function storyNearHome() {
    for (let v = 0; v < LT.V_COUNT; v++) {
      const [dx, dy] = storyDoor(v);
      if (Math.hypot(dx - player.x, dy - player.y) < 76) return v;
    }
    return -1;
  }
  /** 지금 행동하면 들어가게 되는 주민의 집 (손 닿는 나무가 있으면 나무가 먼저라 -1) */
  function storyDoorHere() {
    const v = storyNearHome();
    if (v < 0) return -1;
    for (const tr of trees) if (Math.hypot((tr.tx + 0.5) * TILE - player.x, (tr.ty + 0.7) * TILE - player.y) < 68) return -1;
    return v;
  }
  /** 주민의 집에 들어간다. */
  function storyEnterHome(v) {
    if (isIndoors) return;
    visitRoom = v;
    toggleHouse();
  }
  /** 손 도구로 주민에게 행동했다: 마무리할 부탁 · 전해 줄 것 · 생일이 있으면 창을 열고, 아니면 지금처럼 한마디를 듣는다 (새 부탁은 주민을 누르거나 R 로 듣는다). */
  function storyHand(idx) {
    storyRefresh();
    if (storyMarks[idx] >= 2) storyOpen({ t: 0, i: idx }); else talkToVillager(idx);
  }
  /** R 키: 가까이 있는 방문객이나 동물 주민의 창을 연다 (집 안이면 집주인). */
  function storyKey() {
    if (isIndoors) { if (visitRoom >= 0) storyOpen({ t: 0, i: visitRoom }); return; }
    const who = talkTarget();
    if (who === 'visitor') storyOpen({ t: 1, i: storyVis });
    else if (typeof who === 'number') storyOpen({ t: 0, i: who });
    else showToast('동물 주민이나 떠돌이 방문객 가까이에서 눌러 보세요!');
  }
  function storyTick(dt) {
    // 걷기 걸음: 밖에서 실제로 움직인 거리
    if (story.guide.st === 1 && !isIndoors && (story.guide.bits & 1) === 0) {
      // 한 장에 1px 도 못 가는 빠른 화면(120Hz 이상)에서도 쌓이도록, 2px 넘게 움직였을 때만 세고 기준점을 옮긴다 (60px 넘게 건너뛴 것은 순간 이동이라 세지 않는다).
      if (!storyWalkFrom) storyWalkFrom = [player.x, player.y];
      else {
        const d = Math.hypot(player.x - storyWalkFrom[0], player.y - storyWalkFrom[1]);
        if (d >= 60) storyWalkFrom = [player.x, player.y];
        else if (d >= 2) { storyGuide(0, d); storyWalkFrom = [player.x, player.y]; }
      }
    }
    // 찾을 물건: 가까이 가면 줍는다
    if (!isIndoors && storyLooks.length) {
      for (const s of storyLooks) {
        if (Math.hypot(s.x * TILE - player.x, s.y * TILE - player.y) < LT.LOOK_DIST) {
          const note = LT.lookFound(story, s.open);
          if (note) { audio.playSfx('pickup'); spawnParticles(s.x * TILE, s.y * TILE - 8, '#ffe28a', 12); showToast(note, 4600); addChat('주민', note, true); saveProgress(); }
          storyRefresh();
          break;
        }
      }
    }
    storyClock -= dt;
    if (storyClock > 0) return;
    storyClock = 1;
    const day = storyDay();
    if (LT.clockOk(story, day) && story.toldDay !== day) {
      LT.touchDay(story, day);
      // 알린 날은 다음 저장 때 함께 적힌다 (여기서 따로 저장하지 않는다: 아무것도 하지 않은 화면은 저장을 만들지 않는다).
      LT.dayNotes(story, day).forEach(n => addChat('주민', n, true));
    }
    storyRefresh();
    if (storyModalOpen() && storyView.id === 'main') renderStoryModal();
  }
  /** 섬 위의 방문객과 찾을 물건을 그릴 것들의 목록에 더한다. */
  function storyWorldObjs(objs) {
    if (storyVis >= 0) {
      const X = LT.DATA.visitors[storyVis];
      const [vx, vy] = LT.DATA.visitSpot;
      const ent = {
        name: `${X.title} ${X.name}`, x: vx * TILE, y: vy * TILE, fx: -0.3, fy: 1, walk: 0, skin: X.skin, hair: X.hair, shirt: X.shirt,
        bodyStyle: X.look[0], hat: X.look[1], facePart: X.look[2], backPart: X.look[3], scarfStyle: X.look[4], bubble: null, emote: null,
      };
      objs.push({ y: ent.y, draw: () => { drawHuman(ent, false); drawQuestMark(ent.x, ent.y - 76); } });
    }
    for (const s of storyLooks) {
      const x = s.x * TILE, y = s.y * TILE;
      objs.push({ y, draw: () => {
        const p = 0.5 + 0.5 * Math.sin(elapsed * 5);
        ctx.fillStyle = `rgba(255,236,150,${0.35 + 0.3 * p})`; ctx.beginPath(); ctx.arc(x, y - 6, 13 + 3 * p, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff8d8'; ctx.strokeStyle = '#d8a83c'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, y - 17); ctx.lineTo(x + 6, y - 6); ctx.lineTo(x, y + 5); ctx.lineTo(x - 6, y - 6); ctx.closePath(); ctx.fill(); ctx.stroke();
      } });
    }
  }
  /** 주민 머리 위의 표시: 들어 볼 부탁(말줄임) · 마무리할 것(느낌표) · 생일(케이크 빛깔) */
  function storyDrawMark(v, x, y) {
    const m = storyMarks[v];
    if (!m) return;
    const bob = Math.sin(elapsed * 4 + v) * 2;
    ctx.fillStyle = m === 3 ? '#ff8fb0' : m === 2 ? '#ffc94a' : '#ffffff';
    ctx.strokeStyle = m === 3 ? '#c8527a' : m === 2 ? '#b07a12' : '#8a7a5a'; ctx.lineWidth = 2;
    roundRect(x - 11, y - 11 + bob, 22, 20, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = m === 1 ? '#6a5a3a' : '#5a3a08'; ctx.font = 'bold 13px "Noto Sans KR", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(m === 3 ? '♪' : m === 2 ? '!' : '…', x, y + 4 + bob);
  }
  /** 주민의 집 안을 그릴 때 쓸 것: 벽 · 바닥 빛깔과 놓인 것들 */
  function storyRoom() {
    const H = LT.DATA.villagers[visitRoom].home;
    return {
      wp: { bg: H.wall[0], stripe: H.wall[1] }, fl: { c1: H.floor[0], c2: H.floor[1] },
      items: LT.homeItems(story, visitRoom, storyHearts()[visitRoom]).map(([tx, ty, kind]) => ({ tx, ty, kind })),
    };
  }
  const STORY_HOST_AT = [6.4, 3.4]; // 집주인이 서 있는 자리 (방의 타일)
  function storyDrawHost(ox, oy) {
    const x = ox + STORY_HOST_AT[0] * ROOM_TILE, y = oy + STORY_HOST_AT[1] * ROOM_TILE;
    ctx.fillStyle = 'rgba(40,30,20,0.22)'; ctx.beginPath(); ctx.arc(x, y + 4, 15, 0, Math.PI * 2); ctx.fill();
    drawSpriteBottom(`villager_${STORY_SPECIES[visitRoom]}`, x, y + 8, visitRoom === 3 ? 70 : 64, false);
    drawNameplate(x, y + 18, LT.DATA.villagers[visitRoom].name, false);
    storyDrawMark(visitRoom, x, y - 70);
  }
  /** 집 안에서 누른 자리가 집주인 가까이인가 */
  function storyHostHit(sx, sy) {
    const { ox, oy } = roomOrigin();
    const [px, py] = roomFromScreen(sx, sy);
    return Math.hypot(px - (ox + STORY_HOST_AT[0] * ROOM_TILE), py - (oy + (STORY_HOST_AT[1] - 0.5) * ROOM_TILE)) < 46;
  }
  // ---- 수첩의 주민 탭 ----
  function storyTabKey() { return JSON.stringify([story, storyHearts(), storyDay(), storyTabFlash]); }
  function storyTabHtml() {
    const U = LT.UI;
    const m = LT.tabModel(story, storyCtx(), touchUi());
    let html = storyTabFlash ? `<div class="quest-flash good">${esc(storyTabFlash)}</div>` : '';
    if (m.clock) html += `<div class="quest-flash bad">${esc(m.clock)}</div>`;
    html += `<div class="story-card guide"><h3>${esc(U.guideHead)} <span class="count">${m.guide.n}/${LT.GUIDE_STEPS}</span></h3><p>${esc(m.guide.text)}</p>`
      + (m.guide.btn ? `<button class="pill-btn small" data-journal="storyGuide">${esc(m.guide.btn)}</button>` : '') + '</div>';
    html += `<h3 class="story-head">${esc(U.openHead)}</h3>`;
    if (m.open.length) {
      html += '<ul class="story-open">' + m.open.map(o => `<li><span><b>${esc(o.title)}</b><br>${esc(o.line)}</span>`
        + `<button class="pill-btn small" data-journal="storyDrop" data-idx="${o.idx}">${esc(U.drop)}</button></li>`).join('') + '</ul>';
    } else html += `<div class="small-note">${esc(U.openNone)}</div>`;
    html += `<div class="small-note">${esc(U.openNote)}</div>`;
    html += `<h3 class="story-head">${esc(U.villHead)}</h3><div class="story-vills">`;
    m.villagers.forEach((v) => {
      html += '<div class="story-vill">'
        + `<div class="top"><b>${esc(v.name)}</b><span class="hearts">${esc(v.hearts)}</span><span class="stage">${esc(v.stage)}</span></div>`
        + `<div class="row"><span class="k">${esc(U.likeHead)}</span><span>${v.likes.map(l => esc(l)).join(' · ')}</span></div>`
        + `<div class="row"><span class="k">${esc(U.bdayHead)}</span><span>${esc(v.bday)}</span></div>`
        + `<div class="row"><span class="k">${esc(v.tales)}</span><span>${esc(v.gift)}</span></div>`
        + '</div>';
    });
    html += `</div><div class="small-note">${esc(U.likeNote)}</div>`;
    html += `<h3 class="story-head">${esc(U.visitHead)}</h3><div class="story-week">`
      + m.week.map(d => `<span class="day${d.today ? ' today' : ''}${d.name ? '' : ' off'}"><b>${esc(d.wd)}</b>${esc(d.name || '-')}</span>`).join('') + '</div>'
      + `<p class="story-visit">${esc(m.visit)}</p><div class="small-note">${esc(U.visitNote)}</div>`;
    return html;
  }
  function storyTabClick(act, b) {
    if (act === 'storyGuide') {
      if (story.guide.st === 1) { LT.guideSkip(story); storyTabFlash = LT.UI.guideOff; }
      else { LT.guideReopen(story); storyTabFlash = LT.UI.guideOn; }
      lastContextHint = undefined;
    } else if (act === 'storyDrop') {
      if (LT.dropOpen(story, Number(b.dataset.idx))) storyTabFlash = LT.UI.dropped;
    }
    audio.playSfx('pop');
    storyRefresh();
    saveProgress();
    renderJournalModal();
  }
  {
    const body = arenaEl('storyBody');
    if (body) body.addEventListener('click', (e) => {
      const b = e.target && e.target.closest ? e.target.closest('[data-story]') : null;
      if (b && !b.disabled) storyAct(b.dataset.story);
    });
  }
  /** 주소 끝의 ?open=story&at=… : 꾸민 장면으로 시작한다 (화면 점검용, 저장하지 않는다). */
  function storyOpenAtStart(at) {
    saveDisabled = true;
    const day = storyDay();
    story = LT.emptyState(false);
    story.seenDay = day; story.toldDay = day;
    growth.friendship = [45, 85, 25, 60];
    story.likes = [3, 1, 0, 5];
    story.tdone = [1, 0, 0, 1];
    ['사과', '사과', '사과', '붕어', '붕어', '은어', '복숭아', '복숭아'].forEach(name => addItem(name, ITEM_BASE_PRICE.get(name) || 0));
    bells = Math.max(bells, 3000);
    const near = (v) => { player.x = villagers[v].x + 30; player.y = villagers[v].y + 34; };
    if (at === 'guide') { story.guide = { st: 1, bits: 3, paid: false, walked: LT.GUIDE_WALK_PX }; }
    else if (at === 'request') { near(0); story.open = [{ v: 2, t: 0, id: 1, got: 0 }]; storyRefresh(); storyOpen({ t: 0, i: 0 }); storyAct('ask'); }
    else if (at === 'turn') { near(0); story.open = [{ v: 0, t: 0, id: 0, got: 0 }]; storyRefresh(); storyOpen({ t: 0, i: 0 }); storyAct('turn'); }
    else if (at === 'gift') { near(2); storyRefresh(); storyOpen({ t: 0, i: 2 }); storyAct('gift'); }
    else if (at === 'bday') {
      // 오늘이 그 주민의 생일인 것처럼: 날짜를 옮긴다
      const y = LT.civil(day)[0];
      const [m, d] = LT.DATA.villagers[1].bday;
      let b = LT.dayOf(y, m, d); if (b < day) b = LT.dayOf(y + 1, m, d);
      advNowShift += (b - day) * 86400000;
      story.seenDay = b; story.toldDay = b;
      near(1); storyRefresh(); storyOpen({ t: 0, i: 1 }); storyAct('bday');
    } else if (at === 'house') { storyEnterHome(0); }
    else if (at === 'visitor' || at === 'shop') {
      const want = at === 'shop' ? 0 : 1;
      advNowShift += LT.visitorIn(day, want) * 86400000;
      story.seenDay = storyDay(); story.toldDay = storyDay();
      player.x = (LT.DATA.visitSpot[0] - 0.9) * TILE; player.y = (LT.DATA.visitSpot[1] + 0.5) * TILE;
      storyRefresh();
      storyOpen({ t: 1, i: want });
    } else if (at === 'look') { story.open = [{ v: 0, t: 0, id: 2, got: 0 }]; player.x = (LT.DATA.spots[0][0] + 2.4) * TILE; player.y = (LT.DATA.spots[0][1] + 0.4) * TILE; storyRefresh(); }
    else { story.open = [{ v: 0, t: 0, id: 1, got: 0 }, { v: 3, t: 1, id: 1, got: 0 }]; journalOpenModal(5); }
    updateStatusHud();
  }

  // ---- 꾸미기와 벨 쓸 곳: 섬 평가 · 손님 숙소 · 꽃 교배 · 계절 옷 ----
  // 규칙과 문구는 decor.js(LeafDecor)에 있고, 여기서는 화면에 그리고 벨 · 스탬프 · 가구 수에 반영하는 일만 한다.
  let decorView = LG.emptyView();
  let decorLastRoom = 0;
  function decorDay() { return LT.clampDay(LD.dayNo(advNow(), journalTzMin())); }
  const DECOR_FURN_NO = new Map(FURNITURE_TYPES.map((f, i) => [f.id, i]));
  const DECOR_FLOWER_NO = new Map(FLOWERS.map((f, i) => [f.id, i]));
  function decorCtx() {
    return {
      day: decorDay(), bells,
      furn: furniture.filter(f => f.custom).map(f => [f.tx, f.ty, DECOR_FURN_NO.get(f.kind)]),
      flowers: flowers.filter(f => f.custom).map(f => [f.tx, f.ty, DECOR_FLOWER_NO.get(f.kind)]),
      stock: LG.DATA.indoor.map(f => ownedIndoor[f.id] || 0),
      wear: [player.hat, player.facePart, player.backPart, player.scarfStyle],
    };
  }
  /** 세트마다 지금 입고 있는 계절 옷의 부위 수 [봄, 여름, 가을, 겨울] */
  function decorWorn() { return LG.wornCounts(decor, [player.hat, player.facePart, player.backPart, player.scarfStyle]); }
  /** decor.js 가 돌려준 할 일(fx)을 게임에 반영한다. */
  function decorApply(fx) {
    let toast = '', save = false, room = -1;
    for (const f of fx) {
      const k = f[0];
      if (k === 'bells') bells = Math.max(0, bells + f[1]);
      else if (k === 'stamps') journal.stamps = LD.addStamps(journal.stamps, f[1]);
      else if (k === 'toast') toast = f[1];
      else if (k === 'sfx') audio.playSfx(f[1]);
      else if (k === 'indoor') ownedIndoor[f[1]] = Math.max(0, (ownedIndoor[f[1]] || 0) + f[2]);
      else if (k === 'wear') {
        if (f[1] === 0) player.hat = f[2]; else if (f[1] === 2) player.backPart = f[2]; else if (f[1] === 3) player.scarfStyle = f[2];
        mp.broadcast(myAppearanceMsg('move'));
      } else if (k === 'room') room = f[1];
      else if (k === 'save') save = true;
    }
    if (toast) showToast(toast, 4600);
    if (save) { updateStatusHud(); saveProgress(); }
    if (room >= 0) decorEnterRoom(room);
  }
  function decorAct(id) {
    const r = LG.act(decor, decorView, id, decorCtx());
    decorView = r.view;
    decorApply(r.fx);
    if (isIndoors && lodgeRoom >= 0) renderIndoorDock();
    refreshJournalModalIfOpen();
  }
  /** 수첩의 꾸미기 탭을 그 보기로 연다 (0 섬 평가 · 1 손님 숙소 · 2 꽃 교배 · 3 계절 옷) */
  function decorOpen(tab) {
    LG.touchDay(decor, decorDay());
    decorView = { tab, pick: -1, msg: [] };
    journalOpenModal(6);
  }
  function decorNearKeeper() { return !isIndoors && Math.hypot(darae.x - player.x, darae.y - player.y) < LC.TALK_REACH; }
  function decorNearDoor() {
    return !isIndoors && Math.hypot((LG.LODGE_TILE[0] + 1) * TILE - player.x, (LG.LODGE_TILE[1] + 1.8) * TILE - player.y) < 76;
  }
  /** 손님이 하룻밤 묵어 배웅할 수 있는 방이 있는가 */
  function decorGuestReady() {
    const c = decorCtx();
    for (let r = 0; r < decor.lodge.open; r++) { const re = LG.reaction(decor, r, c); if (re && re.ready) return true; }
    return false;
  }
  let decorAlertAt = 0, decorAlertOn = false;
  function decorKeeperAlert() { return decorAlertOn; }
  /** 산장지기에게 말을 건다: 한마디를 듣고 수첩의 꾸미기 탭이 열린다. */
  function decorTalkKeeper(tab = 0) {
    const K = LG.DATA.keeper;
    const line = tab === 1 || !decor.rate.asked ? K.hello : LG.DATA.starLines[LG.starsOf(decor.rate.best) - 1];
    darae.bubble = { text: line, t: 6.5 };
    darae.emote = { kind: 'wave', t: 3.5 };
    darae.fx = player.x < darae.x ? -1 : 1;
    audio.playSfx('chat');
    addChat(darae.name, line);
    decorOpen(tab);
  }
  /** 산장 문 앞에서 행동했다: 연 방이 있으면 들어가고, 없으면 산장지기가 방을 알려 준다. */
  function decorDoor() {
    if (decor.lodge.open > 0) decorEnterRoom(Math.min(decorLastRoom, decor.lodge.open - 1));
    else decorTalkKeeper(1);
  }
  /** 숙소의 방에 들어간다 (수첩의 '방 꾸미러 가기' · 산장 문 · 방 안의 방 이름 단추). */
  function decorEnterRoom(r) {
    if (r < 0 || r >= decor.lodge.open || arena.spectating || musicPlay) return;
    closeModals();
    decorLastRoom = r;
    if (isIndoors && lodgeRoom >= 0) {
      lodgeRoom = r; indoorX = 5.0; indoorY = 6.2; roomPan = null;
      audio.playSfx('door');
      renderIndoorDock();
      updateStatusHud();
      showToast(`${LG.UI.lodgeName} · ${LG.DATA.rooms[r].name}${LG.UI.enter}`);
      return;
    }
    if (isIndoors) toggleHouse();
    player.x = LG.LODGE_DOOR[0] * TILE; player.y = LG.LODGE_DOOR[1] * TILE;
    player.walkTarget = null; fishing = null; lastRegionId = 'north';
    camX = player.x; camY = player.y;
    visitRoom = -1;
    lodgeRoom = r;
    toggleHouse();
  }
  /** 숙소의 방에서 바닥을 눌렀다: 놓인 가구는 도로 가져가고, 빈칸에는 고른 가구를 놓는다. */
  function decorRoomClick(gx, gy) {
    const room = decor.lodge.rooms[lodgeRoom];
    const has = room.items.some(it => it[0] === gx && it[1] === gy);
    const r = has ? LG.roomTake(decor, lodgeRoom, gx, gy)
      : indoorBrush ? LG.roomPlace(decor, lodgeRoom, gx, gy, indoorBrush, LG.DATA.indoor.map(f => ownedIndoor[f.id] || 0)) : { fx: [] };
    decorApply(r.fx);
    renderIndoorDock();
  }
  /** 방 안에서 누른 자리(방의 좌표)가 손님 가까이인가 */
  function decorGuestHit(lx, ly) {
    if (lodgeRoom < 0 || decor.lodge.rooms[lodgeRoom].guest < 0) return false;
    const { ox, oy } = roomOrigin();
    return Math.hypot(lx - (ox + LG.GUEST_AT[0] * ROOM_TILE), ly - (oy + (LG.GUEST_AT[1] - 0.5) * ROOM_TILE)) < 40;
  }
  function decorGuestEnt(g, x, y) {
    const G = g < 0 ? LG.DATA.keeper : LG.DATA.guests[g], L = G.look;
    return { name: `${G.title} ${G.name}`, x, y, fx: -0.3, fy: 1, walk: 0, skin: L.skin, hair: L.hair, shirt: L.shirt, bodyStyle: L.body, hat: L.hat, facePart: L.face, backPart: L.back, scarfStyle: L.scarf, bubble: null, emote: null };
  }
  /** 숙소의 방을 그릴 때 쓸 것: 벽 · 바닥 빛깔과 놓인 것들 */
  function decorRoom() {
    const q = decor.lodge.rooms[lodgeRoom];
    return { wp: WALLPAPERS[q.wp] || WALLPAPERS[0], fl: FLOORS[q.fl] || FLOORS[0], items: q.items.map(([tx, ty, kind]) => ({ tx, ty, kind })), guest: q.guest };
  }
  function decorDrawGuest(ox, oy) {
    const q = decor.lodge.rooms[lodgeRoom];
    const x = ox + LG.GUEST_AT[0] * ROOM_TILE, y = oy + LG.GUEST_AT[1] * ROOM_TILE;
    if (q.guest < 0) return;
    const ent = decorGuestEnt(q.guest, x, y - 6);
    drawHuman(ent, false);
    const re = LG.reaction(decor, lodgeRoom, decorCtx());
    ctx.fillStyle = '#e8506e'; ctx.font = 'bold 15px "Noto Sans KR", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(LG.heartBar(re.hearts), x, y - 74);
    if (re.ready) drawQuestMark(x + 26, y - 78);
  }
  /** 방 안의 아래 줄 맨 위: 방 이름 단추들과 '숙소 수첩' */
  function decorDockRow() {
    const row = document.getElementById('indoorLodgeRow');
    if (!row) return;
    row.classList.toggle('hidden', lodgeRoom < 0);
    row.innerHTML = '';
    if (lodgeRoom < 0) return;
    for (let r = 0; r < decor.lodge.open; r++) {
      const b = document.createElement('button');
      b.className = 'pill-btn small' + (r === lodgeRoom ? ' active' : '');
      b.textContent = LG.DATA.rooms[r].name;
      b.dataset.room = String(r);
      b.onclick = () => { if (r !== lodgeRoom) decorEnterRoom(r); };
      row.appendChild(b);
    }
    const book = document.createElement('button');
    book.className = 'pill-btn small';
    book.id = 'btnLodgeBook';
    book.textContent = LG.UI.bookBtn;
    book.onclick = () => decorOpen(1);
    row.appendChild(book);
  }
  function roomThemeNow() {
    if (lodgeRoom < 0) return house;
    const q = decor.lodge.rooms[lodgeRoom];
    return { wallpaper: (WALLPAPERS[q.wp] || WALLPAPERS[0]).id, floor: (FLOORS[q.fl] || FLOORS[0]).id };
  }
  function roomThemeSet(wp, fl) {
    if (lodgeRoom < 0) { if (wp) house.wallpaper = wp; if (fl) house.floor = fl; return; }
    LG.roomTheme(decor, lodgeRoom, wp ? WALLPAPERS.findIndex(w => w.id === wp) : -1, fl ? FLOORS.findIndex(f => f.id === fl) : -1);
  }
  /** 물뿌리개가 닿은 내 꽃을 오늘 돌본 꽃으로 적고, 나란한 짝이 있으면 꽃 교배를 한 번 시도한다. */
  function decorTend(tiles) {
    if (!tiles.length) return;
    const fx = LG.tend(decor, decorCtx(), tiles);
    // 새 빛깔이 핀 소식은 대화 기록에도 남긴다 (안내가 다른 안내에 덮여도 놓치지 않게).
    const told = fx.find(f => f[0] === 'toast');
    if (told && fx.some(f => f[0] === 'sfx' && f[1] === 'fanfare')) addChat(LG.UI.views[2], told[1], true);
    decorApply(fx);
    refreshJournalModalIfOpen();
  }
  function decorTick(dt) {
    if (darae.bubble) { darae.bubble.t -= dt; if (darae.bubble.t <= 0) darae.bubble = null; }
    if (darae.emote) { darae.emote.t -= dt; if (darae.emote.t <= 0) darae.emote = null; }
    decorAlertAt -= dt;
    if (decorAlertAt <= 0) { decorAlertAt = 1; decorAlertOn = !decor.rate.asked || decorGuestReady(); }
  }
  function drawDarae() {
    const dx = player.x - darae.x, dy = player.y - darae.y;
    drawHuman(darae, false, Math.abs(dx) < 100 && Math.abs(dy) < 20 ? 21 + dy : 0);
    if (!darae.bubble && !darae.emote && decorKeeperAlert()) drawQuestMark(darae.x, darae.y - 76);
  }
  // ---- 수첩의 꾸미기 탭 ----
  function decorTabKey() { return JSON.stringify([decor, decorView, decorCtx()]); }
  function decorTabHtml() {
    const m = LG.tabModel(decor, decorView, decorCtx());
    let html = '<div class="decor-views">' + m.tabs.map((t, i) => `<button class="pill-btn small${t.on ? ' active' : ''}" data-journal="decor" data-id="tab:${i}">${esc(t.label)}</button>`).join('') + '</div>';
    for (const b of m.blocks) {
      const btn = b.id ? `<button class="pill-btn small" data-journal="decor" data-id="${esc(b.id)}"${b.on ? '' : ' disabled'}>${esc(b.lab)}</button>` : '';
      if (b.t === 'head') html += `<h3 class="story-head">${esc(b.a)}</h3>`;
      else if (b.t === 'say') html += `<div class="decor-say"><b>${esc(b.a)}</b><p>${esc(b.b)}</p></div>`;
      else if (b.t === 'text') html += `<p class="decor-text${b.on ? '' : ' flash'}">${esc(b.a)}</p>`;
      else if (b.t === 'note') html += `<div class="small-note">${esc(b.a)}</div>`;
      else if (b.t === 'stars') html += `<div class="decor-stars"><span class="stars">${'★'.repeat(b.v)}${'☆'.repeat(b.m - b.v)}</span><span>${esc(b.a)}</span><span class="today">${esc(b.b)}</span></div>`;
      else if (b.t === 'bar') html += `<div class="decor-bar"><b>${esc(b.a)}</b>${journalBarHtml(b.v, b.m)}<span class="num">${b.v}/${b.m}</span><span class="how">${esc(b.b)}</span></div>`;
      else if (b.t === 'row') html += `<div class="decor-row${b.on ? '' : ' off'}">${b.col ? `<i class="dot" style="background:${esc(b.col)}"></i>` : ''}<span class="main"><b>${esc(b.a)}</b>${b.b ? `<br><span class="sub">${esc(b.b)}</span>` : ''}</span>${btn}</div>`;
      else if (b.t === 'btn') html += `<div class="decor-btn">${btn}${b.b ? `<span class="sub">${esc(b.b)}</span>` : ''}</div>`;
    }
    return html;
  }
  // ---- 친구와 함께: 특산물 시세 · 섬 자랑 카드 · 방명록 ----
  // 규칙과 글은 friends.js(LeafFriends)에 있고, 여기서는 화면에 그리고 벨 · 소식에 잇는 일만 한다.
  // 다른 사람에게서 온 카드와 도장은 LF.cardCheck · LF.praiseCheck 를 거친 것만 쓰고, 화면에는 esc() 로만 적는다.
  let friendsInbox = [];            // 받은 카드 (메모리에만, 8장까지)
  let friendsShownAt = 0;           // 내가 카드를 마지막으로 보여 준 때 (ms)
  let friendsShownOnce = false;     // 이 방에서 카드를 보여 준 적이 있는가 (도장은 그 뒤에만 받는다)
  const friendsPraiseAt = new Map(); // 보낸 사람 → 마지막으로 도장을 받은 때
  const friendsSentAt = new Map();   // 받는 사람 → 내가 마지막으로 도장을 찍어 준 때
  const friendsToldAt = new Map();   // 보낸 사람 → 카드가 왔다고 마지막으로 알린 때
  let friendsStamp = 0, friendsLine = 0;
  let friendsTickT = 0;
  function friendsDay() { return LT.clampDay(LD.dayNo(advNow(), journalTzMin())); }
  /** 같은 저장을 다른 탭에서 쓰고 있었다면, 그 탭이 오늘 이미 받은 덤을 내 쪽에도 적는다 (덤을 두 번 받지 못하게). */
  function friendsSync() {
    if (saveDisabled) return;
    try {
      const raw = JSON.parse(localStorage.getItem('leaf_island_save_v2') || 'null');
      if (!raw || typeof raw !== 'object') return;
      const o = LF.normalize(raw.friends);
      if (o.key === 0 || o.key !== friends.key) return;
      friends.seenDay = Math.max(friends.seenDay, o.seenDay);
      if (o.day > friends.day) { friends.day = o.day; friends.sold = o.sold; friends.fsold = o.fsold; }
      else if (o.day === friends.day) { friends.sold = Math.max(friends.sold, o.sold); friends.fsold = Math.max(friends.fsold, o.fsold); }
      friends.told = Math.max(friends.told, o.told);
    } catch (_) { /* 읽지 못하면 내 것 그대로 */ }
  }
  /** 팔 줄들 (남길 것을 뺀 수) */
  function friendsRows(keep) {
    return inventory.map((i, k) => ({ name: i.name, price: B.sellPrice(i.price, growth.intellect), n: i.count - keep[k] }));
  }
  /** 1초에 한 번: 날이 바뀌었으면 오늘의 덤을 새로 세고, 그날의 시세를 채팅에 한 번 알린다. */
  function friendsTick(dt) {
    friendsTickT -= dt;
    if (friendsTickT > 0) return;
    friendsTickT = 1;
    const day = friendsDay();
    LF.touchDay(friends, day);
    // 알렸다는 표시는 다음에 저장할 일이 생길 때 함께 적힌다 (지켜보기만 해서는 저장을 고쳐 쓰지 않는다).
    const line = LF.notice(friends, day);
    if (line) addChat(LF.UI.marketWho, line, true);
  }
  function friendsMarketHtml() {
    const lines = LF.marketLines(friends, friendsDay());
    return `<h3>${esc(LF.UI.marketHead)}</h3>` + lines.map((l, k) => `<div class="market-line${k === 0 ? ' first' : ''}">${esc(l)}</div>`).join('')
      + `<div class="small-note">${esc(LF.UI.marketNote)}</div>`;
  }
  /** 카드에 싣는 지금의 값: 별과 자랑거리 여덟 */
  function friendsSrc() {
    return {
      stars: LG.starsOf(decor.rate.best),
      vals: [
        decor.flower.found.filter(Boolean).length, decor.lodge.open, decor.outfit.own.filter(Boolean).length, album.seen.filter(Boolean).length,
        LC.foundCount(journal.collection.state), LC.donatedCount(journal.collection.state), growth.trophies.length, album.gen,
      ],
    };
  }
  function friendsRealCount() { let n = 0; for (const r of remotes.values()) if (!r.simulated) n++; return n; }
  function friendsCardHtml(lines, cls) {
    return `<div class="friend-card ${cls || ''}"><div class="fc-title">${esc(lines[0])}</div><div class="fc-stars">${esc(lines[1])}</div><div class="fc-spec">${esc(lines[2])}</div>`
      + lines.slice(3).map(l => `<div class="fc-pick">${esc(l)}</div>`).join('') + '</div>';
  }
  function friendsHtml() {
    const U = LF.UI, D = LF.DATA, day = friendsDay();
    const card = LF.cardOf(friends, friendsSrc());
    const alone = friendsRealCount() === 0;
    let html = `<div class="mp-section friends-box"><h3>${esc(U.cardHead)}</h3><p class="mp-desc">${esc(U.cardIntro)}</p><div class="fc-picks">`
      + D.picks.map((p, i) => `<button class="chip-btn${friends.picks.includes(i) ? ' active' : ''}" data-friends="pick" data-i="${i}" aria-pressed="${friends.picks.includes(i) ? 'true' : 'false'}">${esc(p.name)}</button>`).join('')
      + '</div>' + friendsCardHtml(LF.cardLines(card, player.name), 'mine')
      + `<div class="mp-row"><button class="pill-btn accent" data-friends="show"${alone ? ' disabled' : ''}>${esc(U.cardShow)}</button><button class="pill-btn" data-friends="save">${esc(U.cardSave)}</button></div>`
      + (alone ? `<div class="small-note">${esc(U.cardAlone)}</div>` : '') + '</div>';
    html += `<div class="mp-section friends-box"><h3>${esc(U.inboxHead)}</h3>`;
    if (!friendsInbox.length) html += `<div class="small-note">${esc(U.inboxNone)}</div>`;
    else {
      html += '<div class="fc-picks">' + D.stamps.map((s, i) => `<button class="chip-btn stamp-chip${friendsStamp === i ? ' active' : ''}" data-friends="stamp" data-i="${i}" aria-pressed="${friendsStamp === i ? 'true' : 'false'}"><i style="background:${s.color}"></i>${esc(s.name)}</button>`).join('') + '</div>'
        + '<div class="fc-picks">' + D.lines.map((l, i) => `<button class="chip-btn${friendsLine === i ? ' active' : ''}" data-friends="line" data-i="${i}" aria-pressed="${friendsLine === i ? 'true' : 'false'}">${esc(l)}</button>`).join('') + '</div>';
      const fg = LF.friendGoods(friends, day);
      friendsInbox.forEach((c, k) => {
        const here = remotes.has(c.id) && !remotes.get(c.id).simulated;
        html += friendsCardHtml(LF.cardLines(c.card, c.name), 'theirs')
          + (fg.includes(c.card.spec) ? `<div class="small-note">${esc(U.inboxSpec)}</div>` : '')
          + `<div class="mp-row"><button class="pill-btn small" data-friends="praise" data-i="${k}"${here ? '' : ' disabled'}>${esc(U.praiseBtn)}</button>${c.done ? `<span class="small-note">${esc(U.praiseDone)}</span>` : ''}</div>`;
      });
    }
    html += `</div><div class="mp-section friends-box"><h3>${esc(U.bookHead)}</h3>`;
    const book = LF.bookLines(friends, day);
    html += book.length
      ? '<div class="item-list">' + book.map(b => `<div class="item-row book-row"><span><i class="stamp-dot" style="background:${D.stamps[b.stamp].color}"></i><b>${esc(b.name)}${esc(U.sir)}</b> · ${esc(D.stamps[b.stamp].name)}</span><span>${esc(D.lines[b.line])} <em>${esc(b.when)}</em></span></div>`).join('') + '</div>'
      : `<div class="small-note">${esc(U.bookNone)}</div>`;
    return html + '</div>';
  }
  function friendsModalOpen() { const m = document.getElementById('modalMulti'); return !!m && !m.classList.contains('hidden'); }
  function friendsRender() {
    const body = document.getElementById('friendsBody');
    if (body) body.innerHTML = friendsHtml();
  }
  function friendsShow() {
    const now = Date.now();
    if (friendsRealCount() === 0) { showToast(LF.UI.cardAlone); return false; }
    if (!LF.gapOk(friendsShownAt, now, LF.SHOW_GAP_MS)) { showToast(LF.UI.cardWait); return false; }
    friendsShownAt = now; friendsShownOnce = true;
    mp.broadcast({ type: 'card', id: localId, name: player.name, ...LF.cardOf(friends, friendsSrc()) });
    audio.playSfx('pop');
    showToast(LF.UI.cardSent);
    return true;
  }
  function friendsPraise(k) {
    const c = friendsInbox[k];
    if (!c) return false;
    const r = remotes.get(c.id);
    if (!r || r.simulated) return false;
    const now = Date.now();
    if (!LF.gapOk(friendsSentAt.get(c.id) || 0, now, LF.PRAISE_GAP_MS)) { showToast(LF.UI.cardWait); return false; }
    friendsSentAt.set(c.id, now);
    c.done = true;
    mp.broadcast({ type: 'praise', id: localId, to: c.id, name: player.name, tag: LF.tagOf(friends.key), stamp: friendsStamp, line: friendsLine });
    audio.playSfx('pop');
    showToast(`${c.name}${LF.UI.praiseSent}`);
    return true;
  }
  /** 내 카드를 작은 그림(PNG)으로 내려받는다. 어디로도 보내지 않고 이 기기에서만 만든다. */
  function friendsSavePng() {
    try {
      const lines = LF.cardLines(LF.cardOf(friends, friendsSrc()), player.name);
      const cv = document.createElement('canvas');
      cv.width = 560; cv.height = 150 + 34 * Math.max(0, lines.length - 3);
      const g = cv.getContext('2d');
      g.fillStyle = '#fff8e6'; g.fillRect(0, 0, cv.width, cv.height);
      g.strokeStyle = '#8fc9a3'; g.lineWidth = 8; g.strokeRect(4, 4, cv.width - 8, cv.height - 8);
      g.fillStyle = '#3d2c1e'; g.textBaseline = 'top';
      g.font = 'bold 28px sans-serif'; g.fillText(lines[0], 28, 24);
      g.fillStyle = '#d9962b'; g.font = '24px sans-serif'; g.fillText(lines[1], 28, 66);
      g.fillStyle = '#2f7d57'; g.font = 'bold 20px sans-serif'; g.fillText(lines[2], 28, 104);
      g.fillStyle = '#3d2c1e'; g.font = '20px sans-serif';
      lines.slice(3).forEach((l, k) => g.fillText('· ' + l, 28, 140 + 34 * k));
      cv.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'leaf-island-card.png'; a.style.display = 'none';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) { /* 이미 치워졌다 */ } }, 5000);
      }, 'image/png');
      return true;
    } catch (_) { return false; }
  }
  function friendsClick(e) {
    const b = e.target && e.target.closest ? e.target.closest('[data-friends]') : null;
    if (!b || b.disabled) return;
    const act = b.dataset.friends, i = Number(b.dataset.i);
    if (act === 'pick') {
      if (LF.togglePick(friends, i)) { audio.playSfx('pop'); saveProgress(); } else showToast(LF.UI.cardPickFull);
    } else if (act === 'show') friendsShow();
    else if (act === 'save') friendsSavePng();
    else if (act === 'stamp' && i >= 0 && i < LF.STAMPS) friendsStamp = i;
    else if (act === 'line' && i >= 0 && i < LF.LINES) friendsLine = i;
    else if (act === 'praise') friendsPraise(i);
    friendsRender();
  }
  /** 같은 방의 친구가 보낸 카드 */
  function friendsOnCard(msg) {
    if (!msg || (typeof msg.name === 'string' && msg.name.length > 64)) return;
    const card = LF.cardCheck(msg);
    if (!card || card.id === localId) return;
    const r = remotes.get(card.id);
    if (!r || r.simulated) return;
    const now = Date.now();
    if (LF.inboxAdd(friendsInbox, card, now, LF.tagOf(friends.key)) !== 'ok') return;
    if (LF.seeCard(friends, friendsDay(), card)) saveProgress();
    if (LF.gapOk(friendsToldAt.get(card.id) || 0, now, 60000)) {
      friendsToldAt.set(card.id, now);
      audio.playSfx('chat');
      addChat(LF.UI.who, `${card.name}${LF.UI.inboxGot}`, true);
      showToast(`${card.name}${LF.UI.inboxGot}`);
    }
    if (friendsModalOpen()) friendsRender();
  }
  /** 내 카드를 본 친구가 찍어 준 도장: 방명록에 한 줄 (정해진 도장과 글귀만) */
  function friendsOnPraise(msg) {
    if (!msg || (typeof msg.name === 'string' && msg.name.length > 64)) return;
    const p = LF.praiseCheck(msg);
    if (!p || p.to !== localId || p.id === localId || !friendsShownOnce) return;
    if (p.tag === LF.tagOf(friends.key)) return; // 같은 저장을 쓰는 내 다른 탭
    const r = remotes.get(p.id);
    if (!r || r.simulated) return;
    const now = Date.now();
    if (!LF.gapOk(friendsPraiseAt.get(p.id) || 0, now, LF.PRAISE_GAP_MS)) return;
    friendsPraiseAt.set(p.id, now);
    const before = JSON.stringify(friends.book);
    if (!LF.bookAdd(friends, friendsDay(), r.name, p.stamp, p.line) || JSON.stringify(friends.book) === before) return;
    saveProgress();
    audio.playSfx('chat');
    const name = LF.cleanName(r.name);
    addChat(LF.UI.who, `${name}${LF.UI.praiseGot}[${LF.DATA.stamps[p.stamp].name}] ${LF.DATA.lines[p.line]}`, true);
    if (friendsModalOpen()) friendsRender();
  }
  /** 방이 끝나면 받은 카드와 보낸 기록을 비운다 (방명록과 오늘의 친구 특산물은 저장에 남는다). */
  function friendsRoomEnded() {
    friendsInbox = []; friendsShownOnce = false; friendsShownAt = 0;
    friendsPraiseAt.clear(); friendsSentAt.clear(); friendsToldAt.clear();
    if (friendsModalOpen()) friendsRender();
  }
  /** 주소 끝의 ?open=friends&at=market|card|inbox|book : 그 장면으로 시작한다 (화면 점검용, 저장하지 않는다). */
  function friendsOpenAtStart(at) {
    saveDisabled = true;
    const day = friendsDay();
    friends = LF.emptyState(); friends.key = 20261229; LF.touchDay(friends, day);
    friends.picks = [0, 4, 7];
    if (at === 'market') {
      ['황금 밀', '황금 밀', '황금 밀', '상급 황금 밀', '사과', '사과', '오렌지', '붕어', '달콤 딸기', '달콤 딸기', '향기로운 꽃다발'].forEach(name => addItem(name, ITEM_BASE_PRICE.get(name) || 0));
      openModal('modalShop');
      return;
    }
    if (at === 'inbox' || at === 'book') {
      remotes.set('demo_friend', { id: 'demo_friend', name: '모카', x: player.x + 60, y: player.y + 10, tx: player.x + 60, ty: player.y + 10, fx: 0, fy: 1, walk: 0, skin: '#ffe0c4', hair: '#563a2a', shirt: '#68a8e8', hat: 2, bodyStyle: 1, facePart: 0, backPart: 0, scarfStyle: 1, bubble: null, emote: null, simulated: false, lastSeen: performance.now() + 3600000, away: false });
      friendsOnCard({ type: 'card', id: 'demo_friend', name: '모카', tag: 777, stars: 4, spec: (LF.specOf(friends.key) + 3) % LF.GOODS, picks: [1, 3, 6], vals: [4, 5, 9] });
      friendsShownOnce = true;
      LF.bookAdd(friends, day - 2, '보리', 4, 2); LF.bookAdd(friends, day - 1, '하늘', 0, 0); LF.bookAdd(friends, day, '모카', 2, 4);
    }
    openModal('modalMulti');
    if (at === 'book') { const b = document.getElementById('friendsBody'); if (b && b.lastElementChild && b.lastElementChild.scrollIntoView) b.lastElementChild.scrollIntoView(); }
  }

  /** 주소 끝의 ?open=decor&at=… : 꾸민 장면으로 시작한다 (화면 점검용, 저장하지 않는다). */
  function decorOpenAtStart(at) {
    saveDisabled = true;
    const day = decorDay();
    decor = LG.emptyState();
    decor.seenDay = day;
    bells = Math.max(bells, 30000);
    const put = (tx, ty, kind) => { if (canPlaceOutdoorFurnTile(tileAt(tx, ty)) && !isOutdoorTileOccupied(tx, ty)) furniture.push({ tx, ty, kind, custom: true }); };
    const plant = (tx, ty, kind) => { if (tileAt(tx, ty) === TILES.GRASS && !flowers.some(f => f.tx === tx && f.ty === ty)) flowers.push({ tx, ty, kind, watered: true, dry: B.FLOWER_DRY_SECS, custom: true }); };
    // 지역마다 빈 잔디 두 칸(가구 + 그 곁의 꽃)을 찾아 놓는다.
    const free = (tx, ty) => tileAt(tx, ty) === TILES.GRASS && !isOutdoorTileOccupied(tx, ty) && !flowers.some(f => f.tx === tx && f.ty === ty);
    const spots = (x0, y0, x1, y1, n) => {
      const out = [];
      for (let y = y0; y <= y1 && out.length < n; y += 2) for (let x = x0; x < x1 && out.length < n; x += 3) if (free(x, y) && free(x + 1, y)) out.push([x, y]);
      return out;
    };
    const island = () => {
      const kinds = ['bench', 'lamp', 'campfire', 'arch', 'picnic', 'sign'];
      const blooms = ['tulip_red', 'tulip_yellow', 'cosmos_pink', 'rose_white', 'hyacinth_blue', 'tulip_orange'];
      const all = [...spots(26, 22, 44, 34, 4), ...spots(50, 20, 64, 34, 2), ...spots(4, 18, 18, 34, 2), ...spots(20, 40, 46, 50, 2)];
      all.forEach(([x, y], i) => { put(x, y, kinds[i % kinds.length]); plant(x + 1, y, blooms[i % blooms.length]); });
      decor.flower.day = day;
      decor.flower.tended = flowers.filter(f => f.custom).map(f => LG.tileNo(f.tx, f.ty));
      decor.flower.found = [true, true, false, false, false, false, false];
      decor.flower.stock = [2, 1, 0, 0, 0, 0, 0];
      decor.flower.miss = [0, 0, 2, 1, 0, 0, 0];
    };
    const lodge = () => {
      decor.lodge.open = 3;
      decor.lodge.rooms[0].items = [[1, 1, 'bed'], [3, 1, 'fireplace'], [6, 1, 'bookshelf'], [8, 1, 'plant'], [4, 4, 'rug'], [5, 4, 'table'], [2, 5, 'sofa'], [8, 4, 'musicbox']];
      decor.lodge.rooms[0].guest = 0; decor.lodge.rooms[0].since = day - 1;
      decor.lodge.rooms[1].items = [[1, 1, 'bed'], [5, 3, 'table']];
      decor.lodge.rooms[1].wp = 3; decor.lodge.rooms[1].fl = 1;
      decor.lodge.rooms[1].guest = 4; decor.lodge.rooms[1].since = day;
      decor.lodge.book[2] = { n: 2, best: 3 }; decor.lodge.book[3] = { n: 1, best: 2 };
      INDOOR_TYPES.forEach(t => { ownedIndoor[t.id] = Math.max(ownedIndoor[t.id] || 0, 2); });
    };
    if (at === 'new') { bells = 1550; decorOpen(0); }
    else if (at === 'rate') { island(); decorOpen(0); decorAct('rate'); }
    else if (at === 'lodge') { island(); lodge(); decorOpen(1); }
    else if (at === 'pick') { lodge(); decor.lodge.rooms[2].items = [[1, 1, 'bed']]; decorOpen(1); decorAct('pick:2'); }
    else if (at === 'room') { island(); lodge(); decorEnterRoom(0); }
    else if (at === 'empty') { lodge(); decorEnterRoom(2); }
    else if (at === 'flower') { island(); decorOpen(2); }
    else if (at === 'garden') { island(); const f = furniture.find(x => x.custom); if (f) { player.x = (f.tx + 1) * TILE; player.y = (f.ty + 1.6) * TILE; camX = player.x; camY = player.y; } }
    else if (at === 'outfit') { decor.outfit.own[LG.setOn(day) * 3] = true; decorOpen(3); }
    else if (at === 'worn') {
      decor.outfit.own = decor.outfit.own.map(() => true);
      const s = LG.setOn(day), o = LG.DATA.outfits;
      player.scarfStyle = o[s * 3].part; player.hat = o[s * 3 + 1].part; player.backPart = o[s * 3 + 2].part;
      player.x = (VOX + 13) * TILE; player.y = (VOY + 13.6) * TILE; camX = player.x; camY = player.y;
    } else if (at === 'door') { player.x = LG.LODGE_DOOR[0] * TILE; player.y = LG.LODGE_DOOR[1] * TILE; camX = player.x; camY = player.y; lastRegionId = 'north'; }
    else { island(); lodge(); decorOpen(0); }
    updateStatusHud();
  }

  // HUD Controls
  function selectTool(idx) {
    activeTool = idx; fishing = null; audio.playSfx('pop');
    document.querySelectorAll('#toolButtons .pill-btn[data-tool]').forEach(b => {
      const on = Number(b.dataset.tool) === idx;
      b.classList.toggle('active', on);
      if (typeof b.setAttribute === 'function') b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  document.querySelectorAll('#toolButtons .pill-btn[data-tool]').forEach(b => b.addEventListener('click', () => selectTool(Number(b.dataset.tool))));
  document.querySelectorAll('.chip-btn[data-emote]').forEach(b => b.addEventListener('click', () => {
    const em = b.dataset.emote;
    player.emote = { kind: em, t: 4.5 };
    audio.playSfx(`emote_${em}`);
    const pcols = { wave: '#ffe070', heart: '#fc7c94', joy: '#ffce48', music: '#68bafc', sparkle: '#c698fc' };
    if (!isIndoors) {
      spawnParticles(player.x, player.y - 34, pcols[em] || '#ffe070', 8);
      for (const v of villagers) {
        if (Math.hypot(v.x - player.x, v.y - player.y) < 130) v.emote = { kind: em, t: 4.0 };
      }
      if (Math.hypot(keeper.x - player.x, keeper.y - player.y) < 130) keeper.emote = { kind: em, t: 4.0 };
      if (Math.hypot(host.x - player.x, host.y - player.y) < 130) host.emote = { kind: em, t: 4.0 };
      if (Math.hypot(musician.x - player.x, musician.y - player.y) < 130) {
        musician.emote = { kind: em, t: 4.0 };
        musician.fx = player.x < musician.x ? -1 : 1;
      }
      if (Math.hypot(sol.x - player.x, sol.y - player.y) < 130) sol.emote = { kind: em, t: 4.0 };
    }
    // 감정표현의 보람(매력·사교)은 25초에 한 번만 반영된다.
    if (tryTimedGain('emote', B.EMOTE_COOLDOWN_SECS, B.GAIN_EMOTE)) {
      // 오늘의 할 일에 '반가운 인사'가 있을 때만 따로 알려 준다.
      const note = journalEvent(LD.TASK.EMOTE, 1);
      if (note) showToast(JOURNAL_MSG_EMOTE + note);
      saveProgress();
    }
    mp.broadcast({ type: 'emote', id: localId, emote: em });
  }));

  document.getElementById('chatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = document.getElementById('chatInput');
    const text = inp.value.trim();
    if (!text) return;
    inp.value = '';
    player.bubble = { text, t: 7 }; audio.playSfx('chat');
    addChat(player.name, text);
    mp.broadcast({ type: 'chat', id: localId, name: player.name, text });
  });

  document.getElementById('btnHouse').addEventListener('click', toggleHouse);
  document.getElementById('btnTime').addEventListener('click', () => {
    timeIdx = (timeIdx + 1) % TIMES.length; audio.playSfx('pop'); updateStatusHud();
    // 별똥별 밤에는 하늘이 그대로 밤이다: 낮이 되었다고 말하지 않는다 (섬의 빛깔은 예전처럼 바뀐다).
    showToast(advSkyLabel() ? LN.UI.timeToast : `시간대가 '${TIMES[timeIdx].label}'으로 바뀌었어요!`);
  });
  document.getElementById('btnSound').addEventListener('click', () => {
    const muted = audio.toggleMute();
    // 설정의 '모두 끄기'와 같은 스위치다: 기기에 남기고 화면을 맞춘다.
    settings.mute = muted;
    settingsSave();
    settingsApply();
    settingsRefresh();
    showToast(muted ? '배경음악과 효과음을 음소거했어요.' : '배경음악과 효과음을 켰어요!');
  });

  // Modals
  const backdrop = document.getElementById('modalBackdrop');
  function closeModals() {
    clearHeldKeys();
    const active = document.activeElement;
    if (active && backdrop && typeof backdrop.contains === 'function' && backdrop.contains(active) && typeof active.blur === 'function') {
      active.blur();
    }
    backdrop.classList.add('hidden');
    document.querySelectorAll('.modal-card').forEach(m => m.classList.add('hidden'));
  }
  function openModal(id) {
    foldCloseAll(); // 창을 열면 접어 둔 메뉴·채팅·감정표현은 닫힌다
    closeModals();
    clearHeldKeys();
    player.walkTarget = null;
    const active = document.activeElement;
    if (active && typeof active.blur === 'function') active.blur();
    backdrop.classList.remove('hidden');
    document.getElementById(id).classList.remove('hidden');
    if (id === 'modalBag') renderBagModal();
    if (id === 'modalShop') renderShopModal();
    if (id === 'modalFestival') renderFestivalModal();
    if (id === 'modalSettings') renderSettingsModal();
    if (id === 'modalGrowth') renderGrowthModal();
    if (id === 'modalProfile') renderProfileModal();
    if (id === 'modalWorldMap') renderWorldMapModal();
    if (id === 'modalQuest') renderQuestModal();
    if (id === 'modalMusic') renderMusicModal();
    if (id === 'modalJournal') renderJournalModal();
    if (id === 'modalSave') renderSaveModal();
    if (id === 'modalStory') renderStoryModal();
    if (id === 'modalMulti') { multiRefresh(); friendsRender(); }
  }

  // ---- 저장 데이터 안내 창: 읽지 못한 저장의 원본 내려받기 · 지난 정상 저장으로 되돌리기 · 이어서 하기 ----
  // saveView: 0 안내와 보관함, 1 되돌리기 확인, 2 원본 없이 이어서 하기 확인
  let saveView = 0;
  let saveFlash = null;
  function saveModalOpen() {
    const m = document.getElementById('modalSave');
    return !!m && !m.classList.contains('hidden');
  }
  /** 지금 진행 중인 내용의 요약 (되돌리기 확인 화면에 쓴다) */
  function saveCurrentSummary() { return { name: player.name, day: growth.day, bells }; }
  /** 왼쪽 위의 저장 안내 단추: 확인하지 않은 안내가 있거나 저장이 멈춰 있을 때만 보인다. */
  function updateSavePill() {
    const pill = document.getElementById('saveBanner');
    if (!pill) return;
    pill.classList.toggle('hidden', !(saveNotice || saveHold));
    pill.classList.toggle('hold', saveHold);
    pill.textContent = saveHold ? LS.UI.pillHold : LS.UI.pill;
  }
  function saveKeptList() { return saveStore ? LS.listKept(saveStore) : []; }
  function renderSaveModal() {
    const body = document.getElementById('saveBody');
    if (!body) return;
    const U = LS.UI;
    const flash = saveFlash ? `<div class="quest-flash ${saveFlash.good ? 'good' : 'bad'}">${esc(saveFlash.text)}</div>` : '';
    const active = saveNotice || saveHold;
    if (saveView === 1 && active && saveInfo.good) {
      body.innerHTML = flash + '<div class="save-box">'
        + `<h3>${esc(U.restoreTitle)}</h3>`
        + `<p>${esc(LS.restoreNote(saveInfo, saveCurrentSummary()))}</p>`
        + '<div class="save-actions">'
        + `<button class="pill-btn save-go" data-save="restoreGo">${esc(U.restoreGo)}</button>`
        + `<button class="pill-btn" data-save="back">${esc(U.back)}</button>`
        + '</div></div>';
      return;
    }
    if (saveView === 2 && saveHold) {
      body.innerHTML = flash + '<div class="save-box">'
        + `<h3>${esc(U.overwriteTitle)}</h3>`
        + `<p>${esc(U.overwriteNote)}</p>`
        + '<div class="save-actions">'
        + `<button class="pill-btn" data-save="download">${esc(U.downloadBtn)}</button>`
        + `<button class="pill-btn save-go" data-save="overwriteGo">${esc(U.overwriteGo)}</button>`
        + `<button class="pill-btn" data-save="back">${esc(U.back)}</button>`
        + '</div></div>';
      return;
    }
    if (saveView === 4 && saveImport) {
      // 가져오기 확인: 지금의 저장과 가져올 저장을 나란히 보여 준다. 가져온 글은 모두 글자로만 넣는다 (esc).
      const cur = saveCurrentData();
      const now = LS.detail(cur, Date.now()), inc = LS.detail(saveImport.data, saveImport.at);
      body.innerHTML = flash + '<div class="save-box">'
        + `<h3>${esc(U.importTitle)}</h3>`
        + '<table class="save-compare"><thead><tr><th></th>'
        + `<th>${esc(U.importNow)}</th><th>${esc(U.importNew)}</th></tr></thead><tbody>`
        + now.map((r, i) => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td><td>${esc(inc[i][1])}</td></tr>`).join('')
        + '</tbody></table>'
        + `<p class="save-warn">${esc(U.importWarn)}</p>`
        + '<div class="save-actions">'
        + `<button class="pill-btn save-go" data-save="importGo">${esc(U.importGo)}</button>`
        + `<button class="pill-btn" data-save="importCancel">${esc(U.importCancel)}</button>`
        + '</div></div>';
      return;
    }
    if (saveView === 5) {
      body.innerHTML = flash + '<div class="save-box">'
        + `<h3>${esc(U.homeHead)}</h3>`
        + `<p>${esc(U.homeLine)}</p>`
        + U.homeMore.map(l => `<p>${esc(l)}</p>`).join('')
        + '<div class="save-actions">'
        + `<button class="pill-btn accent" data-save="move">${esc(U.homeOpen)}</button>`
        + `<button class="pill-btn" data-save="homeClose">${esc(U.homeClose)}</button>`
        + '</div></div>';
      return;
    }
    if (saveView === 3) {
      const persist = savePersist === true ? U.persistYes : savePersist === false ? U.persistNo : U.persistUnknown;
      const keepText = (() => { const t = document.getElementById('saveImportText'); return t ? t.value : ''; })();
      body.innerHTML = flash
        + `<div class="save-box"><h3>${esc(U.exportHead)}</h3><p>${esc(U.exportNote)}</p>`
        + '<div class="save-actions">'
        + `<button class="pill-btn accent" data-save="exportFile">${esc(U.exportFile)}</button>`
        + `<button class="pill-btn" data-save="exportCopy">${esc(U.exportCopy)}</button>`
        + '</div></div>'
        + `<div class="save-box"><h3>${esc(U.importHead)}</h3><p>${esc(U.importNote)}</p>`
        + `<textarea id="saveImportText" class="save-paste" rows="3" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="${esc(U.importPlaceholder)}"></textarea>`
        + '<div class="save-actions">'
        + `<button class="pill-btn" data-save="importFile">${esc(U.importFile)}</button>`
        + `<button class="pill-btn" data-save="importPaste">${esc(U.importPaste)}</button>`
        + '</div></div>'
        + `<div class="save-box"><h3>${esc(U.persistHead)}</h3><p>${esc(persist)}</p>`
        + (saveHomeCase() ? `<p>${esc(U.homeLine)}</p><div class="save-actions"><button class="pill-btn" data-save="home">${esc(U.homeBtn)}</button></div>` : '')
        + '</div>';
      const t = document.getElementById('saveImportText');
      if (t && keepText) t.value = keepText;
      return;
    }
    saveView = 0;
    let html = flash;
    if (active) {
      const n = LS.notice(saveInfo);
      html += `<div class="save-box${saveHold ? ' hold' : ''}">`
        + `<h3>${esc(n.head)}</h3>`
        + n.lines.map(l => `<p>${esc(l)}</p>`).join('')
        + (n.warn ? `<p class="save-warn">${esc(n.warn)}</p>` : '')
        + (n.good ? `<p class="save-good">${esc(n.good)}</p>` : '')
        + '<div class="save-actions">'
        + (saveHold
          ? `<button class="pill-btn accent" data-save="download">${esc(U.downloadBtn)}</button>`
            + `<button class="pill-btn" data-save="copy">${esc(U.copyBtn)}</button>`
          : '')
        + (saveInfo.good ? `<button class="pill-btn" data-save="restore">${esc(U.restoreBtn)}</button>` : '')
        + (saveHold
          ? `<button class="pill-btn" data-save="overwrite">${esc(U.overwriteBtn)}</button>`
          : `<button class="pill-btn accent" data-save="continue">${esc(n.whole && !saveInfo.earlier ? U.newBtn : U.continueBtn)}</button>`)
        + '</div></div>';
    }
    const list = saveKeptList();
    html += `<h3 class="save-head">${esc(U.archiveHead)}</h3>`;
    if (list.length) {
      html += `<div class="small-note">${esc(U.archiveNote)}</div><ul class="save-list">`
        + list.slice().reverse().map(e => '<li>'
          + `<span>${esc(LS.entryLine(e))}</span>`
          + `<button class="pill-btn small" data-save="entry" data-id="${e.id}">${esc(U.archiveBtn)}</button>`
          + `<button class="pill-btn small" data-save="entryCopy" data-id="${e.id}">${esc(U.copyBtn)}</button>`
          + '</li>').join('')
        + '</ul>';
    } else {
      html += `<div class="small-note">${esc(U.archiveEmpty)}</div>`;
    }
    body.innerHTML = html;
  }
  function saveTell(text, good) {
    saveFlash = { text, good };
    if (saveModalOpen()) renderSaveModal(); else showToast(text, 5200);
  }
  /** 원본 글을 파일로 내려받는다. */
  function saveDownload(text, at, name, okText, failText) {
    try {
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name || LS.fileName(at);
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) { /* 이미 치워졌다 */ } }, 5000);
      saveTell(okText || LS.UI.downloaded, true);
      return true;
    } catch (_) {
      saveTell(failText || LS.UI.downloadFail, false);
      return false;
    }
  }
  /** 원본 글을 클립보드에 복사한다. */
  function saveCopy(text, okText, failText) {
    const ok = okText || LS.UI.copied, fail = failText || LS.UI.copyFail;
    try {
      navigator.clipboard.writeText(text).then(() => saveTell(ok, true), () => saveTell(fail, false));
    } catch (_) { saveTell(fail, false); }
  }
  // ---- 저장 내보내기 · 가져오기 (프로필 창의 '저장 내보내기 · 가져오기') ----
  // saveView 3 내보내기·가져오기, 4 가져오기 확인, 5 홈 화면에 추가 안내
  let saveImport = null;  // 살펴본 가져올 저장: { text, data, at }
  let savePersist = null; // 브라우저가 저장을 오래 지켜 주기로 했는가 (모르면 null)
  const SAVE_DEVICE_KEY = 'leaf_island_device'; // 이 기기에서만 쓰는 표시 (저장과 따로: 가져오기·내보내기에 실리지 않는다)
  function saveDeviceRead() {
    try { const v = JSON.parse((saveStore && saveStore.getItem(SAVE_DEVICE_KEY)) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (_) { return {}; }
  }
  function saveDeviceMark(key) {
    try { const d = saveDeviceRead(); d[key] = 1; saveStore.setItem(SAVE_DEVICE_KEY, JSON.stringify(d)); } catch (_) { /* 적지 못해도 게임에는 지장이 없다 */ }
  }
  /** 지금의 저장 글: 방금까지 한 일을 먼저 저장하고 저장 자리에서 읽는다 (없으면 null). */
  function saveCurrentText() {
    saveProgress();
    try { const t = saveStore ? saveStore.getItem(LS.KEY) : null; return typeof t === 'string' ? t : null; } catch (_) { return null; }
  }
  function saveCurrentData() {
    try { return JSON.parse(saveCurrentText() || 'null') || { name: player.name, bells, growth, album }; } catch (_) { return { name: player.name, bells, growth, album }; }
  }
  /** 가져올 글을 살펴보고, 괜찮으면 확인 화면으로 간다. 이 단계에서는 아무것도 바뀌지 않는다. */
  function saveImportCheck(input) {
    saveFlash = null;
    saveImport = null;
    if (saveHold) { saveTell(LS.UI.importBusy, false); return false; }
    const r = LS.inspect(input, window.LEAF_BUILD);
    if (r.ok && r.text === saveCurrentText()) { r.ok = false; r.msg = LS.IMPORT_WHY.same; }
    if (!r.ok) { saveView = 3; saveTell(r.msg, false); return false; }
    saveImport = { text: r.text, data: JSON.parse(r.text), at: r.at };
    saveView = 4;
    if (!saveModalOpen()) openModal('modalSave'); else renderSaveModal();
    return true;
  }
  /** 고른 파일을 읽어 살펴본다. */
  function saveImportFile(file) {
    if (!file) return;
    if (typeof file.size === 'number' && file.size > LS.INPUT_MAX * 4) { saveView = 3; saveTell(LS.IMPORT_WHY.big, false); return; }
    try {
      const reader = new FileReader();
      reader.onload = () => saveImportCheck(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => { saveView = 3; saveTell(LS.UI.importReadFail, false); };
      reader.readAsText(file);
    } catch (_) { saveView = 3; saveTell(LS.UI.importReadFail, false); }
  }
  /** iPhone · iPad 의 Safari 로 보고 있고, 홈 화면 앱은 아닌가 (그때만 홈 화면 안내를 보여 준다) */
  function saveHomeCase() {
    try {
      const nav = window.navigator || {};
      const ua = String(nav.userAgent || '');
      const ios = /iPad|iPhone|iPod/.test(ua) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
      const standalone = nav.standalone === true || (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches);
      return ios && !standalone;
    } catch (_) { return false; }
  }
  /** 프로필 창의 '저장 내보내기 · 가져오기' */
  function saveOpenMove() {
    saveView = 3;
    saveFlash = null;
    saveImport = null;
    openModal('modalSave');
  }
  /**
   * 켰을 때 한 번: 브라우저에 저장을 오래 지켜 달라고 청하고(이 기기에서 한 번만), iPhone · iPad 의 Safari 에는 홈 화면 안내를 한 번 보여 준다.
   * 홈 화면 안내는 이어서 하는 섬에서만 (새 섬에는 아직 잃을 것이 없다), 다른 안내 창이 없을 때만 뜬다.
   */
  function saveDeviceStart() {
    const dev = saveDeviceRead();
    try {
      const st = window.navigator && window.navigator.storage;
      if (st && typeof st.persisted === 'function') {
        st.persisted().then((yes) => {
          savePersist = !!yes;
          if (yes || dev.persist || !saved || typeof st.persist !== 'function') return;
          saveDeviceMark('persist'); // 받아 주지 않아도 다시 조르지 않는다
          st.persist().then((ok) => { savePersist = !!ok; }, () => {});
        }, () => {});
      }
    } catch (_) { /* 알 수 없으면 '알 수 없음'으로 둔다 */ }
    if (saved && !dev.home && saveHomeCase() && !saveNotice && !saveHold && !saveDisabled) {
      saveDeviceMark('home');
      saveView = 5;
      saveFlash = null;
      openModal('modalSave');
      return true;
    }
    return false;
  }
  /** 이번에 읽지 못한 원본의 글: 저장이 멈춰 있으면 아직 그대로인 저장 그 자체, 아니면 보관함의 가장 최근 것 */
  function saveOriginal() {
    if (saveHold && saveInfo.raw !== null) return { text: saveInfo.raw, at: Date.now() };
    const list = saveKeptList();
    const e = list[list.length - 1];
    return e ? { text: LS.exportText(saveStore, e.id), at: e.at } : null;
  }
  function saveAction(what, id) {
    saveFlash = null;
    audio.playSfx('pop');
    if (what === 'download' || what === 'copy') {
      const o = saveOriginal();
      if (!o || o.text === null) { saveTell(LS.UI.downloadFail, false); return; }
      if (what === 'download') saveDownload(o.text, o.at); else saveCopy(o.text);
    } else if (what === 'entry' || what === 'entryCopy') {
      const e = saveKeptList().find(x => x.id === id);
      const text = e ? LS.exportText(saveStore, e.id) : null;
      if (text === null) { saveTell(LS.UI.downloadFail, false); return; }
      if (what === 'entry') saveDownload(text, e.at); else saveCopy(text);
    } else if (what === 'move') {
      saveView = 3;
      saveImport = null;
      renderSaveModal();
    } else if (what === 'home') {
      saveView = 5;
      renderSaveModal();
    } else if (what === 'homeClose') {
      closeModals();
    } else if (what === 'exportFile' || what === 'exportCopy') {
      const now = Date.now();
      const text = LS.pack(saveCurrentText(), window.LEAF_BUILD, now);
      if (text === null) { saveTell(LS.UI.exportNothing, false); return; }
      if (what === 'exportFile') saveDownload(text, now, LS.exportName(now), LS.UI.exported, LS.UI.exportFail);
      else saveCopy(text, LS.UI.exportCopied, LS.UI.exportCopyFail);
    } else if (what === 'importFile') {
      const input = document.getElementById('saveFileInput');
      if (input) { input.value = ''; input.click(); }
    } else if (what === 'importPaste') {
      const t = document.getElementById('saveImportText');
      saveImportCheck(t ? t.value : '');
    } else if (what === 'importCancel') {
      saveImport = null;
      saveView = 3;
      renderSaveModal();
    } else if (what === 'importGo') {
      // 확인 화면을 보고 있을 때만: 지금의 저장을 보관함에 남기고, 남겼을 때만 가져온 저장으로 바꾼 뒤 화면을 새로 불러온다.
      if (saveView !== 4 || !saveImport || !saveStore) return;
      if (saveHold) { saveView = 3; saveImport = null; saveTell(LS.UI.importBusy, false); return; }
      saveProgress(); // 방금까지 한 일까지 보관함에 남도록
      const r = LS.importApply(saveStore, saveImport.text, Date.now());
      if (!r.ok) {
        saveView = 3;
        saveImport = null;
        saveTell(r.why === 'same' ? LS.IMPORT_WHY.same : r.why === 'keep' ? LS.UI.importKeepFail : LS.UI.importWriteFail, false);
        return;
      }
      // 새로 불러오기 전에 지금의 내용이 가져온 저장을 다시 덮어쓰지 않게 한다.
      saveDisabled = true;
      saveImport = null;
      try { window.location.reload(); } catch (_) { /* 점검 환경에는 새로고침이 없다 */ }
    } else if (what === 'restore') {
      saveView = saveInfo.good ? 1 : 0;
      renderSaveModal();
    } else if (what === 'overwrite') {
      saveView = saveHold ? 2 : 0;
      renderSaveModal();
    } else if (what === 'back') {
      saveView = 0;
      renderSaveModal();
    } else if (what === 'continue') {
      // 확인만 한다: 지금 진행 중인 내용도, 보관한 원본도 바뀌지 않는다.
      if (saveHold) return;
      if (saveStore) LS.acknowledge(saveStore);
      saveNotice = false;
      updateSavePill();
      closeModals();
      showToast(LS.UI.continued, 5200);
    } else if (what === 'overwriteGo') {
      // 확인 화면을 보고 있을 때만: 저장을 다시 시작한다 (보관하지 못한 원본은 다음 저장에 덮어써진다).
      if (!saveHold || saveView !== 2) return;
      saveHold = false;
      saveNotice = false;
      saveView = 0;
      if (saveStore) LS.acknowledge(saveStore);
      saveProgress();
      updateSavePill();
      closeModals();
      showToast(LS.UI.overwritten, 4200);
    } else if (what === 'restoreGo') {
      // 확인 화면을 보고 있을 때만: 지난 정상 저장을 저장 자리에 옮겨 놓고 화면을 새로 불러온다.
      if (saveView !== 1 || !saveInfo.good || !saveStore) return;
      if (!LS.restoreGood(saveStore, Date.now())) { saveView = 0; saveTell(LS.UI.restoreFail, false); return; }
      // 새로 불러오기 전에 지금의 내용이 되돌린 저장을 다시 덮어쓰지 않게 한다.
      saveDisabled = true;
      saveHold = false;
      saveNotice = false;
      try { window.location.reload(); } catch (_) { /* 점검 환경에는 새로고침이 없다 */ }
    }
  }
  /** 저장 안내 창을 연다 (왼쪽 위의 저장 안내 단추, 프로필 창의 저장 보관함). */
  function saveOpenModal() {
    saveView = 0;
    saveFlash = null;
    openModal('modalSave');
  }
  {
    const body = document.getElementById('saveBody');
    if (body) {
      body.addEventListener('click', (e) => {
        const b = e.target.closest ? e.target.closest('[data-save]') : null;
        if (b) saveAction(b.dataset.save, Number(b.dataset.id));
      });
    }
    const pill = document.getElementById('saveBanner');
    if (pill) pill.addEventListener('click', (e) => { saveOpenModal(); if (e && e.currentTarget && e.currentTarget.blur) e.currentTarget.blur(); });
    const row = document.getElementById('btnSaveArchive');
    if (row) row.addEventListener('click', saveOpenModal);
    const move = document.getElementById('btnSaveMove');
    if (move) move.addEventListener('click', saveOpenMove);
    const fileInput = document.getElementById('saveFileInput');
    if (fileInput) fileInput.addEventListener('change', () => { saveImportFile(fileInput.files && fileInput.files[0]); });
  }
  document.getElementById('btnBag').addEventListener('click', () => openModal('modalBag'));
  // 위쪽 '퀘스트' 버튼과 농장 안내 줄의 '퀘스트 보기': 누른 뒤에는 초점을 풀어서,
  // 창을 Q 키로 닫고 이어서 누르는 Space 가 이 버튼을 다시 누르지 않게 한다.
  const openQuestFromButton = (e) => {
    farmOpenQuestModal();
    if (e && e.currentTarget && e.currentTarget.blur) e.currentTarget.blur();
  };
  document.getElementById('btnQuest').addEventListener('click', openQuestFromButton);
  document.getElementById('btnFarmQuest').addEventListener('click', openQuestFromButton);
  document.getElementById('questBody').addEventListener('click', (e) => {
    const b = e.target.closest ? e.target.closest('[data-quest]') : null;
    if (!b) return;
    if (b.dataset.quest === 'claim') farmClaim();
    else if (b.dataset.quest === 'order') farmDeliverOrder();
    else if (b.dataset.quest === 'visit') farmGoVisit();
    else if (b.dataset.quest === 'festival') festOpenModal();
  });
  document.getElementById('btnShop').addEventListener('click', () => openModal('modalShop'));
  // 위쪽 '축제' 버튼: 누른 뒤에는 초점을 풀어서, 창을 F 키로 닫고 이어서 누르는 Space 가 이 버튼을 다시 누르지 않게 한다.
  document.getElementById('btnFestival').addEventListener('click', (e) => {
    festOpenModal();
    if (e && e.currentTarget && e.currentTarget.blur) e.currentTarget.blur();
  });
  // 위쪽 '수첩' 버튼(마지막에 본 탭)과 박물관 안내 줄의 '도감 보기', 수첩 창 안의 탭과 버튼
  document.getElementById('btnJournal').addEventListener('click', (e) => {
    journalOpenModal();
    if (e && e.currentTarget && e.currentTarget.blur) e.currentTarget.blur();
  });
  document.getElementById('btnMuseumOpen').addEventListener('click', (e) => {
    journalOpenModal(1);
    if (e && e.currentTarget && e.currentTarget.blur) e.currentTarget.blur();
  });
  document.getElementById('modalJournal').addEventListener('click', journalClick);
  // 별똥별 밤의 소원 줄
  {
    for (const id of ['btnWish', 'btnWishTool']) {
      const wishBtn = document.getElementById(id);
      if (wishBtn) wishBtn.addEventListener('click', (e) => {
        advWish();
        if (e && e.currentTarget && e.currentTarget.blur) e.currentTarget.blur();
      });
    }
  }
  document.getElementById('festivalBody').addEventListener('click', (e) => {
    const b = e.target.closest ? e.target.closest('[data-fest]') : null;
    if (!b) return;
    if (b.dataset.fest === 'offer') festOffer();
    else if (b.dataset.fest === 'stage') festPerform();
    else if (b.dataset.fest === 'visit') festGoVisit();
  });
  // 남쪽 섬마을 음악당: 안내 줄의 '악기 연주하기', 음악당 창의 버튼, 연주 화면의 패드와 '그만하기'
  // (누른 뒤에는 초점을 풀어서, 이어서 누르는 Space 가 이 버튼을 다시 누르지 않게 한다.)
  document.getElementById('btnMusicOpen').addEventListener('click', (e) => {
    musicOpenModal();
    if (e && e.currentTarget && e.currentTarget.blur) e.currentTarget.blur();
  });
  document.getElementById('musicBody').addEventListener('click', (e) => {
    const b = e.target.closest ? e.target.closest('[data-music]') : null;
    if (!b) return;
    if (b.dataset.music === 'pick') musicSelect(Number(b.dataset.inst));
    else if (b.dataset.music === 'buy') musicBuy(Number(b.dataset.inst));
    else if (b.dataset.music === 'song') musicStart(Number(b.dataset.song));
    else if (b.dataset.music === 'free') musicStart(-1);
  });
  document.getElementById('btnMusicStop').addEventListener('click', (e) => {
    musicStop();
    if (e && e.currentTarget && e.currentTarget.blur) e.currentTarget.blur();
  });
  // 패드는 누르는 순간(손가락이 닿거나 마우스 단추를 누를 때) 바로 울려야 박자가 맞는다.
  document.getElementById('musicPads').addEventListener('pointerdown', (e) => {
    const b = e.target.closest ? e.target.closest('[data-pad]') : null;
    if (!b) return;
    if (e.preventDefault) e.preventDefault();
    musicPress(Number(b.dataset.pad));
  });
  document.getElementById('btnGrowth').addEventListener('click', () => openModal('modalGrowth'));
  document.getElementById('btnProfile').addEventListener('click', () => openModal('modalProfile'));
  document.getElementById('btnMulti').addEventListener('click', () => openModal('modalMulti'));
  document.getElementById('regionPill')?.addEventListener('click', () => openModal('modalWorldMap'));
  document.getElementById('minimapWrap')?.addEventListener('click', () => { audio.playSfx('pop'); openModal('modalWorldMap'); });

  function renderWorldMapModal() {
    const cur = regionAt(player.x, player.y);
    const list = document.getElementById('worldMapList');
    list.innerHTML = '';
    REGIONS.forEach(reg => {
      const isHere = !isIndoors && cur.id === reg.id;
      const card = document.createElement('div');
      card.className = 'region-card';
      card.style.background = reg.bg;
      card.style.borderColor = reg.fg;
      card.innerHTML = `<div class="region-card-info"><div class="region-card-title" style="color:${reg.fg}">${reg.name}${isHere ? ' (현재 위치)' : ''}</div><div class="region-card-desc">${reg.desc}</div></div>`;
      const btn = document.createElement('button');
      btn.className = 'pill-btn small' + (!isHere ? ' active' : '');
      btn.textContent = isHere ? '여기에 있음' : '빠른 이동';
      btn.onclick = () => {
        if (isIndoors) toggleHouse();
        player.x = reg.tx * TILE; player.y = reg.ty * TILE;
        camX = player.x; camY = player.y;
        player.walkTarget = null; fishing = null; lastRegionId = reg.id;
        audio.playSfx('door'); updateStatusHud(); closeModals();
        // '섬 한 바퀴'를 이 안내에 함께 적는다 (따로 적으면 그 안내가 관전·농장 안내를 덮어쓴다).
        showToast(regionTravelText(reg) + journalVisit());
      };
      card.appendChild(btn);
      list.appendChild(card);
    });
  }

  // Profile & Character Parts Modal
  const portraitCanvas = document.getElementById('portraitCanvas');
  const pCtx = portraitCanvas.getContext('2d');
  let profileTab = 0;

  /** slot 을 주면(0 머리, 1 얼굴, 2 등, 3 목도리) 아직 풀지 않은 한정 파츠를 잠긴 모습으로 보여 준다. */
  function makePicker(elId, labels, curIdx, onSelect, slot = -1) {
    const el = document.getElementById(elId);
    el.innerHTML = '';
    labels.forEach((lbl, idx) => {
      const b = document.createElement('button');
      if (slot >= 0 && journalPartLocked(slot, idx)) { journalLockButton(b, slot, idx); el.appendChild(b); return; }
      b.className = 'pill-btn small' + (curIdx === idx ? ' active' : '');
      b.textContent = lbl;
      b.onclick = () => { onSelect(idx); audio.playSfx('place'); saveProgress(); mp.broadcast(myAppearanceMsg('move')); renderProfileModal(); };
      el.appendChild(b);
    });
  }
  /** 아직 풀지 않은 한정 파츠인가 */
  function journalPartLocked(slot, idx) { return !partAllowed(slot, idx); }
  /** 잠긴 파츠 버튼: 자물쇠 표시와 얻는 곳만 보여 주고, 누르면 안내만 띄운다. */
  function journalLockButton(b, slot, idx) {
    const outfit = LG.outfitOf(slot, idx);
    const label = outfit >= 0 ? `${LG.DATA.outfits[outfit].name} · ${LG.UI.lockWhere}` : LD.lockLabel(LD.unlockFor(slot, idx));
    b.className = 'pill-btn small locked';
    b.textContent = `잠김 · ${label}`;
    b.onclick = () => { audio.playSfx('pop'); showToast(`아직 없는 꾸미기예요! (${label})`); };
  }

  function renderProfileModal() {
    const card = document.getElementById('passportCard');
    card.className = `passport-card theme-${profile.themeIdx}`;
    const [rankName] = growthRank();
    document.getElementById('passportBadge').textContent = PROF_BADGES[profile.badgeIdx] || '나뭇잎';
    document.getElementById('passportName').textContent = player.name;
    document.getElementById('passportRank').textContent = `· ${rankName}`;
    document.getElementById('passportBio').textContent = `"${profile.bio}"`;
    document.getElementById('passportHobby').textContent = `좋아하는 활동: ${profile.hobby}`;
    document.getElementById('passportStats').textContent = `나뭇잎 섬 ${growth.day}일차 · ${bells.toLocaleString()} 벨 · 트로피 ${growth.trophies.length}개`;
    // 저장 보관함: 읽지 못한 저장의 원본을 보관해 둔 적이 있을 때만 보인다.
    const archiveRow = document.getElementById('saveArchiveRow');
    if (archiveRow) {
      const kept = saveKeptList().length;
      archiveRow.classList.toggle('hidden', kept === 0);
      document.getElementById('saveArchiveText').textContent = LS.rowText(kept);
    }

    document.getElementById('tabParts').classList.toggle('active', profileTab === 0);
    document.getElementById('tabCard').classList.toggle('active', profileTab === 1);
    document.getElementById('panelParts').classList.toggle('hidden', profileTab !== 0);
    document.getElementById('panelCard').classList.toggle('hidden', profileTab !== 1);

    makePicker('pickBody', PART_BODY, player.bodyStyle, (i) => { player.bodyStyle = i; });
    makePicker('pickHat', PART_HAT, player.hat, (i) => { player.hat = i; }, 0);
    makePicker('pickFace', PART_FACE, player.facePart, (i) => { player.facePart = i; }, 1);
    makePicker('pickBack', PART_BACK, player.backPart, (i) => { player.backPart = i; }, 2);
    makePicker('pickScarf', PART_SCARF, player.scarfStyle, (i) => { player.scarfStyle = i; }, 3);

    const nInp = document.getElementById('profNameInput');
    nInp.value = player.name;
    nInp.oninput = () => { player.name = nInp.value.trim() || '나뭇잎 주민'; document.getElementById('passportName').textContent = player.name; saveProgress(); };
    const bInp = document.getElementById('profBioInput');
    bInp.value = profile.bio;
    bInp.oninput = () => { profile.bio = bInp.value; document.getElementById('passportBio').textContent = `"${profile.bio}"`; saveProgress(); };

    makePicker('pickHobby', PROF_HOBBIES, PROF_HOBBIES.indexOf(profile.hobby), (i) => { profile.hobby = PROF_HOBBIES[i]; });
    makePicker('pickTheme', PROF_THEMES, profile.themeIdx, (i) => { profile.themeIdx = i; });
    makePicker('pickBadge', PROF_BADGES, profile.badgeIdx, (i) => { profile.badgeIdx = i; });

    // Draw live animated portrait preview
    pCtx.clearRect(0, 0, portraitCanvas.width, portraitCanvas.height);
    drawCharacterWithParts(pCtx, portraitCanvas.width / 2, portraitCanvas.height - 12, player, 1.45, false);
  }

  document.getElementById('tabParts').addEventListener('click', () => { profileTab = 0; renderProfileModal(); });
  document.getElementById('tabCard').addEventListener('click', () => { profileTab = 1; renderProfileModal(); });
  document.getElementById('btnRandomLook').addEventListener('click', () => {
    player.bodyStyle = Math.floor(Math.random() * PART_BODY.length);
    // 랜덤 코디는 기본 파츠 안에서만 뽑는다 (한정 파츠는 직접 고른다).
    player.hat = Math.floor(Math.random() * LD.BASE_PARTS[0]);
    player.facePart = Math.floor(Math.random() * LD.BASE_PARTS[1]);
    player.backPart = Math.floor(Math.random() * LD.BASE_PARTS[2]);
    player.scarfStyle = Math.floor(Math.random() * LD.BASE_PARTS[3]);
    audio.playSfx('emote_sparkle');
    showToast('짜잔! 나만의 새로운 랜덤 코디 완성!');
    saveProgress(); mp.broadcast(myAppearanceMsg('move')); renderProfileModal();
  });

  // ---- 육성 창: 스케줄 · 능력 효과 · 도전 · 일기 ----
  let schedActiveSlot = -1; // -1 = idle, 0..2 = running period
  let schedSlotTimer = 0;
  let schedActivePlan = ['art', 'cafe', 'picnic'];
  let growthTab = 0; // 0 스케줄, 1 능력 효과, 2 도전, 3 일기·트로피
  let resetArmedUntil = 0;

  function schedCooldownLeftSec() { return Math.ceil(cdLeft(growth.nextScheduleAt)); }
  function contestCooldownLeftSec() { return Math.ceil(cdLeft(growth.nextContestAt)); }
  function canStartSchedule() {
    return schedActiveSlot < 0
      && growth.islandActions >= REQUIRED_ISLAND_ACTIONS
      && Date.now() >= (growth.nextScheduleAt || 0);
  }
  function canEnterContest() {
    return schedActiveSlot < 0 && Date.now() >= (growth.nextContestAt || 0) && growth.contestTickets > 0;
  }
  function activityById(id) { return ACTIVITIES.find(a => a.id === id) || ACTIVITIES[0]; }

  // 화면 글자가 실제로 바뀔 때만 DOM을 건드린다 (매 프레임 불리는 갱신용).
  function setHtml(el, html) { if (el && el._lastHtml !== html) { el._lastHtml = html; el.innerHTML = html; } }
  function setText(el, text) { if (el && el._lastText !== text) { el._lastText = text; el.textContent = text; } }
  function condChipHtml(stress) {
    const c = B.condition(stress);
    return `<span class="cond-chip" style="background:${COND_COLORS[c].bg};color:${COND_COLORS[c].fg};">컨디션 ${B.CONDITION_NAMES[c]}</span>`;
  }

  /** 육성 창이 열려 있는 동안 매 프레임 불려서 남은 시간과 버튼 상태만 고친다. */
  function updateScheduleControls() {
    const btn = document.getElementById('btnRunSchedule');
    if (!btn) return;
    const hint = document.getElementById('schedHint');
    const progWrap = document.getElementById('schedProgressWrap');
    const isRunning = schedActiveSlot >= 0;
    const cd = schedCooldownLeftSec();
    const actCnt = growth.islandActions || 0;
    const hasEnergy = actCnt >= REQUIRED_ISLAND_ACTIONS;
    const ecol = hasEnergy ? '#389e60' : '#c4762a';
    const epct = Math.min(100, (actCnt / REQUIRED_ISLAND_ACTIONS) * 100);
    setHtml(document.getElementById('schedEnergyBox'),
      `<span style="color:${ecol};font-weight:700;">일정 실행 에너지 (섬 활동): ${actCnt}/${REQUIRED_ISLAND_ACTIONS}</span><div class="bar-track" style="margin-top:3px;"><div class="bar-fill" style="width:${epct}%;background:${ecol};"></div></div>`);
    btn.disabled = !canStartSchedule();
    let btnText, hintText;
    if (isRunning) {
      const act = activityById(schedActivePlan[schedActiveSlot]);
      const p = Math.min(100, ((schedActiveSlot * SCHED_SLOT_SECS + schedSlotTimer) / (3 * SCHED_SLOT_SECS)) * 100);
      btnText = `스케줄 진행 중 (${schedActiveSlot + 1}/3교시)`;
      hintText = '하루씩 차례대로 일정을 진행하고 있어요!';
      setText(document.getElementById('schedProgressLabel'), `진행 중: ${schedActiveSlot + 1}교시 · ${act.name} 수행 중... (${schedActiveSlot + 1}/3)`);
      document.getElementById('schedProgressFill').style.width = `${p.toFixed(1)}%`;
    } else if (cd > 0 && !hasEnergy) {
      btnText = `잠금: 섬 활동 ${actCnt}/${REQUIRED_ISLAND_ACTIONS} · ${cd}초 대기`;
      hintText = '낚시·채집·농장 수확·투기장 대련·대화 등 섬 활동 3회를 하면 열려요!';
    } else if (!hasEnergy) {
      btnText = `잠금: 섬 활동 ${actCnt}/${REQUIRED_ISLAND_ACTIONS} 필요`;
      hintText = '낚시·채집·농장 수확·투기장 대련·대화 등 섬 활동 3회를 하면 열려요!';
    } else if (cd > 0) {
      btnText = `다음 일정 대기 (${cd}초)`;
      hintText = '잠시 휴식 대기 중이에요!';
    } else {
      btnText = '3일 스케줄 실행!';
      hintText = '준비 완료! 마치면 콘테스트 참가권 1장을 받아요.';
    }
    setText(btn, btnText);
    setText(hint, hintText);
    progWrap.classList.toggle('hidden', !isRunning);
    document.querySelectorAll('#schedSlots select').forEach(s => { s.disabled = isRunning; });

    // 도전 탭: 남은 대기 시간과 '도전' 버튼 상태
    const cCd = contestCooldownLeftSec();
    setText(document.getElementById('contestCdNote'), cCd > 0 ? `다음 참가까지 ${cCd}초` : '');
    const cAllowed = canEnterContest();
    document.querySelectorAll('#growthPanelChallenge [data-contest]').forEach(b => { b.disabled = !cAllowed; });
    const aCd = Math.ceil(cdLeft(growth.cd.arena));
    setText(document.getElementById('arenaCdNote'), aCd > 0 ? `숨 고르는 중 (${aCd}초)` : '');
  }

  function renderGrowthHeader() {
    const [rankName, rankDesc] = growthRank();
    document.getElementById('growthRankBox').innerHTML =
      `<strong>${growth.day}일차 · 현재 칭호: ${rankName}</strong><span class="rank-bells">보유 ${bells.toLocaleString()}벨</span><br/><span>${rankDesc}</span>`;

    document.getElementById('growthStatGrid').innerHTML = STAT_KEYS.map((k, i) => {
      const v = growth[k], g = B.grade(v), next = B.nextGradeAt(v);
      const lo = B.GRADE_MIN[g];
      const fill = next === null ? 100 : Math.max(4, ((v - lo) / (next - lo)) * 100);
      const nextTxt = next === null ? '최고 등급' : `${B.GRADE_NAMES[g + 1]}까지 ${next - v}`;
      return `<div class="stat-row" title="${B.GRADE_NAMES[g]} 등급 · ${nextTxt}"><span><b style="color:${STAT_COLORS[i]}">${STAT_NAMES[i]} ${v}</b><span class="grade-tag">${B.GRADE_NAMES[g]}</span><span class="next-note">${nextTxt}</span></span><div class="bar-track"><div class="bar-fill" style="width:${fill}%;background:${STAT_COLORS[i]};"></div></div></div>`;
    }).join('');

    const cond = B.condition(growth.stress);
    document.getElementById('growthStressBox').innerHTML =
      `<div class="stress-head"><span>스트레스: ${growth.stress}/100</span>${condChipHtml(growth.stress)}<span class="small-note">활동 성과 x${B.CONDITION_MULT[cond].toFixed(2)}</span></div><div class="bar-track" style="margin-top:3px;"><div class="bar-fill" style="width:${growth.stress}%;background:${COND_COLORS[cond].fg};"></div></div>`;
  }

  /** 이번 계획의 예상 결과 (지금 능력치 기준) */
  function renderScheduleForecast() {
    const total = [0, 0, 0, 0, 0, 0, 0];
    let totalBells = 0, cost = 0;
    for (const id of growth.plan) {
      const pv = activityPreview(activityById(id));
      pv.deltas.forEach((d, i) => { total[i] += d; });
      totalBells += pv.bells;
      if (pv.bells < 0) cost -= pv.bells;
    }
    const bellTxt = totalBells >= 0 ? `+${LG.fmtBell(totalBells)}벨` : `${LG.fmtBell(totalBells)}벨`;
    const short = cost > 0 && bells < cost;
    const el = document.getElementById('schedForecast');
    el.className = 'sched-forecast' + (short ? ' short' : '');
    el.innerHTML = `이번 계획 예상: ${bellTxt} · ${gainText(total)}`
      + (short ? `<div class="small-note">수강료·여행비로 ${LG.fmtBell(cost)}벨이 필요해요. 벨이 모자란 교시는 대신 쉬게 돼요.</div>` : '');
  }

  function renderGrowthScheduleTab() {
    const sl = document.getElementById('schedSlots');
    sl.innerHTML = '';
    const labels = ACTIVITIES.map(a => [a.id, activityLabel(a)]);
    for (let i = 0; i < 3; i++) {
      const row = document.createElement('div');
      row.className = 'sched-row';
      const lbl = document.createElement('span');
      lbl.textContent = `${i + 1}교시`;
      row.appendChild(lbl);
      const sel = document.createElement('select');
      sel.disabled = schedActiveSlot >= 0;
      labels.forEach(([id, text]) => {
        const opt = document.createElement('option');
        opt.value = id;
        opt.textContent = text;
        if (growth.plan[i] === id) opt.selected = true;
        sel.appendChild(opt);
      });
      sel.onchange = () => { growth.plan[i] = sel.value; saveProgress(); renderScheduleForecast(); };
      row.appendChild(sel);
      sl.appendChild(row);
    }
    renderScheduleForecast();
  }

  /** '능력 효과' 탭: 능력치별로 지금 받고 있는 효과를 실제 숫자로 적는다 (체력, 지성, 감성, 매력, 사교, 기품 순서). */
  function statEffectLines() {
    const g = growth;
    const rank = arenaRankNow();
    const pay = (id) => activityPreview(activityById(id)).bells;
    const lines = [
      [
        `이동 속도 +${pct(B.moveSpeedMult(g.stamina, 0) - 1)}%`,
        `투기장 전투력 ${Math.round(arenaPowerNow())} · '${rank.name}' 상대 승률 ${pct(arenaWinChanceNow())}%`,
        `밭에서 2개 수확 ${pct(FQ.doubleHarvestChance(g.stamina, g.stress, farmRank()))}% · 나무 열매 덤 ${pct(B.bonusFruitChance(g.stamina, g.stress))}%`,
        `과수원 알바 급여 ${LG.fmtBell(pay('orchard'))}벨`,
      ],
      [
        `수업 성장량 +${pct(B.learnMult(g.intellect) - 1)}%`,
        `상점 판매가 +${pct(B.sellMult(g.intellect) - 1)}%`,
        `작물 상급 이상 확률 ${pct(B.cropFineChance(g.intellect, g.stress))}%`,
        '지식 퀴즈 대회의 중심 능력 · 투기장 전투력 보조',
      ],
      [
        `희귀 물고기: 강 ${pct(B.fishRareChance(0, g.artistry, g.stress))}% · 앞바다 ${pct(B.fishRareChance(1, g.artistry, g.stress))}% · 다도해 ${pct(B.fishRareChance(2, g.artistry, g.stress))}%`,
        `나비 포획률: 일반 ${pct(B.bugCatchChance(0, g.artistry, g.stress))}% · 고급 ${pct(B.bugCatchChance(1, g.artistry, g.stress))}% · 희귀 ${pct(B.bugCatchChance(2, g.artistry, g.stress))}%`,
        `물 줄 때 꽃다발 확률 ${pct(B.bouquetChance(g.artistry, g.stress))}%`,
        `꽃집 알바 급여 ${LG.fmtBell(pay('flower'))}벨`,
      ],
      [
        `주민 선물 확률 ${pct(B.giftChance(g.charm, 0))}% · 선물 ${LG.fmtBell(B.giftBells(g.charm, 0))}벨부터`,
        `돌발 이벤트 벨 보상 ${LG.fmtBell(B.eventBells(g.charm))}벨`,
        `카페 알바 급여 ${LG.fmtBell(pay('cafe'))}벨`,
        '매력·기품 콘테스트와 예술 콩쿠르 점수에 반영',
      ],
      [
        `대화 한 번에 우정 +${B.friendshipGain(g.social)}`,
        `상점 구매 할인 ${pct(B.buyDiscount(g.social))}%`,
        `스케줄 뒤 돌발 이벤트 확률 ${pct(B.eventChance(g.social))}%`,
        `상점 알바 급여 ${LG.fmtBell(pay('shop'))}벨`,
      ],
      [
        `스트레스가 ${pct(B.stressResist(g.grace))}% 덜 쌓임`,
        `입질 판정: 강 ${B.biteWindow(0, g.grace).toFixed(1)}초 · 앞바다 ${B.biteWindow(1, g.grace).toFixed(1)}초 · 다도해 ${B.biteWindow(2, g.grace).toFixed(1)}초`,
        `설산 명상 한 번에 스트레스 -${B.meditationRelief(g.grace)}`,
        '모든 콘테스트 점수와 투기장 전투력 보조',
      ],
    ];
    // 능력치마다 어느 계절 축제 무대의 점수에 들어가는지 덧붙인다.
    // 능력치마다 섬마을 음악당의 어느 악기를 너그럽게 해 주는지도 덧붙인다.
    return lines.map((l, i) => [...l, FS.statStageLine(i), MU.statMusicLine(i, g[STAT_KEYS[i]])]);
  }

  function renderGrowthEffectsTab() {
    const cond = B.condition(growth.stress);
    const lines = statEffectLines();
    const cards = STAT_KEYS.map((k, i) => {
      const v = growth[k], g = B.grade(v), next = B.nextGradeAt(v);
      const nextTxt = next === null ? '최고 등급' : `${B.GRADE_NAMES[g + 1]}까지 ${next - v}`;
      return `<div class="effect-card" style="border-color:${STAT_COLORS[i]};">`
        + `<div class="effect-head"><strong style="color:${STAT_COLORS[i]}">${STAT_NAMES[i]} ${v}</strong><span class="grade-tag">${B.GRADE_NAMES[g]}</span><span class="small-note">${nextTxt}</span></div>`
        + lines[i].map(l => `<div class="effect-line">· ${esc(l)}</div>`).join('')
        + '</div>';
    }).join('');
    document.getElementById('growthPanelEffects').innerHTML =
      '<h3>육성으로 올린 능력치가 지금 섬 생활에 주는 효과</h3>'
      + `<p class="small-note">컨디션 '${B.CONDITION_NAMES[cond]}': 확률·전투력·콘테스트 점수에 x${B.CONDITION_MULT[cond].toFixed(2)} 적용 중 (스트레스 25 미만이면 최상 x1.10, 75 이상이면 지침 x0.75)</p>`
      + `<div class="effect-grid">${cards}</div>`;
  }

  function renderGrowthChallengeTab() {
    const mult = B.conditionMult(growth.stress);
    const cards = CONTESTS.map((c, k) => {
      const lgIdx = Math.min(growth.contestLeague[k], B.LEAGUES.length - 1);
      const lg = B.LEAGUES[lgIdx];
      const base = B.contestBaseScore(k, growth);
      const chance = B.contestWinChance(base, growth.stress, lgIdx);
      const pi = STAT_KEYS.indexOf(c.primary);
      return '<div class="challenge-card">'
        + `<div class="challenge-head"><strong>${c.name} · ${lg.name}</strong><button class="pill-btn small accent" data-contest="${k}">도전</button></div>`
        + `<div class="small-note">점수 = ${c.formula}</div>`
        + `<div>내 점수 약 ${Math.round(base * mult)} vs 라이벌 약 ${Math.round(lg.rival)} · 예상 승률 ${pct(chance)}%</div>`
        + `<div class="gold-text">우승 +${LG.fmtBell(lg.prize)}벨 · ${STAT_NAMES[pi]}+${B.CONTEST_WIN_PRIMARY} · 참가상 ${LG.fmtBell(B.contestConsolation(lg.prize))}벨</div>`
        + rivalStripHtml(k, lg.rival)
        + '</div>';
    }).join('');

    const last = B.ARENA_RANKS.length - 1;
    const rankIdx = Math.min(growth.arenaRank, last);
    const rank = B.ARENA_RANKS[rankIdx];
    const promo = rankIdx < last
      ? `<span>· 승급까지 ${growth.arenaWins}/${B.ARENA_WINS_TO_PROMOTE}승</span><div class="bar-track mini"><div class="bar-fill" style="width:${Math.min(100, (growth.arenaWins / B.ARENA_WINS_TO_PROMOTE) * 100)}%;background:#e89448;"></div></div>`
      : '<span>· 최고 랭크 도전 중</span>';

    const maxPoints = B.FRIEND_POINTS_PER_HEART * B.FRIEND_MAX_HEARTS;
    const friends = villagers.map((v, i) => {
      const pts = growth.friendship[i] || 0;
      return `<span class="friend-chip"><b>${esc(v.name)}</b><span class="hearts">${heartText(B.friendshipHearts(pts))}</span><span class="small-note">${pts}/${maxPoints}</span></span>`;
    }).join('');

    document.getElementById('growthPanelChallenge').innerHTML =
      `<div class="challenge-title"><h3>수확제 콘테스트 (리그전)</h3><span class="gold-text">참가권 ${growth.contestTickets}/${B.CONTEST_MAX_TICKETS}장</span><span class="small-note" id="contestCdNote"></span></div>`
      + '<p class="small-note">3일 스케줄을 마칠 때마다 참가권 1장. 우승하면 상금과 트로피를 받고 다음 리그로 올라가요.</p>'
      + `<div class="challenge-grid">${cards}</div>`
      + `<div class="challenge-title section"><h3>${esc(FS.UI.growthHead)}</h3><span class="gold-text">${esc(FS.cardCount(festStamps()))}</span></div>`
      + '<div class="fest-link">'
      + `<div><b>${esc(FS.growthLine(seasonIdx, festBase(), growth.stress, festSpirit()))}</b></div>`
      + `<div class="small-note">${esc(FS.tagLine(seasonIdx, festCard(), FS.TAG.GROWTH))}</div>`
      + `<div class="quest-actions"><button class="pill-btn small" data-fest-open>${esc(FS.UI.questButton)}</button></div>`
      + '</div>'
      + `<div class="challenge-title section"><h3>서쪽 사막 투기장 (랭크 ${rankIdx + 1}/${B.ARENA_RANKS.length})</h3><span class="small-note" id="arenaCdNote"></span></div>`
      + `<div>현재 상대 '${rank.name}' (전투력 ${Math.round(rank.power)}) · 승리 +${LG.fmtBell(rank.prize)}벨 · 격려금 ${LG.fmtBell(B.arenaConsolation(rank.prize))}벨</div>`
      + `<div class="arena-line"><b>내 전투력 ${Math.round(arenaPowerNow())} · 예상 승률 ${pct(arenaWinChanceNow())}%</b>${promo}</div>`
      + `<p class="small-note">전투력 = (체력 + 기품×0.35 + 지성×0.15) × 컨디션. 투기장 바닥에서 Space/E로 대련 (${B.ARENA_COOLDOWN_SECS}초 간격, 스트레스 ${B.ARENA_STRESS_LIMIT} 이상이면 불가)</p>`
      + '<div class="challenge-title section"><h3>동물 주민 우정</h3></div>'
      + `<div class="friend-row">${friends}</div>`
      + `<p class="small-note">대화 한 번에 우정 +${B.friendshipGain(growth.social)} (주민마다 ${B.TALK_COOLDOWN_SECS}초에 한 번). 하트가 늘면 매력·사교가 오르고, 5칸을 채우면 단짝 축하금 ${LG.fmtBell(B.BEST_FRIEND_BONUS)}벨!</p>`;
    // 방금 새로 그렸으니 남은 시간 글자를 다시 채우게 한다.
    updateScheduleControls();
  }

  function renderGrowthDiaryTab() {
    const trophies = growth.trophies.length
      ? `<div class="gold-text">${growth.trophies.map(esc).join(' · ')}</div>`
      : '<p class="small-note">콘테스트 우승, 투기장 챔피언 격파, 주민과 단짝 되기, 동쪽 농장 퀘스트, 계절 축제 무대로 트로피를 모아 보세요!</p>';
    const armed = Date.now() < resetArmedUntil;
    document.getElementById('growthPanelDiary').innerHTML =
      `<h3>획득 트로피 ${growth.trophies.length}개</h3>${trophies}`
      + '<h3>최근 육성 일기</h3>'
      + `<div class="diary-box">${growth.diary.slice(-14).map(l => `<div>• ${esc(l)}</div>`).join('')}</div>`
      + '<div class="reset-row">'
      + `<button class="chip-btn${armed ? ' danger' : ''}" data-reset-growth>${armed ? '정말 처음부터 다시 할까요? (한 번 더 누르면 실행)' : '처음부터 다시 육성하기'}</button>`
      + `<span class="small-note">${esc(LE.UI.resetNote)}</span>`
      + '</div>';
    const box = document.querySelector('#growthPanelDiary .diary-box');
    if (box) box.scrollTop = box.scrollHeight;
  }

  function renderGrowthModal() {
    renderGrowthHeader();
    document.querySelectorAll('#growthTabs [data-growth-tab]').forEach(b => b.classList.toggle('active', Number(b.dataset.growthTab) === growthTab));
    ['growthPanelSchedule', 'growthPanelEffects', 'growthPanelChallenge', 'growthPanelDiary'].forEach((id, i) => {
      document.getElementById(id).classList.toggle('hidden', i !== growthTab);
    });
    if (growthTab === 0) renderGrowthScheduleTab();
    else if (growthTab === 1) renderGrowthEffectsTab();
    else if (growthTab === 2) renderGrowthChallengeTab();
    else renderGrowthDiaryTab();
    updateScheduleControls();
  }
  function refreshGrowthModalIfOpen() {
    if (!document.getElementById('modalGrowth').classList.contains('hidden')) renderGrowthModal();
  }

  document.querySelectorAll('#growthTabs [data-growth-tab]').forEach(b => b.addEventListener('click', () => {
    growthTab = Number(b.dataset.growthTab) || 0;
    audio.playSfx('pop');
    renderGrowthModal();
  }));
  document.getElementById('growthPanelChallenge').addEventListener('click', (e) => {
    const f = e.target.closest ? e.target.closest('[data-fest-open]') : null;
    if (f) { festOpenModal(); return; }
    const r = e.target.closest ? e.target.closest('[data-rival-reply]') : null;
    if (r) { rivalReply(Number(r.dataset.rivalReply), Number(r.dataset.choice)); return; }
    const b = e.target.closest ? e.target.closest('[data-contest]') : null;
    if (b) enterContest(Number(b.dataset.contest));
  });
  document.getElementById('growthPanelDiary').addEventListener('click', (e) => {
    const b = e.target.closest ? e.target.closest('[data-reset-growth]') : null;
    if (!b) return;
    if (Date.now() < resetArmedUntil) { resetGrowth(); return; }
    // 실수로 지우지 않도록 두 번 눌러야 실행된다.
    resetArmedUntil = Date.now() + 5000;
    audio.playSfx('pop');
    renderGrowthDiaryTab();
  });

  /** 육성 기록만 처음으로 되돌린다 (벨·수집품·가구는 그대로). */
  function resetGrowth() {
    resetGrowthState(false);
    showToast('육성 기록을 처음부터 다시 시작했어요! (벨·수집품·가구·악기·수첩은 그대로예요)');
  }
  /**
   * 육성 기록을 처음으로 돌리고 저장한다 (안내는 부른 쪽이 한다).
   * newGen = 앨범의 '새 세대 시작' (세대 번호가 오른다). 어느 쪽이든 앨범의 유산이 시작 능력치에 더해진다.
   */
  function resetGrowthState(newGen) {
    // 벨로 산 악기는 가구처럼 그대로 둔다 (숙련도·최고 기록은 육성 기록이라 처음으로).
    const keepInstruments = growth.music.owned.slice();
    if (newGen) album.gen = LE.nextGen(album.gen);
    growth = defaultGrowth();
    growth.music.owned = growth.music.owned.map((o, i) => o || keepInstruments[i] === true);
    // 앨범의 유산을 시작 능력치에 더한다 (엔딩을 본 적 없으면 0).
    const leg = LE.legacy(album.seen);
    STAT_KEYS.forEach((k, i) => { growth[k] += leg[i]; });
    if (newGen) growth.diary[0] = LE.genDiary(album.gen, album.seen);
    else { const line = LE.legacyDiary(album.seen); if (line) pushDiary(line); }
    albumView = 0;
    rivalSay = [null, null, null, null];
    schedActiveSlot = -1;
    schedSlotTimer = 0;
    resetArmedUntil = 0;
    growthTab = 0;
    festSay = null; festFlash = null; festShow = null;
    questSay = null; questFlash = null;
    musicSay = null; musicFlash = null;
    if (musicPlay) musicEndPlay();
    musicFixInst();
    audio.playSfx('fanfare');
    saveProgress(); updateStatusHud(); refreshGrowthModalIfOpen(); refreshQuestModalIfOpen(); refreshFestivalModalIfOpen();
    refreshMusicModalIfOpen();
    // 나뭇잎 수첩(도감·기증·스탬프·오늘의 할 일)은 재산이라 그대로 둔다. 이미 채운 박물관 세트의 트로피만 다시 단다.
    journalRestoreTrophies();
    saveProgress(); refreshGrowthModalIfOpen(); refreshJournalModalIfOpen();
  }

  /** 콘테스트 참가 (종목 번호 0~3). 참가권 1장을 쓰고, 종목별 현재 리그의 라이벌과 점수를 겨룬다. */
  function enterContest(k) {
    const c = CONTESTS[k];
    if (!c) return;
    if (schedActiveSlot >= 0 || contestCooldownLeftSec() > 0) {
      showToast('스케줄 진행 중이거나 콘테스트 대기 시간이에요!');
      return;
    }
    if (growth.contestTickets <= 0) {
      showToast('콘테스트 참가권이 없어요! 3일 스케줄을 마치면 1장을 받아요.');
      return;
    }
    growth.contestTickets--;
    growth.nextContestAt = Date.now() + CONTEST_COOLDOWN_MS;
    const lgIdx = Math.min(growth.contestLeague[k], B.LEAGUES.length - 1);
    const lg = B.LEAGUES[lgIdx];
    const base = B.contestBaseScore(k, growth);
    const score = B.contestPlayerScore(base, growth.stress, Math.random());
    const rival = B.contestRivalScore(lgIdx, Math.random());
    const pi = STAT_KEYS.indexOf(c.primary);
    growth.day++;
    let msg;
    if (score >= rival) {
      bells += lg.prize;
      addStat(pi, B.CONTEST_WIN_PRIMARY);
      applyGain(B.GAIN_CONTEST_WIN);
      addTrophy(`${c.name} ${lg.name} 우승`);
      storyEvent(LT.EV.CONTEST);
      if (lgIdx + 1 < B.LEAGUES.length) {
        growth.contestLeague[k] = lgIdx + 1;
        msg = `축하합니다! '${c.name}' ${lg.name} 우승! (내 점수 ${score} vs 라이벌 ${rival}) 상금 +${LG.fmtBell(lg.prize)}벨 & 트로피 — 다음은 ${B.LEAGUES[lgIdx + 1].name} 도전!`;
      } else {
        msg = `축하합니다! '${c.name}' ${lg.name} 우승! (내 점수 ${score} vs 라이벌 ${rival}) 상금 +${LG.fmtBell(lg.prize)}벨 — 최고 리그의 왕좌를 지켰어요!`;
      }
      pushDiary(msg);
      addChat('콘테스트', msg, true);
      launchFireworks();
      audio.playSfx('fanfare');
    } else {
      const consolation = B.contestConsolation(lg.prize);
      bells += consolation;
      addStat(pi, B.CONTEST_LOSE_PRIMARY);
      addGrowth(0, 0, 0, 0, 0, 0, B.stressGain(B.CONTEST_LOSE_STRESS, growth.grace));
      msg = `'${c.name}' ${lg.name} 아쉽게 준우승! (내 점수 ${score} vs 라이벌 ${rival}) 참가상 +${LG.fmtBell(consolation)}벨 — ${STAT_NAMES[pi]}을(를) 더 키워 다시 도전해 보세요!`;
      pushDiary(msg);
      addChat('콘테스트', msg, true);
      audio.playSfx('pop');
    }
    // 그 종목의 라이벌과의 인연에 적는다 (승패·상금은 위에서 이미 정해졌다).
    const rivalNote = rivalAfterContest(k, score >= rival);
    showToast(msg + festRecord(FS.EV.CONTEST, 1) + journalEvent(LD.TASK.CONTEST, 1) + rivalNote);
    saveProgress(); updateStatusHud(); refreshGrowthModalIfOpen();
  }

  function startSchedule() {
    if (!canStartSchedule()) {
      if (schedActiveSlot >= 0) return showToast('이미 3일 스케줄이 진행 중이에요!');
      if (growth.islandActions < REQUIRED_ISLAND_ACTIONS) {
        return showToast(`섬 활동 ${growth.islandActions}/${REQUIRED_ISLAND_ACTIONS} 완료 후 다음 스케줄을 실행할 수 있어요!`);
      }
      return showToast(`잠시 휴식 중이에요! ${schedCooldownLeftSec()}초 뒤에 실행할 수 있어요.`);
    }
    // Consume energy & persist cooldown IMMEDIATELY so refresh/double-click can never bypass it!
    growth.islandActions = 0;
    growth.nextScheduleAt = Date.now() + Math.ceil(SCHED_SLOT_SECS * 3 * 1000) + SCHED_COOLDOWN_MS;
    storyGuide(5);
    schedActivePlan = [...growth.plan];
    schedActiveSlot = 0;
    schedSlotTimer = 0;
    saveProgress();
    audio.playSfx('pop');
    showToast('3일 육성 스케줄을 시작했어요! 1교시부터 차례로 진행됩니다!');
    updateScheduleControls();
  }
  document.getElementById('btnRunSchedule').addEventListener('click', startSchedule);

  /** 한 교시를 실제로 수행하고 일기에 적을 문장을 돌려준다. 효과는 그 순간의 능력치로 계산한다. */
  function resolveScheduleSlot(i) {
    const act = activityById(schedActivePlan[i]);
    growth.day++;
    const pv = activityPreview(act);
    if (pv.bells < 0 && bells < -pv.bells) {
      addGrowth(1, 0, 0, 0, 1, 0, -10);
      return `${growth.day}일차 [${i + 1}교시] ${act.name} — 벨이 부족해(${LG.fmtBell(-pv.bells)}벨 필요) 대신 광장에서 쉬었어요 (스트레스 -10)`;
    }
    if (growth.stress >= 85 && act.kind !== 'rest') {
      addGrowth(0, 0, 0, 0, 0, 0, 4);
      return `${growth.day}일차 [${i + 1}교시] 피로가 쌓여 ${act.name}에 집중하지 못했어요! 휴식이 필요해요!`;
    }
    bells = Math.max(0, bells + pv.bells);
    applyGain(pv.deltas);
    // 끝까지 마친 수업·아르바이트만 그 주 능력치의 수업 횟수·아르바이트 횟수에 적는다 (쉬었거나 집중하지 못한 교시는 세지 않는다).
    LE.countAct(growth.acts, STAT_KEYS.indexOf(act.key), act.kind === 'job');
    const tierTxt = pv.tier !== null ? ` ${B.CLASS_TIER_NAMES[pv.tier]}` : '';
    return `${growth.day}일차 [${i + 1}교시] ${act.name}${tierTxt} 완료! (${previewSummary(pv)})`;
  }

  /** 3일 스케줄을 마친 뒤의 돌발 주민 이벤트 하나를 적용하고 그 문장을 돌려준다. */
  function rollScheduleEvent() {
    switch (Math.floor(Math.random() * 5)) {
      case 0:
        addGrowth(0, 5, 0, 0, 2, 3, -4);
        return '돌발 이벤트! 밤토리가 희귀한 별자리 책을 선물해 주었어요! (지성+5, 기품+3)';
      case 1:
        addGrowth(2, 0, 0, 3, 4, 0, -10);
        return '돌발 이벤트! 복실이가 따뜻한 도토리 쿠키를 나눠 주었어요! (사교+4, 스트레스-10)';
      case 2: {
        // 매력이 높을수록 더 값진 조개를 선물받는다 (180 ~ 360벨)
        const gift = B.eventBells(growth.charm);
        bells += gift;
        addGrowth(0, 0, 4, 3, 0, 0, -5);
        return `돌발 이벤트! 모찌와 강가에서 반짝이는 황금 조개를 발견했어요! (+${LG.fmtBell(gift)}벨, 감성+4)`;
      }
      case 3:
        addGrowth(0, 0, 5, 5, 2, 2, -8);
        return '돌발 이벤트! 두부와 꽃밭에서 즉흥 미니 연주회를 열었어요! (감성+5, 매력+5)';
      default:
        addGrowth(4, 2, 2, 2, 2, 2, -6);
        return '돌발 이벤트! 섬에 행운의 무지개가 떠서 모두 기운이 솟았어요! (전 능력치 상승!)';
    }
  }

  function tickGrowthSchedule(dt) {
    if (schedActiveSlot >= 0) {
      schedSlotTimer += dt;
      if (schedSlotTimer >= SCHED_SLOT_SECS) {
        schedSlotTimer = 0;
        const i = schedActiveSlot;
        let log = resolveScheduleSlot(i);
        pushDiary(log);

        if (i < 2) {
          schedActiveSlot = i + 1;
          audio.playSfx('pop');
          showToast(log);
        } else {
          // 3교시까지 마쳤다: 콘테스트 참가권 1장, 돌발 주민 이벤트 판정, 다음 스케줄 대기 시작
          schedActiveSlot = -1;
          growth.nextScheduleAt = Date.now() + SCHED_COOLDOWN_MS;
          growth.contestTickets = Math.min(B.CONTEST_MAX_TICKETS, growth.contestTickets + 1);
          // 사교가 높을수록 주민들이 더 자주 찾아온다 (40% ~ 85%)
          const hadEvent = Math.random() < B.eventChance(growth.social);
          if (hadEvent) {
            log = rollScheduleEvent();
            pushDiary(log);
          }
          audio.playSfx(hadEvent ? 'fanfare' : 'coin');
          player.emote = { kind: hadEvent ? 'sparkle' : 'joy', t: 4 };
          addChat('육성', log, true);
          showToast(log + festRecord(FS.EV.SCHEDULE, 1) + journalEvent(LD.TASK.SCHEDULE, 1));
        }
        saveProgress(); updateStatusHud();
        refreshGrowthModalIfOpen();
      }
    }
    if (!document.getElementById('modalGrowth').classList.contains('hidden')) {
      updateScheduleControls();
    }
  }
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeModals));
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModals(); });

  document.getElementById('btnLaunchFirework').addEventListener('click', festFireworkButton);

  /** 가방 줄 끝의 시세 표시 (오늘 덤이 붙는 물건에만) */
  function bagMarketTag(name) { const t = LF.bagTag(friends, friendsDay(), name); return t ? ` <b class="market-tag">${esc(t)}</b>` : ''; }
  function renderBagModal() {
    const list = document.getElementById('bagList');
    // 판매가는 지성(흥정)이 높을수록 오른다.
    const sellPct = pct(B.sellMult(growth.intellect) - 1);
    list.innerHTML = inventory.length === 0
      ? '<div class="item-row">가방이 비어 있어요. 나무를 흔들거나 강가에서 낚시해 보세요!</div>'
      : inventory.map(i => `<div class="item-row"><strong>${esc(i.name)} x${i.count}</strong><span>${bagOldPriced(i) ? '예전 값 그대로 · ' : ''}개당 ${LG.fmtBell(B.sellPrice(i.price, growth.intellect))} 벨${bagMarketTag(i.name)}</span></div>`).join('')
        + (sellPct > 0 ? `<div class="small-note">지성 흥정으로 판매가 +${sellPct}% 적용 중</div>` : '');
    const fp = document.getElementById('flowerPicker'); fp.innerHTML = '';
    FLOWERS.forEach((f, no) => {
      // 교배한 꽃은 꽃 주머니에 있는 것만 보여 준다.
      const stock = f.hybrid ? decor.flower.stock[no - LG.BASE_FLOWERS] : -1;
      if (f.hybrid && stock <= 0 && selectedFlower !== f.id) return;
      const btn = document.createElement('button');
      btn.className = 'pill-btn small' + (selectedFlower === f.id ? ' active' : '');
      btn.textContent = f.hybrid ? `${f.name}(${stock})` : f.name;
      btn.onclick = () => { selectedFlower = f.id; selectTool(4); renderBagModal(); };
      fp.appendChild(btn);
    });
    const fnp = document.getElementById('furnPicker'); fnp.innerHTML = '';
    FURNITURE_TYPES.forEach(f => {
      // 한정 가구는 가진 것만 보여 준다.
      if (f.limited && !(ownedFurn[f.id] > 0) && selectedFurn !== f.id) return;
      const btn = document.createElement('button');
      btn.className = 'pill-btn small' + (selectedFurn === f.id ? ' active' : '');
      btn.textContent = `${f.name} (${ownedFurn[f.id] || 0})`;
      btn.onclick = () => { selectedFurn = f.id; selectTool(5); renderBagModal(); };
      fnp.appendChild(btn);
    });
  }

  function renderShopModal() {
    // 지성이 높을수록 비싸게 팔고(흥정), 사교가 높을수록 싸게 산다(단골 할인).
    // '박물관에 줄 것 남기기'가 켜져 있으면, 도감에 적혔지만 아직 기증하지 않은 수집품은 하나씩 남기고 판다.
    const keepNew = journal.collection.keepNew;
    const keep = bagSellKeep(keepNew);
    const baseTotal = inventory.reduce((s, i, k) => s + (i.count - keep[k]) * i.price, 0);
    const total = inventory.reduce((s, i, k) => s + (i.count - keep[k]) * B.sellPrice(i.price, growth.intellect), 0);
    const keepChk = document.getElementById('chkKeepNew');
    if (keepChk) {
      keepChk.checked = keepNew;
      keepChk.onchange = () => { journal.collection.keepNew = !!keepChk.checked; audio.playSfx('pop'); saveProgress(); renderShopModal(); };
      const keepLabel = document.getElementById('keepNewLabel');
      if (keepLabel) { keepLabel.textContent = LC.UI.keepNew; keepLabel.title = LC.UI.keepNewInfo; }
    }
    document.getElementById('shopBells').textContent = `보유 벨: ${bells.toLocaleString()} 벨`;
    const perks = document.getElementById('shopPerks');
    if (perks) perks.textContent = `지성 흥정: 판매가 +${pct(B.sellMult(growth.intellect) - 1)}% · 사교 단골 할인: 구매가 -${pct(B.buyDiscount(growth.social))}%`;
    // 특산물 시세: 오늘 찾는 물건과 우리 섬(친구 섬) 특산물에는 덤이 붙는다. 값이 내리는 일은 없다.
    friendsSync();
    const market = document.getElementById('shopMarket');
    if (market) market.innerHTML = friendsMarketHtml();
    const bonus = LF.quote(friends, friendsDay(), friendsRows(keep)).bonus;
    const sellBtn = document.getElementById('btnSellAll');
    sellBtn.textContent = `수집품 모두 팔기 (+${LG.fmtBell(total + bonus)} 벨)` + (bonus > 0 ? ` · ${LF.UI.bonusSell} +${LG.fmtBell(bonus)}${LF.UI.bell}` : '');
    sellBtn.disabled = total === 0;
    sellBtn.onclick = () => {
      if (total <= 0) return;
      const kept = inventory.map((i, k) => ({ ...i, count: keep[k] })).filter(i => i.count > 0);
      // 팔기 직전에 다시 센다: 다른 탭이 오늘의 덤을 이미 받았으면 그만큼 줄어든다.
      friendsSync();
      const got = LF.sell(friends, friendsDay(), friendsRows(keep)).bonus;
      bells += total + got; inventory = kept; audio.playSfx('coin');
      storyGuide(3);
      const note = LC.keptNote(kept.length) + journalEvent(LD.TASK.SELL, total);
      saveProgress(); updateStatusHud(); renderShopModal();
      const haggle = total - baseTotal;
      showToast((haggle > 0 ? `수집품을 팔아 ${LG.fmtBell(total + got)} 벨을 얻었어요! (지성 흥정 +${LG.fmtBell(haggle)}벨)` : `수집품을 팔아 ${LG.fmtBell(total + got)} 벨을 얻었어요!`) + (got > 0 ? ` (${LF.UI.bonusSell} +${LG.fmtBell(got)}${LF.UI.bell})` : '') + note);
    };

    // 한정 가구(스탬프 교환·박물관 보상)는 벨 상점에서 팔지 않는다.
    const list = document.getElementById('shopFurnList'); list.innerHTML = '';
    FURNITURE_TYPES.filter(f => !f.limited).forEach(f => {
      const cost = B.buyPrice(f.cost, growth.social);
      const row = document.createElement('div'); row.className = 'item-row';
      row.innerHTML = `<span>${f.name} (보유 ${ownedFurn[f.id] || 0}개)</span>`;
      const btn = document.createElement('button'); btn.className = 'pill-btn small'; btn.textContent = `${LG.fmtBell(cost)} 벨 구매`; btn.disabled = bells < cost;
      btn.onclick = () => {
        if (bells < cost) return;
        bells -= cost; ownedFurn[f.id] = (ownedFurn[f.id] || 0) + 1; selectedFurn = f.id; storyGuide(7);
        audio.playSfx('coin'); saveProgress(); updateStatusHud(); renderShopModal();
        showToast(`${f.name}을(를) 구매했어요!`);
      };
      row.appendChild(btn); list.appendChild(row);
    });

    const ilist = document.getElementById('shopIndoorList'); ilist.innerHTML = '';
    INDOOR_TYPES.filter(f => !f.limited).forEach(f => {
      const cost = B.buyPrice(f.cost, growth.social);
      const row = document.createElement('div'); row.className = 'item-row';
      row.innerHTML = `<span>${f.name} (보유 ${ownedIndoor[f.id] || 0}개)</span>`;
      const btn = document.createElement('button'); btn.className = 'pill-btn small'; btn.textContent = `${LG.fmtBell(cost)} 벨 구매`; btn.disabled = bells < cost;
      btn.onclick = () => {
        if (bells < cost) return;
        bells -= cost; ownedIndoor[f.id] = (ownedIndoor[f.id] || 0) + 1; indoorBrush = f.id; storyGuide(7);
        audio.playSfx('coin'); saveProgress(); updateStatusHud(); renderShopModal();
        showToast(`실내 가구 '${f.name}'을(를) 구매했어요!`);
      };
      row.appendChild(btn); ilist.appendChild(row);
    });

    const nameInp = document.getElementById('nameInput'); nameInp.value = player.name;
    nameInp.oninput = () => {
      player.name = nameInp.value.trim() || '나뭇잎 주민';
      saveProgress();
      mp.broadcast(myAppearanceMsg('hello'));
      updateStatusHud();
    };
    const openProfBtn = document.getElementById('btnShopOpenProfile');
    if (openProfBtn) openProfBtn.onclick = () => { audio.playSfx('pop'); openModal('modalProfile'); };
    const hp = document.getElementById('hatPicker'); hp.innerHTML = '';
    PART_HAT.forEach((h, idx) => {
      if (journalPartLocked(0, idx)) { const lb = document.createElement('button'); journalLockButton(lb, 0, idx); hp.appendChild(lb); return; }
      const btn = document.createElement('button'); btn.className = 'pill-btn small' + (player.hat === idx ? ' active' : ''); btn.textContent = h;
      btn.onclick = () => {
        player.hat = idx;
        audio.playSfx('place');
        saveProgress();
        mp.broadcast(myAppearanceMsg('hello'));
        renderShopModal();
      };
      hp.appendChild(btn);
    });
    const sp = document.getElementById('shirtPicker'); sp.innerHTML = '';
    PART_SCARF.forEach((s, idx) => {
      if (journalPartLocked(3, idx)) { const lb = document.createElement('button'); journalLockButton(lb, 3, idx); sp.appendChild(lb); return; }
      const btn = document.createElement('button'); btn.className = 'pill-btn small' + (player.scarfStyle === idx ? ' active' : ''); btn.textContent = s;
      btn.onclick = () => {
        player.scarfStyle = idx;
        audio.playSfx('place');
        saveProgress();
        mp.broadcast(myAppearanceMsg('hello'));
        renderShopModal();
      };
      sp.appendChild(btn);
    });
  }

  // Multiplayer Modal Controls
  let lastInviteUrl = '';
  document.getElementById('btnHostIsland').addEventListener('click', () => {
    const code = mp.hostIsland(); if (!code) return;
    audio.playSfx('fanfare');
    lastInviteUrl = `${window.location.href.split('?')[0]}?island=${code}`;
    const box = document.getElementById('inviteBox');
    box.classList.remove('hidden');
    box.innerHTML = `<strong>초대 코드:</strong> ${code}<br/><strong>공유 링크:</strong> ${lastInviteUrl}`;
    document.getElementById('btnCopyLink').classList.remove('hidden');
  });
  document.getElementById('btnCopyLink').addEventListener('click', () => {
    if (lastInviteUrl) navigator.clipboard?.writeText(lastInviteUrl).then(() => showToast('초대 링크를 클립보드에 복사했어요!'));
  });
  document.getElementById('btnJoinIsland').addEventListener('click', () => {
    const code = document.getElementById('joinCodeInput').value.trim();
    if (!code) return showToast('친구의 초대 코드를 입력해 주세요!');
    mp.joinIsland(code); closeModals();
  });
  document.getElementById('chkDemoVisitors').addEventListener('change', (e) => { settings.demo = !!e.target.checked; settingsSave(); settingsApply(); updateStatusHud(); });
  { const sb = document.getElementById('settingsBody'); if (sb) sb.addEventListener('click', settingsClick); }
  { const ob = document.getElementById('btnSettings'); if (ob) ob.addEventListener('click', openSettings); }
  // 다른 탭에서 설정을 바꾸면 이 탭도 따라간다 (계절은 다음 1초 점검에서 바뀐다).
  window.addEventListener('storage', (e) => { if (e && e.key === SETTINGS_KEY) { settings = settingsRead(); settingsApply(); settingsRefresh(); } });
  settingsApply();
  { const lb = document.getElementById('btnLeaveIsland'); if (lb) lb.addEventListener('click', leaveRoom); }
  { const fb = document.getElementById('friendsBody'); if (fb) fb.addEventListener('click', friendsClick); }
  // 화면이 가려지면(다른 앱 · 다른 탭) 자리를 비웠다고 알리고, 돌아오면 다시 인사한다.
  document.addEventListener('visibilitychange', () => {
    mp.setAway(document.hidden === true);
    if (!document.hidden && mp.role !== 'solo') mp.broadcast(myAppearanceMsg('hello'));
  });

  // Cleanly notify peers when closing/refreshing tab so online count updates immediately
  const sendLeave = () => mp.broadcast({ type: 'leave', id: localId });
  window.addEventListener('beforeunload', sendLeave);
  window.addEventListener('pagehide', sendLeave);

  // Simulation Loop
  let lastTime = performance.now(), netTimer = 0, seasonTick = 0, pruneTimer = 0;

  /** 내 자리를 알리고 끊긴 친구를 정리한다. 집 안에서도 돈다 (예전에는 집에 들어가면 소식이 끊겨 친구 화면에서 사라졌다). */
  function netTick(dt) {
    netTimer += dt;
    if (netTimer >= 0.12) {
      netTimer = 0;
      mp.broadcast(myAppearanceMsg('move'));
    }
    // 6초 동안 소식이 없는 친구는 정리한다 (1.5초마다 본다). 자리를 비운다고 알린 친구는 60초까지 둔다.
    pruneTimer += dt;
    if (pruneTimer >= 1.5) {
      pruneTimer = 0;
      const nowMs = performance.now();
      let removedAny = false;
      for (const [rid, r] of Array.from(remotes.entries())) {
        if (!r.simulated && r.lastSeen && (nowMs - r.lastSeen) > (r.away ? window.LeafMultiplayer.AWAY_MS : 6000)) {
          remotes.delete(rid);
          removedAny = true;
        }
      }
      if (removedAny) updateStatusHud();
    }
  }

  function update(dt) {
    elapsed += dt;
    tickGrowthSchedule(dt);
    arenaTick(dt);
    farmTick(dt);
    festTick(dt);
    musicTick(dt);
    journalTick(dt);
    decorTick(dt);
    friendsTick(dt);
    seasonsTick(dt);
    endingTick();
    advTick(dt);
    storyTick(dt);
    if (player.toolSwing > 0) player.toolSwing = Math.max(0, player.toolSwing - dt * 3.5);
    if (player.bubble) { player.bubble.t -= dt; if (player.bubble.t <= 0) player.bubble = null; }
    if (player.emote) { player.emote.t -= dt; if (player.emote.t <= 0) player.emote = null; }

    let mx = 0, my = 0;
    if (arena.spectating || musicLocksMove() || isModalOpen()) {
      // 관전 중·곡 연주 중·모달 열림 중에는 제자리에 서 있는다.
      player.walkTarget = null;
    } else {
      if (keys.KeyW || keys.ArrowUp) my -= 1;
      if (keys.KeyS || keys.ArrowDown) my += 1;
      if (keys.KeyA || keys.ArrowLeft) mx -= 1;
      if (keys.KeyD || keys.ArrowRight) mx += 1;
    }

    netTick(dt);

    if (isIndoors) {
      if (mx || my) {
        const len = Math.hypot(mx, my);
        player.fx = mx / len; player.fy = my / len;
        indoorX = Math.max(0.6, Math.min(ROOM_W - 0.6, indoorX + player.fx * 3.6 * dt));
        indoorY = Math.max(0.7, Math.min(ROOM_H - 0.4, indoorY + player.fy * 3.6 * dt));
        player.walk += dt * 9.5;
        if (indoorY > 7.35 && indoorX > 4.0 && indoorX < 6.0) toggleHouse();
      } else player.walk = 0;
      return;
    }

    // 체력이 높을수록 발걸음이 빨라지고(최대 +20%), 지쳤을 때는 느려진다.
    const speedMult = B.moveSpeedMult(growth.stamina, growth.stress);
    if (mx || my) {
      player.walkTarget = null; fishing = null;
      const len = Math.hypot(mx, my);
      player.fx = mx / len; player.fy = my / len;
      const nx = player.x + player.fx * 165 * speedMult * dt, ny = player.y + player.fy * 165 * speedMult * dt;
      if (!isBlocked(nx, player.y)) player.x = nx;
      if (!isBlocked(player.x, ny)) player.y = ny;
      player.walk += dt * 10;
    } else if (player.walkTarget) {
      const dx = player.walkTarget.x - player.x, dy = player.walkTarget.y - player.y, d = Math.hypot(dx, dy);
      if (d > 6) {
        player.fx = dx / d; player.fy = dy / d;
        const nx = player.x + player.fx * 155 * speedMult * dt, ny = player.y + player.fy * 155 * speedMult * dt;
        let moved = false;
        if (!isBlocked(nx, player.y)) { player.x = nx; moved = true; }
        if (!isBlocked(player.x, ny)) { player.y = ny; moved = true; }
        if (moved) player.walk += dt * 10; else player.walkTarget = null;
      } else { player.walkTarget = null; player.walk = 0; }
    } else player.walk = 0;

    if (fishing) {
      if (!fishing.biting) {
        fishing.wait -= dt;
        if (fishing.wait <= 0) {
          // 입질 판정 시간: 먼 바다일수록 짧고, 기품(침착함)이 높을수록 길다.
          fishing.biting = true; fishing.window = B.biteWindow(fishing.spot, growth.grace);
          audio.playSfx('bite');
          spawnParticles(fishing.bx, fishing.by, '#d2f5ff', 6);
          showToast('물고기가 물었어요! 지금 Space 또는 클릭!');
        }
      } else {
        fishing.window -= dt;
        if (fishing.window <= 0) { fishing = null; showToast('앗! 물고기가 미끼를 물고 도망갔어요...'); }
      }
    }

    // Seasonal festival ambient petals / leaves / snow / fireworks + Northern alpine snow
    seasonTick += dt;
    // 움직임을 줄이면 흩날리는 꽃잎 · 눈을 넷에 하나만 띄운다.
    if (seasonTick > (motionLow() ? 0.64 : 0.16)) {
      seasonTick = 0;
      particles.push({ x: (17 + Math.random() * 34) * TILE, y: (2 + Math.random() * 11) * TILE, vx: (Math.random() - 0.5) * 18, vy: 28, life: 3.3, maxLife: 3.3, color: '#f8fcff' });
      const sid = SEASONS[seasonIdx].id;
      const sx = (VOX + 5 + Math.random() * 21) * TILE, sy = (VOY + 4 + Math.random() * 13) * TILE;
      if (sid === 'spring') particles.push({ x: sx, y: sy, vx: 16, vy: 22, life: 3.2, maxLife: 3.2, color: Math.random() < 0.5 ? '#ffbace' : '#ffd6e4' });
      else if (sid === 'autumn') particles.push({ x: sx, y: sy, vx: (Math.random() - 0.3) * 28, vy: 24, life: 3.0, maxLife: 3.0, color: Math.random() < 0.5 ? '#ee7236' : '#f6ba38' });
      else if (sid === 'winter') particles.push({ x: sx, y: sy, vx: (Math.random() - 0.5) * 16, vy: 28, life: 3.4, maxLife: 3.4, color: '#f8fcff' });
      else if (sid === 'summer' && Math.random() < 0.06) {
        const pal = ['#ff7298', '#ffdc52', '#66e0ff', '#c090ff', '#80f6a8'];
        spawnFirework((VOX + 9 + Math.random() * 12) * TILE, (VOY + 7 + Math.random() * 6) * TILE, pal[Math.floor(Math.random() * pal.length)]);
        audio.playSfx('firework');
      }
    }
    for (const fw of fireworks) fw.age += dt;
    fireworks = fireworks.filter(fw => fw.age < fw.maxAge);

    const nowMs = Date.now();
    for (const tr of trees) {
      if (tr.shake > 0) tr.shake = Math.max(0, tr.shake - dt);
      // 흔든 나무의 열매는 90초 뒤에 다시 열린다.
      if (tr.kind !== 'pine' && tr.fruits === 0 && nowMs >= tr.readyAt) tr.fruits = 3;
    }
    // 물을 준 꽃은 시간이 지나면 다시 마른다.
    for (const fl of flowers) {
      if (fl.watered) { fl.dry -= dt; if (fl.dry <= 0) { fl.watered = false; fl.dry = 0; } }
    }
    for (const d of drops) {
      if (d.z > 0 || d.vz > 0) {
        d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vz -= 280 * dt;
        if (d.z <= 0) { d.z = 0; if (Math.abs(d.vz) > 35) { d.vz = -d.vz * 0.35; d.vx *= 0.45; d.vy *= 0.45; } else d.vz = d.vx = d.vy = 0; }
      }
    }
    drops = drops.filter(d => {
      if (d.z < 5 && Math.hypot(d.x - player.x, d.y - player.y) < 28) {
        const info = FRUIT_INFO[d.kind] || FRUIT_INFO.orange;
        const found = addItem(info[0], info[1]);
        audio.playSfx('pickup'); showToast(`${info[0]}을(를) 가방에 담았어요!` + found);
        return false;
      }
      return true;
    });

    for (const f of fishList) {
      f.phase += dt * 2.4; f.angle += Math.sin(f.phase * 0.5) * dt * 0.7;
      const nx = f.x + Math.cos(f.angle) * f.speed * dt, ny = f.y + Math.sin(f.angle) * f.speed * dt;
      const tile = tileAt(Math.floor(nx / TILE), Math.floor(ny / TILE));
      const ok = f.ocean ? tile === TILES.OCEAN && ny > 36 * TILE && ny < (MAP_H - 1.5) * TILE && nx > 11 * TILE && nx < 54 * TILE : tile === TILES.RIVER && ny > (VOY + 4.5) * TILE && ny < (VOY + 17.5) * TILE;
      if (ok) { f.x = nx; f.y = ny; } else f.angle += 2.2;
    }
    for (const b of butterflies) {
      if (b.hidden > 0) b.hidden = Math.max(0, b.hidden - dt);
      b.phase += dt * 2.2; b.x = b.hx + Math.cos(b.phase * 0.7) * 44; b.y = b.hy + Math.sin(b.phase * 0.9) * 30;
    }
    for (const v of villagers) {
      if (v.bubble) { v.bubble.t -= dt; if (v.bubble.t <= 0) v.bubble = null; }
      if (v.emote) { v.emote.t -= dt; if (v.emote.t <= 0) v.emote = null; }
      const dx = v.tx - v.x, dy = v.ty - v.y, d = Math.hypot(dx, dy);
      if (d > 4) {
        const fx = dx / d, fy = dy / d, step = Math.min(54 * dt, d);
        const nx = v.x + fx * step, ny = v.y + fy * step;
        const canX = !isBlocked(nx, v.y);
        const canY = !isBlocked(canX ? nx : v.x, ny);
        if (canX || canY) {
          if (canX) v.x = nx;
          if (canY) v.y = ny;
          v.fx = fx; v.fy = fy; v.walk += dt * 7.5;
        } else {
          v.tx = v.x; v.ty = v.y; v.walk = 0; v.wait = 0.8;
        }
      } else {
        v.walk = 0; v.wait -= dt;
        if (v.wait <= 0) {
          v.wait = 4 + Math.random() * 2.5;
          for (let tries = 0; tries < 14; tries++) {
            const nx = Math.max((VOX + 7) * TILE, Math.min((VOX + 24) * TILE, v.x + (Math.random() - 0.5) * 260));
            const ny = Math.max((VOY + 8.5) * TILE, Math.min((VOY + 17.5) * TILE, v.y + (Math.random() - 0.5) * 200));
            if (isPathClear(v.x, v.y, nx, ny)) {
              v.tx = nx; v.ty = ny;
              if (Math.random() < 0.3) sayAmbient(v, v.lines[Math.floor(Math.random() * v.lines.length)], 6);
              break;
            }
          }
        }
      }
    }
    for (const r of remotes.values()) {
      if (r.bubble) { r.bubble.t -= dt; if (r.bubble.t <= 0) r.bubble = null; }
      if (r.emote) { r.emote.t -= dt; if (r.emote.t <= 0) r.emote = null; }
      const dx = r.tx - r.x, dy = r.ty - r.y, d = Math.hypot(dx, dy);
      if (d > 3) {
        const sp = r.simulated ? 66 : 160;
        const fx = dx / d, fy = dy / d, step = Math.min(sp * dt, d);
        const nx = r.x + fx * step, ny = r.y + fy * step;
        if (r.simulated) {
          const canX = !isBlocked(nx, r.y);
          const canY = !isBlocked(canX ? nx : r.x, ny);
          if (canX || canY) {
            if (canX) r.x = nx;
            if (canY) r.y = ny;
            r.fx = fx; r.fy = fy; r.walk += dt * 8.5;
          } else {
            r.tx = r.x; r.ty = r.y; r.walk = 0; r.wait = 0.8;
          }
        } else {
          r.fx = fx; r.fy = fy; r.x = nx; r.y = ny; r.walk += dt * 8.5;
        }
      } else {
        r.walk = 0;
        if (r.simulated) {
          r.wait -= dt;
          if (r.wait <= 0) {
            r.wait = 4.5 + Math.random() * 2.5;
            for (let tries = 0; tries < 14; tries++) {
              const nx = Math.max((VOX + 9) * TILE, Math.min((VOX + 21) * TILE, r.x + (Math.random() - 0.5) * 260));
              const ny = Math.max((VOY + 9.5) * TILE, Math.min((VOY + 16.5) * TILE, r.y + (Math.random() - 0.5) * 200));
              if (isPathClear(r.x, r.y, nx, ny)) { r.tx = nx; r.ty = ny; break; }
            }
          }
        }
      }
    }
    bubbleTurns(dt);
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    particles = particles.filter(p => p.life > 0);
    arenaCamera(dt);
    const curReg = regionAt(player.x, player.y);
    if (curReg.id !== lastRegionId) {
      lastRegionId = curReg.id;
      updateStatusHud();
      showToast(regionArriveText(curReg) + journalVisit());
    }
  }

  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

  function render() {
    if (isIndoors) { renderIndoors(); return; }
    const W = window.innerWidth, H = window.innerHeight;
    const tod = TIMES[timeIdx], sid = SEASONS[seasonIdx].id;
    // 투기장 경기 장면과, 관전 중의 화면 흔들림
    const scene = arenaScene();
    const shake = arenaShake();
    const cx = camX + shake[0], cy = camY + shake[1], zoomNow = viewZoom;
    const arenaVisible = Math.abs(cx - ARENA_X) < W / (2 * zoomNow) + 330 && Math.abs(cy - ARENA_Y) < H / (2 * zoomNow) + 330;
    const applyCamera = () => { ctx.translate(W / 2, H / 2); ctx.scale(zoomNow, zoomNow); ctx.translate(-cx, -cy); };
    ctx.fillStyle = tod.ocean; ctx.fillRect(0, 0, W, H);
    ctx.save(); applyCamera();

    const grassPal = sid === 'autumn' ? ['#ceb25c', '#c6a854'] : sid === 'winter' ? ['#ecf4fa', '#e4eef6'] : sid === 'summer' ? ['#6ac25c', '#62ba56'] : ['#82ce70', '#7ac668'];
    const minX = Math.max(0, Math.floor((cx - W / (2 * zoomNow)) / TILE) - 1);
    const maxX = Math.min(MAP_W - 1, Math.ceil((cx + W / (2 * zoomNow)) / TILE) + 1);
    const minY = Math.max(0, Math.floor((cy - H / (2 * zoomNow)) / TILE) - 1);
    const maxY = Math.min(MAP_H - 1, Math.ceil((cy + H / (2 * zoomNow)) / TILE) + 1);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const px = x * TILE, py = y * TILE, t = map[y][x];
        const hash = ((x * 73856093) ^ (y * 19349663)) & 255;
        if (t === TILES.OCEAN) {
          if (hash % 5 === 0) {
            ctx.strokeStyle = 'rgba(255,255,255,0.38)'; ctx.lineWidth = 2;
            const wx = px + 24 + Math.sin(elapsed * 1.6 + x * 0.7) * 5;
            ctx.beginPath(); ctx.moveTo(wx - 9, py + 24); ctx.lineTo(wx + 9, py + 24); ctx.stroke();
          }
        } else if (t === TILES.SAND) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#f4e0ae' : '#f0dba8'; ctx.fillRect(px, py, TILE + 0.6, TILE + 0.6);
        } else if (t === TILES.GRASS) {
          ctx.fillStyle = grassPal[(x + y) % 2]; ctx.fillRect(px, py, TILE + 0.6, TILE + 0.6);
        } else if (t === TILES.PATH) {
          ctx.fillStyle = y <= 15 ? '#ecf4fc' : x <= 19 ? '#ecc686' : grassPal[0]; ctx.fillRect(px, py, TILE + 0.6, TILE + 0.6);
          ctx.fillStyle = y <= 15 ? '#c6ceda' : '#daba8a'; roundRect(px + 2, py + 2, TILE - 4, TILE - 4, 8); ctx.fill();
        } else if (t === TILES.PLAZA) {
          ctx.fillStyle = '#e4ceac'; ctx.fillRect(px, py, TILE + 0.6, TILE + 0.6);
          ctx.fillStyle = (x + y) % 2 === 0 ? '#eedcbe' : '#e8d4b4'; roundRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5, 6); ctx.fill();
          if (x === VOX + 13 && y === VOY + 12) { ctx.fillStyle = '#d6e8c4'; ctx.beginPath(); ctx.arc(px + 24, py + 24, 15, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#56ae62'; ctx.beginPath(); ctx.arc(px + 23, py + 23, 7.5, 0, Math.PI * 2); ctx.fill(); }
        } else if (t === TILES.RIVER) {
          ctx.fillStyle = tod.id === 'night' ? '#2c608e' : '#56bce0'; ctx.fillRect(px, py, TILE + 0.6, TILE + 0.6);
          const flow = (elapsed * 26 + x * 19) % TILE;
          ctx.strokeStyle = 'rgba(240,252,255,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px + 18, py + flow); ctx.lineTo(px + 30, py + flow); ctx.stroke();
        } else if (t === TILES.FOREST) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#529e56' : '#4a944e'; ctx.fillRect(px, py, TILE + 0.6, TILE + 0.6);
          if (hash % 3 === 0) { ctx.fillStyle = '#3a7e3e'; ctx.beginPath(); ctx.arc(px + 24, py + 24, 4.2, 0, Math.PI * 2); ctx.fill(); }
        } else if (t === TILES.FARMLAND) {
          ctx.fillStyle = '#7ac466'; ctx.fillRect(px, py, TILE + 0.6, TILE + 0.6);
          ctx.fillStyle = '#8e623e'; roundRect(px + 2, py + 2, TILE - 4, TILE - 4, 5); ctx.fill();
          const ccol = x < 57 ? (y < 28 ? '#f6ce4a' : '#ee4c6a') : (y < 28 ? '#f48630' : '#ee9a2a');
          // 수확한 밭은 새싹 -> 잎 -> 열매 순으로 다시 자란다 (다 자라야 수확할 수 있다).
          const grown = farmGrowth(x, y);
          for (let r = 0; r < 3; r++) {
            const ry = py + 10 + r * 14;
            ctx.strokeStyle = '#6c482a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px + 5, ry); ctx.lineTo(px + TILE - 5, ry); ctx.stroke();
            const sway = Math.sin(elapsed * 2.4 + x + r) * 1.4;
            for (let c = 0; c < 3; c++) {
              const bx = px + 11 + c * 13;
              if (grown >= 1) {
                ctx.fillStyle = '#52a644'; ctx.beginPath(); ctx.arc(bx + sway, ry - 2, 3.8, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = ccol; ctx.beginPath(); ctx.arc(bx + sway, ry - 4, 2.8, 0, Math.PI * 2); ctx.fill();
              } else if (grown >= 0.5) {
                ctx.fillStyle = '#60b04e'; ctx.beginPath(); ctx.arc(bx + sway * 0.6, ry - 1.5, 3, 0, Math.PI * 2); ctx.fill();
              } else {
                ctx.fillStyle = '#84cc68'; ctx.beginPath(); ctx.arc(bx, ry - 1, 1.6, 0, Math.PI * 2); ctx.fill();
              }
            }
          }
        } else if (t === TILES.DESERT) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#eec684' : '#e8bc7a'; ctx.fillRect(px, py, TILE + 0.6, TILE + 0.6);
          if (hash % 4 === 0) { ctx.strokeStyle = '#d6a866'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(px + 12, py + 26); ctx.lineTo(px + 36, py + 22); ctx.stroke(); }
          if (hash % 19 === 0) { ctx.fillStyle = '#569c4e'; roundRect(px + 20.5, py + 16, 7, 16, 3.5); ctx.fill(); roundRect(px + 15, py + 20, 5, 4, 2); ctx.fill(); roundRect(px + 28, py + 23, 5, 4, 2); ctx.fill(); }
        } else if (t === TILES.ARENA) {
          ctx.fillStyle = '#c29e72'; ctx.fillRect(px, py, TILE + 0.6, TILE + 0.6);
          ctx.fillStyle = (x + y) % 2 === 0 ? '#e0c294' : '#d4b486'; roundRect(px + 2, py + 2, TILE - 4, TILE - 4, 4); ctx.fill();
          if (x === 9 && y === 27) {
            // 투기장 한가운데의 문양: 모래빛 원판 위에 엇갈린 두 자루의 검
            const ex = px + 24, ey = py + 24;
            ctx.fillStyle = '#b08350'; ctx.beginPath(); ctx.arc(ex, ey, 18, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#e8c66e'; ctx.lineWidth = 2.2; ctx.stroke();
            ctx.strokeStyle = 'rgba(122, 84, 44, 0.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ex, ey, 14.4, 0, Math.PI * 2); ctx.stroke();
            ctx.lineCap = 'round';
            for (const sx of [1, -1]) {
              // 칼날 (왼쪽 아래 손잡이에서 오른쪽 위 칼끝으로, 다른 한 자루는 좌우 반대)
              ctx.strokeStyle = '#f6ecd0'; ctx.lineWidth = 2.4;
              ctx.beginPath(); ctx.moveTo(ex - sx * 4.5, ey + 4.5); ctx.lineTo(ex + sx * 10, ey - 10); ctx.stroke();
              // 코등이와 손잡이
              ctx.strokeStyle = '#e8c66e'; ctx.lineWidth = 2.2;
              ctx.beginPath(); ctx.moveTo(ex - sx * 8.2, ey + 1.2); ctx.lineTo(ex - sx * 1.2, ey + 8.2); ctx.stroke();
              ctx.strokeStyle = '#6e4826'; ctx.lineWidth = 2.6;
              ctx.beginPath(); ctx.moveTo(ex - sx * 5.6, ey + 5.6); ctx.lineTo(ex - sx * 9.6, ey + 9.6); ctx.stroke();
            }
            ctx.lineCap = 'butt';
          }
        } else if (t === TILES.SNOW) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#f2f8fe' : '#e8f2fa'; ctx.fillRect(px, py, TILE + 0.6, TILE + 0.6);
          if (hash % 5 === 0) { ctx.fillStyle = '#cee0f0'; ctx.beginPath(); ctx.arc(px + 24, py + 26, 3.2, 0, Math.PI * 2); ctx.fill(); }
        } else if (t === TILES.MOUNTAIN) {
          ctx.fillStyle = '#dae6f2'; ctx.fillRect(px, py, TILE + 0.6, TILE + 0.6);
          ctx.fillStyle = '#687a94'; ctx.beginPath(); ctx.moveTo(px + 24, py - 6); ctx.lineTo(px - 1, py + TILE + 1); ctx.lineTo(px + 24, py + TILE + 1); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#8496b0'; ctx.beginPath(); ctx.moveTo(px + 24, py - 6); ctx.lineTo(px + 24, py + TILE + 1); ctx.lineTo(px + TILE + 1, py + TILE + 1); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#f8fcff'; ctx.beginPath(); ctx.moveTo(px + 24, py - 6); ctx.lineTo(px + 13, py + 20); ctx.lineTo(px + 24, py + 25); ctx.lineTo(px + 35, py + 20); ctx.closePath(); ctx.fill();
        } else {
          ctx.fillStyle = '#ba8452'; ctx.fillRect(px, py, TILE + 0.6, TILE + 0.6);
        }
      }
    }

    for (const f of fishList) { ctx.fillStyle = 'rgba(18,56,78,0.48)'; ctx.beginPath(); ctx.arc(f.x, f.y, 7 * f.size, 0, Math.PI * 2); ctx.fill(); }
    for (const f of furniture) if (f.kind === 'picnic') { const px = (f.tx + 0.5) * TILE, py = (f.ty + 0.5) * TILE; if (!drawSpriteBottom('prop_picnic', px, py + 26, 58)) { ctx.fillStyle = '#fcf4ea'; roundRect(px - 33, py - 23, 66, 46, 6); ctx.fill(); } }
    for (const fl of flowers) {
      const px = (fl.tx + 0.5) * TILE, py = (fl.ty + 0.55) * TILE, meta = FLOWERS.find(k => k.id === fl.kind) || FLOWERS[0];
      for (const [ox, oy] of [[-7, 2], [7, 3], [0, -5]]) {
        ctx.strokeStyle = '#429a3e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px + ox, py + oy); ctx.lineTo(px + ox, py + oy - 7); ctx.stroke();
        ctx.fillStyle = meta.color; ctx.beginPath(); ctx.arc(px + ox, py + oy - 7, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      // 물을 머금은 꽃은 반짝이고, 마른 꽃은 반짝임이 없다 (물뿌리개로 다시 살릴 수 있다).
      if (fl.watered) {
        ctx.fillStyle = `rgba(235,252,255,${(0.25 + 0.55 * (Math.sin(elapsed * 4.5 + fl.tx) * 0.5 + 0.5)).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(px + 8, py - 10, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 투기장 바닥의 선과 싸움 자리의 은은한 빛 (타일 위, 캐릭터 아래)
    if (arenaVisible) AV.drawGround(ctx, scene);
    // 광장 옆 축제 무대의 바닥
    drawFestStageFloor();
    // 남쪽 섬마을 음악당의 무대 바닥 (화면 가까이에 있을 때만)
    const musicVisible = Math.abs(cx - MUSIC_STAGE_X) < W / (2 * zoomNow) + 260 && Math.abs(cy - MUSIC_STAGE_Y) < H / (2 * zoomNow) + 260;
    if (musicVisible) drawMusicStageFloor();

    const drawList = [];
    cottages.forEach(c => drawList.push({ y: (c.ty + 1.6) * TILE, draw: () => drawCottage(c, tod.glow, sid) }));
    trees.forEach(tr => drawList.push({ y: (tr.ty + 0.72) * TILE, draw: () => drawTree(tr, sid) }));
    furniture.filter(f => f.kind !== 'picnic').forEach(f => drawList.push({ y: (f.ty + 0.65) * TILE, draw: () => drawFurniture(f, tod.glow) }));
    drops.forEach(d => drawList.push({ y: d.y, draw: () => { ctx.fillStyle = d.kind === 'apple' ? '#ec4442' : d.kind === 'peach' ? '#fc92a4' : '#f89c2c'; ctx.beginPath(); ctx.arc(d.x, d.y - d.z, 7, 0, Math.PI * 2); ctx.fill(); } }));
    villagers.forEach(v => drawList.push({ y: v.y, draw: () => drawVillager(v) }));
    drawList.push({ y: keeper.y, draw: drawKeeper });
    drawList.push({ y: BOARD_Y, draw: drawQuestBoard });
    drawList.push({ y: STAGE_Y - STAGE_HH, draw: drawFestStageBack });
    drawList.push({ y: host.y, draw: drawHost });
    drawList.push({ y: sol.y, draw: drawSol });
    drawList.push({ y: darae.y, draw: drawDarae });
    storyWorldObjs(drawList);
    // 탐험 입구 네 곳과 해변의 별조각
    for (let p = 0; p < LX.PLACE_COUNT; p++) drawList.push({ y: advTrailPos(p)[1], draw: () => drawAdvTrail(p) });
    stars.beach.forEach(spot => drawList.push({ y: advBeachPos(spot)[1], draw: () => drawAdvFragment(spot) }));
    if (musicVisible) {
      drawList.push({ y: MUSIC_STAGE_Y - MUSIC_STAGE_HH, draw: drawMusicStageBack });
      drawList.push({ y: musician.y, draw: drawMusician });
      MU.AUDIENCE_SPOTS.forEach(([ax, ay], i) => drawList.push({ y: ay * TILE, draw: () => drawMusicListener(i, ax * TILE, ay * TILE) }));
    }
    // 도전 경기에 선수로 나간 플레이어는 경기장의 선수로 대신 그린다.
    for (const r of remotes.values()) {
      if ((!r.simulated || showDemoVisitors) && r.id !== scene.hideRemote) drawList.push({ y: r.y, draw: () => { drawHuman(r, !r.simulated); musicDrawRemoteHeld(r); } });
    }
    if (!scene.hideLocal) {
      drawList.push({ y: player.y, draw: () => { drawHuman(player, false); drawFishingLine(); if (musicPlay) drawHeldInstrument(player, musicPlay.sess.inst); } });
    }
    if (arenaVisible) {
      const env = { elapsed, zoom: zoomNow, drawBody: (c, parts, flipX) => drawCharacterWithParts(c, 0, 6, parts, 1.0, flipX) };
      scene.fighters.forEach(f => drawList.push({ y: f.y, draw: () => AV.drawFighter(ctx, f, env) }));
      // 관중: 북쪽·옆쪽 관중은 얼굴이, 남쪽 관중은 뒷모습이 보인다.
      scene.crowd.forEach(([sx, sy], i) => drawList.push({ y: sy, draw: () => AV.drawSpectator(ctx, sx, sy, i, sy < ARENA_Y + 120, scene) }));
      for (const side of [0, 1]) {
        const flagX = ARENA_X + (side === 0 ? -190 : 190), flagY = ARENA_Y - 205;
        drawList.push({ y: flagY, draw: () => AV.drawFlag(ctx, flagX, flagY, side, scene) });
      }
    }
    drawList.sort((a, b) => a.y - b.y);
    drawList.forEach(it => it.draw());

    // Festival Plaza Bunting & Props
    drawFestivalPlaza(sid);
    drawHolidayPlaza();
    {
      for (const b of butterflies) {
        // 잡혔거나 놀라 달아난 나비는 잠시 보이지 않는다. 그 계절의 것이 아닌 자리(off)도 비어 있다.
        if (b.off || b.hidden > 0) continue;
        const flap = Math.abs(Math.sin(elapsed * 16 + b.phase)) * 5 + 2.5;
        ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x - flap, b.y - 2, 4.5, 0, Math.PI * 2); ctx.arc(b.x + flap, b.y - 2, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (const p of particles) { ctx.globalAlpha = Math.max(0, p.life / p.maxLife); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
    for (const fw of fireworks) {
      const t = fw.age / fw.maxAge, rad = 12 + Math.sqrt(t) * 64;
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = fw.color; ctx.lineWidth = 2.4;
      for (let i = 0; i < 14; i++) {
        const a = i * Math.PI * 2 / 14;
        ctx.beginPath(); ctx.moveTo(fw.x + Math.cos(a) * rad * 0.45, fw.y + Math.sin(a) * rad * 0.45);
        ctx.lineTo(fw.x + Math.cos(a) * rad, fw.y + Math.sin(a) * rad + t * t * 18); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    drawFestShow();
    drawMusicNotes();
    drawMusicResult();
    // 비 · 눈은 말풍선 아래에 그린다 (말이 가려지지 않게).
    drawWeather();
    // 말풍선: 내 말 → 함께 노는 친구 → 역할 주민의 대답 → 동물 주민 → 데모 방문객 순서로 자리를 잡고, 서로와 내 캐릭터를 가리지 않게 옮겨 그린다.
    const jobs = [];
    const say = (who, lift, bg, own = false) => jobs.push({ x: who.x, y: who.y - lift, name: who.name, text: who.bubble.text, bg, own });
    if (player.bubble && !scene.hideLocal) say(player, 74, '#fffef6', true);
    for (const r of remotes.values()) if (!r.simulated && r.bubble && r.id !== scene.hideRemote) say(r, 72, '#f0fcf8');
    if (keeper.bubble) say(keeper, 74, '#f4fbe6');
    if (host.bubble) say(host, 74, '#fff3f8');
    if (musician.bubble) say(musician, 74, '#eef8ff');
    if (sol.bubble) say(sol, 74, '#f1f8ea');
    if (darae.bubble) say(darae, 74, '#fff4ea');
    villagers.forEach(v => { if (v.bubble) say(v, 68, '#fffaec'); });
    for (const r of remotes.values()) if (r.simulated && showDemoVisitors && r.bubble && r.id !== scene.hideRemote) say(r, 72, '#f0fcf8');
    drawBubbles(jobs, scene.hideLocal ? [] : [{ l: player.x - 24, r: player.x + 24, t: player.y - 62, b: player.y + 10 }]);
    ctx.restore();

    if (tod.tint) { ctx.fillStyle = tod.tint; ctx.fillRect(0, 0, W, H); }
    // 별똥별 밤의 밤하늘 띠 (실제 밤 시간에만. '시간' 버튼과는 상관없다)
    drawAdvSky(W, H);
    // 투기장의 타격 효과·떠오르는 숫자·현수막은 시간대 색조 위에 또렷하게 얹고, 관전 중이면 화면 연출을 더한다.
    if (arenaVisible) {
      ctx.save(); applyCamera();
      AV.drawWorldOverlay(ctx, scene, { elapsed, zoom: zoomNow });
      ctx.restore();
      AV.drawScreenOverlay(ctx, scene, {
        elapsed, W, H,
        w2s: (x, y) => [(x - cx) * zoomNow + W / 2, (y - cy) * zoomNow + H / 2],
      });
    }
    if (!arena.spectating) renderMinimap();
  }

  function renderIndoors() {
    const W = window.innerWidth, H = window.innerHeight;
    ctx.fillStyle = '#2e2624'; ctx.fillRect(0, 0, W, H);
    const { ox, oy, rw, rh, wallH } = roomOrigin();
    // room = 주민의 집(구경만 한다). lodge = 손님 숙소의 방(내 집처럼 꾸민다).
    const room = visitRoom >= 0 ? storyRoom() : null;
    const lodge = lodgeRoom >= 0 ? decorRoom() : null;
    const theme = room || lodge;
    const wp = theme ? theme.wp : WALLPAPERS.find(w => w.id === house.wallpaper) || WALLPAPERS[0];
    const fl = theme ? theme.fl : FLOORS.find(f => f.id === house.floor) || FLOORS[0];
    const roomItems = theme ? theme.items : house.items;
    // 좁은 화면에서는 방을 줄이고 끌어 옮긴다 (넓은 화면은 배율 1, 옮김 0).
    const view = roomView();
    ctx.save();
    ctx.translate(view.dx, view.dy); ctx.scale(view.s, view.s);

    ctx.fillStyle = '#8a603e'; roundRect(ox - 10, oy - wallH - 10, rw + 20, rh + wallH + 20, 18); ctx.fill();
    ctx.fillStyle = wp.bg; roundRect(ox, oy - wallH, rw, wallH, 8); ctx.fill();
    ctx.strokeStyle = wp.stripe; ctx.lineWidth = 2;
    for (let i = 0; i < ROOM_W * 2; i++) { ctx.beginPath(); ctx.moveTo(ox + i * ROOM_TILE / 2, oy - wallH); ctx.lineTo(ox + i * ROOM_TILE / 2, oy); ctx.stroke(); }
    ctx.fillStyle = '#a6764c'; ctx.fillRect(ox, oy - 10, rw, 10);

    // Windows
    for (const wx of [ox + rw * 0.27, ox + rw * 0.73]) {
      // 별똥별 밤에는 위쪽 글이 밤이라고 말하므로, 창밖도 밤이다.
      ctx.fillStyle = advRoomWindow(); roundRect(wx - 32, oy - wallH + 16, 64, 46, 6); ctx.fill();
      ctx.strokeStyle = '#f6f0e4'; ctx.lineWidth = 4; ctx.stroke();
    }

    // Floor Grid
    for (let y = 0; y < ROOM_H; y++) {
      for (let x = 0; x < ROOM_W; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? fl.c1 : fl.c2;
        ctx.fillRect(ox + x * ROOM_TILE, oy + y * ROOM_TILE, ROOM_TILE + 0.4, ROOM_TILE + 0.4);
      }
    }

    // Exit Mat
    ctx.fillStyle = '#c4705c'; roundRect(ox + 4.15 * ROOM_TILE, oy + 7.2 * ROOM_TILE, ROOM_TILE * 1.7, ROOM_TILE * 0.68, 8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11.5px "Noto Sans KR", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('섬으로 나가기', ox + 5 * ROOM_TILE, oy + 7.6 * ROOM_TILE);
    if (lodge) {
      // 손님이 서는 자리 (가구를 놓을 수 없는 칸)
      ctx.fillStyle = 'rgba(255,244,214,0.78)'; roundRect(ox + 7.08 * ROOM_TILE, oy + 7.2 * ROOM_TILE, ROOM_TILE * 0.84, ROOM_TILE * 0.68, 8); ctx.fill();
      if (lodge.guest < 0) { ctx.fillStyle = '#8a6a3a'; ctx.font = 'bold 10.5px "Noto Sans KR", sans-serif'; ctx.fillText(LG.UI.guestSpot, ox + 7.5 * ROOM_TILE, oy + 7.6 * ROOM_TILE); }
    }

    if (hoverRoomTile && !room) {
      ctx.fillStyle = 'rgba(108,212,146,0.32)';
      roundRect(ox + hoverRoomTile.x * ROOM_TILE, oy + hoverRoomTile.y * ROOM_TILE, ROOM_TILE, ROOM_TILE, 6); ctx.fill();
    }

    roomItems.filter(i => i.kind === 'rug').forEach(it => drawIndoorItem(ox + (it.tx + 0.5) * ROOM_TILE, oy + (it.ty + 0.5) * ROOM_TILE, it.kind));
    const objs = roomItems.filter(i => i.kind !== 'rug').map(it => ({ y: oy + (it.ty + 0.55) * ROOM_TILE, draw: () => drawIndoorItem(ox + (it.tx + 0.5) * ROOM_TILE, oy + (it.ty + 0.55) * ROOM_TILE, it.kind) }));
    const pp = { ...player, x: ox + indoorX * ROOM_TILE, y: oy + indoorY * ROOM_TILE };
    objs.push({ y: pp.y, draw: () => drawHuman(pp, false) });
    if (room) objs.push({ y: oy + STORY_HOST_AT[1] * ROOM_TILE, draw: () => storyDrawHost(ox, oy) });
    if (lodge) objs.push({ y: oy + LG.GUEST_AT[1] * ROOM_TILE, draw: () => decorDrawGuest(ox, oy) });
    objs.sort((a, b) => a.y - b.y);
    objs.forEach(o => o.draw());
    ctx.restore();
  }

  function drawIndoorItem(px, py, kind) {
    if (kind === 'rockchair') {
      // 흔들의자 (떠돌이 목수의 주문 가구): 둥근 받침 위의 등받이 의자
      ctx.strokeStyle = '#7a4e2a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(px, py - 2, 24, Math.PI * 0.18, Math.PI * 0.82); ctx.stroke();
      ctx.fillStyle = '#b07a48'; roundRect(px - 17, py - 30, 34, 26, 7); ctx.fill();
      ctx.fillStyle = '#f2d8a8'; roundRect(px - 13, py - 26, 26, 14, 5); ctx.fill();
      ctx.fillStyle = '#c88e58'; roundRect(px - 19, py - 8, 38, 12, 5); ctx.fill();
      ctx.fillStyle = '#e88a7a'; roundRect(px - 14, py - 7, 28, 7, 3); ctx.fill();
      return;
    }
    if (kind === 'bdaycake') {
      // 생일 케이크 (주민의 생일을 처음 축하한 기념): 작은 탁자 위의 이단 케이크와 촛불
      ctx.fillStyle = '#b88654'; roundRect(px - 22, py + 2, 44, 14, 5); ctx.fill();
      ctx.fillStyle = '#fff6ea'; roundRect(px - 17, py - 12, 34, 16, 5); ctx.fill();
      ctx.fillStyle = '#ff9eb4'; roundRect(px - 17, py - 14, 34, 6, 3); ctx.fill();
      ctx.fillStyle = '#fff6ea'; roundRect(px - 10, py - 24, 20, 11, 4); ctx.fill();
      ctx.fillStyle = '#ffc2d0'; roundRect(px - 10, py - 26, 20, 5, 2); ctx.fill();
      for (const ox of [-5, 0, 5]) {
        ctx.fillStyle = '#7cc8f0'; ctx.fillRect(px + ox - 1, py - 33, 2, 8);
        ctx.fillStyle = '#ffd45c'; ctx.beginPath(); ctx.arc(px + ox, py - 35 + Math.sin(elapsed * 9 + ox) * 0.8, 2.4, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }
    if (kind === 'rug') { ctx.fillStyle = '#f6d6da'; roundRect(px - 54, py - 36, 108, 72, 16); ctx.fill(); ctx.fillStyle = '#fceef0'; roundRect(px - 44, py - 26, 88, 52, 11); ctx.fill(); }
    else if (kind === 'bed') { ctx.fillStyle = '#a47248'; roundRect(px - 26, py - 36, 52, 72, 10); ctx.fill(); ctx.fillStyle = '#fcf8f0'; roundRect(px - 22, py - 32, 44, 64, 8); ctx.fill(); ctx.fillStyle = '#7ac6a2'; roundRect(px - 22, py - 4, 44, 36, 8); ctx.fill(); }
    else if (kind === 'table') { ctx.fillStyle = '#ba8654'; roundRect(px - 26, py - 20, 52, 40, 8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px - 8, py - 2, 6, 0, Math.PI * 2); ctx.fill(); }
    else if (kind === 'plant') { ctx.fillStyle = '#c6724c'; ctx.beginPath(); ctx.arc(px, py + 10, 13, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#58ba66'; ctx.beginPath(); ctx.arc(px - 8, py - 6, 10, 0, Math.PI * 2); ctx.arc(px + 8, py - 4, 10, 0, Math.PI * 2); ctx.arc(px, py - 14, 11, 0, Math.PI * 2); ctx.fill(); }
    else if (kind === 'musicbox') { ctx.fillStyle = '#a26840'; roundRect(px - 18, py - 12, 36, 30, 6); ctx.fill(); ctx.fillStyle = '#eec65c'; ctx.beginPath(); ctx.arc(px, py - 12, 11, 0, Math.PI * 2); ctx.fill(); }
    else if (kind === 'bookshelf') { ctx.fillStyle = '#94623c'; roundRect(px - 26, py - 34, 52, 54, 6); ctx.fill(); ['#e26260', '#62a8e0', '#f2c648', '#6cbc7e'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(px - 20 + i * 10, py - 24, 8, 14); ctx.fillRect(px - 20 + i * 10, py - 4, 8, 14); }); }
    else if (kind === 'fireplace') { ctx.fillStyle = '#ba725c'; roundRect(px - 30, py - 34, 60, 52, 6); ctx.fill(); ctx.fillStyle = '#382a26'; roundRect(px - 16, py - 8, 32, 24, 8); ctx.fill(); ctx.fillStyle = '#fc802e'; ctx.beginPath(); ctx.arc(px, py + 6, 8 + Math.sin(elapsed * 11), 0, Math.PI * 2); ctx.fill(); }
    else if (kind === 'sofa') { ctx.fillStyle = '#e8927c'; roundRect(px - 27, py - 19, 54, 18, 8); ctx.fill(); ctx.fillStyle = '#f4a68e'; roundRect(px - 27, py - 6, 54, 24, 8); ctx.fill(); }
    // ---- 나뭇잎 수첩의 한정 실내 가구 (데스크톱 render.rs 의 draw_indoor_item 과 같은 모양) ----
    else if (kind === 'leaflamp') {
      ctx.fillStyle = '#8a5c36'; roundRect(px - 9, py + 8, 18, 7, 3); ctx.fill();
      ctx.fillStyle = '#a47248'; ctx.fillRect(px - 1.5, py - 6, 3, 15);
      ctx.fillStyle = 'rgba(255,236,150,0.35)'; ctx.beginPath(); ctx.arc(px, py - 12, 17, 0, Math.PI * 2); ctx.fill();
      drawLeafShape(ctx, px, py - 12, 12, '#8fd66a', '#4f9a3c');
    } else if (kind === 'stampframe') {
      ctx.fillStyle = '#a47248'; roundRect(px - 22, py - 22, 44, 36, 4); ctx.fill();
      ctx.fillStyle = '#fbf5e4'; roundRect(px - 18, py - 18, 36, 28, 2); ctx.fill();
      const cols = ['#3f9a5c', '#e09a16', '#3f8fd6'];
      for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) {
        ctx.fillStyle = cols[(k + r) % 3]; ctx.beginPath(); ctx.arc(px - 10 + k * 10, py - 10 + r * 11, 4, 0, Math.PI * 2); ctx.fill();
      }
    } else if (kind === 'fishtank') {
      ctx.fillStyle = '#8a6a4a'; roundRect(px - 22, py + 8, 44, 8, 3); ctx.fill();
      ctx.fillStyle = 'rgba(170,225,245,0.85)'; roundRect(px - 20, py - 22, 40, 32, 8); ctx.fill();
      ctx.fillStyle = '#5cc0e8'; roundRect(px - 18, py - 14, 36, 22, 6); ctx.fill();
      ctx.fillStyle = '#3f9a5c'; ctx.fillRect(px - 13, py - 2, 2.5, 10);
      ctx.fillStyle = '#f58a3c'; ctx.beginPath(); ctx.arc(px - 5, py - 3, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(px - 1, py - 3); ctx.lineTo(px + 5, py - 7); ctx.lineTo(px + 5, py + 1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f6d24a'; ctx.beginPath(); ctx.arc(px + 8, py + 3, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#eafaff'; ctx.beginPath(); ctx.arc(px + 10, py - 10, 1.8, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'bugframe') {
      ctx.fillStyle = '#7a5236'; roundRect(px - 22, py - 24, 44, 40, 4); ctx.fill();
      ctx.fillStyle = '#f4efe2'; roundRect(px - 18, py - 20, 36, 32, 2); ctx.fill();
      for (const [ox, oy, col] of [[-8, -9, '#f08ab8'], [8, 2, '#6aa8f0']]) {
        ctx.fillStyle = col;
        for (const s of [-1, 1]) {
          ctx.beginPath(); ctx.arc(px + ox + s * 3.4, py + oy - 2.2, 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(px + ox + s * 2.8, py + oy + 2.4, 2.4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(px + ox, py + oy - 4); ctx.lineTo(px + ox, py + oy + 4); ctx.stroke();
      }
    }
    // ---- 제작·요리로 만드는 실내 가구 (데스크톱 render.rs 의 draw_indoor_item 과 같은 모양) ----
    else if (kind === 'starmobile') {
      // 별조각 모빌: 받침대에 걸린 별 셋이 천천히 흔들린다
      ctx.fillStyle = '#8a5c36'; roundRect(px - 12, py + 10, 24, 6, 3); ctx.fill();
      ctx.fillRect(px - 1.5, py - 30, 3, 41);
      ctx.strokeStyle = '#8a5c36'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(px - 18, py - 28); ctx.lineTo(px + 18, py - 28); ctx.stroke();
      [[-16, 10, 5], [0, 16, 6.5], [16, 8, 5]].forEach(([dx, len, r], k) => {
        const sw = Math.sin(elapsed * 1.8 + k * 1.9) * 2.4;
        ctx.strokeStyle = '#d8c8a0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px + dx, py - 28); ctx.lineTo(px + dx + sw, py - 28 + len); ctx.stroke();
        drawAdvStarShape(ctx, px + dx + sw, py - 28 + len + r, r, '#f6ce54', '#fff6c8');
      });
    } else if (kind === 'icelamp') {
      // 얼음 수정 등: 받침 위의 푸른 수정이 은은하게 빛난다
      const tw = 0.5 + 0.5 * Math.sin(elapsed * 2.4);
      ctx.fillStyle = `rgba(150,214,246,${(0.22 + 0.14 * tw).toFixed(2)})`; ctx.beginPath(); ctx.arc(px, py - 8, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6e7c8c'; roundRect(px - 13, py + 8, 26, 8, 3); ctx.fill();
      ctx.fillStyle = '#7ec8ec'; ctx.beginPath(); ctx.moveTo(px, py - 30); ctx.lineTo(px + 10, py - 8); ctx.lineTo(px + 6, py + 9); ctx.lineTo(px - 6, py + 9); ctx.lineTo(px - 10, py - 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d2f0fc'; ctx.beginPath(); ctx.moveTo(px, py - 30); ctx.lineTo(px + 3, py - 8); ctx.lineTo(px, py + 9); ctx.lineTo(px - 6, py + 9); ctx.lineTo(px - 10, py - 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a6dcf4'; ctx.beginPath(); ctx.moveTo(px + 12, py - 10); ctx.lineTo(px + 17, py + 2); ctx.lineTo(px + 13, py + 9); ctx.lineTo(px + 8, py + 9); ctx.closePath(); ctx.fill();
    } else if (kind === 'seachime') {
      // 바다 유리 풍경: 가로대에 매달린 바다 유리 조각들
      ctx.fillStyle = '#8a5c36'; roundRect(px - 12, py + 10, 24, 6, 3); ctx.fill();
      ctx.fillRect(px - 20, py - 30, 3, 41); ctx.fillRect(px + 17, py - 30, 3, 41);
      ctx.fillStyle = '#a47044'; roundRect(px - 22, py - 33, 44, 5, 2.5); ctx.fill();
      ['#58c4b0', '#7ec8ec', '#9adcb4', '#58c4b0'].forEach((col, k) => {
        const dx = -12 + k * 8, len = 9 + (k % 2) * 7, sw = Math.sin(elapsed * 2.2 + k * 1.4) * 1.8;
        ctx.strokeStyle = '#d8c8a0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px + dx, py - 28); ctx.lineTo(px + dx + sw, py - 28 + len); ctx.stroke();
        ctx.fillStyle = col; roundRect(px + dx + sw - 3, py - 28 + len, 6, 12, 3); ctx.fill();
      });
    }
  }
  /** 나뭇잎 모양 (육각 잎 + 잎맥). 한정 물건과 박물관 장식에 쓴다. c = 그릴 곳 */
  function drawLeafShape(c, x, y, r, fill, vein) {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(x, y - r); c.lineTo(x + r * 0.62, y - r * 0.3); c.lineTo(x + r * 0.62, y + r * 0.3);
    c.lineTo(x, y + r); c.lineTo(x - r * 0.62, y + r * 0.3); c.lineTo(x - r * 0.62, y - r * 0.3);
    c.closePath(); c.fill();
    if (vein) {
      c.strokeStyle = vein; c.lineWidth = Math.max(1, r * 0.16);
      c.beginPath(); c.moveTo(x, y - r * 0.7); c.lineTo(x, y + r * 0.8); c.stroke();
    }
  }

  /** 비 · 눈: 화면에 보이는 범위에만, 시간으로 자리를 정해 그린다 (기억해 둘 것이 없다). 움직임을 줄이면 적게 · 느리게. */
  function drawWeather() {
    const wx = weatherLook();
    if (wx === LY.WX_CLEAR) return;
    const low = motionLow();
    const vw = window.innerWidth / viewZoom, vh = window.innerHeight / viewZoom;
    const l = camX - vw / 2, t = camY - vh / 2;
    const rain = wx === LY.WX_RAIN;
    ctx.fillStyle = rain ? 'rgba(92,112,148,0.10)' : 'rgba(232,240,250,0.07)';
    ctx.fillRect(l, t, vw, vh);
    const n = low ? 20 : rain ? 70 : 60;
    const time = low ? elapsed * 0.25 : elapsed;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (LY.mix(i, 11) % 1000) / 1000, b = (LY.mix(i, 23) % 1000) / 1000;
      if (rain) {
        const x = l + (((a * vw - time * 70) % vw) + vw) % vw, y = t + ((b * vh + time * (520 + (i % 5) * 40)) % (vh + 30)) - 15;
        ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 13);
      } else {
        const x = l + (((a * vw + Math.sin(time * 0.8 + i) * 14) % vw) + vw) % vw, y = t + ((b * vh + time * (46 + (i % 4) * 10)) % (vh + 12)) - 6;
        const r = 1.8 + (i % 3) * 0.6;
        ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2);
      }
    }
    if (rain) { ctx.strokeStyle = 'rgba(206,228,250,0.62)'; ctx.lineWidth = 1.4; ctx.stroke(); }
    else { ctx.fillStyle = 'rgba(255,255,255,0.86)'; ctx.fill(); }
  }
  /** 명절 · 기념일의 광장 꾸밈: 인사 현수막과 그날의 소품 두 개 (날짜로만 정해진다). */
  function drawHolidayPlaza() {
    const h = LY.holidayOn(seasonsDay());
    if (h < 0) return;
    const H = LY.DATA.holidays[h];
    const lx = (VOX + 11.5) * TILE, rx = (VOX + 15.5) * TILE, y0 = (VOY + 9.75) * TILE, cx = (lx + rx) / 2;
    const fs = 12 * textMul();
    ctx.font = `700 ${fs}px "Noto Sans KR", sans-serif`;
    const w = Math.max(150, ctx.measureText(H.greet).width + 28), bh = fs + 14;
    ctx.fillStyle = 'rgba(255,252,240,0.95)'; roundRect(cx - w / 2, y0 - 22 - bh, w, bh, 10); ctx.fill();
    ctx.strokeStyle = H.color; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = '#4a3626'; ctx.textAlign = 'center'; ctx.fillText(H.greet, cx, y0 - 22 - bh / 2 + fs * 0.36);
    drawHolidayProp(H.shape, lx - 20, y0 + 6, H.color);
    drawHolidayProp(H.shape, rx + 20, y0 + 6, H.color);
  }
  function drawHolidayProp(shape, x, y, color) {
    const dot = (dx, dy, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill(); };
    if (shape === 0) { // 해돋이
      ctx.strokeStyle = '#f8c860'; ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13); ctx.lineTo(x + Math.cos(a) * 19, y + Math.sin(a) * 19); ctx.stroke(); }
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 11, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#7fb8dc'; ctx.fillRect(x - 17, y, 34, 3);
    } else if (shape === 1) { // 복주머니
      dot(0, 2, 10, color);
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x - 7, y - 8); ctx.lineTo(x + 7, y - 8); ctx.lineTo(x + 4, y - 3); ctx.lineTo(x - 4, y - 3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f6cf5a'; ctx.fillRect(x - 5, y - 5, 10, 2.4); dot(0, 3, 3, '#f6cf5a');
    } else if (shape === 2) { // 바람개비
      const spin = motionLow() ? 0.4 : elapsed * 2.2;
      const pal = ['#ff8a9e', '#ffd75a', '#7fd8a0', color];
      ctx.strokeStyle = '#8e6848'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 20); ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = spin + i * Math.PI / 2;
        ctx.fillStyle = pal[i]; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); ctx.lineTo(x + Math.cos(a + 0.9) * 8, y + Math.sin(a + 0.9) * 8); ctx.closePath(); ctx.fill();
      }
      dot(0, 0, 2, '#fff');
    } else if (shape === 3) { // 보름달
      dot(0, 0, 14, 'rgba(250,236,170,0.35)'); dot(0, 0, 10, '#fbeeb0'); dot(-3, -2, 2, '#ecd98c'); dot(3, 3, 1.6, '#ecd98c');
    } else if (shape === 4) { // 글자 조각
      const ch = ['ㄱ', 'ㄴ', 'ㄷ'];
      ctx.font = '700 10px "Noto Sans KR", sans-serif'; ctx.textAlign = 'center';
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i === 1 ? '#fff6dc' : color; roundRect(x - 20 + i * 14, y - 7, 12, 14, 3); ctx.fill();
        ctx.fillStyle = '#4a3626'; ctx.fillText(ch[i], x - 14 + i * 14, y + 4);
      }
    } else { // 꼬마전구 나무
      ctx.fillStyle = '#8e6848'; ctx.fillRect(x - 2, y + 8, 4, 6);
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x + 11, y + 9); ctx.lineTo(x - 11, y + 9); ctx.closePath(); ctx.fill();
      const on = motionLow() ? 0 : Math.floor(elapsed * 2) % 2;
      [[-4, 4, '#ffd75a'], [3, 0, '#ff8a9e'], [-1, -6, '#8fd8ff'], [5, 6, '#ffffff']].forEach(([dx, dy, c], i) => dot(dx, dy, i % 2 === on ? 2.2 : 1.6, c));
      dot(0, -15, 2.4, '#ffe680');
    }
  }
  function drawFestivalPlaza(sid) {
    const flags = sid === 'spring' ? ['#ffb2cc', '#fff6ea', '#9ae0b0', '#ffe080'] : sid === 'summer' ? ['#ff6e7a', '#62cef4', '#ffd648', '#70de94'] : sid === 'autumn' ? ['#ec7636', '#f6bc40', '#c64c38', '#f6e2b0'] : ['#8ac6f8', '#fcfeff', '#ffe074', '#ec6c7a'];
    const lx = (VOX + 11.5) * TILE, rx = (VOX + 15.5) * TILE, y0 = (VOY + 9.75) * TILE;
    ctx.strokeStyle = '#8e6848'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, x = lx + (rx - lx) * t, y = y0 + Math.sin(t * Math.PI) * 16;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let i = 1; i < 10; i++) {
      const t = i / 10, x = lx + (rx - lx) * t, y = y0 + Math.sin(t * Math.PI) * 16;
      ctx.fillStyle = flags[i % flags.length]; ctx.beginPath(); ctx.arc(x, y + 6, 5.2, 0, Math.PI * 2); ctx.fill();
    }
    if (sid === 'autumn') {
      [[VOX + 11.4, VOY + 13.3], [VOX + 15.5, VOY + 13.3]].forEach(([px, py]) => {
        ctx.fillStyle = '#ee8024'; ctx.beginPath(); ctx.arc(px * TILE, py * TILE, 9, 0, Math.PI * 2); ctx.fill();
      });
    } else if (sid === 'winter') {
      const sx = (VOX + 11.6) * TILE, sy = (VOY + 13.1) * TILE;
      ctx.fillStyle = '#f4faff'; ctx.beginPath(); ctx.arc(sx, sy, 12, 0, Math.PI * 2); ctx.arc(sx, sy - 14, 8.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e44c56'; ctx.fillRect(sx - 7, sy - 9, 14, 4);
    }
  }

  function drawTree(tr, sid) {
    const px = (tr.tx + 0.5) * TILE, py = (tr.ty + 0.72) * TILE;
    const shake = tr.shake > 0 ? Math.sin(tr.shake * 42) * 5.5 : Math.sin(elapsed * 1.3 + tr.id) * 1.2;
    ctx.fillStyle = 'rgba(24,58,28,0.20)'; ctx.beginPath(); ctx.arc(px, py + 4, 24, 0, Math.PI * 2); ctx.fill();
    const isSnow = map[tr.ty]?.[tr.tx] === TILES.SNOW;
    const spriteName = isSnow ? 'tree_winter'
      : tr.kind === 'pine' ? 'tree_pine'
      : sid === 'spring' && tr.id % 2 === 0 ? 'tree_sakura'
      : sid === 'autumn' ? 'tree_autumn'
      : sid === 'winter' ? 'tree_winter' : 'tree_fruit';
    const treeH = tr.kind === 'pine' ? 98 : 90;
    if (!drawSpriteBottom(spriteName, px + shake * 0.5, py + 8, treeH)) {
      ctx.fillStyle = '#8e5e3a'; roundRect(px - 6.5, py - 26, 13, 30, 3); ctx.fill();
      ctx.fillStyle = '#4cb256'; ctx.beginPath(); ctx.arc(px + shake, py - 38, 22, 0, Math.PI * 2); ctx.fill();
    }
    if (tr.kind !== 'pine' && tr.fruits > 0) {
      const cx = px + shake * 0.5, cy = py - 42;
      const fc = tr.kind === 'apple' ? '#e83a38' : tr.kind === 'peach' ? '#fc8a9e' : '#f89826';
      const spots = [[-15, 4], [15, 3], [0, -14]];
      for (let i = 0; i < tr.fruits; i++) { ctx.fillStyle = fc; ctx.beginPath(); ctx.arc(cx + spots[i][0], cy + spots[i][1], 5.4, 0, Math.PI * 2); ctx.fill(); }
    }
  }

  function drawCottage(c, glow, sid) {
    const px = (c.tx + 1) * TILE, py = (c.ty + 1.2) * TILE;
    ctx.fillStyle = 'rgba(24,52,32,0.20)'; roundRect(px - 62, py - 4, 124, 30, 15); ctx.fill();
    const sname = c.isShop ? 'cottage_shop' : (c.isHome || c.label.includes('농장')) ? 'cottage_home' : (c.label.includes('밤토리') || c.isMuseum || c.label.includes('등대')) ? 'cottage_blue' : 'cottage_orange';
    if (!drawSpriteBottom(sname, px, py + 18, 132)) {
      ctx.fillStyle = c.wall; roundRect(px - 52, py - 46, 104, 56, 8); ctx.fill();
      ctx.fillStyle = c.roof; roundRect(px - 60, py - 84, 120, 50, 18); ctx.fill();
    }
    if (glow) {
      ctx.fillStyle = 'rgba(255,224,120,0.22)';
      ctx.beginPath(); ctx.arc(px - 16, py - 12, 22, 0, Math.PI * 2); ctx.arc(px + 22, py - 10, 20, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,250,236,0.94)'; roundRect(px - 42, py + 11, 84, 20, 10); ctx.fill();
    ctx.strokeStyle = '#a8845c'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#563e2a'; ctx.font = 'bold 11.5px "Noto Sans KR", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(c.label, px, py + 25);
    if (c.isMuseum) drawMuseumFlags(c);
  }

  function drawFurniture(f, glow) {
    const px = (f.tx + 0.5) * TILE, py = (f.ty + 0.6) * TILE;
    if (f.kind === 'windmill') {
      // 바람개비 풍차 (떠돌이 목수의 주문 가구): 나무 기둥 위에서 도는 네 날개
      ctx.fillStyle = '#b08458'; ctx.beginPath(); ctx.moveTo(px - 9, py + 8); ctx.lineTo(px + 9, py + 8); ctx.lineTo(px + 5, py - 30); ctx.lineTo(px - 5, py - 30); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a5e36'; roundRect(px - 4, py - 4, 8, 12, 3); ctx.fill();
      const a0 = elapsed * 1.6;
      const cols = ['#ff8fa8', '#ffd45c', '#7cc8f0', '#9ad88a'];
      for (let i = 0; i < 4; i++) {
        const a = a0 + i * Math.PI / 2;
        ctx.fillStyle = cols[i];
        ctx.beginPath(); ctx.moveTo(px, py - 32);
        ctx.lineTo(px + Math.cos(a) * 22, py - 32 + Math.sin(a) * 22);
        ctx.lineTo(px + Math.cos(a + 0.55) * 13, py - 32 + Math.sin(a + 0.55) * 13);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.arc(px, py - 32, 3.2, 0, Math.PI * 2); ctx.fill();
      return;
    }
    if (f.kind === 'bench') { ctx.fillStyle = '#a47044'; roundRect(px - 21, py - 14, 42, 9, 3); ctx.fill(); ctx.fillStyle = '#c08a56'; roundRect(px - 21, py - 6, 42, 13, 3); ctx.fill(); }
    else if (f.kind === 'lamp') { ctx.strokeStyle = '#4c5852'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px, py + 4); ctx.lineTo(px, py - 34); ctx.stroke(); if (glow) { ctx.fillStyle = 'rgba(255,232,146,0.3)'; ctx.beginPath(); ctx.arc(px, py - 38, 34, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = '#fff4ba'; ctx.beginPath(); ctx.arc(px, py - 38, 7.5, 0, Math.PI * 2); ctx.fill(); }
    else if (f.kind === 'campfire') { if (!drawSpriteBottom('prop_campfire', px, py + 12, 48 + Math.sin(elapsed * 10))) { ctx.fillStyle = '#fc7e2e'; ctx.beginPath(); ctx.arc(px, py - 7, 9, 0, Math.PI * 2); ctx.fill(); } }
    else if (f.kind === 'arch') { if (!drawSpriteBottom('prop_flower_arch', px, py + 12, 74)) { ctx.strokeStyle = '#e8e0d4'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(px - 22, py + 4); ctx.lineTo(px - 22, py - 30); ctx.moveTo(px + 22, py + 4); ctx.lineTo(px + 22, py - 30); ctx.stroke(); } }
    else if (f.kind === 'sign') {
      const slbl = f.ty <= 15 ? '설산 산맥' : f.ty >= 38 ? '남쪽 군도' : f.tx <= 19 ? '사막 투기장' : f.tx >= 48 ? '동쪽 농장' : '광장';
      const bw = slbl.length > 2 ? 54 : 36;
      ctx.strokeStyle = '#8a5c36'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px, py + 5); ctx.lineTo(px, py - 22); ctx.stroke();
      ctx.fillStyle = '#daae7a'; roundRect(px - bw / 2, py - 31, bw, 18, 3); ctx.fill();
      ctx.fillStyle = '#5c3a20'; ctx.font = 'bold 10px "Noto Sans KR", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(slbl, px, py - 19);
    }
    // ---- 나뭇잎 수첩의 한정 야외 가구 (데스크톱 render.rs 의 draw_furniture 와 같은 모양) ----
    else if (f.kind === 'leafpost') {
      ctx.fillStyle = '#8a5c36'; ctx.fillRect(px - 2.5, py - 18, 5, 24);
      ctx.fillStyle = '#4fae62'; roundRect(px - 12, py - 34, 24, 18, 5); ctx.fill();
      ctx.fillStyle = '#2f6e3c'; ctx.fillRect(px - 7, py - 27, 14, 2.5);
      ctx.fillStyle = '#e8503e'; ctx.fillRect(px + 12, py - 32, 3, 8);
      drawLeafShape(ctx, px + 6, py - 38, 5, '#7ed05a', '#3f8f3f');
    } else if (f.kind === 'birdhouse') {
      ctx.fillStyle = '#8a5c36'; ctx.fillRect(px - 2, py - 22, 4, 28);
      ctx.fillStyle = '#f0d9a8'; roundRect(px - 11, py - 40, 22, 20, 3); ctx.fill();
      ctx.fillStyle = '#c8573c'; ctx.beginPath(); ctx.moveTo(px - 14, py - 38); ctx.lineTo(px, py - 50); ctx.lineTo(px + 14, py - 38); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a3a22'; ctx.beginPath(); ctx.arc(px, py - 30, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5aa8e0'; ctx.beginPath(); ctx.arc(px + 9, py - 46, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    // ---- 제작·요리로 만드는 야외 가구 (데스크톱 render.rs 의 draw_furniture 와 같은 모양) ----
    else if (f.kind === 'logswing') {
      // 통나무 그네 의자: 기둥 둘 · 가로대 · 줄에 매달린 통나무 자리
      const sw = Math.sin(elapsed * 1.6 + f.tx) * 2.2;
      ctx.fillStyle = '#8a5c36'; ctx.fillRect(px - 22, py - 38, 5, 44); ctx.fillRect(px + 17, py - 38, 5, 44);
      ctx.fillStyle = '#a47044'; roundRect(px - 25, py - 42, 50, 6, 3); ctx.fill();
      ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(px - 12, py - 36); ctx.lineTo(px - 12 + sw, py - 12); ctx.moveTo(px + 12, py - 36); ctx.lineTo(px + 12 + sw, py - 12); ctx.stroke();
      ctx.fillStyle = '#c08a56'; roundRect(px - 16 + sw, py - 13, 32, 8, 4); ctx.fill();
      ctx.fillStyle = '#8a5c36'; ctx.beginPath(); ctx.arc(px - 16 + sw, py - 9, 4, 0, Math.PI * 2); ctx.arc(px + 16 + sw, py - 9, 4, 0, Math.PI * 2); ctx.fill();
    } else if (f.kind === 'starlantern') {
      // 별빛 랜턴: 나무 기둥 위의 유리 등, 안에서 별이 반짝인다
      const tw = 0.5 + 0.5 * Math.sin(elapsed * 3 + f.tx * 1.3);
      ctx.fillStyle = `rgba(255,236,150,${(0.18 + (glow ? 0.22 : 0.08) + 0.1 * tw).toFixed(2)})`; ctx.beginPath(); ctx.arc(px, py - 30, 22 + tw * 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8a5c36'; ctx.fillRect(px - 2.5, py - 18, 5, 24);
      ctx.fillStyle = '#5c3a20'; roundRect(px - 9, py - 20, 18, 4, 2); ctx.fill(); roundRect(px - 7, py - 44, 14, 4, 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,250,224,0.82)'; roundRect(px - 8, py - 40, 16, 20, 3); ctx.fill();
      drawAdvStarShape(ctx, px, py - 30, 5.5, '#f6ce54', '#fff6c8');
    } else if (f.kind === 'runecairn') {
      // 옛 문양 돌탑: 돌 세 개를 쌓고 문양을 새겼다
      ctx.fillStyle = '#b89464'; roundRect(px - 18, py - 10, 36, 16, 6); ctx.fill();
      ctx.fillStyle = '#c8a06a'; roundRect(px - 13, py - 23, 26, 14, 6); ctx.fill();
      ctx.fillStyle = '#d6b27c'; roundRect(px - 8, py - 33, 16, 11, 5); ctx.fill();
      ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(px, py - 16, 3.6, 0, Math.PI * 2); ctx.moveTo(px - 10, py - 2); ctx.lineTo(px - 4, py - 6); ctx.lineTo(px + 2, py - 2); ctx.lineTo(px + 8, py - 6); ctx.stroke();
    }
  }

  function drawEmoteBadge(x, y, emote) {
    if (!emote) return;
    const floatY = Math.sin(elapsed * 5.2) * 3.5;
    const fade = Math.max(0, Math.min(1, emote.t / 0.5));
    const scale = (1.0 + Math.sin(elapsed * 7.5) * 0.06) * (0.7 + 0.3 * fade);
    const px = x, py = y + floatY;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = 'rgba(48,36,24,0.18)';
    ctx.beginPath(); ctx.arc(px, py + 2 * scale, 17.5 * scale, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fffdf5';
    ctx.beginPath(); ctx.arc(px, py, 17.5 * scale, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d4ae76'; ctx.lineWidth = 2 * scale; ctx.stroke();
    ctx.beginPath(); ctx.arc(px - 10 * scale, py + 14 * scale, 3.5 * scale, 0, Math.PI * 2); ctx.fill();
    const img = SPRITES[`emote_${emote.kind}`];
    if (img && img.complete && img.naturalHeight > 0) {
      const maxD = 27 * scale;
      const w = img.naturalWidth >= img.naturalHeight ? maxD : maxD * (img.naturalWidth / img.naturalHeight);
      const h = img.naturalHeight > img.naturalWidth ? maxD : maxD * (img.naturalHeight / img.naturalWidth);
      ctx.drawImage(img, px - w / 2, py - h / 2, w, h);
    }
    ctx.restore();
  }

  function drawVillager(v) {
    const by = v.y - Math.abs(Math.sin(v.walk)) * 3.5;
    ctx.fillStyle = 'rgba(20,48,24,0.24)'; ctx.beginPath(); ctx.arc(v.x, v.y + 4, 14, 0, Math.PI * 2); ctx.fill();
    const sname = v.species === 'squirrel' ? 'villager_squirrel' : v.species === 'puppy' ? 'villager_puppy' : v.species === 'cat' ? 'villager_cat' : 'villager_bunny';
    drawSpriteBottom(sname, v.x, by + 6, v.species === 'bunny' ? 62 : 56, v.fx < -0.25);
    if (v.emote) drawEmoteBadge(v.x + 20, by - 52, v.emote);
    else if (!v.bubble) storyDrawMark(villagers.indexOf(v), v.x, by - 66);
    drawNameplate(v.x, v.y + 15, v.name, false);
  }

  function drawCharacterWithParts(c, bx, by, p, scale, flipX) {
    const cy = by - 26 * scale, hy = by - 44 * scale;
    const backPart = p.backPart || 0, scarf = p.scarfStyle || 0, facePart = p.facePart || 0, hatPart = p.hat || 0;

    // 1. Back / Aura parts
    if (backPart === 1) {
      const flap = Math.sin(elapsed * 9) * 3 * scale;
      for (const s of [-1, 1]) {
        c.fillStyle = 'rgba(186,242,236,0.78)'; c.strokeStyle = 'rgba(124,198,222,0.88)'; c.lineWidth = 1.4 * scale;
        c.beginPath(); c.arc(bx + s * 16 * scale, cy - 4 * scale + flap * 0.4, 10.5 * scale, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = 'rgba(216,198,252,0.72)'; c.beginPath(); c.arc(bx + s * 13 * scale, cy + 7 * scale - flap * 0.3, 7 * scale, 0, Math.PI * 2); c.fill();
      }
    } else if (backPart === 2) {
      const flap = Math.sin(elapsed * 5.5) * 2.4 * scale;
      for (const s of [-1, 1]) {
        c.fillStyle = '#fefaf4'; c.strokeStyle = '#dac6b2'; c.lineWidth = 1.5 * scale;
        c.beginPath(); c.arc(bx + s * 17 * scale, cy - 5 * scale + flap, 11 * scale, 0, Math.PI * 2); c.fill(); c.stroke();
        c.beginPath(); c.arc(bx + s * 14 * scale, cy + 4 * scale + flap * 0.5, 8 * scale, 0, Math.PI * 2); c.fill();
      }
    } else if (backPart === 3) {
      c.fillStyle = '#a46a3e'; c.strokeStyle = '#6a4022'; c.lineWidth = 1.6 * scale;
      c.beginPath(); c.roundRect(bx - 17 * scale, cy - 9 * scale, 34 * scale, 22 * scale, 7 * scale); c.fill(); c.stroke();
    } else if (backPart === 4) {
      for (let i = 0; i < 6; i++) {
        const a = elapsed * 1.9 + (i * Math.PI * 2) / 6;
        c.fillStyle = i % 2 === 0 ? 'rgba(255,186,212,0.88)' : 'rgba(255,234,128,0.88)';
        c.beginPath(); c.arc(bx + Math.cos(a) * 24 * scale, cy - 2 * scale + Math.sin(a) * 14 * scale, 3.6 * scale, 0, Math.PI * 2); c.fill();
      }
    } else if (backPart === 5) {
      // 단풍잎 망토 (한정): 어깨에서 퍼지는 붉은 망토와 단풍잎 끝단
      c.fillStyle = '#e8853a';
      for (const ox of [-12, 0, 12]) { c.beginPath(); c.arc(bx + ox * scale, cy + 16 * scale, 4.2 * scale, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#d9562b'; c.strokeStyle = '#8f3212'; c.lineWidth = 1.4 * scale;
      c.beginPath(); c.moveTo(bx - 13 * scale, cy - 10 * scale); c.lineTo(bx + 13 * scale, cy - 10 * scale);
      c.lineTo(bx + 19 * scale, cy + 16 * scale); c.lineTo(bx - 19 * scale, cy + 16 * scale); c.closePath(); c.fill(); c.stroke();
    } else if (backPart === 6) {
      // 꽃바구니 배낭 (봄 옷): 등나무 바구니 위로 꽃 세 송이
      c.fillStyle = '#d8a868'; c.strokeStyle = '#8a5a2a'; c.lineWidth = 1.5 * scale;
      c.beginPath(); c.roundRect(bx - 16 * scale, cy - 6 * scale, 32 * scale, 20 * scale, 6 * scale); c.fill(); c.stroke();
      [['#f7a8c4', -9], ['#fff2f6', 0], ['#f58ab0', 9]].forEach(([col, ox]) => { c.fillStyle = col; c.beginPath(); c.arc(bx + ox * scale, cy - 10 * scale, 4.4 * scale, 0, Math.PI * 2); c.fill(); c.fillStyle = '#ffe25c'; c.beginPath(); c.arc(bx + ox * scale, cy - 10 * scale, 1.5 * scale, 0, Math.PI * 2); c.fill(); });
    } else if (backPart === 7) {
      // 소라 등가방 (여름 옷): 소용돌이 무늬의 소라 껍데기
      c.fillStyle = '#f6e2c8'; c.strokeStyle = '#c89a6a'; c.lineWidth = 1.5 * scale;
      c.beginPath(); c.arc(bx + 12 * scale, cy + 2 * scale, 12 * scale, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.arc(bx + 12 * scale, cy + 2 * scale, 7 * scale, 0.4, Math.PI * 1.7); c.stroke();
      c.beginPath(); c.arc(bx + 12 * scale, cy + 2 * scale, 3 * scale, 0.9, Math.PI * 2.1); c.stroke();
      c.fillStyle = '#58c0d8'; c.beginPath(); c.arc(bx - 13 * scale, cy + 6 * scale, 3 * scale, 0, Math.PI * 2); c.fill();
    } else if (backPart === 8) {
      // 밤송이 배낭 (가을 옷): 가시 돋은 밤송이와 삐죽 나온 알밤
      c.fillStyle = '#8a9a3a';
      for (let i = 0; i < 10; i++) { const a = (i * Math.PI * 2) / 10; c.beginPath(); c.arc(bx + Math.cos(a) * 15 * scale, cy + 2 * scale + Math.sin(a) * 12 * scale, 3.2 * scale, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#a8b84a'; c.strokeStyle = '#5a6a1e'; c.lineWidth = 1.4 * scale;
      c.beginPath(); c.arc(bx, cy + 2 * scale, 13 * scale, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#8a4a22'; c.beginPath(); c.arc(bx + 14 * scale, cy - 6 * scale, 4.6 * scale, 0, Math.PI * 2); c.fill();
    } else if (backPart === 9) {
      // 눈송이 날개 (겨울 옷): 여섯 갈래 눈 결정 한 쌍
      const flap = Math.sin(elapsed * 4) * 1.6 * scale;
      c.strokeStyle = '#bfe2ff'; c.lineWidth = 2 * scale;
      for (const s2 of [-1, 1]) {
        const wx2 = bx + s2 * 17 * scale, wy2 = cy - 2 * scale + flap;
        for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; c.beginPath(); c.moveTo(wx2 - Math.cos(a) * 10 * scale, wy2 - Math.sin(a) * 10 * scale); c.lineTo(wx2 + Math.cos(a) * 10 * scale, wy2 + Math.sin(a) * 10 * scale); c.stroke(); }
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(wx2, wy2, 3 * scale, 0, Math.PI * 2); c.fill();
      }
    }

    // 2. Base illustrated character sprite
    const bStyle = p.bodyStyle ?? (p.id === 'demo_hana' ? 1 : p.id === 'demo_minsu' ? 2 : 0);
    const sname = bStyle === 1 ? 'visitor_girl' : bStyle === 2 ? 'visitor_boy' : 'player_hero';
    const img = SPRITES[sname];
    if (img && img.complete && img.naturalHeight > 0) {
      const h = 60 * scale, w = h * (img.naturalWidth / img.naturalHeight);
      c.save(); c.translate(bx, by); if (flipX) c.scale(-1, 1);
      c.drawImage(img, -w / 2, -h, w, h); c.restore();
    }

    // 3. Neck scarf
    if (scarf > 0) {
      const scols = ['', '#4cba8e', '#f27686', '#68aef2', '#f6ca4a', '#b08ae8', '#6f9a3c', ...LG.DATA.scarfColors]; // 이끼 초록 (한정) 뒤로 계절 옷의 네 빛깔
      const ny = by - 26 * scale;
      c.fillStyle = scols[scarf] || '#4cba8e';
      c.beginPath(); c.roundRect(bx - 11 * scale, ny - 3.4 * scale, 22 * scale, 6.8 * scale, 3.4 * scale); c.fill();
      const tx = bx + (flipX ? -6 : 6) * scale;
      c.beginPath(); c.roundRect(tx - 3 * scale, ny + 1.5 * scale, 6 * scale, 10 * scale, 2.5 * scale); c.fill();
    }

    // 4. Face accessories
    const ey = by - 38 * scale;
    if (facePart === 1) {
      c.strokeStyle = '#c69434'; c.fillStyle = 'rgba(235,250,255,0.35)'; c.lineWidth = 1.5 * scale;
      for (const s of [-1, 1]) { c.beginPath(); c.arc(bx + s * 6 * scale, ey, 4.6 * scale, 0, Math.PI * 2); c.fill(); c.stroke(); }
      c.beginPath(); c.moveTo(bx - 1.5 * scale, ey); c.lineTo(bx + 1.5 * scale, ey); c.stroke();
    } else if (facePart === 2) {
      c.strokeStyle = '#f25c86'; c.fillStyle = 'rgba(255,168,204,0.72)'; c.lineWidth = 1.7 * scale;
      for (const s of [-1, 1]) { c.beginPath(); c.arc(bx + s * 6.2 * scale, ey, 4.8 * scale, 0, Math.PI * 2); c.fill(); c.stroke(); }
      c.beginPath(); c.moveTo(bx - 1.6 * scale, ey); c.lineTo(bx + 1.6 * scale, ey); c.stroke();
    } else if (facePart === 3) {
      c.fillStyle = 'rgba(255,132,164,0.58)';
      for (const s of [-1, 1]) { c.beginPath(); c.arc(bx + s * 9.5 * scale, ey + 4.5 * scale, 3.8 * scale, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#ffe856'; c.beginPath(); c.arc(bx + 10.5 * scale, ey + 3 * scale, 2.2 * scale, 0, Math.PI * 2); c.fill();
    } else if (facePart === 4) {
      c.fillStyle = '#48ba5e';
      for (const [ox, oy] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) {
        c.beginPath(); c.arc(bx + (9.5 + ox) * scale, ey + (4 + oy) * scale, 1.9 * scale, 0, Math.PI * 2); c.fill();
      }
    } else if (facePart === 5) {
      // 나뭇잎 볼 스티커 (한정): 한쪽 볼에 작은 잎, 다른 볼에 옅은 홍조
      c.fillStyle = 'rgba(255,150,170,0.5)'; c.beginPath(); c.arc(bx - 9.5 * scale, ey + 4.5 * scale, 3.2 * scale, 0, Math.PI * 2); c.fill();
      drawLeafShape(c, bx + 9.5 * scale, ey + 4 * scale, 3.6 * scale, '#5cb85c', '#2f7a3a');
    }

    // 5. Head / Hat accessories
    const cry = hy - 13 * scale;
    if (hatPart === 1) {
      ['#ff92b2', '#ffe060', '#fcf8f0', '#a8d6ff', '#ffa2c2'].forEach((col, i) => {
        const ox = (i - 2) * 6.2 * scale, oy = Math.pow(ox / (16 * scale), 2) * 3.5 * scale;
        c.fillStyle = col; c.beginPath(); c.arc(bx + ox, cry + oy, 4.4 * scale, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#ffe25c'; c.beginPath(); c.arc(bx + ox, cry + oy, 1.6 * scale, 0, Math.PI * 2); c.fill();
      });
    } else if (hatPart === 2) {
      c.fillStyle = '#f8c634'; c.strokeStyle = '#b07a16'; c.lineWidth = 1.4 * scale;
      c.beginPath(); c.roundRect(bx - 11 * scale, cry - 6 * scale, 22 * scale, 10 * scale, 3 * scale); c.fill(); c.stroke();
      for (const ox of [-8, 0, 8]) { c.beginPath(); c.arc(bx + ox * scale, cry - 7 * scale, 3.2 * scale, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#e83e58'; c.beginPath(); c.arc(bx, cry - 1 * scale, 2.8 * scale, 0, Math.PI * 2); c.fill();
    } else if (hatPart === 3) {
      for (const s of [-1, 1]) {
        c.fillStyle = '#fef6f8'; c.strokeStyle = '#a67c86'; c.lineWidth = 1.4 * scale;
        c.beginPath(); c.roundRect(bx + (s * 7.5 - 3.7) * scale, cry - 20 * scale, 7.5 * scale, 18 * scale, 4 * scale); c.fill(); c.stroke();
        c.fillStyle = '#fcb2ca'; c.beginPath(); c.roundRect(bx + (s * 7.5 - 1.8) * scale, cry - 17 * scale, 3.6 * scale, 13 * scale, 2 * scale); c.fill();
      }
    } else if (hatPart === 4) {
      const bpx = bx + 8 * scale, bpy = cry - 2 * scale;
      c.fillStyle = '#f67292'; c.beginPath(); c.arc(bpx - 5.5 * scale, bpy, 4.6 * scale, 0, Math.PI * 2); c.arc(bpx + 5.5 * scale, bpy, 4.6 * scale, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#b04260'; c.beginPath(); c.arc(bpx, bpy, 3 * scale, 0, Math.PI * 2); c.fill();
    } else if (hatPart === 5) {
      const hy2 = cry - 11 * scale + Math.sin(elapsed * 4) * 2 * scale;
      c.strokeStyle = '#ffe262'; c.lineWidth = 2.6 * scale;
      c.beginPath(); c.roundRect(bx - 13 * scale, hy2 - 4 * scale, 26 * scale, 8 * scale, 4 * scale); c.stroke();
    } else if (hatPart === 6) {
      // 새싹 머리핀 (한정): 금빛 핀 위로 돋은 두 장의 새싹
      const sx = bx + 6 * scale;
      c.strokeStyle = '#3f8f3f'; c.lineWidth = 1.6 * scale;
      c.beginPath(); c.moveTo(sx, cry + 1 * scale); c.lineTo(sx, cry - 7 * scale); c.stroke();
      c.fillStyle = '#7ed05a';
      for (const s of [-1, 1]) { c.beginPath(); c.arc(sx + s * 3.5 * scale, cry - 9 * scale, 3.6 * scale, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#f2c230'; c.beginPath(); c.arc(sx, cry + 1.5 * scale, 2.2 * scale, 0, Math.PI * 2); c.fill();
    } else if (hatPart === 7) {
      // 황금 나뭇잎 월계관 (박물관 완성 보상): 금빛 잎 일곱 장이 머리를 두른다
      for (let i = 0; i < 7; i++) {
        const ox = (i - 3) * 5.2 * scale, oy = Math.pow(ox / (16 * scale), 2) * 3.5 * scale;
        drawLeafShape(c, bx + ox, cry + oy, 3.8 * scale, '#f2c230', '#a87808');
      }
      c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(bx, cry - 1 * scale, 2 * scale, 0, Math.PI * 2); c.fill();
    } else if (hatPart === 8) {
      // 벚꽃 밀짚모자 (봄 옷): 넓은 챙과 분홍 띠, 벚꽃 한 송이
      c.fillStyle = '#f2d894'; c.strokeStyle = '#b8964a'; c.lineWidth = 1.3 * scale;
      c.beginPath(); c.roundRect(bx - 19 * scale, cry + 1 * scale, 38 * scale, 5 * scale, 2.5 * scale); c.fill(); c.stroke();
      c.beginPath(); c.roundRect(bx - 11 * scale, cry - 9 * scale, 22 * scale, 11 * scale, 6 * scale); c.fill(); c.stroke();
      c.fillStyle = '#f58ab0'; c.fillRect(bx - 11 * scale, cry - 1.5 * scale, 22 * scale, 3 * scale);
      c.fillStyle = '#ffd0e0'; for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5; c.beginPath(); c.arc(bx + 8 * scale + Math.cos(a) * 2.6 * scale, cry - 1 * scale + Math.sin(a) * 2.6 * scale, 2 * scale, 0, Math.PI * 2); c.fill(); }
    } else if (hatPart === 9) {
      // 조개 머리띠 (여름 옷): 물빛 띠 위의 부채꼴 조개
      c.strokeStyle = '#58c0d8'; c.lineWidth = 2.6 * scale;
      c.beginPath(); c.arc(bx, cry + 6 * scale, 14 * scale, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
      c.fillStyle = '#fff0e0'; c.strokeStyle = '#e0a888'; c.lineWidth = 1.2 * scale;
      c.beginPath(); c.moveTo(bx + 7 * scale, cry - 3 * scale); c.arc(bx + 7 * scale, cry - 3 * scale, 6.5 * scale, Math.PI * 1.1, Math.PI * 1.9); c.closePath(); c.fill(); c.stroke();
      for (const a of [1.3, 1.5, 1.7]) { c.beginPath(); c.moveTo(bx + 7 * scale, cry - 3 * scale); c.lineTo(bx + 7 * scale + Math.cos(Math.PI * a) * 6 * scale, cry - 3 * scale + Math.sin(Math.PI * a) * 6 * scale); c.stroke(); }
    } else if (hatPart === 10) {
      // 도토리 모자 (가을 옷): 비늘 무늬 깍정이와 꼭지
      c.fillStyle = '#9a6a38'; c.strokeStyle = '#5e3c1a'; c.lineWidth = 1.4 * scale;
      c.beginPath(); c.arc(bx, cry + 2 * scale, 13 * scale, Math.PI, Math.PI * 2); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = '#7a4e24'; c.lineWidth = 1 * scale;
      for (const ox of [-7, 0, 7]) { c.beginPath(); c.arc(bx + ox * scale, cry - 3 * scale, 3.4 * scale, 0, Math.PI); c.stroke(); }
      c.strokeStyle = '#5e3c1a'; c.lineWidth = 2 * scale; c.beginPath(); c.moveTo(bx, cry - 11 * scale); c.lineTo(bx + 2 * scale, cry - 16 * scale); c.stroke();
    } else if (hatPart === 11) {
      // 털방울 모자 (겨울 옷): 하늘빛 털모자와 흰 방울
      c.fillStyle = '#7ab4e8'; c.strokeStyle = '#3e6ea8'; c.lineWidth = 1.4 * scale;
      c.beginPath(); c.arc(bx, cry + 2 * scale, 12.5 * scale, Math.PI, Math.PI * 2); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#ffffff'; c.strokeStyle = '#c8d8ea';
      c.beginPath(); c.roundRect(bx - 14 * scale, cry - 1 * scale, 28 * scale, 5.5 * scale, 2.7 * scale); c.fill(); c.stroke();
      c.beginPath(); c.arc(bx, cry - 13 * scale, 4.6 * scale, 0, Math.PI * 2); c.fill(); c.stroke();
    }
  }

  function drawHuman(p, isOnline, tagDrop = 0) {
    const by = p.y - Math.abs(Math.sin(p.walk)) * 3.8;
    ctx.fillStyle = 'rgba(20,48,24,0.24)'; ctx.beginPath(); ctx.arc(p.x, p.y + 4, 14.5, 0, Math.PI * 2); ctx.fill();
    drawCharacterWithParts(ctx, p.x, by + 6, p, 1.0, p.fx < -0.25);
    if (p.emote) drawEmoteBadge(p.x + 20, by - 54, p.emote);
    drawNameplate(p.x, p.y + 15 + tagDrop, p.name, isOnline);
  }

  function drawFishingLine() {
    if (!fishing) return;
    ctx.strokeStyle = 'rgba(245,250,255,0.85)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(player.x + player.fx * 22, player.y - 24); ctx.lineTo(fishing.bx, fishing.by); ctx.stroke();
    ctx.fillStyle = '#eb4c44'; ctx.beginPath(); ctx.arc(fishing.bx, fishing.by, 5, 0, Math.PI * 2); ctx.fill();
    if (fishing.biting) { ctx.fillStyle = '#ffe048'; ctx.beginPath(); ctx.arc(fishing.bx, fishing.by - 22, 12, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#b42a18'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', fishing.bx, fishing.by - 16); }
  }

  function drawNameplate(x, y, name, isOnline) {
    // 글자 크기 설정을 따른다 (보통이면 예전 그대로).
    const k = textMul(), grow = (k - 1) * 11;
    const w = Math.max(52, name.length * 11 * k + 22);
    ctx.fillStyle = isOnline ? 'rgba(46,132,118,0.88)' : 'rgba(72,56,44,0.82)';
    roundRect(x - w / 2, y - 9 - grow, w, 18 + grow, 9); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `600 ${11 * k}px "Noto Sans KR", sans-serif`; ctx.textAlign = 'center'; ctx.fillText(name, x, y + 4 - grow * 0.2);
  }

  /** 말풍선. 긴 말은 여러 줄로 나눠서 글이 풍선 밖으로 넘치지 않게 한다 (줄이 늘면 풍선이 위로 자란다). */
  /** 말풍선 하나의 글 줄과 네모를 잰다 (그리지는 않는다). 네모는 화면에 보이는 범위 안으로 옮긴 자리다. */
  function bubbleMeasure(x, y, speaker, text) {
    const label = `${speaker}: ${text}`;
    const k = textMul(), grow = Math.round((k - 1) * 15);
    ctx.font = `600 ${11.5 * k}px "Noto Sans KR", sans-serif`;
    const MAX = 256, LINE = 15 + grow;
    const wide = (t) => ctx.measureText(t).width > MAX;
    const lines = [];
    let line = '';
    for (const word of label.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && wide(next)) { lines.push(line); line = word; } else line = next;
      // 띄어쓰기 없이 아주 긴 말은 글자 단위로 끊는다.
      while (line.length > 1 && wide(line)) {
        let cut = line.length - 1;
        while (cut > 1 && wide(line.slice(0, cut))) cut--;
        lines.push(line.slice(0, cut));
        line = line.slice(cut);
      }
    }
    if (line) lines.push(line);
    let widest = 0;
    for (const l of lines) widest = Math.max(widest, ctx.measureText(l).width);
    const w = Math.max(110, widest + 24);
    const extra = (lines.length - 1) * LINE;
    // 좁은 화면(휴대폰)에서도 말풍선이 화면 가장자리에서 잘리지 않게, 보이는 범위 안으로 옮겨 그린다.
    const halfView = window.innerWidth / (2 * viewZoom);
    const lo = camX - halfView + w / 2 + 6, hi = camX + halfView - w / 2 - 6;
    if (lo <= hi && Math.abs(x - camX) <= halfView) x = Math.min(hi, Math.max(lo, x));
    return { x, y, w, extra, grow, lines, l: x - w / 2, r: x + w / 2, t: y - 14 - grow - extra, b: y + 12 };
  }
  /** 말풍선들을 자리 잡아 그린다. jobs 는 앞의 것이 먼저 자리를 잡는다 (내 말이 맨 앞). avoid 는 가리지 않을 네모들(내 캐릭터). */
  function drawBubbles(jobs, avoid) {
    const boxes = jobs.map(j => Object.assign(bubbleMeasure(j.x, j.y, j.name, j.text), { own: j.own }));
    const shift = bubblePlace(boxes, avoid);
    bubbleRects = boxes.map((m, i) => ({ name: jobs[i].name, own: !!jobs[i].own, l: m.l, r: m.r, t: m.t + shift[i], b: m.b + shift[i] }));
    bubbleRects.avoid = avoid;
    // 겹쳐도 내 말이 맨 위에 오도록 뒤에서부터 그린다.
    for (let i = jobs.length - 1; i >= 0; i--) {
      const m = boxes[i], y = m.y + shift[i], LINE = 15 + m.grow;
      ctx.font = `600 ${11.5 * textMul()}px "Noto Sans KR", sans-serif`;
      ctx.fillStyle = jobs[i].bg; roundRect(m.x - m.w / 2, y - 14 - m.grow - m.extra, m.w, 26 + m.grow + m.extra, 12); ctx.fill();
      ctx.strokeStyle = '#ba9a6e'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#483426'; ctx.textAlign = 'center';
      m.lines.forEach((l, k) => ctx.fillText(l, m.x, y + 3 - m.extra + k * LINE));
    }
  }

  function renderMinimap() {
    const cw = mmCanvas.width / MAP_W, ch = mmCanvas.height / MAP_H;
    const sid = SEASONS[seasonIdx].id;
    const gc = sid === 'autumn' ? '#ceb25c' : sid === 'winter' ? '#e8f2f8' : '#7ac866';
    const cols = ['#4cb6d4', '#f2deaa', gc, '#d8b888', '#ecdaaa', '#56bce2', '#ae7a4c', '#ae7a4c', '#449048', '#daac44', '#eabc76', '#ce624c', '#f0f8ff', '#7084a2'];
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) { mmCtx.fillStyle = cols[map[y][x]] || '#4cb6d4'; mmCtx.fillRect(x * cw, y * ch, cw + 0.5, ch + 0.5); }
    mmCtx.font = '700 9px "Noto Sans KR", sans-serif'; mmCtx.textAlign = 'center';
    const tag = (x, y, txt, col) => {
      mmCtx.fillStyle = 'rgba(255,250,238,0.82)';
      mmCtx.beginPath(); mmCtx.roundRect(x - 21, y - 6.5, 42, 13, 6); mmCtx.fill();
      mmCtx.fillStyle = col; mmCtx.fillText(txt, x, y + 3);
    };
    tag(mmCanvas.width / 2, 11, '북·설산', '#2a4880');
    tag(mmCanvas.width / 2, mmCanvas.height - 10, '남·다도해', '#1c6c94');
    tag(25, mmCanvas.height / 2, '서·투기장', '#9c3e1c');
    tag(mmCanvas.width - 25, mmCanvas.height / 2, '동·농장', '#2a6c26');
    villagers.forEach(v => { mmCtx.fillStyle = '#f48470'; mmCtx.beginPath(); mmCtx.arc((v.x / (MAP_W * TILE)) * mmCanvas.width, (v.y / (MAP_H * TILE)) * mmCanvas.height, 2.5, 0, Math.PI * 2); mmCtx.fill(); });
    // 농장지기: 알릴 일이 있으면 금빛, 아니면 초록 점
    mmCtx.fillStyle = farmKeeperAlert() ? '#ffb41e' : '#3e9a4a'; mmCtx.beginPath(); mmCtx.arc((keeper.x / (MAP_W * TILE)) * mmCanvas.width, (keeper.y / (MAP_H * TILE)) * mmCanvas.height, 3, 0, Math.PI * 2); mmCtx.fill();
    // 축제지기: 알릴 일이 있으면 금빛, 아니면 분홍 점
    mmCtx.fillStyle = festAlert() ? '#ffb41e' : '#e8709a'; mmCtx.beginPath(); mmCtx.arc((host.x / (MAP_W * TILE)) * mmCanvas.width, (host.y / (MAP_H * TILE)) * mmCanvas.height, 3, 0, Math.PI * 2); mmCtx.fill();
    // 남쪽 섬마을 음악당 악사 소라: 알릴 일이 있으면 금빛, 아니면 바다빛 점
    mmCtx.fillStyle = musicAlert() ? '#ffb41e' : '#52a8d4'; mmCtx.beginPath(); mmCtx.arc((musician.x / (MAP_W * TILE)) * mmCanvas.width, (musician.y / (MAP_H * TILE)) * mmCanvas.height, 3, 0, Math.PI * 2); mmCtx.fill();
    // 북쪽 설산 나뭇잎 박물관의 박물관지기 솔: 알릴 일이 있으면 금빛, 아니면 솔잎빛 점
    mmCtx.fillStyle = journalKeeperAlert() ? '#ffb41e' : '#5a8a5a'; mmCtx.beginPath(); mmCtx.arc((sol.x / (MAP_W * TILE)) * mmCanvas.width, (sol.y / (MAP_H * TILE)) * mmCanvas.height, 3, 0, Math.PI * 2); mmCtx.fill();
    // 온천 손님 산장의 산장지기 다래: 알릴 일이 있으면 금빛, 아니면 단풍빛 점
    mmCtx.fillStyle = decorKeeperAlert() ? '#ffb41e' : '#c8643c'; mmCtx.beginPath(); mmCtx.arc((darae.x / (MAP_W * TILE)) * mmCanvas.width, (darae.y / (MAP_H * TILE)) * mmCanvas.height, 3, 0, Math.PI * 2); mmCtx.fill();
    // 원격 접속 플레이어 (청록 점 + 흰 테두리, 데스크톱 미니맵과 일치)
    for (const r of remotes.values()) {
      if (r.simulated && !showDemoVisitors) continue;
      const rx = (r.x / (MAP_W * TILE)) * mmCanvas.width, ry = (r.y / (MAP_H * TILE)) * mmCanvas.height;
      mmCtx.fillStyle = '#38d6b6'; mmCtx.beginPath(); mmCtx.arc(rx, ry, 3, 0, Math.PI * 2); mmCtx.fill();
      mmCtx.strokeStyle = '#ffffff'; mmCtx.lineWidth = 1; mmCtx.stroke();
    }
    mmCtx.fillStyle = '#ffe03a'; mmCtx.beginPath(); mmCtx.arc((player.x / (MAP_W * TILE)) * mmCanvas.width, (player.y / (MAP_H * TILE)) * mmCanvas.height, 4, 0, Math.PI * 2); mmCtx.fill();
  }

  // 도구 막대 위의 한 줄 안내: 지금 든 도구와 서 있는 곳에서 능력치가 주는 효과
  const contextHintEl = document.getElementById('contextHint');
  let lastContextHint = null;
  let lastDockLine = '';
  function updateContextHint() {
    if (!contextHintEl) return;
    // 첫 안내: 좁은 화면에서는 도구 줄 아래의 도움말 줄 자리에(더해지는 넓이 없음), 넓은 화면에서는 다른 안내가 없을 때 이 줄에 보인다.
    const card = isIndoors || arena.spectating || musicPlay ? null : LT.guideCard(story, touchUi());
    const narrow = compactUi();
    const own = hintForDevice(contextHint(), touchUi());
    const hint = own || (card && !narrow ? `${card.head} — ${card.text}` : null);
    // 좁은 화면의 별똥별 밤: 첫 안내가 없을 때는 도움말 줄이 지금 별똥별 소식을 적는다 (줄이 늘지 않는다).
    const starLine = narrow && !card ? advTeaser() : null;
    const dockLine = card && narrow ? card.line : (starLine || '');
    if (hint === lastContextHint && dockLine === lastDockLine) return;
    lastContextHint = hint;
    lastDockLine = dockLine;
    contextHintEl.textContent = hint || '';
    contextHintEl.classList.toggle('hidden', !hint);
    contextHintEl.classList.toggle('guide', !own && !!hint);
    const dock = document.getElementById('dockHint'), dockText = document.getElementById('dockGuide');
    if (dock && dockText) { dockText.textContent = dockLine; dock.classList.toggle('guide', !!dockLine); dock.classList.toggle('star', !!starLine); }
  }

  updateStatusHud();
  if (cameFromOldBalance) {
    // 밸런스 개편 전 저장 데이터로 이어서 하는 경우: 능력치와 벨은 그대로 두고 한 번만 알려 준다.
    const notice = '밸런스 개편 안내: 이제 능력치가 낚시·채집·농장·투기장·상점·콘테스트 성과에 반영돼요. 수집품 가격표도 새로 맞췄어요!';
    pushDiary(notice);
    addChat('육성', `${notice} (육성 창의 '능력 효과' 탭에서 확인해 보세요)`, true);
    saveProgress();
  }

  if (growth.pendingDuel) {
    // 대련 장면이 끝나기 전에 창을 닫았던 경우: 정해져 있던 결과를 이어서 반영한다.
    const out = arenaDuelFinish(growth.pendingDuel);
    addChat('투기장', `지난 대련의 결과예요. ${out.msg}`, true);
    showToast(out.msg);
    saveProgress();
    updateStatusHud();
  }

  // 주소 끝에 ?open=growth&tab=2 처럼 적으면 그 창을 연 채로 시작한다 (화면 점검용).
  // ?open=arena&at=fight 처럼 적으면 투기장 관전 장면에서 시작한다.
  {
    const params = new URLSearchParams(window.location.search);
    const openId = { growth: 'modalGrowth', shop: 'modalShop', bag: 'modalBag' }[params.get('open')];
    if (openId) {
      growthTab = Math.max(0, Math.min(3, parseInt(params.get('tab') || '0', 10) || 0));
      openModal(openId);
    } else if (params.get('open') === 'arena') {
      arenaOpenAtStart(params.get('at'));
    } else if (params.get('open') === 'quest' || params.get('open') === 'farm') {
      // ?open=quest (퀘스트 창), ?open=quest&at=ready|deliver|mid|orders|wait|done (꾸민 장면), ?open=farm (농장지기 앞)
      farmOpenAtStart(params.get('open') === 'quest', params.get('at'));
    } else if (params.get('open') === 'festival' || params.get('open') === 'stage') {
      // ?open=festival (축제 창), ?open=stage (축제 무대 앞), &at=new|mid|offer|ready|full|wait|gold|show, &season=0~3
      festOpenAtStart(params.get('open') === 'festival', params.get('at'), params.get('season'));
    } else if (params.get('open') === 'music' || params.get('open') === 'musichall') {
      // ?open=music (음악당 창), ?open=musichall (음악당 앞), &at=new|mid|rest|master|play|free|result
      musicOpenAtStart(params.get('open') === 'music', params.get('at'));
    } else if (params.get('open') === 'journal' || params.get('open') === 'museum') {
      // ?open=journal (수첩 창), ?open=museum (박물관 앞), &at=new|mid|donate|full|shop|done (items · room 은 한정 물건 점검용)
      journalOpenAtStart(params.get('open') === 'journal', params.get('at'));
    } else if (params.get('open') === 'album' || params.get('open') === 'rival') {
      // ?open=album (수첩의 앨범 탭), &at=new|ready|ending|confirm|full, ?open=rival (도전 탭의 라이벌 띠)
      albumOpenAtStart(params.get('open'), params.get('at'));
    } else if (params.get('open') === 'story') {
      // ?open=story (수첩의 주민 탭), &at=guide|request|turn|gift|bday|house|visitor|shop|look
      storyOpenAtStart(params.get('at'));
    } else if (params.get('open') === 'decor') {
      // ?open=decor (수첩의 꾸미기 탭), &at=new|rate|lodge|pick|room|empty|flower|garden|outfit|worn|door
      decorOpenAtStart(params.get('at'));
    } else if (params.get('open') === 'friends') {
      // ?open=friends (멀티 창의 섬 자랑 · 방명록), &at=market|card|inbox|book
      friendsOpenAtStart(params.get('at'));
    } else if (params.get('open') === 'adventure') {
      // ?open=adventure (수첩의 모험 탭), &at=new|trip|camp|result|fail|star|beach|craft|items
      advOpenAtStart(params.get('at'));
    } else if (saveNotice) {
      // 저장을 읽지 못했거나 일부를 고쳐 읽었으면: 무슨 일이 있었고 원본을 어디에 두었는지 먼저 알린다.
      saveOpenModal();
    } else if (journalSeeded >= 0) {
      // 수첩이 처음 생긴 날: 가방에 있던 수집품을 도감에 옮겨 적었다고 알린다.
      showToast(LC.seedToast(journalSeeded), 5200);
    }
    updateSavePill();
    // 이 기기에서 한 번: 저장을 오래 지켜 달라고 청하고, iPhone · iPad 의 Safari 에는 홈 화면 안내를 보여 준다.
    if (!params.get('open')) saveDeviceStart();
  }

  // 화면 구석에 지금 버전을 적어 둔다 (새 버전이 반영됐는지 눈으로 확인하는 용도).
  {
    const tag = document.getElementById('buildTag');
    if (tag && window.LEAF_BUILD) tag.textContent = `버전 ${window.LEAF_BUILD}`;
  }
  // 게임을 켜 둔 사이에 새 버전이 올라오면 한 번 알려 준다 (버튼은 index.html 의 버전 확인이 띄운다).
  {
    const tellUpdate = () => showToast('새 버전이 올라왔어요! 왼쪽 위의 "새 버전 받기"를 누르면 바로 바뀌어요. (진행 상황은 그대로예요)');
    if (window.LEAF_UPDATE) tellUpdate();
    if (typeof window.addEventListener === 'function') window.addEventListener('leaf-update', tellUpdate);
  }

  // 자동 점검(tools/web_smoke.mjs)이 게임 규칙을 직접 불러 볼 수 있게 하는 훅. 평소에는 아무 일도 하지 않는다.
  if (typeof window.__LEAF_TEST__ === 'function') {
    window.__LEAF_TEST__({
      B, player, timeIdx: () => timeIdx, roomWindow: advRoomWindow, trees, flowers, furniture, butterflies, villagers, drops: () => drops, ACTIVITIES, CONTESTS, TILE,
      state: () => ({ growth, bells, inventory, ownedFurn, ownedIndoor, house, profile, fishing, activeTool, schedActiveSlot, isIndoors, seasonIdx, growthTab, farmReadyAt }),
      setBells: (v) => { bells = v; },
      patchGrowth: (patch) => { Object.assign(growth, patch); },
      setSeasonIdx: (i) => { settings.season = i + 1; seasonIdx = i; netRefresh(i); },
      setGrowthTab: (i) => { growthTab = i; },
      performAction, selectTool, update, render, openModal, closeModals, toggleHouse, isBlocked, isOutdoorTileOccupied, talkTarget, hintForDevice,
      normalizeHouse, normalizeOwnedFurn, normalizeOwnedIndoor, normalizeProfile,
      enterContest, startSchedule, resetGrowth, contextHint, updateContextHint, saveProgress, loadProgress,
      activityPreview, activityLabel, growthRank, tileAt, fishSpotAt, farmReady, remotes,
      // 동쪽 농장 퀘스트
      FQ, keeper,
      farm: {
        state: farmQ, rank: farmRank, inRegion: farmInRegion, bag: farmBagCounts, give: farmGiveCrop, nearWhat: farmNearWhat,
        claimReady: farmClaimReady, orderOpen: farmOrderOpen, orderReady: farmOrderReady, alert: farmKeeperAlert,
        claim: farmClaim, deliverOrder: farmDeliverOrder, talk: farmTalkKeeper, visit: farmGoVisit,
        tracker: farmTracker, teaser: farmTeaser, updateHud: updateFarmHud, renderModal: renderQuestModal,
      },
      // 계절 축제 한마당
      FS, host,
      festival: {
        state: festQ, rank: festRank, card: festCard, stamps: festStamps, stageWait: festStageWait, inPlaza: festInPlaza,
        spirit: festSpirit, base: festBase, alert: festAlert, offerReady: festOfferReady, stageReady: festStageReady,
        record: festRecord, apply: festApply, offer: festOffer, perform: festPerform, fireworkButton: festFireworkButton,
        nearHost: festNearHost, talk: festTalkHost, visit: festGoVisit, open: festOpenModal, toggle: festToggleModal,
        tracker: festTracker, tick: festTick, show: () => festShow, updateHud: updateFestHud, renderModal: renderFestivalModal,
        openAtStart: festOpenAtStart,
      },
      // 남쪽 섬마을 음악당
      MU, musician,
      music: {
        state: musicQ, rest: musicRest, inSouth: musicInSouth, near: musicNearNpc, alert: musicAlert, jam: musicJamOn,
        talk: musicTalkNpc, open: musicOpenModal, toggle: musicToggleModal, select: musicSelect, buy: musicBuy,
        start: musicStart, press: musicPress, stop: musicStop, finish: musicFinish, tick: musicTick, now: musicNow,
        play: () => musicPlay, inst: () => musicInst, notes: () => musicNotes, teaser: musicTeaser, hype: () => musicHype,
        updateHud: updateMusicHud, renderModal: renderMusicModal, onRemote: musicOnRemote, openAtStart: musicOpenAtStart,
      },
      // 나뭇잎 수첩 (섬 도감 · 박물관 · 오늘의 할 일 · 스탬프 교환)
      LC, LD, sol,
      journal: {
        state: () => journal, set: (j) => { journal = normalizeJournal(j); }, normalize: normalizeJournal, bag: journalBag,
        todayNo: journalTodayNo, setTz: (m) => { journalTzOverride = m; }, seeded: () => journalSeeded, seed: journalSeedFromBag,
        discover: journalDiscover, mercyPick: journalMercyPick, event: journalEvent, visit: journalVisit, tick: journalTick,
        donatable: journalDonatable, inNorth: journalInNorth, alert: journalAlert, keeperAlert: journalKeeperAlert,
        near: journalNearKeeper, talk: journalTalkKeeper, goVisit: journalGoVisit, donate: journalDonate, donateAll: journalDonateAll,
        buy: journalBuy, open: journalOpenModal, key: journalKey, setTab: journalSetTab, tab: () => journalTab, isOpen: journalModalOpen,
        teaser: journalTeaser, updateHud: updateJournalHud, renderModal: renderJournalModal, openAtStart: journalOpenAtStart,
        partLocked: journalPartLocked, queue: () => journalQueue, give: (name, n = 1) => { let note = ''; for (let i = 0; i < n; i++) note = addItem(name, ITEM_BASE_PRICE.get(name) || 0) || note; return note; },
      },
      // 저장 지킴이 (읽지 못한 저장의 원본 보관 · 지난 정상 저장 · 되돌리기)
      LS,
      save: {
        info: () => saveInfo, hold: () => saveHold, notice: () => saveNotice, view: () => saveView, flash: () => saveFlash,
        open: saveOpenModal, isOpen: saveModalOpen, action: saveAction, render: renderSaveModal, kept: saveKeptList,
        openMove: saveOpenMove, importCheck: saveImportCheck, importFile: saveImportFile, pending: () => saveImport, homeCase: saveHomeCase,
        deviceStart: saveDeviceStart, device: saveDeviceRead, persist: () => savePersist, currentText: saveCurrentText,
      },
      // 주민 이야기
      LT,
      story: {
        state: () => story, set: (raw) => { story = LT.normalize(raw); storyRefresh(); }, fresh: () => { story = LT.emptyState(true); },
        day: storyDay, ctx: storyCtx, refresh: storyRefresh, tick: storyTick, open: storyOpen, act: storyAct, isOpen: storyModalOpen,
        who: () => storyWho, view: () => storyView, window: () => (storyWho ? LT.windowOf(story, storyWho, storyView, storyCtx()) : null),
        hand: storyHand, guide: storyGuide, carry: storyCarry, event: storyEvent, song: storySong, enterHome: storyEnterHome,
        room: () => visitRoom, visitor: () => storyVis, marks: () => storyMarks, looks: () => storyLooks, nearVisitor: storyNearVisitor,
        door: storyDoor, placed: storyPlaced, addFriend: storyAddFriend, tabHtml: storyTabHtml, tabClick: storyTabClick, line: storyLine,
        shift: (ms) => { advNowShift += ms; }, rows: storyRows, hostHit: storyHostHit, rugAt: () => { const { ox, oy } = roomOrigin(); return roomToScreen(ox + 5 * ROOM_TILE, oy + (ROOM_H - 0.5) * ROOM_TILE); },
      },
      // 꾸미기와 벨 쓸 곳 (섬 평가 · 손님 숙소 · 꽃 교배 · 계절 옷)
      LG, darae,
      decor: {
        state: () => decor, set: (raw) => { const f = LG.normalizeFull(raw); decor = f.state; for (const id of f.refund) if (id in ownedIndoor) ownedIndoor[id]++; },
        view: () => decorView, ctx: decorCtx, day: decorDay, act: decorAct, open: decorOpen, apply: decorApply, worn: decorWorn, tend: decorTend,
        nearKeeper: decorNearKeeper, nearDoor: decorNearDoor, talk: decorTalkKeeper, door: decorDoor, enterRoom: decorEnterRoom, room: () => lodgeRoom,
        roomClick: decorRoomClick, tabHtml: decorTabHtml, model: () => LG.tabModel(decor, decorView, decorCtx()), openAtStart: decorOpenAtStart,
        partAllowed, roomView, guestAt: () => roomToScreen(roomOrigin().ox + LG.GUEST_AT[0] * ROOM_TILE, roomOrigin().oy + (LG.GUEST_AT[1] - 0.5) * ROOM_TILE),
        tileAt: (gx, gy) => roomToScreen(roomOrigin().ox + (gx + 0.5) * ROOM_TILE, roomOrigin().oy + (gy + 0.5) * ROOM_TILE),
        alert: decorKeeperAlert, tick: decorTick, brush: (id) => { indoorBrush = id; }, pickFlower: (id) => { selectedFlower = id; }, roomTheme: roomThemeSet,
        furnIds: FURNITURE_TYPES.map(f => f.id), flowerIds: FLOWERS.map(f => f.id),
      },
      // 성장 엔딩·앨범 · 콘테스트 라이벌
      LE, LR,
      ending: {
        album: () => album, setAlbum: (a) => { album = LE.normalizeAlbum(a); }, input: endingInput, rv: endingRv, alert: albumAlert,
        tick: endingTick, hold: endingHold, snooze: endingSnooze, setView: endingSetView, view: () => albumView, stay: endingStay,
        newGeneration: endingNewGeneration, html: albumHtml, openAtStart: albumOpenAtStart, normalizeGrowth,
        rivalAfter: rivalAfterContest, rivalReply, rivalSay: () => rivalSay, rivalStrip: rivalStripHtml, setJournal: (patch) => { Object.assign(journal, patch); },
      },
      // 친구와 함께: 특산물 시세 · 섬 자랑 · 방명록
      LF,
      friends: {
        state: () => friends, set: (raw) => { friends = LF.normalize(raw); }, day: friendsDay, tick: friendsTick, sync: friendsSync, rows: friendsRows,
        src: friendsSrc, html: friendsHtml, marketHtml: friendsMarketHtml, render: friendsRender, click: friendsClick, show: friendsShow, praise: friendsPraise,
        onCard: friendsOnCard, onPraise: friendsOnPraise, inbox: () => friendsInbox, roomEnded: friendsRoomEnded, savePng: friendsSavePng,
        pick: (st, ln) => { friendsStamp = st; friendsLine = ln; }, shown: () => friendsShownOnce, me: () => localId, leaveRoom, roomEndedText: roomEnded,
      },
      // 모험: 탐험 수행 · 별똥별 밤 · 제작·요리
      LX, LN, LK,
      adv: {
        explore: () => explore, stars: () => stars, craft: () => craftBox,
        set: (e, st, c) => { explore = LX.normalize(e); stars = LN.normalize(st); craftBox = LK.normalize(c); },
        now: advNow, today: advToday, shift: (ms) => { advNowShift = ms; }, view: () => advView, setView: advSetView, key: advKey,
        start: advStart, choose: advChoose, camp: advCamp, openChest: advOpenChest, leave: advLeave, close: advClose,
        visit: advGoVisit, nearTrail: advNearTrail, handTrail: advHandTrail, sky: advSky, skyLabel: advSkyLabel, openTrail: advOpenTrail, inRegion: advInRegion, mealPick: (d) => { advMealPick = d; },
        wish: advWish, nightOpen: advNightOpen, onRemoteSparkle: advOnRemoteSparkle, goBeach: advGoBeach, pickNear: advPickNear,
        dayCheck: advDayCheck, tick: advTick, make: advMake, sell: advSellMat, shakePine: advShakePine, bagHave: advBagHave,
        cropWanted: advCropWanted, alert: advAlert, teaser: advTeaser, updateHud: updateAdvHud, html: advHtml, click: advClick,
        openAtStart: advOpenAtStart, progress: advProgress, learned: () => advLearned, beachPos: advBeachPos, trailPos: advTrailPos,
      },
      // 좁은 화면의 접는 메뉴 · 채팅 · 감정표현
      fold: { menu: foldMenu, chat: foldChat, emote: foldEmote, closeAll: foldCloseAll, isOpen: foldOpen, dots: foldDots, unread: () => chatUnread, compact: compactUi, device: foldDevice, touchUi, addChat, showToast, FINGER_RULES },
      // 계절 · 날씨 · 명절 · 설정
      LY,
      seasons: {
        state: () => seasons, settings: () => settings, day: seasonsDay, own: seasonOwn, pick: seasonPick, room: seasonRoom, roomLeave: seasonRoomLeave,
        roomSeason: () => roomSeason, weather: weatherNow, look: weatherLook, tick: (dt) => { seasonsClock = 0; seasonsTick(dt); }, claim: seasonsClaim,
        discover: seasonsDiscover, dexHtml: seasonsDexHtml, netRefresh, butterflies: () => butterflies, landFish: (typeof landFish === 'function' ? landFish : null),
        openSettings, settingsClick, settingsApply, settingsSave, settingsRead, render: renderSettingsModal, motionLow, textMul, KEY: SETTINGS_KEY,
      },
      // 말풍선 차례와 자리 잡기
      bubbles: { MAX: NPC_BUBBLE_MAX, WAIT: BUBBLE_WAIT_SECS, count: npcBubbleCount, speakers: npcSpeakers, ambient: sayAmbient, reply: sayReply, turns: bubbleTurns, place: bubblePlace, rects: () => bubbleRects },
      // 투기장 관전 모드
      S,
      arena: {
        state: () => arena,
        now: arenaNow, tick: arenaTick, scene: arenaScene, hud: arenaHudData, teaser: arenaTeaser, updateHud: updateArenaHud,
        toggle: arenaToggleSpectate, enter: arenaEnterSpectate, exit: arenaExitSpectate, goWatch: arenaGoWatch,
        challenge: arenaChallenge, skip: arenaSkip, cheer: arenaCheer, predict: arenaPredict,
        onRemoteDuel: arenaOnRemoteDuel, camera: () => ({ camX, camY, viewZoom }),
      },
    });
  }

  function loop(now) {
    const rawDt = Math.max(0, (now - lastTime) / 1000);
    const dt = Math.min(0.05, rawDt);
    lastTime = now;
    if (rawDt > 0.25 && musicPlaying() && musicPlay.sess.song >= 0 && musicPlay.hiddenAt === null) {
      musicPlay.start += (rawDt - dt) * 1000;
    }
    update(dt);
    render();
    updateContextHint();
    updateArenaHud();
    updateFarmHud();
    updateFestHud();
    updateMusicHud();
    updateJournalHud();
    updateAdvHud();
    foldDots();
    albumDrawScene();
    advDrawScene();
    rivalDrawFaces();
    const profEl = document.getElementById('modalProfile');
    if (profEl && !profEl.classList.contains('hidden')) {
      const pc = document.getElementById('portraitCanvas');
      if (pc) {
        const pCtx = pc.getContext('2d');
        pCtx.clearRect(0, 0, pc.width, pc.height);
        drawCharacterWithParts(pCtx, pc.width / 2, pc.height - 12, player, 1.45, false);
      }
    }
    requestAnimationFrame(loop);
  }
  foldInit();
  bubbleTurns(0); // 첫 장면부터 주민 말풍선이 둘을 넘지 않게, 그리기 전에 한 번 차례를 정한다
  requestAnimationFrame(loop);
})();
