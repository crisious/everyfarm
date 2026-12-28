/* 나뭇잎 섬 동쪽 농장 퀘스트 - 규칙과 표 (웹 버전)
 *
 * 동쪽 농장에서 직접 놀면서 푸는 퀘스트 세 가지를 한곳에 모았다.
 * 1. 농장 일꾼 이야기: 농장지기가 차례로 내는 8장짜리 이야기 퀘스트.
 *    수확·물주기·나비 채집·과일 따기·납품을 한 번씩 익히게 된다.
 * 2. 납품 주문: 이야기 3장을 마치면 열리는 반복 주문. 가방의 작물을 상점보다 비싸게 넘긴다.
 * 3. 농부 등급: 퀘스트와 주문으로 쌓은 "농장 평판"이 오르면 농장 일이 조금씩 유리해진다.
 *
 * 여기에는 계산과 문구만 있고 화면·입력·저장은 game.js 가 맡는다.
 * 데스크톱 버전의 src/farm_quest.rs 와 반드시 같은 값을 내야 한다.
 * (tools/balance_check.mjs 가 데스크톱의 --farm-dump 출력과 parityDump() 를 비교한다.)
 */
(function (root) {
  'use strict';
  /** 벨 액수는 어디서나 세 자리마다 쉼표를 찍는다 (윗줄의 벨 표시와 같은 모양) */
  function fmtBell(n) { return String(Math.trunc(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  const B = (typeof module !== 'undefined' && module.exports && typeof require === 'function')
    ? require('./balance.js')
    : root.LeafBalance;

  // ---- 농장지기와 게시판의 자리 (타일 좌표) ----
  const KEEPER_NAME = '농장지기 보리';
  /** 농장지기가 서 있는 자리: 농장 헛간 바로 옆, 길 동쪽 */
  const KEEPER_SPOT = [57.8, 20.6];
  /** 의뢰 게시판이 서 있는 자리 (기둥 밑동) */
  const BOARD_SPOT = [59.7, 20.6];
  /** 퀘스트 창의 '동쪽 농장으로 이동'을 누르면 서는 자리 (농장지기 앞 길 위) */
  const VISIT_SPOT = [56.5, 21.35];
  /** 농장지기·게시판에 말을 걸 수 있는 거리 (픽셀) */
  const TALK_REACH = 76;
  /** 농장지기의 모습: 밀짚모자 차림에 배낭, 레몬색 목도리, 발그레한 볼 (캐릭터 파츠 번호) */
  const KEEPER_LOOK = { bodyStyle: 1, hat: 0, facePart: 3, backPart: 3, scarfStyle: 4 };

  // ---- 퀘스트 목표의 종류 ----
  const KIND = { HARVEST_ANY: 0, HARVEST_EACH: 1, HARVEST_FINE: 2, WATER: 3, BUG: 4, FRUIT: 5, DELIVER: 6 };
  /** 진행을 올려 주는 일: 수확(작물·품질·개수), 마른 꽃 살리기, 나비 잡기, 열매 떨어뜨리기 */
  const EVENT = { HARVEST: 0, WATER: 1, BUG: 2, FRUIT: 3 };
  const QUALITY_LABEL = ['', '상급 이상 ', '특상 '];

  // ---- 1. 농장 일꾼 이야기 (차례대로 진행) ----
  // count = 목표 개수, need = 납품할 작물별 개수 [밀, 당근, 딸기, 호박], minQ = 필요한 최소 품질 (0 보통, 1 상급, 2 특상)
  // gain = 보상 능력치 [체력, 지성, 감성, 매력, 사교, 기품, 스트레스], rep = 농장 평판
  const CHAPTERS = [
    {
      title: '첫 수확 돕기',
      story: '어서 와! 난 이 농장을 돌보는 보리야. 일손이 모자라 걱정이었는데 잘 됐다. 다 자란 작물을 아무거나 6개만 거둬 줄래?',
      kind: KIND.HARVEST_ANY, count: 6, need: [0, 0, 0, 0], minQ: 0,
      bells: 150, gain: [2, 0, 0, 0, 0, 0, 0], rep: 10, trophy: null,
    },
    {
      title: '네 가지 밭 둘러보기',
      story: '밭마다 자라는 작물이 달라. 북서쪽은 밀, 북동쪽은 당근, 남서쪽은 딸기, 남동쪽은 호박이야. 네 가지를 2개씩 거둬 보자.',
      kind: KIND.HARVEST_EACH, count: 2, need: [0, 0, 0, 0], minQ: 0,
      bells: 220, gain: [0, 2, 0, 0, 0, 0, 0], rep: 15, trophy: null,
    },
    {
      title: '목마른 농장 꽃',
      story: '길가의 꽃들이 시들시들해. 물뿌리개로 농장의 마른 꽃 4송이에 물을 줘. 꽃은 시간이 지나면 다시 마르니까 또 줘도 돼.',
      kind: KIND.WATER, count: 4, need: [0, 0, 0, 0], minQ: 0,
      bells: 180, gain: [0, 0, 2, 0, 0, 0, -6], rep: 15, trophy: null,
    },
    {
      title: '밭을 맴도는 나비',
      story: '밭 위를 맴도는 나비 보이지? 잠자리채로 농장 나비 2마리만 잡아 줘. 살금살금 다가가는 게 요령이야.',
      kind: KIND.BUG, count: 2, need: [0, 0, 0, 0], minQ: 0,
      bells: 260, gain: [0, 0, 3, 0, 0, 0, 0], rep: 20, trophy: null,
    },
    {
      title: '과수원 흔들기',
      story: '농장 가장자리에 과일나무가 있어. 흔들어서 열매 6개를 떨어뜨려 줘. 체력이 좋으면 덤으로 더 떨어진대.',
      kind: KIND.FRUIT, count: 6, need: [0, 0, 0, 0], minQ: 0,
      bells: 240, gain: [3, 0, 0, 0, 0, 0, 0], rep: 20, trophy: null,
    },
    {
      title: '상급 작물 도전',
      story: '이제 솜씨를 볼 차례야. 상급 이상 작물을 3개 거둬 보자. 지성을 키울수록 좋은 작물이 잘 나와.',
      kind: KIND.HARVEST_FINE, count: 3, need: [0, 0, 0, 0], minQ: 1,
      bells: 320, gain: [0, 3, 0, 0, 0, 0, 0], rep: 25, trophy: null,
    },
    {
      title: '풍년 잔치 납품',
      story: '마을 잔치에 보낼 작물이 필요해. 밀·당근·딸기·호박을 3개씩 가방에 담아 가져다줘. 품질은 상관없어.',
      kind: KIND.DELIVER, count: 0, need: [3, 3, 3, 3], minQ: 0,
      bells: 600, gain: [0, 0, 0, 0, 3, 2, 0], rep: 30, trophy: '풍년 잔치 일등 공신',
    },
    {
      title: '명예 농부의 큰 수확',
      story: '마지막 부탁이야. 농장을 한 바퀴 돌며 작물 30개를 거둬 줘. 해내면 넌 우리 농장의 명예 농부야!',
      kind: KIND.HARVEST_ANY, count: 30, need: [0, 0, 0, 0], minQ: 0,
      bells: 800, gain: [3, 3, 0, 0, 0, 0, -10], rep: 40, trophy: '동쪽 농장 명예 농부',
    },
  ];

  // ---- 2. 납품 주문 (표의 순서대로 되풀이) ----
  /** 이야기를 이만큼 마치면 납품 주문 게시판이 열린다. */
  const ORDER_UNLOCK_CHAPTER = 3;
  const ORDERS = [
    { title: '마을 빵집의 밀 주문', need: [6, 0, 0, 0], minQ: 0 },
    { title: '토끼 식당의 당근 주문', need: [0, 6, 0, 0], minQ: 0 },
    { title: '카페의 딸기 디저트', need: [0, 0, 5, 0], minQ: 0 },
    { title: '수확제 호박 장식', need: [0, 0, 0, 5], minQ: 0 },
    { title: '샐러드 가게 모둠 주문', need: [3, 3, 2, 0], minQ: 0 },
    { title: '상급 딸기 선물 세트', need: [0, 0, 2, 0], minQ: 1 },
    { title: '호박 당근 수프 큰 주문', need: [0, 4, 0, 4], minQ: 0 },
    { title: '섬 장터 모둠 상자', need: [3, 3, 3, 3], minQ: 0 },
  ];
  /** 주문 보상 = 작물 기준가 합계 x 이 배율 (상점에 그냥 파는 것보다 이득) */
  const ORDER_PREMIUM = 1.5;
  const ORDER_REP = 12;
  const ORDER_GAIN = [0, 0, 0, 0, 1, 0, -2];
  /** 주문 하나를 납품하면 이 시간(초) 뒤에 다음 주문이 붙는다. */
  const ORDER_COOLDOWN_SECS = 60;
  /** 주문을 이만큼 납품하면 트로피를 받는다. */
  const ORDER_TROPHY_AT = 10;
  const ORDER_TROPHY = '믿음직한 납품 농부';

  // ---- 3. 농부 등급 (농장 평판) ----
  const RANK_NAMES = ['새내기 일꾼', '견습 농부', '숙련 농부', '으뜸 농부', '전설의 농부'];
  const RANK_REP = [0, 40, 100, 200, 340];
  /** 등급마다 "한 번에 2개 수확" 확률에 더해지는 값 */
  const RANK_DOUBLE_BONUS = [0, 0.03, 0.06, 0.09, 0.12];
  /** 등급마다 납품 주문 보상에 붙는 덤 */
  const RANK_ORDER_BONUS = [0, 0.05, 0.10, 0.15, 0.20];
  const TOP_RANK_TROPHY = '동쪽 농장 전설의 농부';

  function rankFor(rep) {
    let r = 0;
    for (let i = 0; i < RANK_REP.length; i++) if (rep >= RANK_REP[i]) r = i;
    return r;
  }
  /** 다음 등급이 되는 평판 (이미 최고 등급이면 null). */
  function nextRankAt(rep) {
    const r = rankFor(rep);
    return r + 1 < RANK_REP.length ? RANK_REP[r + 1] : null;
  }
  /** 한 번에 두 개를 수확할 확률: 체력·컨디션으로 정해진 값에 농부 등급 덤을 더한다 (최대 90%). */
  function doubleHarvestChance(stamina, stress, rank) {
    return Math.min(0.9, B.doubleHarvestChance(stamina, stress) + RANK_DOUBLE_BONUS[Math.min(RANK_DOUBLE_BONUS.length - 1, rank)]);
  }
  function perkText(rank) {
    const r = Math.min(RANK_NAMES.length - 1, rank);
    if (r === 0) return '등급이 오르면 2개 수확 확률과 납품 보상이 늘어나요';
    return `2개 수확 확률 +${B.roundI(RANK_DOUBLE_BONUS[r] * 100)}%p · 납품 보상 +${B.roundI(RANK_ORDER_BONUS[r] * 100)}%`;
  }

  // ---- 주문 ----
  /** 지금까지 납품한 횟수로 다음 주문이 정해진다. */
  function orderIndex(ordersDone) { return ordersDone % ORDERS.length; }
  /** 주문에 드는 작물의 기준가 합계 (품질 조건이 있으면 그 품질의 가격으로 센다). */
  function orderBaseValue(orderIdx) {
    const o = ORDERS[orderIdx % ORDERS.length];
    let total = 0;
    for (let c = 0; c < 4; c++) total += o.need[c] * B.cropPrice(c, o.minQ);
    return total;
  }
  function orderBells(orderIdx, rank) {
    const bonus = RANK_ORDER_BONUS[Math.min(RANK_ORDER_BONUS.length - 1, rank)];
    return B.round10(orderBaseValue(orderIdx) * ORDER_PREMIUM * (1 + bonus));
  }

  // ---- 목표와 진행 ----
  /** 칸별 목표 개수. 종류별 수확·납품은 작물 4칸을, 나머지는 첫 칸만 쓴다. */
  function targets(def) {
    if (def.kind === KIND.HARVEST_EACH) return [def.count, def.count, def.count, def.count];
    if (def.kind === KIND.DELIVER) return def.need.slice();
    return [def.count, 0, 0, 0];
  }
  function targetTotal(def) {
    const t = targets(def);
    return t[0] + t[1] + t[2] + t[3];
  }
  /** 일 하나를 반영한 새 진행 값을 돌려준다 (목표를 넘겨 쌓이지는 않는다). ev = { type, crop, quality, units } */
  function applyEvent(def, prog, ev) {
    const out = [prog[0] || 0, prog[1] || 0, prog[2] || 0, prog[3] || 0];
    const t = targets(def);
    const units = Math.max(0, Math.floor(ev.units || 0));
    let slot = -1;
    if (ev.type === EVENT.HARVEST) {
      if (def.kind === KIND.HARVEST_ANY) slot = 0;
      else if (def.kind === KIND.HARVEST_EACH) slot = Math.min(3, Math.max(0, ev.crop | 0));
      else if (def.kind === KIND.HARVEST_FINE && (ev.quality | 0) >= def.minQ) slot = 0;
    } else if (ev.type === EVENT.WATER && def.kind === KIND.WATER) slot = 0;
    else if (ev.type === EVENT.BUG && def.kind === KIND.BUG) slot = 0;
    else if (ev.type === EVENT.FRUIT && def.kind === KIND.FRUIT) slot = 0;
    if (slot >= 0) out[slot] = Math.min(t[slot], out[slot] + units);
    return out;
  }
  function progressTotal(def, prog) {
    const t = targets(def);
    let total = 0;
    for (let i = 0; i < 4; i++) total += Math.min(t[i], prog[i] || 0);
    return total;
  }
  /** 납품이 아닌 목표를 다 채웠는가 */
  function isComplete(def, prog) {
    if (def.kind === KIND.DELIVER) return false;
    const t = targets(def);
    for (let i = 0; i < 4; i++) if ((prog[i] || 0) < t[i]) return false;
    return true;
  }

  // ---- 납품: 가방의 작물 세기 ----
  // counts[c][q] = 가방에 든 c 번 작물 중 품질 q 의 개수
  function emptyBag() { return [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]; }
  /** 납품에 쓸 수 있는 작물 수 (조건 품질 이상만) */
  function available(minQ, counts) {
    const out = [0, 0, 0, 0];
    for (let c = 0; c < 4; c++) for (let q = minQ; q < 3; q++) out[c] += counts[c][q];
    return out;
  }
  function deliverProgress(need, minQ, counts) {
    const have = available(minQ, counts);
    return [0, 1, 2, 3].map(c => Math.min(need[c], have[c]));
  }
  /**
   * 가방에서 꺼낼 작물 [작물][품질]. 값싼 품질부터 꺼내서 좋은 작물은 남긴다.
   * 하나라도 모자라면 null.
   */
  function deliverPlan(need, minQ, counts) {
    const take = emptyBag();
    for (let c = 0; c < 4; c++) {
      let left = need[c];
      for (let q = minQ; q < 3 && left > 0; q++) {
        const n = Math.min(left, counts[c][q]);
        take[c][q] = n;
        left -= n;
      }
      if (left > 0) return null;
    }
    return take;
  }

  // ---- 문구 ----
  /** [체력, 지성, 감성, 매력, 사교, 기품, 스트레스] 변화량을 "체력+2 스트레스-6" 처럼 적는다. */
  function gainText(g) {
    const names = ['체력', '지성', '감성', '매력', '사교', '기품', '스트레스'];
    const parts = [];
    for (let i = 0; i < 7; i++) {
      if (g[i] > 0) parts.push(`${names[i]}+${g[i]}`);
      else if (g[i] < 0) parts.push(`${names[i]}${g[i]}`);
    }
    return parts.join(' ');
  }
  /** "황금 밀 3개 · 신선 당근 3개" */
  function needText(need, minQ) {
    const parts = [];
    for (let c = 0; c < 4; c++) if (need[c] > 0) parts.push(`${QUALITY_LABEL[minQ]}${B.CROPS[c].name} ${need[c]}개`);
    return parts.join(' · ');
  }
  function objectiveText(def) {
    switch (def.kind) {
      case KIND.HARVEST_ANY: return `밭에서 작물 아무거나 ${def.count}개 수확하기`;
      case KIND.HARVEST_EACH: return `밀·당근·딸기·호박을 ${def.count}개씩 수확하기`;
      case KIND.HARVEST_FINE: return `${QUALITY_LABEL[def.minQ]}작물 ${def.count}개 수확하기`;
      case KIND.WATER: return `농장의 마른 꽃 ${def.count}송이에 물 주기 (4번 물뿌리개)`;
      case KIND.BUG: return `농장 나비 ${def.count}마리 잡기 (3번 잠자리채)`;
      case KIND.FRUIT: return `농장 과일나무를 흔들어 열매 ${def.count}개 떨어뜨리기`;
      default: return `농장지기에게 ${needText(def.need, def.minQ)} 가져다주기`;
    }
  }
  /** 작물별 진행을 "밀 2/2 · 당근 1/2" 처럼 적는다 (작물 칸을 쓰는 목표만, 아니면 빈 글). */
  function partsText(def, filled) {
    if (def.kind !== KIND.HARVEST_EACH && def.kind !== KIND.DELIVER) return '';
    const short = ['밀', '당근', '딸기', '호박'];
    const t = targets(def);
    const parts = [];
    for (let c = 0; c < 4; c++) if (t[c] > 0) parts.push(`${short[c]} ${Math.min(t[c], filled[c] || 0)}/${t[c]}`);
    return parts.join(' · ');
  }
  function rewardText(bells, gain, rep, trophy) {
    const parts = [`+${fmtBell(bells)}벨`];
    const g = gainText(gain);
    if (g) parts.push(g);
    parts.push(`농장 평판 +${rep}`);
    if (trophy) parts.push(`트로피 '${trophy}'`);
    return parts.join(' · ');
  }
  function chapterReward(def) { return rewardText(def.bells, def.gain, def.rep, def.trophy); }
  function orderReward(orderIdx, rank) { return rewardText(orderBells(orderIdx, rank), ORDER_GAIN, ORDER_REP, null); }

  /**
   * 화면에 띄울 한 줄 요약. counts = 가방의 작물, orderWait = 다음 주문까지 남은 초.
   * 이야기가 남아 있으면 이야기를, 다 마쳤으면 납품 주문을 알려 준다.
   */
  function trackerLine(chapter, prog, ordersDone, counts, orderWait) {
    if (chapter < CHAPTERS.length) {
      const def = CHAPTERS[chapter];
      const total = targetTotal(def);
      let cur, done;
      if (def.kind === KIND.DELIVER) {
        const filled = deliverProgress(def.need, def.minQ, counts);
        cur = filled[0] + filled[1] + filled[2] + filled[3];
        done = cur >= total;
      } else {
        cur = progressTotal(def, prog);
        done = isComplete(def, prog);
      }
      const head = `농장 퀘스트 ${chapter + 1}/${CHAPTERS.length} · ${def.title} ${cur}/${total}`;
      if (!done) return head;
      return def.kind === KIND.DELIVER ? `${head} · 농장지기에게 납품할 수 있어요!` : `${head} · 달성! 농장지기에게 보상을 받으세요`;
    }
    if (orderWait > 0) return `납품 주문 · 다음 주문까지 ${Math.ceil(orderWait)}초`;
    const idx = orderIndex(ordersDone);
    const o = ORDERS[idx];
    const filled = deliverProgress(o.need, o.minQ, counts);
    const cur = filled[0] + filled[1] + filled[2] + filled[3];
    const total = o.need[0] + o.need[1] + o.need[2] + o.need[3];
    const head = `납품 주문 · ${o.title} ${cur}/${total}`;
    return cur >= total ? `${head} · 납품할 수 있어요!` : head;
  }

  // ---- 진행 안내 ----
  const MSG_NEED_REGION = '보상과 납품은 동쪽 농장에서 할 수 있어요! 퀘스트 창의 "동쪽 농장으로 이동"을 눌러 보세요.';
  const MSG_NOT_DONE = '아직 목표를 다 채우지 못했어요. 조금만 더 힘내요!';
  const MSG_ORDER_LOCKED = `납품 주문은 농장 이야기 ${ORDER_UNLOCK_CHAPTER}장을 마치면 열려요.`;
  const MSG_STORY_DONE = "농장 일꾼 이야기를 모두 마쳤어요! 이제 납품 주문으로 평판을 쌓아 '전설의 농부'에 도전해 보세요.";
  const MSG_DELIVER_READY = ' · 납품할 작물이 다 모였어요! 농장지기에게 가져가세요';
  const WINTER_BUG_NOTE = '겨울에는 나비가 쉬어요. 축제 창에서 계절을 바꾸면 다시 나타나요.';
  const MSG_VISIT = '동쪽 농장의 농장지기 앞으로 이동했어요!';
  const HINT_KEEPER = `${KEEPER_NAME} (Space/E) · 퀘스트와 납품 주문 보기`;
  const HINT_BOARD = '의뢰 게시판 (Space/E) · 납품 주문 보기';
  const ORDER_THANKS = '주문한 작물 잘 받았어! 다음 주문도 곧 붙여 둘게.';

  /** 일을 한 뒤 안내 끝에 붙일 말. 진행이 그대로면 빈 글. */
  function progressNote(def, before, after) {
    const b = progressTotal(def, before), a = progressTotal(def, after);
    if (a === b) return '';
    if (isComplete(def, after)) return ' · 퀘스트 달성! 농장지기에게 보상을 받으세요';
    return ` · 퀘스트 ${a}/${targetTotal(def)}`;
  }
  /** 방금 얻은 작물로 납품할 것이 다 모였으면 알려 준다 (그 전부터 모여 있었으면 빈 글). */
  function deliverNote(need, minQ, countsBefore, countsAfter) {
    if (deliverPlan(need, minQ, countsBefore)) return '';
    return deliverPlan(need, minQ, countsAfter) ? MSG_DELIVER_READY : '';
  }
  /** 납품할 작물별로 가방에 모인 정도: "밀 3/6 · 당근 0/3" */
  function needPartsText(need, minQ, counts) {
    const short = ['밀', '당근', '딸기', '호박'];
    const filled = deliverProgress(need, minQ, counts);
    const parts = [];
    for (let c = 0; c < 4; c++) if (need[c] > 0) parts.push(`${short[c]} ${filled[c]}/${need[c]}`);
    return parts.join(' · ');
  }
  function shortageText(need, minQ, counts) {
    return `납품할 작물이 모자라요! (${QUALITY_LABEL[minQ]}${needPartsText(need, minQ, counts)})`;
  }
  function orderWaitText(secs) { return `다음 주문은 ${Math.ceil(secs)}초 뒤에 게시판에 붙어요.`; }
  function rankUpNote(rank) { return ` · 농부 등급 '${RANK_NAMES[Math.min(RANK_NAMES.length - 1, rank)]}' 달성!`; }
  /** 평판 한 줄: "농장 평판 55 · 다음 등급 '숙련 농부'까지 45" */
  function rankLine(rep) {
    const next = nextRankAt(rep);
    if (next === null) return `농장 평판 ${rep} · 최고 등급이에요!`;
    return `농장 평판 ${rep} · 다음 등급 '${RANK_NAMES[rankFor(rep) + 1]}'까지 ${next - rep}`;
  }
  /** 지금 등급 안에서 다음 등급까지 얼마나 왔는지 (0.0 ~ 1.0) */
  function rankProgress(rep) {
    const next = nextRankAt(rep);
    if (next === null) return 1;
    const lo = RANK_REP[rankFor(rep)];
    return (rep - lo) / (next - lo);
  }
  function claimToast(def, rankUp) {
    return `퀘스트 '${def.title}' 완료! ${chapterReward(def)}${rankUp >= 0 ? rankUpNote(rankUp) : ''}`;
  }
  function orderToast(orderIdx, rank, rankUp) {
    return `'${ORDERS[orderIdx % ORDERS.length].title}' 납품 완료! ${orderReward(orderIdx, rank)}${rankUp >= 0 ? rankUpNote(rankUp) : ''}`;
  }
  function chapterDiary(def) { return `농장 퀘스트 '${def.title}'을(를) 마쳤어요! (+${fmtBell(def.bells)}벨 · 농장 평판 +${def.rep})`; }
  function rankDiary(rank) { return `동쪽 농장에서 농부 등급 '${RANK_NAMES[Math.min(RANK_NAMES.length - 1, rank)]}'이(가) 되었어요! (${perkText(rank)})`; }
  function orderTrophyDiary() { return `납품 주문을 ${ORDER_TROPHY_AT}번 해내 '${ORDER_TROPHY}' 트로피를 받았어요!`; }
  /** 보상을 건넨 농장지기의 한마디. chapterAfter = 이제부터 할 이야기 번호 */
  function thanksLine(chapterAfter) {
    if (chapterAfter >= CHAPTERS.length) return '정말 고마워! 넌 이제 우리 농장의 명예 농부야!';
    const title = CHAPTERS[chapterAfter].title;
    return `고마워! 다음 부탁은 '${title}'${iya(title)}.`;
  }
  /** 말끝 고르기: 마지막 글자에 받침이 있으면 '이야', 없으면 '야' ("'꽃'이야" / "'나비'야") */
  function iya(word) {
    const code = word.charCodeAt(word.length - 1);
    const hasFinal = code >= 0xAC00 && code <= 0xD7A3 && (code - 0xAC00) % 28 !== 0;
    return hasFinal ? '이야' : '야';
  }
  /** 동쪽 농장에 도착했을 때 덧붙이는 안내 */
  function arriveNote(chapter) {
    return chapter < CHAPTERS.length
      ? ` ${KEEPER_NAME}가 도움을 기다려요! Q 키로 퀘스트를 확인해 보세요.`
      : ' Q 키로 납품 주문을 확인해 보세요.';
  }

  /** 농장지기에게 말을 걸었을 때의 한마디. ready = 지금 받을 보상(또는 납품할 것)이 있는가 */
  function keeperLine(chapter, ready, met) {
    if (!met) return '어서 와! 난 이 농장을 돌보는 보리야. 농장 일을 좀 도와줄래?';
    if (chapter >= CHAPTERS.length) {
      return ready ? '주문한 작물을 가져왔구나! 고마워, 명예 농부!' : '넌 이제 우리 농장의 명예 농부야. 게시판 주문도 가끔 살펴봐 줘!';
    }
    if (ready) return '우와, 벌써 다 했네! 여기 약속한 보상이야.';
    return `'${CHAPTERS[chapter].title}' 부탁, 잊지 않았지? 천천히 해도 괜찮아!`;
  }

  // ---- 퀘스트 창과 화면 버튼에 쓰는 글 ----
  const UI = {
    title: '동쪽 농장 퀘스트',
    button: '퀘스트',
    buttonTip: '동쪽 농장의 퀘스트와 납품 주문을 확인해요 (Q 키)',
    teaserButton: '퀘스트 보기 (Q)',
    claim: '보상 받기',
    claimDeliver: '납품하고 보상 받기',
    order: '납품하기',
    visit: '동쪽 농장으로 이동',
    away: '지금은 농장 밖이에요. 보상 받기와 납품은 동쪽 농장에서 할 수 있어요.',
    storyHead: '농장 일꾼 이야기',
    ordersHead: '납품 주문 게시판',
    listHead: '이야기 목록',
    orderInfo: '가방의 작물을 상점보다 비싸게 넘겨요. 값싼 품질부터 꺼내 가니 좋은 작물은 남아요.',
    storyDone: '이야기를 모두 마쳤어요! 이제 납품 주문으로 평판을 쌓아 보세요.',
    orderWaitHead: '다음 주문을 준비하고 있어요',
    stateDone: '완료',
    stateNow: '진행 중',
    stateReady: '달성!',
    stateCanDeliver: '납품 가능',
    stateLater: '대기',
    goal: '목표',
    reward: '보상',
    boardLabel: '의뢰 게시판',
  };
  const UI_KEYS = [
    'title', 'button', 'buttonTip', 'teaserButton', 'claim', 'claimDeliver', 'order', 'visit', 'away',
    'storyHead', 'ordersHead', 'listHead', 'orderInfo', 'storyDone', 'orderWaitHead',
    'stateDone', 'stateNow', 'stateReady', 'stateCanDeliver', 'stateLater', 'goal', 'reward', 'boardLabel',
  ];
  function rankHead(rank) { return `농부 등급 · ${RANK_NAMES[Math.min(RANK_NAMES.length - 1, rank)]}`; }
  /** "3/8 완료" */
  function storyCount(chapter) { return `${Math.min(chapter, CHAPTERS.length)}/${CHAPTERS.length} 완료`; }
  function chapterHead(index) { return `${index + 1}장 · ${CHAPTERS[index].title}`; }
  function orderHead(ordersDone) { return `${ordersDone + 1}번째 주문 · ${ORDERS[orderIndex(ordersDone)].title}`; }
  function ordersDoneLine(ordersDone) {
    if (ordersDone >= ORDER_TROPHY_AT) return `지금까지 납품 ${ordersDone}번`;
    return `지금까지 납품 ${ordersDone}번 · ${ORDER_TROPHY_AT - ordersDone}번 더 하면 트로피 '${ORDER_TROPHY}'`;
  }

  // ---- 두 구현(Rust / JS) 비교용 덤프 ----
  function parityDump() {
    const bagA = [[6, 1, 0], [2, 2, 1], [0, 3, 0], [4, 0, 2]];
    const bagB = [[0, 0, 0], [9, 0, 0], [1, 1, 1], [0, 0, 5]];
    const bags = [emptyBag(), bagA, bagB];

    const chapters = CHAPTERS.map(def => {
      // 같은 순서의 일들을 차례로 넣어 보며 진행 값을 적는다.
      const events = [
        { type: EVENT.HARVEST, crop: 0, quality: 0, units: 1 },
        { type: EVENT.HARVEST, crop: 1, quality: 1, units: 2 },
        { type: EVENT.WATER, crop: 0, quality: 0, units: 1 },
        { type: EVENT.HARVEST, crop: 2, quality: 2, units: 1 },
        { type: EVENT.BUG, crop: 0, quality: 0, units: 1 },
        { type: EVENT.FRUIT, crop: 0, quality: 0, units: 4 },
        { type: EVENT.HARVEST, crop: 3, quality: 0, units: 2 },
        { type: EVENT.WATER, crop: 0, quality: 0, units: 3 },
        { type: EVENT.BUG, crop: 0, quality: 0, units: 1 },
        { type: EVENT.FRUIT, crop: 0, quality: 0, units: 3 },
        { type: EVENT.HARVEST, crop: 0, quality: 1, units: 2 },
        { type: EVENT.HARVEST, crop: 2, quality: 0, units: 2 },
        { type: EVENT.HARVEST, crop: 1, quality: 2, units: 40 },
      ];
      let prog = [0, 0, 0, 0];
      const steps = [];
      for (const ev of events) {
        prog = applyEvent(def, prog, ev);
        steps.push([prog.slice(), progressTotal(def, prog), isComplete(def, prog)]);
      }
      return {
        title: def.title,
        story: def.story,
        kind: def.kind,
        count: def.count,
        need: def.need,
        minQ: def.minQ,
        bells: def.bells,
        gain: def.gain,
        rep: def.rep,
        trophy: def.trophy,
        targets: targets(def),
        targetTotal: targetTotal(def),
        objective: objectiveText(def),
        reward: chapterReward(def),
        parts: partsText(def, [1, 5, 0, 2]),
        steps,
        deliver: bags.map(bag => ({
          progress: deliverProgress(def.need, def.minQ, bag),
          plan: deliverPlan(def.need, def.minQ, bag),
        })),
      };
    });

    const orders = ORDERS.map((o, i) => ({
      title: o.title,
      need: o.need,
      minQ: o.minQ,
      baseValue: orderBaseValue(i),
      bells: RANK_NAMES.map((_, r) => orderBells(i, r)),
      rewards: RANK_NAMES.map((_, r) => orderReward(i, r)),
      needText: needText(o.need, o.minQ),
      deliver: bags.map(bag => ({
        available: available(o.minQ, bag),
        progress: deliverProgress(o.need, o.minQ, bag),
        plan: deliverPlan(o.need, o.minQ, bag),
      })),
    }));

    const reps = [0, 1, 39, 40, 99, 100, 199, 200, 339, 340, 9999];
    const ranks = reps.map(rep => ({ rep, rank: rankFor(rep), next: nextRankAt(rep) }));

    const doubles = [];
    for (const s of [0, 25, 140, 300, 999]) {
      for (const st of [0, 30, 80]) {
        doubles.push(RANK_NAMES.map((_, r) => doubleHarvestChance(s, st, r)));
      }
    }

    const trackers = [];
    for (let ch = 0; ch <= CHAPTERS.length; ch++) {
      for (const bag of bags) {
        trackers.push(trackerLine(ch, [0, 0, 0, 0], 0, bag, 0));
        trackers.push(trackerLine(ch, [2, 2, 1, 0], 5, bag, 0));
        trackers.push(trackerLine(ch, [40, 40, 40, 40], 11, bag, 12.3));
      }
    }

    const keeper = [];
    for (const ch of [0, 3, CHAPTERS.length]) {
      for (const ready of [false, true]) {
        for (const met of [false, true]) keeper.push(keeperLine(ch, ready, met));
      }
    }

    const notes = [];
    for (const def of CHAPTERS) {
      notes.push(progressNote(def, [0, 0, 0, 0], [0, 0, 0, 0]));
      notes.push(progressNote(def, [0, 0, 0, 0], [1, 0, 0, 0]));
      notes.push(progressNote(def, [1, 2, 2, 2], targets(def)));
      notes.push(claimToast(def, -1));
      notes.push(claimToast(def, 2));
      notes.push(chapterDiary(def));
      for (const bag of bags) {
        notes.push(deliverNote(def.need, def.minQ, emptyBag(), bag));
        notes.push(deliverNote(def.need, def.minQ, bag, bag));
        notes.push(shortageText(def.need, def.minQ, bag));
      }
    }
    for (let i = 0; i < ORDERS.length; i++) {
      notes.push(orderToast(i, 0, -1));
      notes.push(orderToast(i, 4, 4));
      for (const bag of bags) notes.push(shortageText(ORDERS[i].need, ORDERS[i].minQ, bag));
    }
    for (let r = 0; r < RANK_NAMES.length; r++) { notes.push(rankUpNote(r)); notes.push(rankDiary(r)); }
    for (const secs of [0.2, 1, 59.01, 60]) notes.push(orderWaitText(secs));
    for (const ch of [0, 3, CHAPTERS.length]) notes.push(arriveNote(ch));
    for (const ch of [1, 7, CHAPTERS.length]) notes.push(thanksLine(ch));
    notes.push(orderTrophyDiary());

    const ui = UI_KEYS.map(k => UI[k]);
    for (let r = 0; r < RANK_NAMES.length; r++) ui.push(rankHead(r));
    for (const ch of [0, 3, CHAPTERS.length, CHAPTERS.length + 1]) ui.push(storyCount(ch));
    for (let i = 0; i < CHAPTERS.length; i++) ui.push(chapterHead(i));
    for (const n of [0, 7, 8, 13]) ui.push(orderHead(n));
    for (const n of [0, 9, 10, 25]) ui.push(ordersDoneLine(n));
    for (const o of ORDERS) for (const bag of bags) ui.push(needPartsText(o.need, o.minQ, bag));

    return {
      spots: { keeperName: KEEPER_NAME, keeper: KEEPER_SPOT, board: BOARD_SPOT, visit: VISIT_SPOT, talkReach: TALK_REACH },
      keeperLook: [KEEPER_LOOK.bodyStyle, KEEPER_LOOK.hat, KEEPER_LOOK.facePart, KEEPER_LOOK.backPart, KEEPER_LOOK.scarfStyle],
      messages: [
        MSG_NEED_REGION, MSG_NOT_DONE, MSG_ORDER_LOCKED, MSG_STORY_DONE, MSG_DELIVER_READY, WINTER_BUG_NOTE,
        MSG_VISIT, HINT_KEEPER, HINT_BOARD, ORDER_THANKS,
      ],
      notes,
      ui,
      rankLines: reps.map(rep => [rankLine(rep), rankProgress(rep)]),
      chapters,
      orders,
      orderRules: {
        unlockChapter: ORDER_UNLOCK_CHAPTER,
        premium: ORDER_PREMIUM,
        rep: ORDER_REP,
        gain: ORDER_GAIN,
        cooldown: ORDER_COOLDOWN_SECS,
        trophyAt: ORDER_TROPHY_AT,
        trophy: ORDER_TROPHY,
        index: [0, 1, 7, 8, 9, 100].map(orderIndex),
      },
      rankTable: {
        names: RANK_NAMES,
        rep: RANK_REP,
        doubleBonus: RANK_DOUBLE_BONUS,
        orderBonus: RANK_ORDER_BONUS,
        topTrophy: TOP_RANK_TROPHY,
        perks: RANK_NAMES.map((_, r) => perkText(r)),
      },
      ranks,
      doubles,
      trackers,
      keeper,
      gainTexts: [gainText([0, 0, 0, 0, 0, 0, 0]), gainText([1, -2, 3, 0, 0, 4, -5])],
    };
  }

  const api = {
    KEEPER_NAME, KEEPER_SPOT, BOARD_SPOT, VISIT_SPOT, TALK_REACH, KEEPER_LOOK,
    KIND, EVENT, QUALITY_LABEL,
    MSG_NEED_REGION, MSG_NOT_DONE, MSG_ORDER_LOCKED, MSG_STORY_DONE, MSG_DELIVER_READY, WINTER_BUG_NOTE,
    MSG_VISIT, HINT_KEEPER, HINT_BOARD, ORDER_THANKS, orderTrophyDiary, thanksLine,
    UI, rankHead, storyCount, chapterHead, orderHead, ordersDoneLine, needPartsText,
    progressNote, deliverNote, shortageText, orderWaitText, rankUpNote, rankLine, rankProgress,
    claimToast, orderToast, chapterDiary, rankDiary, arriveNote,
    CHAPTERS, ORDER_UNLOCK_CHAPTER, ORDERS, ORDER_PREMIUM, ORDER_REP, ORDER_GAIN, ORDER_COOLDOWN_SECS,
    ORDER_TROPHY_AT, ORDER_TROPHY,
    RANK_NAMES, RANK_REP, RANK_DOUBLE_BONUS, RANK_ORDER_BONUS, TOP_RANK_TROPHY,
    rankFor, nextRankAt, doubleHarvestChance, perkText,
    orderIndex, orderBaseValue, orderBells,
    targets, targetTotal, applyEvent, progressTotal, isComplete,
    emptyBag, available, deliverProgress, deliverPlan,
    gainText, needText, objectiveText, partsText, rewardText, chapterReward, orderReward,
    trackerLine, keeperLine,
    parityDump,
  };

  root.LeafFarmQuest = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
