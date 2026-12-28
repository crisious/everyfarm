/* 나뭇잎 섬 계절 축제 한마당 - 규칙과 표 (웹 버전)
 *
 * 계절 축제를 '육성'과 '동쪽 농장 퀘스트'에 이어 주는 놀이 세 가지를 한곳에 모았다.
 * 1. 축제 도장판: 계절마다 준비 미션 5개. 섬 활동, 육성(스케줄·콘테스트·투기장), 농장(수확·퀘스트·작물 건네기)을
 *    하면 도장이 찍히고, 도장 하나마다 작은 보상을 받는다.
 * 2. 축제 무대: 도장을 3개 이상 모으면 광장 옆 무대에 오른다. 점수는 육성으로 키운 능력치와 컨디션,
 *    모은 도장 수(축제 열기), 농부 등급, 축제 등급으로 정해지고 점수에 따라 메달과 보상을 받는다.
 * 3. 축제 등급: 도장과 무대로 쌓은 "축제 명성"이 오르면 무대 점수와 도장 보상이 조금씩 늘어난다.
 *
 * 여기에는 계산과 문구만 있고 화면·입력·저장은 game.js 가 맡는다.
 * 데스크톱 버전의 src/festival.rs 와 반드시 같은 값을 내야 한다.
 * (tools/balance_check.mjs 가 데스크톱의 --festival-dump 출력과 parityDump() 를 비교한다.)
 */
(function (root) {
  'use strict';
  /** 벨 액수는 어디서나 세 자리마다 쉼표를 찍는다 (윗줄의 벨 표시와 같은 모양) */
  function fmtBell(n) { return String(Math.trunc(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  const B = (typeof module !== 'undefined' && module.exports && typeof require === 'function')
    ? require('./balance.js')
    : root.LeafBalance;

  // ---- 축제 무대와 축제지기의 자리 (타일 좌표) ----
  const HOST_NAME = '축제지기 라온';
  /** 축제 무대 바닥의 한가운데: 본섬 광장 바로 서쪽 잔디밭 */
  const STAGE_SPOT = [27.05, 25.9];
  /** 축제지기가 서 있는 자리: 무대 위 오른쪽 */
  const HOST_SPOT = [27.72, 26.02];
  /** 무대에 오른 플레이어가 서는 자리: 무대 위 왼쪽 */
  const PERFORM_SPOT = [26.62, 26.06];
  /** 축제 창의 '축제 광장으로 이동'을 누르면 서는 자리 (무대 앞 길 위) */
  const VISIT_SPOT = [27.1, 27.02];
  /** 무대 바닥의 절반 크기 [가로, 세로] (타일) */
  const STAGE_HALF = [1.05, 0.45];
  /** 축제지기에게 말을 걸 수 있는 거리 (픽셀) */
  const TALK_REACH = 76;
  /** 축제지기의 모습: 꽃 왕관에 금테 안경, 꽃잎 오라, 보라색 목도리 (캐릭터 파츠 번호) */
  const HOST_LOOK = { bodyStyle: 2, hat: 1, facePart: 1, backPart: 4, scarfStyle: 5 };

  // ---- 도장을 찍어 주는 일의 종류 ----
  const EV = {
    WATER: 0, BUG: 1, TALK: 2, FISH: 3, FIREWORK: 4, FRUIT: 5, HARVEST: 6, MEDITATE: 7,
    SCHEDULE: 8, CONTEST: 9, ARENA: 10, FARM_QUEST: 11, OFFER: 12,
  };
  /** 미션이 어느 콘텐츠와 이어지는지: 섬 활동 / 육성 / 농장(퀘스트) */
  const TAG = { ISLAND: 0, GROWTH: 1, FARM: 2 };
  const TAG_NAMES = ['섬 활동', '육성', '농장'];
  const STAT_NAMES = ['체력', '지성', '감성', '매력', '사교', '기품'];
  const STAT_KEYS = ['stamina', 'intellect', 'artistry', 'charm', 'social', 'grace'];
  const CROP_SHORT = ['밀', '당근', '딸기', '호박'];

  // ---- 1. 계절 축제와 도장판 (계절 번호: 0 봄, 1 여름, 2 가을, 3 겨울) ----
  // weights = 무대 점수에 들어가는 능력치 배율 [체력, 지성, 감성, 매력, 사교, 기품], primary = 메달 보상으로 오르는 능력치
  // offerCrop = 축제지기에게 건네는 농장 작물 (0 밀, 1 당근, 2 딸기, 3 호박)
  // 미션의 gain = 도장 보상 능력치 [체력, 지성, 감성, 매력, 사교, 기품, 스트레스]
  const FESTIVALS = [
    {
      id: 'spring', name: '벚꽃 축제', stage: '벚꽃 퍼레이드',
      story: '꽃잎이 흩날리는 길을 따라 행진해요. 환한 매력과 다정한 인사가 박수를 불러요.',
      weights: [0, 0, 1, 2, 1, 0], primary: 3, offerCrop: 2,
      missions: [
        { title: '꽃길 가꾸기', kind: EV.WATER, count: 4, tag: TAG.ISLAND, gain: [0, 0, 1, 0, 0, 0, -2] },
        { title: '봄 나비 맞이', kind: EV.BUG, count: 2, tag: TAG.ISLAND, gain: [0, 0, 1, 0, 0, 0, -2] },
        { title: '봄맞이 인사', kind: EV.TALK, count: 3, tag: TAG.ISLAND, gain: [0, 0, 0, 0, 1, 0, -2] },
        { title: '봄 학기 개강', kind: EV.SCHEDULE, count: 1, tag: TAG.GROWTH, gain: [0, 0, 0, 1, 0, 0, -2] },
        { title: '딸기 꽃케이크 재료', kind: EV.OFFER, count: 3, tag: TAG.FARM, gain: [0, 0, 0, 0, 1, 0, -2] },
      ],
    },
    {
      id: 'summer', name: '불꽃 축제', stage: '한여름 불꽃 쇼',
      story: '직접 고른 불꽃을 밤하늘에 쏘아 올려요. 색을 고르는 감성과 꼼꼼한 계산, 힘찬 발사가 중요해요.',
      weights: [1, 1, 2, 0, 0, 0], primary: 2, offerCrop: 0,
      missions: [
        { title: '한여름 낚시 대회', kind: EV.FISH, count: 3, tag: TAG.ISLAND, gain: [0, 0, 1, 0, 0, 0, -2] },
        { title: '불꽃 시험 발사', kind: EV.FIREWORK, count: 3, tag: TAG.ISLAND, gain: [0, 0, 0, 1, 0, 0, -2] },
        { title: '시원한 과일 화채', kind: EV.FRUIT, count: 6, tag: TAG.ISLAND, gain: [1, 0, 0, 0, 0, 0, -2] },
        { title: '한여름 무술 시범', kind: EV.ARENA, count: 1, tag: TAG.GROWTH, gain: [1, 0, 0, 0, 0, 0, -2] },
        { title: '바삭한 밀 전병 재료', kind: EV.OFFER, count: 4, tag: TAG.FARM, gain: [0, 0, 0, 0, 1, 0, -2] },
      ],
    },
    {
      id: 'autumn', name: '단풍 수확제', stage: '수확 한마당',
      story: '주민들과 수확 겨루기를 해요. 튼튼한 체력과 요령, 손발을 맞추는 호흡이 승부를 갈라요.',
      weights: [2, 1, 0, 0, 1, 0], primary: 0, offerCrop: 3,
      missions: [
        { title: '풍년 일손 돕기', kind: EV.HARVEST, count: 8, tag: TAG.FARM, gain: [1, 0, 0, 0, 0, 0, -2] },
        { title: '농장지기의 부탁', kind: EV.FARM_QUEST, count: 1, tag: TAG.FARM, gain: [0, 0, 0, 0, 1, 0, -2] },
        { title: '단풍 열매 따기', kind: EV.FRUIT, count: 6, tag: TAG.ISLAND, gain: [1, 0, 0, 0, 0, 0, -2] },
        { title: '가을 경연 대회', kind: EV.CONTEST, count: 1, tag: TAG.GROWTH, gain: [0, 1, 0, 0, 0, 0, -2] },
        { title: '호박 수프 재료', kind: EV.OFFER, count: 4, tag: TAG.FARM, gain: [0, 0, 0, 0, 1, 0, -2] },
      ],
    },
    {
      id: 'winter', name: '눈꽃 축제', stage: '별빛 합창',
      story: '별빛 아래 모두 함께 노래해요. 차분한 기품과 어울림, 가사를 외우는 지혜가 빛나요.',
      weights: [0, 1, 0, 0, 1, 2], primary: 5, offerCrop: 1,
      missions: [
        { title: '설산 소원 명상', kind: EV.MEDITATE, count: 1, tag: TAG.ISLAND, gain: [0, 0, 0, 0, 0, 1, -2] },
        { title: '따뜻한 겨울 안부', kind: EV.TALK, count: 3, tag: TAG.ISLAND, gain: [0, 0, 0, 0, 1, 0, -2] },
        { title: '겨울 얼음낚시', kind: EV.FISH, count: 3, tag: TAG.ISLAND, gain: [0, 0, 1, 0, 0, 0, -2] },
        { title: '겨울 학기 특강', kind: EV.SCHEDULE, count: 1, tag: TAG.GROWTH, gain: [0, 1, 0, 0, 0, 0, -2] },
        { title: '눈사람 당근 코', kind: EV.OFFER, count: 3, tag: TAG.FARM, gain: [0, 0, 0, 0, 1, 0, -2] },
      ],
    },
  ];
  const MISSION_COUNT = 5;

  // ---- 도장 보상 ----
  /** 도장 하나의 기본 벨 (축제 등급이 오르면 늘어난다) */
  const STAMP_BELLS = 80;
  const STAMP_FAME = 5;
  /** 작물을 건네면 농장지기가 고마워해서 농장 평판이 함께 오른다. */
  const OFFER_FARM_REP = 5;
  /** 폭죽은 이 시간(초)에 한 번만 도장판에 세어진다. */
  const FIREWORK_COUNT_SECS = 8;

  // ---- 2. 축제 무대 ----
  /** 도장을 이만큼 모아야 무대에 오를 수 있다. */
  const STAGE_MIN_STAMPS = 3;
  /** 무대에 한 번 오르면 이 시간(초) 뒤에 다시 오를 수 있다. */
  const STAGE_COOLDOWN_SECS = 120;
  /** 축제 열기: 도장 하나, 농부 등급 하나마다 무대 점수에 더해지는 비율 */
  const STAMP_SPIRIT = 0.08;
  const FARM_RANK_SPIRIT = 0.02;
  /** 무대 점수는 그날의 호흡에 따라 ±5% 흔들린다. */
  const STAGE_SWING_LO = 0.95;
  const STAGE_SWING_RANGE = 0.10;
  /** 무대를 마치면 스트레스가 풀린다. */
  const STAGE_STRESS = -8;
  /** 무대 연출(조명·현수막·축하 폭죽)이 이어지는 시간과 결과 안내를 띄워 두는 시간 (초) */
  const SHOW_SECS = 5;
  const SHOW_TOAST_SECS = 6.5;
  const MEDAL_NAMES = ['참가상', '동메달', '은메달', '금메달', '별빛 메달', '전설 메달'];
  const MEDAL_SCORE = [0, 150, 260, 400, 600, 900];
  const MEDAL_BELLS = [100, 250, 450, 750, 1150, 1700];
  /** 메달마다 그 축제의 주 능력치가 이만큼 오른다. */
  const MEDAL_STAT = [1, 2, 3, 4, 5, 6];
  const MEDAL_FAME = [5, 10, 15, 20, 30, 40];
  /** 이 메달부터 트로피를 받는다. */
  const GOLD_MEDAL = 3;
  /** 도장 5개를 다 모으고 무대에 오르면 받는 덤 */
  const FULL_FARM_REP = 10;
  const FULL_FAME = 10;
  /** 콘테스트 참가권이 가득 차 있으면 대신 받는 벨 */
  const FULL_TICKET_BELLS = 150;
  const ALL_GOLD_TROPHY = '사계절 축제의 주인공';

  // ---- 3. 축제 등급 (축제 명성) ----
  const RANK_NAMES = ['축제 구경꾼', '축제 도우미', '축제 단골', '축제 스타', '축제의 전설'];
  const RANK_FAME = [0, 60, 150, 300, 500];
  /** 등급마다 무대 점수(축제 열기)에 더해지는 비율 */
  const RANK_SPIRIT = [0, 0.03, 0.06, 0.09, 0.12];
  /** 등급마다 도장 보상 벨에 붙는 덤 */
  const RANK_STAMP_BONUS = [0, 0.125, 0.25, 0.375, 0.5];
  const TOP_RANK_TROPHY = '나뭇잎 섬 축제의 전설';

  function clampRank(rank) { return Math.max(0, Math.min(RANK_NAMES.length - 1, rank | 0)); }
  function clampSeason(seasonIdx) { return Math.max(0, Math.min(FESTIVALS.length - 1, seasonIdx | 0)); }
  function fest(seasonIdx) { return FESTIVALS[clampSeason(seasonIdx)]; }

  function rankFor(fame) {
    let r = 0;
    for (let i = 0; i < RANK_FAME.length; i++) if (fame >= RANK_FAME[i]) r = i;
    return r;
  }
  /** 다음 등급이 되는 명성 (이미 최고 등급이면 null). */
  function nextRankAt(fame) {
    const r = rankFor(fame);
    return r + 1 < RANK_FAME.length ? RANK_FAME[r + 1] : null;
  }
  /** 도장 하나의 벨: 축제 등급이 오를수록 늘어난다 (80 ~ 120벨). */
  function stampBells(rank) { return B.round10(STAMP_BELLS * (1 + RANK_STAMP_BONUS[clampRank(rank)])); }
  function perkText(rank) {
    const r = clampRank(rank);
    if (r === 0) return '등급이 오르면 무대 점수와 도장 보상이 늘어나요';
    return `무대 점수 +${B.roundI(RANK_SPIRIT[r] * 100)}% · 도장 하나에 ${fmtBell(stampBells(r))}벨`;
  }

  // ---- 도장판 ----
  /** 도장판 한 장의 진행 값 5칸을 다듬는다 (목표를 넘지 않는 0 이상의 정수). */
  function normalizeCard(seasonIdx, card) {
    const ms = fest(seasonIdx).missions;
    const out = [];
    for (let i = 0; i < MISSION_COUNT; i++) {
      const v = card && typeof card[i] === 'number' && isFinite(card[i]) ? Math.floor(card[i]) : 0;
      out.push(Math.max(0, Math.min(ms[i].count, v)));
    }
    return out;
  }
  function emptyCard() { return [0, 0, 0, 0, 0]; }
  /** 이 계절의 도장판에서 그 일을 세는 미션 번호 (없으면 -1) */
  function missionIndex(seasonIdx, kind) {
    const ms = fest(seasonIdx).missions;
    for (let i = 0; i < ms.length; i++) if (ms[i].kind === kind) return i;
    return -1;
  }
  function missionDone(seasonIdx, i, card) { return (card[i] || 0) >= fest(seasonIdx).missions[i].count; }
  /** 찍힌 도장 수 */
  function stampCount(seasonIdx, card) {
    let n = 0;
    for (let i = 0; i < MISSION_COUNT; i++) if (missionDone(seasonIdx, i, card)) n++;
    return n;
  }
  /**
   * 일 하나를 도장판에 반영한다. 돌려주는 값: { card: 새 진행 값, mission: 진행이 오른 미션 번호(없으면 -1), stamped: 방금 도장이 찍혔는가 }
   * 이미 도장이 찍힌 미션이나 이 계절에 없는 일은 아무것도 바꾸지 않는다.
   */
  function applyEvent(seasonIdx, card, kind, units) {
    const out = normalizeCard(seasonIdx, card);
    const idx = missionIndex(seasonIdx, kind);
    const n = Math.max(0, Math.floor(units || 0));
    if (idx < 0 || n === 0) return { card: out, mission: -1, stamped: false };
    const goal = fest(seasonIdx).missions[idx].count;
    if (out[idx] >= goal) return { card: out, mission: -1, stamped: false };
    out[idx] = Math.min(goal, out[idx] + n);
    return { card: out, mission: idx, stamped: out[idx] >= goal };
  }
  /** 축제지기에게 건넬 작물 [밀, 당근, 딸기, 호박] */
  function offerNeed(seasonIdx) {
    const f = fest(seasonIdx);
    const need = [0, 0, 0, 0];
    const i = missionIndex(seasonIdx, EV.OFFER);
    if (i >= 0) need[f.offerCrop] = f.missions[i].count;
    return need;
  }

  // ---- 무대 점수 ----
  /** 능력치 점수: 그 축제의 배율대로 능력치를 더한다 (모든 능력치가 s 면 4s). */
  function stageBase(seasonIdx, s) {
    const w = fest(seasonIdx).weights;
    let total = 0;
    for (let i = 0; i < 6; i++) total += w[i] * s[STAT_KEYS[i]];
    return total;
  }
  /** 축제 열기: 찍힌 도장, 농부 등급, 축제 등급이 무대 점수에 더해 주는 비율 */
  function spirit(stamps, farmRank, festRank) {
    return STAMP_SPIRIT * stamps + FARM_RANK_SPIRIT * farmRank + RANK_SPIRIT[clampRank(festRank)];
  }
  /** r 은 0.0 이상 1.0 미만의 난수. */
  function stageScore(base, stress, spiritValue, r) {
    return B.roundI(base * B.conditionMult(stress) * (1 + spiritValue) * (STAGE_SWING_LO + STAGE_SWING_RANGE * r));
  }
  function medalFor(score) {
    let m = 0;
    for (let i = 0; i < MEDAL_SCORE.length; i++) if (score >= MEDAL_SCORE[i]) m = i;
    return m;
  }
  /** 나올 수 있는 점수의 범위 [가장 낮은 점수, 가장 높은 점수] */
  function stageRange(base, stress, spiritValue) {
    return [stageScore(base, stress, spiritValue, 0), stageScore(base, stress, spiritValue, 1)];
  }
  /** 메달 보상 능력치: 그 축제의 주 능력치가 오르고 스트레스가 풀린다. */
  function stageGain(seasonIdx, medal) {
    const g = [0, 0, 0, 0, 0, 0, STAGE_STRESS];
    g[fest(seasonIdx).primary] = MEDAL_STAT[Math.max(0, Math.min(MEDAL_STAT.length - 1, medal))];
    return g;
  }

  // ---- 문구 ----
  /** [체력, 지성, 감성, 매력, 사교, 기품, 스트레스] 변화량을 "매력+2 스트레스-8" 처럼 적는다. */
  function gainText(g) {
    const names = [...STAT_NAMES, '스트레스'];
    const parts = [];
    for (let i = 0; i < 7; i++) {
      if (g[i] > 0) parts.push(`${names[i]}+${g[i]}`);
      else if (g[i] < 0) parts.push(`${names[i]}${g[i]}`);
    }
    return parts.join(' ');
  }
  /** 마지막 글자에 받침이 있는가 ("밀" 있음, "딸기" 없음) */
  function hasFinal(word) {
    const code = word.charCodeAt(word.length - 1);
    return code >= 0xAC00 && code <= 0xD7A3 && (code - 0xAC00) % 28 !== 0;
  }
  function pct(x) { return B.roundI(x * 100); }

  function missionGoal(seasonIdx, i) {
    const f = fest(seasonIdx), m = f.missions[i], n = m.count;
    switch (m.kind) {
      case EV.WATER: return `마른 꽃 ${n}송이에 물 주기 (4번 물뿌리개)`;
      case EV.BUG: return `나비 ${n}마리 잡기 (3번 잠자리채)`;
      case EV.TALK: return `동물 주민과 이야기 ${n}번 나누기`;
      case EV.FISH: return `물고기 ${n}마리 낚기 (2번 낚싯대)`;
      case EV.FIREWORK: return `축제 폭죽 ${n}번 쏘기 (이 창 아래의 폭죽 버튼)`;
      case EV.FRUIT: return `나무를 흔들어 열매 ${n}개 떨어뜨리기`;
      case EV.HARVEST: return `동쪽 농장 밭에서 작물 ${n}개 수확하기`;
      case EV.MEDITATE: return `북쪽 설산에서 명상 ${n}번 하기`;
      case EV.SCHEDULE: return `3일 육성 스케줄 ${n}번 마치기 (육성 창)`;
      case EV.CONTEST: return `콘테스트 ${n}번 참가하기 (육성 창의 도전 탭)`;
      case EV.ARENA: return `서쪽 투기장에서 대련 ${n}번 하기`;
      case EV.FARM_QUEST: return `농장 퀘스트 보상 받기나 납품 주문 ${n}번 해내기`;
      default: return `축제지기에게 ${B.CROPS[f.offerCrop].name} ${n}개 건네기 (동쪽 농장 작물)`;
    }
  }
  /** 도장 하나의 보상: "+80벨 · 감성+1 스트레스-2 · 축제 명성 +5" */
  function stampReward(seasonIdx, i, festRank) {
    const m = fest(seasonIdx).missions[i];
    const parts = [`+${fmtBell(stampBells(festRank))}벨`, gainText(m.gain), `축제 명성 +${STAMP_FAME}`];
    if (m.kind === EV.OFFER) parts.push(`농장 평판 +${OFFER_FARM_REP}`);
    return parts.join(' · ');
  }
  /** 일을 한 뒤 안내 끝에 붙일 말. after = 그 미션의 새 진행 값 */
  function progressNote(seasonIdx, i, after, festRank) {
    const m = fest(seasonIdx).missions[i];
    if (after >= m.count) return ` · 축제 도장 '${m.title}' 쾅! (${stampReward(seasonIdx, i, festRank)})`;
    return ` · 축제 도장 ${after}/${m.count}`;
  }
  /** 도장이 찍혔을 때 채팅에 남기는 말. stampsAfter = 이제 찍힌 도장 수 */
  function stampChat(seasonIdx, i, festRank, stampsAfter) {
    const f = fest(seasonIdx);
    let s = `${f.name} 도장 '${f.missions[i].title}' 완료! ${stampReward(seasonIdx, i, festRank)} (도장 ${stampsAfter}/${MISSION_COUNT})`;
    if (stampsAfter === STAGE_MIN_STAMPS) s += ` 이제 '${f.stage}' 무대에 오를 수 있어요!`;
    return s;
  }
  /** 화면에 띄울 한 줄 요약. stageWait = 무대에 다시 오를 수 있을 때까지 남은 초 */
  function trackerLine(seasonIdx, card, stageWait) {
    const f = fest(seasonIdx), n = stampCount(seasonIdx, card);
    const head = `${f.name} 도장 ${n}/${MISSION_COUNT}`;
    if (n < STAGE_MIN_STAMPS) return `${head} · ${STAGE_MIN_STAMPS - n}개 더 모으면 무대에 올라요`;
    if (stageWait > 0) return `${head} · 무대 준비 ${Math.ceil(stageWait)}초`;
    return `${head} · '${f.stage}' 무대에 오를 수 있어요!`;
  }

  // ---- 진행 안내 ----
  const MSG_NEED_PLAZA = '축제 무대와 재료 건네기는 본섬 축제 광장에서 할 수 있어요! 축제 창의 "축제 광장으로 이동"을 눌러 보세요.';
  const MSG_VISIT = '축제 광장의 축제 무대 앞으로 이동했어요!';
  const MSG_OFFER_DONE = '이번 도장판의 재료는 이미 건넸어요!';
  const MSG_BUSY = '3일 스케줄이 진행 중이에요! 스케줄이 끝난 뒤에 무대에 올라요.';
  const HINT_HOST = `${HOST_NAME} (Space/E) · 축제 도장판과 무대 보기`;
  const OFFER_THANKS = '재료 고마워! 보리네 농장 작물은 역시 최고야.';
  function stageLockedText(stamps) {
    return `도장을 ${STAGE_MIN_STAMPS}개 이상 모아야 무대에 오를 수 있어요! (지금 ${stamps}개)`;
  }
  function stageWaitText(secs) { return `무대를 다시 꾸미는 중이에요. ${Math.ceil(secs)}초 뒤에 오를 수 있어요.`; }
  /** 건넬 작물이 모자랄 때. have = 가방에 든 그 작물의 개수 */
  function offerShortText(seasonIdx, have) {
    const f = fest(seasonIdx);
    const need = offerNeed(seasonIdx)[f.offerCrop];
    const crop = CROP_SHORT[f.offerCrop];
    return `건넬 ${crop}${hasFinal(crop) ? '이' : '가'} 모자라요! (가방에 ${Math.min(have, need)}/${need}개 · 동쪽 농장에서 수확해요)`;
  }
  function rankUpNote(rank) { return ` · 축제 등급 '${RANK_NAMES[clampRank(rank)]}' 달성!`; }
  /** 명성 한 줄: "축제 명성 45 · 다음 등급 '축제 도우미'까지 15" */
  function rankLine(fame) {
    const next = nextRankAt(fame);
    if (next === null) return `축제 명성 ${fame} · 최고 등급이에요!`;
    return `축제 명성 ${fame} · 다음 등급 '${RANK_NAMES[rankFor(fame) + 1]}'까지 ${next - fame}`;
  }
  /** 지금 등급 안에서 다음 등급까지 얼마나 왔는지 (0.0 ~ 1.0) */
  function rankProgress(fame) {
    const next = nextRankAt(fame);
    if (next === null) return 1;
    const lo = RANK_FAME[rankFor(fame)];
    return (fame - lo) / (next - lo);
  }
  function rankHead(rank) { return `축제 등급 · ${RANK_NAMES[clampRank(rank)]}`; }
  function rankDiary(rank) { return `축제 등급 '${RANK_NAMES[clampRank(rank)]}'이(가) 되었어요! (${perkText(rank)})`; }

  /** 무대 점수 계산식: "매력×2 + 감성 + 사교" (배율이 큰 능력치부터) */
  function formulaText(seasonIdx) {
    const w = fest(seasonIdx).weights;
    const order = [0, 1, 2, 3, 4, 5].filter(i => w[i] > 0).sort((a, b) => (w[b] - w[a]) || (a - b));
    return order.map(i => (w[i] > 1 ? `${STAT_NAMES[i]}×${w[i]}` : STAT_NAMES[i])).join(' + ');
  }
  /** 메달 보상: "+750벨 · 매력+4 스트레스-8 · 축제 명성 +20" */
  function stageReward(seasonIdx, medal) {
    const m = Math.max(0, Math.min(MEDAL_NAMES.length - 1, medal));
    return `+${fmtBell(MEDAL_BELLS[m])}벨 · ${gainText(stageGain(seasonIdx, m))} · 축제 명성 +${MEDAL_FAME[m]}`;
  }
  /** 도장판을 다 채우고 무대에 올랐을 때의 덤. ticket = 콘테스트 참가권을 받았는가 (가득 차 있으면 벨로 받는다) */
  function fullBonusText(ticket) {
    const first = ticket ? '콘테스트 참가권 +1' : `+${fmtBell(FULL_TICKET_BELLS)}벨`;
    return `${first} · 농장 평판 +${FULL_FARM_REP} · 축제 명성 +${FULL_FAME}`;
  }
  function fullBonusInfo() {
    return `도장 ${MISSION_COUNT}개를 다 모으고 무대에 오르면 덤: 콘테스트 참가권 +1 (가득 찼으면 +${fmtBell(FULL_TICKET_BELLS)}벨) · 농장 평판 +${FULL_FARM_REP} · 축제 명성 +${FULL_FAME}`;
  }
  /** 무대를 마쳤을 때의 안내. full = 도장판을 다 채웠는가, rankUp = 새 축제 등급 (안 올랐으면 -1) */
  function stageToast(seasonIdx, score, medal, full, ticket, rankUp) {
    const f = fest(seasonIdx);
    let s = `'${f.stage}' 무대 ${score}점 · ${MEDAL_NAMES[medal]}! ${stageReward(seasonIdx, medal)}`;
    if (full) s += ` · 도장판 완성 덤: ${fullBonusText(ticket)}`;
    if (rankUp >= 0) s += rankUpNote(rankUp);
    return s;
  }
  function stageDiary(seasonIdx, score, medal) {
    const f = fest(seasonIdx);
    return `${f.name} '${f.stage}' 무대에서 ${score}점으로 ${MEDAL_NAMES[medal]}을 받았어요!`;
  }
  /** 무대에 오른 플레이어가 외치는 말 (같은 섬의 친구들에게도 보인다) */
  function stageShout(seasonIdx, medal) {
    return `'${fest(seasonIdx).stage}' 무대에서 ${MEDAL_NAMES[medal]}을 받았어요!`;
  }
  function goldTrophy(seasonIdx) { return `'${fest(seasonIdx).stage}' 금메달`; }
  /** 무대를 마친 뒤 축제지기의 한마디 */
  function hostCheer(medal) {
    if (medal >= GOLD_MEDAL) return '와아, 오늘 무대의 주인공은 바로 너야! 정말 눈부셨어!';
    if (medal >= 1) return '멋진 무대였어! 다음엔 더 높은 메달에 도전해 보자!';
    return '무대에 서 준 것만으로도 고마워! 능력치를 키우고 도장을 더 모으면 메달이 보일 거야.';
  }
  /** 축제지기에게 말을 걸었을 때의 한마디 */
  function hostLine(seasonIdx, stamps, stageWait, met) {
    const f = fest(seasonIdx);
    if (!met) return `어서 와! 난 축제를 여는 라온이야. 도장판을 채우고 '${f.stage}' 무대에 올라 볼래?`;
    if (stamps < STAGE_MIN_STAMPS) return `'${f.stage}' 무대는 도장 ${STAGE_MIN_STAMPS}개부터야. 지금 ${stamps}개니까 조금만 더 힘내!`;
    if (stageWait > 0) return '무대를 다시 꾸미는 중이야. 그동안 남은 도장을 모아 두면 점수가 더 올라!';
    if (stamps >= MISSION_COUNT) return `도장판을 다 채웠구나! 지금이 '${f.stage}' 무대에 오를 가장 좋은 때야!`;
    return `도장 ${stamps}개면 '${f.stage}' 무대에 오를 수 있어. 더 모으면 점수가 올라가!`;
  }
  /** 재료를 건넸을 때의 안내 */
  function offerToast(seasonIdx, festRank) {
    const f = fest(seasonIdx), i = missionIndex(seasonIdx, EV.OFFER);
    return `'${f.missions[i].title}'를 건넸어요! ${stampReward(seasonIdx, i, festRank)}`;
  }

  // ---- 축제 창과 화면 버튼에 쓰는 글 ----
  const UI = {
    title: '계절 축제 한마당',
    button: '축제',
    buttonTip: '축제 도장판을 채우고 축제 무대에 올라요 (F 키)',
    cardHead: '축제 도장판',
    stageHead: '축제 무대',
    stageButton: '무대에 오르기',
    offerButton: '재료 건네기',
    visit: '축제 광장으로 이동',
    away: '지금은 축제 광장 밖이에요. 무대와 재료 건네기는 본섬 축제 광장에서 할 수 있어요.',
    seasonHead: '계절과 축제 바꾸기 (배경음악도 함께 바뀌어요)',
    seasonInfo: '도장판은 계절마다 따로 채워져요. 계절을 바꿔도 모아 둔 도장은 그대로 남아요.',
    fireworkButton: '광장 축하 폭죽 쏘기!',
    fireworkInfo: '멀티플레이 중인 친구들 화면에도 폭죽이 함께 터져요!',
    stateStamped: '도장 쾅!',
    stateNow: '진행 중',
    stateCanOffer: '건넬 수 있음',
    stateStageReady: '오를 수 있음',
    stateStageWait: '준비 중',
    stateStageLocked: '도장 모으는 중',
    stageInfo: '무대에 오르면 이 계절의 도장판은 처음부터 다시 채워요.',
    goal: '목표',
    reward: '보상',
    formula: '점수',
    medalHead: '메달 기준',
    noBest: '아직 이 무대에 오른 적이 없어요',
    stageLabel: '축제 무대',
    questHead: '계절 축제',
    questButton: '축제 창 열기',
    growthHead: '계절 축제 무대',
  };
  const UI_KEYS = [
    'title', 'button', 'buttonTip', 'cardHead', 'stageHead', 'stageButton', 'offerButton', 'visit', 'away',
    'seasonHead', 'seasonInfo', 'fireworkButton', 'fireworkInfo', 'stateStamped', 'stateNow', 'stateCanOffer',
    'goal', 'reward', 'formula', 'medalHead', 'noBest', 'stageLabel', 'questHead', 'questButton', 'growthHead',
    'stateStageReady', 'stateStageWait', 'stateStageLocked', 'stageInfo',
  ];
  function cardInfo() {
    return `지금 열린 축제의 도장판만 채워져요. 도장 하나마다 무대 점수가 ${pct(STAMP_SPIRIT)}%씩 오르고, ${STAGE_MIN_STAMPS}개부터 무대에 오를 수 있어요.`;
  }
  /** "도장 2/5" */
  function cardCount(stamps) { return `도장 ${stamps}/${MISSION_COUNT}`; }
  function stageTitle(seasonIdx) { const f = fest(seasonIdx); return `${f.name} 무대 · ${f.stage}`; }
  /** "능력치 점수 102 × 컨디션 최상(×1.10) × 축제 열기 +24%" */
  function scoreLine(base, stress, spiritValue) {
    return `능력치 점수 ${base} × 컨디션 ${B.conditionName(stress)}(×${B.conditionMult(stress).toFixed(2)}) × 축제 열기 +${pct(spiritValue)}%`;
  }
  /** "예상 133~147점 · 참가상~동메달" */
  function expectLine(base, stress, spiritValue) {
    const [lo, hi] = stageRange(base, stress, spiritValue);
    const a = medalFor(lo), b = medalFor(hi);
    return `예상 ${lo}~${hi}점 · ${a === b ? MEDAL_NAMES[a] : `${MEDAL_NAMES[a]}~${MEDAL_NAMES[b]}`}`;
  }
  /** 축제 열기가 어디서 왔는지: "도장 3개 +24% · 농부 등급 +2% · 축제 등급 +3%" */
  function spiritLine(stamps, farmRank, festRank) {
    const parts = [];
    if (stamps > 0) parts.push(`도장 ${stamps}개 +${pct(STAMP_SPIRIT * stamps)}%`);
    if (farmRank > 0) parts.push(`농부 등급 +${pct(FARM_RANK_SPIRIT * farmRank)}%`);
    if (clampRank(festRank) > 0) parts.push(`축제 등급 +${pct(RANK_SPIRIT[clampRank(festRank)])}%`);
    if (parts.length === 0) return `도장을 모으면 무대 점수가 올라요 (도장 하나에 +${pct(STAMP_SPIRIT)}%)`;
    return parts.join(' · ');
  }
  /** 메달 기준 한 줄: "금메달 400점부터 · +750벨 · 매력+4 스트레스-8 · 축제 명성 +20" */
  function medalRow(seasonIdx, medal) {
    const head = medal === 0 ? MEDAL_NAMES[0] : `${MEDAL_NAMES[medal]} ${MEDAL_SCORE[medal]}점부터`;
    return `${head} · ${stageReward(seasonIdx, medal)}`;
  }
  /** best = 이 무대에서 받은 가장 높은 메달 (없으면 -1) */
  function bestLine(best, shows) {
    if (best < 0) return UI.noBest;
    return `최고 기록 ${MEDAL_NAMES[Math.min(MEDAL_NAMES.length - 1, best)]} · 지금까지 무대 ${shows}번`;
  }
  /** 육성 창에 보여 줄 한 줄: 지금 능력치로 이 계절 무대에 서면 */
  function growthLine(seasonIdx, base, stress, spiritValue) {
    const f = fest(seasonIdx);
    return `${f.name} '${f.stage}' (${formulaText(seasonIdx)}) · ${expectLine(base, stress, spiritValue)}`;
  }
  /** 폭죽을 너무 빨리 다시 쏘았을 때 안내 끝에 붙일 말 */
  function fireworkWaitNote(secs) { return ` · 축제 도장은 ${Math.ceil(secs)}초 뒤에 다시 세어져요`; }
  function allGoldDiary() {
    return `네 계절의 축제 무대에서 모두 금메달 이상을 받아 '${ALL_GOLD_TROPHY}' 트로피를 얻었어요!`;
  }
  /** 그 콘텐츠와 이어진 미션만 한 줄로: "농장 미션 · 풍년 일손 돕기 3/8 · 호박 수프 재료 도장 쾅!" */
  function tagLine(seasonIdx, card, tag) {
    const ms = fest(seasonIdx).missions;
    const name = TAG_NAMES[Math.max(0, Math.min(TAG_NAMES.length - 1, tag | 0))];
    const parts = [];
    for (let i = 0; i < ms.length; i++) {
      if (ms[i].tag !== tag) continue;
      parts.push(missionDone(seasonIdx, i, card) ? `${ms[i].title} ${UI.stateStamped}` : `${ms[i].title} ${card[i] || 0}/${ms[i].count}`);
    }
    if (parts.length === 0) return `${name} 미션이 없어요`;
    return `${name} 미션 · ${parts.join(' · ')}`;
  }
  /** 능력치 하나가 어느 축제 무대의 점수에 들어가는지: "축제 무대 점수: 수확 한마당(×2) · 한여름 불꽃 쇼" (배율이 큰 무대부터) */
  function statStageLine(statIdx) {
    const k = Math.max(0, Math.min(5, statIdx | 0));
    const order = [0, 1, 2, 3].filter(s => FESTIVALS[s].weights[k] > 0)
      .sort((a, b) => (FESTIVALS[b].weights[k] - FESTIVALS[a].weights[k]) || (a - b));
    const parts = order.map(s => (FESTIVALS[s].weights[k] > 1 ? `${FESTIVALS[s].stage}(×${FESTIVALS[s].weights[k]})` : FESTIVALS[s].stage));
    return `축제 무대 점수: ${parts.join(' · ')}`;
  }
  /** 무대 위에 띄우는 결과: "벚꽃 퍼레이드 · 금메달 412점" */
  function showBanner(seasonIdx, score, medal) {
    const m = Math.max(0, Math.min(MEDAL_NAMES.length - 1, medal));
    return `${fest(seasonIdx).stage} · ${MEDAL_NAMES[m]} ${score}점`;
  }

  // ---- 두 구현(Rust / JS) 비교용 덤프 ----
  function parityDump() {
    const cards = [
      [0, 0, 0, 0, 0], [1, 1, 1, 0, 0], [4, 2, 3, 0, 0], [8, 1, 6, 1, 4], [9, 9, 9, 9, 9], [0, 2, 0, 1, 3],
    ];
    const statSets = [
      { stamina: 25, intellect: 22, artistry: 26, charm: 24, social: 28, grace: 22 },
      { stamina: 60, intellect: 60, artistry: 60, charm: 60, social: 60, grace: 60 },
      { stamina: 143, intellect: 97, artistry: 212, charm: 88, social: 131, grace: 176 },
      { stamina: 999, intellect: 999, artistry: 999, charm: 999, social: 999, grace: 999 },
    ];
    const stresses = [0, 8, 24, 25, 49, 50, 74, 75, 100];
    const rolls = [0, 0.13, 0.5, 0.874, 0.999999];

    const festivals = FESTIVALS.map((f, s) => {
      // 같은 순서의 일들을 차례로 넣어 보며 진행 값을 적는다.
      const events = [
        [EV.WATER, 1], [EV.FISH, 2], [EV.TALK, 1], [EV.BUG, 1], [EV.FRUIT, 4], [EV.HARVEST, 3], [EV.FIREWORK, 1],
        [EV.MEDITATE, 1], [EV.SCHEDULE, 1], [EV.CONTEST, 1], [EV.ARENA, 1], [EV.FARM_QUEST, 1], [EV.WATER, 9],
        [EV.FISH, 1], [EV.TALK, 2], [EV.BUG, 1], [EV.FRUIT, 3], [EV.HARVEST, 7], [EV.FIREWORK, 2], [EV.OFFER, f.missions[4].count],
        [EV.SCHEDULE, 1], [EV.TALK, 0], [EV.OFFER, 1],
      ];
      let card = emptyCard();
      const steps = [];
      for (const [kind, units] of events) {
        const r = applyEvent(s, card, kind, units);
        card = r.card;
        steps.push([r.card.slice(), r.mission, r.stamped, stampCount(s, card)]);
      }
      return {
        id: f.id,
        name: f.name,
        stage: f.stage,
        story: f.story,
        weights: f.weights,
        primary: f.primary,
        offerCrop: f.offerCrop,
        offerNeed: offerNeed(s),
        formula: formulaText(s),
        stageTitle: stageTitle(s),
        goldTrophy: goldTrophy(s),
        missions: f.missions.map((m, i) => ({
          title: m.title,
          kind: m.kind,
          count: m.count,
          tag: m.tag,
          gain: m.gain,
          goal: missionGoal(s, i),
          rewards: RANK_NAMES.map((_, r) => stampReward(s, i, r)),
          notes: [progressNote(s, i, 1, 0), progressNote(s, i, m.count, 0), progressNote(s, i, m.count, 4)],
          chats: [stampChat(s, i, 0, 1), stampChat(s, i, 2, STAGE_MIN_STAMPS), stampChat(s, i, 4, MISSION_COUNT)],
          index: missionIndex(s, m.kind),
        })),
        missingKinds: [EV.WATER, EV.BUG, EV.TALK, EV.FISH, EV.FIREWORK, EV.FRUIT, EV.HARVEST, EV.MEDITATE,
          EV.SCHEDULE, EV.CONTEST, EV.ARENA, EV.FARM_QUEST, EV.OFFER, 99].map(k => missionIndex(s, k)),
        steps,
        cards: cards.map(c => ({
          normalized: normalizeCard(s, c),
          stamps: stampCount(s, normalizeCard(s, c)),
          done: [0, 1, 2, 3, 4].map(i => missionDone(s, i, normalizeCard(s, c))),
          trackers: [trackerLine(s, normalizeCard(s, c), 0), trackerLine(s, normalizeCard(s, c), 41.2)],
        })),
        bases: statSets.map(st => stageBase(s, st)),
        gains: MEDAL_NAMES.map((_, m) => stageGain(s, m)),
        rewards: MEDAL_NAMES.map((_, m) => stageReward(s, m)),
        medalRows: MEDAL_NAMES.map((_, m) => medalRow(s, m)),
        toasts: [
          stageToast(s, 97, 0, false, false, -1),
          stageToast(s, 412, 3, true, true, -1),
          stageToast(s, 655, 4, true, false, 2),
          stageToast(s, 1203, 5, false, false, 4),
        ],
        diaries: MEDAL_NAMES.map((_, m) => stageDiary(s, 100 + m * 211, m)),
        shouts: MEDAL_NAMES.map((_, m) => stageShout(s, m)),
        hostLines: [
          hostLine(s, 0, 0, false), hostLine(s, 0, 0, true), hostLine(s, 2, 30, true), hostLine(s, 3, 0, true),
          hostLine(s, 4, 12.5, true), hostLine(s, 5, 0, true), hostLine(s, 5, 99, true),
        ],
        offerShort: [0, 1, 2, 3, 4, 9].map(n => offerShortText(s, n)),
        offerToasts: RANK_NAMES.map((_, r) => offerToast(s, r)),
        growthLines: statSets.map(st => growthLine(s, stageBase(s, st), 30, spirit(3, 1, 1))),
        tagLines: cards.map(c => [TAG.ISLAND, TAG.GROWTH, TAG.FARM].map(t => tagLine(s, normalizeCard(s, c), t))),
        banners: MEDAL_NAMES.map((_, m) => showBanner(s, 100 + m * 211, m)),
      };
    });

    const scores = [];
    for (const base of [0, 100, 102, 240, 440, 680, 1000, 3996]) {
      for (const stress of stresses) {
        for (const sp of [spirit(0, 0, 0), spirit(3, 0, 0), spirit(5, 2, 1), spirit(5, 4, 4)]) {
          const row = rolls.map(r => stageScore(base, stress, sp, r));
          const range = stageRange(base, stress, sp);
          scores.push([row, row.map(medalFor), range, scoreLine(base, stress, sp), expectLine(base, stress, sp)]);
        }
      }
    }

    const spirits = [];
    for (let stamps = 0; stamps <= MISSION_COUNT; stamps++) {
      for (let farmRank = 0; farmRank <= 4; farmRank++) {
        for (let festRank = 0; festRank < RANK_NAMES.length; festRank++) {
          spirits.push([spirit(stamps, farmRank, festRank), spiritLine(stamps, farmRank, festRank)]);
        }
      }
    }

    const fames = [0, 1, 59, 60, 149, 150, 299, 300, 499, 500, 9999];

    return {
      spots: { hostName: HOST_NAME, stage: STAGE_SPOT, host: HOST_SPOT, perform: PERFORM_SPOT, visit: VISIT_SPOT, talkReach: TALK_REACH, stageHalf: STAGE_HALF },
      hostLook: [HOST_LOOK.bodyStyle, HOST_LOOK.hat, HOST_LOOK.facePart, HOST_LOOK.backPart, HOST_LOOK.scarfStyle],
      tagNames: TAG_NAMES,
      rules: {
        missionCount: MISSION_COUNT,
        stampBells: STAMP_BELLS,
        stampFame: STAMP_FAME,
        offerFarmRep: OFFER_FARM_REP,
        fireworkCountSecs: FIREWORK_COUNT_SECS,
        stageMinStamps: STAGE_MIN_STAMPS,
        stageCooldownSecs: STAGE_COOLDOWN_SECS,
        stampSpirit: STAMP_SPIRIT,
        farmRankSpirit: FARM_RANK_SPIRIT,
        swing: [STAGE_SWING_LO, STAGE_SWING_RANGE],
        stageStress: STAGE_STRESS,
        showSecs: SHOW_SECS,
        showToastSecs: SHOW_TOAST_SECS,
        medalNames: MEDAL_NAMES,
        medalScore: MEDAL_SCORE,
        medalBells: MEDAL_BELLS,
        medalStat: MEDAL_STAT,
        medalFame: MEDAL_FAME,
        goldMedal: GOLD_MEDAL,
        fullFarmRep: FULL_FARM_REP,
        fullFame: FULL_FAME,
        fullTicketBells: FULL_TICKET_BELLS,
        allGoldTrophy: ALL_GOLD_TROPHY,
        medalFor: [0, 1, 149, 150, 259, 260, 399, 400, 599, 600, 899, 900, 99999].map(medalFor),
      },
      rankTable: {
        names: RANK_NAMES,
        fame: RANK_FAME,
        spirit: RANK_SPIRIT,
        stampBonus: RANK_STAMP_BONUS,
        topTrophy: TOP_RANK_TROPHY,
        stampBells: RANK_NAMES.map((_, r) => stampBells(r)),
        perks: RANK_NAMES.map((_, r) => perkText(r)),
        heads: RANK_NAMES.map((_, r) => rankHead(r)),
        upNotes: RANK_NAMES.map((_, r) => rankUpNote(r)),
        diaries: RANK_NAMES.map((_, r) => rankDiary(r)),
      },
      ranks: fames.map(fame => ({ fame, rank: rankFor(fame), next: nextRankAt(fame), line: rankLine(fame), progress: rankProgress(fame) })),
      festivals,
      scores,
      spirits,
      messages: [
        MSG_NEED_PLAZA, MSG_VISIT, MSG_OFFER_DONE, MSG_BUSY, HINT_HOST, OFFER_THANKS,
        cardInfo(), fullBonusInfo(), fullBonusText(true), fullBonusText(false),
      ],
      texts: [
        ...[0, 1, 2, 3].map(stageLockedText),
        ...[0.2, 1, 59.01, 120].map(stageWaitText),
        ...[0, 3, 5].map(cardCount),
        ...MEDAL_NAMES.map((_, m) => hostCheer(m)),
        bestLine(-1, 0), bestLine(0, 1), bestLine(3, 7), bestLine(5, 12),
        gainText([0, 0, 0, 0, 0, 0, 0]), gainText([1, -2, 3, 0, 0, 4, -5]),
        ...[0.2, 1, 7.6].map(fireworkWaitNote), allGoldDiary(),
      ],
      statStageLines: [0, 1, 2, 3, 4, 5].map(statStageLine),
      ui: UI_KEYS.map(k => UI[k]),
    };
  }

  const api = {
    HOST_NAME, STAGE_SPOT, HOST_SPOT, PERFORM_SPOT, VISIT_SPOT, TALK_REACH, HOST_LOOK, STAGE_HALF, SHOW_SECS, SHOW_TOAST_SECS,
    EV, TAG, TAG_NAMES, STAT_NAMES, CROP_SHORT, FESTIVALS, MISSION_COUNT,
    STAMP_BELLS, STAMP_FAME, OFFER_FARM_REP, FIREWORK_COUNT_SECS,
    STAGE_MIN_STAMPS, STAGE_COOLDOWN_SECS, STAMP_SPIRIT, FARM_RANK_SPIRIT, STAGE_SWING_LO, STAGE_SWING_RANGE, STAGE_STRESS,
    MEDAL_NAMES, MEDAL_SCORE, MEDAL_BELLS, MEDAL_STAT, MEDAL_FAME, GOLD_MEDAL,
    FULL_FARM_REP, FULL_FAME, FULL_TICKET_BELLS, ALL_GOLD_TROPHY,
    RANK_NAMES, RANK_FAME, RANK_SPIRIT, RANK_STAMP_BONUS, TOP_RANK_TROPHY,
    rankFor, nextRankAt, stampBells, perkText,
    normalizeCard, emptyCard, missionIndex, missionDone, stampCount, applyEvent, offerNeed,
    stageBase, spirit, stageScore, medalFor, stageRange, stageGain,
    gainText, missionGoal, stampReward, progressNote, stampChat, trackerLine,
    MSG_NEED_PLAZA, MSG_VISIT, MSG_OFFER_DONE, MSG_BUSY, HINT_HOST, OFFER_THANKS,
    stageLockedText, stageWaitText, offerShortText, rankUpNote, rankLine, rankProgress, rankHead, rankDiary,
    formulaText, stageReward, fullBonusText, fullBonusInfo, stageToast, stageDiary, stageShout, goldTrophy,
    hostCheer, hostLine, offerToast,
    UI, cardInfo, cardCount, stageTitle, scoreLine, expectLine, spiritLine, medalRow, bestLine, growthLine,
    fireworkWaitNote, allGoldDiary, tagLine, statStageLine, showBanner,
    parityDump,
  };

  root.LeafFestival = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
