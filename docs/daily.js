/* 나뭇잎 섬 오늘의 할 일·나뭇잎 스탬프 - 규칙과 표 (웹 버전)
 *
 * 1. 오늘의 할 일: 매일 새벽 5시(내 기기 시각)에 17개 가운데 5개가 새로 나온다 (채집 2 · 교류 1 · 육성 1 · 생활 1).
 *    판은 날짜 번호 하나로만 정해져서, 같은 날짜의 모든 플레이어와 두 버전이 같은 판을 받는다.
 * 2. 나뭇잎 스탬프: 할 일 하나에 1개, 다섯 개를 다 하면 덤 2개 (하루 최대 7개). 박물관 기증 한 번에도 1개.
 * 3. 스탬프 교환소: 스탬프로만 바꿀 수 있는 한정 가구 4종과 꾸미기 파츠 4종 (합계 112개).
 *
 * 여기에는 계산과 문구만 있고 화면·입력·저장은 game.js 가 맡는다.
 * 데스크톱 버전의 src/daily.rs 와 반드시 같은 값을 내야 한다.
 * (tools/balance_check.mjs 가 데스크톱의 --daily-dump 출력과 parityDump() 를 비교한다.)
 */
(function (root) {
  'use strict';

  // ---- 1. 하루의 기준 ----
  const DAY_MS = 86400000;
  /** 하루가 바뀌는 시각: 새벽 5시 */
  const DAY_START_HOUR = 5;
  const DAY_NO_MAX = 9999999;
  /** 날짜 번호. tzMin = 현지 시각 − UTC (분). 한국은 +540. */
  function dayNo(epochMs, tzMin) {
    return Math.floor((epochMs + tzMin * 60000 - DAY_START_HOUR * 3600000) / DAY_MS);
  }
  /** 판에 쓸 수 있는 날짜 번호로 자른다 (1 ~ 9,999,999) */
  function clampDay(n) {
    return typeof n === 'number' && Number.isFinite(n) ? Math.max(1, Math.min(DAY_NO_MAX, Math.floor(n))) : 1;
  }
  /** 다음 판이 나올 때까지 남은 초 */
  function secsUntilNext(epochMs, tzMin) {
    const local = epochMs + tzMin * 60000 - DAY_START_HOUR * 3600000;
    return ((Math.floor(local / DAY_MS) + 1) * DAY_MS - local) / 1000;
  }
  /** 날짜 번호의 [월, 일] (그 판이 시작된 날의 달력 날짜) */
  function dateOf(day) {
    const z = Math.floor(day) + 719468;
    const era = Math.floor(z / 146097);
    const doe = z - era * 146097;
    const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
    const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    const mp = Math.floor((5 * doy + 2) / 153);
    return [mp < 10 ? mp + 3 : mp - 9, doy - Math.floor((153 * mp + 2) / 5) + 1];
  }
  /**
   * 저장된 판을 이어 갈지(false) 오늘의 새 판을 만들지(true) 정한다.
   * 같은 날은 그대로, 오늘이 더 크면 새 판, 시계가 하루 뒤로 갔으면 그대로, 이틀 이상 뒤로 갔으면 새 판.
   */
  function roll(savedDayNo, todayNo) {
    if (savedDayNo <= 0) return true;
    if (todayNo === savedDayNo || todayNo === savedDayNo - 1) return false;
    return true;
  }

  // ---- 2. 할 일 17개 (번호는 저장과 훅에 쓰는 고정 번호) ----
  const CAT_NAMES = ['채집', '교류', '육성', '생활'];
  const TASK = {
    FISH: 0, SOUTH_FISH: 1, BUG: 2, HARVEST: 3, FRUIT: 4, WATER: 5,
    TALK: 6, EMOTE: 7, REGIONS: 8,
    SCHEDULE: 9, CONTEST: 10, ARENA: 11, MEDITATE: 12, SONG: 13,
    SELL: 14, FARM: 15, MUSEUM: 16,
  };
  const TASKS = [
    { cat: 0, name: '낚시꾼의 아침', goal: '물고기 5마리 낚기', count: 5 },
    { cat: 0, name: '다도해 원정', goal: '남쪽 다도해에서 물고기 3마리', count: 3 },
    { cat: 0, name: '나비 관찰', goal: '나비 3마리 잡기', count: 3 },
    { cat: 0, name: '밭일 돕기', goal: '작물 10개 수확', count: 10 },
    { cat: 0, name: '과일 따기', goal: '나무 열매 9개 떨어뜨리기', count: 9 },
    { cat: 0, name: '꽃밭 돌보기', goal: '마른 꽃 5송이에 물 주기', count: 5 },
    { cat: 1, name: '이웃 안부', goal: '주민과 4번 대화', count: 4 },
    { cat: 1, name: '반가운 인사', goal: '감정표현 2번', count: 2 },
    { cat: 1, name: '섬 한 바퀴', goal: '서로 다른 지역 3곳 가 보기', count: 3 },
    { cat: 2, name: '오늘의 수업', goal: '3일 스케줄 1번 마치기', count: 1 },
    { cat: 2, name: '무대 체질', goal: '콘테스트 1번 참가', count: 1 },
    { cat: 2, name: '모래 위 한판', goal: '투기장 대련 1번', count: 1 },
    { cat: 2, name: '설산의 숨', goal: '설산 명상 2번', count: 2 },
    { cat: 2, name: '한 곡 연주', goal: '음악당에서 곡 1번 끝까지', count: 1 },
    { cat: 3, name: '장날', goal: '수집품을 팔아 300벨 벌기', count: 300 },
    { cat: 3, name: '농장 일손', goal: '농장 퀘스트 보상이나 납품 주문 1번', count: 1 },
    { cat: 3, name: '박물관 나들이', goal: '박물관지기 솔과 이야기 1번', count: 1 },
  ];
  const TASK_COUNT = 17;
  const BOARD_SIZE = 5;
  /** 갈래별 [첫 번호, 개수, 뽑는 수] */
  const CAT_PICK = [[0, 6, 2], [6, 3, 1], [9, 5, 1], [14, 3, 1]];
  const BOARD_SEED = 0x4C454146;

  /** 그 날짜의 할 일 5개 (할 일 번호). 계산은 모두 32비트 부호 없는 정수로 한다. */
  function board(day) {
    let h = (day ^ BOARD_SEED) >>> 0;
    h ^= h >>> 16; h = Math.imul(h, 0x85EBCA6B) >>> 0;
    h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35) >>> 0;
    h = (h ^ (h >>> 16)) >>> 0;
    let s = h;
    const below = (n) => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return Math.min(n - 1, Math.floor(((s >>> 8) / 16777216) * n));
    };
    const out = [];
    for (const [from, count, picks] of CAT_PICK) {
      const idx = [];
      for (let i = 0; i < count; i++) idx.push(i);
      for (let i = 0; i < picks; i++) {
        const j = i + below(count - i);
        const t = idx[i]; idx[i] = idx[j]; idx[j] = t;
        out.push(from + idx[i]);
      }
    }
    return out;
  }

  // ---- 3. 오늘의 판 ----
  // dayNo: 판의 날짜 번호(0 = 아직 판 없음) · tasks: 할 일 번호 5개 · prog: 진행 · done: 완료(스탬프 받음)
  // bonus: 덤 2개를 받았는가 · visited: 오늘 가 본 지역 (비트: 1 마을 · 2 동쪽 · 4 서쪽 · 8 남쪽 · 16 북쪽)
  // seenDayNo: 수첩에서 이 판을 열어 본 날 · totalDone: 지금까지 마친 할 일 수
  const BONUS_STAMPS = 2;
  const STAMP_MAX = 9999;
  const TOTAL_DONE_MAX = 999999;
  function freshBoard(day, seenDayNo, totalDone) {
    return {
      dayNo: day, tasks: board(day), prog: [0, 0, 0, 0, 0], done: [false, false, false, false, false],
      bonus: false, visited: 0, seenDayNo: seenDayNo || 0, totalDone: totalDone || 0,
    };
  }
  function num(v, lo, hi, def) {
    return typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : def;
  }
  /** 저장된 판을 다듬고, 날짜가 넘어갔으면 오늘의 새 판으로 바꾼다. todayNo 는 1 이상. */
  function normalize(raw, todayNo) {
    const today = clampDay(todayNo);
    const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const saved = num(src.dayNo, 0, DAY_NO_MAX, 0);
    const seen = num(src.seenDayNo, 0, DAY_NO_MAX, 0);
    const total = num(src.totalDone, 0, TOTAL_DONE_MAX, 0);
    if (roll(saved, today)) return freshBoard(today, seen, total);
    const d = freshBoard(saved, seen, total);
    const prog = Array.isArray(src.prog) ? src.prog : [];
    const done = Array.isArray(src.done) ? src.done : [];
    for (let i = 0; i < BOARD_SIZE; i++) {
      const goal = TASKS[d.tasks[i]].count;
      d.prog[i] = num(prog[i], 0, goal, 0);
      // 목표에 닿았는데 완료 표시가 없으면 완료로 고치되, 스탬프는 다시 주지 않는다.
      d.done[i] = done[i] === true || d.prog[i] >= goal;
      if (d.done[i]) d.prog[i] = goal;
    }
    d.bonus = src.bonus === true;
    d.visited = num(src.visited, 0, 31, 0);
    return d;
  }
  function doneCount(d) { return d.done.filter(Boolean).length; }
  /** 판에서 그 할 일이 놓인 칸 (없으면 -1) */
  function slotOf(d, taskId) { return d.tasks.indexOf(taskId); }
  function popCount(mask) {
    let n = 0;
    for (let m = mask & 31; m > 0; m >>= 1) n += m & 1;
    return n;
  }
  function settle(d, slot, value) {
    const out = { ...d, prog: d.prog.slice(), done: d.done.slice() };
    const goal = TASKS[d.tasks[slot]].count;
    out.prog[slot] = Math.min(goal, value);
    let stamps = 0, completed = false, bonus = false;
    if (out.prog[slot] >= goal) {
      out.done[slot] = true;
      out.totalDone = Math.min(TOTAL_DONE_MAX, out.totalDone + 1);
      completed = true;
      stamps += 1;
      if (!out.bonus && out.done.every(Boolean)) { out.bonus = true; bonus = true; stamps += BONUS_STAMPS; }
    }
    return { daily: out, slot, completed, bonus, stamps };
  }
  /**
   * 한 일을 오늘의 판에 반영한다. taskId = 할 일 번호, units = 더할 양.
   * 돌려주는 값: { daily: 새 판, slot: 진행된 칸(-1 이면 달라진 것 없음), completed, bonus, stamps: 받은 스탬프 }
   */
  function applyEvent(d, taskId, units) {
    const slot = slotOf(d, taskId);
    const n = Math.max(0, Math.floor(units));
    if (slot < 0 || n === 0 || d.done[slot]) return { daily: d, slot: -1, completed: false, bonus: false, stamps: 0 };
    return settle(d, slot, d.prog[slot] + n);
  }
  /** 지역 번호: 0 마을, 1 동쪽, 2 서쪽, 3 남쪽, 4 북쪽 */
  function applyVisit(d, regionIdx) {
    const bit = 1 << Math.max(0, Math.min(4, regionIdx | 0));
    const none = { daily: d, slot: -1, completed: false, bonus: false, stamps: 0 };
    if ((d.visited & bit) !== 0) return none;
    const next = { ...d, visited: d.visited | bit };
    const slot = slotOf(next, TASK.REGIONS);
    if (slot < 0 || next.done[slot]) return { ...none, daily: next };
    const seen = popCount(next.visited);
    if (seen <= next.prog[slot]) return { ...none, daily: next };
    return settle(next, slot, seen);
  }
  function addStamps(stamps, n) { return Math.max(0, Math.min(STAMP_MAX, stamps + n)); }

  // ---- 4. 스탬프 교환소와 한정 파츠 ----
  // 파츠 자리: 0 머리 장식, 1 얼굴, 2 등, 3 목도리 색
  const SLOT_NAMES = ['머리 장식', '얼굴 파츠', '등 파츠', '목도리 색'];
  /** 풀어야 쓸 수 있는 한정 파츠 5종 (저장의 unlocks 와 같은 차례). from: 0 스탬프 교환소, 1 박물관 완성 보상 */
  const UNLOCKS = [
    { name: '이끼 초록 목도리', label: '이끼 초록', slot: 3, part: 6, from: 0 },
    { name: '나뭇잎 볼 스티커', label: '나뭇잎 볼 스티커', slot: 1, part: 5, from: 0 },
    { name: '새싹 머리핀', label: '새싹 머리핀', slot: 0, part: 6, from: 0 },
    { name: '단풍잎 망토', label: '단풍잎 망토', slot: 2, part: 5, from: 0 },
    { name: '황금 나뭇잎 월계관', label: '황금 나뭇잎 월계관', slot: 0, part: 7, from: 1 },
  ];
  const UNLOCK_COUNT = 5;
  /** 박물관 완성 보상으로 풀리는 파츠 (황금 나뭇잎 월계관) */
  const MUSEUM_UNLOCK = 4;
  const LOCK_FROM = ['스탬프 교환소', '박물관 완성 보상'];
  /** 자리별 기본 파츠 수 (이 번호부터가 한정 파츠) */
  const BASE_PARTS = [6, 5, 5, 6];
  /** 그 자리의 그 파츠 번호를 푸는 unlocks 번호 (기본 파츠면 -1) */
  function unlockFor(slot, part) {
    return UNLOCKS.findIndex(u => u.slot === slot && u.part === part);
  }
  /** 그 파츠를 지금 쓸 수 있는가 (기본 파츠이거나 풀린 한정 파츠) */
  function partAllowed(slot, part, unlocks) {
    if (part < BASE_PARTS[slot]) return part >= 0;
    const u = unlockFor(slot, part);
    return u >= 0 && unlocks[u] === true;
  }
  /** 잠긴 파츠의 고르기 줄 글: "🔒 새싹 머리핀 (스탬프 교환소)" 에서 기호를 뺀 뒷부분 */
  function lockLabel(u) { return `${UNLOCKS[u].label} · ${LOCK_FROM[UNLOCKS[u].from]}`; }

  // type: 0 꾸미기 파츠(한 번만), 1 야외 가구, 2 실내 가구 (가구는 여러 번)
  const SHOP = [
    { name: '이끼 초록 목도리', kind: '목도리 색', cost: 6, type: 0, unlock: 0, furn: '' },
    { name: '나뭇잎 볼 스티커', kind: '얼굴 파츠', cost: 10, type: 0, unlock: 1, furn: '' },
    { name: '나뭇잎 우체통', kind: '야외 가구', cost: 12, type: 1, unlock: -1, furn: 'leafpost' },
    { name: '나뭇잎 무드등', kind: '실내 가구', cost: 12, type: 2, unlock: -1, furn: 'leaflamp' },
    { name: '새싹 머리핀', kind: '머리 장식', cost: 14, type: 0, unlock: 2, furn: '' },
    { name: '작은 새집', kind: '야외 가구', cost: 16, type: 1, unlock: -1, furn: 'birdhouse' },
    { name: '스탬프 수집 액자', kind: '실내 가구', cost: 18, type: 2, unlock: -1, furn: 'stampframe' },
    { name: '단풍잎 망토', kind: '등 파츠', cost: 24, type: 0, unlock: 3, furn: '' },
  ];
  /** 한정 가구 6종: [아이디, 이름, 실내인가] — 벨 상점에서는 팔지 않는다 */
  const LIMITED_FURN = [
    ['leafpost', '나뭇잎 우체통', false], ['birdhouse', '작은 새집', false],
    ['leaflamp', '나뭇잎 무드등', true], ['stampframe', '스탬프 수집 액자', true],
    ['fishtank', '유리 어항', true], ['bugframe', '나비 표본 액자', true],
  ];
  /** 살 수 있는가: 0 살 수 있음, 1 스탬프가 모자람, 2 이미 가진 파츠 */
  function canBuy(i, stamps, unlocks) {
    const it = SHOP[i];
    if (!it) return 1;
    if (it.type === 0 && unlocks[it.unlock] === true) return 2;
    return stamps >= it.cost ? 0 : 1;
  }
  function shopTotal() { return SHOP.reduce((s, it) => s + it.cost, 0); }
  function normalizeStamps(v) { return num(v, 0, STAMP_MAX, 0); }
  function normalizeUnlocks(v) {
    const a = Array.isArray(v) ? v : [];
    const out = [];
    for (let i = 0; i < UNLOCK_COUNT; i++) out.push(a[i] === true);
    return out;
  }

  // ---- 5. 문구 ----
  function hasFinal(word) {
    if (!word) return false;
    const code = word.charCodeAt(word.length - 1);
    return code >= 0xAC00 && code <= 0xD7A3 && (code - 0xAC00) % 28 !== 0;
  }
  /** 할 일이 진행됐을 때 그 행동의 안내 끝에 붙일 말 */
  function progressNote(taskId, prog) {
    const t = TASKS[taskId];
    return ` · 할 일 [${t.name} ${prog}/${t.count}]`;
  }
  /** 할 일을 마쳤을 때 안내 끝에 붙일 말 */
  function doneNote(doneToday) { return ` · 할 일 완료! 스탬프 +1 (오늘 ${doneToday}/${BOARD_SIZE})`; }
  const MSG_ALL_DONE = '오늘의 할 일을 모두 마쳤어요! 덤 스탬프 +2';
  const MSG_NEW_DAY = '새 하루예요! 오늘의 할 일이 바뀌었어요 (T)';
  const WINTER_BUG_NOTE = '겨울에는 나비가 숨어요';
  /** "12월 26일의 할 일 · 3/5 완료" */
  function headLine(day, doneToday) {
    const [m, dd] = dateOf(day);
    return `${m}월 ${dd}일의 할 일 · ${doneToday}/${BOARD_SIZE} 완료`;
  }
  /** "새 할 일까지 7시간 12분" */
  function untilText(secs) {
    const mins = Math.max(1, Math.ceil(secs / 60));
    const h = Math.floor(mins / 60), m = mins % 60;
    if (h <= 0) return `새 할 일까지 ${m}분`;
    return m === 0 ? `새 할 일까지 ${h}시간` : `새 할 일까지 ${h}시간 ${m}분`;
  }
  /** "(2개 모자라요)" */
  function shortText(n) { return `(${n}개 모자라요)`; }
  function buyToast(i) {
    const it = SHOP[i];
    const tail = it.type === 0 ? '프로필 창의 꾸미기에서 골라 보세요.'
      : it.type === 1 ? '가구 배치 도구로 섬에 놓아 보세요.' : '내 집에서 놓아 보세요.';
    return `스탬프 ${it.cost}개로 '${it.name}'${hasFinal(it.name) ? '을' : '를'} 교환했어요! ${tail}`;
  }
  function buyShortToast(i, stamps) {
    return `스탬프가 ${SHOP[i].cost - stamps}개 모자라요! 오늘의 할 일과 박물관 기증으로 모아 보세요.`;
  }
  const MSG_OWNED = '이미 가진 꾸미기 파츠예요!';
  function stampLine(stamps) { return `가진 스탬프 ${stamps}개`; }
  function ownedText(n) { return `가진 수 ${n}`; }
  function totalDoneLine(n) { return `지금까지 마친 할 일 ${n}개`; }

  const UI = {
    title: '나뭇잎 수첩',
    button: '수첩',
    buttonTip: '오늘의 할 일 · 도감 · 스탬프 교환 (T · B 키)',
    tabTasks: '오늘의 할 일 (T)',
    tabBook: '도감 (B)',
    tabShop: '스탬프 교환',
    tabTasksShort: '할 일',
    tabBookShort: '도감',
    tabShopShort: '교환',
    stamp: '스탬프',
    stateDone: '도장 쾅!',
    stateNow: '진행 중',
    bonusInfo: '다섯 개를 모두 마치면 덤 스탬프 2개!',
    bonusGot: '오늘의 덤 스탬프 2개를 받았어요!',
    restInfo: '며칠 쉬어도 괜찮아요. 스탬프는 사라지지 않아요.',
    seasonButton: '계절 바꾸기',
    shopInfo: '하루 최대 7개 · 기증 한 번에 1개',
    buy: '교환',
    owned: '교환 완료',
    museumOnly: '박물관 한정: 유리 어항 · 나비 표본 액자 · 황금 나뭇잎 월계관 (세트 보상)',
    shopNote: '스탬프는 벨로 살 수 없어요. 가구는 여러 번 교환할 수 있어요.',
  };
  const UI_KEYS = [
    'title', 'button', 'buttonTip', 'tabTasks', 'tabBook', 'tabShop', 'tabTasksShort', 'tabBookShort', 'tabShopShort',
    'stamp', 'stateDone', 'stateNow', 'bonusInfo', 'bonusGot', 'restInfo', 'seasonButton', 'shopInfo', 'buy', 'owned',
    'museumOnly', 'shopNote',
  ];

  // ---- 두 구현(Rust / JS) 비교용 덤프 ----
  function parityDump() {
    const dumpDaily = (d) => ({
      dayNo: d.dayNo, tasks: d.tasks, prog: d.prog, done: d.done, bonus: d.bonus, visited: d.visited,
      seenDayNo: d.seenDayNo, totalDone: d.totalDone,
    });
    const dumpResult = (r) => [dumpDaily(r.daily), r.slot, r.completed, r.bonus, r.stamps];
    // 날짜 번호 예시 20개: [UTC 시각(ms), 시간대 차이(분)]
    const NOON_KST = 1798254000000; // 2026-12-26 12:00 (한국)
    const clocks = [
      [NOON_KST, 540], [NOON_KST - 7 * 3600000 - 60000, 540], [NOON_KST - 7 * 3600000, 540],
      [NOON_KST, 0], [NOON_KST, -480], [NOON_KST, 330], [NOON_KST, 765], [NOON_KST, -720],
      [0, 0], [0, 540], [0, -480], [5 * 3600000, 0], [5 * 3600000 - 1, 0], [-1, 0], [-86400000, 0],
      [-86400000 * 3 + 5 * 3600000, 0], [86400000 * 365.25 * 30, 60], [1e12, 540], [1.9e12, -300], [4102444800000, 540],
    ];
    const days = [0, 1, 59, 60, 365, 366, 11016, 20812, 20813, 20814, 20815, 20878, 21000, 9999999];

    // 진행 예시: 2026-12-26 의 판(1, 4, 6, 12, 14)에 일들을 차례로 넣는다.
    const run = (day, events) => {
      let d = freshBoard(day, 0, 3);
      const steps = [];
      for (const [kind, a, b] of events) {
        const r = kind === 'visit' ? applyVisit(d, a) : applyEvent(d, a, b);
        d = r.daily;
        steps.push(dumpResult(r));
      }
      return steps;
    };
    const runs = [
      run(20813, [
        ['ev', TASK.FISH, 1], ['ev', TASK.SOUTH_FISH, 1], ['ev', TASK.SOUTH_FISH, 5], ['ev', TASK.SOUTH_FISH, 1],
        ['ev', TASK.FRUIT, 4], ['ev', TASK.FRUIT, 0], ['ev', TASK.FRUIT, 3], ['ev', TASK.FRUIT, 3],
        ['ev', TASK.TALK, 1], ['ev', TASK.TALK, 1], ['ev', TASK.TALK, 1], ['ev', TASK.TALK, 1],
        ['ev', TASK.MEDITATE, 1], ['ev', TASK.MEDITATE, 1], ['ev', TASK.SELL, 120], ['ev', TASK.SELL, 500],
        ['ev', TASK.SELL, 300], ['ev', TASK.TALK, 1], ['visit', 0], ['visit', 4],
      ]),
      run(20814, [
        ['visit', 0], ['visit', 0], ['visit', 4], ['ev', TASK.CONTEST, 1], ['visit', 1], ['visit', 2],
        ['ev', TASK.FARM, 1], ['ev', TASK.FRUIT, 9], ['ev', TASK.SOUTH_FISH, 2.9], ['ev', TASK.SOUTH_FISH, 1],
        ['ev', TASK.SOUTH_FISH, 1], ['ev', TASK.MUSEUM, 1],
      ]),
      run(20815, [
        ['ev', TASK.MUSEUM, 1], ['ev', TASK.SCHEDULE, 1], ['ev', TASK.EMOTE, 1], ['ev', TASK.EMOTE, 1],
        ['ev', TASK.FISH, 5], ['ev', TASK.SOUTH_FISH, 3], ['ev', TASK.FISH, 1], ['visit', 3],
      ]),
    ];

    // 저장 예시의 다듬기 결과: [저장 데이터, 오늘]
    const samples = [
      [null, 20813],
      ['daily', 20813],
      [{ dayNo: 20813, prog: [3, 9, 2, 2, 120], done: [true, false, false, true, false], bonus: false, visited: 17, seenDayNo: 20813, totalDone: 41 }, 20813],
      [{ dayNo: 20813, prog: [3, 9, 4, 2, 300], done: [true, true, true, true, true], bonus: true, visited: 31, seenDayNo: 20813, totalDone: 45 }, 20814],
      [{ dayNo: 20813, prog: [1, 1, 1, 1, 1], done: [false, false, false, false, false], seenDayNo: 20800, totalDone: 7 }, 20843],
      [{ dayNo: 20813, prog: [2, 5, 1, 0, 10], done: [false, false, false, false, false], visited: 3, totalDone: 2 }, 20812],
      [{ dayNo: 20813, prog: [2, 5, 1, 0, 10], done: [true, false, false, false, false], visited: 3, totalDone: 2 }, 20811],
      [{ dayNo: -5, prog: 'x', done: 1, bonus: 'yes', visited: 99, seenDayNo: 1e9, totalDone: -3 }, 20813],
      [{ dayNo: 20813.9, prog: [99, -1, 2.7, '2', null], done: [1, 'true', true], bonus: true, visited: 32.5, totalDone: 1e9 }, 20813],
      [{ dayNo: 20813, prog: [0, 0, 0, 0, 0], done: [true, false, false, false, false] }, 0],
      [[1, 2, 3], 5],
    ];

    return {
      rules: {
        dayStartHour: DAY_START_HOUR, dayNoMax: DAY_NO_MAX, taskCount: TASK_COUNT, boardSize: BOARD_SIZE,
        bonusStamps: BONUS_STAMPS, stampMax: STAMP_MAX, totalDoneMax: TOTAL_DONE_MAX, boardSeed: BOARD_SEED,
        catNames: CAT_NAMES, catPick: CAT_PICK, shopTotal: shopTotal(), unlockCount: UNLOCK_COUNT,
        museumUnlock: MUSEUM_UNLOCK, baseParts: BASE_PARTS, slotNames: SLOT_NAMES, lockFrom: LOCK_FROM,
      },
      tasks: TASKS.map((t, i) => ({
        cat: t.cat, name: t.name, goal: t.goal, count: t.count,
        notes: [progressNote(i, 1), progressNote(i, t.count)],
      })),
      taskIds: [
        TASK.FISH, TASK.SOUTH_FISH, TASK.BUG, TASK.HARVEST, TASK.FRUIT, TASK.WATER, TASK.TALK, TASK.EMOTE, TASK.REGIONS,
        TASK.SCHEDULE, TASK.CONTEST, TASK.ARENA, TASK.MEDITATE, TASK.SONG, TASK.SELL, TASK.FARM, TASK.MUSEUM,
      ],
      dayNos: clocks.map(([ms, tz]) => [dayNo(ms, tz), secsUntilNext(ms, tz)]),
      clampDays: [-5, 0, 1, 20813.7, 9999999, 10000000].map(clampDay),
      dates: days.map(dateOf),
      boardsLow: Array.from({ length: 1000 }, (_, i) => board(i)),
      boardsNow: Array.from({ length: 1000 }, (_, i) => board(20000 + i)),
      boardsEdge: [-1, 9999999, 4294967295, 2147483648].map(board),
      rolls: [[0, 20813], [20813, 20813], [20813, 20814], [20813, 20843], [20813, 20812], [20813, 20811], [20813, 1], [1, 1], [1, 2]]
        .map(([a, b]) => roll(a, b)),
      runs,
      normalized: samples.map(([raw, today]) => dumpDaily(normalize(raw, today))),
      doneCounts: [[false, false, false, false, false], [true, false, true, false, false], [true, true, true, true, true]]
        .map(done => doneCount({ done })),
      stamps: [[0, 1], [9998, 3], [5, -9], [9999, 1]].map(([a, b]) => addStamps(a, b)),
      stampNorm: [0, 12, -4, 10000, 3.9, 'x', null].map(normalizeStamps),
      unlockNorm: [null, [true, false, true], [1, 'x', true, true, true, true], 'no'].map(normalizeUnlocks),
      unlocks: UNLOCKS.map((u, i) => ({ name: u.name, label: u.label, slot: u.slot, part: u.part, from: u.from, lock: lockLabel(i) })),
      unlockFor: [[0, 0], [0, 5], [0, 6], [0, 7], [0, 8], [1, 4], [1, 5], [2, 5], [3, 5], [3, 6], [3, 7]].map(([s, p]) => unlockFor(s, p)),
      partAllowed: [[0, 5], [0, 6], [0, 7], [0, 8], [1, 5], [2, 5], [3, 6], [3, 7]].map(([s, p]) => [
        partAllowed(s, p, [false, false, false, false, false]), partAllowed(s, p, [true, true, true, true, true]),
        partAllowed(s, p, [false, false, true, false, false]),
      ]),
      shop: SHOP.map((it, i) => ({
        name: it.name, kind: it.kind, cost: it.cost, type: it.type, unlock: it.unlock, furn: it.furn,
        toast: buyToast(i), short: buyShortToast(i, 3),
        can: [canBuy(i, 0, [false, false, false, false, false]), canBuy(i, it.cost, [false, false, false, false, false]),
          canBuy(i, 9999, [true, true, true, true, true]), canBuy(i, it.cost - 1, [false, false, false, false, false])],
      })),
      limitedFurn: LIMITED_FURN,
      messages: [MSG_ALL_DONE, MSG_NEW_DAY, WINTER_BUG_NOTE, MSG_OWNED],
      texts: [
        ...[1, 4, 5].map(doneNote), headLine(20813, 3), headLine(20814, 0), headLine(20878, 5), headLine(1, 1),
        ...[0, 1, 59, 60, 61, 3600, 3601, 25920, 86400].map(untilText), ...[1, 12].map(shortText),
        ...[0, 12, 9999].map(stampLine), ...[0, 3].map(ownedText), ...[0, 41].map(totalDoneLine),
      ],
      ui: UI_KEYS.map(k => UI[k]),
    };
  }

  const api = {
    DAY_MS, DAY_START_HOUR, DAY_NO_MAX, dayNo, clampDay, secsUntilNext, dateOf, roll,
    CAT_NAMES, TASK, TASKS, TASK_COUNT, BOARD_SIZE, CAT_PICK, board,
    BONUS_STAMPS, STAMP_MAX, TOTAL_DONE_MAX, freshBoard, normalize, doneCount, slotOf, popCount, applyEvent, applyVisit, addStamps,
    SLOT_NAMES, UNLOCKS, UNLOCK_COUNT, MUSEUM_UNLOCK, LOCK_FROM, BASE_PARTS, unlockFor, partAllowed, lockLabel,
    SHOP, LIMITED_FURN, canBuy, shopTotal, normalizeStamps, normalizeUnlocks,
    progressNote, doneNote, MSG_ALL_DONE, MSG_NEW_DAY, WINTER_BUG_NOTE, MSG_OWNED,
    headLine, untilText, shortText, buyToast, buyShortToast, stampLine, ownedText, totalDoneLine, UI,
    parityDump,
  };

  root.LeafDaily = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
