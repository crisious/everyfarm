/* 나뭇잎 섬 제작·요리 - 규칙과 표 (웹 버전)
 *
 * 1. 재료 6가지는 가방이 아닌 재료함에 따로 든다 (종류마다 99개까지). 탐험과 별똥별 밤에서 얻는다.
 * 2. 조리법은 13가지: 도시락 7 (작물·물고기·열매 → 다음 탐험 한 번의 선택 확률 덤) + 가구 6 (나무토막·별조각·탐험 재료).
 * 3. 조리법을 아는지는 저장하지 않고 탐험·별똥별 기록에서 매번 계산한다 (잃을 수 없다).
 * 4. 만든 것은 팔 수 없다. 재료를 다른 재료로 바꾸는 조리법도 없어서 되팔기 고리가 생기지 않는다.
 *
 * 여기에는 계산과 문구만 있고 화면·입력·저장은 game.js 가 맡는다.
 * 데스크톱 버전의 src/craft.rs 와 반드시 같은 값을 내야 한다.
 * (tools/balance_check.mjs 가 데스크톱의 --craft-dump 출력과 parityDump() 를 비교한다.)
 */
(function (root) {
  'use strict';
  /** 벨 액수는 어디서나 세 자리마다 쉼표를 찍는다 (윗줄의 벨 표시와 같은 모양) */
  function fmtBell(n) { return String(Math.trunc(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  const node = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const B = node ? require('./balance.js') : root.LeafBalance;

  const MAT_COUNT = 6;
  const DISH_COUNT = 7;
  const FURN_COUNT = 6;
  /** 재료 한 종류를 가질 수 있는 최대 개수 */
  const MAT_MAX = 99;
  /** 도시락 한 종류를 가질 수 있는 최대 개수 */
  const DISH_MAX = 5;
  /** 소나무에서 나무토막을 다시 얻기까지의 대기 (초) */
  const WOOD_SECS = 60;
  const STAT_NAMES = ['체력', '지성', '감성', '매력', '사교', '기품'];
  const MAT = { WOOD: 0, STAR: 1, ICE: 2, RUNE: 3, MUSHROOM: 4, GLASS: 5 };

  // 재료: 이름 · 기준가 · 얻는 곳 · 빛깔
  const MATS = [
    { name: '나무토막', price: 20, from: '소나무 흔들기 · 탐험', color: [176, 124, 76] },
    { name: '별조각', price: 120, from: '별똥별 밤 다음 날 해변 · 큰 상자', color: [246, 206, 84] },
    { name: '얼음 수정', price: 60, from: '설산 동굴', color: [126, 200, 236] },
    { name: '옛 문양 조각', price: 60, from: '사막 유적', color: [214, 160, 96] },
    { name: '숲 버섯', price: 35, from: '깊은 숲', color: [206, 96, 86] },
    { name: '바다 유리', price: 50, from: '난파선', color: [88, 196, 176] },
  ];

  // 재료 한 줄: [갈래, 번호, 개수]. 갈래 0 = 재료(MATS 번호), 1 = 작물(작물 번호, 품질은 가리지 않고 값싼 것부터), 2 = 그 이름의 물건(ITEMS 번호)
  const ITEMS = ['사과', '복숭아', '오렌지', '붕어', '은어'];
  /** ITEMS 의 기준가 (되팔기 계산에 쓴다. balance 의 값과 같아야 한다) */
  const ITEM_PRICES = [40, 50, 45, 20, 55];
  // 배우는 길: [갈래, 값]. 0 처음부터 · 1 떠난 횟수 · 2 야영 횟수 · 3 완주 합계 · 4 그 곳(값)의 완주 1번 · 5 소원 누계 · 6 주운 별조각 누계
  // 도시락: stat 0~5 = 그 능력치의 선택, 6 = 여섯 가지 모두. bonus = 성공 확률에 더하는 값
  const DISHES = [
    { name: '든든 호박 스튜', stat: 0, bonus: 0.10, ing: [[1, 3, 2], [1, 1, 1]], learn: [0, 0] },
    { name: '알록달록 과일 화채', stat: 3, bonus: 0.10, ing: [[2, 0, 1], [2, 1, 1], [2, 2, 1]], learn: [0, 0] },
    { name: '노릇노릇 생선 구이', stat: 1, bonus: 0.10, ing: [[2, 3, 2], [1, 0, 1]], learn: [1, 1] },
    { name: '딸기 꽃 케이크', stat: 2, bonus: 0.10, ing: [[1, 2, 2], [1, 0, 2]], learn: [2, 1] },
    { name: '숲 버섯 수프', stat: 4, bonus: 0.10, ing: [[0, 4, 2], [1, 1, 1]], learn: [4, 2] },
    { name: '은어 맑은탕', stat: 5, bonus: 0.10, ing: [[2, 4, 1], [1, 1, 1]], learn: [3, 3] },
    { name: '별빛 주먹밥', stat: 6, bonus: 0.05, ing: [[0, 1, 1], [1, 0, 2]], learn: [5, 1] },
  ];
  // 가구: id 는 게임의 가구 이름표, indoor = 실내 가구인가
  const FURN = [
    { id: 'logswing', name: '통나무 그네 의자', indoor: false, ing: [[0, 0, 6]], learn: [0, 0] },
    { id: 'starlantern', name: '별빛 랜턴', indoor: false, ing: [[0, 0, 2], [0, 1, 2]], learn: [6, 1] },
    { id: 'starmobile', name: '별조각 모빌', indoor: true, ing: [[0, 1, 4], [0, 0, 1]], learn: [6, 6] },
    { id: 'icelamp', name: '얼음 수정 등', indoor: true, ing: [[0, 2, 3], [0, 1, 1]], learn: [4, 0] },
    { id: 'runecairn', name: '옛 문양 돌탑', indoor: false, ing: [[0, 3, 3], [0, 0, 2]], learn: [4, 1] },
    { id: 'seachime', name: '바다 유리 풍경', indoor: true, ing: [[0, 5, 3], [0, 0, 2]], learn: [4, 3] },
  ];
  const PLACE_NAMES = ['설산 동굴', '사막 유적', '깊은 숲', '난파선'];

  const UI = {
    view: '제작·요리',
    matHead: '재료함', dishHead: '도시락', furnHead: '가구',
    matNote: '재료는 가방과 따로 들어서 상점의 "모두 팔기"에 팔리지 않아요. 종류마다 99개까지.',
    dishNote: '도시락은 탐험을 떠날 때 챙기거나 야영에서 먹어요. 그 탐험 한 번 동안만, 탐험의 선택 확률에만 들어요.',
    furnNote: '만든 가구는 가방의 가구 줄에 들어가요. 팔 수는 없어요.',
    makeBtn: '만들기', sellBtn: '1개 팔기', unknown: '???',
    keepNote: '기증용 1개 남김',
    wantNote: '지금 납품·축제에도 쓰는 작물이에요',
    full: '도시락 통이 가득해요 (종류마다 5개까지).',
    lack: '재료가 모자라요.',
    notKnown: '아직 모르는 조리법이에요.',
    noMat: '팔 재료가 없어요.',
    outdoor: '야외 가구', indoor: '실내 가구',
    have: '가진 수', bagHave: '가방', each: '개당', effectFor: '탐험 한 번',
  };

  // ---- 상태 ----
  function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
  function int(v, def, lo, hi) { return isNum(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : def; }
  function emptyState() {
    return { ver: 1, mats: [0, 0, 0, 0, 0, 0], dishes: [0, 0, 0, 0, 0, 0, 0], woodAt: 0 };
  }
  /** 저장된 재료함을 다듬는다. 모양이 틀린 칸은 0. */
  function normalize(raw) {
    const out = emptyState();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    const mats = Array.isArray(raw.mats) ? raw.mats : [];
    const dishes = Array.isArray(raw.dishes) ? raw.dishes : [];
    out.mats = out.mats.map((_, i) => int(mats[i], 0, 0, MAT_MAX));
    out.dishes = out.dishes.map((_, i) => int(dishes[i], 0, 0, DISH_MAX));
    out.woodAt = int(raw.woodAt, 0, 0, 9007199254740991);
    return out;
  }
  /** 소나무 대기 시각이 지금부터 60초를 넘지 않게 한다 (기기 시계가 바뀌어도 잠기지 않도록). */
  function capWood(state, nowMs) { state.woodAt = Math.max(0, Math.min(state.woodAt, nowMs + WOOD_SECS * 1000)); }
  /** 소나무를 흔들었다: 대기가 끝났으면 나무토막 1개. 얻었으면 true. */
  function shakePine(state, nowMs) {
    if (nowMs < state.woodAt) return false;
    state.woodAt = nowMs + WOOD_SECS * 1000;
    addMat(state, MAT.WOOD, 1);
    return true;
  }
  /** 재료를 더한다. 99개를 넘어 들어가지 못한 개수를 돌려준다. */
  function addMat(state, m, n) {
    const room = MAT_MAX - state.mats[m];
    const put = Math.max(0, Math.min(room, n));
    state.mats[m] += put;
    return n - put;
  }
  /** 재료를 꺼낸다 (모자라면 아무것도 꺼내지 않고 false). */
  function takeMat(state, m, n) {
    if (state.mats[m] < n) return false;
    state.mats[m] -= n;
    return true;
  }
  /** 도시락을 꺼낸다 (없으면 false). */
  function takeDish(state, d) {
    if (!(d >= 0 && d < DISH_COUNT) || state.dishes[d] <= 0) return false;
    state.dishes[d]--;
    return true;
  }
  /** 재료의 판매가 (상점과 같은 식) */
  function matSellPrice(m, intellect) { return B.sellPrice(MATS[m].price, intellect); }

  // ---- 조리법 ----
  /** kind 0 도시락, 1 가구 */
  function recipe(kind, idx) { return kind === 0 ? DISHES[idx] : FURN[idx]; }
  /** 조리법을 아는가. p = { trips, camps, clears[4], wishTotal, pickTotal } */
  function known(kind, idx, p) {
    const [how, v] = recipe(kind, idx).learn;
    if (how === 0) return true;
    if (how === 1) return p.trips >= v;
    if (how === 2) return p.camps >= v;
    if (how === 3) return p.clears[0] + p.clears[1] + p.clears[2] + p.clears[3] >= v;
    if (how === 4) return p.clears[v] >= 1;
    if (how === 5) return p.wishTotal >= v;
    return p.pickTotal >= v;
  }
  /** 배우는 길을 적은 글 */
  function learnLine(kind, idx) {
    const [how, v] = recipe(kind, idx).learn;
    if (how === 0) return '처음부터 알아요';
    if (how === 1) return v <= 1 ? '탐험을 한 번 떠나면 배워요' : `탐험을 ${v}번 떠나면 배워요`;
    if (how === 2) return '탐험의 야영지에 닿으면 배워요';
    if (how === 3) return `탐험을 ${v}번 끝까지 다녀오면 배워요`;
    if (how === 4) return `${PLACE_NAMES[v]}을(를) 끝까지 다녀오면 배워요`;
    if (how === 5) return '별똥별에 소원을 빌면 배워요';
    return v <= 1 ? '별조각을 처음 주우면 배워요' : `별조각을 모두 ${v}개 주우면 배워요`;
  }
  /** 재료 한 줄에 맞는 물건 이름들 (값싼 것부터) */
  function ingNames(ing) {
    if (ing[0] === 0) return [MATS[ing[1]].name];
    if (ing[0] === 1) return [0, 1, 2].map(q => B.cropItemName(ing[1], q));
    return [ITEMS[ing[1]]];
  }
  /** 재료 한 줄을 적은 글: "수확 호박 2" */
  function ingLabel(ing) { return `${ingNames(ing)[0]} ${ing[2]}`; }
  /** 재료 한 줄의 가장 싼 기준가 합 */
  function ingValue(ing) {
    const unit = ing[0] === 0 ? MATS[ing[1]].price : ing[0] === 1 ? B.cropPrice(ing[1], 0) : ITEM_PRICES[ing[1]];
    return unit * ing[2];
  }
  /** 조리법 재료의 가장 싼 기준가 합 */
  function recipeValue(kind, idx) { return recipe(kind, idx).ing.reduce((s, g) => s + ingValue(g), 0); }
  /** 만든 것의 판매가: 팔 곳이 없으므로 언제나 0 */
  function productSellValue() { return 0; }
  /**
   * 만들 때 빠져나갈 것을 셈한다.
   * have(name) = 가방에서 쓸 수 있는 개수 (기증용으로 남길 것은 이미 뺀 값).
   * 돌려주는 값: { ok, take: [[이름, 개수]], mats: [6], lack: [재료 줄 번호] }
   */
  function plan(state, kind, idx, have) {
    const r = recipe(kind, idx);
    const out = { ok: true, take: [], mats: [0, 0, 0, 0, 0, 0], lack: [] };
    r.ing.forEach((g, gi) => {
      if (g[0] === 0) {
        if (state.mats[g[1]] < g[2]) { out.ok = false; out.lack.push(gi); } else out.mats[g[1]] += g[2];
        return;
      }
      let need = g[2];
      const picks = [];
      for (const name of ingNames(g)) {
        const n = Math.min(need, Math.max(0, Math.floor(have(name)) || 0));
        if (n > 0) { picks.push([name, n]); need -= n; }
        if (need <= 0) break;
      }
      if (need > 0) { out.ok = false; out.lack.push(gi); } else out.take.push(...picks);
    });
    return out;
  }
  /** 지금 만들 수 있는가: 0 가능 · 1 모르는 조리법 · 2 재료 부족 · 3 도시락 통이 가득 */
  function makeCode(state, kind, idx, p, have) {
    if (!known(kind, idx, p)) return 1;
    if (kind === 0 && state.dishes[idx] >= DISH_MAX) return 3;
    return plan(state, kind, idx, have).ok ? 0 : 2;
  }
  /** 재료함의 재료를 빼고(가방의 물건은 game.js 가 뺀다) 도시락이면 통에 넣는다. plan 이 ok 일 때만 부른다. */
  function commit(state, kind, idx, pl) {
    for (let m = 0; m < MAT_COUNT; m++) state.mats[m] -= pl.mats[m];
    if (kind === 0) state.dishes[idx] = Math.min(DISH_MAX, state.dishes[idx] + 1);
  }

  // ---- 문구 ----
  function effectLine(d) {
    const dish = DISHES[d];
    const pct = Math.round(dish.bonus * 100);
    return dish.stat >= 6 ? `탐험의 모든 선택 +${pct}%p` : `탐험의 ${STAT_NAMES[dish.stat]} 선택 +${pct}%p`;
  }
  function makeToast(kind, idx) {
    return kind === 0 ? `${DISHES[idx].name}을(를) 만들었어요! (${effectLine(idx)} · 탐험 한 번)` : `${FURN[idx].name}을(를) 만들었어요! 가방의 가구 줄에 들어갔어요.`;
  }
  function makeFail(code) { return code === 1 ? UI.notKnown : code === 3 ? UI.full : UI.lack; }
  function sellToast(m, bells) { return `${MATS[m].name} 1개를 ${fmtBell(bells)}벨에 팔았어요.`; }
  function woodToast(have) { return `솔가지 사이에서 나무토막 1개를 주웠어요! (재료함 ${have}개)`; }
  function overflowNote(m, n, bells) { return ` (${MATS[m].name} ${n}개는 재료함이 가득해 ${fmtBell(bells)}벨로 바꿨어요)`; }
  function learnToast(kind, idx) { return `새 조리법을 배웠어요: ${recipe(kind, idx).name}`; }
  /** 조리법 목록에서 새로 알게 된 것들: [[갈래, 번호]] (before · after 는 기록) */
  function newlyKnown(before, after) {
    const out = [];
    for (let i = 0; i < DISH_COUNT; i++) if (!known(0, i, before) && known(0, i, after)) out.push([0, i]);
    for (let i = 0; i < FURN_COUNT; i++) if (!known(1, i, before) && known(1, i, after)) out.push([1, i]);
    return out;
  }

  // ---- 두 버전 비교용 표 ----
  function parityDump() {
    const progs = [
      { trips: 0, camps: 0, clears: [0, 0, 0, 0], wishTotal: 0, pickTotal: 0 },
      { trips: 1, camps: 0, clears: [0, 0, 0, 0], wishTotal: 0, pickTotal: 1 },
      { trips: 3, camps: 2, clears: [0, 0, 1, 0], wishTotal: 1, pickTotal: 5 },
      { trips: 9, camps: 8, clears: [1, 1, 1, 0], wishTotal: 4, pickTotal: 6 },
      { trips: 20, camps: 20, clears: [2, 3, 4, 5], wishTotal: 30, pickTotal: 40 },
    ];
    const bags = [
      {},
      { '수확 호박': 2, '신선 당근': 1, '사과': 1, '복숭아': 1, '오렌지': 1 },
      { '수확 호박': 1, '상급 수확 호박': 1, '특상 신선 당근': 3, '붕어': 2, '황금 밀': 1, '달콤 딸기': 1, '상급 달콤 딸기': 1, '특상 황금 밀': 5, '은어': 4 },
      { '수확 호박': 9, '신선 당근': 9, '황금 밀': 9, '달콤 딸기': 9, '사과': 9, '복숭아': 9, '오렌지': 9, '붕어': 9, '은어': 9 },
    ];
    const states = [
      emptyState(),
      { ver: 1, mats: [6, 2, 3, 3, 2, 3], dishes: [0, 5, 1, 0, 0, 0, 4], woodAt: 0 },
      { ver: 1, mats: [99, 99, 99, 99, 99, 99], dishes: [5, 5, 5, 5, 5, 5, 5], woodAt: 5000 },
      { ver: 1, mats: [1, 4, 0, 2, 1, 0], dishes: [1, 0, 0, 2, 0, 3, 0], woodAt: 0 },
    ];
    const raws = [
      null, 3, 'x', [], {},
      { mats: [1, 2, 3], dishes: 'no', woodAt: -4 },
      { mats: [100, -1, 2.9, 'a', null, 7], dishes: [6, 5, -2, 1.5, 0, 0, 9, 3], woodAt: 12345.9 },
      { ver: 9, mats: [5, 5, 5, 5, 5, 5], dishes: [1, 1, 1, 1, 1, 1, 1], woodAt: 1e300 },
    ];
    const clone = (s) => ({ ver: s.ver, mats: s.mats.slice(), dishes: s.dishes.slice(), woodAt: s.woodAt });
    const all = [];
    for (let i = 0; i < DISH_COUNT; i++) all.push([0, i]);
    for (let i = 0; i < FURN_COUNT; i++) all.push([1, i]);
    return {
      rules: {
        matCount: MAT_COUNT, dishCount: DISH_COUNT, furnCount: FURN_COUNT, matMax: MAT_MAX, dishMax: DISH_MAX, woodSecs: WOOD_SECS,
        statNames: STAT_NAMES, items: ITEMS, itemPrices: ITEM_PRICES, placeNames: PLACE_NAMES, ui: UI,
      },
      mats: MATS.map((m, i) => ({ name: m.name, price: m.price, from: m.from, color: m.color, sell: [0, 25, 110, 250, 999].map(s => matSellPrice(i, s)) })),
      dishes: DISHES.map((d, i) => ({
        name: d.name, stat: d.stat, bonus: d.bonus, ing: d.ing, learn: d.learn, effect: effectLine(i), learnLine: learnLine(0, i),
        labels: d.ing.map(ingLabel), names: d.ing.map(ingNames), value: recipeValue(0, i), toast: makeToast(0, i), learnToast: learnToast(0, i),
      })),
      furn: FURN.map((f, i) => ({
        id: f.id, name: f.name, indoor: f.indoor, ing: f.ing, learn: f.learn, learnLine: learnLine(1, i),
        labels: f.ing.map(ingLabel), value: recipeValue(1, i), toast: makeToast(1, i), learnToast: learnToast(1, i),
      })),
      sellLoop: all.map(([k, i]) => productSellValue(k, i) - recipeValue(k, i)),
      known: progs.map(p => all.map(([k, i]) => known(k, i, p))),
      newly: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4]].map(([a, b]) => newlyKnown(progs[a], progs[b])),
      plans: states.map(s => bags.map(bag => all.map(([k, i]) => {
        const have = (name) => bag[name] || 0;
        return { plan: plan(s, k, i, have), codes: progs.map(p => makeCode(s, k, i, p, have)) };
      }))),
      commits: all.map(([k, i]) => {
        const s = clone(states[2]);
        s.dishes = [0, 0, 0, 0, 0, 0, 0];
        const pl = plan(s, k, i, (name) => bags[3][name] || 0);
        commit(s, k, i, pl);
        return s;
      }),
      adds: [[0, 0, 5], [1, 0, 200], [1, 3, 96], [2, 2, 1], [3, 1, 0]].map(([si, m, n]) => { const s = clone(states[si]); const over = addMat(s, m, n); return [over, s.mats]; }),
      takes: [[1, 0, 6], [1, 0, 7], [0, 1, 1], [3, 3, 2]].map(([si, m, n]) => { const s = clone(states[si]); return [takeMat(s, m, n), s.mats]; }),
      takeDish: [[1, 1], [1, 0], [3, 5], [3, 9], [3, -1]].map(([si, d]) => { const s = clone(states[si]); return [takeDish(s, d), s.dishes]; }),
      pine: [[0, 0], [0, 100], [2, 4999], [2, 5000], [2, 70000]].map(([si, now]) => { const s = clone(states[si]); return [shakePine(s, now), s.mats[0], s.woodAt]; }),
      caps: [[2, 0], [2, 100000], [0, 5]].map(([si, now]) => { const s = clone(states[si]); s.woodAt = 90000; capWood(s, now); return s.woodAt; }),
      normalized: raws.map(normalize),
      texts: {
        fail: [1, 2, 3].map(makeFail), sell: [0, 1, 5].map(m => sellToast(m, matSellPrice(m, 110))), wood: [1, 99].map(woodToast),
        overflow: overflowNote(2, 3, 180),
      },
    };
  }

  const api = {
    MAT_COUNT, DISH_COUNT, FURN_COUNT, MAT_MAX, DISH_MAX, WOOD_SECS, STAT_NAMES, MAT, MATS, ITEMS, ITEM_PRICES, DISHES, FURN, PLACE_NAMES, UI,
    emptyState, normalize, capWood, shakePine, addMat, takeMat, takeDish, matSellPrice,
    recipe, known, learnLine, ingNames, ingLabel, ingValue, recipeValue, productSellValue, plan, makeCode, commit,
    effectLine, makeToast, makeFail, sellToast, woodToast, overflowNote, learnToast, newlyKnown,
    parityDump,
  };
  root.LeafCraft = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
