// 나뭇잎 섬 이야기 - GitHub Pages 멀티플레이어 동물의 숲 스타일 게임
// 집 내부 인테리어 꾸미기 + 계절별 축제 이벤트 + Web Audio 배경음악 & 효과음 포함
(() => {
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
      desc: '내 집, 도토리 상점, 축제 광장과 동물 친구들이 사는 평화로운 본섬이에요.',
    },
    {
      id: 'east', name: '동쪽 · 평원 숲 농장', bg: '#eaf6d4', fg: '#44802c',
      tx: 56.5, ty: 27.0,
      desc: '푸른 평원과 울창한 숲 사이에 황금 밀·당근·호박 밭이 펼쳐진 풍요로운 농장 지대! 밭에서 Space/E로 농작물을 수확해 보세요.',
    },
    {
      id: 'west', name: '서쪽 · 사막 투기장', bg: '#feeed2', fg: '#b06222',
      tx: 11.5, ty: 27.0,
      desc: '뜨거운 해변과 황금빛 사막 한가운데에 세워진 고대 석조 전투 투기장! 투기장 중앙에서 Space/E로 무술 대련을 펼칠 수 있어요.',
    },
    {
      id: 'south', name: '남쪽 · 다도해 바다', bg: '#d8f4fc', fg: '#247ca6',
      tx: 31.5, ty: 42.5,
      desc: '에메랄드빛 바다 위에 6개의 작은 섬과 나무 다리가 이어진 다도해! 섬과 부두를 오가며 희귀 바다 물고기를 낚아 보세요.',
    },
    {
      id: 'north', name: '북쪽 · 겨울 설산 산맥', bg: '#e8f2fe', fg: '#4068a8',
      tx: 31.5, ty: 10.2,
      desc: '일 년 내내 하얀 눈이 쌓인 높은 설산과 침엽수림 지대! 설산 산장 근처에서 Space/E로 명상하면 스트레스가 확 풀려요.',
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
  ];

  const FURNITURE_TYPES = [
    { id: 'bench', name: '통나무 벤치', cost: 250 },
    { id: 'lamp', name: '정원 가로등', cost: 320 },
    { id: 'campfire', name: '모닥불', cost: 280 },
    { id: 'arch', name: '꽃 아치', cost: 450 },
    { id: 'picnic', name: '피크닉 돗자리', cost: 200 },
    { id: 'sign', name: '나무 표지판', cost: 150 },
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

  const SHIRTS = [
    { name: '민트', color: '#4caf84' },
    { name: '코랄', color: '#ec7276' },
    { name: '하늘', color: '#68a8e8' },
    { name: '노랑', color: '#f2c648' },
    { name: '라벤더', color: '#a888e0' },
  ];
  const HATS = ['없음', '나뭇잎 모자', '밀짚모자', '베레모'];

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
  [[31.5, 42.5, 2.8, 2.3], [22.0, 44.0, 3.4, 2.8], [41.5, 44.0, 3.4, 2.8], [31.5, 49.0, 3.0, 2.4], [14.5, 48.0, 2.6, 2.2], [49.0, 48.0, 2.6, 2.2]].forEach(([cx, cy, rx, ry]) => {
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
    { tx: 35, ty: 6, roof: '#4e76b2', wall: '#f2f6fc', label: '북쪽 설산 산장', isShop: false, isHome: false },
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
    id: i + 1, tx, ty, kind, fruits: kind === 'pine' ? 0 : 3, shake: 0, regrow: 0,
  }));

  const flowers = [
    [VOX + 10, VOY + 10, 'tulip_red'], [VOX + 10, VOY + 11, 'tulip_yellow'], [VOX + 10, VOY + 13, 'cosmos_pink'],
    [VOX + 16, VOY + 10, 'hyacinth_blue'], [VOX + 16, VOY + 11, 'rose_white'], [VOX + 16, VOY + 13, 'tulip_yellow'],
    [VOX + 12, VOY + 14, 'cosmos_pink'], [VOX + 14, VOY + 14, 'tulip_red'], [VOX + 15, VOY + 14, 'hyacinth_blue'],
    [VOX + 8, VOY + 13, 'tulip_yellow'], [VOX + 9, VOY + 13, 'cosmos_pink'], [VOX + 22, VOY + 13, 'rose_white'],
    [VOX + 22, VOY + 14, 'hyacinth_blue'], [VOX + 11, VOY + 8, 'tulip_red'], [VOX + 14, VOY + 8, 'tulip_yellow'],
    [51, 26, 'tulip_yellow'], [51, 28, 'tulip_red'], [57, 22, 'cosmos_pink'], [57, 32, 'hyacinth_blue'],
    [30, 42, 'cosmos_pink'], [33, 42, 'tulip_yellow'], [22, 44, 'hyacinth_blue'], [42, 44, 'rose_white'],
  ].filter(([x, y]) => map[y][x] === TILES.GRASS || map[y][x] === TILES.FOREST).map(([tx, ty, kind]) => ({ tx, ty, kind, watered: (tx + ty) % 3 === 0 }));

  const furniture = [
    { tx: VOX + 11, ty: VOY + 10, kind: 'lamp' }, { tx: VOX + 15, ty: VOY + 10, kind: 'lamp' },
    { tx: VOX + 12, ty: VOY + 11, kind: 'bench' }, { tx: VOX + 14, ty: VOY + 11, kind: 'campfire' },
    { tx: VOX + 13, ty: VOY + 9, kind: 'arch' }, { tx: VOX + 17, ty: VOY + 11, kind: 'sign' },
    { tx: VOX + 15, ty: VOY + 16, kind: 'picnic' }, { tx: VOX + 12, ty: VOY + 19, kind: 'lamp' },
    { tx: 51, ty: 26, kind: 'sign' }, { tx: 57, ty: 26, kind: 'campfire' }, { tx: 54, ty: 21, kind: 'bench' }, { tx: 59, ty: 33, kind: 'picnic' },
    { tx: 14, ty: 26, kind: 'sign' }, { tx: 13, ty: 27, kind: 'arch' },
    { tx: 6, ty: 24, kind: 'campfire' }, { tx: 12, ty: 24, kind: 'campfire' }, { tx: 6, ty: 30, kind: 'campfire' }, { tx: 12, ty: 30, kind: 'campfire' }, { tx: 9, ty: 22, kind: 'lamp' },
    { tx: 33, ty: 41, kind: 'sign' }, { tx: 22, ty: 43, kind: 'campfire' }, { tx: 41, ty: 44, kind: 'picnic' }, { tx: 15, ty: 47, kind: 'bench' }, { tx: 48, ty: 47, kind: 'lamp' },
    { tx: 32, ty: 12, kind: 'sign' }, { tx: 34, ty: 9, kind: 'campfire' }, { tx: 38, ty: 10, kind: 'lamp' }, { tx: 29, ty: 9, kind: 'bench' },
  ];

  const fishList = [];
  for (let i = 0; i < 5; i++) fishList.push({ x: (VOX + 19.4 + Math.random()) * TILE, y: (VOY + 6 + i * 2.2) * TILE, angle: Math.random() * 6.28, size: 1.0, speed: 18, phase: i, ocean: false });
  [[28, 39.5], [35.5, 39.5], [27, 46.5], [36.5, 46.5], [18.5, 43], [45, 43], [24, 49.5], [39.5, 49.5], [31.5, 37.5], [17.5, 50.5]].forEach(([fx, fy], i) => {
    fishList.push({ x: fx * TILE, y: fy * TILE, angle: Math.random() * 6.28, size: 1.25, speed: 22, phase: i + 5, ocean: true });
  });

  const butterflies = [
    { x: (VOX + 10.5) * TILE, y: (VOY + 11.5) * TILE, hx: (VOX + 10.5) * TILE, hy: (VOY + 11.5) * TILE, phase: 0.5, color: '#ffe05c', name: '노랑나비', price: 160 },
    { x: (VOX + 16.5) * TILE, y: (VOY + 11.0) * TILE, hx: (VOX + 16.5) * TILE, hy: (VOY + 11.0) * TILE, phase: 2.0, color: '#6ec8ff', name: '모르포나비', price: 420 },
    { x: (VOX + 15.0) * TILE, y: (VOY + 15.0) * TILE, hx: (VOX + 15.0) * TILE, hy: (VOY + 15.0) * TILE, phase: 3.7, color: '#ff96be', name: '분홍호랑나비', price: 260 },
    { x: (VOX + 22.5) * TILE, y: (VOY + 13.5) * TILE, hx: (VOX + 22.5) * TILE, hy: (VOY + 13.5) * TILE, phase: 5.1, color: '#fffaf0', name: '배추흰나비', price: 140 },
    { x: 54.5 * TILE, y: 24.5 * TILE, hx: 54.5 * TILE, hy: 24.5 * TILE, phase: 1.2, color: '#ffd648', name: '황금농장나비', price: 320 },
    { x: 60.5 * TILE, y: 30.5 * TILE, hx: 60.5 * TILE, hy: 30.5 * TILE, phase: 4.1, color: '#88e892', name: '숲속청나비', price: 350 },
    { x: 22.5 * TILE, y: 43.5 * TILE, hx: 22.5 * TILE, hy: 43.5 * TILE, phase: 2.8, color: '#60e2f6', name: '남국산호나비', price: 460 },
    { x: 41.5 * TILE, y: 43.5 * TILE, hx: 41.5 * TILE, hy: 43.5 * TILE, phase: 5.5, color: '#ffa87a', name: '바다노을나비', price: 440 },
  ];

  const villagers = [
    {
      name: '밤토리', species: 'squirrel', x: (VOX + 15.2) * TILE, y: (VOY + 11.4) * TILE, tx: (VOX + 15.2) * TILE, ty: (VOY + 11.4) * TILE,
      fx: -1, fy: 0.2, walk: 0, wait: 4.5, fur: '#c67e4c', shirt: '#f2c648', accent: '#f8e2c6',
      bubble: null, emote: { kind: 'joy', t: 8 },
      lines: ['동쪽 다리를 건너면 넓은 평원과 숲 농장이 있대, 도토리!', '서쪽 사막 투기장에서 무술 대련도 할 수 있대!', '오른쪽 아래 미니맵을 누르면 5개 지역으로 바로 이동할 수 있어!'],
    },
    {
      name: '복실이', species: 'puppy', x: (VOX + 9.2) * TILE, y: (VOY + 13.8) * TILE, tx: (VOX + 9.2) * TILE, ty: (VOY + 13.8) * TILE,
      fx: 1, fy: 0, walk: 0, wait: 5, fur: '#f4d6a6', shirt: '#ec7680', accent: '#b0784a',
      bubble: { text: '꽃에 물을 주니까 향기가 솔솔~', t: 10 }, emote: { kind: 'heart', t: 8 },
      lines: ['꽃에 물을 주니까 향기가 솔솔~', '북쪽 설산 산맥엔 일 년 내내 하얀 눈이 내린대, 멍!', '남쪽 다도해 섬들 사이로 나무 다리가 쭉 이어져 있어!'],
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
      lines: ['피크닉 돗자리에서 과일 나눠 먹을래, 깡총!', '동쪽 숲 농장에서 당근과 딸기를 수확할 수 있대!', '서쪽 사막 투기장은 모래와 오아시스가 진짜 멋져!'],
    },
  ];

  // Saved State + House Interior
  const localId = 'u_' + Math.random().toString(36).slice(2, 9);
  const saved = (() => {
    try { return JSON.parse(localStorage.getItem('leaf_island_save_v2') || 'null'); } catch (_) { return null; }
  })();

  const player = {
    name: saved?.name || '나뭇잎 주민',
    x: (VOX + 13.0) * TILE, y: (VOY + 12.6) * TILE, fx: 0.3, fy: 1.0, walk: 0, walkTarget: null,
    skin: '#ffe0c4', hair: '#603e2a', shirt: saved?.shirt || '#4caf84',
    hat: saved?.hat ?? 0,
    bodyStyle: saved?.bodyStyle ?? 0,
    facePart: saved?.facePart ?? 0,
    backPart: saved?.backPart ?? 0,
    scarfStyle: saved?.scarfStyle ?? 0,
    bubble: { text: '벚꽃 축제 중인 나뭇잎 섬에 어서 와!', t: 10 }, emote: { kind: 'heart', t: 7 }, toolSwing: 0,
  };

  let profile = saved?.profile || {
    bio: '벚꽃 향기 가득한 나뭇잎 섬에서 힐링 중~',
    hobby: '섬 탐험 & 낚시',
    themeIdx: 0,
    badgeIdx: 0,
  };

  const PART_BODY = ['나뭇잎 모험가', '밀짚모자 여행자', '화가 베레모'];
  const PART_HAT = ['기본', '꽃 왕관', '황금 왕관', '토끼 귀', '리본 핀', '별빛 헤일로'];
  const PART_FACE = ['없음', '동그란 안경', '하트 선글라스', '반짝 볼터치', '네잎클로버'];
  const PART_BACK = ['없음', '요정 날개', '천사 날개', '탐험 배낭', '벚꽃 오라'];
  const PART_SCARF = ['없음', '민트', '코랄핑크', '스카이블루', '레몬골드', '라벤더'];
  const PROF_THEMES = ['벚꽃 크림', '민트 포레스트', '해변 하늘', '별빛 로열'];
  const PROF_BADGES = ['나뭇잎', '하트', '별빛', '왕관', '음표', '꽃송이'];
  const PROF_HOBBIES = ['섬 탐험 & 낚시', '꽃 정원 가꾸기', '인테리어 장인', '축제 매니아', '육성 마스터'];

  let bells = saved?.bells ?? 1250;
  let inventory = saved?.inventory || [{ name: '사과', count: 3, price: 120 }, { name: '복숭아', count: 2, price: 150 }];
  let ownedFurn = saved?.ownedFurn || { bench: 2, lamp: 1, campfire: 1, picnic: 1, arch: 0, sign: 0 };
  let ownedIndoor = saved?.ownedIndoor || { bed: 1, table: 1, plant: 2, musicbox: 1, bookshelf: 1, fireplace: 1, rug: 1, sofa: 1 };
  let house = saved?.house || {
    wallpaper: 'cream',
    floor: 'oak',
    items: [
      { tx: 1, ty: 1, kind: 'bed' }, { tx: 4, ty: 1, kind: 'fireplace' },
      { tx: 7, ty: 1, kind: 'bookshelf' }, { tx: 8, ty: 1, kind: 'plant' },
      { tx: 4, ty: 4, kind: 'rug' }, { tx: 5, ty: 4, kind: 'table' },
      { tx: 7, ty: 4, kind: 'sofa' }, { tx: 2, ty: 5, kind: 'musicbox' },
    ],
  };

  // Princess Maker-inspired Growth & Schedule State
  const ACTIVITIES = [
    { id: 'library', cat: '수업', name: '도서관 공부', desc: '지성+8 기품+3 스트레스+6 (-120벨)', bell: -120, d: [0, 8, 1, 0, 0, 3, 6] },
    { id: 'art', cat: '수업', name: '미술·음악 레슨', desc: '감성+9 매력+4 스트레스+5 (-140벨)', bell: -140, d: [0, 1, 9, 4, 0, 2, 5] },
    { id: 'etiquette', cat: '수업', name: '섬 예절 교실', desc: '기품+9 사교+4 스트레스+5 (-130벨)', bell: -130, d: [0, 2, 0, 2, 4, 9, 5] },
    { id: 'train', cat: '수업', name: '숲속 체력 훈련', desc: '체력+9 매력+2 스트레스+7 (-100벨)', bell: -100, d: [9, 0, 0, 2, 1, 1, 7] },
    { id: 'orchard', cat: '알바', name: '과수원 수확 알바', desc: '체력+5 사교+2 스트레스+8 (+220벨)', bell: 220, d: [5, 0, 0, 1, 2, 0, 8] },
    { id: 'shop', cat: '알바', name: '도토리 상점 알바', desc: '사교+6 지성+3 스트레스+9 (+250벨)', bell: 250, d: [1, 3, 0, 2, 6, 1, 9] },
    { id: 'flower', cat: '알바', name: '꽃집 정원 알바', desc: '감성+6 매력+3 스트레스+7 (+200벨)', bell: 200, d: [1, 0, 6, 3, 2, 2, 7] },
    { id: 'cafe', cat: '알바', name: '마을 카페 알바', desc: '매력+6 기품+3 스트레스+8 (+240벨)', bell: 240, d: [1, 1, 2, 6, 3, 3, 8] },
    { id: 'picnic', cat: '휴식', name: '광장 피크닉 휴식', desc: '스트레스-24 체력+3 사교+2 (무료)', bell: 0, d: [3, 0, 2, 1, 2, 0, -24] },
    { id: 'beach', cat: '휴식', name: '해변 바캉스 여행', desc: '스트레스-42 감성+5 매력+4 (-180벨)', bell: -180, d: [2, 0, 5, 4, 2, 2, -42] },
  ];
  const CONTESTS = [
    { id: 'art', name: '예술·음악 콩쿠르', score: (g) => g.artistry * 2 + g.charm + g.grace },
    { id: 'charm', name: '매력·기품 콘테스트', score: (g) => g.charm * 2 + g.grace * 2 + g.social },
    { id: 'stamina', name: '섬 체력·무술 대회', score: (g) => g.stamina * 2 + g.grace + g.social },
    { id: 'quiz', name: '현자 지식 퀴즈 대회', score: (g) => g.intellect * 2 + g.grace + g.artistry },
  ];
  let growth = saved?.growth || {
    day: 1, stamina: 25, intellect: 22, artistry: 26, charm: 24, social: 28, grace: 22, stress: 8,
    plan: ['art', 'cafe', 'picnic'],
    trophies: [],
    diary: ['1일차: 나뭇잎 섬에서 나만의 육성 일기를 시작했어요!'],
    islandActions: 3,
    nextScheduleAt: 0,
    nextContestAt: 0,
  };
  if (typeof growth.islandActions !== 'number') growth.islandActions = 3;
  const REQUIRED_ISLAND_ACTIONS = 3;
  function recordIslandAction() {
    if (growth.islandActions < REQUIRED_ISLAND_ACTIONS) {
      growth.islandActions++;
      saveProgress();
      if (growth.islandActions >= REQUIRED_ISLAND_ACTIONS) {
        showToast('섬 활동 3회 완료! 다음 3일 육성 스케줄 에너지가 충전되었어요!');
      }
    }
  }
  function addGrowth(sta, int_, art, cha, soc, gra, str) {
    growth.stamina = Math.max(0, Math.min(999, growth.stamina + sta));
    growth.intellect = Math.max(0, Math.min(999, growth.intellect + int_));
    growth.artistry = Math.max(0, Math.min(999, growth.artistry + art));
    growth.charm = Math.max(0, Math.min(999, growth.charm + cha));
    growth.social = Math.max(0, Math.min(999, growth.social + soc));
    growth.grace = Math.max(0, Math.min(999, growth.grace + gra));
    growth.stress = Math.max(0, Math.min(100, growth.stress + str));
  }
  function growthRank() {
    const total = growth.stamina + growth.intellect + growth.artistry + growth.charm + growth.social + growth.grace;
    if (total >= 420 && growth.grace >= 75 && growth.charm >= 75) return ['전설의 나뭇잎 여왕·왕', '모든 능력치가 빛나는 섬 최고의 전설적인 지도자!'];
    if (growth.intellect >= 70 && growth.intellect >= growth.artistry && growth.intellect >= growth.stamina) return ['섬의 대현자', '지혜와 기품으로 마을의 수수께끼를 푸는 학자!'];
    if (growth.artistry >= 70 && growth.artistry >= growth.charm) return ['숲속의 천재 예술가', '그림과 음악으로 섬 주민들을 감동시키는 예술가!'];
    if (growth.charm >= 70 || growth.social >= 75) return ['마을 최고의 인기 스타', '웃음과 매력으로 모든 주민의 사랑을 받는 아이돌!'];
    if (growth.stamina >= 70) return ['든든한 섬의 수호기사', '강인한 체력과 용기로 나뭇잎 섬을 지키는 기사!'];
    if (bells >= 3000) return ['다정한 도토리 거상', '탁월한 장사 수완으로 섬 경제를 이끄는 큰손!'];
    return ['꿈꾸는 새싹 주민', '일정과 섬 생활로 나만의 엔딩을 만들어 가는 중!'];
  }

  let isIndoors = false;
  let indoorX = 5.0, indoorY = 6.2;
  let indoorBrush = 'plant';
  let hoverRoomTile = null;

  let seasonIdx = 0; // Spring Cherry Blossom Festival!
  let timeIdx = 1;
  let activeTool = 0;
  let selectedFlower = 'tulip_red';
  let selectedFurn = 'bench';
  let showDemoVisitors = true;
  let fishing = null;
  let drops = [];
  let particles = [];
  let fireworks = [];
  let camX = player.x, camY = player.y, zoom = 1.12, elapsed = 0;

  function saveProgress() {
    try {
      localStorage.setItem('leaf_island_save_v2', JSON.stringify({
        name: player.name, shirt: player.shirt, hat: player.hat,
        bodyStyle: player.bodyStyle, facePart: player.facePart, backPart: player.backPart, scarfStyle: player.scarfStyle,
        profile, bells, inventory, ownedFurn, ownedIndoor, house, growth,
      }));
    } catch (_) {}
  }

  let lastRegionId = 'village';
  const remotes = new Map();
  remotes.set('demo_hana', {
    id: 'demo_hana', name: '하늘', x: (VOX + 17.5) * TILE, y: (VOY + 14.3) * TILE, tx: (VOX + 17.5) * TILE, ty: (VOY + 14.3) * TILE,
    fx: -1, fy: -0.2, walk: 0, skin: '#ffe4cc', hair: '#48342e', shirt: '#ee7e86',
    hat: 1, bodyStyle: 1, facePart: 3, backPart: 4, scarfStyle: 2,
    bubble: { text: '벚꽃 축제 정말 예쁘다! 같이 폭죽 볼래?', t: 12 }, emote: { kind: 'wave', t: 8 }, simulated: true, wait: 5.5,
  });
  remotes.set('demo_minsu', {
    id: 'demo_minsu', name: '민수', x: (VOX + 13.0) * TILE, y: (VOY + 9.4) * TILE, tx: (VOX + 13.0) * TILE, ty: (VOY + 9.4) * TILE,
    fx: 0, fy: 1, walk: 0, skin: '#fcdcc0', hair: '#343038', shirt: '#66a6e8',
    hat: 0, bodyStyle: 2, facePart: 1, backPart: 3, scarfStyle: 3,
    bubble: null, emote: { kind: 'sparkle', t: 8 }, simulated: true, wait: 5,
  });

  // UI Helpers
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 3200);
  }

  const chatLogEl = document.getElementById('chatLog');
  function addChat(sender, text, isSys = false) {
    const div = document.createElement('div');
    div.className = 'chat-entry' + (isSys ? ' sys' : '');
    div.textContent = `[${sender}] ${text}`;
    chatLogEl.appendChild(div);
    while (chatLogEl.children.length > 30) chatLogEl.removeChild(chatLogEl.firstChild);
    chatLogEl.scrollTop = chatLogEl.scrollHeight;
  }
  addChat('축제', '봄 벚꽃 축제가 열렸어요! 내 집 꾸미기도 해 보세요!', true);
  addChat('하늘', '벚꽃 축제 정말 예쁘다! 같이 폭죽 볼래?');
  addChat('밤토리', '오늘 바람이 참 포근하네, 도토리!');

  function updateStatusHud() {
    // Count ONLY real connected players (local player + non-simulated remote players)
    let realRemoteCount = 0;
    for (const r of remotes.values()) if (!r.simulated) realRemoteCount++;
    const s = SEASONS[seasonIdx];
    document.getElementById('islandTitle').textContent = isIndoors ? '내 집 인테리어' : '나뭇잎 섬 이야기';
    document.getElementById('seasonPill').textContent = s.short;
    document.getElementById('seasonEmblem').style.background = s.badge;
    document.getElementById('onlineCount').textContent = `접속 ${1 + realRemoteCount}명`;
    document.getElementById('bellsLabel').textContent = `${bells.toLocaleString()} 벨`;
    document.getElementById('timeLabel').textContent = TIMES[timeIdx].label;
    const reg = regionAt(player.x, player.y);
    const rp = document.getElementById('regionPill');
    if (rp) {
      rp.textContent = reg.name;
      rp.style.background = reg.bg;
      rp.style.color = reg.fg;
      rp.style.borderColor = reg.fg;
      rp.classList.toggle('hidden', isIndoors);
    }
    document.getElementById('btnHouse').textContent = isIndoors ? '섬으로' : '내 집';
    document.getElementById('btnHouse').classList.toggle('active', isIndoors);
    document.getElementById('outdoorDock').classList.toggle('hidden', isIndoors);
    document.getElementById('indoorDock').classList.toggle('hidden', !isIndoors);
    document.querySelector('.chat-panel').classList.toggle('hidden', isIndoors);
    document.querySelector('.minimap-wrap').classList.toggle('hidden', isIndoors);
  }

  function renderIndoorDock() {
    const ip = document.getElementById('indoorItemPicker');
    ip.innerHTML = '';
    const clearBtn = document.createElement('button');
    clearBtn.className = 'pill-btn small' + (indoorBrush === null ? ' active' : '');
    clearBtn.textContent = '치우기';
    clearBtn.onclick = () => { indoorBrush = null; audio.playSfx('pop'); renderIndoorDock(); };
    ip.appendChild(clearBtn);
    INDOOR_TYPES.forEach(t => {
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
      if (house.wallpaper === w.id) b.style.background = '#54b27a', b.style.color = '#fff';
      b.textContent = w.name;
      b.onclick = () => { house.wallpaper = w.id; audio.playSfx('place'); saveProgress(); renderIndoorDock(); };
      tp.appendChild(b);
    });
    const flLbl = document.createElement('span');
    flLbl.className = 'hint-text';
    flLbl.textContent = ' 바닥:';
    tp.appendChild(flLbl);
    FLOORS.forEach(f => {
      const b = document.createElement('button');
      b.className = 'chip-btn';
      if (house.floor === f.id) b.style.background = '#54b27a', b.style.color = '#fff';
      b.textContent = f.name;
      b.onclick = () => { house.floor = f.id; audio.playSfx('place'); saveProgress(); renderIndoorDock(); };
      tp.appendChild(b);
    });
  }

  function toggleHouse() {
    isIndoors = !isIndoors;
    fishing = null;
    player.walkTarget = null;
    audio.setIndoors(isIndoors);
    audio.playSfx('door');
    if (isIndoors) {
      indoorX = 5.0; indoorY = 6.2;
      renderIndoorDock();
      showToast('내 집에 들어왔어요! 바닥을 클릭해 인테리어를 꾸며 보세요!');
    } else {
      player.x = (VOX + 10.0) * TILE; player.y = (VOY + 8.4) * TILE;
      showToast('나뭇잎 섬으로 나왔어요!');
    }
    updateStatusHud();
  }

  function setSeason(idx, broadcast = true) {
    seasonIdx = idx;
    const s = SEASONS[seasonIdx];
    audio.setSeason(s.id);
    audio.playSfx('fanfare');
    updateStatusHud();
    showToast(`${s.name}이(가) 시작되었어요!`);
    addChat('축제', `${s.name} - ${s.desc}`, true);
    if (broadcast) mp.broadcast({ type: 'season', seasonIdx });
  }

  function spawnFirework(x, y, color) {
    fireworks.push({ x, y, age: 0, maxAge: 1.45, color });
  }

  function launchFireworks() {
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
    showToast('팡팡! 광장 하늘에 축제 불꽃이 터졌어요!');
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
      if (msg.type === 'peer_connected' || msg.type === 'connected_to_host') {
        mp.broadcast(myAppearanceMsg('hello'));
        return;
      }
      if (msg.type === 'hello') {
        if (!msg.id || msg.id === localId) return;
        const isNew = !remotes.has(msg.id);
        remotes.set(msg.id, {
          id: msg.id, name: msg.name || '친구', x: msg.x, y: msg.y, tx: msg.x, ty: msg.y,
          fx: 0, fy: 1, walk: 0, skin: '#ffe0c4', hair: '#563a2a',
          shirt: msg.shirt || '#4caf84', hat: msg.hat ?? 0,
          bodyStyle: msg.bodyStyle ?? 0, facePart: msg.facePart ?? 0,
          backPart: msg.backPart ?? 0, scarfStyle: msg.scarfStyle ?? 0,
          bubble: { text: '안녕! 놀러 왔어~', t: 6 }, emote: { kind: 'wave', t: 5 },
          simulated: false, lastSeen: performance.now(),
        });
        if (isNew) {
          audio.playSfx('door');
          addChat('방문', `${msg.name || '친구'} 님이 나뭇잎 섬에 도착했어요!`, true);
          showToast(`${msg.name || '친구'} 님이 섬에 놀러 왔어요!`);
          mp.broadcast(myAppearanceMsg('hello'));
        }
        updateStatusHud();
      } else if (msg.type === 'move' || msg.type === 'heartbeat') {
        if (!msg.id || msg.id === localId) return;
        const nowMs = performance.now();
        const r = remotes.get(msg.id);
        if (r) {
          r.lastSeen = nowMs;
          if (msg.x !== undefined) { r.tx = msg.x; r.ty = msg.y; r.fx = msg.fx; r.fy = msg.fy; }
          if (msg.name) r.name = msg.name;
          if (msg.hat !== undefined) r.hat = msg.hat;
          if (msg.bodyStyle !== undefined) r.bodyStyle = msg.bodyStyle;
          if (msg.facePart !== undefined) r.facePart = msg.facePart;
          if (msg.backPart !== undefined) r.backPart = msg.backPart;
          if (msg.scarfStyle !== undefined) r.scarfStyle = msg.scarfStyle;
        } else {
          remotes.set(msg.id, {
            id: msg.id, name: msg.name || '친구', x: msg.x ?? (VOX + 13) * TILE, y: msg.y ?? (VOY + 12.6) * TILE,
            tx: msg.x ?? (VOX + 13) * TILE, ty: msg.y ?? (VOY + 12.6) * TILE, fx: msg.fx ?? 0, fy: msg.fy ?? 1,
            walk: 0, skin: '#ffe0c4', hair: '#563a2a', shirt: msg.shirt || '#68a8e8',
            hat: msg.hat ?? 0, bodyStyle: msg.bodyStyle ?? 0, facePart: msg.facePart ?? 0,
            backPart: msg.backPart ?? 0, scarfStyle: msg.scarfStyle ?? 0,
            bubble: null, emote: null, simulated: false, lastSeen: nowMs,
          });
          updateStatusHud();
        }
      } else if (msg.type === 'disconnected') {
        for (const [rid, r] of Array.from(remotes.entries())) {
          if (!r.simulated) remotes.delete(rid);
        }
        updateStatusHud();
      } else if (msg.type === 'chat') {
        audio.playSfx('chat');
        const r = remotes.get(msg.id);
        if (r) r.bubble = { text: msg.text, t: 7 };
        addChat(msg.name || '친구', msg.text);
      } else if (msg.type === 'emote') {
        const r = remotes.get(msg.id);
        if (r) r.emote = { kind: msg.emote, t: 4.5 };
        audio.playSfx(`emote_${msg.emote}`);
      } else if (msg.type === 'flower') {
        if (!flowers.some(f => f.tx === msg.tx && f.ty === msg.ty)) flowers.push({ tx: msg.tx, ty: msg.ty, kind: msg.kind, watered: true });
      } else if (msg.type === 'furniture') {
        furniture.push({ tx: msg.tx, ty: msg.ty, kind: msg.kind });
      } else if (msg.type === 'season') {
        setSeason(msg.seasonIdx, false);
      } else if (msg.type === 'firework') {
        spawnFirework(msg.x, msg.y, msg.color);
        audio.playSfx('firework');
      } else if (msg.type === 'leave') {
        remotes.delete(msg.id);
        updateStatusHud();
      }
    },
    (status) => { mpStatusEl.textContent = status; showToast(status); }
  );

  setTimeout(() => {
    mp.broadcast({ type: 'hello', id: localId, name: player.name, x: player.x, y: player.y, shirt: player.shirt, hat: player.hat });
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
  function addItem(name, price) {
    const ex = inventory.find(i => i.name === name);
    if (ex) ex.count++; else inventory.push({ name, count: 1, price });
    saveProgress();
  }
  function spawnParticles(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) particles.push({ x: x + (Math.random() - 0.5) * 14, y: y + (Math.random() - 0.5) * 10, vx: (Math.random() - 0.5) * 60, vy: -15 - Math.random() * 35, life: 0.9, maxLife: 0.9, color });
  }

  function performAction() {
    if (isIndoors) return;
    if (fishing) {
      if (fishing.biting) {
        const inSouthSea = regionAt(fishing.bx, fishing.by).id === 'south';
        const pool = fishing.ocean
          ? (inSouthSea
            ? [['무지개 산호돔', 640], ['별빛 해마', 520], ['남국 청새치', 780], ['전설의 황금 참치', 1250]]
            : [['참돔', 520], ['농어', 240], ['흰동가리', 380], ['황금도미', 950]])
          : [['비단잉어', 480], ['붕어', 180], ['은어', 310], ['황금송어', 880]];
        const [name, price] = pool[Math.floor(Math.random() * pool.length)];
        addItem(name, price);
        addGrowth(1, 0, 2, 0, 0, 0, -4);
        recordIslandAction();
        audio.playSfx('fanfare');
        player.emote = { kind: 'joy', t: 3 };
        spawnParticles(fishing.bx, fishing.by, '#a8e8ff', 12);
        showToast(`대박! '${name}'을(를) 낚았어요! (${price} 벨)`);
        addChat('낚시', `${player.name} 님이 ${name}을(를) 낚았습니다!`, true);
      } else {
        audio.playSfx('pop');
        showToast('낚싯줄을 거두었어요.');
      }
      fishing = null;
      return;
    }

    player.toolSwing = 1;
    const rx = player.x + player.fx * 42, ry = player.y + player.fy * 42;

    if (activeTool === 0) {
      for (const v of villagers) {
        if (Math.hypot(v.x - player.x, v.y - player.y) < 70) {
          const line = v.lines[Math.floor(Math.random() * v.lines.length)];
          v.bubble = { text: line, t: 6.5 }; v.emote = { kind: 'heart', t: 4 };
          addGrowth(0, 0, 0, 1, 2, 0, -2);
          recordIslandAction();
          audio.playSfx('chat');
          addChat(v.name, line);
          return;
        }
      }
      for (const c of cottages) {
        if (Math.hypot((c.tx + 1) * TILE - player.x, (c.ty + 1.8) * TILE - player.y) < 76) {
          if (c.isHome) { toggleHouse(); return; }
          if (c.isShop) { audio.playSfx('door'); openModal('modalShop'); return; }
        }
      }
      for (const tr of trees) {
        const tx = (tr.tx + 0.5) * TILE, ty = (tr.ty + 0.7) * TILE;
        if (Math.hypot(tx - player.x, ty - player.y) < 68) {
          tr.shake = 0.55;
          addGrowth(2, 0, 0, 0, 0, 0, -1);
          recordIslandAction();
          audio.playSfx('pop');
          spawnParticles(tx, ty - 28, '#68c65c', 10);
          if (tr.fruits > 0) {
            const cnt = tr.fruits; tr.fruits = 0;
            for (let k = 0; k < cnt; k++) {
              const a = k * 2.1 + 0.4;
              drops.push({ x: tx + Math.cos(a) * 14, y: ty + 14 + Math.sin(a) * 8, z: 32, vz: 76, vx: Math.cos(a) * 40, vy: Math.sin(a) * 20 + 18, kind: tr.kind });
            }
            showToast(`나무를 흔들어 과일 ${cnt}개가 떨어졌어요!`);
          } else showToast('나뭇잎이 살랑 흔들렸어요.');
          return;
        }
      }
      const under = tileAt(Math.floor(player.x / TILE), Math.floor(player.y / TILE));
      const front = tileAt(Math.floor(rx / TILE), Math.floor(ry / TILE));
      if (under === TILES.FARMLAND || front === TILES.FARMLAND) {
        const crops = [['황금 밀', 180], ['신선 당근', 160], ['달콤 딸기', 220], ['수확 호박', 260]];
        const [cname, cprice] = crops[Math.floor(Math.random() * crops.length)];
        addItem(cname, cprice); addGrowth(2, 0, 1, 0, 0, 0, -2); recordIslandAction(); audio.playSfx('pickup');
        player.emote = { kind: 'joy', t: 3 }; spawnParticles(rx, ry, '#f8d44a', 10);
        showToast(`동쪽 숲 농장에서 '${cname}'을(를) 수확했어요! (+체력2)`);
      } else if (under === TILES.ARENA || front === TILES.ARENA) {
        const reward = 180 + Math.min(120, growth.stamina);
        bells += reward; addGrowth(4, 0, 0, 1, 0, 2, 4); recordIslandAction(); audio.playSfx('fanfare');
        player.emote = { kind: 'sparkle', t: 3.5 }; spawnFirework(player.x, player.y - 30, '#ffc648');
        saveProgress(); updateStatusHud();
        showToast(`서쪽 사막 투기장 대련 승리! 상금 +${reward}벨 & 체력+4 기품+2!`);
      } else if (regionAt(player.x, player.y).id === 'north') {
        addGrowth(0, 2, 2, 0, 0, 1, -15); recordIslandAction(); audio.playSfx('emote_music');
        player.emote = { kind: 'heart', t: 3.5 }; spawnParticles(player.x, player.y - 24, '#d8f0ff', 12);
        saveProgress();
        showToast('북쪽 설산의 맑은 눈바람 속에서 휴식했어요! (스트레스 -15, 지성+2, 감성+2)');
      } else {
        showToast('나무, 주민, 내 집 문, 농장 밭, 사막 투기장 근처에서 사용해 보세요!');
      }
    } else if (activeTool === 1) {
      const bx = player.x + player.fx * 76, by = player.y + player.fy * 76;
      const t = tileAt(Math.floor(bx / TILE), Math.floor(by / TILE));
      if (t === TILES.OCEAN || t === TILES.RIVER) {
        audio.playSfx('splash');
        fishing = { bx, by, wait: 1.8 + Math.random() * 2.0, biting: false, window: 0, ocean: t === TILES.OCEAN };
        showToast('찌를 던졌어요! 물고기가 물면 Space를 누르세요!');
      } else showToast('강가나 남쪽 부두를 바라보고 낚싯대를 던져 보세요!');
    } else if (activeTool === 2) {
      for (const b of butterflies) {
        if (Math.hypot(b.x - rx, b.y - ry) < 54) {
          addItem(b.name, b.price);
          addGrowth(1, 0, 2, 1, 0, 0, -3);
          recordIslandAction();
          audio.playSfx('fanfare');
          spawnParticles(b.x, b.y, '#ffe870', 10);
          player.emote = { kind: 'sparkle', t: 3 };
          showToast(`우와! '${b.name}'을(를) 잡았어요! (${b.price} 벨)`);
          b.hx = (VOX + 9 + Math.random() * 13) * TILE; b.hy = (VOY + 9 + Math.random() * 7) * TILE;
          return;
        }
      }
      audio.playSfx('pop');
      showToast('잠자리채를 휘둘렀어요! 나비 가까이에서 잡아 보세요.');
    } else if (activeTool === 3) {
      audio.playSfx('splash');
      spawnParticles(rx, ry, '#76cefc', 10);
      for (const f of flowers) if (Math.hypot((f.tx + 0.5) * TILE - rx, (f.ty + 0.5) * TILE - ry) < 54) f.watered = true;
      addGrowth(0, 0, 2, 0, 0, 1, -3);
      recordIslandAction();
      showToast('꽃에 물을 듬뿍 주었어요! 반짝반짝!');
    } else if (activeTool === 4) {
      const tx = Math.floor(rx / TILE), ty = Math.floor(ry / TILE);
      if (tileAt(tx, ty) === TILES.GRASS && !flowers.some(f => f.tx === tx && f.ty === ty)) {
        flowers.push({ tx, ty, kind: selectedFlower, watered: true });
        audio.playSfx('place');
        mp.broadcast({ type: 'flower', tx, ty, kind: selectedFlower });
        spawnParticles((tx + 0.5) * TILE, (ty + 0.5) * TILE, '#ffd282', 8);
        showToast('예쁜 꽃을 심었어요!');
      } else showToast('빈 잔디 위에서 꽃을 심을 수 있어요!');
    } else if (activeTool === 5) {
      const tx = Math.floor(rx / TILE), ty = Math.floor(ry / TILE);
      const t = tileAt(tx, ty);
      if ((t === TILES.GRASS || t === TILES.PLAZA || t === TILES.SAND || t === TILES.FOREST || t === TILES.DESERT || t === TILES.SNOW) && (ownedFurn[selectedFurn] || 0) > 0) {
        ownedFurn[selectedFurn]--;
        furniture.push({ tx, ty, kind: selectedFurn });
        audio.playSfx('place');
        mp.broadcast({ type: 'furniture', tx, ty, kind: selectedFurn });
        saveProgress();
        showToast('가구를 섬에 배치했어요!');
      } else showToast('가구가 부족하거나 놓을 수 없는 자리예요!');
    }
  }

  function roomOrigin() {
    const W = window.innerWidth, H = window.innerHeight;
    const rw = ROOM_W * ROOM_TILE, rh = ROOM_H * ROOM_TILE, wallH = 82;
    return { ox: W / 2 - rw / 2, oy: H / 2 - (rh + wallH) / 2 + wallH, rw, rh, wallH };
  }

  // Input Handling
  const keys = {};
  window.addEventListener('keydown', (e) => {
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    keys[e.code] = true;
    if (!isIndoors && (e.code === 'Space' || e.code === 'KeyE')) { e.preventDefault(); performAction(); }
    if (!isIndoors && e.code.startsWith('Digit')) {
      const idx = parseInt(e.code.slice(5), 10) - 1;
      if (idx >= 0 && idx < 6) selectTool(idx);
    }
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  canvas.addEventListener('mousemove', (e) => {
    if (!isIndoors) { hoverRoomTile = null; return; }
    const { ox, oy } = roomOrigin();
    const gx = Math.floor((e.clientX - ox) / ROOM_TILE);
    const gy = Math.floor((e.clientY - oy) / ROOM_TILE);
    hoverRoomTile = (gx >= 0 && gy >= 0 && gx < ROOM_W && gy < ROOM_H) ? { x: gx, y: gy } : null;
  });

  canvas.addEventListener('click', (e) => {
    if (isIndoors) {
      const { ox, oy } = roomOrigin();
      const gx = Math.floor((e.clientX - ox) / ROOM_TILE);
      const gy = Math.floor((e.clientY - oy) / ROOM_TILE);
      if (gx < 0 || gy < 0 || gx >= ROOM_W || gy >= ROOM_H) return;
      if (gy === ROOM_H - 1 && (gx === 4 || gx === 5)) { toggleHouse(); return; }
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
          audio.playSfx('place');
          saveProgress();
          renderIndoorDock();
          showToast('실내 가구를 예쁘게 배치했어요!');
        } else showToast('보유 수량이 부족해요! 도토리 상점에서 구매해 보세요.');
      }
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const wx = camX + (e.clientX - rect.width / 2) / zoom;
    const wy = camY + (e.clientY - rect.height / 2) / zoom;
    if (Math.hypot(wx - player.x, wy - player.y) < 58) performAction();
    else player.walkTarget = { x: wx, y: wy };
  });

  canvas.addEventListener('wheel', (e) => {
    if (!isIndoors) zoom = Math.max(0.75, Math.min(1.65, zoom - e.deltaY * 0.0008));
  }, { passive: true });

  // HUD Controls
  function selectTool(idx) {
    activeTool = idx; fishing = null; audio.playSfx('pop');
    document.querySelectorAll('#toolButtons .pill-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.tool) === idx));
  }
  document.querySelectorAll('#toolButtons .pill-btn').forEach(b => b.addEventListener('click', () => selectTool(Number(b.dataset.tool))));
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
    }
    addGrowth(0, 0, 0, 1, 1, 0, -1);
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
    showToast(`시간대가 '${TIMES[timeIdx].label}'으로 바뀌었어요!`);
  });
  document.getElementById('btnSound').addEventListener('click', () => {
    const muted = audio.toggleMute();
    const b = document.getElementById('btnSound');
    b.textContent = muted ? '소리 OFF' : '소리 ON';
    b.classList.toggle('active', !muted);
    showToast(muted ? '배경음악과 효과음을 음소거했어요.' : '배경음악과 효과음을 켰어요!');
  });

  // Modals
  const backdrop = document.getElementById('modalBackdrop');
  function closeModals() {
    backdrop.classList.add('hidden');
    document.querySelectorAll('.modal-card').forEach(m => m.classList.add('hidden'));
  }
  function openModal(id) {
    closeModals();
    backdrop.classList.remove('hidden');
    document.getElementById(id).classList.remove('hidden');
    if (id === 'modalBag') renderBagModal();
    if (id === 'modalShop') renderShopModal();
    if (id === 'modalFestival') renderFestivalModal();
    if (id === 'modalGrowth') renderGrowthModal();
    if (id === 'modalProfile') renderProfileModal();
    if (id === 'modalWorldMap') renderWorldMapModal();
  }
  document.getElementById('btnBag').addEventListener('click', () => openModal('modalBag'));
  document.getElementById('btnShop').addEventListener('click', () => openModal('modalShop'));
  document.getElementById('btnFestival').addEventListener('click', () => openModal('modalFestival'));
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
        showToast(`${reg.name}으로 이동했어요!`);
      };
      card.appendChild(btn);
      list.appendChild(card);
    });
  }

  // Profile & Character Parts Modal
  const portraitCanvas = document.getElementById('portraitCanvas');
  const pCtx = portraitCanvas.getContext('2d');
  let profileTab = 0;

  function makePicker(elId, labels, curIdx, onSelect) {
    const el = document.getElementById(elId);
    el.innerHTML = '';
    labels.forEach((lbl, idx) => {
      const b = document.createElement('button');
      b.className = 'pill-btn small' + (curIdx === idx ? ' active' : '');
      b.textContent = lbl;
      b.onclick = () => { onSelect(idx); audio.playSfx('place'); saveProgress(); mp.broadcast(myAppearanceMsg('move')); renderProfileModal(); };
      el.appendChild(b);
    });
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

    document.getElementById('tabParts').classList.toggle('active', profileTab === 0);
    document.getElementById('tabCard').classList.toggle('active', profileTab === 1);
    document.getElementById('panelParts').classList.toggle('hidden', profileTab !== 0);
    document.getElementById('panelCard').classList.toggle('hidden', profileTab !== 1);

    makePicker('pickBody', PART_BODY, player.bodyStyle, (i) => { player.bodyStyle = i; });
    makePicker('pickHat', PART_HAT, player.hat, (i) => { player.hat = i; });
    makePicker('pickFace', PART_FACE, player.facePart, (i) => { player.facePart = i; });
    makePicker('pickBack', PART_BACK, player.backPart, (i) => { player.backPart = i; });
    makePicker('pickScarf', PART_SCARF, player.scarfStyle, (i) => { player.scarfStyle = i; });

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
    player.hat = Math.floor(Math.random() * PART_HAT.length);
    player.facePart = Math.floor(Math.random() * PART_FACE.length);
    player.backPart = Math.floor(Math.random() * PART_BACK.length);
    player.scarfStyle = Math.floor(Math.random() * PART_SCARF.length);
    audio.playSfx('emote_sparkle');
    showToast('짜잔! 나만의 새로운 랜덤 코디 완성!');
    saveProgress(); mp.broadcast(myAppearanceMsg('move')); renderProfileModal();
  });

  const SCHED_SLOT_SECS = 1.8;
  const SCHED_COOLDOWN_MS = 20000;
  const CONTEST_COOLDOWN_MS = 15000;
  let schedActiveSlot = -1; // -1 = idle, 0..2 = running period
  let schedSlotTimer = 0;
  let schedActivePlan = ['art', 'cafe', 'picnic'];

  function schedCooldownLeftSec() {
    return Math.max(0, Math.ceil(((growth.nextScheduleAt || 0) - Date.now()) / 1000));
  }
  function contestCooldownLeftSec() {
    return Math.max(0, Math.ceil(((growth.nextContestAt || 0) - Date.now()) / 1000));
  }
  function canStartSchedule() {
    return schedActiveSlot < 0
      && growth.islandActions >= REQUIRED_ISLAND_ACTIONS
      && Date.now() >= (growth.nextScheduleAt || 0);
  }
  function canEnterContest() {
    return schedActiveSlot < 0 && Date.now() >= (growth.nextContestAt || 0);
  }

  function updateScheduleControls() {
    const btn = document.getElementById('btnRunSchedule');
    const hint = document.getElementById('schedHint');
    const energyBox = document.getElementById('schedEnergyBox');
    const progWrap = document.getElementById('schedProgressWrap');
    const progLbl = document.getElementById('schedProgressLabel');
    const progFill = document.getElementById('schedProgressFill');
    if (!btn) return;
    const isRunning = schedActiveSlot >= 0;
    const cd = schedCooldownLeftSec();
    const actCnt = growth.islandActions || 0;
    const hasEnergy = actCnt >= REQUIRED_ISLAND_ACTIONS;
    if (energyBox) {
      const ecol = hasEnergy ? '#389e60' : '#c4762a';
      const pct = Math.min(100, (actCnt / REQUIRED_ISLAND_ACTIONS) * 100);
      energyBox.innerHTML = `<span style="color:${ecol};font-weight:700;">일정 실행 에너지 (섬 활동): ${actCnt}/${REQUIRED_ISLAND_ACTIONS}</span><div class="bar-track" style="margin-top:3px;"><div class="bar-fill" style="width:${pct}%;background:${ecol};"></div></div>`;
    }
    const allowed = canStartSchedule();
    btn.disabled = !allowed;
    if (isRunning) {
      const act = ACTIVITIES.find(a => a.id === schedActivePlan[schedActiveSlot]) || ACTIVITIES[0];
      const pct = Math.min(100, ((schedActiveSlot * SCHED_SLOT_SECS + schedSlotTimer) / (3 * SCHED_SLOT_SECS)) * 100);
      btn.textContent = `스케줄 진행 중 (${schedActiveSlot + 1}/3교시)`;
      hint.textContent = '하루씩 차례대로 일정을 진행하고 있어요!';
      progWrap.classList.remove('hidden');
      progLbl.textContent = `진행 중: ${schedActiveSlot + 1}교시 · ${act.name} 수행 중... (${schedActiveSlot + 1}/3)`;
      progFill.style.width = `${pct.toFixed(1)}%`;
    } else if (cd > 0 && !hasEnergy) {
      btn.textContent = `잠금: 섬 활동 ${actCnt}/${REQUIRED_ISLAND_ACTIONS} · ${cd}초 대기`;
      hint.textContent = '낚시·채집·농장 수확·투기장 대련·대화 등 섬 활동 3회를 하면 열려요!';
      progWrap.classList.add('hidden');
    } else if (!hasEnergy) {
      btn.textContent = `잠금: 섬 활동 ${actCnt}/${REQUIRED_ISLAND_ACTIONS} 필요`;
      hint.textContent = '낚시·채집·농장 수확·투기장 대련·대화 등 섬 활동 3회를 하면 열려요!';
      progWrap.classList.add('hidden');
    } else if (cd > 0) {
      btn.textContent = `다음 일정 대기 (${cd}초)`;
      hint.textContent = '잠시 휴식 대기 중이에요!';
      progWrap.classList.add('hidden');
    } else {
      btn.textContent = '3일 스케줄 실행!';
      hint.textContent = '준비 완료! 1~3교시가 차례로 진행됩니다.';
      progWrap.classList.add('hidden');
    }

    const cTitle = document.getElementById('contestTitle');
    const cCd = contestCooldownLeftSec();
    if (cTitle) {
      cTitle.textContent = cCd > 0
        ? `수확제 콘테스트 도전 (다음 참가까지 ${cCd}초 대기)`
        : '수확제 콘테스트 도전 (우승 시 +600벨 & 트로피)';
    }
    const cAllowed = canEnterContest();
    document.querySelectorAll('#contestButtons button').forEach(b => { b.disabled = !cAllowed; });
    document.querySelectorAll('#schedSlots select').forEach(s => { s.disabled = isRunning; });
  }

  function renderGrowthModal() {
    const [rankName, rankDesc] = growthRank();
    const trophyTxt = growth.trophies.length ? `<div style="margin-top:4px;color:#b87818;font-weight:700;">획득 트로피: ${growth.trophies.join(' · ')}</div>` : '';
    document.getElementById('growthRankBox').innerHTML = `<strong>${growth.day}일차 · 현재 칭호: ${rankName}</strong><br/><span>${rankDesc}</span>${trophyTxt}`;

    const stats = [
      ['체력', growth.stamina, '#e86c5c'], ['지성', growth.intellect, '#5c98e8'],
      ['감성', growth.artistry, '#b87ce0'], ['매력', growth.charm, '#f280a8'],
      ['사교', growth.social, '#56b87e'], ['기품', growth.grace, '#e8b23e'],
    ];
    document.getElementById('growthStatGrid').innerHTML = stats.map(([l, v, c]) =>
      `<div class="stat-row"><span>${l}: ${v}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, (v / 120) * 100)}%;background:${c};"></div></div></div>`
    ).join('');
    const scol = growth.stress >= 75 ? '#e44444' : '#eea648';
    document.getElementById('growthStressBox').innerHTML = `스트레스: ${growth.stress}/100<div class="bar-track" style="margin-top:3px;"><div class="bar-fill" style="width:${growth.stress}%;background:${scol};"></div></div>`;

    const sl = document.getElementById('schedSlots');
    sl.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const row = document.createElement('div');
      row.className = 'sched-row';
      row.innerHTML = `<span>${i + 1}교시</span>`;
      const sel = document.createElement('select');
      sel.disabled = schedActiveSlot >= 0;
      ACTIVITIES.forEach(a => {
        const opt = document.createElement('option');
        opt.value = a.id;
        opt.textContent = `[${a.cat}] ${a.name} (${a.desc})`;
        if (growth.plan[i] === a.id) opt.selected = true;
        sel.appendChild(opt);
      });
      sel.onchange = () => { growth.plan[i] = sel.value; saveProgress(); };
      row.appendChild(sel);
      sl.appendChild(row);
    }

    const cb = document.getElementById('contestButtons');
    cb.innerHTML = '';
    CONTESTS.forEach(c => {
      const b = document.createElement('button');
      b.className = 'pill-btn small';
      b.textContent = c.name;
      b.disabled = !canEnterContest();
      b.onclick = () => {
        if (!canEnterContest()) return showToast('스케줄 진행 중이거나 콘테스트 대기 시간이에요!');
        growth.nextContestAt = Date.now() + CONTEST_COOLDOWN_MS;
        const score = c.score(growth) + Math.floor(Math.random() * 18);
        const rival = 135 + Math.floor(Math.random() * 35);
        growth.day++;
        if (score >= rival) {
          bells += 600; addGrowth(2, 2, 3, 4, 4, 5, -15);
          const tr = `${c.name} 우승`;
          if (!growth.trophies.includes(tr)) growth.trophies.push(tr);
          const msg = `축하합니다! '${c.name}' 우승! (내 점수 ${score} vs 라이벌 ${rival}) +600벨!`;
          growth.diary.push(msg); addChat('콘테스트', msg, true);
          launchFireworks(); audio.playSfx('fanfare'); showToast(msg);
        } else {
          bells += 120; addGrowth(1, 2, 2, 1, 2, 1, 4);
          const msg = `'${c.name}' 아쉽게 준우승! (내 점수 ${score} vs 라이벌 ${rival}) 참가상 +120벨`;
          growth.diary.push(msg); addChat('콘테스트', msg, true);
          audio.playSfx('pop'); showToast(msg);
        }
        if (growth.diary.length > 24) growth.diary = growth.diary.slice(-24);
        saveProgress(); updateStatusHud(); renderGrowthModal();
      };
      cb.appendChild(b);
    });

    document.getElementById('growthDiary').innerHTML = growth.diary.slice(-6).map(l => `<div>• ${l}</div>`).join('');
    updateScheduleControls();
  }

  document.getElementById('btnRunSchedule').addEventListener('click', () => {
    if (!canStartSchedule()) {
      const cd = schedCooldownLeftSec();
      if (schedActiveSlot >= 0) return showToast('이미 3일 스케줄이 진행 중이에요!');
      if (growth.islandActions < REQUIRED_ISLAND_ACTIONS) {
        return showToast(`섬 활동 ${growth.islandActions}/${REQUIRED_ISLAND_ACTIONS} 완료 후 다음 스케줄을 실행할 수 있어요!`);
      }
      return showToast(`잠시 휴식 중이에요! ${cd}초 뒤에 실행할 수 있어요.`);
    }
    // Consume energy & persist cooldown IMMEDIATELY so refresh/double-click can never bypass it!
    growth.islandActions = 0;
    growth.nextScheduleAt = Date.now() + Math.ceil(SCHED_SLOT_SECS * 3 * 1000) + SCHED_COOLDOWN_MS;
    schedActivePlan = [...growth.plan];
    schedActiveSlot = 0;
    schedSlotTimer = 0;
    saveProgress();
    audio.playSfx('pop');
    showToast('3일 육성 스케줄을 시작했어요! 1교시부터 차례로 진행됩니다!');
    updateScheduleControls();
  });

  function tickGrowthSchedule(dt) {
    if (schedActiveSlot >= 0) {
      schedSlotTimer += dt;
      if (schedSlotTimer >= SCHED_SLOT_SECS) {
        schedSlotTimer = 0;
        const i = schedActiveSlot;
        const act = ACTIVITIES.find(a => a.id === schedActivePlan[i]) || ACTIVITIES[0];
        growth.day++;
        let log = '';
        if (act.bell < 0 && bells < -act.bell) {
          log = `${growth.day}일차 [${i + 1}교시] 벨 부족으로 광장에서 휴식 (스트레스-10)`;
          addGrowth(1, 0, 0, 0, 1, 0, -10);
        } else if (growth.stress >= 85 && act.cat !== '휴식') {
          log = `${growth.day}일차 [${i + 1}교시] 피로가 쌓여 ${act.name} 실패! 휴식이 필요해요!`;
          addGrowth(0, 0, 0, 0, 0, 0, 4);
        } else {
          bells = Math.max(0, bells + act.bell);
          addGrowth(...act.d);
          log = `${growth.day}일차 [${i + 1}교시] ${act.name} 완료! (${act.desc})`;
        }
        growth.diary.push(log);

        if (i < 2) {
          schedActiveSlot = i + 1;
          audio.playSfx('pop');
          showToast(log);
        } else {
          schedActiveSlot = -1;
          growth.nextScheduleAt = Date.now() + SCHED_COOLDOWN_MS;
          let hadEvent = false;
          if (Math.random() < 0.72) {
            hadEvent = true;
            const evs = [
              () => { addGrowth(0, 5, 0, 0, 2, 3, -4); return '돌발 이벤트! 밤토리가 별자리 책을 선물해 주었어요! (지성+5, 기품+3)'; },
              () => { addGrowth(2, 0, 0, 3, 4, 0, -10); return '돌발 이벤트! 복실이가 도토리 쿠키를 나눠 주었어요! (사교+4, 스트레스-10)'; },
              () => { bells += 180; addGrowth(0, 0, 4, 3, 0, 0, -5); return '돌발 이벤트! 모찌와 강가에서 황금 조개를 발견했어요! (+180벨, 감성+4)'; },
              () => { addGrowth(0, 0, 5, 5, 2, 2, -8); return '돌발 이벤트! 두부와 꽃밭에서 미니 연주회를 열었어요! (감성+5, 매력+5)'; },
            ];
            log = evs[Math.floor(Math.random() * evs.length)]();
            growth.diary.push(log);
          }
          audio.playSfx(hadEvent ? 'fanfare' : 'coin');
          player.emote = { kind: hadEvent ? 'sparkle' : 'joy', t: 4 };
          addChat('육성', log, true);
          showToast(log);
        }
        if (growth.diary.length > 24) growth.diary = growth.diary.slice(-24);
        saveProgress(); updateStatusHud();
        if (!document.getElementById('modalGrowth').classList.contains('hidden')) renderGrowthModal();
      }
    }
    if (!document.getElementById('modalGrowth').classList.contains('hidden')) {
      updateScheduleControls();
    }
  }
  document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeModals));
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeModals(); });

  function renderFestivalModal() {
    const s = SEASONS[seasonIdx];
    document.getElementById('festivalDesc').textContent = `${s.name} — ${s.desc}`;
    const sp = document.getElementById('seasonPicker');
    sp.innerHTML = '';
    SEASONS.forEach((item, idx) => {
      const b = document.createElement('button');
      b.className = 'pill-btn small' + (seasonIdx === idx ? ' active' : '');
      b.textContent = item.name;
      b.onclick = () => { setSeason(idx, true); renderFestivalModal(); };
      sp.appendChild(b);
    });
  }
  document.getElementById('btnLaunchFirework').addEventListener('click', () => { launchFireworks(); closeModals(); });

  function renderBagModal() {
    const list = document.getElementById('bagList');
    list.innerHTML = inventory.length === 0
      ? '<div class="item-row">가방이 비어 있어요. 나무를 흔들거나 강가에서 낚시해 보세요!</div>'
      : inventory.map(i => `<div class="item-row"><strong>${i.name} x${i.count}</strong><span>개당 ${i.price} 벨</span></div>`).join('');
    const fp = document.getElementById('flowerPicker'); fp.innerHTML = '';
    FLOWERS.forEach(f => {
      const btn = document.createElement('button');
      btn.className = 'pill-btn small' + (selectedFlower === f.id ? ' active' : '');
      btn.textContent = f.name;
      btn.onclick = () => { selectedFlower = f.id; selectTool(4); renderBagModal(); };
      fp.appendChild(btn);
    });
    const fnp = document.getElementById('furnPicker'); fnp.innerHTML = '';
    FURNITURE_TYPES.forEach(f => {
      const btn = document.createElement('button');
      btn.className = 'pill-btn small' + (selectedFurn === f.id ? ' active' : '');
      btn.textContent = `${f.name} (${ownedFurn[f.id] || 0})`;
      btn.onclick = () => { selectedFurn = f.id; selectTool(5); renderBagModal(); };
      fnp.appendChild(btn);
    });
  }

  function renderShopModal() {
    const total = inventory.reduce((s, i) => s + i.count * i.price, 0);
    document.getElementById('shopBells').textContent = `보유 벨: ${bells.toLocaleString()} 벨`;
    const sellBtn = document.getElementById('btnSellAll');
    sellBtn.textContent = `수집품 모두 팔기 (+${total} 벨)`;
    sellBtn.disabled = total === 0;
    sellBtn.onclick = () => {
      if (total <= 0) return;
      bells += total; inventory = []; audio.playSfx('coin');
      saveProgress(); updateStatusHud(); renderShopModal();
      showToast(`수집품을 팔아 ${total} 벨을 얻었어요!`);
    };

    const list = document.getElementById('shopFurnList'); list.innerHTML = '';
    FURNITURE_TYPES.forEach(f => {
      const row = document.createElement('div'); row.className = 'item-row';
      row.innerHTML = `<span>${f.name} (보유 ${ownedFurn[f.id] || 0}개)</span>`;
      const btn = document.createElement('button'); btn.className = 'pill-btn small'; btn.textContent = `${f.cost} 벨 구매`; btn.disabled = bells < f.cost;
      btn.onclick = () => {
        if (bells < f.cost) return;
        bells -= f.cost; ownedFurn[f.id] = (ownedFurn[f.id] || 0) + 1; selectedFurn = f.id;
        audio.playSfx('coin'); saveProgress(); updateStatusHud(); renderShopModal();
        showToast(`${f.name}을(를) 구매했어요!`);
      };
      row.appendChild(btn); list.appendChild(row);
    });

    const ilist = document.getElementById('shopIndoorList'); ilist.innerHTML = '';
    INDOOR_TYPES.forEach(f => {
      const row = document.createElement('div'); row.className = 'item-row';
      row.innerHTML = `<span>${f.name} (보유 ${ownedIndoor[f.id] || 0}개)</span>`;
      const btn = document.createElement('button'); btn.className = 'pill-btn small'; btn.textContent = `${f.cost} 벨 구매`; btn.disabled = bells < f.cost;
      btn.onclick = () => {
        if (bells < f.cost) return;
        bells -= f.cost; ownedIndoor[f.id] = (ownedIndoor[f.id] || 0) + 1; indoorBrush = f.id;
        audio.playSfx('coin'); saveProgress(); updateStatusHud(); renderShopModal();
        showToast(`실내 가구 '${f.name}'을(를) 구매했어요!`);
      };
      row.appendChild(btn); ilist.appendChild(row);
    });

    const nameInp = document.getElementById('nameInput'); nameInp.value = player.name;
    nameInp.oninput = () => { player.name = nameInp.value.trim() || '나뭇잎 주민'; saveProgress(); };
    const hp = document.getElementById('hatPicker'); hp.innerHTML = '';
    HATS.forEach((h, idx) => {
      const btn = document.createElement('button'); btn.className = 'pill-btn small' + (player.hat === idx ? ' active' : ''); btn.textContent = h;
      btn.onclick = () => { player.hat = idx; saveProgress(); renderShopModal(); }; hp.appendChild(btn);
    });
    const sp = document.getElementById('shirtPicker'); sp.innerHTML = '';
    SHIRTS.forEach(s => {
      const btn = document.createElement('button'); btn.className = 'pill-btn small' + (player.shirt === s.color ? ' active' : ''); btn.textContent = s.name;
      btn.onclick = () => { player.shirt = s.color; saveProgress(); renderShopModal(); }; sp.appendChild(btn);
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
  document.getElementById('chkDemoVisitors').addEventListener('change', (e) => { showDemoVisitors = e.target.checked; updateStatusHud(); });

  // Cleanly notify peers when closing/refreshing tab so online count updates immediately
  const sendLeave = () => mp.broadcast({ type: 'leave', id: localId });
  window.addEventListener('beforeunload', sendLeave);
  window.addEventListener('pagehide', sendLeave);

  // Simulation Loop
  let lastTime = performance.now(), netTimer = 0, seasonTick = 0, pruneTimer = 0;

  function update(dt) {
    elapsed += dt;
    tickGrowthSchedule(dt);
    if (player.toolSwing > 0) player.toolSwing = Math.max(0, player.toolSwing - dt * 3.5);
    if (player.bubble) { player.bubble.t -= dt; if (player.bubble.t <= 0) player.bubble = null; }
    if (player.emote) { player.emote.t -= dt; if (player.emote.t <= 0) player.emote = null; }

    let mx = 0, my = 0;
    if (keys.KeyW || keys.ArrowUp) my -= 1;
    if (keys.KeyS || keys.ArrowDown) my += 1;
    if (keys.KeyA || keys.ArrowLeft) mx -= 1;
    if (keys.KeyD || keys.ArrowRight) mx += 1;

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

    if (mx || my) {
      player.walkTarget = null; fishing = null;
      const len = Math.hypot(mx, my);
      player.fx = mx / len; player.fy = my / len;
      const nx = player.x + player.fx * 165 * dt, ny = player.y + player.fy * 165 * dt;
      if (!isBlocked(nx, player.y)) player.x = nx;
      if (!isBlocked(player.x, ny)) player.y = ny;
      player.walk += dt * 10;
    } else if (player.walkTarget) {
      const dx = player.walkTarget.x - player.x, dy = player.walkTarget.y - player.y, d = Math.hypot(dx, dy);
      if (d > 6) {
        player.fx = dx / d; player.fy = dy / d;
        const nx = player.x + player.fx * 155 * dt, ny = player.y + player.fy * 155 * dt;
        let moved = false;
        if (!isBlocked(nx, player.y)) { player.x = nx; moved = true; }
        if (!isBlocked(player.x, ny)) { player.y = ny; moved = true; }
        if (moved) player.walk += dt * 10; else player.walkTarget = null;
      } else { player.walkTarget = null; player.walk = 0; }
    } else player.walk = 0;

    netTimer += dt;
    if (netTimer >= 0.12) {
      netTimer = 0;
      mp.broadcast(myAppearanceMsg('move'));
    }
    // Prune stale disconnected remote players every 1.5s (6s timeout)
    pruneTimer += dt;
    if (pruneTimer >= 1.5) {
      pruneTimer = 0;
      const nowMs = performance.now();
      let removedAny = false;
      for (const [rid, r] of Array.from(remotes.entries())) {
        if (!r.simulated && r.lastSeen && (nowMs - r.lastSeen) > 6000) {
          remotes.delete(rid);
          removedAny = true;
        }
      }
      if (removedAny) updateStatusHud();
    }

    if (fishing) {
      if (!fishing.biting) {
        fishing.wait -= dt;
        if (fishing.wait <= 0) {
          fishing.biting = true; fishing.window = 2.5;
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
    if (seasonTick > 0.16) {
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

    for (const tr of trees) {
      if (tr.shake > 0) tr.shake = Math.max(0, tr.shake - dt);
      if (tr.kind !== 'pine' && tr.fruits === 0) { tr.regrow += dt; if (tr.regrow > 22) { tr.fruits = 3; tr.regrow = 0; } }
    }
    for (const d of drops) {
      if (d.z > 0 || d.vz > 0) {
        d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vz -= 280 * dt;
        if (d.z <= 0) { d.z = 0; if (Math.abs(d.vz) > 35) { d.vz = -d.vz * 0.35; d.vx *= 0.45; d.vy *= 0.45; } else d.vz = d.vx = d.vy = 0; }
      }
    }
    drops = drops.filter(d => {
      if (d.z < 5 && Math.hypot(d.x - player.x, d.y - player.y) < 28) {
        const info = d.kind === 'apple' ? ['사과', 120] : d.kind === 'peach' ? ['복숭아', 150] : ['오렌지', 130];
        addItem(info[0], info[1]); audio.playSfx('pickup'); showToast(`${info[0]}을(를) 가방에 담았어요!`);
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
    for (const b of butterflies) { b.phase += dt * 2.2; b.x = b.hx + Math.cos(b.phase * 0.7) * 44; b.y = b.hy + Math.sin(b.phase * 0.9) * 30; }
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
              if (Math.random() < 0.3) v.bubble = { text: v.lines[Math.floor(Math.random() * v.lines.length)], t: 6 };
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
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    particles = particles.filter(p => p.life > 0);
    camX += (Math.max(240, Math.min(MAP_W * TILE - 240, player.x)) - camX) * Math.min(1, dt * 5);
    camY += (Math.max(180, Math.min(MAP_H * TILE - 180, player.y)) - camY) * Math.min(1, dt * 5);
    const curReg = regionAt(player.x, player.y);
    if (curReg.id !== lastRegionId) {
      lastRegionId = curReg.id;
      updateStatusHud();
      showToast(`${curReg.name}에 도착했어요!`);
    }
  }

  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

  function render() {
    if (isIndoors) { renderIndoors(); return; }
    const W = window.innerWidth, H = window.innerHeight;
    const tod = TIMES[timeIdx], sid = SEASONS[seasonIdx].id;
    ctx.fillStyle = tod.ocean; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-camX, -camY);

    const grassPal = sid === 'autumn' ? ['#ceb25c', '#c6a854'] : sid === 'winter' ? ['#ecf4fa', '#e4eef6'] : sid === 'summer' ? ['#6ac25c', '#62ba56'] : ['#82ce70', '#7ac668'];
    const minX = Math.max(0, Math.floor((camX - W / (2 * zoom)) / TILE) - 1);
    const maxX = Math.min(MAP_W - 1, Math.ceil((camX + W / (2 * zoom)) / TILE) + 1);
    const minY = Math.max(0, Math.floor((camY - H / (2 * zoom)) / TILE) - 1);
    const maxY = Math.min(MAP_H - 1, Math.ceil((camY + H / (2 * zoom)) / TILE) + 1);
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
          for (let r = 0; r < 3; r++) {
            const ry = py + 10 + r * 14;
            ctx.strokeStyle = '#6c482a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px + 5, ry); ctx.lineTo(px + TILE - 5, ry); ctx.stroke();
            for (let c = 0; c < 3; c++) {
              const cx = px + 11 + c * 13 + Math.sin(elapsed * 2.4 + x + r) * 1.4;
              ctx.fillStyle = '#52a644'; ctx.beginPath(); ctx.arc(cx, ry - 2, 3.8, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = ccol; ctx.beginPath(); ctx.arc(cx, ry - 4, 2.8, 0, Math.PI * 2); ctx.fill();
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
            ctx.fillStyle = '#b83e36'; ctx.beginPath(); ctx.arc(px + 24, py + 24, 18, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#f6ca52'; ctx.lineWidth = 2.5; ctx.stroke();
            ctx.strokeStyle = '#fcecb8'; ctx.lineWidth = 2.8;
            ctx.beginPath(); ctx.moveTo(px + 15, py + 15); ctx.lineTo(px + 33, py + 33); ctx.moveTo(px + 33, py + 15); ctx.lineTo(px + 15, py + 33); ctx.stroke();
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
    }

    const drawList = [];
    cottages.forEach(c => drawList.push({ y: (c.ty + 1.6) * TILE, draw: () => drawCottage(c, tod.glow, sid) }));
    trees.forEach(tr => drawList.push({ y: (tr.ty + 0.72) * TILE, draw: () => drawTree(tr, sid) }));
    furniture.filter(f => f.kind !== 'picnic').forEach(f => drawList.push({ y: (f.ty + 0.65) * TILE, draw: () => drawFurniture(f, tod.glow) }));
    drops.forEach(d => drawList.push({ y: d.y, draw: () => { ctx.fillStyle = d.kind === 'apple' ? '#ec4442' : d.kind === 'peach' ? '#fc92a4' : '#f89c2c'; ctx.beginPath(); ctx.arc(d.x, d.y - d.z, 7, 0, Math.PI * 2); ctx.fill(); } }));
    villagers.forEach(v => drawList.push({ y: v.y, draw: () => drawVillager(v) }));
    for (const r of remotes.values()) if (!r.simulated || showDemoVisitors) drawList.push({ y: r.y, draw: () => drawHuman(r, !r.simulated) });
    drawList.push({ y: player.y, draw: () => { drawHuman(player, false); drawFishingLine(); } });
    drawList.sort((a, b) => a.y - b.y);
    drawList.forEach(it => it.draw());

    // Festival Plaza Bunting & Props
    drawFestivalPlaza(sid);
    if (sid !== 'winter') {
      for (const b of butterflies) {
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

    villagers.forEach(v => { if (v.bubble) drawBubble(v.x, v.y - 68, v.name, v.bubble.text, '#fffaec'); });
    for (const r of remotes.values()) if ((!r.simulated || showDemoVisitors) && r.bubble) drawBubble(r.x, r.y - 72, r.name, r.bubble.text, '#f0fcf8');
    if (player.bubble) drawBubble(player.x, player.y - 74, player.name, player.bubble.text, '#fffef6');
    ctx.restore();

    if (tod.tint) { ctx.fillStyle = tod.tint; ctx.fillRect(0, 0, W, H); }
    renderMinimap();
  }

  function renderIndoors() {
    const W = window.innerWidth, H = window.innerHeight;
    ctx.fillStyle = '#2e2624'; ctx.fillRect(0, 0, W, H);
    const { ox, oy, rw, rh, wallH } = roomOrigin();
    const wp = WALLPAPERS.find(w => w.id === house.wallpaper) || WALLPAPERS[0];
    const fl = FLOORS.find(f => f.id === house.floor) || FLOORS[0];

    ctx.fillStyle = '#8a603e'; roundRect(ox - 10, oy - wallH - 10, rw + 20, rh + wallH + 20, 18); ctx.fill();
    ctx.fillStyle = wp.bg; roundRect(ox, oy - wallH, rw, wallH, 8); ctx.fill();
    ctx.strokeStyle = wp.stripe; ctx.lineWidth = 2;
    for (let i = 0; i < ROOM_W * 2; i++) { ctx.beginPath(); ctx.moveTo(ox + i * ROOM_TILE / 2, oy - wallH); ctx.lineTo(ox + i * ROOM_TILE / 2, oy); ctx.stroke(); }
    ctx.fillStyle = '#a6764c'; ctx.fillRect(ox, oy - 10, rw, 10);

    // Windows
    for (const wx of [ox + rw * 0.27, ox + rw * 0.73]) {
      ctx.fillStyle = '#8ad4f8'; roundRect(wx - 32, oy - wallH + 16, 64, 46, 6); ctx.fill();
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

    if (hoverRoomTile) {
      ctx.fillStyle = 'rgba(108,212,146,0.32)';
      roundRect(ox + hoverRoomTile.x * ROOM_TILE, oy + hoverRoomTile.y * ROOM_TILE, ROOM_TILE, ROOM_TILE, 6); ctx.fill();
    }

    house.items.filter(i => i.kind === 'rug').forEach(it => drawIndoorItem(ox + (it.tx + 0.5) * ROOM_TILE, oy + (it.ty + 0.5) * ROOM_TILE, it.kind));
    const objs = house.items.filter(i => i.kind !== 'rug').map(it => ({ y: oy + (it.ty + 0.55) * ROOM_TILE, draw: () => drawIndoorItem(ox + (it.tx + 0.5) * ROOM_TILE, oy + (it.ty + 0.55) * ROOM_TILE, it.kind) }));
    const pp = { ...player, x: ox + indoorX * ROOM_TILE, y: oy + indoorY * ROOM_TILE };
    objs.push({ y: pp.y, draw: () => drawHuman(pp, false) });
    objs.sort((a, b) => a.y - b.y);
    objs.forEach(o => o.draw());
  }

  function drawIndoorItem(px, py, kind) {
    if (kind === 'rug') { ctx.fillStyle = '#f6d6da'; roundRect(px - 54, py - 36, 108, 72, 16); ctx.fill(); ctx.fillStyle = '#fceef0'; roundRect(px - 44, py - 26, 88, 52, 11); ctx.fill(); }
    else if (kind === 'bed') { ctx.fillStyle = '#a47248'; roundRect(px - 26, py - 36, 52, 72, 10); ctx.fill(); ctx.fillStyle = '#fcf8f0'; roundRect(px - 22, py - 32, 44, 64, 8); ctx.fill(); ctx.fillStyle = '#7ac6a2'; roundRect(px - 22, py - 4, 44, 36, 8); ctx.fill(); }
    else if (kind === 'table') { ctx.fillStyle = '#ba8654'; roundRect(px - 26, py - 20, 52, 40, 8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px - 8, py - 2, 6, 0, Math.PI * 2); ctx.fill(); }
    else if (kind === 'plant') { ctx.fillStyle = '#c6724c'; ctx.beginPath(); ctx.arc(px, py + 10, 13, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#58ba66'; ctx.beginPath(); ctx.arc(px - 8, py - 6, 10, 0, Math.PI * 2); ctx.arc(px + 8, py - 4, 10, 0, Math.PI * 2); ctx.arc(px, py - 14, 11, 0, Math.PI * 2); ctx.fill(); }
    else if (kind === 'musicbox') { ctx.fillStyle = '#a26840'; roundRect(px - 18, py - 12, 36, 30, 6); ctx.fill(); ctx.fillStyle = '#eec65c'; ctx.beginPath(); ctx.arc(px, py - 12, 11, 0, Math.PI * 2); ctx.fill(); }
    else if (kind === 'bookshelf') { ctx.fillStyle = '#94623c'; roundRect(px - 26, py - 34, 52, 54, 6); ctx.fill(); ['#e26260', '#62a8e0', '#f2c648', '#6cbc7e'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(px - 20 + i * 10, py - 24, 8, 14); ctx.fillRect(px - 20 + i * 10, py - 4, 8, 14); }); }
    else if (kind === 'fireplace') { ctx.fillStyle = '#ba725c'; roundRect(px - 30, py - 34, 60, 52, 6); ctx.fill(); ctx.fillStyle = '#382a26'; roundRect(px - 16, py - 8, 32, 24, 8); ctx.fill(); ctx.fillStyle = '#fc802e'; ctx.beginPath(); ctx.arc(px, py + 6, 8 + Math.sin(elapsed * 11), 0, Math.PI * 2); ctx.fill(); }
    else if (kind === 'sofa') { ctx.fillStyle = '#e8927c'; roundRect(px - 27, py - 19, 54, 18, 8); ctx.fill(); ctx.fillStyle = '#f4a68e'; roundRect(px - 27, py - 6, 54, 24, 8); ctx.fill(); }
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
    const sname = c.isShop ? 'cottage_shop' : (c.isHome || c.label.includes('농장')) ? 'cottage_home' : (c.label.includes('밤토리') || c.label.includes('설산') || c.label.includes('등대')) ? 'cottage_blue' : 'cottage_orange';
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
  }

  function drawFurniture(f, glow) {
    const px = (f.tx + 0.5) * TILE, py = (f.ty + 0.6) * TILE;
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
      const scols = ['', '#4cba8e', '#f27686', '#68aef2', '#f6ca4a', '#b08ae8'];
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
    }
  }

  function drawHuman(p, isOnline) {
    const by = p.y - Math.abs(Math.sin(p.walk)) * 3.8;
    ctx.fillStyle = 'rgba(20,48,24,0.24)'; ctx.beginPath(); ctx.arc(p.x, p.y + 4, 14.5, 0, Math.PI * 2); ctx.fill();
    drawCharacterWithParts(ctx, p.x, by + 6, p, 1.0, p.fx < -0.25);
    if (p.emote) drawEmoteBadge(p.x + 20, by - 54, p.emote);
    drawNameplate(p.x, p.y + 15, p.name, isOnline);
  }

  function drawFishingLine() {
    if (!fishing) return;
    ctx.strokeStyle = 'rgba(245,250,255,0.85)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(player.x + player.fx * 22, player.y - 24); ctx.lineTo(fishing.bx, fishing.by); ctx.stroke();
    ctx.fillStyle = '#eb4c44'; ctx.beginPath(); ctx.arc(fishing.bx, fishing.by, 5, 0, Math.PI * 2); ctx.fill();
    if (fishing.biting) { ctx.fillStyle = '#ffe048'; ctx.beginPath(); ctx.arc(fishing.bx, fishing.by - 22, 12, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#b42a18'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', fishing.bx, fishing.by - 16); }
  }

  function drawNameplate(x, y, name, isOnline) {
    const w = Math.max(52, name.length * 11 + 22);
    ctx.fillStyle = isOnline ? 'rgba(46,132,118,0.88)' : 'rgba(72,56,44,0.82)';
    roundRect(x - w / 2, y - 9, w, 18, 9); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '600 11px "Noto Sans KR", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(name, x, y + 4);
  }

  function drawBubble(x, y, speaker, text, bg) {
    const label = `${speaker}: ${text}`;
    ctx.font = '600 11.5px "Noto Sans KR", sans-serif';
    const w = Math.min(280, Math.max(110, ctx.measureText(label).width + 24));
    ctx.fillStyle = bg; roundRect(x - w / 2, y - 14, w, 26, 12); ctx.fill();
    ctx.strokeStyle = '#ba9a6e'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#483426'; ctx.textAlign = 'center'; ctx.fillText(label, x, y + 3);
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
    mmCtx.fillStyle = '#ffe03a'; mmCtx.beginPath(); mmCtx.arc((player.x / (MAP_W * TILE)) * mmCanvas.width, (player.y / (MAP_H * TILE)) * mmCanvas.height, 4, 0, Math.PI * 2); mmCtx.fill();
  }

  updateStatusHud();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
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
  requestAnimationFrame(loop);
})();
