/* 나뭇잎 섬 남쪽 섬마을 음악당 - 규칙과 표 (웹 버전)
 *
 * 남쪽 다도해 한가운데 섬마을의 음악당에서 여섯 가지 악기를 연주한다.
 * 1. 악기 여섯 가지: 육성 능력치 하나마다 악기 하나 (젬베·실로폰·우쿨렐레·오카리나·핸드벨·하프).
 *    그 능력치가 높을수록 박자 판정이 너그러워진다. 두 가지는 처음부터 있고 나머지는 벨로 산다.
 * 2. 자유 연주: 1~5 키(또는 패드)로 마음껏 연주한다. 같은 섬마을에 있는 친구에게도 소리가 들린다.
 * 3. 곡 연주: 떨어지는 음표가 선에 닿을 때 누르는 박자 놀이. 등급(S~D)에 따라 관객의 팁·능력치·
 *    스트레스 회복·숙련도를 받는다. 공연 뒤 관객은 잠시 쉬고, 그동안 연주하면 '연습'(숙련도만 절반).
 * 4. 숙련도: 악기마다 입문 → 초보 → 중급 → 숙련 → 명인. 오르면 판정과 팁이 좋아지고 어려운 곡이 열린다.
 *
 * 여기에는 계산과 문구만 있고 화면·입력·소리·저장은 game.js 와 audio.js 가 맡는다.
 * 데스크톱 버전의 src/music.rs 와 반드시 같은 값을 내야 한다.
 * (tools/balance_check.mjs 가 데스크톱의 --music-dump 출력과 parityDump() 를 비교한다.)
 */
(function (root) {
  'use strict';
  /** 벨 액수는 어디서나 세 자리마다 쉼표를 찍는다 (윗줄의 벨 표시와 같은 모양) */
  function fmtBell(n) { return String(Math.trunc(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  const B = (typeof module !== 'undefined' && module.exports && typeof require === 'function')
    ? require('./balance.js')
    : root.LeafBalance;

  // ---- 섬마을 음악당과 악사의 자리 (타일 좌표) ----
  const NPC_NAME = '섬마을 악사 소라';
  const PLACE_NAME = '섬마을 음악당';
  /** 음악당 무대(나무 마루)의 한가운데: 남쪽 관문섬의 북서쪽 */
  const STAGE_SPOT = [29.15, 41.55];
  /** 무대 마루의 절반 크기 [가로, 세로] (타일) */
  const STAGE_HALF = [1.2, 0.55];
  /** 공연할 때 플레이어가 서는 자리 (무대 한가운데) */
  const PLAY_SPOT = [29.15, 41.5];
  /** 악사 소라가 서 있는 자리: 무대 오른쪽, 마을 부두에서 내려오는 길목 */
  const NPC_SPOT = [30.95, 41.3];
  /** 공연을 들으러 모이는 관객의 자리 (앞줄 셋은 무대를 보고, 양옆 둘은 이쪽을 본다) */
  const AUDIENCE_SPOTS = [[28.35, 42.8], [29.15, 42.95], [29.95, 42.8], [27.7, 42.25], [30.6, 42.25]];
  /** 악사에게 말을 걸 수 있는 거리 (픽셀) */
  const TALK_REACH = 76;
  /** 악사의 모습: 리본 핀, 하늘색 목도리 (캐릭터 파츠 번호) */
  const NPC_LOOK = { bodyStyle: 1, hat: 4, facePart: 0, backPart: 0, scarfStyle: 3 };

  const STAT_NAMES = ['체력', '지성', '감성', '매력', '사교', '기품'];

  // ---- 악기 여섯 가지 (능력치 번호와 같은 순서) ----
  /** hz: 패드 1~5 의 음높이 (모두 다 장조 5음 음계라 함께 연주해도 어울린다. 젬베는 북의 높낮이) */
  const INSTRUMENTS = [
    {
      name: '젬베', stat: 0, price: 0, color: '#c8743c', sound: 'drum',
      hz: [98, 130.81, 174.61, 220, 293.66],
      desc: '손바닥으로 두드리는 나무 북이에요. 힘찬 박자는 체력에서 나와요.',
    },
    {
      name: '실로폰', stat: 1, price: 400, color: '#e2a43a', sound: 'mallet',
      hz: [523.25, 587.33, 659.25, 783.99, 880],
      desc: '나무 건반을 채로 두드려요. 정확한 박자는 지성에서 나와요.',
    },
    {
      name: '우쿨렐레', stat: 2, price: 0, color: '#e07a5f', sound: 'pluck',
      hz: [261.63, 293.66, 329.63, 392, 440],
      desc: '네 줄을 튕기는 작은 기타예요. 고운 음색은 감성에서 나와요.',
    },
    {
      name: '오카리나', stat: 3, price: 700, color: '#5f9fd6', sound: 'wind',
      hz: [392, 440, 523.25, 587.33, 659.25],
      desc: '흙으로 빚은 둥근 피리예요. 듣는 이를 사로잡는 소리는 매력에서 나와요.',
    },
    {
      name: '핸드벨', stat: 4, price: 1000, color: '#d9b330', sound: 'bell',
      hz: [1046.5, 1174.66, 1318.51, 1567.98, 1760],
      desc: '흔들어 울리는 작은 종이에요. 다 함께 맞추는 박자는 사교에서 나와요.',
    },
    {
      name: '하프', stat: 5, price: 1600, color: '#a77bd6', sound: 'harp',
      hz: [196, 220, 261.63, 293.66, 329.63],
      desc: '줄을 쓸어 내리는 우아한 현악기예요. 기품 있는 연주는 기품에서 나와요.',
    },
  ];
  const LANES = 5;
  const LANE_COLORS = ['#ff8fa3', '#ffc46b', '#8fd694', '#7cc3f2', '#c49cf0'];

  // ---- 곡 (모두 이 게임을 위해 새로 지은 짧은 가락) ----
  /** notes: [반 박자 위치, 패드 번호(0~4)] */
  const SONGS = [
    {
      name: '파도 자장가', stars: 1, bpm: 84, level: 0, bells: 80, xp: 20,
      notes: [[0, 2], [2, 3], [4, 4], [6, 3], [8, 2], [10, 1], [12, 0], [16, 1], [18, 2], [20, 3], [22, 2], [24, 1], [26, 0], [28, 1], [30, 0]],
    },
    {
      name: '야자수 산책', stars: 1, bpm: 100, level: 0, bells: 90, xp: 22,
      notes: [[0, 0], [2, 2], [4, 3], [6, 2], [8, 4], [10, 3], [12, 2], [16, 1], [18, 2], [20, 3], [22, 4], [24, 3], [25, 2], [26, 1], [28, 0]],
    },
    {
      name: '등대 불빛 왈츠', stars: 2, bpm: 120, level: 1, bells: 140, xp: 32,
      notes: [[0, 0], [2, 2], [4, 3], [6, 4], [10, 3], [12, 2], [14, 3], [16, 2], [18, 1], [24, 1], [26, 2], [28, 3], [30, 4], [32, 3], [34, 4], [36, 3], [38, 2], [40, 1], [42, 0]],
    },
    {
      name: '산호초 댄스', stars: 2, bpm: 112, level: 1, bells: 150, xp: 34,
      notes: [
        [0, 0], [1, 0], [2, 2], [4, 3], [5, 2], [6, 3], [8, 4], [10, 3], [11, 2], [12, 1], [14, 2],
        [16, 0], [17, 0], [18, 2], [20, 3], [21, 4], [22, 3], [24, 2], [26, 1], [27, 2], [28, 0],
        [32, 4], [33, 4], [34, 3], [36, 2], [37, 3], [38, 4], [40, 3], [42, 2], [43, 1], [44, 0],
      ],
    },
    {
      name: '별빛 바다', stars: 3, bpm: 126, level: 2, bells: 220, xp: 48,
      notes: [
        [0, 0], [1, 2], [2, 3], [3, 4], [4, 3], [5, 2], [6, 1], [7, 2],
        [8, 0], [9, 2], [10, 3], [11, 4], [12, 4], [14, 3],
        [16, 1], [17, 2], [18, 3], [19, 4], [20, 3], [21, 2], [22, 1], [23, 0],
        [24, 1], [25, 2], [26, 3], [28, 0], [28, 4],
        [32, 2], [33, 3], [34, 4], [35, 3], [36, 2], [37, 1], [38, 2], [39, 3],
        [40, 4], [42, 3], [43, 2], [44, 1], [46, 0], [46, 2],
      ],
    },
    {
      name: '섬마을 행진곡', stars: 3, bpm: 132, level: 2, bells: 240, xp: 50,
      notes: [
        [0, 0], [2, 0], [3, 1], [4, 2], [6, 2], [7, 3], [8, 4], [10, 3], [11, 2], [12, 3], [14, 1],
        [16, 0], [18, 0], [19, 1], [20, 2], [22, 3], [23, 4], [24, 4], [26, 3], [27, 2], [28, 1], [30, 0], [30, 2],
        [32, 4], [33, 3], [34, 4], [35, 3], [36, 2], [38, 3], [39, 2], [40, 1], [41, 2], [42, 3], [43, 4], [44, 2], [46, 0], [46, 4],
      ],
    },
  ];

  // ---- 시간 ----
  /** 첫 음까지 준비하는 시간 (초) */
  const INTRO_SECS = 2.4;
  /** 음표가 맨 위에서 판정선까지 내려오는 시간 (초) */
  const LEAD_SECS = 1.6;
  /** 마지막 음 뒤 결과가 나오기까지 (초) */
  const OUTRO_SECS = 1.2;
  /** 결과 현수막을 보여 주는 시간 (초) */
  const RESULT_SECS = 3.5;
  /** 공연 뒤 관객이 쉬는 시간 (초). 그동안 연주하면 연습으로 친다. */
  const AUDIENCE_REST_SECS = 90;
  /** 다른 사람이 이 시간 안에 섬마을에서 연주했으면 함께 연주한 것(합주)으로 친다 (초) */
  const JAM_SECS = 8;

  // ---- 판정 ----
  const PERFECT_BASE = 0.055;
  const GOOD_BASE = 0.13;
  /** 판정 여유: 악기 능력치 효과율 x 60% 만큼, 숙련 단계마다 8% 만큼 넓어진다. */
  const WINDOW_STAT_BONUS = 0.6;
  const WINDOW_LEVEL_BONUS = 0.08;
  const JUDGE_NAMES = ['놓침', '좋아요', '완벽해요'];
  const NOTE_POINTS = [0, 60, 100];

  // ---- 등급 (0 D ~ 4 S) ----
  const GRADE_NAMES = ['D', 'C', 'B', 'A', 'S'];
  const GRADE_MIN = [0, 0.5, 0.7, 0.85, 0.95];
  const GRADE_TIP = [0.2, 0.5, 0.8, 1.0, 1.3];
  const GRADE_STAT = [0, 1, 1, 2, 3];
  const GRADE_STRESS = [0, -2, -3, -4, -6];
  const GRADE_XP = [0.5, 0.75, 1.0, 1.25, 1.5];
  /** 팁: 매력 효과율 x 50%, 숙련 단계마다 10%, 한 번도 놓치지 않으면(풀콤보) 10% 더 */
  const TIP_CHARM_BONUS = 0.5;
  const TIP_LEVEL_BONUS = 0.1;
  const FULL_COMBO_BONUS = 0.1;
  /** 합주: 팁 15% + 사교 효과율 x 25% */
  const JAM_BASE = 0.15;
  const JAM_SOCIAL = 0.25;
  /** 연습(관객이 쉬는 동안)은 숙련도만 절반 */
  const PRACTICE_XP = 0.5;

  // ---- 숙련도 ----
  const LEVEL_NAMES = ['입문', '초보', '중급', '숙련', '명인'];
  const LEVEL_XP = [0, 60, 180, 400, 800];

  function roundI(x) { return Math.floor(x + 0.5); }
  function round10(x) { return roundI(x / 10) * 10; }
  function pct(x) { return roundI(x * 100); }
  /** 소수 둘째 자리까지 (두 버전이 똑같이 반올림하도록 직접 만든다) */
  function fixed2(x) {
    const n = Math.floor(x * 100 + 0.5);
    const frac = n % 100;
    return `${Math.floor(n / 100)}.${frac < 10 ? '0' : ''}${frac}`;
  }

  // ---- 한국어 조사 (받침에 따라) ----
  function batchim(word) {
    const s = String(word);
    if (!s.length) return 0;
    const c = s.charCodeAt(s.length - 1);
    if (c < 0xac00 || c > 0xd7a3) return 0;
    return (c - 0xac00) % 28;
  }
  /** 을/를 */
  function eul(word) { return batchim(word) ? '을' : '를'; }
  /** 은/는 */
  function eun(word) { return batchim(word) ? '은' : '는'; }
  /** 으로/로 (받침이 없거나 ㄹ 받침이면 '로') */
  function ro(word) { const b = batchim(word); return b === 0 || b === 8 ? '로' : '으로'; }

  // ---- 판정 계산 ----
  function windowMult(stat, level) {
    return 1 + WINDOW_STAT_BONUS * B.eff(stat) + WINDOW_LEVEL_BONUS * level;
  }
  function perfectWindow(stat, level) { return PERFECT_BASE * windowMult(stat, level); }
  function goodWindow(stat, level) { return GOOD_BASE * windowMult(stat, level); }
  /** 박자와의 차이(초)를 판정한다: 2 완벽, 1 좋아요, 0 놓침(판정 밖) */
  function judge(dt, stat, level) {
    const a = Math.abs(dt);
    if (a <= perfectWindow(stat, level)) return 2;
    if (a <= goodWindow(stat, level)) return 1;
    return 0;
  }

  function halfBeatSecs(bpm) { return 30 / bpm; }
  /** 곡의 음표 시각 (곡을 시작한 때부터 초) */
  function noteTimes(song) {
    const s = SONGS[song];
    const hb = halfBeatSecs(s.bpm);
    return s.notes.map(n => INTRO_SECS + n[0] * hb);
  }
  /** 곡이 끝나 결과가 나오는 시각 (초) */
  function songEnd(song) {
    const t = noteTimes(song);
    return t[t.length - 1] + OUTRO_SECS;
  }

  function accuracy(perfect, good, total) {
    if (total <= 0) return 0;
    return (perfect * NOTE_POINTS[2] + good * NOTE_POINTS[1]) / (total * 100);
  }
  function gradeFor(acc) {
    let g = 0;
    for (let i = 0; i < GRADE_MIN.length; i++) if (acc >= GRADE_MIN[i]) g = i;
    return g;
  }

  function jamMult(social) { return 1 + JAM_BASE + JAM_SOCIAL * B.eff(social); }

  // ---- 연주 한 판 (song 이 -1 이면 자유 연주) ----
  /** stat·level: 그 악기의 능력치와 숙련 단계 (연주하는 동안 바뀌지 않는다) */
  function newSession(inst, song, practice, stat, level) {
    const times = song >= 0 ? noteTimes(song) : [];
    return {
      inst, song, practice: !!practice, stat, level, goodWin: goodWindow(stat, level),
      times, lanes: song >= 0 ? SONGS[song].notes.map(n => n[1]) : [],
      judged: times.map(() => -1),
      perfect: 0, good: 0, miss: 0, combo: 0, maxCombo: 0,
      last: -1, lastLane: -1, lastAt: -1,
    };
  }
  /** 패드를 눌렀을 때: 그 패드의 판정 안에 있는 가장 가까운 음표를 판정한다. 2 완벽, 1 좋아요, -1 판정할 음표 없음 */
  function press(sess, lane, t) {
    let best = -1, bestD = Infinity;
    for (let i = 0; i < sess.times.length; i++) {
      if (sess.judged[i] !== -1 || sess.lanes[i] !== lane) continue;
      const d = Math.abs(t - sess.times[i]);
      if (d <= sess.goodWin && d < bestD) { best = i; bestD = d; }
    }
    if (best < 0) return -1;
    const j = Math.max(1, judge(t - sess.times[best], sess.stat, sess.level));
    sess.judged[best] = j;
    if (j === 2) sess.perfect += 1; else sess.good += 1;
    sess.combo += 1;
    if (sess.combo > sess.maxCombo) sess.maxCombo = sess.combo;
    sess.last = j; sess.lastLane = lane; sess.lastAt = t;
    return j;
  }
  /** 판정선을 지나친 음표를 놓친 것으로 한다. 이번에 놓친 개수를 돌려준다. */
  function tick(sess, t) {
    let missed = 0;
    for (let i = 0; i < sess.times.length; i++) {
      if (sess.judged[i] === -1 && t > sess.times[i] + sess.goodWin) {
        sess.judged[i] = 0;
        sess.miss += 1;
        sess.combo = 0;
        sess.last = 0; sess.lastLane = sess.lanes[i]; sess.lastAt = t;
        missed += 1;
      }
    }
    return missed;
  }
  function sessionDone(sess, t) { return sess.song >= 0 && t >= songEnd(sess.song); }

  /** 공연 한 번의 보상. practice 면 숙련도만 절반으로 받는다. */
  function reward(song, grade, charm, social, stress, level, jam, fullCombo, practice) {
    const s = SONGS[song];
    const g = Math.max(0, Math.min(GRADE_NAMES.length - 1, grade));
    let xp = s.xp * GRADE_XP[g];
    if (practice) xp *= PRACTICE_XP;
    if (practice) return { bells: 0, stat: 0, stress: 0, xp: roundI(xp) };
    let m = s.bells;
    m *= GRADE_TIP[g];
    m *= 1 + TIP_CHARM_BONUS * B.eff(charm);
    m *= 1 + TIP_LEVEL_BONUS * level;
    m *= B.conditionMult(stress);
    if (jam) m *= jamMult(social);
    if (fullCombo) m *= 1 + FULL_COMBO_BONUS;
    return { bells: round10(m), stat: GRADE_STAT[g], stress: GRADE_STRESS[g], xp: roundI(xp) };
  }

  function levelFor(xp) {
    let l = 0;
    for (let i = 0; i < LEVEL_XP.length; i++) if (xp >= LEVEL_XP[i]) l = i;
    return l;
  }
  /** 다음 숙련 단계에 필요한 숙련도 (최고 단계면 -1) */
  function nextLevelAt(xp) {
    const l = levelFor(xp);
    return l + 1 < LEVEL_XP.length ? LEVEL_XP[l + 1] : -1;
  }

  // ---- 진행 상황 ----
  function emptyState() {
    return {
      owned: INSTRUMENTS.map(it => it.price === 0),
      xp: INSTRUMENTS.map(() => 0),
      best: INSTRUMENTS.map(() => SONGS.map(() => -1)),
      shows: 0,
      met: false,
    };
  }
  function normalizeState(raw) {
    const d = emptyState();
    if (!raw || typeof raw !== 'object') return d;
    const int = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo; };
    if (Array.isArray(raw.owned)) d.owned = d.owned.map((o, i) => o || raw.owned[i] === true);
    if (Array.isArray(raw.xp)) d.xp = d.xp.map((_, i) => int(raw.xp[i], 0, 999999));
    if (Array.isArray(raw.best)) {
      d.best = d.best.map((row, i) => row.map((_, s) => (Array.isArray(raw.best[i]) ? int(raw.best[i][s] ?? -1, -1, GRADE_NAMES.length - 1) : -1)));
    }
    d.shows = int(raw.shows, 0, 999999);
    d.met = raw.met === true;
    return d;
  }
  function ownedCount(state) { return state.owned.filter(Boolean).length; }
  function instLevel(state, inst) { return levelFor(state.xp[inst]); }

  /** 그 악기로 그 곡을 연주할 수 있으면 '', 아니면 까닭 */
  function playBlock(state, inst, song) {
    if (!state.owned[inst]) return notOwnedText(inst);
    if (song >= 0 && instLevel(state, inst) < SONGS[song].level) return songLockText(song);
    return '';
  }

  /** 악기를 산다. { ok, bells, msg } (ok 이면 state.owned 가 바뀐다) */
  function buy(state, inst, bells) {
    const it = INSTRUMENTS[inst];
    if (state.owned[inst]) return { ok: false, bells, msg: `${it.name}${eun(it.name)} 이미 가지고 있어요!` };
    if (bells < it.price) return { ok: false, bells, msg: noMoneyText(inst, bells) };
    state.owned[inst] = true;
    return { ok: true, bells: bells - it.price, msg: boughtText(inst) };
  }

  /**
   * 곡 연주를 마친다: 등급과 보상을 정하고 진행 상황(state)을 바꾼다.
   * 벨과 능력치는 돌려준 값을 화면 쪽에서 더한다 (bells, gain).
   * stats: { stamina, intellect, artistry, charm, social, grace, stress }
   */
  function finish(state, inst, song, perfect, good, miss, stats, jam, practice, playerName) {
    const it = INSTRUMENTS[inst], s = SONGS[song];
    const total = perfect + good + miss;
    const acc = accuracy(perfect, good, total);
    const grade = gradeFor(acc);
    const fullCombo = total > 0 && miss === 0;
    const levelBefore = instLevel(state, inst);
    const rw = reward(song, grade, stats.charm, stats.social, stats.stress, levelBefore, jam, fullCombo, practice);
    const gain = [0, 0, 0, 0, 0, 0, 0];
    gain[it.stat] = rw.stat;
    gain[6] = rw.stress;
    state.xp[inst] += rw.xp;
    const levelAfter = instLevel(state, inst);
    const levelUp = levelAfter > levelBefore ? levelAfter : -1;
    const oldBest = state.best[inst][song];
    const newBest = !practice && grade > oldBest;
    if (newBest) state.best[inst][song] = grade;
    if (!practice) state.shows += 1;
    const diary = [];
    let trophy = '';
    if (levelUp >= 0) {
      diary.push(levelDiary(inst, levelUp));
      if (levelUp === LEVEL_NAMES.length - 1) trophy = masterTrophy(inst);
    }
    if (!practice && grade === GRADE_NAMES.length - 1 && oldBest < grade) diary.push(firstSDiary(inst, song));
    const jamOn = !!jam && !practice;
    let toast;
    if (practice) toast = `'${s.name}' 연습 ${GRADE_NAMES[grade]} 등급 · 숙련도 +${rw.xp} (관객이 쉬는 중이라 팁은 없어요)`;
    else {
      toast = `'${s.name}' ${GRADE_NAMES[grade]} 등급! 팁 +${fmtBell(rw.bells)}벨 · ${gainText(gain)} · 숙련도 +${rw.xp}`;
      if (fullCombo) toast += ' · 풀콤보!';
      if (jamOn) toast += ` · 합주 보너스 +${pct(jamMult(stats.social) - 1)}%`;
    }
    if (levelUp >= 0) toast += levelUpNote(inst, levelUp);
    const chat = practice ? '' : resultChat(playerName, inst, song, grade, fullCombo);
    return {
      grade, acc, fullCombo, practice: !!practice, jam: jamOn,
      bells: rw.bells, gain, xp: rw.xp, levelUp, trophy, newBest, toast, chat, diary,
    };
  }

  // ---- 문구 ----
  function gainText(g) {
    const names = [...STAT_NAMES, '스트레스'];
    const parts = [];
    for (let i = 0; i < 7; i++) {
      if (g[i] > 0) parts.push(`${names[i]}+${g[i]}`);
      else if (g[i] < 0) parts.push(`${names[i]}${g[i]}`);
    }
    return parts.length ? parts.join(' ') : '변화 없음';
  }

  const MSG_AWAY = '악기 연주는 남쪽 섬마을에 가야 할 수 있어요! 미니맵이나 위쪽의 지역 이름을 눌러 남쪽 다도해로 이동해 보세요.';
  const MSG_BUSY = '육성 스케줄을 진행하는 동안에는 연주할 수 없어요. 스케줄이 끝나면 다시 와 주세요!';
  const MSG_STOPPED = '연주를 멈췄어요. 다음에는 끝까지 들려주세요!';
  const MSG_FREE_END = '자유 연주를 마쳤어요.';
  const HINT_NPC = '섬마을 악사 소라와 이야기하기 (Space/E) · 악기 연주 (M)';

  function notOwnedText(inst) {
    const it = INSTRUMENTS[inst];
    return `${it.name}${eun(it.name)} 아직 없어요. 섬마을 음악당 창에서 ${fmtBell(it.price)}벨에 살 수 있어요.`;
  }
  function songLockText(song) {
    return `악기 숙련도가 '${LEVEL_NAMES[SONGS[song].level]}' 이상이면 연주할 수 있어요.`;
  }
  function noMoneyText(inst, bells) {
    const it = INSTRUMENTS[inst];
    return `벨이 모자라요! ${it.name}${eun(it.name)} ${fmtBell(it.price)}벨이에요 (지금 ${fmtBell(bells)}벨).`;
  }
  function boughtText(inst) {
    const it = INSTRUMENTS[inst];
    return `${it.name}${eul(it.name)} 샀어요! 섬마을 음악당에서 바로 연주해 보세요.`;
  }
  function restText(secs) {
    return `관객이 쉬는 중 (${Math.ceil(secs)}초) · 지금 연주하면 연습이에요 (숙련도만 절반)`;
  }
  function audienceText(secs) {
    return secs > 0 ? restText(secs) : '관객이 기다려요 · 공연하면 팁과 능력치, 숙련도를 받아요';
  }
  /** 남쪽 섬마을에서 아래쪽에 보여 주는 한 줄 */
  function teaserText(secs) {
    return `${PLACE_NAME} · ${secs > 0 ? `관객이 쉬는 중 ${Math.ceil(secs)}초` : '관객이 기다려요'}`;
  }
  function startText(inst, song, practice) {
    const it = INSTRUMENTS[inst], s = SONGS[song];
    if (practice) return `'${s.name}' 연습을 시작해요! (${it.name}) · 1~5 키나 패드로 박자를 맞춰요`;
    return `'${s.name}' 공연을 시작해요! 관객들이 귀를 기울여요 (${it.name}) · 1~5 키나 패드로 박자를 맞춰요`;
  }
  function freeStartText(inst) {
    return `${INSTRUMENTS[inst].name} 자유 연주! 1~5 키나 패드를 눌러 마음껏 연주해요 · Esc 끝내기`;
  }
  function levelUpNote(inst, level) {
    return ` · ${INSTRUMENTS[inst].name} 숙련 '${LEVEL_NAMES[level]}'!`;
  }
  function levelDiary(inst, level) {
    const it = INSTRUMENTS[inst];
    return `섬마을 음악당에서 ${it.name} 숙련도가 '${LEVEL_NAMES[level]}' 단계가 되었다.`;
  }
  function masterTrophy(inst) { return `섬마을 ${INSTRUMENTS[inst].name} 명인`; }
  function firstSDiary(inst, song) {
    const it = INSTRUMENTS[inst];
    return `${it.name}${ro(it.name)} '${SONGS[song].name}'${eul(SONGS[song].name)} 연주해 처음으로 S 등급을 받았다!`;
  }
  function resultChat(name, inst, song, grade, fullCombo) {
    const it = INSTRUMENTS[inst], s = SONGS[song];
    return `${name} 님이 ${it.name}${ro(it.name)} '${s.name}'${eul(s.name)} 연주해 ${GRADE_NAMES[grade]} 등급을 받았어요!${fullCombo ? ' 풀콤보!' : ''}`;
  }
  function showChat(name, inst, song) {
    const it = INSTRUMENTS[inst], s = SONGS[song];
    return `${name} 님이 ${PLACE_NAME}에서 ${it.name}${ro(it.name)} '${s.name}' 공연을 시작했어요!`;
  }
  /** 악사 소라의 말 */
  function npcLine(state, restSecs) {
    if (!state.met) return '어서 와요! 여기는 파도 소리가 들리는 섬마을 음악당이에요. 악기를 골라 한 곡 들려줄래요?';
    if (restSecs > 0) return '관객들이 잠깐 쉬는 중이에요. 그동안 연습해 두면 숙련도가 쌓여요!';
    const n = ownedCount(state);
    if (n >= INSTRUMENTS.length) return '여섯 가지 악기를 모두 가졌네요! 오늘은 어떤 악기로 들려줄래요?';
    return `악기가 ${n}가지 있네요. 능력치를 키우면 그 능력치의 악기를 더 쉽게 연주할 수 있어요!`;
  }
  function judgeLine(j, combo) {
    return combo >= 2 && j > 0 ? `${JUDGE_NAMES[j]} · ${combo} 콤보` : JUDGE_NAMES[j];
  }
  function scoreLine(perfect, good, miss, total) {
    return `완벽 ${perfect} · 좋아요 ${good} · 놓침 ${miss} / ${total}`;
  }
  function instLine(inst, stat) {
    const it = INSTRUMENTS[inst];
    return `${STAT_NAMES[it.stat]} ${stat} → 판정 여유 ×${fixed2(windowMult(stat, 0))}`;
  }
  function levelLine(xp) {
    const l = levelFor(xp), next = nextLevelAt(xp);
    if (next < 0) return `${LEVEL_NAMES[l]} 단계 · 최고`;
    return `${LEVEL_NAMES[l]} 단계 · ${xp}/${next}`;
  }
  function songTitle(song) {
    const s = SONGS[song];
    return `${'★'.repeat(s.stars)} ${s.name}`;
  }
  function songInfo(song, best) {
    const s = SONGS[song];
    return `${s.bpm} BPM · 음표 ${s.notes.length}개 · 최고 ${best >= 0 ? GRADE_NAMES[best] : '-'}`;
  }
  /** A 등급을 받으면 얼마를 받는지 미리 알려 준다 */
  function rewardPreview(inst, song, stats, level, practice) {
    const it = INSTRUMENTS[inst];
    const rw = reward(song, 3, stats.charm, stats.social, stats.stress, level, false, false, practice);
    if (practice) return `A 등급이면 숙련도 +${rw.xp} (연습)`;
    return `A 등급이면 팁 약 ${fmtBell(rw.bells)}벨 · ${STAT_NAMES[it.stat]}+${rw.stat} · 숙련도 +${rw.xp}`;
  }
  /** 음악당 창 아래의 "내 능력치가 주는 효과" 한 줄 */
  function effectLine(inst, stats, level) {
    const it = INSTRUMENTS[inst];
    const v = statValue(stats, it.stat);
    return `${STAT_NAMES[it.stat]} ${v} · 숙련 ${LEVEL_NAMES[level]} → 판정 여유 ×${fixed2(windowMult(v, level))} · 공연 팁 +${pct(TIP_CHARM_BONUS * B.eff(stats.charm))}% (매력) · 합주 보너스 +${pct(jamMult(stats.social) - 1)}% (사교)`;
  }
  function statValue(stats, i) {
    return [stats.stamina, stats.intellect, stats.artistry, stats.charm, stats.social, stats.grace][i];
  }
  /** 육성 창 '능력 효과' 탭에 넣는 줄: 능력치 하나가 악기 연주에 주는 효과 */
  function statMusicLine(i, v) {
    let line = `악기 연주: ${INSTRUMENTS[i].name} 판정 여유 ×${fixed2(windowMult(v, 0))}`;
    if (i === 3) line += ` · 공연 팁 +${pct(TIP_CHARM_BONUS * B.eff(v))}%`;
    if (i === 4) line += ` · 합주 보너스 +${pct(jamMult(v) - 1)}%`;
    return line;
  }
  function resultBanner(grade, acc) {
    return `${GRADE_NAMES[grade]} 등급 · 정확도 ${pct(acc)}%`;
  }

  const UI = {
    title: PLACE_NAME,
    teaserButton: '악기 연주하기 (M)',
    instHead: '악기 고르기',
    songHead: '곡 고르기',
    free: '자유 연주',
    perform: '공연 시작',
    practice: '연습하기',
    buy: '사기',
    owned: '연주할 수 있어요',
    selected: '고른 악기',
    choose: '이 악기로',
    stop: '그만하기 (Esc)',
    freeStop: '끝내기 (Esc)',
    freeHint: '1~5 키나 패드를 눌러 마음껏 연주해요',
    playHint: '음표가 선에 닿을 때 1~5 키나 패드를 눌러요',
    effectHead: '내 능력치가 주는 효과',
    resultHead: '공연 결과',
    ready: '준비…',
    buttonTip: '남쪽 섬마을 음악당에서 악기를 연주해요 (M 키)',
  };
  const UI_KEYS = Object.keys(UI);

  // ---- 데스크톱과 값 맞추기 ----
  function parityDump() {
    const statSets = [
      { stamina: 25, intellect: 22, artistry: 26, charm: 24, social: 28, grace: 22, stress: 8 },
      { stamina: 60, intellect: 60, artistry: 60, charm: 60, social: 60, grace: 60, stress: 30 },
      { stamina: 143, intellect: 97, artistry: 212, charm: 88, social: 131, grace: 176, stress: 55 },
      { stamina: 999, intellect: 999, artistry: 999, charm: 999, social: 999, grace: 999, stress: 90 },
    ];
    const stats = [0, 19, 20, 21, 25, 60, 110, 170, 250, 350, 999];
    const dts = [0, 0.03, -0.055, 0.0551, 0.08, -0.1, 0.13, 0.131, 0.16, 0.2, 0.25, -0.3, 1];
    const accs = [0, 0.3, 0.4999, 0.5, 0.69, 0.7, 0.84, 0.85, 0.949, 0.95, 1];
    const counts = [[0, 0, 0], [15, 0, 0], [14, 1, 0], [10, 3, 2], [7, 4, 4], [3, 3, 9], [0, 0, 15], [40, 1, 0], [19, 1, 0]];
    const xps = [0, 1, 59, 60, 179, 180, 399, 400, 799, 800, 5000];
    const finishes = [];
    for (let inst = 0; inst < INSTRUMENTS.length; inst++) {
      for (let song = 0; song < SONGS.length; song++) {
        const n = SONGS[song].notes.length;
        const plays = [[n, 0, 0], [n - 1, 1, 0], [Math.floor(n * 0.6), Math.floor(n * 0.3), n - Math.floor(n * 0.6) - Math.floor(n * 0.3)], [0, 2, n - 2]];
        plays.forEach(([p, g, m], k) => {
          const st = emptyState();
          st.xp[inst] = [0, 59, 395, 790][k];
          st.best[inst][song] = [-1, 4, 2, -1][k];
          const r = finish(st, inst, song, p, g, m, statSets[(inst + song + k) % 4], k === 1 || k === 2, k === 3, '주민');
          finishes.push([r.grade, r.acc, r.fullCombo, r.practice, r.jam, r.bells, r.gain, r.xp, r.levelUp, r.trophy, r.newBest, r.toast, r.chat, r.diary, st.xp[inst], st.best[inst][song], st.shows]);
        });
      }
    }
    const buys = [];
    for (let inst = 0; inst < INSTRUMENTS.length; inst++) {
      for (const bells of [0, 399, 400, 1600, 5000]) {
        const st = emptyState();
        const r = buy(st, inst, bells);
        buys.push([r.ok, r.bells, r.msg, st.owned[inst]]);
      }
    }
    // 정해 둔 순서로 눌러 본 연주 한 판 (빗나간 박자, 다른 패드, 건너뛴 음표 포함)
    const offs = [0, 0.04, -0.07, 0.1, null, -0.14, 0.3, 0.012];
    const sessions = [];
    SONGS.forEach((s, song) => {
      [[26, 0], [140, 2], [999, 4]].forEach(([stat, level], k) => {
        const ss = newSession(k, song, k === 1, stat, level);
        const outs = [];
        ss.times.forEach((tm, i) => {
          const off = offs[(i + k) % offs.length];
          if (off === null) return;
          outs.push(tick(ss, tm + off));
          outs.push(press(ss, ss.lanes[i], tm + off));
          if (i % 5 === 3) outs.push(press(ss, (ss.lanes[i] + 1) % LANES, tm + off + 0.01));
        });
        outs.push(tick(ss, songEnd(song)));
        sessions.push([ss.goodWin, outs, ss.judged, ss.perfect, ss.good, ss.miss, ss.combo, ss.maxCombo, ss.last, ss.lastLane, ss.lastAt,
          sessionDone(ss, songEnd(song) - 0.001), sessionDone(ss, songEnd(song))]);
      });
    });
    const free = newSession(2, -1, false, 26, 0);
    sessions.push([press(free, 2, 1.0), tick(free, 99), sessionDone(free, 99), free.times.length]);
    const blockState = emptyState();
    blockState.xp = [0, 60, 180, 400, 800, 59];
    blockState.owned = [true, true, true, false, true, true];
    return {
      place: [NPC_NAME, PLACE_NAME, STAGE_SPOT, STAGE_HALF, PLAY_SPOT, NPC_SPOT, AUDIENCE_SPOTS, TALK_REACH,
        [NPC_LOOK.bodyStyle, NPC_LOOK.hat, NPC_LOOK.facePart, NPC_LOOK.backPart, NPC_LOOK.scarfStyle]],
      instruments: INSTRUMENTS.map(it => [it.name, it.stat, it.price, it.color, it.sound, it.hz, it.desc]),
      laneColors: LANE_COLORS,
      songs: SONGS.map((s, i) => [s.name, s.stars, s.bpm, s.level, s.bells, s.xp, s.notes, noteTimes(i), songEnd(i)]),
      times: [INTRO_SECS, LEAD_SECS, OUTRO_SECS, RESULT_SECS, AUDIENCE_REST_SECS, JAM_SECS],
      windows: stats.map(v => [0, 1, 2, 3, 4].map(l => [windowMult(v, l), perfectWindow(v, l), goodWindow(v, l)])),
      judges: stats.map(v => [0, 2, 4].map(l => dts.map(d => judge(d, v, l)))),
      grades: accs.map(a => gradeFor(a)),
      accuracy: counts.map(([p, g, m]) => accuracy(p, g, p + g + m)),
      rewards: SONGS.map((_, song) => GRADE_NAMES.map((_, g) => statSets.map((st, k) => {
        const r1 = reward(song, g, st.charm, st.social, st.stress, k, k % 2 === 1, k >= 2, false);
        const r2 = reward(song, g, st.charm, st.social, st.stress, 4 - k, false, false, true);
        return [r1.bells, r1.stat, r1.stress, r1.xp, r2.bells, r2.xp];
      }))),
      jam: stats.map(jamMult),
      levels: xps.map(x => [levelFor(x), nextLevelAt(x)]),
      finishes,
      sessions,
      buys,
      blocks: INSTRUMENTS.map((_, i) => [-1, 0, 2, 4, 5].map(s => playBlock(blockState, i, s))),
      texts: [
        MSG_AWAY, MSG_BUSY, MSG_STOPPED, MSG_FREE_END, HINT_NPC,
        ...[0, 0.2, 1, 44.5, 90].map(audienceText), ...[0, 0.2, 61].map(teaserText),
        ...INSTRUMENTS.map((_, i) => freeStartText(i)),
        ...SONGS.map((_, s) => startText(s % 6, s, s % 2 === 1)),
        ...SONGS.map((_, s) => showChat('주민', (s + 2) % 6, s)),
        ...SONGS.map((_, s) => songTitle(s)), ...SONGS.map((_, s) => songInfo(s, s - 2)),
        ...SONGS.map((_, s) => songLockText(s)),
        ...INSTRUMENTS.map((_, i) => notOwnedText(i)), ...INSTRUMENTS.map((_, i) => masterTrophy(i)),
        ...[0, 1, 2].map(j => judgeLine(j, 0)), judgeLine(2, 7), judgeLine(1, 2), judgeLine(0, 9),
        scoreLine(3, 2, 1, 6), ...xps.map(levelLine), resultBanner(4, 1), resultBanner(2, 0.7234),
        npcLine({ ...emptyState(), met: false }, 0), npcLine({ ...emptyState(), met: true }, 12),
        npcLine({ ...emptyState(), met: true }, 0), npcLine({ ...emptyState(), met: true, owned: INSTRUMENTS.map(() => true) }, 0),
        gainText([0, 0, 0, 0, 0, 0, 0]), gainText([0, 0, 2, 0, 0, 0, -4]),
        eul('젬베'), eul('실로폰'), eun('하프'), eun('핸드벨'), ro('하프'), ro('실로폰'), ro('핸드벨'), ro('곡'),
        ...[0, 0.004, 0.005, 1, 1.004999, 1.235, 1.9549, 12.3456].map(fixed2),
      ],
      instLines: INSTRUMENTS.map((_, i) => stats.map(v => instLine(i, v))),
      effectLines: INSTRUMENTS.map((_, i) => statSets.map((st, k) => effectLine(i, st, k))),
      previews: INSTRUMENTS.map((_, i) => SONGS.map((_, s) => [rewardPreview(i, s, statSets[(i + s) % 4], s % 5, false), rewardPreview(i, s, statSets[(i + s) % 4], 0, true)])),
      statLines: [0, 1, 2, 3, 4, 5].map(i => stats.map(v => statMusicLine(i, v))),
      ui: UI_KEYS.map(k => UI[k]),
    };
  }

  const api = {
    NPC_NAME, PLACE_NAME, STAGE_SPOT, STAGE_HALF, PLAY_SPOT, NPC_SPOT, AUDIENCE_SPOTS, TALK_REACH, NPC_LOOK, STAT_NAMES,
    INSTRUMENTS, LANES, LANE_COLORS, SONGS,
    INTRO_SECS, LEAD_SECS, OUTRO_SECS, RESULT_SECS, AUDIENCE_REST_SECS, JAM_SECS,
    PERFECT_BASE, GOOD_BASE, WINDOW_STAT_BONUS, WINDOW_LEVEL_BONUS, JUDGE_NAMES, NOTE_POINTS,
    GRADE_NAMES, GRADE_MIN, GRADE_TIP, GRADE_STAT, GRADE_STRESS, GRADE_XP,
    TIP_CHARM_BONUS, TIP_LEVEL_BONUS, FULL_COMBO_BONUS, JAM_BASE, JAM_SOCIAL, PRACTICE_XP,
    LEVEL_NAMES, LEVEL_XP,
    eul, eun, ro,
    windowMult, perfectWindow, goodWindow, judge, halfBeatSecs, noteTimes, songEnd, accuracy, gradeFor, jamMult,
    reward, levelFor, nextLevelAt, fixed2, newSession, press, tick, sessionDone,
    emptyState, normalizeState, ownedCount, instLevel, playBlock, buy, finish,
    gainText, MSG_AWAY, MSG_BUSY, MSG_STOPPED, MSG_FREE_END, HINT_NPC,
    notOwnedText, songLockText, noMoneyText, boughtText, restText, audienceText, teaserText, startText, freeStartText,
    levelUpNote, levelDiary, masterTrophy, firstSDiary, resultChat, showChat, npcLine, judgeLine, scoreLine,
    instLine, levelLine, songTitle, songInfo, rewardPreview, effectLine, statValue, statMusicLine, resultBanner,
    UI, parityDump,
  };

  root.LeafMusic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
