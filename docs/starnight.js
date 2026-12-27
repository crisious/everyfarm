/* 나뭇잎 섬 별똥별 밤 - 규칙과 표 (웹 버전)
 *
 * 1. 별똥별 밤은 실제 달력으로 정해진다: 주마다 꼭 3일(토요일은 늘, 나머지 이틀은 주 번호로 정함).
 *    날짜 번호는 오늘의 할 일과 같다 (현지 새벽 5시에 넘어간다). 육성 날짜와 '시간' 버튼은 관여하지 않는다.
 * 2. 밤 시간은 그 날짜의 14시간째부터 끝까지 = 현지 저녁 7시 ~ 다음 날 새벽 5시.
 * 3. 별똥별은 9초마다 하나, 앞의 3.2초 동안 보인다 (UTC 시각으로 정해져 모두가 같은 별을 본다).
 *    보이는 동안 소원을 빌면(별 하나에 한 번, 하룻밤 5번) 다음 날 마을 해변에 별조각이 놓인다.
 * 4. 본 적 있는 가장 큰 날짜보다 오늘이 앞이면(시계를 뒤로 돌림) 따라올 때까지 멈춘다.
 *
 * 여기에는 계산과 문구만 있고 화면·입력·저장은 game.js 가 맡는다.
 * 데스크톱 버전의 src/starnight.rs 와 반드시 같은 값을 내야 한다.
 * (tools/balance_check.mjs 가 데스크톱의 --star-dump 출력과 parityDump() 를 비교한다.)
 */
(function (root) {
  'use strict';

  const DAY_MS = 86400000;
  /** 하루가 바뀌는 시각: 새벽 5시 (daily 의 값과 같다) */
  const DAY_START_HOUR = 5;
  /** 밤이 시작되는 때: 하루가 시작되고 14시간 뒤 = 저녁 7시 */
  const NIGHT_FROM_HOURS = 14;
  const DAY_NO_MAX = 9999999;
  /** 한 주의 별똥별 밤 */
  const NIGHTS_PER_WEEK = 3;
  /** 별똥별 하나의 주기와 보이는 시간 (ms) */
  const STAR_CYCLE_MS = 9000;
  const STAR_SHOW_MS = 3200;
  /** 하룻밤의 소원 */
  const WISH_MAX = 5;
  /** 함께 빈 소원의 덤 (하룻밤) */
  const TOGETHER_MAX = 2;
  /** 친구의 반짝 감정표현을 함께 빈 것으로 치는 시간(초)과 거리(px) */
  const TOGETHER_SECS = 10;
  const TOGETHER_DIST = 260;
  /** 놓친 밤에 떠밀려 오는 별조각 */
  const DRIFT = 1;
  /** 해변에 놓일 수 있는 별조각 */
  const BEACH_MAX = 12;
  /** 줍는 거리 (px) */
  const PICK_DIST = 34;
  const COUNT_MAX = 999999;
  const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  /** 마을 해변의 자리 12곳 (타일). 모두 걸어서 닿는 모래 타일이다. */
  const SPOTS = [[29, 18], [34, 18], [24, 22], [23, 24], [22, 28], [43, 23], [45, 28], [44, 30], [27, 34], [29, 35], [34, 34], [37, 35]];
  /** '해변으로 이동'이 데려다주는 곳 (타일) */
  const BEACH_VISIT = [31.5, 33.6];

  const UI = {
    view: '별똥별 밤',
    wishBtn: '소원 빌기', wishKey: '소원 빌기 (N)',
    beachBtn: '해변으로 이동',
    weekHead: '이번 주의 별똥별 밤',
    rule: '별똥별 밤은 매주 3번(토요일은 늘), 저녁 7시부터 새벽 5시까지예요. 별똥별이 지나갈 때 소원을 빌면 다음 날 마을 해변에 별조각이 놓여요.',
    together: '친구가 곁에서 반짝 감정표현을 하면 함께 빈 소원이 되어 별조각이 하나 더 와요 (하룻밤 2개까지).',
    clock: '기기의 날짜가 지난번보다 앞이에요. 날짜가 따라올 때까지 별똥별은 쉬어요.',
    teaser: '별똥별 밤이에요! 별이 지나갈 때 소원을 빌어 보세요.',
    indoor: '집 밖으로 나가 밤하늘을 올려다보세요.',
    today: '오늘', beachHead: '마을 해변의 별조각',
    busy: '지금은 소원을 빌 수 없어요. 하던 일을 먼저 마쳐 주세요.',
    // 별똥별 밤의 밤 시간에는 왼쪽 위 시간 칸에 이 글이 나온다 ('시간' 버튼이 정한 겉모습 시간대 대신).
    skyLabel: '별똥별 밤 · 별빛 하늘',
    // 별똥별 밤에 '시간' 버튼을 눌렀을 때 (섬의 빛깔은 바뀌지만 하늘은 그대로 밤이다)
    timeToast: '지금은 별똥별 밤이에요. 하늘은 그대로 밤이고, 섬의 빛깔만 바뀌었어요.',
  };

  // ---- 날짜 ----
  function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
  function int(v, def, lo, hi) { return isNum(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : def; }
  function localMs(epochMs, tzMin) { return epochMs + tzMin * 60000 - DAY_START_HOUR * 3600000; }
  /** 날짜 번호. tzMin = 현지 시각 − UTC (분) */
  function dayNo(epochMs, tzMin) { return Math.floor(localMs(epochMs, tzMin) / DAY_MS); }
  function clampDay(n) { return isNum(n) ? Math.max(1, Math.min(DAY_NO_MAX, Math.floor(n))) : 1; }
  /** 지금이 밤 시간인가 (저녁 7시 ~ 새벽 5시) */
  function isNight(epochMs, tzMin) {
    const l = localMs(epochMs, tzMin);
    return l - Math.floor(l / DAY_MS) * DAY_MS >= NIGHT_FROM_HOURS * 3600000;
  }
  /** 요일 (0 일 ~ 6 토) */
  function weekday(day) { return ((day + 4) % 7 + 7) % 7; }
  /** 주 번호 (일요일에 시작) */
  function weekNo(day) { return Math.floor((day + 4) / 7); }
  function mix32(x) {
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
    return (x ^ (x >>> 16)) >>> 0;
  }
  function mix(a, b) { return mix32((Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b + 1) | 0, 0x85EBCA6B)) | 0); }
  /** 그 주의 별똥별 밤 요일 세 개 (오름차순) */
  function weekNights(week) {
    const a = mix(week, 1) % 6;
    const b = (a + 1 + mix(week, 2) % 5) % 6;
    return [Math.min(a, b), Math.max(a, b), 6];
  }
  /** 그 날짜가 별똥별 밤인가 */
  function isMeteorDay(day) { return weekNights(weekNo(day)).includes(weekday(day)); }
  /** 그 날짜를 포함해 다음 별똥별 밤까지 남은 날 (0 = 오늘) */
  function daysToNext(day) {
    for (let d = 0; d < 8; d++) if (isMeteorDay(day + d)) return d;
    return 7;
  }
  /** 그 날짜보다 앞선 가장 최근의 별똥별 밤 */
  function lastBefore(day) {
    for (let d = 1; d < 9; d++) if (isMeteorDay(day - d)) return day - d;
    return day - 7;
  }
  /** 그 주의 일곱 칸 (일~토): 별똥별 밤인가 */
  function weekRow(day) {
    const nights = weekNights(weekNo(day));
    return [0, 1, 2, 3, 4, 5, 6].map(w => nights.includes(w));
  }

  // ---- 별똥별 ----
  function starNo(epochMs) { return Math.floor(epochMs / STAR_CYCLE_MS); }
  /** 지금 지나가는 별의 진행 (0~1). 보이지 않으면 -1 */
  function starPhase(epochMs) {
    const t = epochMs - starNo(epochMs) * STAR_CYCLE_MS;
    return t < STAR_SHOW_MS ? t / STAR_SHOW_MS : -1;
  }
  /** 별이 지나가는 길: 화면 너비·밤하늘 띠 높이에 대한 비율 [x0, y0, x1, y1] */
  /** 별이 지나가는 길: 하늘 창(skyWindow)의 너비·높이에 대한 비율 [x0, y0, x1, y1]. 네 값 모두 0.1~0.9(가로) · 0~1(세로) 안이라 창 밖으로 나가지 않는다. */
  function starPath(no) {
    const x0 = 0.10 + (mix(no, 11) % 800) / 1000;
    const y0 = (mix(no, 12) % 300) / 1000;
    const dir = x0 < 0.5 ? 1 : -1;
    const len = 0.22 + (mix(no, 14) % 140) / 1000;
    return [x0, y0, x0 + dir * len, y0 + 0.5 + (mix(no, 15) % 200) / 1000];
  }
  /** 별의 머리가 있는 곳: 하늘 창에 대한 비율 [x, y] (phase 0~1) */
  function starAt(no, phase) {
    const [x0, y0, x1, y1] = starPath(no);
    return [x0 + (x1 - x0) * phase, y0 + (y1 - y0) * phase];
  }
  /** 별의 밝기 (0~1): 처음 10분의 1 동안 밝아지고 마지막 8분의 1 동안 스러진다. 그 사이 77.5% 는 온전히 밝다. */
  function starFade(phase) {
    return Math.max(0, Math.min(1, phase * 10, (1 - phase) * 8));
  }
  /** 별이 지나가는 하늘 창 [x, y, w, h] (px). top = 화면 위쪽 판들의 아래 끝. 창은 그 판들 바로 아래에 놓여 별이 판에 가리지 않는다. */
  function skyWindow(w, h, top) {
    return [0, top + 28, w, Math.max(140, Math.min(220, h * 0.24))];
  }
  /** 밤하늘 띠의 높이 (px): 하늘 창을 넉넉히 덮는다 */
  function bandHeight(w, h, top) {
    const win = skyWindow(w, h, top);
    return Math.max(220, h * 0.46, win[1] + win[3] + 48);
  }

  // ---- 상태 ----
  function emptyState() {
    return { ver: 1, seenDay: 0, night: 0, wishes: 0, together: 0, lastStar: 0, settled: 0, beach: [], wishTotal: 0, pickTotal: 0, toldDay: 0 };
  }
  function normalize(raw) {
    const out = emptyState();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    out.seenDay = int(raw.seenDay, 0, 0, DAY_NO_MAX);
    out.night = int(raw.night, 0, 0, DAY_NO_MAX);
    out.wishes = out.night > 0 ? int(raw.wishes, 0, 0, WISH_MAX) : 0;
    out.together = Math.min(int(raw.together, 0, 0, TOGETHER_MAX), out.wishes);
    out.lastStar = int(raw.lastStar, 0, 0, 9007199254740991);
    out.settled = int(raw.settled, 0, 0, DAY_NO_MAX);
    const seen = new Set();
    if (Array.isArray(raw.beach)) {
      for (const v of raw.beach) {
        if (out.beach.length >= BEACH_MAX) break;
        if (isNum(v) && Math.floor(v) === v && v >= 0 && v < SPOTS.length && !seen.has(v)) { seen.add(v); out.beach.push(v); }
      }
    }
    out.wishTotal = int(raw.wishTotal, 0, 0, COUNT_MAX);
    out.pickTotal = int(raw.pickTotal, 0, 0, COUNT_MAX);
    out.toldDay = int(raw.toldDay, 0, 0, DAY_NO_MAX);
    return out;
  }
  /** 시계가 뒤로 가지 않았는가 */
  function clockOk(state, today) { return today >= state.seenDay; }
  /** 오늘을 본 날짜로 적는다 (내려가지 않는다). 바뀌었으면 true */
  function touch(state, today) {
    if (today > state.seenDay) { state.seenDay = today; return true; }
    return false;
  }
  /** 오늘 밤의 소원 수 */
  function wishesTonight(state, today) { return state.night === today ? state.wishes : 0; }
  /**
   * 지금 소원을 빌 수 있는가.
   * 0 가능 · 1 별똥별 밤이 아님 · 2 아직 밤이 아님 · 3 시계가 뒤로 감 · 4 오늘 밤의 소원을 다 빎 · 5 지나가는 별이 없음 · 6 이 별에는 이미 빎
   */
  function wishCode(state, epochMs, tzMin) {
    const today = clampDay(dayNo(epochMs, tzMin));
    if (!clockOk(state, today)) return 3;
    if (!isMeteorDay(today)) return 1;
    if (!isNight(epochMs, tzMin)) return 2;
    if (wishesTonight(state, today) >= WISH_MAX) return 4;
    if (starPhase(epochMs) < 0) return 5;
    if (state.night === today && state.lastStar === starNo(epochMs)) return 6;
    return 0;
  }
  /** 지금이 소원을 빌 수 있는 밤인가 (별이 지나가는지는 보지 않는다) */
  function nightOpen(state, epochMs, tzMin) {
    const today = clampDay(dayNo(epochMs, tzMin));
    return clockOk(state, today) && isMeteorDay(today) && isNight(epochMs, tzMin);
  }
  /** 소원을 빈다. withFriend = 친구가 함께 빌었는가. 돌려주는 값: { code, together } */
  function wish(state, epochMs, tzMin, withFriend) {
    const code = wishCode(state, epochMs, tzMin);
    if (code !== 0) return { code, together: false };
    const today = clampDay(dayNo(epochMs, tzMin));
    if (state.night !== today) { state.night = today; state.wishes = 0; state.together = 0; }
    state.wishes++;
    state.lastStar = starNo(epochMs);
    state.wishTotal = Math.min(COUNT_MAX, state.wishTotal + 1);
    touch(state, today);
    const together = !!withFriend && state.together < TOGETHER_MAX;
    if (together) state.together++;
    return { code: 0, together };
  }
  /** 해변의 빈 자리에 n개를 놓는다 (자리 순서는 seed 로 정한다). 놓은 개수를 돌려준다. */
  function place(state, n, seed) {
    const free = [];
    for (let i = 0; i < SPOTS.length; i++) if (!state.beach.includes(i)) free.push(i);
    free.sort((p, q) => (mix(seed, 40 + p) - mix(seed, 40 + q)) || (p - q));
    let put = 0;
    while (put < n && put < free.length && state.beach.length < BEACH_MAX) { state.beach.push(free[put]); put++; }
    return put;
  }
  /**
   * 지나간 밤을 정산한다: 소원을 빈 밤은 소원 수 + 함께 빈 덤, 가장 최근의 밤을 놓쳤으면 1개.
   * 돌려주는 값: { wished, drift, placed, lost } (아무 일도 없으면 모두 0)
   */
  function settle(state, today) {
    const out = { wished: 0, drift: 0, placed: 0, lost: 0 };
    if (!clockOk(state, today)) return out;
    const last = lastBefore(today);
    if (state.settled <= 0) {
      // 처음: 지난 밤은 세지 않고 여기서부터 시작한다 (예전 저장에 선물이 생기지 않게).
      state.settled = Math.max(1, Math.min(DAY_NO_MAX, last));
      if (!(state.night > state.settled && state.night < today)) return out;
    }
    if (state.night > state.settled && state.night < today) {
      out.wished = state.wishes + state.together;
      state.settled = state.night;
    }
    if (last > state.settled) {
      out.drift = DRIFT;
      state.settled = last;
    }
    const total = out.wished + out.drift;
    if (total > 0) {
      out.placed = place(state, total, state.settled);
      out.lost = total - out.placed;
    }
    return out;
  }
  /** 자리 번호의 별조각을 줍는다. 있었으면 true */
  function pick(state, spot) {
    const i = state.beach.indexOf(spot);
    if (i < 0) return false;
    state.beach.splice(i, 1);
    state.pickTotal = Math.min(COUNT_MAX, state.pickTotal + 1);
    return true;
  }
  /** 별똥별 밤 당일 낮의 알림을 오늘 해야 하는가 (하면 적어 둔다) */
  function tellToday(state, epochMs, tzMin) {
    const today = clampDay(dayNo(epochMs, tzMin));
    if (!clockOk(state, today) || !isMeteorDay(today) || state.toldDay === today) return false;
    state.toldDay = today;
    return true;
  }

  // ---- 문구 ----
  /** 지금 상태 한 줄 */
  function statusLine(state, epochMs, tzMin) {
    const today = clampDay(dayNo(epochMs, tzMin));
    if (!clockOk(state, today)) return UI.clock;
    if (isMeteorDay(today)) {
      if (!isNight(epochMs, tzMin)) return '오늘 밤이 별똥별 밤이에요! 저녁 7시부터 시작해요.';
      const n = wishesTonight(state, today);
      if (n >= WISH_MAX) return `오늘 밤의 소원 ${WISH_MAX}개를 모두 빌었어요. 내일 해변에 가 보세요!`;
      // 별이 실제로 보이는 동안에만 '지나가고 있어요'라고 말한다.
      return starPhase(epochMs) >= 0 ? `지금 별똥별이 지나가고 있어요! 오늘 밤의 소원 ${n}/${WISH_MAX}` : `다음 별똥별을 기다리고 있어요. 오늘 밤의 소원 ${n}/${WISH_MAX}`;
    }
    return nextLine(today);
  }
  function nextLine(today) {
    const d = daysToNext(today);
    const wd = WEEKDAYS[weekday(today + d)];
    return d === 0 ? '오늘 밤이 별똥별 밤이에요!' : d === 1 ? `다음 별똥별 밤: 내일 (${wd})` : `다음 별똥별 밤: ${d}일 뒤 (${wd})`;
  }
  /** 오늘이 별똥별 밤일 때, 오늘 다음의 별똥별 밤 (오늘부터 센 날수로 말한다) */
  function nextAfter(today) {
    const d = 1 + daysToNext(today + 1);
    const wd = WEEKDAYS[weekday(today + d)];
    return d === 1 ? `다음 별똥별 밤: 내일 (${wd})` : `다음 별똥별 밤: ${d}일 뒤 (${wd})`;
  }
  function wishFail(code) {
    return code === 1 ? '오늘은 별똥별 밤이 아니에요.' : code === 2 ? '별똥별은 저녁 7시부터 지나가요.' : code === 3 ? UI.clock
      : code === 4 ? '오늘 밤의 소원은 다 빌었어요. 내일 해변에 가 보세요!' : code === 6 ? '이 별에는 이미 소원을 빌었어요. 다음 별을 기다려요!'
      : '별똥별이 지나갈 때 빌어 보세요!';
  }
  function wishToast(n, together) {
    return (together ? '친구와 함께 소원을 빌었어요! 별조각이 하나 더 올 거예요.' : '별똥별에 소원을 빌었어요!') + ` (오늘 밤 ${n}/${WISH_MAX})`;
  }
  function settleToast(r) {
    const parts = [];
    if (r.wished > 0) parts.push(`소원을 빈 별똥별이 별조각 ${r.wished}개가 되어 내려왔어요`);
    if (r.drift > 0) parts.push(`지난 별똥별 밤의 별조각 ${r.drift}개가 떠밀려 왔어요`);
    let msg = parts.join(' · ') + '. 마을 해변에서 찾아보세요!';
    if (r.lost > 0) msg += ` (해변이 가득해 ${r.lost}개는 놓이지 못했어요)`;
    return msg;
  }
  function pickToast(have) { return `별조각을 주웠어요! (재료함 ${have}개)`; }
  function beachLine(n) { return n > 0 ? `마을 해변에 별조각 ${n}개가 반짝이고 있어요.` : '지금 해변에 놓인 별조각은 없어요.'; }
  function dayNotice() { return '오늘 밤은 별똥별 밤이에요! 저녁 7시부터 별이 지나가요.'; }

  // ---- 두 버전 비교용 표 ----
  function parityDump() {
    const HOUR = 3600000;
    // 2026-12-27 00:00 UTC = 20814일째
    const base = 20814 * DAY_MS;
    const days = [];
    for (let d = 20000; d < 20000 + 2800; d++) days.push(isMeteorDay(d) ? 1 : 0);
    const edges = [1, 2, 3, 6, 7, 20452, 20453, 20454, 20818, 20819, 20820, 21184, 21185, 21549, 21550, 9999998, 9999999];
    const times = [];
    for (const tz of [-720, -300, 0, 330, 540, 840]) {
      for (const h of [0, 4.99, 5, 9, 18.99, 19, 23.5]) {
        const ms = base + Math.round(h * HOUR) - tz * 60000;
        times.push({ tz, h, day: dayNo(ms, tz), night: isNight(ms, tz) });
      }
    }
    const stars = [];
    for (let k = 0; k < 40; k++) {
      const ms = base + k * 1777;
      const ph = starPhase(ms);
      stars.push({ no: starNo(ms), phase: ph, path: starPath(starNo(ms)), at: starAt(starNo(ms), Math.max(0, ph)), fade: starFade(Math.max(0, ph)) });
    }
    // 별 300개의 길과, 화면 크기별 하늘 창 (가로, 세로, 위쪽 판의 아래 끝)
    const paths = [];
    for (let no = 2312600; no < 2312900; no++) paths.push(starPath(no));
    const sky = [[1280, 800, 68], [390, 844, 170], [1280, 800, 150], [1920, 1080, 80], [360, 640, 160], [844, 390, 60]].map(([w, h, top]) => ({ win: skyWindow(w, h, top), band: bandHeight(w, h, top) }));
    const clone = (s) => ({ ...s, beach: s.beach.slice() });
    // 한 사람이 며칠을 지내는 흐름: [무엇, 날(기준에서), 시(현지), 분초(ms), 친구]
    const tz = 540;
    const at = (day, h, extra) => (day + 20814) * DAY_MS + Math.round(h * HOUR) - tz * 60000 + (extra || 0);
    const flowSteps = [];
    for (let day = 0; day < 16; day++) {
      flowSteps.push(['settle', day, 9, 0, false]);
      flowSteps.push(['tell', day, 10, 0, false]);
      flowSteps.push(['wish', day, 12, 500, false]);
      flowSteps.push(['wish', day, 20, 500, day % 2 === 0]);
      flowSteps.push(['wish', day, 20, 900, true]);
      flowSteps.push(['wish', day, 20, 9500, true]);
      flowSteps.push(['wish', day, 20, 5000, false]);
      flowSteps.push(['wish', day, 21, 18500, true]);
      flowSteps.push(['wish', day, 26, 27500, false]);
      flowSteps.push(['wish', day, 26, 36500, false]);
      flowSteps.push(['wish', day, 26, 45500, false]);
      if (day % 3 === 2) flowSteps.push(['pick', day, 0, 0, false]);
    }
    const st = emptyState();
    const flow = flowSteps.map(([what, day, h, extra, friend]) => {
      const ms = at(day, h, extra);
      const today = clampDay(dayNo(ms, tz));
      let r;
      if (what === 'settle') { touch(st, today); r = settle(st, today); r.toast = r.wished + r.drift > 0 ? settleToast(r) : ''; }
      else if (what === 'tell') r = tellToday(st, ms, tz);
      else if (what === 'pick') r = st.beach.length ? pick(st, st.beach[0]) : false;
      else { r = wish(st, ms, tz, friend); r.fail = r.code ? wishFail(r.code) : wishToast(st.wishes, r.together); }
      return { r, state: clone(st), status: statusLine(st, ms, tz), open: nightOpen(st, ms, tz) };
    });
    // 시계를 뒤로 돌린 경우
    const back = clone(st);
    const backMs = at(3, 20, 500);
    const clock = { code: wishCode(back, backMs, tz), settle: settle(back, clampDay(dayNo(backMs, tz))), status: statusLine(back, backMs, tz), ok: clockOk(back, 1) };
    const raws = [
      null, 5, 'x', [], {},
      { seenDay: 20820, night: 20819, wishes: 5, together: 2, lastStar: 123456, settled: 20817, beach: [3, 1, 11], wishTotal: 9, pickTotal: 4, toldDay: 20820 },
      { seenDay: -1, night: 0, wishes: 3, together: 9, lastStar: 'a', settled: 1e12, beach: [1, 1, 12, -1, 2.5, 'x', 4], wishTotal: 1e9, pickTotal: -3, toldDay: null },
      { night: 5, wishes: 9, together: 2, beach: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1] },
      { night: 7, wishes: 1, together: 2, beach: 'no' },
    ];
    const places = [[0, 3, 7], [0, 12, 9], [0, 20, 9], [5, 9, 20819], [5, 2, 4]].map(([ri, n, seed]) => {
      const s = normalize(raws[ri]);
      return [place(s, n, seed), s.beach];
    });
    return {
      rules: {
        dayStartHour: DAY_START_HOUR, nightFromHours: NIGHT_FROM_HOURS, nightsPerWeek: NIGHTS_PER_WEEK, cycleMs: STAR_CYCLE_MS, showMs: STAR_SHOW_MS,
        wishMax: WISH_MAX, togetherMax: TOGETHER_MAX, togetherSecs: TOGETHER_SECS, togetherDist: TOGETHER_DIST, drift: DRIFT, beachMax: BEACH_MAX,
        pickDist: PICK_DIST, weekdays: WEEKDAYS, spots: SPOTS, beachVisit: BEACH_VISIT, ui: UI,
      },
      days,
      edges: edges.map(d => ({ wd: weekday(d), week: weekNo(d), nights: weekNights(weekNo(d)), meteor: isMeteorDay(d), next: daysToNext(d), last: lastBefore(d), row: weekRow(d), line: nextLine(d), after: nextAfter(d) })),
      times, stars, paths, sky, flow, clock, places,
      normalized: raws.map(normalize),
      texts: {
        fail: [1, 2, 3, 4, 5, 6].map(wishFail), wish: [wishToast(1, false), wishToast(5, true)],
        settle: [{ wished: 5, drift: 0, placed: 5, lost: 0 }, { wished: 0, drift: 1, placed: 1, lost: 0 }, { wished: 7, drift: 1, placed: 3, lost: 5 }].map(settleToast),
        pick: [1, 99].map(pickToast), beach: [0, 4].map(beachLine), notice: dayNotice(),
      },
    };
  }

  const api = {
    DAY_MS, DAY_START_HOUR, NIGHT_FROM_HOURS, DAY_NO_MAX, NIGHTS_PER_WEEK, STAR_CYCLE_MS, STAR_SHOW_MS, WISH_MAX, TOGETHER_MAX, TOGETHER_SECS,
    TOGETHER_DIST, DRIFT, BEACH_MAX, PICK_DIST, COUNT_MAX, WEEKDAYS, SPOTS, BEACH_VISIT, UI,
    dayNo, clampDay, isNight, weekday, weekNo, mix, weekNights, isMeteorDay, daysToNext, lastBefore, weekRow, starNo, starPhase, starPath, starAt, starFade, skyWindow, bandHeight,
    emptyState, normalize, clockOk, touch, wishesTonight, wishCode, nightOpen, wish, place, settle, pick, tellToday,
    statusLine, nextLine, nextAfter, wishFail, wishToast, settleToast, pickToast, beachLine, dayNotice,
    parityDump,
  };
  root.LeafStar = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
