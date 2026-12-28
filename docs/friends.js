// 친구와 함께 (6차 묶음) - 규칙과 글 (웹 버전)
//
// 1. 특산물 시세: 섬마다 특산물이 하나 있고, 실제 날짜마다 세 가지 물건에 덤(%)이 붙는다. 값이 내리는 일은 없고
//    하루에 더 받는 벨에 상한이 있다. 값은 날짜와 섬 열쇠로만 정해져 새로고침으로 다시 굴릴 수 없다.
// 2. 섬 자랑: 고른 것만 담은 작은 카드를 같은 방의 친구에게 보여 주고, 친구는 정해진 도장과 글 한 줄로 답한다.
//    다른 사람에게서 온 카드와 도장은 여기의 확인(cardCheck · praiseCheck)을 거친 것만 쓴다.
// 3. 방이 끝났을 때의 안내 글.
//
// 능력치 · 스트레스 · 우정 · 스탬프 · 트로피는 하나도 바꾸지 않는다. 주는 것은 하루 상한이 있는 벨 덤뿐이다.
// 여기에는 계산과 글만 있고 화면 · 입력 · 저장 · 통신은 game.js 가 맡는다.
// 데스크톱의 src/friends.rs 와 반드시 같은 값을 내야 한다 (tools/balance_check.mjs 가 `--friends-dump` 와 parityDump() 를 비교한다).
// 표와 글(DATA)과 비교용 사례(CASES)는 tools/friends_gen.mjs 가 src/friends_data.json 으로 옮겨 적는다. 고쳤으면 다시 돌린다.
(function (root) {
  'use strict';

  const GOODS = 8, PICKS = 8, PICK_MAX = 3, STAMPS = 6, LINES = 8;
  const BOOK_MAX = 24, BOOK_DAY_MAX = 12, FGOODS_MAX = 3, CARDS_MAX = 8;
  /** 하루에 더 받을 수 있는 벨: 찾는 물건 + 우리 섬 특산물 / 친구 섬 특산물 */
  const OWN_CAP = 240, FRIEND_CAP = 80;
  /** 찾는 물건의 덤 % = PCT_BASE + PCT_STEP × (0 ~ PCT_STEPS-1) · 우리 섬 특산물 · 친구 섬 특산물 */
  const PCT_BASE = 10, PCT_STEP = 5, PCT_STEPS = 4, SPEC_PCT = 10, FRIEND_PCT = 10, MARKET_SLOTS = 3;
  const PCT_MAX = PCT_BASE + PCT_STEP * (PCT_STEPS - 1) + SPEC_PCT + FRIEND_PCT;
  const KEY_MAX = 2147483647, DAY_NO_MAX = 9999999, NAME_MAX = 16, ID_MAX = 40, TAG_MAX = 65535;
  /** 받는 쪽: 같은 사람의 카드 · 도장 사이의 틈 / 보내는 쪽: 카드를 다시 보여 주기까지 */
  const CARD_GAP_MS = 5000, PRAISE_GAP_MS = 10000, SHOW_GAP_MS = 10000;

  const DATA = {
    // 가방에서의 이름(품질이 붙은 작물 포함). 모두 게임이 이미 기르고 줍는 것이다.
    goods: [
      { name: '사과', items: ['사과'] },
      { name: '복숭아', items: ['복숭아'] },
      { name: '오렌지', items: ['오렌지'] },
      { name: '황금 밀', items: ['황금 밀', '상급 황금 밀', '특상 황금 밀'] },
      { name: '신선 당근', items: ['신선 당근', '상급 신선 당근', '특상 신선 당근'] },
      { name: '달콤 딸기', items: ['달콤 딸기', '상급 달콤 딸기', '특상 달콤 딸기'] },
      { name: '수확 호박', items: ['수확 호박', '상급 수확 호박', '특상 수확 호박'] },
      { name: '향기로운 꽃다발', items: ['향기로운 꽃다발'] },
    ],
    // 카드에 담을 수 있는 자랑거리: 이름 · 값의 범위 · 적는 모양 ({n} 이 값)
    picks: [
      { name: '피워 낸 새 빛깔 꽃', min: 0, max: 7, show: '{n} / 7' },
      { name: '손님 숙소의 방', min: 0, max: 6, show: '{n} / 6' },
      { name: '모은 계절 옷', min: 0, max: 12, show: '{n} / 12' },
      { name: '만난 엔딩', min: 0, max: 14, show: '{n} / 14' },
      { name: '도감', min: 0, max: 36, show: '{n} / 36' },
      { name: '박물관에 건넨 것', min: 0, max: 36, show: '{n} / 36' },
      { name: '트로피', min: 0, max: 49, show: '{n}개' },
      { name: '세대', min: 1, max: 999, show: '{n}세대' },
    ],
    stamps: [
      { name: '참 예뻐요', color: '#f29bb5' },
      { name: '정성이 보여요', color: '#f2b84b' },
      { name: '또 놀러 올게요', color: '#6fbf8a' },
      { name: '꽃향기가 나요', color: '#c79be8' },
      { name: '포근한 섬이에요', color: '#f0976a' },
      { name: '본받고 싶어요', color: '#62b4e0' },
    ],
    lines: [
      '꽃밭 사이를 한참 걸었어요.',
      '다음에는 같이 낚시해요.',
      '섬 구석구석이 다정했어요.',
      '오늘 덕분에 즐거웠어요.',
      '우리 섬에도 놀러 와요.',
      '특산물이 참 탐나요.',
      '별똥별 밤에 또 만나요.',
      '천천히 오래 놀다 가요.',
    ],
    ui: {
      // 방이 끝났을 때 (PLAN_FRIENDS.md 4.3)
      hostLeft: '방장이 섬을 닫았어요. 내 섬으로 돌아왔어요 — 모은 것은 모두 그대로예요. 멀티 창에서 다시 놀러 가거나 내 섬을 열 수 있어요.',
      guestLeft: '친구 섬에서 나와 내 섬으로 돌아왔어요.',
      hostClosed: '섬을 닫았어요. 언제든 다시 열 수 있어요.',
      solo: '솔로 모드 · 아래 버튼으로 내 섬을 열거나 친구 섬에 놀러 가세요!',
      leaveGuest: '섬에서 나가기', leaveHost: '섬 닫기',
      away: ' 님이 잠깐 자리를 비웠어요.',
      who: '방문', fallbackName: '친구',
      // 시세
      marketHead: '오늘의 특산물 시세', marketWho: '시세',
      marketToday: '오늘 후하게 쳐 주는 물건', marketSpec: '우리 섬 특산물', marketFriend: '친구 섬 특산물',
      marketLeft: '오늘 남은 덤', marketFriendLeft: '친구 섬', marketEvery: `(날마다 +${SPEC_PCT}% 포함)`,
      marketPaused: '기기의 날짜가 전에 본 날보다 앞이라 시세가 쉬어요. 평소 값으로는 그대로 팔 수 있어요.',
      marketNote: '값이 내리는 일은 없어요. 덤은 하루 상한까지 붙고, 넘는 것은 평소 값으로 팔려요.',
      bonusTag: '시세', bonusSell: '시세 덤', bell: '벨',
      // 섬 자랑
      cardHead: '섬 자랑', cardIntro: '카드에 담을 자랑거리를 셋까지 골라요. 고른 것만 친구에게 보여요.',
      cardIsland: '의 섬', cardStars: '섬 평가', cardSpec: '특산물',
      cardShow: '친구들에게 보여 주기', cardSave: '그림으로 저장',
      cardAlone: '같은 방에 친구가 있을 때 보여 줄 수 있어요.',
      cardWait: '조금 뒤에 다시 보여 줄 수 있어요.',
      cardSent: '섬 자랑 카드를 친구들에게 보여 줬어요!',
      cardPickFull: '자랑거리는 셋까지 고를 수 있어요.',
      inboxHead: '받은 섬 자랑', inboxNone: '아직 받은 카드가 없어요. 친구가 카드를 보여 주면 여기에 나와요.',
      inboxGot: ' 님이 섬 자랑 카드를 보여 줬어요! 멀티 창에서 볼 수 있어요.',
      inboxSpec: '오늘은 이 섬의 특산물도 덤을 받아요',
      praiseBtn: '찍어 주기', praiseDone: '도장을 찍어 줬어요',
      praiseSent: ' 님의 방명록에 도장을 찍어 줬어요!',
      praiseGot: ' 님이 방명록에 도장을 찍어 줬어요: ',
      bookHead: '방명록', bookNone: '아직 방명록이 비어 있어요. 섬 자랑 카드를 본 친구가 도장을 찍어 줘요.',
      today: '오늘', yesterday: '어제', daysAgo: '일 전', sir: ' 님',
    },
  };

  // ---- 셈 도우미 ----
  function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
  function isInt(v) { return isNum(v) && Math.floor(v) === v; }
  function int(v, def, lo, hi) { return isNum(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : def; }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function mix32(x) {
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    return (x ^ (x >>> 16)) >>> 0;
  }
  function mix(a, b) { return mix32((Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b + 1) | 0, 0x85EBCA6B)) | 0); }
  /** 벨 액수는 어디서나 세 자리마다 쉼표를 찍는다. */
  function fmtBell(n) { return String(Math.trunc(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function clampDay(n) { return isNum(n) ? Math.max(1, Math.min(DAY_NO_MAX, Math.floor(n))) : 1; }
  /** 다른 사람의 이름: 조종 글자를 빼고 앞뒤 빈칸을 지운 16자까지. 비면 '친구'. */
  function cleanName(raw) {
    if (typeof raw !== 'string') return DATA.ui.fallbackName;
    const t = trimSp(Array.from(raw).filter(ch => { const c = ch.codePointAt(0); return c >= 32 && c !== 127; }));
    const cut = trimSp(t.slice(0, NAME_MAX)).join('');
    return cut || DATA.ui.fallbackName;
  }
  /** 글자 목록의 앞뒤 빈칸(보통 빈칸과 전각 빈칸)을 지운다. 두 버전이 똑같이 지우도록 직접 한다. */
  function trimSp(chars) {
    let a = 0, b = chars.length;
    while (a < b && (chars[a] === ' ' || chars[a] === '\u3000')) a++;
    while (b > a && (chars[b - 1] === ' ' || chars[b - 1] === '\u3000')) b--;
    return chars.slice(a, b);
  }
  function idOk(v) { if (typeof v !== 'string') return false; const n = Array.from(v).length; return n >= 1 && n <= ID_MAX; }
  /** 서로 다른 0 ~ hi-1 의 정수만 max 개까지 (차례 유지) */
  function distinct(list, hi, max) {
    const out = [];
    for (const v of arr(list)) if (isInt(v) && v >= 0 && v < hi && !out.includes(v) && out.length < max) out.push(v);
    return out;
  }

  // ---- 저장 ----
  function emptyState() {
    return { ver: 1, key: 0, seenDay: 0, day: 0, sold: 0, fsold: 0, fday: 0, fgoods: [], told: 0, picks: [], book: [] };
  }
  function normalize(raw) {
    const s = emptyState();
    if (!isObj(raw)) return s;
    s.key = int(raw.key, 0, 0, KEY_MAX);
    s.seenDay = int(raw.seenDay, 0, 0, DAY_NO_MAX);
    s.day = int(raw.day, 0, 0, DAY_NO_MAX);
    s.sold = int(raw.sold, 0, 0, OWN_CAP);
    s.fsold = int(raw.fsold, 0, 0, FRIEND_CAP);
    s.fday = int(raw.fday, 0, 0, DAY_NO_MAX);
    s.fgoods = distinct(raw.fgoods, GOODS, FGOODS_MAX);
    s.told = int(raw.told, 0, 0, DAY_NO_MAX);
    s.picks = distinct(raw.picks, PICKS, PICK_MAX);
    for (const b of arr(raw.book)) {
      if (s.book.length >= BOOK_MAX) break;
      if (!isObj(b) || typeof b.n !== 'string' || !isInt(b.d) || !isInt(b.s) || !isInt(b.l)) continue;
      if (b.d < 1 || b.d > DAY_NO_MAX || b.s < 0 || b.s >= STAMPS || b.l < 0 || b.l >= LINES) continue;
      s.book.push({ d: b.d, n: cleanName(b.n), s: b.s, l: b.l });
    }
    return s;
  }
  /** 섬 열쇠가 아직 없으면 한 번 만든다. `rnd` = 0 이상 1 미만의 수. 만들었으면 참. */
  function ensureKey(state, rnd) {
    if (state.key > 0) return false;
    state.key = 1 + Math.min(KEY_MAX - 1, Math.max(0, Math.floor((isNum(rnd) ? rnd : 0) * KEY_MAX)));
    return true;
  }
  function specOf(key) { return mix(key, 7) % GOODS; }
  /** 카드에 싣는 섬 표식: 같은 저장(같은 브라우저의 다른 탭)에서 온 카드를 알아보는 데만 쓴다. */
  function tagOf(key) { return mix(key, 11) & TAG_MAX; }

  // ---- 시세 ----
  /** 시계를 뒤로 돌린 날에는 시세가 쉰다 (평소 값으로는 그대로 팔린다). */
  function clockOk(state, day) { return day >= state.seenDay; }
  /** 날이 바뀌었으면 오늘 쓴 덤을 처음으로 돌린다. 시계가 뒤로 갔으면 아무것도 바꾸지 않는다. */
  function touchDay(state, day) {
    if (!clockOk(state, day)) return;
    state.seenDay = day;
    if (state.day !== day) { state.day = day; state.sold = 0; state.fsold = 0; }
    if (state.fday !== day) { state.fday = day; state.fgoods = []; }
  }
  /** 그날 찾는 물건 셋: [[물건, 덤 %] × 3] */
  function market(day) {
    const out = [];
    for (let k = 0; k < MARKET_SLOTS; k++) out.push([((day * MARKET_SLOTS + k) % GOODS + GOODS) % GOODS, PCT_BASE + PCT_STEP * (mix(day, k) % PCT_STEPS)]);
    return out;
  }
  function goodOf(name) { return DATA.goods.findIndex(g => g.items.includes(name)); }
  function friendGoods(state, day) { return state.fday === day ? state.fgoods.filter(g => g !== specOf(state.key)) : []; }
  /** 그 물건의 오늘 덤: { own: 찾는 물건 + 우리 섬 특산물, friend: 친구 섬 특산물 } (%) */
  function pctOf(state, day, good) {
    if (good < 0 || good >= GOODS || !clockOk(state, day)) return { own: 0, friend: 0 };
    const m = market(day).find(x => x[0] === good);
    const own = (m ? m[1] : 0) + (state.key > 0 && specOf(state.key) === good ? SPEC_PCT : 0);
    return { own, friend: friendGoods(state, day).includes(good) ? FRIEND_PCT : 0 };
  }
  /** 오늘 남은 덤: [내 섬, 친구 섬] */
  function capLeft(state, day) {
    if (!clockOk(state, day)) return [0, 0];
    const fresh = state.day !== day;
    return [OWN_CAP - (fresh ? 0 : state.sold), FRIEND_CAP - (fresh ? 0 : state.fsold)];
  }
  /**
   * 팔 줄들의 덤을 셈한다. rows = [{ name, price(지금의 개당 판매가), n }].
   * % 가 큰 줄부터 덤을 주고, 하루 상한에 닿으면 나머지는 덤 없이 평소 값으로 팔린다.
   * 돌려주는 값: { own, friend, bonus(둘의 합), rows: [줄마다 { pct, bonus }] }
   */
  function quote(state, day, rows) {
    const list = arr(rows).map((r, k) => {
      const p = pctOf(state, day, goodOf(r.name));
      const worth = Math.max(0, Math.floor(r.price)) * Math.max(0, Math.floor(r.n));
      return { k, own: Math.floor(worth * p.own / 100), friend: Math.floor(worth * p.friend / 100), pct: p.own + p.friend };
    });
    const out = { own: 0, friend: 0, bonus: 0, rows: list.map(x => ({ pct: x.pct, bonus: 0 })) };
    let [ownLeft, friendLeft] = capLeft(state, day);
    for (const x of list.slice().sort((a, b) => b.pct - a.pct || a.k - b.k)) {
      const o = Math.min(x.own, ownLeft), f = Math.min(x.friend, friendLeft);
      ownLeft -= o; friendLeft -= f;
      out.own += o; out.friend += f; out.rows[x.k].bonus = o + f;
    }
    out.bonus = out.own + out.friend;
    return out;
  }
  /** 실제로 판다: 오늘 쓴 덤을 적고 quote 와 같은 것을 돌려준다. */
  function sell(state, day, rows) {
    touchDay(state, day);
    const q = quote(state, day, rows);
    if (clockOk(state, day)) { state.sold += q.own; state.fsold += q.friend; }
    return q;
  }
  function pctText(name, pct) { return `${name} +${pct}%`; }
  /** 상점 창의 시세 구역에 적을 줄들 */
  function marketLines(state, day) {
    const U = DATA.ui;
    if (!clockOk(state, day)) return [U.marketPaused];
    const out = [`${U.marketToday}: ` + market(day).map(m => pctText(DATA.goods[m[0]].name, m[1])).join(' · ')];
    if (state.key > 0) { const s = specOf(state.key); out.push(`${U.marketSpec}: ${pctText(DATA.goods[s].name, pctOf(state, day, s).own)} ${U.marketEvery}`); }
    const fg = friendGoods(state, day);
    if (fg.length) out.push(`${U.marketFriend}: ` + fg.map(g => pctText(DATA.goods[g].name, FRIEND_PCT)).join(' · '));
    const left = capLeft(state, day);
    out.push(`${U.marketLeft} ${fmtBell(left[0])}${U.bell}` + (fg.length ? ` · ${U.marketFriendLeft} ${fmtBell(left[1])}${U.bell}` : ''));
    return out;
  }
  /** 날마다 한 번 채팅에 적는 시세 소식. 이미 알렸거나 시세가 쉬는 날이면 빈 글. 알렸다고 적어 둔다. */
  function notice(state, day) {
    if (!clockOk(state, day) || state.told === day) return '';
    state.told = day;
    return marketLines(state, day).slice(0, state.key > 0 ? 2 : 1).join(' · ');
  }
  /** 가방 줄 끝에 붙이는 글 (덤이 없으면 빈 글) */
  function bagTag(state, day, name) {
    const p = pctOf(state, day, goodOf(name));
    return p.own + p.friend > 0 ? `${DATA.ui.bonusTag} +${p.own + p.friend}%` : '';
  }

  // ---- 섬 자랑 카드 ----
  /** 자랑거리를 고르거나 뺀다. 셋이 찼으면 더 고르지 못한다(거짓). */
  function togglePick(state, i) {
    if (!isInt(i) || i < 0 || i >= PICKS) return false;
    const at = state.picks.indexOf(i);
    if (at >= 0) { state.picks.splice(at, 1); return true; }
    if (state.picks.length >= PICK_MAX) return false;
    state.picks.push(i);
    return true;
  }
  /** 내 카드. src = { stars(1~5), vals[8](자랑거리 여덟의 지금 값) } */
  function cardOf(state, src) {
    const picks = state.picks.slice(0, PICK_MAX);
    return {
      tag: tagOf(state.key), stars: int(src && src.stars, 1, 1, 5), spec: specOf(state.key), picks,
      vals: picks.map(i => int(arr(src && src.vals)[i], DATA.picks[i].min, DATA.picks[i].min, DATA.picks[i].max)),
    };
  }
  /** 다른 사람에게서 온 카드를 확인한다. 하나라도 어긋나면 null (고쳐 쓰지 않는다). */
  function cardCheck(raw) {
    if (!isObj(raw)) return null;
    if (!idOk(raw.id) || typeof raw.name !== 'string') return null;
    if (!isInt(raw.tag) || raw.tag < 0 || raw.tag > TAG_MAX) return null;
    if (!isInt(raw.stars) || raw.stars < 1 || raw.stars > 5) return null;
    if (!isInt(raw.spec) || raw.spec < 0 || raw.spec >= GOODS) return null;
    if (!Array.isArray(raw.picks) || !Array.isArray(raw.vals) || raw.picks.length > PICK_MAX || raw.vals.length !== raw.picks.length) return null;
    const picks = distinct(raw.picks, PICKS, PICK_MAX);
    if (picks.length !== raw.picks.length) return null;
    for (let k = 0; k < picks.length; k++) {
      const v = raw.vals[k], P = DATA.picks[picks[k]];
      if (!isInt(v) || v < P.min || v > P.max) return null;
    }
    return { id: raw.id, name: cleanName(raw.name), tag: raw.tag, stars: raw.stars, spec: raw.spec, picks, vals: raw.vals.slice() };
  }
  /** 카드에 적을 줄들: [제목, 별, 특산물, 자랑거리…] */
  function cardLines(card, name) {
    const U = DATA.ui;
    const out = [cleanName(name) + U.cardIsland, `${U.cardStars} ${'★'.repeat(card.stars)}${'☆'.repeat(5 - card.stars)}`, `${U.cardSpec} · ${DATA.goods[card.spec].name}`];
    card.picks.forEach((i, k) => out.push(`${DATA.picks[i].name} ${DATA.picks[i].show.replace('{n}', String(card.vals[k]))}`));
    return out;
  }
  /**
   * 받은 카드를 기억한다 (메모리에만). inbox = [{ id, name, card, at, done }], ownTag = 내 섬 표식.
   * 돌려주는 값: 'ok' | 'own'(내 섬의 다른 창) | 'fast'(너무 잦다)
   */
  function inboxAdd(inbox, card, now, ownTag) {
    if (card.tag === ownTag) return 'own';
    const at = inbox.findIndex(c => c.id === card.id);
    if (at >= 0 && now - inbox[at].at < CARD_GAP_MS) return 'fast';
    const entry = { id: card.id, name: card.name, card, at: now, done: at >= 0 ? inbox[at].done : false };
    if (at >= 0) inbox.splice(at, 1);
    inbox.unshift(entry);
    while (inbox.length > CARDS_MAX) inbox.pop();
    return 'ok';
  }
  /** 친구 카드를 본 날: 그 섬의 특산물을 오늘의 친구 특산물로 적는다 (내 것과 다르고, 하루 세 가지까지). 적었으면 참. */
  function seeCard(state, day, card) {
    touchDay(state, day);
    if (!clockOk(state, day) || card.spec === specOf(state.key) || state.fgoods.includes(card.spec) || state.fgoods.length >= FGOODS_MAX) return false;
    state.fgoods.push(card.spec);
    return true;
  }
  /** 다른 사람에게서 온 도장을 확인한다. 어긋나면 null. */
  function praiseCheck(raw) {
    if (!isObj(raw)) return null;
    if (!idOk(raw.id) || typeof raw.name !== 'string') return null;
    if (!idOk(raw.to)) return null;
    if (!isInt(raw.tag) || raw.tag < 0 || raw.tag > TAG_MAX) return null;
    if (!isInt(raw.stamp) || raw.stamp < 0 || raw.stamp >= STAMPS) return null;
    if (!isInt(raw.line) || raw.line < 0 || raw.line >= LINES) return null;
    return { id: raw.id, to: raw.to, name: cleanName(raw.name), tag: raw.tag, stamp: raw.stamp, line: raw.line };
  }
  /** 방명록에 한 줄. 같은 이름은 하루 한 줄(다시 찍으면 바꿔 적는다), 하루에 새 줄은 12줄까지, 모두 24줄까지. 적었으면 참. */
  function bookAdd(state, day, name, stamp, line) {
    if (!isInt(stamp) || stamp < 0 || stamp >= STAMPS || !isInt(line) || line < 0 || line >= LINES) return false;
    const d = clampDay(day), n = cleanName(name);
    const same = state.book.find(b => b.d === d && b.n === n);
    if (same) { same.s = stamp; same.l = line; return true; }
    if (state.book.filter(b => b.d === d).length >= BOOK_DAY_MAX) return false;
    state.book.unshift({ d, n, s: stamp, l: line });
    while (state.book.length > BOOK_MAX) state.book.pop();
    return true;
  }
  function agoText(day, d) {
    const U = DATA.ui, n = day - d;
    return n <= 0 ? U.today : n === 1 ? U.yesterday : `${n}${U.daysAgo}`;
  }
  /** 방명록의 줄들 (새것부터): [{ when, name, stamp, line, text }] */
  function bookLines(state, day) {
    return state.book.map(b => ({
      when: agoText(day, b.d), name: b.n, stamp: b.s, line: b.l,
      text: `${agoText(day, b.d)} · ${b.n}${DATA.ui.sir} — [${DATA.stamps[b.s].name}] ${DATA.lines[b.l]}`,
    }));
  }
  function gapOk(last, now, gap) { return !(last > 0) || now - last >= gap; }

  // ---- 벌이 (점검과 엔딩 계산이 쓴다) ----
  function dailyMaxAlone() { return OWN_CAP; }
  function dailyMaxFriends() { return OWN_CAP + FRIEND_CAP; }
  function allItems() { return DATA.goods.reduce((l, g) => l.concat(g.items), []); }

  // ---- 두 버전의 값을 견주는 사례 ----
  const CASES = (() => {
    const book = [];
    for (let k = 0; k < 30; k++) book.push({ d: 20800 + (k % 5), n: '친구' + k, s: k % 6, l: k % 8 });
    return {
      keys: [0, 1, 2, 7, 20261229, 123456789, 2147483647, 99999],
      days: [1, 2, 8, 9, 20815, 20816, 20817, 20818, 20823, 20824, 20829, 9999999],
      states: [
        null, 7, [], {},
        { ver: 1, key: 20261229, seenDay: 20816, day: 20816, sold: 100, fsold: 30, fday: 20816, fgoods: [5, 3, 5, 9, 1, 0], told: 20816, picks: [4, 4, 7, 0, 2], book: book.slice(0, 5) },
        { ver: 1, key: 99999, seenDay: 20820, day: 20816, sold: 240, fsold: 80, fday: 20815, fgoods: [2], told: 0, picks: [0], book },
        { ver: 3, key: -5, seenDay: 'x', day: 1e12, sold: 999, fsold: -3, fday: null, fgoods: 'no', told: 2.7, picks: [8, -1, 1.5, 3], book: [{ d: 0, n: 'a', s: 0, l: 0 }, { d: 5, n: 7, s: 0, l: 0 }, { d: 5, n: '  \u0007길고도 긴 이름을 가진 어느 섬의 친구입니다  ', s: 5, l: 7 }, { d: 5, n: '<b>굵게</b>', s: 6, l: 0 }, 'x', null] },
        { ver: 1, key: 2147483647, seenDay: 20816, day: 20816, sold: 0, fsold: 0, fday: 20816, fgoods: [0, 1, 2], told: 0, picks: [6, 5, 3], book: [] },
      ],
      bags: [
        [],
        [{ name: '사과', price: 40, n: 3 }, { name: '복숭아', price: 50, n: 2 }],
        [{ name: '황금 밀', price: 45, n: 20 }, { name: '특상 황금 밀', price: 117, n: 6 }, { name: '달콤 딸기', price: 55, n: 30 }, { name: '붕어', price: 20, n: 9 }, { name: '오렌지', price: 58, n: 40 }],
        [{ name: '수확 호박', price: 84, n: 99 }, { name: '상급 수확 호박', price: 135, n: 99 }, { name: '향기로운 꽃다발', price: 91, n: 99 }, { name: '사과', price: 52, n: 99 }, { name: '신선 당근', price: 52, n: 99 }],
        [{ name: '사과', price: -4, n: 3 }, { name: '복숭아', price: 50.9, n: 2.9 }, { name: '없는 것', price: 1000, n: 1000 }],
      ],
      cards: [
        { id: 'u_abc', name: '링크친구', tag: 1234, stars: 3, spec: 5, picks: [4, 0, 7], vals: [12, 3, 2] },
        { id: 'u_abc', name: '', tag: 0, stars: 1, spec: 0, picks: [], vals: [] },
        { id: 'u_abc', name: '끝값', tag: 65535, stars: 5, spec: 7, picks: [6], vals: [49] },
        null, 'card', [], {},
        { id: '', name: 'a', tag: 1, stars: 3, spec: 5, picks: [], vals: [] },
        { id: 'x'.repeat(41), name: 'a', tag: 1, stars: 3, spec: 5, picks: [], vals: [] },
        { id: 7, name: 'a', tag: 1, stars: 3, spec: 5, picks: [], vals: [] },
        { id: 'a', name: 'a', tag: 65536, stars: 3, spec: 5, picks: [], vals: [] },
        { id: 'a', name: 'a', tag: 1.5, stars: 3, spec: 5, picks: [], vals: [] },
        { id: 'a', name: 'a', tag: 1, stars: 6, spec: 5, picks: [], vals: [] },
        { id: 'a', name: 'a', tag: 1, stars: 0, spec: 5, picks: [], vals: [] },
        { id: 'a', name: 'a', tag: 1, stars: 3, spec: 8, picks: [], vals: [] },
        { id: 'a', name: 'a', tag: 1, stars: 3, spec: -1, picks: [], vals: [] },
        { id: 'a', name: 'a', tag: 1, stars: 3, spec: 5, picks: [1, 1], vals: [2, 2] },
        { id: 'a', name: 'a', tag: 1, stars: 3, spec: 5, picks: [0, 1, 2, 3], vals: [1, 1, 1, 1] },
        { id: 'a', name: 'a', tag: 1, stars: 3, spec: 5, picks: [0, 1], vals: [1] },
        { id: 'a', name: 'a', tag: 1, stars: 3, spec: 5, picks: [4], vals: [37] },
        { id: 'a', name: 'a', tag: 1, stars: 3, spec: 5, picks: [7], vals: [0] },
        { id: 'a', name: 'a', tag: 1, stars: 3, spec: 5, picks: [8], vals: [1] },
        { id: 'a', name: 'a', tag: 1, stars: 3, spec: 5, picks: ['4'], vals: [1] },
        { id: 'a', name: 'a', tag: 1, stars: 3, spec: 5, picks: [4], vals: ['12'] },
        { id: 'a', name: 'a', tag: 1, stars: 3, spec: 5, picks: 'x', vals: [] },
        { id: 'a', name: 'a', tag: '1', stars: 3, spec: 5, picks: [], vals: [] },
        { id: 'a', name: '<img src=x onerror=alert(1)>아주아주 긴 이름', tag: 1, stars: 3, spec: 5, picks: [], vals: [] },
        { id: 'a', name: '\u0000\u001f 가 나 \u007f', tag: 1, stars: 2, spec: 1, picks: [1], vals: [6], extra: { deep: [1, 2, 3] } },
        { id: 'u_abc', name: 7, tag: 1, stars: 3, spec: 5, picks: [], vals: [] },
        { id: 'u_abc', tag: 1, stars: 3, spec: 5, picks: [], vals: [] },
      ],
      praises: [
        { id: 'u_abc', to: 'u_me', name: '링크친구', tag: 4321, stamp: 0, line: 0 },
        { id: 'u_abc', to: 'u_me', name: '끝값', tag: 0, stamp: 5, line: 7 },
        null, 'x', [], {},
        { id: 'u_abc', to: 'u_me', name: 'a', tag: 7, stamp: 6, line: 0 },
        { id: 'u_abc', to: 'u_me', name: 'a', tag: 7, stamp: 0, line: 8 },
        { id: 'u_abc', to: 'u_me', name: 'a', tag: 7, stamp: -1, line: 0 },
        { id: 'u_abc', to: 'u_me', name: 'a', tag: 7, stamp: 0.5, line: 0 },
        { id: 'u_abc', to: 'u_me', name: 'a', tag: 7, stamp: '0', line: 0 },
        { id: 'u_abc', to: '', name: 'a', tag: 7, stamp: 0, line: 0 },
        { id: 'u_abc', to: 9, name: 'a', tag: 7, stamp: 0, line: 0 },
        { id: '', to: 'u_me', name: 'a', tag: 7, stamp: 0, line: 0 },
        { id: 'u_abc', to: 'y'.repeat(41), name: 'a', tag: 7, stamp: 0, line: 0 },
        { id: 'u_abc', to: 'u_me', name: 'a', stamp: 0, line: 0 },
        { id: 'u_abc', to: 'u_me', name: 'a', tag: 65536, stamp: 0, line: 0 },
        { id: 'u_abc', to: 'u_me', name: 'a', tag: '7', stamp: 0, line: 0 },
        { id: 'u_abc', to: 'u_me', name: 5, tag: 7, stamp: 0, line: 0 },
        { id: 'u_abc', to: 'u_me', tag: 7, stamp: 0, line: 0 },
      ],
      names: ['', '   ', '친구', '  앞뒤 빈칸  ', '\u0001\u0002', 'a\u0000b', '열여섯자를넘는아주아주긴이름입니다정말로', '🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸🌸', '<script>', null, 12],
      srcs: [{ stars: 3, vals: [3, 2, 5, 4, 12, 9, 7, 2] }, { stars: 9, vals: [99, -1, 'x', 14, 36, 36, 500, 0] }, null, { stars: 1, vals: [] }],
    };
  })();

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function parityDump() {
    const states = CASES.states.map(normalize);
    const keyed = states.map(s => { const c = clone(s); ensureKey(c, 0.5); return c; });
    return {
      consts: {
        GOODS, PICKS, PICK_MAX, STAMPS, LINES, BOOK_MAX, BOOK_DAY_MAX, FGOODS_MAX, CARDS_MAX, OWN_CAP, FRIEND_CAP,
        PCT_BASE, PCT_STEP, PCT_STEPS, SPEC_PCT, FRIEND_PCT, MARKET_SLOTS, PCT_MAX, KEY_MAX, DAY_NO_MAX, NAME_MAX, ID_MAX, TAG_MAX,
        CARD_GAP_MS, PRAISE_GAP_MS, SHOW_GAP_MS,
      },
      data: DATA,
      keys: CASES.keys.map(k => ({ spec: specOf(k), tag: tagOf(k) })),
      market: CASES.days.map(market),
      marketRun: Array.from({ length: 64 }, (_, i) => market(20800 + i)),
      states,
      ensure: [0, 0.25, 0.999999, 1, -3].map(r => { const s = emptyState(); const made = ensureKey(s, r); return [made, s.key, ensureKey(s, 0.1), s.key]; }),
      empty: emptyState(),
      pct: keyed.map(s => CASES.days.map(d => Array.from({ length: GOODS + 2 }, (_, g) => pctOf(s, d, g - 1)))),
      left: keyed.map(s => CASES.days.map(d => capLeft(s, d))),
      quote: keyed.map(s => CASES.days.map(d => CASES.bags.map(b => quote(s, d, b)))),
      sell: keyed.map(s => CASES.days.map(d => { const c = clone(s); const q = [sell(c, d, CASES.bags[3]), sell(c, d, CASES.bags[3]), sell(c, d + 1, CASES.bags[2])]; return { q, c }; })),
      touch: keyed.map(s => CASES.days.map(d => { const c = clone(s); touchDay(c, d); return c; })),
      lines: keyed.map(s => CASES.days.map(d => marketLines(s, d))),
      notice: keyed.map(s => CASES.days.map(d => { const c = clone(s); return [notice(c, d), notice(c, d), c.told]; })),
      bagTag: keyed.map(s => allItems().concat(['붕어']).map(n => bagTag(s, 20816, n))),
      goodOf: allItems().concat(['붕어', '', '사과 ']).map(goodOf),
      cards: CASES.cards.map(cardCheck),
      cardLines: CASES.cards.map(cardCheck).filter(Boolean).map(c => cardLines(c, c.name)),
      cardOf: keyed.map(s => CASES.srcs.map(src => cardOf(s, src))),
      toggle: keyed.map(s => { const c = clone(s); const r = [0, 1, 2, 3, 3, 9, -1, 1.5, 0].map(i => togglePick(c, i)); return [r, c.picks]; }),
      inbox: (() => {
        const inbox = [], ok = CASES.cards.map(cardCheck).filter(Boolean), out = [];
        for (let k = 0; k < 14; k++) { const c = clone(ok[k % ok.length]); c.id = 'p' + (k % 11); out.push(inboxAdd(inbox, c, 1000 + k * 2000, k === 3 ? c.tag : 70000)); }
        return { out, ids: inbox.map(c => c.id), at: inbox.map(c => c.at) };
      })(),
      see: keyed.map(s => { const c = clone(s); const r = [5, 3, 3, 0, 1, 2, 6].map(spec => seeCard(c, 20816, { spec })); return [r, c.fgoods, c.fday]; }),
      praises: CASES.praises.map(praiseCheck),
      book: keyed.map(s => { const c = clone(s); const r = []; for (let k = 0; k < 20; k++) r.push(bookAdd(c, 20830 + (k > 15 ? 1 : 0), k % 7 === 0 ? '같은 친구' : '손님' + k, k % 7, k % 9)); return { r, book: c.book, lines: bookLines(c, 20832) }; }),
      names: CASES.names.map(cleanName),
      fmt: [0, 5, 999, 1000, 12345, 240, 1234567, -1500].map(fmtBell),
      gap: [[0, 100, 5000], [1000, 5999, 5000], [1000, 6000, 5000], [-1, 5, 5000]].map(g => gapOk(g[0], g[1], g[2])),
      money: { alone: dailyMaxAlone(), friends: dailyMaxFriends(), items: allItems() },
    };
  }

  const api = {
    GOODS, PICKS, PICK_MAX, STAMPS, LINES, BOOK_MAX, BOOK_DAY_MAX, FGOODS_MAX, CARDS_MAX, OWN_CAP, FRIEND_CAP,
    PCT_BASE, PCT_STEP, PCT_STEPS, SPEC_PCT, FRIEND_PCT, MARKET_SLOTS, PCT_MAX, KEY_MAX, DAY_NO_MAX, NAME_MAX, ID_MAX, TAG_MAX,
    CARD_GAP_MS, PRAISE_GAP_MS, SHOW_GAP_MS,
    DATA, UI: DATA.ui, CASES,
    mix, fmtBell, clampDay, cleanName, emptyState, normalize, ensureKey, specOf, tagOf, clockOk, touchDay, market, goodOf, friendGoods,
    pctOf, capLeft, quote, sell, marketLines, notice, bagTag, togglePick, cardOf, cardCheck, cardLines, inboxAdd, seeCard,
    praiseCheck, bookAdd, bookLines, gapOk, dailyMaxAlone, dailyMaxFriends, allItems, parityDump,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LeafFriends = api;
})(typeof window !== 'undefined' ? window : globalThis);
