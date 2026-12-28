/* 나뭇잎 섬 육성 밸런스 (웹 버전)
 *
 * 육성(스케줄)으로 올린 6대 능력치와 스트레스가 섬 콘텐츠에 주는 영향을 한곳에 모은 공식과 표.
 * 데스크톱 버전의 src/balance.rs 와 반드시 같은 값을 내야 한다.
 * (tools/balance_check.mjs 가 데스크톱의 --balance-dump 출력과 parityDump() 를 비교한다.)
 *
 * 설계 원칙
 * 1. 능력 효과는 eff(s) = x / (x + 120), x = max(0, s - 20) 곡선을 쓴다.
 *    시작 능력치(22~28)에서는 거의 0, 140에서 최대 효과의 절반, 그 뒤로는 천천히 오른다.
 * 2. 스트레스는 "컨디션" 배율로 모든 활동 성과에 곱해진다 (최상 x1.10 ~ 지침 x0.75).
 * 3. 콘텐츠마다 주 능력치 1개 + 보조 능력치 1개가 영향을 준다.
 * 4. 상위 콘텐츠(투기장 랭크, 콘테스트 리그, 상급 수업)는 보상도 비용도 함께 커진다.
 */
(function (root) {
  'use strict';

  // ---- 공통 곡선 ----
  const EFF_OFFSET = 20;
  const EFF_HALF = 120;

  /** 능력 효과율 (0.0 ~ 1.0 미만). 모든 보너스는 "최대 보너스 x eff" 로 계산한다. */
  function eff(stat) {
    const x = Math.max(0, stat - EFF_OFFSET);
    return x / (x + EFF_HALF);
  }
  function roundI(x) { return Math.floor(x + 0.5); }
  function round10(x) { return roundI(x / 10) * 10; }

  const CONDITION_MULT = [1.10, 1.00, 0.90, 0.75];
  const CONDITION_NAMES = ['최상', '좋음', '피곤', '지침'];

  /** 스트레스 구간별 컨디션 번호: 0~24 최상(0), 25~49 좋음(1), 50~74 피곤(2), 75~100 지침(3). */
  function condition(stress) {
    if (stress < 25) return 0;
    if (stress < 50) return 1;
    if (stress < 75) return 2;
    return 3;
  }
  function conditionMult(stress) { return CONDITION_MULT[condition(stress)]; }
  function conditionName(stress) { return CONDITION_NAMES[condition(stress)]; }

  /** 확률·희귀도 계산에 쓰는 "행운" 값: 능력 효과율 x 컨디션 (최대 1.0). */
  function luck(stat, stress) {
    return Math.min(1, eff(stat) * conditionMult(stress));
  }

  // ---- 능력 등급 & 수업 단계 ----
  const GRADE_MIN = [0, 60, 110, 170, 250, 350];
  const GRADE_NAMES = ['새싹', '견습', '숙련', '전문', '달인', '전설'];
  const CLASS_TIER_NAMES = ['입문반', '초급반', '중급반', '고급반', '마스터반', '전설반'];
  const TUITION_MULT = [1.0, 1.8, 3.0, 4.6, 6.5, 9.0];

  function grade(stat) {
    let g = 0;
    for (let i = 0; i < GRADE_MIN.length; i++) if (stat >= GRADE_MIN[i]) g = i;
    return g;
  }
  /** 다음 등급이 되는 능력치 (이미 최고 등급이면 null). */
  function nextGradeAt(stat) {
    const g = grade(stat);
    return g + 1 < GRADE_MIN.length ? GRADE_MIN[g + 1] : null;
  }

  // ---- 스케줄: 수업 · 아르바이트 · 스트레스 · 돌발 이벤트 ----
  /** 수강료: 그 수업이 올려 주는 주 능력치의 등급이 높을수록 상급반이 되어 비싸진다. */
  function tuition(baseCost, primaryStat) {
    return round10(baseCost * TUITION_MULT[grade(primaryStat)]);
  }
  /** 수업 성장 배율: 지성이 높을수록 같은 수업에서 더 많이 배운다 (최대 +50%). */
  function learnMult(intellect) { return 1 + 0.5 * eff(intellect); }
  function scaledGain(base, intellect) {
    if (base <= 0) return base;
    return Math.max(1, roundI(base * learnMult(intellect)));
  }
  /** 아르바이트 급여: 그 일과 관련된 능력치가 높을수록 더 받는다 (최대 +80%). */
  function jobPay(basePay, relatedStat) {
    return round10(basePay * (1 + 0.8 * eff(relatedStat)));
  }
  /** 기품이 줄여 주는 스트레스 증가 비율 (0 ~ 40%). */
  function stressResist(grace) { return 0.4 * eff(grace); }
  /** 스트레스 증가량: 기품이 높을수록 덜 쌓인다. 감소(휴식)는 그대로. */
  function stressGain(base, grace) {
    if (base <= 0) return base;
    return Math.max(1, roundI(base * (1 - stressResist(grace))));
  }
  /** 3일 스케줄 뒤 돌발 주민 이벤트 확률: 사교가 높을수록 자주 일어난다 (40% ~ 85%). */
  function eventChance(social) { return 0.40 + 0.45 * eff(social); }
  /** 돌발 이벤트 벨 보상: 매력이 높을수록 커진다 (180 ~ 360벨). */
  function eventBells(charm) { return round10(180 * (1 + eff(charm))); }

  // ---- 낚시: 감성 = 희귀 어종, 기품 = 입질 판정 시간 ----
  // 낚시터 번호: 0 강·호수, 1 마을 앞바다, 2 남쪽 다도해
  const FISH_SPOT_NAMES = ['강·호수', '마을 앞바다', '남쪽 다도해'];
  const RARITY_NAMES = ['일반', '고급', '희귀', '전설'];
  const FISH_RARITY_K = [0.0, 1.0, 2.5, 4.0];
  const FISH = [
    [
      { name: '붕어', price: 20, rarity: 0, weight: 56 },
      { name: '은어', price: 55, rarity: 1, weight: 28 },
      { name: '비단잉어', price: 160, rarity: 2, weight: 12 },
      { name: '황금송어', price: 450, rarity: 3, weight: 4 },
    ],
    [
      { name: '농어', price: 25, rarity: 0, weight: 56 },
      { name: '흰동가리', price: 60, rarity: 1, weight: 28 },
      { name: '참돔', price: 165, rarity: 2, weight: 12 },
      { name: '황금도미', price: 460, rarity: 3, weight: 4 },
    ],
    [
      { name: '별빛 해마', price: 36, rarity: 0, weight: 62 },
      { name: '무지개 산호돔', price: 90, rarity: 1, weight: 26 },
      { name: '남국 청새치', price: 240, rarity: 2, weight: 9 },
      { name: '전설의 황금 참치', price: 660, rarity: 3, weight: 3 },
    ],
  ];
  /**
   * 2026-12-28 에 낚시 벌이를 낮추기 전의 판매가 (FISH 와 같은 차례).
   * 그 전에 낚아 가방에 넣어 둔 물고기는 이 값 그대로 팔린다: 플레이어가 이미 가진 것의 값은 바꾸지 않는다.
   */
  const FISH_OLD_PRICES = [[40, 110, 320, 900], [55, 140, 380, 1000], [100, 240, 600, 1500]];
  /**
   * 같은 날 값을 내린 나비와 내리기 전의 판매가 ([이름, 예전 값]). 그 전에 잡아 둔 것은 물고기처럼 이 값 그대로 팔린다.
   */
  const BUG_OLD_PRICES = [['모르포나비', 480]];
  /**
   * 저장에서 읽은 수집품 한 줄의 판매가: 값이 내리기 전에 얻은 물고기 · 나비면 내리기 전의 값을, 아니면 -1 을 돌려준다
   * (-1 이면 지금의 표 값을 쓴다).
   * 지금의 표 값과 다른 값이 적힌 것은 모두 값이 내리기 전에 얻은 것이다 (그보다 더 예전 값이 적힌 저장도
   * 바로 앞 버전이 내리기 전의 값으로 읽어 주었으므로 똑같이 읽는다).
   */
  function keptPrice(name, stored) {
    for (let s = 0; s < FISH.length; s++) {
      for (let i = 0; i < FISH[s].length; i++) {
        if (FISH[s][i].name === name) return stored !== FISH[s][i].price ? FISH_OLD_PRICES[s][i] : -1;
      }
    }
    for (const [bug, old] of BUG_OLD_PRICES) {
      if (bug === name) return BUGS.some(b => b.name === name && b.price === stored) ? -1 : old;
    }
    return -1;
  }
  const FISH_WAIT_MIN = 2.2;
  const FISH_WAIT_MAX = 4.6;
  const BITE_WINDOW_BASE = [2.4, 2.0, 1.6];

  /** 어종별 등장 가중치: 희귀할수록 감성(행운)의 영향을 크게 받는다. */
  function fishWeights(spot, artistry, stress) {
    const l = luck(artistry, stress);
    return FISH[spot].map(f => f.weight * (1 + FISH_RARITY_K[f.rarity] * l));
  }
  /** 가중치 목록에서 r(0.0 이상 1.0 미만)에 해당하는 칸을 고른다. */
  function pickWeighted(weights, r) {
    let total = 0;
    for (const w of weights) total += w;
    if (total <= 0) return 0;
    const target = Math.min(0.999999999, Math.max(0, r)) * total;
    let acc = 0;
    for (let i = 0; i < weights.length; i++) {
      acc += weights[i];
      if (target < acc) return i;
    }
    return weights.length - 1;
  }
  function sum(arr) { let t = 0; for (const v of arr) t += v; return t; }
  /** 희귀 이상(희귀·전설) 물고기가 낚일 확률. */
  function fishRareChance(spot, artistry, stress) {
    const w = fishWeights(spot, artistry, stress);
    return (w[2] + w[3]) / sum(w);
  }
  /** 물고기 한 마리의 기대 판매가 (밸런스 점검용). */
  function fishExpectedPrice(spot, artistry, stress) {
    const w = fishWeights(spot, artistry, stress);
    const total = sum(w);
    let acc = 0;
    FISH[spot].forEach((f, i) => { acc += f.price * w[i]; });
    return acc / total;
  }
  /** 입질 판정 시간(초): 먼 바다일수록 짧고, 기품(침착함)이 높을수록 길어진다 (최대 +50%). */
  function biteWindow(spot, grace) {
    return BITE_WINDOW_BASE[spot] * (1 + 0.5 * eff(grace));
  }

  // ---- 나비 채집: 감성 = 포획 성공률 ----
  /** 월드에 배치되는 순서와 같다 (마을 4종, 농장 2종, 다도해 2종). */
  const BUGS = [
    { name: '노랑나비', price: 90, rarity: 0 },
    { name: '모르포나비', price: 270, rarity: 2 },
    { name: '분홍호랑나비', price: 200, rarity: 1 },
    { name: '배추흰나비', price: 80, rarity: 0 },
    { name: '황금농장나비', price: 240, rarity: 1 },
    { name: '숲속청나비', price: 260, rarity: 1 },
    { name: '남국산호나비', price: 560, rarity: 2 },
    { name: '바다노을나비', price: 540, rarity: 2 },
  ];
  const BUG_BASE_CATCH = [0.85, 0.62, 0.38];
  const BUG_RESPAWN_SECS = 12;
  const BUG_FLEE_SECS = 2.5;
  function bugCatchChance(rarity, artistry, stress) {
    const base = BUG_BASE_CATCH[Math.min(2, rarity)];
    return Math.min(0.97, base + 0.55 * luck(artistry, stress));
  }

  // ---- 농장: 체력 = 추가 수확, 지성 = 작물 품질 ----
  /** 밭 4곳의 작물 (북서 밀, 북동 당근, 남서 딸기, 남동 호박). */
  const CROPS = [
    { name: '황금 밀', price: 45 },
    { name: '신선 당근', price: 40 },
    { name: '달콤 딸기', price: 55 },
    { name: '수확 호박', price: 65 },
  ];
  const QUALITY_PREFIX = ['', '상급 ', '특상 '];
  const QUALITY_MULT = [1.0, 1.6, 2.6];
  const QUALITY_WEIGHT = [70, 24, 6];
  const QUALITY_K = [0.0, 1.5, 4.0];
  const FARM_REGROW_SECS = 180;
  function cropIndexForTile(tx, ty) {
    const east = tx >= 57, south = ty >= 28;
    if (!east && !south) return 0;
    if (east && !south) return 1;
    if (!east && south) return 2;
    return 3;
  }
  function cropQualityWeights(intellect, stress) {
    const l = luck(intellect, stress);
    return QUALITY_WEIGHT.map((w, i) => w * (1 + QUALITY_K[i] * l));
  }
  /** 상급 이상 품질이 나올 확률. */
  function cropFineChance(intellect, stress) {
    const w = cropQualityWeights(intellect, stress);
    return (w[1] + w[2]) / (w[0] + w[1] + w[2]);
  }
  function cropPrice(cropIdx, quality) {
    return roundI(CROPS[Math.min(3, cropIdx)].price * QUALITY_MULT[Math.min(2, quality)]);
  }
  function cropItemName(cropIdx, quality) {
    return QUALITY_PREFIX[Math.min(2, quality)] + CROPS[Math.min(3, cropIdx)].name;
  }
  /** 한 번에 두 개를 수확할 확률 (5% ~ 65%). */
  function doubleHarvestChance(stamina, stress) {
    return Math.min(0.9, 0.05 + 0.6 * luck(stamina, stress));
  }

  // ---- 과일나무: 체력 = 열매 추가 ----
  const TREE_REGROW_SECS = 90;
  /** 사과, 복숭아, 오렌지, 솔방울 */
  const FRUIT_PRICES = [40, 50, 45, 20];
  function bonusFruitChance(stamina, stress) {
    return Math.min(0.9, 0.7 * luck(stamina, stress));
  }
  /** 나무를 흔들 때 덤으로 떨어지는 열매 수 (0~2). r1, r2 는 0.0 이상 1.0 미만의 난수. */
  function bonusFruitCount(stamina, stress, r1, r2) {
    const chance = bonusFruitChance(stamina, stress);
    if (r1 < chance) return r2 < chance * 0.5 ? 2 : 1;
    return 0;
  }

  // ---- 투기장: 체력 = 전투력, 기품·지성 = 보조 ----
  const ARENA_RANKS = [
    { name: '모래바람 수련생', power: 40, prize: 150 },
    { name: '사막 방랑 검객', power: 75, prize: 240 },
    { name: '오아시스 수호전사', power: 120, prize: 360 },
    { name: '황금 모래 기사단장', power: 180, prize: 520 },
    { name: '전설의 투기장 챔피언', power: 260, prize: 760 },
  ];
  const ARENA_WINS_TO_PROMOTE = 3;
  const ARENA_COOLDOWN_SECS = 12;
  const ARENA_STRESS_LIMIT = 85;
  const ARENA_STRESS_WIN = 5;
  const ARENA_STRESS_LOSE = 9;
  function arenaPower(stamina, grace, intellect, stress) {
    return (stamina + 0.35 * grace + 0.15 * intellect) * conditionMult(stress);
  }
  /** 전투력 차이에 따른 승률 (5% ~ 95%). 전투력이 상대와 같으면 50%. */
  function arenaWinChance(power, enemyPower) {
    const spread = enemyPower * 0.18 + 6;
    const p = 1 / (1 + Math.exp(-(power - enemyPower) / spread));
    return Math.min(0.95, Math.max(0.05, p));
  }
  function arenaConsolation(prize) { return round10(prize * 0.15); }

  // ---- 콘테스트: 종목별 능력치 점수 vs 리그 라이벌 ----
  const LEAGUES = [
    { name: '새싹컵', rival: 130, prize: 400 },
    { name: '브론즈컵', rival: 220, prize: 700 },
    { name: '실버컵', rival: 340, prize: 1100 },
    { name: '골드컵', rival: 500, prize: 1700 },
    { name: '전설컵', rival: 700, prize: 2600 },
  ];
  const CONTEST_MAX_TICKETS = 3;
  const CONTEST_SWING_LO = 0.94;
  const CONTEST_SWING_RANGE = 0.12;
  /** 종목 번호: 0 예술·음악, 1 매력·기품, 2 체력·무술, 3 지식 퀴즈. */
  function contestBaseScore(kindIdx, s) {
    if (kindIdx === 0) return 2 * s.artistry + s.charm + s.grace;
    if (kindIdx === 1) return 1.5 * s.charm + 1.5 * s.grace + s.social;
    if (kindIdx === 2) return 2 * s.stamina + s.grace + s.social;
    return 2 * s.intellect + s.grace + s.artistry;
  }
  /** r 은 0.0 이상 1.0 미만의 난수. 당일 컨디션에 따라 점수가 ±6% 흔들린다. */
  function contestPlayerScore(base, stress, r) {
    return roundI(base * conditionMult(stress) * (CONTEST_SWING_LO + CONTEST_SWING_RANGE * r));
  }
  function contestRivalScore(league, r) {
    return roundI(LEAGUES[Math.min(4, league)].rival * (CONTEST_SWING_LO + CONTEST_SWING_RANGE * r));
  }
  /** 예상 승률: 양쪽 난수를 40x40 격자로 훑어 이기는 칸의 비율을 센다. */
  function contestWinChance(base, stress, league) {
    const n = 40;
    let wins = 0;
    for (let i = 0; i < n; i++) {
      const mine = contestPlayerScore(base, stress, (i + 0.5) / n);
      for (let j = 0; j < n; j++) {
        if (mine >= contestRivalScore(league, (j + 0.5) / n)) wins++;
      }
    }
    return wins / (n * n);
  }
  function contestConsolation(prize) { return round10(prize * 0.2); }

  // ---- 설산 명상: 기품 = 스트레스 해소량 ----
  const MEDITATE_COOLDOWN_SECS = 40;
  function meditationRelief(grace) { return roundI(14 * (1 + 0.8 * eff(grace))); }

  // ---- 주민 우정: 사교 = 우정 획득, 매력 = 선물 ----
  const TALK_COOLDOWN_SECS = 25;
  const FRIEND_POINTS_PER_HEART = 20;
  const FRIEND_MAX_HEARTS = 5;
  const BEST_FRIEND_BONUS = 300;
  function friendshipGain(social) { return roundI(5 * (1 + 1.2 * eff(social))); }
  function friendshipHearts(points) {
    return Math.min(FRIEND_MAX_HEARTS, Math.floor(points / FRIEND_POINTS_PER_HEART));
  }
  function giftChance(charm, hearts) {
    return Math.min(0.8, 0.12 + 0.40 * eff(charm) + 0.04 * hearts);
  }
  function giftBells(charm, hearts) {
    return round10((50 + 25 * hearts) * (1 + eff(charm)));
  }

  // ---- 상점: 지성 = 판매가, 사교 = 구매 할인 ----
  function sellMult(intellect) { return 1 + 0.30 * eff(intellect); }
  function sellPrice(base, intellect) { return roundI(base * sellMult(intellect)); }
  function buyDiscount(social) { return 0.20 * eff(social); }
  function buyPrice(base, social) {
    return Math.max(10, round10(base * (1 - buyDiscount(social))));
  }

  // ---- 꽃 가꾸기 · 감정표현 · 집 꾸미기 · 이동 ----
  const FLOWER_DRY_SECS = 75;
  const BOUQUET_NAME = '향기로운 꽃다발';
  const BOUQUET_PRICE = 70;
  const EMOTE_COOLDOWN_SECS = 25;
  const DECOR_COOLDOWN_SECS = 20;
  function bouquetChance(artistry, stress) {
    return Math.min(0.9, 0.10 + 0.5 * luck(artistry, stress));
  }
  /** 이동 속도 배율: 체력이 높을수록 빨라지고(최대 +20%), 지쳤을 때는 10% 느려진다. */
  function moveSpeedMult(stamina, stress) {
    const tired = stress >= 75 ? 0.9 : 1.0;
    return (1 + 0.20 * eff(stamina)) * tired;
  }

  // ---- 섬 활동의 "보람": 작은 성장과 스트레스 해소 ----
  /** 같은 종류의 섬 활동은 이 시간(초)에 한 번만 능력치·스트레스에 반영된다. */
  const PRACTICE_COOLDOWN_SECS = 10;
  const PRACTICE_NAMES = ['낚시', '나비 채집', '농장 수확', '나무 흔들기', '꽃 물주기'];
  /** 활동별 변화량 [체력, 지성, 감성, 매력, 사교, 기품, 스트레스] */
  const PRACTICE_GAINS = [
    [0, 0, 0, 0, 0, 1, -3],
    [0, 0, 1, 0, 0, 0, -3],
    [1, 0, 0, 0, 0, 0, -2],
    [1, 0, 0, 0, 0, 0, -1],
    [0, 0, 1, 0, 0, 0, -2],
  ];
  const GAIN_TALK = [0, 0, 0, 0, 1, 0, -2];
  const GAIN_NEW_HEART = [0, 0, 0, 2, 2, 0, 0];
  const GAIN_MEDITATE = [0, 1, 1, 0, 0, 0, 0];
  const GAIN_EMOTE = [0, 0, 0, 1, 1, 0, -1];
  const GAIN_DECOR = [0, 0, 1, 0, 0, 1, -2];
  const GAIN_ARENA_WIN = [2, 0, 0, 0, 0, 1, 0];
  const GAIN_ARENA_LOSE = [1, 0, 0, 0, 0, 0, 0];
  const CONTEST_WIN_PRIMARY = 4;
  const CONTEST_LOSE_PRIMARY = 1;
  const GAIN_CONTEST_WIN = [0, 0, 0, 1, 0, 2, -12];
  const CONTEST_LOSE_STRESS = 6;

  // ---- 두 구현(Rust / JS) 비교용 덤프 ----
  const PARITY_STATS = [0, 19, 20, 25, 40, 59, 60, 90, 110, 140, 170, 249, 250, 350, 500, 999];
  const PARITY_STRESS = [0, 24, 25, 49, 50, 74, 75, 100];

  /** 능력치·스트레스 격자에 대한 모든 공식의 결과. src/balance.rs 의 parity_dump() 와 같아야 한다. */
  function parityDump() {
    const byStat = PARITY_STATS.map(s => {
      const hearts = [];
      for (let h = 0; h <= FRIEND_MAX_HEARTS; h++) {
        hearts.push({ giftChance: giftChance(s, h), giftBells: giftBells(s, h) });
      }
      return {
        stat: s,
        eff: eff(s),
        grade: grade(s),
        nextGradeAt: nextGradeAt(s),
        tuition: [tuition(120, s), tuition(140, s), tuition(130, s), tuition(100, s)],
        learnMult: learnMult(s),
        scaledGain: [scaledGain(9, s), scaledGain(8, s), scaledGain(4, s), scaledGain(1, s), scaledGain(0, s)],
        jobPay: [jobPay(220, s), jobPay(250, s), jobPay(200, s), jobPay(240, s)],
        stressResist: stressResist(s),
        stressGain: [stressGain(9, s), stressGain(6, s), stressGain(5, s), stressGain(-24, s)],
        eventChance: eventChance(s),
        eventBells: eventBells(s),
        biteWindow: [biteWindow(0, s), biteWindow(1, s), biteWindow(2, s)],
        meditationRelief: meditationRelief(s),
        friendshipGain: friendshipGain(s),
        hearts,
        sellPrice: [sellPrice(20, s), sellPrice(55, s), sellPrice(450, s), sellPrice(560, s)],
        buyPrice: [buyPrice(150, s), buyPrice(250, s), buyPrice(450, s)],
      };
    });

    const byStatStress = [];
    for (const s of PARITY_STATS) {
      for (const st of PARITY_STRESS) {
        const view = {
          stamina: s,
          intellect: Math.max(10, Math.floor(s / 2)),
          artistry: s,
          charm: Math.max(10, Math.floor(s * 3 / 4)),
          social: 30,
          grace: Math.max(10, Math.floor(s / 3)),
          stress: st,
        };
        const power = arenaPower(view.stamina, view.grace, view.intellect, st);
        const contests = [];
        for (let k = 0; k < 4; k++) {
          const base = contestBaseScore(k, view);
          contests.push({
            base,
            scoreLo: contestPlayerScore(base, st, 0.0),
            scoreHi: contestPlayerScore(base, st, 0.999),
            winChance: LEAGUES.map((_, lg) => contestWinChance(base, st, lg)),
          });
        }
        byStatStress.push({
          stat: s,
          stress: st,
          condition: condition(st),
          luck: luck(s, st),
          fishWeights: [fishWeights(0, s, st), fishWeights(1, s, st), fishWeights(2, s, st)],
          fishRare: [fishRareChance(0, s, st), fishRareChance(1, s, st), fishRareChance(2, s, st)],
          fishExpected: [fishExpectedPrice(0, s, st), fishExpectedPrice(1, s, st), fishExpectedPrice(2, s, st)],
          bugCatch: [bugCatchChance(0, s, st), bugCatchChance(1, s, st), bugCatchChance(2, s, st)],
          cropQuality: cropQualityWeights(s, st),
          cropFine: cropFineChance(s, st),
          doubleHarvest: doubleHarvestChance(s, st),
          bonusFruit: bonusFruitChance(s, st),
          bonusFruitCount: [
            bonusFruitCount(s, st, 0.05, 0.05),
            bonusFruitCount(s, st, 0.30, 0.10),
            bonusFruitCount(s, st, 0.30, 0.40),
            bonusFruitCount(s, st, 0.75, 0.01),
          ],
          bouquet: bouquetChance(s, st),
          moveSpeed: moveSpeedMult(s, st),
          arenaPower: power,
          arenaWin: ARENA_RANKS.map(r => arenaWinChance(power, r.power)),
          contests,
        });
      }
    }

    const picks = [];
    for (let i = 0; i < 20; i++) {
      const r = i / 20;
      picks.push([
        pickWeighted(fishWeights(0, 25, 10), r),
        pickWeighted(fishWeights(2, 300, 10), r),
        pickWeighted(cropQualityWeights(140, 30), r),
      ]);
    }

    const crops = [];
    for (let c = 0; c < 4; c++) for (let q = 0; q < 3; q++) crops.push([cropItemName(c, q), cropPrice(c, q)]);

    return {
      tables: {
        gradeMin: GRADE_MIN,
        gradeNames: GRADE_NAMES,
        classTierNames: CLASS_TIER_NAMES,
        tuitionMult: TUITION_MULT,
        fish: FISH.map(pool => pool.map(f => [f.name, f.price, f.rarity, f.weight])),
        fishOld: FISH_OLD_PRICES,
        bugOld: BUG_OLD_PRICES,
        keptPrice: [['붕어', 40], ['붕어', 20], ['붕어', 41], ['전설의 황금 참치', 1500], ['전설의 황금 참치', 660], ['모르포나비', 480], ['모르포나비', 270], ['모르포나비', 1], ['노랑나비', 90], ['사과', 40], ['없는 것', 40]].map(([n, p]) => keptPrice(n, p)),
        bugs: BUGS.map(b => [b.name, b.price, b.rarity]),
        crops,
        fruitPrices: FRUIT_PRICES,
        arena: ARENA_RANKS.map(r => [r.name, r.power, r.prize, arenaConsolation(r.prize)]),
        leagues: LEAGUES.map(l => [l.name, l.rival, l.prize, contestConsolation(l.prize)]),
        timers: {
          fishWait: [FISH_WAIT_MIN, FISH_WAIT_MAX],
          bugRespawn: BUG_RESPAWN_SECS,
          bugFlee: BUG_FLEE_SECS,
          farmRegrow: FARM_REGROW_SECS,
          treeRegrow: TREE_REGROW_SECS,
          arenaCooldown: ARENA_COOLDOWN_SECS,
          meditateCooldown: MEDITATE_COOLDOWN_SECS,
          talkCooldown: TALK_COOLDOWN_SECS,
          flowerDry: FLOWER_DRY_SECS,
          emoteCooldown: EMOTE_COOLDOWN_SECS,
          decorCooldown: DECOR_COOLDOWN_SECS,
        },
        gains: {
          practiceCooldown: PRACTICE_COOLDOWN_SECS,
          practiceNames: PRACTICE_NAMES,
          practice: PRACTICE_GAINS,
          talk: GAIN_TALK,
          newHeart: GAIN_NEW_HEART,
          meditate: GAIN_MEDITATE,
          emote: GAIN_EMOTE,
          decor: GAIN_DECOR,
          arenaWin: GAIN_ARENA_WIN,
          arenaLose: GAIN_ARENA_LOSE,
          contestWinPrimary: CONTEST_WIN_PRIMARY,
          contestLosePrimary: CONTEST_LOSE_PRIMARY,
          contestWin: GAIN_CONTEST_WIN,
          contestLoseStress: CONTEST_LOSE_STRESS,
        },
        misc: {
          arenaWinsToPromote: ARENA_WINS_TO_PROMOTE,
          arenaStressLimit: ARENA_STRESS_LIMIT,
          arenaStress: [ARENA_STRESS_WIN, ARENA_STRESS_LOSE],
          contestMaxTickets: CONTEST_MAX_TICKETS,
          friendPointsPerHeart: FRIEND_POINTS_PER_HEART,
          friendMaxHearts: FRIEND_MAX_HEARTS,
          bestFriendBonus: BEST_FRIEND_BONUS,
          bouquet: [BOUQUET_NAME, BOUQUET_PRICE],
        },
      },
      byStat,
      byStatStress,
      picks,
    };
  }

  const api = {
    eff, roundI, round10,
    CONDITION_MULT, CONDITION_NAMES, condition, conditionMult, conditionName, luck,
    GRADE_MIN, GRADE_NAMES, CLASS_TIER_NAMES, TUITION_MULT, grade, nextGradeAt,
    tuition, learnMult, scaledGain, jobPay, stressResist, stressGain, eventChance, eventBells,
    FISH_SPOT_NAMES, RARITY_NAMES, FISH_RARITY_K, FISH, FISH_OLD_PRICES, BUG_OLD_PRICES, keptPrice, FISH_WAIT_MIN, FISH_WAIT_MAX, BITE_WINDOW_BASE,
    fishWeights, pickWeighted, fishRareChance, fishExpectedPrice, biteWindow,
    BUGS, BUG_BASE_CATCH, BUG_RESPAWN_SECS, BUG_FLEE_SECS, bugCatchChance,
    CROPS, QUALITY_PREFIX, QUALITY_MULT, QUALITY_WEIGHT, QUALITY_K, FARM_REGROW_SECS,
    cropIndexForTile, cropQualityWeights, cropFineChance, cropPrice, cropItemName, doubleHarvestChance,
    TREE_REGROW_SECS, FRUIT_PRICES, bonusFruitChance, bonusFruitCount,
    ARENA_RANKS, ARENA_WINS_TO_PROMOTE, ARENA_COOLDOWN_SECS, ARENA_STRESS_LIMIT, ARENA_STRESS_WIN, ARENA_STRESS_LOSE,
    arenaPower, arenaWinChance, arenaConsolation,
    LEAGUES, CONTEST_MAX_TICKETS, CONTEST_SWING_LO, CONTEST_SWING_RANGE,
    contestBaseScore, contestPlayerScore, contestRivalScore, contestWinChance, contestConsolation,
    MEDITATE_COOLDOWN_SECS, meditationRelief,
    TALK_COOLDOWN_SECS, FRIEND_POINTS_PER_HEART, FRIEND_MAX_HEARTS, BEST_FRIEND_BONUS,
    friendshipGain, friendshipHearts, giftChance, giftBells,
    sellMult, sellPrice, buyDiscount, buyPrice,
    FLOWER_DRY_SECS, BOUQUET_NAME, BOUQUET_PRICE, EMOTE_COOLDOWN_SECS, DECOR_COOLDOWN_SECS,
    bouquetChance, moveSpeedMult,
    PRACTICE_COOLDOWN_SECS, PRACTICE_NAMES, PRACTICE_GAINS,
    GAIN_TALK, GAIN_NEW_HEART, GAIN_MEDITATE, GAIN_EMOTE, GAIN_DECOR, GAIN_ARENA_WIN, GAIN_ARENA_LOSE,
    CONTEST_WIN_PRIMARY, CONTEST_LOSE_PRIMARY, GAIN_CONTEST_WIN, CONTEST_LOSE_STRESS,
    PARITY_STATS, PARITY_STRESS, parityDump,
  };

  root.LeafBalance = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
