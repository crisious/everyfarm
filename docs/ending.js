/* 나뭇잎 섬 성장 엔딩·앨범 - 규칙과 표 (웹 버전)
 *
 * 1. 섬에서의 300일 발표회: 육성 300일차부터 열 수 있다. 여는 것도, 미루는 것도, 그냥 계속 하는 것도 플레이어가 고른다.
 * 2. 엔딩 14가지: 그 순간의 이번 세대 기록으로, 표의 위에서부터 처음 맞는 것 하나가 정해진다 (난수 없음).
 * 3. 앨범: 본 엔딩과 지난 기록이 세대를 넘어 남는다.
 * 4. 유산: 발견한 엔딩마다 한 번씩 능력치 +2/+1, 능력치마다 최대 +4. 육성을 새로 시작할 때 시작 능력치에 더한다.
 *
 * 여기에는 계산과 문구만 있고 화면·입력·저장은 game.js 가 맡는다.
 * 데스크톱 버전의 src/ending.rs 와 반드시 같은 값을 내야 한다.
 * (tools/balance_check.mjs 가 데스크톱의 --ending-dump 출력과 parityDump() 를 비교한다.)
 */
(function (root) {
  'use strict';
  /** 벨 액수는 어디서나 세 자리마다 쉼표를 찍는다 (윗줄의 벨 표시와 같은 모양) */
  function fmtBell(n) { return String(Math.trunc(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  // ---- 1. 기준 ----
  /** 발표회를 처음 열 수 있는 날 */
  const ENDING_DAY = 300;
  /** 미루거나 한 번 연 뒤 다시 알리기까지의 날 수 */
  const SNOOZE_DAYS = 20;
  /** 유산으로 능력치 하나에 더해지는 최댓값 */
  const LEGACY_CAP = 4;
  /** 엔딩 종류를 처음 발견했을 때의 보상 */
  const FIRST_BELLS = 300;
  const FIRST_STAMPS = 2;
  /** 앨범에 남기는 지난 기록의 최대 줄 수 */
  const RECORD_CAP = 24;
  const GEN_MAX = 999;
  const SEEN_MAX = 999;
  const DAY_MAX = 9999999;
  /** 활동 횟수(acts) 한 칸의 최댓값. acts = 숫자 12개: 앞의 6개는 능력치별 수업 횟수, 뒤의 6개는 능력치별 아르바이트 횟수 */
  const ACT_MAX = 999999;
  const COUNT = 14;
  const STAT_NAMES = ['체력', '지성', '감성', '매력', '사교', '기품'];
  /** 육성을 처음 시작할 때의 능력치 (체력·지성·감성·매력·사교·기품) */
  const BASE_STATS = [25, 22, 26, 24, 28, 22];
  /** 후일담에 '넉넉한 저금통' 줄이 붙는 벨 */
  const RICH_BELLS = 8000;

  // 조건에 쓰는 문턱
  const MAYOR_STAT = 450, MAYOR_FRIENDS = 2, MAYOR_TROPHIES = 10;
  const TROUPE_RIVALS = 4, TROUPE_CUPS = 6;
  const ACTIVITY_STAT = 700;
  const MAESTRO_XP = 400;
  const FESTIVAL_GOLDS = 2;
  const MERCHANT_ORDERS = 6;
  const FARMER_CHAPTER = 8, FARMER_STAT = 550;
  const CAREER_STAT = 850;

  // ---- 2. 엔딩 표 (번호 = 우선순위 = 앨범 칸 순서) ----
  const ENDINGS = [
    {
      id: 'mayor', name: '나뭇잎 섬 촌장', color: [240, 196, 84], legacy: [1, 1, 1, 1, 1, 1],
      cond: '여섯 능력치 모두 450 이상 · 단짝 주민 2명 이상 · 트로피 10개 이상',
      hint: '무엇 하나 빠지지 않고, 친구도 트로피도 많은 사람에게',
      lines: ['섬 주민 모두가 손을 들어 새 촌장을 뽑았어요.', '아침마다 광장을 돌며 인사를 건네고, 저녁에는 모두의 이야기를 들어요.', '나뭇잎 섬은 오늘도 평화로워요.'],
    },
    {
      id: 'troupe', name: '섬 순회 공연단 단장', color: [236, 130, 170], legacy: [0, 0, 1, 2, 0, 0],
      cond: '인연 3단계 라이벌 4명 모두 · 콘테스트 우승컵 6개 이상',
      hint: '무대에서 만난 맞수 넷 모두와 끝까지 친해지면',
      lines: ['맞수였던 친구들과 작은 공연단을 꾸렸어요.', '배 한 척에 악기와 의상을 싣고 이웃 섬을 돌며 무대를 열어요.', '막이 오를 때마다 객석에서 나뭇잎 응원봉이 흔들려요.'],
    },
    {
      id: 'arena', name: '투기장 사범', color: [226, 150, 84], legacy: [2, 0, 0, 0, 0, 1],
      cond: '투기장 챔피언 격파 · 체력 700 이상',
      hint: '서쪽 사막의 가장 높은 자리에 선 튼튼한 사람에게',
      lines: ['챔피언의 자리를 내려놓고 투기장의 사범이 되었어요.', '모래바람 속에서 수련생들에게 넘어지는 법부터 가르쳐요.', '"이기는 것보다 다시 일어나는 게 먼저란다."'],
    },
    {
      id: 'maestro', name: '섬마을 악단 지휘자', color: [120, 170, 232], legacy: [0, 1, 2, 0, 0, 0],
      cond: '악기 하나 숙련(숙련도 400) 이상 · 감성 700 이상',
      hint: '악기 하나를 오래 붙든 감성 가득한 사람에게',
      lines: ['음악당 무대 한가운데에서 지휘봉을 들었어요.', '주민들의 서툰 연주도 한데 모이면 근사한 합주가 돼요.', '해 질 녘이면 섬마을에 음악이 흘러요.'],
    },
    {
      id: 'festival', name: '사계절 축제 감독', color: [244, 160, 190], legacy: [0, 0, 0, 2, 1, 0],
      cond: '무대 금메달 이상인 계절 2개 이상 · 매력 700 이상',
      hint: '두 계절의 무대에서 금빛으로 빛난 인기인에게',
      lines: ['사계절 축제를 도맡는 감독이 되었어요.', '봄에는 꽃길을, 겨울에는 눈 등불을 준비하느라 일 년 내내 바빠요.', '축제 날 웃는 얼굴들을 보면 피곤이 싹 가셔요.'],
    },
    {
      id: 'merchant', name: '도토리 상단 대표', color: [198, 156, 98], legacy: [0, 1, 0, 0, 2, 0],
      cond: '농장 납품 주문 6건 이상 · 사교 700 이상',
      hint: '납품 수레를 여러 번 채운 붙임성 좋은 사람에게',
      lines: ['납품 수레가 줄을 잇는 도토리 상단을 열었어요.', '농장의 채소와 과일이 섬 구석구석 제때 닿아요.', '장부 첫 장에는 "덤은 넉넉하게"라고 적혀 있어요.'],
    },
    {
      id: 'farmer', name: '동쪽 농장 농장주', color: [150, 200, 96], legacy: [2, 0, 0, 0, 1, 0],
      cond: '농장 이야기 8장 완료 · 체력 550 이상',
      hint: '농장지기의 이야기를 끝까지 들은 부지런한 사람에게',
      lines: ['동쪽 농장의 밭 한 뙈기를 물려받았어요.', '새벽 이슬을 맞으며 씨앗을 심고, 수확한 것은 이웃과 나눠요.', '흙 묻은 장화가 가장 아끼는 신발이 되었어요.'],
    },
    {
      id: 'guard', name: '섬 지킴이 대장', color: [232, 120, 100], legacy: [2, 0, 0, 0, 0, 1],
      cond: '체력 850 이상이고 체력이 가장 높음',
      hint: '체력이 누구보다 뛰어나면',
      lines: ['섬 지킴이 대장이 되어 등대와 숲길을 살펴요.', '길 잃은 아이를 업어 주고, 태풍이 오면 가장 먼저 달려가요.', '모두가 대장을 보면 마음이 놓인대요.'],
    },
    {
      id: 'librarian', name: '나뭇잎 도서관 사서', color: [112, 150, 220], legacy: [0, 2, 0, 0, 0, 1],
      cond: '지성 850 이상이고 지성이 가장 높음',
      hint: '지성이 누구보다 뛰어나면',
      lines: ['나뭇잎 도서관의 사서가 되었어요.', '책마다 어울리는 독자를 찾아 주는 게 가장 즐거운 일이에요.', '비 오는 날이면 도서관은 섬에서 가장 포근한 곳이 돼요.'],
    },
    {
      id: 'painter', name: '숲속 아틀리에 화가', color: [170, 130, 224], legacy: [0, 0, 2, 1, 0, 0],
      cond: '감성 850 이상이고 감성이 가장 높음',
      hint: '감성이 누구보다 뛰어나면',
      lines: ['숲속에 작은 아틀리에를 열었어요.', '계절이 바뀔 때마다 섬 풍경을 그려 광장에 걸어요.', '그림 앞에서 발걸음을 멈추는 주민이 늘었어요.'],
    },
    {
      id: 'cafe', name: '마을 카페 주인', color: [238, 150, 130], legacy: [0, 0, 0, 2, 1, 0],
      cond: '매력 850 이상이고 매력이 가장 높음',
      hint: '매력이 누구보다 뛰어나면',
      lines: ['광장 모퉁이에 작은 카페를 차렸어요.', '단골마다 좋아하는 차와 자리를 다 외우고 있어요.', '문을 열면 "어서 와요!" 하는 목소리가 먼저 반겨요.'],
    },
    {
      id: 'post', name: '나뭇잎 우체국장', color: [240, 180, 80], legacy: [0, 1, 0, 0, 2, 0],
      cond: '사교 850 이상이고 사교가 가장 높음',
      hint: '사교가 누구보다 뛰어나면',
      lines: ['나뭇잎 우체국의 국장이 되었어요.', '섬 사람들의 소식과 마음을 편지 가방에 담아 날라요.', '누구네 집 초인종 소리가 어떤지도 다 알아요.'],
    },
    {
      id: 'tea', name: '찻집 다도 선생님', color: [120, 190, 170], legacy: [0, 1, 0, 0, 0, 2],
      cond: '기품 850 이상이고 기품이 가장 높음',
      hint: '기품이 누구보다 뛰어나면',
      lines: ['찻집에서 다도를 가르치는 선생님이 되었어요.', '물 끓는 소리를 듣는 법부터 천천히 알려 줘요.', '찻잔을 내려놓으면 모두 한결 차분해져요.'],
    },
    {
      id: 'neighbor', name: '모두의 다정한 이웃', color: [140, 200, 140], legacy: [0, 0, 1, 0, 2, 0],
      cond: '조건 없음 (다른 엔딩의 조건에 맞지 않을 때)',
      hint: '이것저것 조금씩 즐기며 300일을 보내면',
      lines: ['특별한 직함은 없지만, 섬의 모두가 이름을 불러 주는 이웃이 되었어요.', '낚시도, 밭일도, 수다도 조금씩 다 좋아해요.', '오늘도 누군가 문을 두드려요. "같이 놀자!"'],
    },
  ];
  const FALLBACK = COUNT - 1;
  /** 능력치 직업 엔딩의 첫 번호 (체력부터 여섯 개가 이어진다) */
  const CAREER_FROM = 7;

  // ---- 3. 판정 ----
  /**
   * 가장 높은 능력치의 번호. 값이 같으면 이번 세대에 그 능력치의 수업을 더 많이 들은 쪽(acts 의 앞 6칸)이 이기고,
   * 수업 횟수도 같으면 그 능력치의 아르바이트를 더 많이 한 쪽(acts 의 뒤 6칸)이 이긴다.
   * 그것도 같거나 횟수 기록이 없으면(예전 저장) 앞쪽(체력 → 기품)이 이긴다.
   */
  function topStat(stats, acts) {
    const a = Array.isArray(acts) ? acts : [];
    const n = (i) => (isNum(a[i]) ? a[i] : 0);
    const more = (i, b) => (n(i) !== n(b) ? n(i) > n(b) : n(i + 6) > n(b + 6));
    let best = 0;
    for (let i = 1; i < 6; i++) {
      if (stats[i] > stats[best] || (stats[i] === stats[best] && more(i, best))) best = i;
    }
    return best;
  }
  /**
   * 엔딩 번호(0~13)를 고른다. 표의 위에서부터 처음 맞는 것.
   * input = { stats[6], bestFriends, trophies, cups, champion, farmChapter, farmOrders, festGold, musicXp, rivalTop, acts[12] }
   * acts = 이번 세대에 마친 능력치별 수업 횟수 6개 + 아르바이트 횟수 6개 (가장 높은 능력치가 같을 때만 쓴다. 없어도 된다)
   */
  function choose(input) {
    const s = input.stats;
    if (Math.min(s[0], s[1], s[2], s[3], s[4], s[5]) >= MAYOR_STAT
      && input.bestFriends >= MAYOR_FRIENDS && input.trophies >= MAYOR_TROPHIES) return 0;
    if (input.rivalTop >= TROUPE_RIVALS && input.cups >= TROUPE_CUPS) return 1;
    if (input.champion && s[0] >= ACTIVITY_STAT) return 2;
    if (input.musicXp >= MAESTRO_XP && s[2] >= ACTIVITY_STAT) return 3;
    if (input.festGold >= FESTIVAL_GOLDS && s[3] >= ACTIVITY_STAT) return 4;
    if (input.farmOrders >= MERCHANT_ORDERS && s[4] >= ACTIVITY_STAT) return 5;
    if (input.farmChapter >= FARMER_CHAPTER && s[0] >= FARMER_STAT) return 6;
    const top = topStat(s, input.acts);
    if (s[top] >= CAREER_STAT) return CAREER_FROM + top;
    return FALLBACK;
  }

  // ---- 4. 유산 ----
  /** 발견한 엔딩(seen[i] > 0)들의 유산을 더하고 능력치마다 LEGACY_CAP 으로 자른다. */
  function legacy(seen) {
    const out = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < COUNT; i++) {
      if (!(seen[i] > 0)) continue;
      for (let k = 0; k < 6; k++) out[k] = Math.min(LEGACY_CAP, out[k] + ENDINGS[i].legacy[k]);
    }
    return out;
  }
  /** 육성을 새로 시작할 때의 능력치 = 기본값 + 유산 */
  function startStats(seen) {
    const leg = legacy(seen);
    return BASE_STATS.map((v, i) => v + leg[i]);
  }
  function seenCount(seen) {
    let n = 0;
    for (let i = 0; i < COUNT; i++) if (seen[i] > 0) n++;
    return n;
  }

  // ---- 5. 상태 ----
  function emptyAlbum() {
    return { ver: 1, gen: 1, seen: new Array(COUNT).fill(0), records: [] };
  }
  function emptyRun() {
    return { invited: false, snoozeDay: 0, heldDay: 0, ending: -1 };
  }
  function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
  function int(v, def, lo, hi) {
    return isNum(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : def;
  }
  function arr(v) { return Array.isArray(v) ? v : []; }
  /** 저장된 앨범을 지금 규칙에 맞게 다듬는다. 모양이 틀린 항목만 기본값이 된다. */
  function normalizeAlbum(raw) {
    const out = emptyAlbum();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    out.gen = int(raw.gen, 1, 1, GEN_MAX);
    const seen = arr(raw.seen);
    for (let i = 0; i < COUNT; i++) out.seen[i] = int(seen[i], 0, 0, SEEN_MAX);
    for (const r of arr(raw.records)) {
      if (!r || typeof r !== 'object' || Array.isArray(r) || !isNum(r.ending)) continue;
      const e = Math.floor(r.ending);
      if (e < 0 || e >= COUNT) continue;
      const st = arr(r.stats), rv = arr(r.rv);
      out.records.push({
        gen: int(r.gen, 1, 1, GEN_MAX),
        day: int(r.day, 1, 1, DAY_MAX),
        ending: e,
        stats: [0, 1, 2, 3, 4, 5].map(i => int(st[i], 0, 0, 999)),
        rv: [0, 1, 2, 3].map(i => int(rv[i], 0, 0, 4)),
        ex: int(r.ex, 0, 0, 3),
      });
    }
    if (out.records.length > RECORD_CAP) out.records = out.records.slice(out.records.length - RECORD_CAP);
    // 기록에 있는 엔딩은 적어도 한 번 본 것이다.
    for (const r of out.records) if (out.seen[r.ending] === 0) out.seen[r.ending] = 1;
    return out;
  }
  /** 활동 횟수의 빈 값: 수업 6칸 + 아르바이트 6칸 (각각 체력·지성·감성·매력·사교·기품) */
  function emptyActs() { return [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; }
  /** 저장된 활동 횟수를 다듬는다. 없거나 모양이 틀린 칸은 0 (0 이면 동점일 때 예전 순서대로 정해진다). */
  function normalizeActs(raw) {
    const a = arr(raw);
    return emptyActs().map((_, i) => int(a[i], 0, 0, ACT_MAX));
  }
  /** 수업(job = false)이나 아르바이트(job = true) 한 번을 그 활동의 주 능력치(stat 0~5) 칸에 적는다. 휴식(stat < 0)은 적지 않는다. */
  function countAct(acts, stat, job) {
    const i = stat + (job ? 6 : 0);
    if (stat >= 0 && stat < 6) acts[i] = Math.min(ACT_MAX, acts[i] + 1);
    return acts;
  }
  /** 저장된 발표회 진행 상태를 다듬는다. */
  function normalizeRun(raw) {
    const out = emptyRun();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    out.invited = raw.invited === true;
    out.snoozeDay = int(raw.snoozeDay, 0, 0, DAY_MAX);
    out.heldDay = int(raw.heldDay, 0, 0, DAY_MAX);
    out.ending = int(raw.ending, -1, -1, COUNT - 1);
    if (out.ending < 0 || out.heldDay === 0) { out.ending = -1; out.heldDay = 0; }
    return out;
  }

  // ---- 6. 발표회의 흐름 ----
  /** 다음 발표회를 열 수 있는 날 */
  function nextDay(run) {
    return run.heldDay > 0 ? Math.max(ENDING_DAY, run.heldDay + SNOOZE_DAYS) : ENDING_DAY;
  }
  /** 지금 발표회를 열 수 있는가 */
  function ready(day, run) { return day >= nextDay(run); }
  /** '수첩' 버튼에 금빛 점을 켤 것인가 (열 수 있고, 미뤄 둔 날이 지났을 때) */
  function alert(day, run) { return ready(day, run) && day >= run.snoozeDay; }
  /** 알림을 SNOOZE_DAYS 일 미룬다. */
  function snooze(run, day) {
    run.invited = true;
    run.snoozeDay = Math.min(DAY_MAX, day + SNOOZE_DAYS);
    return run;
  }
  /**
   * 발표회를 열어 엔딩을 앨범에 적는다. 그 종류를 처음 봤으면 true.
   * stats = 그때의 능력치 6개, rv = 라이벌 4명의 단계 코드(0~4), ex = 후일담 표시(exFlags)
   */
  function hold(album, run, day, ending, stats, rv, ex) {
    const first = album.seen[ending] === 0;
    album.seen[ending] = Math.min(SEEN_MAX, album.seen[ending] + 1);
    album.records.push({ gen: album.gen, day, ending, stats: stats.slice(0, 6), rv: rv.slice(0, 4), ex });
    if (album.records.length > RECORD_CAP) album.records.splice(0, album.records.length - RECORD_CAP);
    run.invited = true;
    run.heldDay = day;
    run.ending = ending;
    return first;
  }
  /** 새 세대의 번호 */
  function nextGen(gen) { return Math.min(GEN_MAX, gen + 1); }
  /** 후일담 표시: 1 = 박물관 완성, 2 = 벨이 넉넉함 */
  function exFlags(museumComplete, bells) {
    return (museumComplete ? 1 : 0) | (bells >= RICH_BELLS ? 2 : 0);
  }
  /** 후일담 가운데 라이벌이 아닌 줄 */
  function extraLines(ex) {
    const out = [];
    if (ex & 1) out.push('박물관 문 위의 금빛 나뭇잎은 여전히 반짝여요.');
    if (ex & 2) out.push('넉넉한 저금통 덕분에 새 일을 시작할 때 든든했대요.');
    return out;
  }

  // ---- 7. 문구 ----
  const KEEP = [
    '벨',
    '집과 가구 (가진 것 · 놓은 것)',
    '가방 (수집품 · 작물)',
    '심은 꽃',
    '산 악기',
    '수첩 (도감 · 박물관 · 스탬프 · 한정 꾸미기)',
    '겉모습 · 프로필',
    '앨범 (엔딩 기록)',
    '탐험 기록과 보물 · 별조각 · 재료와 도시락',
    '주민 이야기 (끝낸 이야기 · 알게 된 취향 · 생일 · 맡은 부탁. 우정은 처음부터)',
    '섬 평가 · 손님 숙소 (방 · 가구 · 방명록) · 교배한 꽃 · 계절 옷',
    '특산물 시세 (섬 특산물 · 오늘 받은 덤) · 섬 자랑 카드 · 방명록',
    '계절 도감과 명절 기념품 (설정은 기기에 따로 있어 그대로)',
  ];
  const CLEAR = [
    '능력치 · 스트레스 · 날짜',
    '콘테스트 리그 · 참가권',
    '투기장 랭크',
    '동물 주민 우정',
    '농장 퀘스트 (이야기 · 주문 · 평판)',
    '계절 축제 기록 (도장판 · 메달 · 명성)',
    '악기 숙련도 · 곡 기록',
    '트로피 (박물관 세트 트로피는 다시 달아 줘요)',
    '육성 일기',
    '라이벌 인연',
  ];
  const UI = {
    tab: '앨범 (L)', tabShort: '앨범',
    inviteTitle: '섬에서의 300일 발표회',
    inviteNote: '발표회를 열어도 사라지는 것은 없어요. 새 세대는 그 뒤에 따로 고를 수 있어요.',
    holdBtn: '발표회 열기', laterBtn: '나중에', viewBtn: '엔딩 다시 보기', newGenBtn: '새 세대 시작…',
    stayBtn: '이 섬에서 계속 지내기', backBtn: '앨범으로',
    endingHead: '섬에서의 발표회',
    epilogueHead: '그 뒤의 이야기',
    stayNote: '계속 지내도 잃는 것은 없어요. 20일 뒤에 발표회를 다시 열 수 있어요.',
    confirmTitle: '새 세대를 시작할까요?',
    confirmNote: '아래 목록대로만 바뀌어요. 시작하면 되돌릴 수 없어요.',
    keepHead: '그대로 남는 것', clearHead: '처음으로 돌아가는 것', cancelBtn: '돌아가기',
    gridHead: '엔딩 앨범', recordHead: '지난 기록', rivalHead: '콘테스트 라이벌',
    unknown: '???',
    noRecord: '아직 기록이 없어요. 300일차에 첫 발표회를 열어 보세요!',
    tieNote: '가장 높은 능력치가 둘 이상 같으면, 이번 세대에 그 능력치의 수업을 더 많이 들은 쪽의 엔딩이 돼요. 수업 횟수도 같으면 아르바이트를 더 많이 한 쪽이에요.',
    legacyNote: '유산은 발견한 엔딩마다 한 번, 능력치마다 최대 +4. 육성을 새로 시작할 때 시작 능력치에 더해져요.',
    resetNote: '능력치·리그·랭크·우정·농장 퀘스트·축제 기록·악기 숙련도·트로피·일기·라이벌 인연만 처음으로 돌아가요. 벨과 수집품, 가구, 산 악기, 수첩, 앨범은 그대로예요.',
  };
  const MSG_INVITE = '섬에서의 300일 발표회를 열 수 있어요! 수첩의 앨범(L)에서 확인해 보세요.';
  const MSG_NOT_READY = '아직 발표회를 열 수 없어요.';
  const MSG_NEED_ENDING = '이번 세대의 발표회를 먼저 열어야 새 세대를 시작할 수 있어요.';
  const MSG_STAY = '이 섬에서 계속 지내기로 했어요. 바뀐 것은 없어요!';

  /** "체력+2 · 감성+1" (하나도 없으면 none) */
  function legacyText(leg, none) {
    const parts = [];
    for (let i = 0; i < 6; i++) if (leg[i] > 0) parts.push(`${STAT_NAMES[i]}+${leg[i]}`);
    return parts.length ? parts.join(' · ') : none;
  }
  /** 초대장의 한 줄 */
  function inviteLine(day, run) {
    const name = run.ending >= 0 ? ENDINGS[run.ending].name : '';
    if (ready(day, run)) {
      return run.ending >= 0
        ? `${day}일차 — 발표회를 다시 열 수 있어요! (지난 엔딩: ${name})`
        : `${day}일차 — 발표회를 열 수 있어요! 지금까지의 기록으로 엔딩이 정해져요.`;
    }
    if (run.ending >= 0) return `이번 세대의 엔딩: ${name} · 다음 발표회는 ${nextDay(run)}일차부터 (지금 ${day}일차)`;
    return `섬에서의 300일까지 ${ENDING_DAY - day}일 남았어요 (지금 ${day}일차)`;
  }
  function genLine(gen, seen) {
    return `${gen}세대 · 발견한 엔딩 ${seenCount(seen)}/${COUNT} · 유산 ${legacyText(legacy(seen), '아직 없음')}`;
  }
  /** "새 시작 능력치: 체력 25+2 · 지성 22 · …" */
  function startLine(seen) {
    const leg = legacy(seen);
    return '새 시작 능력치: ' + BASE_STATS.map((v, i) => `${STAT_NAMES[i]} ${v}${leg[i] > 0 ? `+${leg[i]}` : ''}`).join(' · ');
  }
  /** 엔딩 장면의 유산 줄 */
  function legacyLine(ending) {
    return `이 엔딩의 유산: ${legacyText(ENDINGS[ending].legacy, '없음')} (능력치마다 최대 +${LEGACY_CAP})`;
  }
  function endingTitle(ending) { return `엔딩 ${ending + 1} · ${ENDINGS[ending].name}`; }
  function recordLine(rec) { return `${rec.gen}세대 · ${rec.day}일차 · ${ENDINGS[rec.ending].name}`; }
  function seenText(n) { return `${n}번 봤어요`; }
  function holdToast(ending, first) {
    return `엔딩 '${ENDINGS[ending].name}'이(가) 앨범에 기록됐어요!` + (first ? ` 첫 발견 +${fmtBell(FIRST_BELLS)}벨 · 스탬프 +${FIRST_STAMPS}` : '');
  }
  function holdDiary(day, ending) { return `${day}일차: 섬에서의 발표회에서 '${ENDINGS[ending].name}'의 길이 열렸어요!`; }
  function snoozeToast(day) {
    return `발표회 알림을 ${Math.min(DAY_MAX, day + SNOOZE_DAYS)}일차까지 미뤘어요. 앨범에서는 언제든 열 수 있어요.`;
  }
  function genButton(gen) { return `${nextGen(gen)}세대로 시작하기`; }
  function genToast(gen) { return `${gen}세대의 이야기가 시작됐어요! (벨·수집품·가구·악기·수첩·앨범은 그대로예요)`; }
  function genDiary(gen, seen) {
    const leg = legacyText(legacy(seen), '');
    return `1일차: ${gen}세대의 육성 일기를 시작했어요!` + (leg ? ` (유산: ${leg})` : '');
  }
  /** 유산이 있을 때 '처음부터 다시 육성하기' 뒤의 일기에 덧붙이는 줄 (없으면 빈 글) */
  function legacyDiary(seen) {
    const leg = legacyText(legacy(seen), '');
    return leg ? `앨범의 유산으로 시작 능력치가 올랐어요: ${leg}` : '';
  }

  // ---- 8. 두 버전 비교용 표 ----
  function lcg(seed) {
    let s = seed >>> 0;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s; };
  }
  function sampleInputs() {
    const mk = (stats, bestFriends, trophies, cups, champion, farmChapter, farmOrders, festGold, musicXp, rivalTop) =>
      ({ stats, bestFriends, trophies, cups, champion, farmChapter, farmOrders, festGold, musicXp, rivalTop });
    const out = [
      mk([25, 22, 26, 24, 28, 22], 0, 0, 0, false, 0, 0, 0, 0, 0),
      mk([450, 450, 450, 450, 450, 450], 2, 10, 0, false, 0, 0, 0, 0, 0),
      mk([450, 450, 449, 450, 450, 450], 2, 10, 0, false, 0, 0, 0, 0, 0),
      mk([450, 450, 450, 450, 450, 450], 1, 10, 0, false, 0, 0, 0, 0, 0),
      mk([450, 450, 450, 450, 450, 450], 2, 9, 0, false, 0, 0, 0, 0, 0),
      mk([900, 900, 900, 900, 900, 900], 4, 30, 20, true, 8, 20, 4, 900, 4),
      mk([100, 100, 100, 100, 100, 100], 0, 6, 6, false, 0, 0, 0, 0, 4),
      mk([100, 100, 100, 100, 100, 100], 0, 6, 5, false, 0, 0, 0, 0, 4),
      mk([100, 100, 100, 100, 100, 100], 0, 6, 6, false, 0, 0, 0, 0, 3),
      mk([700, 100, 100, 100, 100, 100], 0, 1, 0, true, 0, 0, 0, 0, 0),
      mk([699, 100, 100, 100, 100, 100], 0, 1, 0, true, 0, 0, 0, 0, 0),
      mk([700, 100, 100, 100, 100, 100], 0, 0, 0, false, 0, 0, 0, 0, 0),
      mk([100, 100, 700, 100, 100, 100], 0, 0, 0, false, 0, 0, 0, 400, 0),
      mk([100, 100, 700, 100, 100, 100], 0, 0, 0, false, 0, 0, 0, 399, 0),
      mk([100, 100, 699, 100, 100, 100], 0, 0, 0, false, 0, 0, 0, 400, 0),
      mk([100, 100, 100, 700, 100, 100], 0, 0, 0, false, 0, 0, 2, 0, 0),
      mk([100, 100, 100, 700, 100, 100], 0, 0, 0, false, 0, 0, 1, 0, 0),
      mk([100, 100, 100, 699, 100, 100], 0, 0, 0, false, 0, 0, 2, 0, 0),
      mk([100, 100, 100, 100, 700, 100], 0, 0, 0, false, 3, 6, 0, 0, 0),
      mk([100, 100, 100, 100, 700, 100], 0, 0, 0, false, 3, 5, 0, 0, 0),
      mk([100, 100, 100, 100, 699, 100], 0, 0, 0, false, 3, 6, 0, 0, 0),
      mk([550, 100, 100, 100, 100, 100], 0, 0, 0, false, 8, 0, 0, 0, 0),
      mk([549, 100, 100, 100, 100, 100], 0, 0, 0, false, 8, 0, 0, 0, 0),
      mk([550, 100, 100, 100, 100, 100], 0, 0, 0, false, 7, 0, 0, 0, 0),
      mk([550, 100, 100, 100, 700, 100], 0, 0, 0, false, 8, 6, 0, 0, 0),
      mk([850, 100, 100, 100, 100, 100], 0, 0, 0, false, 0, 0, 0, 0, 0),
      mk([849, 100, 100, 100, 100, 100], 0, 0, 0, false, 0, 0, 0, 0, 0),
      mk([100, 850, 100, 100, 100, 100], 0, 0, 0, false, 0, 0, 0, 0, 0),
      mk([100, 100, 850, 100, 100, 100], 0, 0, 0, false, 0, 0, 0, 0, 0),
      mk([100, 100, 100, 850, 100, 100], 0, 0, 0, false, 0, 0, 0, 0, 0),
      mk([100, 100, 100, 100, 850, 100], 0, 0, 0, false, 0, 0, 0, 0, 0),
      mk([100, 100, 100, 100, 100, 850], 0, 0, 0, false, 0, 0, 0, 0, 0),
      mk([850, 850, 850, 850, 850, 850], 0, 0, 0, false, 0, 0, 0, 0, 0),
      mk([849, 850, 850, 100, 100, 100], 0, 0, 0, false, 0, 0, 0, 0, 0),
      mk([100, 100, 860, 860, 100, 100], 0, 0, 0, false, 0, 0, 0, 0, 0),
      mk([100, 100, 100, 100, 900, 900], 0, 0, 0, false, 0, 0, 0, 0, 0),
      mk([100, 100, 100, 100, 899, 900], 0, 0, 0, false, 0, 0, 0, 0, 0),
      mk([849, 849, 849, 849, 849, 849], 5, 50, 5, false, 7, 5, 1, 399, 1),
      mk([0, 0, 0, 0, 0, 0], 0, 0, 0, false, 0, 0, 0, 0, 0),
      mk([999, 999, 999, 999, 999, 999], 4, 60, 20, true, 8, 99, 4, 800, 4),
    ];
    const next = lcg(20261227);
    for (let i = 0; i < 400; i++) {
      const stats = [0, 1, 2, 3, 4, 5].map(() => next() % 1000);
      out.push(mk(stats, next() % 5, next() % 16, next() % 12, next() % 3 === 0, next() % 9, next() % 10, next() % 5, next() % 600, next() % 5));
    }
    // 가장 높은 능력치가 같을 때: 수업을 더 많이 들은 쪽, 수업도 같으면 아르바이트를 더 많이 한 쪽, 그것도 같으면 앞쪽.
    // 같지 않을 때는 횟수가 판정을 바꾸지 않는다.
    const Z = [0, 0, 0, 0, 0, 0];
    const tie = (stats, cls, job) => ({ ...mk(stats, 0, 0, 0, false, 0, 0, 0, 0, 0), acts: cls.concat(job) });
    out.push(
      tie([100, 100, 999, 999, 100, 100], Z, Z),
      tie([100, 100, 999, 999, 100, 100], [0, 0, 120, 0, 0, 0], [0, 0, 0, 60, 0, 0]),
      tie([100, 100, 999, 999, 100, 100], [0, 0, 60, 0, 0, 0], [0, 0, 0, 120, 0, 0]),
      tie([100, 100, 999, 999, 100, 100], [0, 0, 1, 0, 0, 0], [0, 0, 0, 999, 0, 0]),
      tie([100, 100, 999, 999, 100, 100], Z, [0, 0, 40, 120, 0, 0]),
      tie([100, 100, 999, 999, 100, 100], Z, [0, 0, 80, 80, 0, 0]),
      tie([100, 100, 999, 999, 100, 100], [0, 0, 7, 7, 0, 0], [0, 0, 3, 4, 0, 0]),
      tie([100, 100, 999, 999, 100, 100], [500, 500, 0, 0, 500, 500], [500, 500, 10, 11, 500, 500]),
      tie([100, 100, 100, 100, 999, 999], [0, 0, 0, 0, 0, 83], [0, 0, 0, 0, 115, 0]),
      tie([100, 100, 100, 100, 999, 999], Z, [0, 0, 0, 0, 130, 0]),
      tie([100, 100, 100, 100, 999, 999], Z, Z),
      tie([999, 999, 999, 999, 999, 999], [1, 2, 3, 0, 0, 3], [0, 0, 0, 9, 9, 0]),
      tie([999, 999, 999, 999, 999, 999], [5, 5, 5, 5, 5, 5], [5, 5, 5, 5, 5, 5]),
      tie([999, 100, 999, 100, 999, 100], [3, 99, 3, 99, 0, 99], [1, 0, 2, 0, 9, 0]),
      tie([100, 100, 998, 999, 100, 100], [0, 0, 300, 0, 0, 0], Z),
      tie([100, 100, 850, 850, 100, 100], [0, 0, 1, 0, 0, 0], [0, 0, 0, 2, 0, 0]),
      tie([100, 100, 849, 849, 100, 100], [0, 0, 1, 0, 0, 0], [0, 0, 0, 2, 0, 0]),
      tie([700, 100, 100, 100, 100, 700], [0, 0, 0, 0, 0, 50], Z),
      tie([450, 450, 450, 450, 450, 450], [0, 9, 0, 0, 0, 0], Z),
    );
    const champ = tie([999, 100, 100, 100, 100, 999], [0, 0, 0, 0, 0, 200], Z);
    champ.champion = true;
    out.push(champ);
    return out;
  }
  function parityDump() {
    const inputs = sampleInputs();
    const seenSets = [
      new Array(COUNT).fill(0),
      new Array(COUNT).fill(1),
      new Array(COUNT).fill(999),
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 1],
      [0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0],
      [0, 1, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0],
    ];
    const runs = [
      emptyRun(),
      { invited: true, snoozeDay: 320, heldDay: 0, ending: -1 },
      { invited: true, snoozeDay: 0, heldDay: 300, ending: 9 },
      { invited: true, snoozeDay: 340, heldDay: 300, ending: 13 },
      { invited: true, snoozeDay: 0, heldDay: 450, ending: 0 },
      { invited: true, snoozeDay: 0, heldDay: 30, ending: 3 },
    ];
    const days = [1, 99, 100, 101, 120, 299, 300, 301, 319, 320, 321, 339, 340, 469, 470, 9999999];
    const albumRaw = [
      null, 7, 'x', [], {},
      { ver: 1, gen: 3, seen: [1, 0, 2], records: [{ gen: 2, day: 300, ending: 9, stats: [1, 2, 3, 4, 5, 6], rv: [0, 1, 3, 4], ex: 3 }] },
      { gen: 0, seen: 'no', records: 'no' },
      { gen: 5000, seen: [-1, 1000, 2.9, '3', null, true, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], records: [null, 3, { ending: 14 }, { ending: -1 }, { ending: '2' }, { ending: 2.7 }, { ending: 13, gen: -4, day: 0, stats: [1000, -5, 'x'], rv: [9, -1], ex: 8 }] },
      { gen: 2.9, records: Array.from({ length: 30 }, (_, i) => ({ gen: 1, day: 300 + i, ending: i % 14, stats: [i, i, i, i, i, i], rv: [0, 0, 0, 0], ex: 0 })) },
    ];
    const runRaw = [
      null, 3, [], {},
      { invited: true, snoozeDay: 320, heldDay: 300, ending: 4 },
      { invited: 1, snoozeDay: -3, heldDay: 1e12, ending: 99 },
      { invited: true, snoozeDay: 'x', heldDay: 0, ending: 5 },
      { invited: false, snoozeDay: 10.7, heldDay: 150, ending: -1 },
      { heldDay: 200, ending: 2.9 },
    ];
    // 발표회를 여러 번 여는 흐름
    const flow = (() => {
      const album = emptyAlbum(), run = emptyRun();
      const steps = [];
      const plan = [[300, 9], [320, 9], [340, 13], [360, 0]];
      for (const [day, e] of plan) {
        const first = hold(album, run, day, e, [day, 1, 2, 3, 4, 5], [0, 1, 3, 4], e % 4);
        steps.push({ first, seen: album.seen.slice(), records: album.records.length, run: { ...run }, legacy: legacy(album.seen), ready: ready(day, run), readyLater: ready(day + SNOOZE_DAYS, run) });
      }
      for (let i = 0; i < 30; i++) hold(album, run, 400 + i, i % COUNT, [0, 0, 0, 0, 0, 0], [0, 0, 0, 0], 0);
      return { steps, capped: album.records.length, firstKept: album.records[0], lastKept: album.records[album.records.length - 1], seen: album.seen.slice(), gen: nextGen(album.gen) };
    })();
    return {
      rules: {
        endingDay: ENDING_DAY, snoozeDays: SNOOZE_DAYS, legacyCap: LEGACY_CAP, firstBells: FIRST_BELLS, firstStamps: FIRST_STAMPS,
        recordCap: RECORD_CAP, genMax: GEN_MAX, seenMax: SEEN_MAX, dayMax: DAY_MAX, count: COUNT, fallback: FALLBACK, careerFrom: CAREER_FROM,
        richBells: RICH_BELLS, statNames: STAT_NAMES, baseStats: BASE_STATS,
        thresholds: [MAYOR_STAT, MAYOR_FRIENDS, MAYOR_TROPHIES, TROUPE_RIVALS, TROUPE_CUPS, ACTIVITY_STAT, MAESTRO_XP, FESTIVAL_GOLDS, MERCHANT_ORDERS, FARMER_CHAPTER, FARMER_STAT, CAREER_STAT],
      },
      endings: ENDINGS.map((e, i) => ({
        id: e.id, name: e.name, color: e.color, legacy: e.legacy, cond: e.cond, hint: e.hint, lines: e.lines,
        title: endingTitle(i), legacyLine: legacyLine(i), toasts: [holdToast(i, true), holdToast(i, false)], diary: holdDiary(300, i),
      })),
      chosen: inputs.map(choose),
      topStats: inputs.map(inp => topStat(inp.stats, inp.acts)),
      acts: {
        max: ACT_MAX, empty: emptyActs(),
        normalized: [null, 7, 'x', {}, [], [1, 2, 3], [1, 2, 3, 4, 5, 6, 7], [-1, 2.9, '3', null, true, 1e12], [999999, 1000000, 0, 0, 0, 0],
          [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], [0, 0, 0, 0, 0, 0, -3, 'x', 1000000, 4.5, null, 6]].map(normalizeActs),
        counted: (() => {
          const a = emptyActs();
          for (const [k, job] of [[2, false], [2, false], [3, true], [-1, false], [-1, true], [6, false], [6, true], [0, false], [0, true], [5, true], [5, true], [5, false]]) countAct(a, k, job);
          const full = emptyActs().map((_, i) => (i === 0 || i === 6 ? ACT_MAX : 0));
          countAct(full, 0, false);
          countAct(full, 0, true);
          return [a, full];
        })(),
      },
      legacies: seenSets.map(s => ({ legacy: legacy(s), start: startStats(s), count: seenCount(s), genLine: genLine(3, s), startLine: startLine(s), genDiary: genDiary(2, s), legacyDiary: legacyDiary(s) })),
      gates: runs.map(r => days.map(d => [ready(d, r), alert(d, r), nextDay(r), inviteLine(d, r)])),
      snoozed: [1, 100, 300, 9999990].map(d => ({ run: snooze(emptyRun(), d), toast: snoozeToast(d) })),
      albums: albumRaw.map(normalizeAlbum),
      runs: runRaw.map(normalizeRun),
      flow,
      nextGens: [1, 2, 998, 999].map(nextGen),
      ex: [[false, 0], [true, 0], [false, 8000], [true, 7999], [true, 99999]].map(([m, b]) => exFlags(m, b)),
      extraLines: [0, 1, 2, 3].map(extraLines),
      texts: {
        keep: KEEP, clear: CLEAR, ui: UI,
        msgs: [MSG_INVITE, MSG_NOT_READY, MSG_NEED_ENDING, MSG_STAY],
        legacyTexts: [legacyText([0, 0, 0, 0, 0, 0], '아직 없음'), legacyText([4, 0, 1, 0, 2, 0], '없음'), legacyText([1, 1, 1, 1, 1, 1], '')],
        records: [recordLine({ gen: 1, day: 300, ending: 0 }), recordLine({ gen: 12, day: 345, ending: 13 })],
        seen: [seenText(1), seenText(12)],
        gen: [genButton(1), genButton(999), genToast(2), genToast(10)],
      },
    };
  }

  const api = {
    ENDING_DAY, SNOOZE_DAYS, LEGACY_CAP, FIRST_BELLS, FIRST_STAMPS, RECORD_CAP, GEN_MAX, ACT_MAX, COUNT, FALLBACK, CAREER_FROM,
    STAT_NAMES, BASE_STATS, RICH_BELLS, ENDINGS, KEEP, CLEAR, UI,
    MSG_INVITE, MSG_NOT_READY, MSG_NEED_ENDING, MSG_STAY,
    topStat, choose, legacy, startStats, seenCount,
    emptyAlbum, emptyRun, normalizeAlbum, normalizeRun, emptyActs, normalizeActs, countAct,
    nextDay, ready, alert, snooze, hold, nextGen, exFlags, extraLines,
    legacyText, inviteLine, genLine, startLine, legacyLine, endingTitle, recordLine, seenText,
    holdToast, holdDiary, snoozeToast, genButton, genToast, genDiary, legacyDiary,
    sampleInputs, parityDump,
  };
  root.LeafEnding = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
