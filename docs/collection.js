/* 나뭇잎 섬 도감·나뭇잎 박물관 - 규칙과 표 (웹 버전)
 *
 * 1. 도감: 물고기 12 · 나비 8 · 작물 12 · 열매·꽃 4, 모두 36칸. 처음 얻으면 '발견', 박물관에 건네면 '기증'.
 * 2. 나뭇잎 박물관: 북쪽 설산의 산장. 박물관지기 솔에게 수집품을 하나씩 기증하면 전시 칸이 채워지고,
 *    세트 8개를 채울 때마다 벨·능력치·트로피·한정 물건을 한 번씩 받는다.
 * 3. 불운 구제(자비 규칙): 낚시터 3곳과 작물 4종은 '헛걸음 수'를 세어, 문턱에 닿으면 다음 한 번은
 *    아직 필요한 칸 중에서만 뽑는다 (원래 가중치 비율 그대로).
 *
 * 여기에는 계산과 문구만 있고 화면·입력·저장은 game.js 가 맡는다.
 * 데스크톱 버전의 src/collection.rs 와 반드시 같은 값을 내야 한다.
 * (tools/balance_check.mjs 가 데스크톱의 --collection-dump 출력과 parityDump() 를 비교한다.)
 */
(function (root) {
  'use strict';
  /** 벨 액수는 어디서나 세 자리마다 쉼표를 찍는다 (윗줄의 벨 표시와 같은 모양) */
  function fmtBell(n) { return String(Math.trunc(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  const B = (typeof module !== 'undefined' && module.exports && typeof require === 'function')
    ? require('./balance.js')
    : root.LeafBalance;

  // ---- 박물관과 박물관지기의 자리 (타일 좌표) ----
  const KEEPER_NAME = '박물관지기 솔';
  const MUSEUM_LABEL = '나뭇잎 박물관';
  /** 박물관으로 쓰는 산장의 타일 (건물 표의 왼쪽 위 칸) */
  const MUSEUM_TILE = [35, 6];
  /** 솔이 서 있는 자리: 산장 오른쪽 앞의 눈밭 */
  const KEEPER_SPOT = [37.7, 8.3];
  /** 수첩의 '박물관으로 이동'을 누르면 서는 자리 (솔의 오른쪽 옆. 이름표가 서로 가리지 않는 자리) */
  const VISIT_SPOT = [38.9, 8.5];
  /** 솔에게 말을 걸 수 있는 거리 (픽셀) */
  const TALK_REACH = 76;
  /** 솔의 모습: 화가 베레모 차림에 동그란 안경, 탐험 배낭, 레몬골드 목도리 (캐릭터 파츠 번호) */
  const KEEPER_LOOK = { bodyStyle: 2, hat: 0, facePart: 1, backPart: 3, scarfStyle: 4 };

  // ---- 1. 도감 36칸 (번호는 저장에 쓰는 고정 번호. 칸을 늘릴 때는 36번부터 뒤에 붙인다) ----
  const ENTRY_COUNT = 36;
  /** 갈래: 0 물고기, 1 나비, 2 작물, 3 열매·꽃 */
  const CAT_NAMES = ['물고기', '나비', '작물', '열매·꽃'];
  /** 갈래별 [첫 번호, 칸 수] */
  const CAT_RANGE = [[0, 12], [12, 8], [20, 12], [32, 4]];
  const QUALITY_NAMES = ['보통', '상급', '특상'];
  const FISH_PLACE_SHORT = ['강·호수', '앞바다', '다도해'];
  const FISH_HINTS = ['마을의 강이나 호수', '마을 앞바다', '남쪽 다도해의 바다'];
  /** 나비가 사는 곳 (LeafBalance.BUGS 와 같은 차례: 마을 4, 농장 2, 다도해 2) */
  const BUG_PLACES = ['중앙 마을', '중앙 마을', '중앙 마을', '중앙 마을', '동쪽 농장', '동쪽 농장', '남쪽 다도해', '남쪽 다도해'];
  const BUG_HINTS = [
    '중앙 마을의 꽃밭', '중앙 마을의 꽃밭', '중앙 마을의 꽃밭', '중앙 마을의 꽃밭',
    '동쪽 농장의 들판', '동쪽 농장의 들판', '남쪽 다도해의 섬', '남쪽 다도해의 섬',
  ];
  const CROP_PLACES = ['농장 북서 밭', '농장 북동 밭', '농장 남서 밭', '농장 남동 밭'];
  const CROP_HINTS = ['동쪽 농장의 밀밭', '동쪽 농장의 당근밭', '동쪽 농장의 딸기밭', '동쪽 농장의 호박밭'];
  const FRUIT_NAMES = ['사과', '복숭아', '오렌지'];
  const FRUIT_PLACES = ['사과나무', '복숭아나무', '오렌지나무'];
  const BOUQUET_PLACE = '마른 꽃에 물 주기';
  const BOUQUET_HINT = '마른 꽃이 있는 꽃밭';

  /** 칸 하나: 이름, 갈래, 희귀도(작물은 품질 0~2), 기준가, 얻는 곳, 솔의 힌트 */
  const ENTRIES = (() => {
    const out = [];
    for (let spot = 0; spot < 3; spot++) {
      for (const f of B.FISH[spot]) {
        out.push({ name: f.name, cat: 0, rarity: f.rarity, price: f.price, place: B.FISH_SPOT_NAMES[spot], hint: FISH_HINTS[spot] });
      }
    }
    B.BUGS.forEach((b, i) => out.push({ name: b.name, cat: 1, rarity: b.rarity, price: b.price, place: BUG_PLACES[i], hint: BUG_HINTS[i] }));
    for (let c = 0; c < 4; c++) {
      for (let q = 0; q < 3; q++) {
        out.push({ name: B.cropItemName(c, q), cat: 2, rarity: q, price: B.cropPrice(c, q), place: CROP_PLACES[c], hint: CROP_HINTS[c] });
      }
    }
    FRUIT_NAMES.forEach((n, i) => out.push({ name: n, cat: 3, rarity: 0, price: B.FRUIT_PRICES[i], place: FRUIT_PLACES[i], hint: FRUIT_PLACES[i] }));
    out.push({ name: B.BOUQUET_NAME, cat: 3, rarity: 1, price: B.BOUQUET_PRICE, place: BOUQUET_PLACE, hint: BOUQUET_HINT });
    return out;
  })();
  const ENTRY_INDEX = new Map(ENTRIES.map((e, i) => [e.name, i]));

  /** 수집품 이름의 도감 번호 (도감에 없는 물건이면 -1) */
  function entryIndex(name) {
    const i = ENTRY_INDEX.get(name);
    return i === undefined ? -1 : i;
  }
  /** 칸의 등급 이름: 작물은 품질(보통·상급·특상), 나머지는 희귀도 */
  function gradeName(i) {
    const e = ENTRIES[i];
    return e.cat === 2 ? QUALITY_NAMES[e.rarity] : B.RARITY_NAMES[e.rarity];
  }

  // ---- 2. 세트 보상 8개 (각각 한 번) ----
  // gain = [체력, 지성, 감성, 매력, 사교, 기품, 스트레스]
  // gift: 0 없음, 1 한정 실내 가구 '유리 어항', 2 한정 실내 가구 '나비 표본 액자', 3 한정 머리 장식 '황금 나뭇잎 월계관'
  const SET_COUNT = 8;
  const GIFT_NAMES = ['', '유리 어항', '나비 표본 액자', '황금 나뭇잎 월계관'];
  const GIFT_KINDS = ['', '한정 실내 가구', '한정 실내 가구', '한정 머리 장식'];
  const SETS = [
    { name: '강·호수 수조', from: 0, count: 4, bells: 400, gain: [0, 0, 0, 0, 0, 2, 0], trophy: '', gift: 0 },
    { name: '앞바다 수조', from: 4, count: 4, bells: 500, gain: [0, 0, 0, 0, 0, 2, 0], trophy: '', gift: 0 },
    { name: '다도해 수조', from: 8, count: 4, bells: 700, gain: [0, 0, 0, 0, 0, 2, 0], trophy: '', gift: 0 },
    { name: '물고기 전관', from: 0, count: 12, bells: 1200, gain: [0, 0, 3, 0, 0, 3, 0], trophy: '나뭇잎 박물관 수족관 완성', gift: 1 },
    { name: '나비 온실', from: 12, count: 8, bells: 1000, gain: [0, 0, 4, 0, 0, 0, 0], trophy: '나뭇잎 박물관 나비 온실 완성', gift: 2 },
    { name: '작물 곳간', from: 20, count: 12, bells: 900, gain: [0, 4, 0, 0, 0, 0, 0], trophy: '나뭇잎 박물관 작물 곳간 완성', gift: 0 },
    { name: '열매·꽃 바구니', from: 32, count: 4, bells: 200, gain: [2, 0, 0, 0, 0, 0, 0], trophy: '', gift: 0 },
    { name: '박물관 완성', from: 0, count: 36, bells: 3000, gain: [0, 0, 0, 3, 3, 0, -10], trophy: '나뭇잎 박물관 명예 관장', gift: 3 },
  ];
  /** 박물관을 다 채운 세트 번호 */
  const FULL_SET = 7;
  /** 지붕 깃발 4개가 켜지는 세트 (물고기 · 나비 · 작물 · 열매) */
  const FLAG_SETS = [3, 4, 5, 6];

  // ---- 3. 불운 구제 (자비 규칙) ----
  // 묶음 7개: 낚시터 3곳(각 4칸) + 작물 4종(각 3칸)
  const GROUP_COUNT = 7;
  const FISH_MERCY = 60;
  const CROP_MERCY = 24;
  const MERCY_LIMIT = [FISH_MERCY, FISH_MERCY, FISH_MERCY, CROP_MERCY, CROP_MERCY, CROP_MERCY, CROP_MERCY];
  /** 묶음의 [첫 번호, 칸 수] */
  function groupRange(group) {
    const g = Math.max(0, Math.min(GROUP_COUNT - 1, group | 0));
    return g < 3 ? [g * 4, 4] : [20 + (g - 3) * 3, 3];
  }
  /** 낚시터 번호(0~2)의 묶음 번호 */
  function fishGroup(spot) { return Math.max(0, Math.min(2, spot | 0)); }
  /** 작물 번호(0~3)의 묶음 번호 */
  function cropGroup(crop) { return 3 + Math.max(0, Math.min(3, crop | 0)); }

  /** 필요한 칸 = 아직 기증하지 않았고 가방에도 없는 칸. bag = 도감 번호별 가방 개수(36개) */
  function neededMask(group, state, bag) {
    const [from, count] = groupRange(group);
    const out = [];
    for (let k = 0; k < count; k++) out.push(state[from + k] !== 2 && !((bag[from + k] || 0) > 0));
    return out;
  }
  /**
   * 가중치 표에서 하나를 뽑는다. 헛걸음이 문턱에 닿았고 필요한 칸이 있으면 필요한 칸들 중에서만 뽑는다
   * (원래 가중치 비율 그대로). 그 밖에는 LeafBalance.pickWeighted 와 똑같다.
   */
  function pickWithMercy(weights, needed, dry, limit, r) {
    if (dry >= limit && needed.some(Boolean)) {
      return B.pickWeighted(weights.map((w, i) => (needed[i] ? w : 0)), r);
    }
    return B.pickWeighted(weights, r);
  }
  /** 얻은 뒤의 헛걸음 수: 필요한 칸이 없는 묶음은 그대로, 필요한 칸을 얻으면 0, 아니면 +1 (문턱까지만) */
  function afterCatch(dry, wasNeeded, anyNeeded, limit) {
    if (!anyNeeded) return dry;
    return wasNeeded ? 0 : Math.min(limit, dry + 1);
  }

  // ---- 4. 도감 상태 ----
  // state: 0 미발견, 1 발견, 2 기증 · count: 얻은 횟수 · sets: 세트 보상을 받았는가 · dry: 묶음별 헛걸음 수
  // keepNew: 팔 때 박물관에 줄 것을 남기는가 · met: 솔과 인사했는가 · seeded: 가방을 도감에 옮겨 적었는가
  const COUNT_MAX = 99999;
  function emptyState() {
    return {
      state: new Array(ENTRY_COUNT).fill(0), count: new Array(ENTRY_COUNT).fill(0),
      sets: new Array(SET_COUNT).fill(false), dry: new Array(GROUP_COUNT).fill(0),
      keepNew: true, met: false, seeded: false,
    };
  }
  function num(v, lo, hi, def) {
    return typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : def;
  }
  /** 저장 데이터를 지금 규칙에 맞게 다듬는다. 모양이 틀린 부분은 그 부분만 기본값으로 돌린다. */
  function normalize(raw) {
    const d = emptyState();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return d;
    const arr = (v) => (Array.isArray(v) ? v : []);
    const state = arr(raw.state), count = arr(raw.count), sets = arr(raw.sets), dry = arr(raw.dry);
    for (let i = 0; i < ENTRY_COUNT; i++) {
      d.state[i] = num(state[i], 0, 2, 0);
      d.count[i] = num(count[i], 0, COUNT_MAX, 0);
      if (d.state[i] >= 1 && d.count[i] === 0) d.count[i] = 1;
    }
    for (let i = 0; i < SET_COUNT; i++) d.sets[i] = sets[i] === true;
    for (let g = 0; g < GROUP_COUNT; g++) d.dry[g] = num(dry[g], 0, MERCY_LIMIT[g], 0);
    d.keepNew = raw.keepNew !== false;
    d.met = raw.met === true;
    d.seeded = raw.seeded === true;
    return d;
  }

  function foundCount(state) { return state.filter(s => s >= 1).length; }
  function donatedCount(state) { return state.filter(s => s === 2).length; }
  /** 지금 기증할 수 있는 칸 번호들: 발견했고 아직 기증하지 않았으며 가방에 있는 것 */
  function donatable(state, bag) {
    const out = [];
    for (let i = 0; i < ENTRY_COUNT; i++) if (state[i] !== 2 && (bag[i] || 0) > 0) out.push(i);
    return out;
  }
  function setFilled(state, i) {
    const s = SETS[i];
    for (let k = 0; k < s.count; k++) if (state[s.from + k] !== 2) return false;
    return true;
  }
  /** 칸은 다 채웠는데 아직 보상을 받지 않은 세트 번호들 (작은 번호부터) */
  function setsReady(state, sets) {
    const out = [];
    for (let i = 0; i < SET_COUNT; i++) if (!sets[i] && setFilled(state, i)) out.push(i);
    return out;
  }
  /** 세트에서 기증한 칸 수 */
  function setProgress(state, i) {
    const s = SETS[i];
    let n = 0;
    for (let k = 0; k < s.count; k++) if (state[s.from + k] === 2) n++;
    return n;
  }
  /** 산장 지붕의 깃발 4개(물고기·나비·작물·열매)가 켜졌는가 */
  function flagsLit(state) { return FLAG_SETS.map(i => setFilled(state, i)); }
  function isComplete(state) { return setFilled(state, FULL_SET); }
  /** '모두 팔기' 때 남길 개수: 발견했지만 아직 기증하지 않은 물건은 하나 남긴다 */
  function keepOnSell(entryState, keepNew) { return keepNew && entryState === 1 ? 1 : 0; }

  // ---- 5. 문구 ----
  /** 낱말이 받침으로 끝나는가 (조사를 고를 때 쓴다) */
  function hasFinal(word) {
    if (!word) return false;
    const code = word.charCodeAt(word.length - 1);
    return code >= 0xAC00 && code <= 0xD7A3 && (code - 0xAC00) % 28 !== 0;
  }
  function gainText(g) {
    const names = ['체력', '지성', '감성', '매력', '사교', '기품', '스트레스'];
    const parts = [];
    for (let i = 0; i < 7; i++) {
      if (g[i] > 0) parts.push(`${names[i]}+${g[i]}`);
      else if (g[i] < 0) parts.push(`${names[i]}${g[i]}`);
    }
    return parts.join(' ');
  }
  /** 세트 보상 한 줄: "1200벨 · 감성+3 기품+3 · 트로피 '…' · 한정 실내 가구 '유리 어항'" */
  function setRewardText(i) {
    const s = SETS[i];
    let out = `${fmtBell(s.bells)}벨 · ${gainText(s.gain)}`;
    if (s.trophy) out += ` · 트로피 '${s.trophy}'`;
    if (s.gift > 0) out += ` · ${GIFT_KINDS[s.gift]} '${GIFT_NAMES[s.gift]}'`;
    return out;
  }
  function setToast(i) { return `박물관 '${SETS[i].name}' 세트 완성! ${setRewardText(i)}`; }
  function setDiary(i) { return `나뭇잎 박물관의 '${SETS[i].name}' 세트를 모두 채웠어요! (${setRewardText(i)})`; }
  /** 세트를 채웠을 때 솔이 하는 말 */
  function setLine(i) {
    if (i === FULL_SET) return LINE_COMPLETE;
    const n = SETS[i].name;
    return `${n}${hasFinal(n) ? '이' : '가'} 가득 찼어요! 지붕에 깃발 하나 더 올릴게요. 이건 박물관의 작은 감사예요.`;
  }
  const LINE_FIRST = '어서 와요, 여기는 나뭇잎 박물관이에요. 저는 박물관지기 솔. 섬에서 만난 것들을 하나씩 가져다주면 제가 예쁘게 전시할게요.';
  const LINE_WINTER = '나비들은 겨울엔 꼭꼭 숨어요. 저도 추우면 숨고 싶거든요.';
  const LINE_COMPLETE = '빈 전시대가 하나도 없어요. 이 박물관은 이제 당신의 섬 이야기 그 자체예요. 명예 관장님이라고 불러도 될까요?';
  const LINE_AFTER = '관장님, 오늘도 전시실은 반짝반짝해요.';
  /** 기증 직후 솔이 하는 말 (희귀 이상·특상은 더 크게 놀란다) */
  function donateLine(i) {
    const e = ENTRIES[i];
    if (e.rarity >= 2) return `세상에, ${e.name}${hasFinal(e.name) ? '이' : ''}라니…! 잠깐만요, 손이 떨려서 유리를 한 번 더 닦고 올게요.`;
    return `${e.name}, 잘 받았어요. 이름표는 제가 또박또박 써 둘게요.`;
  }
  /** 솔의 힌트: 아직 발견하지 못한 칸(없으면 아직 기증하지 않은 칸) 가운데 번호가 가장 작은 칸의 얻는 곳 */
  function hintPlace(state) {
    let i = state.findIndex(s => s === 0);
    if (i < 0) i = state.findIndex(s => s !== 2);
    return i < 0 ? '' : ENTRIES[i].hint;
  }
  /**
   * 말을 걸었을 때 솔이 하는 말. state = 칸 36개의 상태, donatableCount = 지금 기증할 수 있는 가짓수,
   * met = 인사를 나눴는가, winter = 지금 겨울인가
   */
  function keeperLine(state, donatableCount, met, winter) {
    if (!met) return LINE_FIRST;
    if (isComplete(state)) return LINE_AFTER;
    if (donatableCount > 0) return `가방에서 새 친구 냄새가 나는데요? ${donatableCount}가지나요! 전시대를 비워 뒀어요.`;
    const bugsLeft = state.slice(CAT_RANGE[1][0], CAT_RANGE[1][0] + CAT_RANGE[1][1]).some(s => s === 0);
    if (winter && bugsLeft) return LINE_WINTER;
    return `오늘은 구경만 하고 가도 좋아요. 다음엔 ${hintPlace(state)}에 가 보는 건 어때요?`;
  }

  const MSG_NEED_REGION = '기증은 북쪽 설산의 나뭇잎 박물관에서 할 수 있어요! 수첩의 "박물관으로 이동"을 눌러 보세요.';
  const MSG_VISIT = '북쪽 설산의 나뭇잎 박물관 앞으로 이동했어요!';
  const MSG_NOTHING = '지금 가방에는 기증할 새 수집품이 없어요.';
  const MSG_NOT_IN_BAG = '그 수집품은 지금 가방에 없어요.';
  const MSG_ALREADY = '이미 박물관에 전시 중인 수집품이에요.';
  const HINT_KEEPER = `${KEEPER_NAME} (Space/E) · 도감 보기와 기증`;
  const WINTER_NOTE = '겨울에는 숨어요. 축제 창에서 계절을 바꿔 보세요';
  /** 새 물건을 처음 얻었을 때 그 행동의 안내 끝에 붙일 말 */
  function discoveryNote(found) { return ` · 도감에 새로 기록! (${found}/${ENTRY_COUNT})`; }
  /** 수첩이 처음 생겼을 때의 안내 */
  function seedToast(n) {
    return n > 0
      ? `나뭇잎 수첩이 생겼어요! 가방 속 ${n}가지를 도감에 적어 뒀어요. (T 키)`
      : '나뭇잎 수첩이 생겼어요! 섬에서 만난 것들이 도감에 적혀요. (T 키)';
  }
  function donateToast(i) {
    const n = ENTRIES[i].name;
    return `'${n}'${hasFinal(n) ? '을' : '를'} 박물관에 기증했어요! 스탬프 +1`;
  }
  function donateAllToast(n) { return `수집품 ${n}가지를 박물관에 기증했어요! 스탬프 +${n}`; }
  /** "발견 14/36 · 기증 9/36" */
  function countLine(state) { return `발견 ${foundCount(state)}/${ENTRY_COUNT} · 기증 ${donatedCount(state)}/${ENTRY_COUNT}`; }
  /** 얻은 횟수: 물고기·나비는 "12마리", 나머지는 "12개" */
  function countText(i, n) { return `${n}${ENTRIES[i].cat <= 1 ? '마리' : '개'}`; }
  /** 갈래 머리말의 진행: 물고기는 "강·호수 3/4 · 앞바다 1/4 · 다도해 0/4", 나머지는 "2/8" (기증한 수) */
  function catProgress(cat, state) {
    if (cat === 0) return [0, 1, 2].map(g => `${FISH_PLACE_SHORT[g]} ${setProgress(state, g)}/4`).join(' · ');
    const [from, count] = CAT_RANGE[cat];
    let n = 0;
    for (let k = 0; k < count; k++) if (state[from + k] === 2) n++;
    return `${n}/${count}`;
  }
  /** 갈래마다 보여 줄 세트 번호들 */
  const CAT_SETS = [[0, 1, 2, 3], [4], [5], [6]];
  /** 북쪽 설산에 있을 때 도구 줄 위에 보여 줄 한 줄 */
  function teaserLine(state, donatableCount) {
    if (donatableCount > 0) return `${MUSEUM_LABEL} · 기증할 수집품 ${donatableCount}가지`;
    if (isComplete(state)) return `${MUSEUM_LABEL} · 전시 ${ENTRY_COUNT}/${ENTRY_COUNT} 완성!`;
    return `${MUSEUM_LABEL} · 전시 ${donatedCount(state)}/${ENTRY_COUNT}`;
  }
  /** "기증할 수 있는 3가지 모두 기증" */
  function donateAllLabel(n) { return `기증할 수 있는 ${n}가지 모두 기증`; }
  /** 팔 때 남긴 것이 있으면 안내 끝에 붙일 말 */
  function keptNote(n) { return n > 0 ? ` · 박물관에 줄 새 수집품 ${n}가지는 남겨 뒀어요` : ''; }

  const UI = {
    donate: '기증',
    visit: '박물관으로 이동',
    away: '지금은 박물관 밖이에요. 기증은 북쪽 설산의 나뭇잎 박물관에서 할 수 있어요.',
    shown: '전시 중',
    notInBag: '가방에 없어요',
    unknown: '???',
    rewardGot: '보상 받음',
    reward: '보상',
    keepNew: '박물관에 줄 것 남기기',
    keepNewInfo: '도감에 적혔지만 아직 기증하지 않은 수집품은 하나씩 남기고 팔아요.',
    teaserButton: '도감 보기 (B)',
    setsHead: '세트 보상',
    flagInfo: '세트를 채우면 박물관 지붕에 깃발이 올라가요.',
  };
  const UI_KEYS = [
    'donate', 'visit', 'away', 'shown', 'notInBag', 'unknown', 'rewardGot', 'reward', 'keepNew', 'keepNewInfo',
    'teaserButton', 'setsHead', 'flagInfo',
  ];

  // ---- 두 구현(Rust / JS) 비교용 덤프 ----
  function parityDump() {
    const rolls = [0, 0.05, 0.13, 0.31, 0.5, 0.56, 0.72, 0.84, 0.93, 0.97, 0.999999];
    // (낚시터 3 + 작물 1) × 필요한 칸 조합 × 헛걸음 0 · 문턱-1 · 문턱 × 난수 11개
    const mercy = [];
    const tables = [
      [B.fishWeights(0, 26, 8), FISH_MERCY], [B.fishWeights(1, 110, 30), FISH_MERCY],
      [B.fishWeights(2, 250, 8), FISH_MERCY], [B.cropQualityWeights(22, 8), CROP_MERCY],
    ];
    for (const [weights, limit] of tables) {
      const n = weights.length;
      for (let mask = 0; mask < (1 << n); mask++) {
        const needed = weights.map((_, i) => (mask & (1 << i)) !== 0);
        for (const dry of [0, limit - 1, limit]) {
          mercy.push(rolls.map(r => pickWithMercy(weights, needed, dry, limit, r)));
        }
      }
    }
    const after = [];
    for (const limit of [FISH_MERCY, CROP_MERCY]) {
      for (const dry of [0, 1, limit - 1, limit]) {
        after.push([afterCatch(dry, true, true, limit), afterCatch(dry, false, true, limit), afterCatch(dry, false, false, limit)]);
      }
    }

    // 고정된 예시 저장 8개의 다듬기 결과
    const full = emptyState();
    full.state = full.state.map(() => 2);
    const samples = [
      null,
      'journal',
      [1, 2, 3],
      {},
      { state: [1, 2, 3, -1, 2.9, '2', null], count: [0, 5, 100000, -4], sets: [true, 1, 'yes', false, true], dry: [61, 60, 5, 25, 24, -1, 3.7], keepNew: false, met: true, seeded: true },
      { state: 'x', count: { a: 1 }, sets: null, dry: 7, keepNew: 0, met: 1, seeded: 'true' },
      { state: new Array(40).fill(2), count: new Array(40).fill(3), sets: new Array(10).fill(true), dry: new Array(9).fill(9) },
      { state: [0, 1, 2, 1, 0, 2], count: [0, 0, 0, 7, 9, 1], met: true },
    ];
    const dumpState = (c) => ({ state: c.state, count: c.count, sets: c.sets, dry: c.dry, keepNew: c.keepNew, met: c.met, seeded: c.seeded });

    // 진행 예시: 칸 상태와 가방
    const mid = emptyState().state;
    [0, 1, 2, 4, 12, 20, 21, 32, 33].forEach(i => { mid[i] = 2; });
    [3, 5, 13, 23, 34].forEach(i => { mid[i] = 1; });
    const river = emptyState().state;
    [0, 1, 2, 3].forEach(i => { river[i] = 2; });
    const fish = emptyState().state;
    for (let i = 0; i < 12; i++) fish[i] = 2;
    const found = emptyState().state.map(() => 1);
    const states = [emptyState().state, mid, river, fish, found, full.state];
    const bagA = new Array(ENTRY_COUNT).fill(0);
    [3, 5, 13, 0, 35].forEach(i => { bagA[i] = 2; });
    const bagB = new Array(ENTRY_COUNT).fill(1);
    const bags = [new Array(ENTRY_COUNT).fill(0), bagA, bagB];

    return {
      spots: {
        keeperName: KEEPER_NAME, museumLabel: MUSEUM_LABEL, museumTile: MUSEUM_TILE,
        keeper: KEEPER_SPOT, visit: VISIT_SPOT, talkReach: TALK_REACH,
      },
      keeperLook: [KEEPER_LOOK.bodyStyle, KEEPER_LOOK.hat, KEEPER_LOOK.facePart, KEEPER_LOOK.backPart, KEEPER_LOOK.scarfStyle],
      catNames: CAT_NAMES,
      catRange: CAT_RANGE,
      catSets: CAT_SETS,
      entries: ENTRIES.map((e, i) => ({
        name: e.name, cat: e.cat, rarity: e.rarity, price: e.price, place: e.place, hint: e.hint,
        grade: gradeName(i), index: entryIndex(e.name),
        donateLine: donateLine(i), donateToast: donateToast(i), counts: [countText(i, 1), countText(i, 12)],
      })),
      unknownIndex: [entryIndex('솔방울'), entryIndex(''), entryIndex('없는 물건')],
      totalPrice: ENTRIES.reduce((s, e) => s + e.price, 0),
      sets: SETS.map((s, i) => ({
        name: s.name, from: s.from, count: s.count, bells: s.bells, gain: s.gain, trophy: s.trophy, gift: s.gift,
        reward: setRewardText(i), toast: setToast(i), diary: setDiary(i), line: setLine(i),
      })),
      giftNames: GIFT_NAMES,
      giftKinds: GIFT_KINDS,
      fullSet: FULL_SET,
      flagSets: FLAG_SETS,
      mercyLimit: MERCY_LIMIT,
      groups: [0, 1, 2, 3, 4, 5, 6].map(groupRange),
      groupOf: [[0, 1, 2].map(fishGroup), [0, 1, 2, 3].map(cropGroup)],
      mercy,
      after,
      normalized: samples.map(s => dumpState(normalize(s))),
      progress: states.map(st => ({
        found: foundCount(st), donated: donatedCount(st), ready: setsReady(st, new Array(SET_COUNT).fill(false)),
        readyAfter: setsReady(st, [true, false, false, true, false, false, false, false]),
        setProgress: SETS.map((_, i) => setProgress(st, i)),
        flags: flagsLit(st), complete: isComplete(st), hint: hintPlace(st), countLine: countLine(st),
        cats: [0, 1, 2, 3].map(c => catProgress(c, st)),
        bags: bags.map(bag => ({
          donatable: donatable(st, bag),
          needed: [0, 1, 2, 3, 4, 5, 6].map(g => neededMask(g, st, bag)),
          teaser: teaserLine(st, donatable(st, bag).length),
          lines: [
            keeperLine(st, donatable(st, bag).length, false, false), keeperLine(st, donatable(st, bag).length, true, false),
            keeperLine(st, donatable(st, bag).length, true, true),
          ],
        })),
      })),
      keep: [[0, true], [1, true], [2, true], [0, false], [1, false], [2, false]].map(([s, k]) => keepOnSell(s, k)),
      messages: [
        MSG_NEED_REGION, MSG_VISIT, MSG_NOTHING, MSG_NOT_IN_BAG, MSG_ALREADY, HINT_KEEPER, WINTER_NOTE,
        LINE_FIRST, LINE_WINTER, LINE_COMPLETE, LINE_AFTER,
      ],
      texts: [
        ...[1, 3, 15, 36].map(discoveryNote), ...[0, 1, 2, 14].map(seedToast), ...[1, 3, 12].map(donateAllToast),
        ...[1, 3].map(donateAllLabel), ...[0, 1, 4].map(keptNote),
        gainText([0, 0, 0, 0, 0, 0, 0]), gainText([1, -2, 3, 0, 0, 4, -5]),
      ],
      finals: ['붕어', '참돔', '황금송어', '물고기 전관', '', 'abc'].map(hasFinal),
      ui: UI_KEYS.map(k => UI[k]),
    };
  }

  const api = {
    KEEPER_NAME, MUSEUM_LABEL, MUSEUM_TILE, KEEPER_SPOT, VISIT_SPOT, TALK_REACH, KEEPER_LOOK,
    ENTRY_COUNT, CAT_NAMES, CAT_RANGE, CAT_SETS, ENTRIES, entryIndex, gradeName,
    SET_COUNT, SETS, GIFT_NAMES, GIFT_KINDS, FULL_SET, FLAG_SETS,
    GROUP_COUNT, FISH_MERCY, CROP_MERCY, MERCY_LIMIT, groupRange, fishGroup, cropGroup,
    neededMask, pickWithMercy, afterCatch,
    COUNT_MAX, emptyState, normalize, foundCount, donatedCount, donatable, setFilled, setsReady, setProgress,
    flagsLit, isComplete, keepOnSell,
    hasFinal, gainText, setRewardText, setToast, setDiary, setLine, donateLine, hintPlace, keeperLine,
    LINE_FIRST, LINE_WINTER, LINE_COMPLETE, LINE_AFTER,
    MSG_NEED_REGION, MSG_VISIT, MSG_NOTHING, MSG_NOT_IN_BAG, MSG_ALREADY, HINT_KEEPER, WINTER_NOTE,
    discoveryNote, seedToast, donateToast, donateAllToast, countLine, countText, catProgress, teaserLine,
    donateAllLabel, keptNote, UI,
    parityDump,
  };

  root.LeafCollection = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
