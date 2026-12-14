/* 나뭇잎 섬 투기장 관전 모드 - 경기 대본 (웹 버전)
 *
 * 한 경기는 씨앗 값 하나로 정해지는 공방(合) 목록이고, 화면은 "지금 몇 초째인가"만 알면
 * 두 선수의 자세·체력·카메라 연출을 그대로 계산해 낼 수 있다. 그래서
 * - 시범 경기는 시계(28초 주기)만 맞으면 같은 섬에 있는 모두가 같은 장면을 보고,
 * - 내 대련은 승패를 먼저 밸런스 공식으로 정한 뒤 그 결과로 끝나는 경기를 보여 준다.
 *
 * 데스크톱 버전의 src/arena_show.rs 와 반드시 같은 값을 내야 한다.
 * (tools/balance_check.mjs 가 데스크톱의 --arena-dump 출력과 parityDump() 를 비교한다.)
 */
(function (root) {
  'use strict';

  const B = (typeof module !== 'undefined' && module.exports && typeof require === 'function')
    ? require('./balance.js')
    : root.LeafBalance;

  // ---- 시간표와 무대 크기 ----
  const CYCLE_SECS = 28;
  const INTRO_SECS = 2.2;
  const BEAT_SECS = 1.15;
  const KO_SECS = 1.8;
  const RESULT_SECS_SHOW = 2.8;
  const RESULT_SECS_DUEL = 1.6;
  const EXH_BEATS = [8, 12];
  const DUEL_BEATS = [5, 7];
  const PREDICT_LOCK_SECS = INTRO_SECS + 2.0 * BEAT_SECS;

  const ARENA_CX = 480;
  const ARENA_CY = 1320;
  const HALF_GAP = 46;
  // 두 선수가 마주 서는 자리의 중심이 움직일 수 있는 범위.
  // 동쪽 입구에는 꽃 아치가 서 있어서 그쪽으로는 덜 밀려나게 한다.
  const CENTER_X_MIN = -60;
  const CENTER_X_MAX = 8;
  // 쓰러지며 미끄러지는 거리
  const KO_SLIDE = 16;
  const CENTER_Y_LIMIT = 30;
  // 선수가 입장하는 자리: 서쪽은 경기장 가장자리, 동쪽은 꽃 아치 아래.
  const GATE_WEST_X = 178;
  const GATE_X = 216;

  const U_WIND = 0.30;
  const U_HIT = 0.46;
  const U_SETTLE = 0.75;
  const U_STRIKE_END = 0.62;

  const WATCH_MIN_SECS = 6;
  // 관전할 때 내 캐릭터가 서는 자리 (투기장 중심 기준 px): 경기장 남쪽 가장자리
  const WATCH_SPOT = [60, 150];
  // 선수들이 싸우는 자리의 반너비·반높이. 이 안에 서 있던 관전자는 관람 자리로 비켜 선다.
  const FIGHT_ZONE = [232, 96];
  const WATCH_STRESS_RELIEF = 2;
  const PREDICT_BASE = 28;
  const PREDICT_MIN = 30;
  const PREDICT_MAX = 240;

  const SPECIAL_NAMES = ['모래 회오리 베기', '신기루 삼연참', '오아시스 방패 돌진', '황금 사자 강타', '태양왕의 일격'];
  const PLAYER_SPECIAL = '나뭇잎 회전베기';

  // 랭크별 상징 색 (투구 장식·망토·점수판에 쓴다)
  const RANK_COLORS = [[214, 150, 84], [86, 152, 214], [58, 176, 150], [236, 184, 52], [204, 64, 84]];
  // 도전자(플레이어)의 상징 색
  const PLAYER_COLOR = [92, 190, 120];
  // 랭크 선수의 몸 그림 번호 (0 ~ 2)
  const RANK_BODY = [2, 0, 1, 2, 0];

  /** 관중이 서는 자리 (투기장 중심 기준 px). 북쪽·남쪽 줄과 동서쪽 입구 옆. */
  function crowdSpots() {
    const spots = [];
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 8; i++) {
        const x = -147 + 42 * i;
        const bend = (x / 147) * (x / 147) * 26;
        spots.push([x, row === 0 ? -204 + bend : 204 - bend]);
      }
    }
    spots.push([-236, -84], [-240, -42], [-240, 42], [-236, 84], [238, -100], [240, 60], [236, 104]);
    return spots;
  }

  // 공방 종류 / 동작 / 단계 / 현수막 번호 (데스크톱의 enum 순서와 같다)
  const KIND = { HIT: 0, CRIT: 1, GUARD: 2, DODGE: 3, CLASH: 4, SPECIAL: 5 };
  const ACT = {
    ENTER: 0, IDLE: 1, WINDUP: 2, DASH: 3, STRIKE: 4, RECOVER: 5,
    HIT: 6, GUARD: 7, DODGE: 8, CLASH: 9, DOWN: 10, VICTORY: 11,
  };
  const PHASE = { INTRO: 0, FIGHT: 1, KO: 2, RESULT: 3, DONE: 4 };
  const BANNER = { READY: 0, FIGHT: 1, KO: 2, WINNER: 3 };
  // [돌진 거리, 맞은 쪽이 밀려나는 거리, 화면 흔들림]
  const MOTION = [
    [50, 14, 3.5],
    [54, 26, 8],
    [48, 7, 2],
    [60, 0, 0],
    [26, 0, 4],
    [58, 38, 12],
  ];
  function lands(kind) { return kind === KIND.HIT || kind === KIND.CRIT || kind === KIND.SPECIAL; }

  // ---- 난수 (두 구현이 똑같이 굴러가도록 32비트 정수 계산만 쓴다) ----
  function makeRng(seed) {
    let s = ((seed >>> 0) ^ 0x9E3779B9) >>> 0;
    function step() {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s;
    }
    step();
    step();
    const rng = {
      f() { return (step() >>> 8) / 16777216; },
      below(n) {
        if (n <= 1) { rng.f(); return 0; }
        return Math.min(Math.floor(rng.f() * n), n - 1);
      },
    };
    return rng;
  }
  function mixSeed(a, b) {
    return (Math.imul(a >>> 0, 2654435761 | 0) + Math.imul(b >>> 0, 40503) + 12345) >>> 0;
  }
  function shuffle(items, rng) {
    for (let i = items.length - 1; i >= 1; i--) {
      const j = rng.below(i + 1);
      const tmp = items[i];
      items[i] = items[j];
      items[j] = tmp;
    }
  }
  function roundI(x) { return Math.floor(x + 0.5); }
  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(u, a, b) { return clamp((u - a) / (b - a), 0, 1); }
  function ease(x) { return x * x * (3 - 2 * x); }
  function fract(x) { return x - Math.floor(x); }

  function defaultGates() { return [[-GATE_WEST_X, 0], [GATE_X, 0]]; }

  // ---- 경기 대본 ----
  /** 한쪽 선수의 공격 계획: 공격 k번에 total 만큼의 피해를 나눠 준다. */
  function planSide(rng, k, total, finisher) {
    if (k === 0) return [];
    const kinds = new Array(k).fill(KIND.HIT);
    const dmg = new Array(k).fill(0);
    const free = finisher ? k - 1 : k;
    const minLand = finisher ? Math.min(2, free) : Math.min(1, free);
    let miss = Math.floor(free * 0.30 + rng.f() * 0.9);
    const maxMiss = free - minLand;
    if (miss > maxMiss) miss = maxMiss;
    const finDmg = finisher ? 22 + rng.below(11) : 0;
    let pool = total - finDmg;
    let land = free - miss;
    while (miss > 0 && land > 0 && pool / land > 36) {
      miss -= 1;
      land += 1;
    }
    if (land === 0) pool = 0;
    else if (pool > 42 * land) pool = 42 * land;

    const slots = [];
    for (let i = 0; i < free; i++) slots.push(i);
    shuffle(slots, rng);
    const isMiss = new Array(k).fill(false);
    let chipTotal = 0;
    for (let m = 0; m < miss; m++) {
      const slot = slots[m];
      isMiss[slot] = true;
      const r = rng.f();
      if (r < 0.55) {
        kinds[slot] = KIND.DODGE;
      } else if (r < 0.80) {
        kinds[slot] = KIND.CLASH;
      } else {
        kinds[slot] = KIND.GUARD;
        dmg[slot] = 3 + rng.below(3);
        chipTotal += dmg[slot];
      }
    }
    // 막아도 조금은 아프지만, 제대로 들어간 공격이 너무 약해지면 완전히 막은 것으로 친다.
    if (chipTotal > Math.max(pool - 6 * land, 0)) {
      for (let slot = 0; slot < free; slot++) {
        if (isMiss[slot] && kinds[slot] === KIND.GUARD) dmg[slot] = 0;
      }
      chipTotal = 0;
    }
    pool -= chipTotal;

    const landSlots = [];
    for (let slot = 0; slot < free; slot++) if (!isMiss[slot]) landSlots.push(slot);
    const weights = landSlots.map(() => 0.8 + 0.5 * rng.f());
    let weightSum = 0;
    for (const w of weights) weightSum += w;
    let given = 0;
    landSlots.forEach((slot, n) => {
      const d = Math.floor(pool * weights[n] / weightSum);
      dmg[slot] = d;
      given += d;
    });
    let rest = pool - given;
    for (const slot of landSlots) {
      if (rest <= 0) break;
      dmg[slot] += 1;
      rest -= 1;
    }
    for (const slot of landSlots) kinds[slot] = dmg[slot] >= 26 ? KIND.CRIT : KIND.HIT;
    if (finisher) {
      kinds[k - 1] = KIND.SPECIAL;
      dmg[k - 1] = finDmg;
    }
    return kinds.map((kind, i) => [kind, dmg[i]]);
  }

  /**
   * 씨앗 값과 두 선수의 전투력으로 경기 대본을 만든다.
   * forced 가 0 또는 1 이면 그 선수가 이기는 경기를 만든다 (내 대련처럼 승패가 이미 정해진 경우).
   */
  function buildScript(seed, powerA, powerB, forced, beats, enterFrom) {
    const rng = makeRng(seed);
    const chanceA = B.arenaWinChance(powerA, powerB);
    const roll = rng.f();
    const winner = (forced === 0 || forced === 1) ? forced : (roll < chanceA ? 0 : 1);
    const loser = 1 - winner;
    const n = beats[0] + rng.below(beats[1] - beats[0] + 1);

    // 실력 차이: 0 이면 막상막하, 1 이면 일방적
    const dom = clamp(Math.abs(powerA - powerB) / Math.max(powerA + powerB, 1) * 2.5, 0, 1);
    const stronger = powerA >= powerB ? 0 : 1;
    const upset = winner !== stronger && dom > 0.08;
    const winLeft = upset ? 6 + rng.below(15) : 18 + Math.floor(46 * dom) + rng.below(20);
    const dmgToWinner = 100 - winLeft;

    let shareL = 0.30 + 0.16 * (1 - dom) + (rng.f() - 0.5) * 0.08;
    if (upset) shareL += 0.08;
    const kL = clamp(roundI(n * shareL), 1, n - 3);
    const kW = n - kL;

    const order = [];
    for (let i = 0; i < kW - 1; i++) order.push(winner);
    for (let i = 0; i < kL; i++) order.push(loser);
    shuffle(order, rng);
    order.push(winner);

    const planW = planSide(rng, kW, 100, true);
    const planL = planSide(rng, kL, dmgToWinner, false);

    const hp = [100, 100];
    const beatsOut = [];
    const centers = [];
    let cx = 0;
    let cy = 0;
    centers.push([cx, cy]);
    let iw = 0;
    let il = 0;
    for (const atk of order) {
      let plan;
      if (atk === winner) { plan = planW[iw]; iw += 1; } else { plan = planL[il]; il += 1; }
      const kind = plan[0];
      const dmg = plan[1];
      const def = 1 - atk;
      hp[def] = Math.max(hp[def] - dmg, 0);
      const line = rng.below(3);
      const step = rng.f() < 0.5 ? -1 : 1;
      const drift = (rng.f() - 0.5) * 26;
      const dir = atk === 0 ? 1 : -1;
      const knock = MOTION[kind][1];
      cx = clamp(cx + dir * knock * 0.55, CENTER_X_MIN, CENTER_X_MAX);
      cy = clamp(cy + drift, -CENTER_Y_LIMIT, CENTER_Y_LIMIT);
      centers.push([cx, cy]);
      beatsOut.push({ atk, kind, dmg, hpAfter: [hp[0], hp[1]], line, step });
    }

    return {
      seed: seed >>> 0,
      chanceA,
      winner,
      upset,
      beats: beatsOut,
      centers,
      enterFrom: [[enterFrom[0][0], enterFrom[0][1]], [enterFrom[1][0], enterFrom[1][1]]],
    };
  }

  function koTime(script) { return INTRO_SECS + script.beats.length * BEAT_SECS; }
  function resultTime(script) { return koTime(script) + KO_SECS; }
  function totalSecs(script, resultSecs) { return resultTime(script) + resultSecs; }
  function finalHp(script) { return script.beats[script.beats.length - 1].hpAfter; }
  /** 이긴 쪽이 간신히 버틴 경기인가 (중계 문장이 달라진다) */
  function closeCall(script) { return finalHp(script)[script.winner] <= 20; }

  // ---- 중계 문장 ----
  function beatLine(b, atkName, defName, special) {
    const v = b.line % 3;
    const d = b.dmg;
    switch (b.kind) {
      case KIND.HIT:
        if (v === 0) return `${atkName}의 공격이 정확히 들어갑니다! (-${d})`;
        if (v === 1) return `${atkName}, 빈틈을 놓치지 않습니다! (-${d})`;
        return `${atkName}의 날카로운 일격! (-${d})`;
      case KIND.CRIT:
        if (v === 0) return `치명타! ${atkName}의 강타에 ${defName}이(가) 크게 흔들립니다! (-${d})`;
        if (v === 1) return `${atkName}의 회심의 일격! 관중석이 들썩입니다! (-${d})`;
        return `엄청난 한 방! ${atkName}이(가) 흐름을 가져옵니다! (-${d})`;
      case KIND.GUARD: {
        const tail = d > 0 ? `(-${d})` : '(피해 없음)';
        if (v === 0) return `${defName}, 침착하게 막아냅니다! ${tail}`;
        if (v === 1) return `${defName}의 단단한 방어! ${tail}`;
        return `${atkName}의 공격을 ${defName}이(가) 받아냅니다! ${tail}`;
      }
      case KIND.DODGE:
        if (v === 0) return `${defName}, 아슬아슬하게 피했습니다!`;
        if (v === 1) return `${atkName}의 공격이 허공을 가릅니다!`;
        return `${defName}의 가벼운 발놀림! 맞지 않습니다!`;
      case KIND.CLASH:
        if (v === 0) return '무기가 맞부딪칩니다! 팽팽한 힘겨루기!';
        if (v === 1) return '두 선수, 한 치도 물러서지 않습니다!';
        return '불꽃 튀는 공방! 승부를 알 수 없습니다!';
      default:
        return `${atkName}의 필살기 '${special}'! 승부가 갈립니다! (-${d})`;
    }
  }
  function introLine(a, b) { return `${a} 대 ${b}! 곧 경기가 시작됩니다!`; }
  function startLine() { return '경기 시작! 두 선수가 맞붙습니다!'; }
  function koLine(loser) { return `${loser}, 더는 일어서지 못합니다! K.O.!`; }
  function resultLine(winner, isCloseCall) {
    return isCloseCall ? `${winner}의 짜릿한 역전승입니다!` : `${winner}의 승리입니다!`;
  }

  // ---- 시각 t 의 장면 ----
  function neutral(side, c) { return [c[0] + (side === 0 ? -HALF_GAP : HALF_GAP), c[1]]; }
  function mkPose(x, y, act, phase) { return { x, y, act, phase, flash: 0, lift: 0, aura: 0 }; }
  /** 진 선수가 마지막 일격을 맞고 밀려난 자리 */
  function loserFallSpot(script) {
    const n = script.beats.length;
    const loser = 1 - script.winner;
    const dir = script.winner === 0 ? 1 : -1;
    const base = neutral(loser, script.centers[n - 1]);
    const knock = MOTION[script.beats[n - 1].kind][1];
    return [base[0] + dir * knock, base[1], dir];
  }

  function frameAt(script, tIn, resultSecs) {
    const n = script.beats.length;
    const t = Math.max(tIn, 0);
    const tKo = koTime(script);
    const tRes = resultTime(script);
    const tEnd = totalSecs(script, resultSecs);
    const fhp = finalHp(script);
    const winner = script.winner;
    const loser = 1 - winner;

    if (t < INTRO_SECS) {
      const walk = ease(seg(t, 0.15, 1.45));
      const poses = [];
      for (let s = 0; s < 2; s++) {
        const from = script.enterFrom[s];
        const to = neutral(s, script.centers[0]);
        const act = t < 1.45 ? ACT.ENTER : ACT.IDLE;
        const phase = t < 1.45 ? fract(t * 2.6) : fract(t * 1.2);
        poses.push(mkPose(lerp(from[0], to[0], walk), lerp(from[1], to[1], walk), act, phase));
      }
      let banner = -1;
      let bannerAge = 0;
      if (t >= 1.90) { banner = BANNER.FIGHT; bannerAge = t - 1.90; }
      else if (t >= 1.30) { banner = BANNER.READY; bannerAge = t - 1.30; }
      return {
        phase: PHASE.INTRO,
        beat: -1,
        u: t / INTRO_SECS,
        pose: poses,
        hp: [100, 100],
        shake: 0,
        zoomKick: 0.3 * Math.sin(Math.PI * seg(t, 1.3, INTRO_SECS)),
        focus: [(poses[0].x + poses[1].x) * 0.5, (poses[0].y + poses[1].y) * 0.5],
        hype: 0.45,
        banner,
        bannerAge,
        flashScreen: 0,
      };
    }

    if (t < tKo) {
      const i = Math.min(Math.floor((t - INTRO_SECS) / BEAT_SECS), n - 1);
      const u = clamp((t - INTRO_SECS - i * BEAT_SECS) / BEAT_SECS, 0, 1);
      const b = script.beats[i];
      const atk = b.atk;
      const def = 1 - atk;
      const dir = atk === 0 ? 1 : -1;
      const c0 = script.centers[i];
      const c1 = script.centers[i + 1];
      const lunge = MOTION[b.kind][0];
      const knock = MOTION[b.kind][1];
      const amp = MOTION[b.kind][2];
      const last = i === n - 1;

      // 공격하는 쪽
      const n0 = neutral(atk, c0);
      const n1 = neutral(atk, c1);
      const back = n0[0] - dir * 7;
      const hitX = n0[0] + dir * lunge;
      const restX = b.kind === KIND.CLASH ? n0[0] - dir * 12 : n0[0] + dir * lunge * 0.4;
      let ax;
      if (u < U_WIND) {
        ax = lerp(n0[0], back, ease(seg(u, 0, U_WIND)));
      } else if (u < U_HIT) {
        const s = seg(u, U_WIND, U_HIT);
        ax = lerp(back, hitX, s * s);
      } else if (u < U_SETTLE) {
        ax = lerp(hitX, restX, ease(seg(u, U_HIT, U_SETTLE)));
      } else {
        ax = lerp(restX, n1[0], ease(seg(u, U_SETTLE, 1)));
      }
      const ay = u < U_SETTLE ? n0[1] : lerp(n0[1], n1[1], ease(seg(u, U_SETTLE, 1)));
      let aAct;
      let aPhase;
      if (u < U_WIND) {
        aAct = ACT.WINDUP; aPhase = u / U_WIND;
      } else if (u < U_HIT) {
        aAct = ACT.DASH; aPhase = seg(u, U_WIND, U_HIT);
      } else if (b.kind === KIND.CLASH && u < U_SETTLE) {
        aAct = ACT.CLASH; aPhase = seg(u, U_HIT, U_SETTLE);
      } else if (b.kind !== KIND.CLASH && u < U_STRIKE_END) {
        aAct = ACT.STRIKE; aPhase = seg(u, U_HIT, U_STRIKE_END);
      } else {
        aAct = ACT.RECOVER; aPhase = seg(u, U_STRIKE_END, 1);
      }
      const aPose = mkPose(ax, ay, aAct, aPhase);
      if (b.kind === KIND.SPECIAL) {
        aPose.lift = 18 * Math.sin(Math.PI * seg(u, U_WIND, U_HIT));
        aPose.aura = u < U_HIT ? seg(u, 0, U_WIND) : 1 - seg(u, U_HIT, 0.7);
      } else if (b.kind === KIND.CRIT) {
        aPose.lift = 8 * Math.sin(Math.PI * seg(u, U_WIND, U_HIT));
      }

      // 맞는 쪽
      const m0 = neutral(def, c0);
      const m1 = neutral(def, c1);
      let dx;
      let dy;
      let dAct;
      let dPhase;
      if (b.kind === KIND.DODGE) {
        const kx = m0[0] + dir * 10;
        const ky = m0[1] + b.step * 30;
        if (u < 0.34) {
          dx = m0[0]; dy = m0[1]; dAct = ACT.IDLE; dPhase = fract(t * 1.2);
        } else if (u < U_SETTLE) {
          const s = ease(seg(u, 0.34, 0.50));
          dx = lerp(m0[0], kx, s); dy = lerp(m0[1], ky, s);
          dAct = ACT.DODGE; dPhase = seg(u, 0.34, U_SETTLE);
        } else {
          const s = ease(seg(u, U_SETTLE, 1));
          dx = lerp(kx, m1[0], s); dy = lerp(ky, m1[1], s);
          dAct = ACT.RECOVER; dPhase = seg(u, U_SETTLE, 1);
        }
      } else {
        const kx = b.kind === KIND.CLASH ? m0[0] + dir * 12 : m0[0] + dir * knock;
        if (u < U_HIT) {
          dx = m0[0]; dy = m0[1];
          if (b.kind === KIND.GUARD && u >= 0.36) {
            dAct = ACT.GUARD; dPhase = seg(u, 0.36, U_SETTLE);
          } else {
            dAct = ACT.IDLE; dPhase = fract(t * 1.2);
          }
        } else if (u < U_SETTLE || last) {
          const s = seg(u, U_HIT, U_SETTLE);
          dx = lerp(m0[0], kx, 1 - (1 - s) * (1 - s));
          dy = m0[1];
          dAct = b.kind === KIND.GUARD ? ACT.GUARD : (b.kind === KIND.CLASH ? ACT.CLASH : ACT.HIT);
          if (last) dPhase = seg(u, U_HIT, 1);
          else if (b.kind === KIND.GUARD) dPhase = seg(u, 0.36, U_SETTLE);
          else dPhase = s;
        } else {
          const s = ease(seg(u, U_SETTLE, 1));
          dx = lerp(kx, m1[0], s); dy = lerp(m0[1], m1[1], s);
          dAct = ACT.RECOVER; dPhase = seg(u, U_SETTLE, 1);
        }
      }
      const dPose = mkPose(dx, dy, dAct, dPhase);
      if (u >= U_HIT) {
        const burst = Math.max(1 - (u - U_HIT) / 0.16, 0);
        if (lands(b.kind)) {
          dPose.flash = burst;
          dPose.lift = knock * 0.35 * Math.sin(Math.PI * seg(u, U_HIT, U_SETTLE));
        } else if (b.kind === KIND.GUARD && b.dmg > 0) {
          dPose.flash = burst * 0.4;
        }
      }

      const before = i === 0 ? [100, 100] : script.beats[i - 1].hpAfter;
      const drain = seg(u, U_HIT, U_STRIKE_END);
      const hp = [lerp(before[0], b.hpAfter[0], drain), lerp(before[1], b.hpAfter[1], drain)];
      const shake = u >= U_HIT ? amp * (1 - seg(u, U_HIT, 0.74)) : 0;
      let zoomKick = 0;
      if (b.kind === KIND.SPECIAL) {
        if (u < U_WIND) zoomKick = 0.7 * ease(seg(u, 0.02, U_WIND));
        else if (u < U_STRIKE_END) zoomKick = 0.7 + 0.3 * seg(u, U_WIND, U_HIT);
        else zoomKick = 1; // 필살기는 언제나 마지막 일격이라, K.O. 장면까지 화면을 당긴 채로 둔다.
      } else if (b.kind === KIND.CRIT) {
        zoomKick = u >= U_HIT ? 0.45 * (1 - seg(u, U_HIT, 0.80)) : 0;
      }
      const flashScreen = (b.kind === KIND.SPECIAL && u >= U_HIT) ? 0.55 * (1 - seg(u, U_HIT, 0.60)) : 0;
      let hype = 0.35;
      if (u >= U_HIT) {
        if (b.kind === KIND.CRIT || b.kind === KIND.SPECIAL) hype = 1 - 0.5 * seg(u, U_HIT, 1);
        else if (b.kind === KIND.GUARD || b.kind === KIND.CLASH) hype = 0.5;
        else if (b.kind === KIND.HIT) hype = 0.65 - 0.3 * seg(u, U_HIT, 1);
        else hype = 0.45;
      }
      const showBanner = t < 2.8;
      return {
        phase: PHASE.FIGHT,
        beat: i,
        u,
        pose: atk === 0 ? [aPose, dPose] : [dPose, aPose],
        hp,
        shake,
        zoomKick,
        focus: [(ax + dx) * 0.5, (ay + dy) * 0.5],
        hype,
        banner: showBanner ? BANNER.FIGHT : -1,
        bannerAge: showBanner ? t - 1.90 : 0,
        flashScreen,
      };
    }

    // K.O. 와 결과 발표
    const fall = loserFallSpot(script);
    const fallX = fall[0];
    const fallY = fall[1];
    const dir = fall[2];
    const winSpot = neutral(winner, script.centers[n]);
    const hp = [fhp[0], fhp[1]];
    const poses = [null, null];
    if (t < tRes) {
      const v = t - tKo;
      const lp = mkPose(fallX + dir * KO_SLIDE * ease(seg(v, 0, 0.5)), fallY, ACT.DOWN, seg(v, 0, 0.7));
      lp.flash = Math.max(1 - v / 0.2, 0);
      lp.lift = 10 * Math.sin(Math.PI * seg(v, 0, 0.5));
      let wp;
      if (v < 0.6) {
        wp = mkPose(winSpot[0], winSpot[1], ACT.RECOVER, seg(v, 0, 0.6));
      } else {
        wp = mkPose(winSpot[0], winSpot[1], ACT.VICTORY, fract((v - 0.6) * 1.3));
        wp.lift = 10 * Math.abs(Math.sin(Math.PI * wp.phase));
      }
      poses[loser] = lp;
      poses[winner] = wp;
      const mid = [(lp.x + wp.x) * 0.5, (lp.y + wp.y) * 0.5];
      return {
        phase: PHASE.KO,
        beat: -1,
        u: v / KO_SECS,
        pose: poses,
        hp,
        shake: 7 * Math.max(1 - v / 0.45, 0),
        zoomKick: v < 1.1 ? 1 : 1 - 0.5 * seg(v, 1.1, KO_SECS),
        focus: [lerp(mid[0], lp.x, 0.4), lerp(mid[1], lp.y, 0.4)],
        hype: 1,
        banner: BANNER.KO,
        bannerAge: v,
        flashScreen: 0.6 * Math.max(1 - v / 0.25, 0),
      };
    }

    const v = t - tRes;
    const lp = mkPose(fallX + dir * KO_SLIDE, fallY, ACT.DOWN, 1);
    const wp = mkPose(winSpot[0], winSpot[1], ACT.VICTORY, fract((v + KO_SECS - 0.6) * 1.3));
    wp.lift = 10 * Math.abs(Math.sin(Math.PI * wp.phase));
    poses[loser] = lp;
    poses[winner] = wp;
    const mid = [(lp.x + wp.x) * 0.5, (lp.y + wp.y) * 0.5];
    const done = t >= tEnd;
    return {
      phase: done ? PHASE.DONE : PHASE.RESULT,
      beat: -1,
      u: resultSecs > 0 ? Math.min(v / resultSecs, 1) : 1,
      pose: poses,
      hp,
      shake: 0,
      zoomKick: 0.5,
      focus: [lerp(mid[0], wp.x, 0.5), lerp(mid[1], wp.y, 0.5)],
      hype: done ? 0.3 : 1 - 0.3 * seg(v, 0, Math.max(resultSecs, 0.1)),
      banner: done ? -1 : BANNER.WINNER,
      bannerAge: done ? 0 : v,
      flashScreen: 0,
    };
  }

  // ---- 시범 경기 일정 ----
  function predictPayout(chance) {
    const raw = clamp(PREDICT_BASE / Math.max(chance, 0.01), PREDICT_MIN, PREDICT_MAX);
    return roundI(raw / 10) * 10;
  }
  /** 지금 시각(초)이 몇 번째 경기 주기의 몇 초째인지: [주기 번호, 주기 안에서의 초] */
  function cycleOf(nowSecs) {
    const now = Math.max(nowSecs, 0);
    const k = Math.floor(now / CYCLE_SECS);
    return [k % 4294967296, now - k * CYCLE_SECS];
  }
  function matchup(cycle) {
    const rng = makeRng(mixSeed(cycle, 0xA11));
    const count = B.ARENA_RANKS.length;
    const a = rng.below(count);
    let b;
    if (rng.f() < 0.70) {
      // 대부분은 바로 위아래 랭크끼리 붙는다.
      if (a === 0) b = 1;
      else if (a === count - 1) b = a - 1;
      else if (rng.f() < 0.5) b = a - 1;
      else b = a + 1;
    } else {
      let other = rng.below(count - 1);
      if (other >= a) other += 1;
      b = other;
    }
    const keep = rng.f() < 0.5;
    const left = keep ? a : b;
    const right = keep ? b : a;
    const formL = 0.88 + 0.24 * rng.f();
    const formR = 0.88 + 0.24 * rng.f();
    const power = [B.ARENA_RANKS[left].power * formL, B.ARENA_RANKS[right].power * formR];
    const chanceL = B.arenaWinChance(power[0], power[1]);
    return {
      cycle: cycle >>> 0,
      idx: [left, right],
      power,
      seed: mixSeed(cycle, 0xF16),
      chance: [chanceL, 1 - chanceL],
      payout: [predictPayout(chanceL), predictPayout(1 - chanceL)],
    };
  }
  function exhibitionScript(m) {
    return buildScript(m.seed, m.power[0], m.power[1], null, EXH_BEATS, defaultGates());
  }
  /** 하루 중 몇 번째 경기인지 (점수판 표시용) */
  function matchNumber(cycle) {
    const perDay = Math.floor(86400 / CYCLE_SECS);
    return (cycle % perDay) + 1;
  }

  // ---- 두 구현(Rust / JS) 비교용 덤프 ----
  function frameJson(f) {
    const p = q => [q.x, q.y, q.act, q.phase, q.flash, q.lift, q.aura];
    return {
      phase: f.phase,
      beat: f.beat,
      u: f.u,
      pose: [p(f.pose[0]), p(f.pose[1])],
      hp: f.hp,
      shake: f.shake,
      zoom: f.zoomKick,
      focus: f.focus,
      hype: f.hype,
      banner: f.banner,
      bannerAge: f.bannerAge,
      flash: f.flashScreen,
    };
  }
  function scriptJson(s, resultSecs) {
    const tKo = koTime(s);
    const tRes = resultTime(s);
    const times = [
      0.0, 0.5, 1.4, 1.95, 2.3, 2.64, 3.0, 3.37, 4.1, 5.77, 7.03, 8.2,
      tKo - 0.4, tKo - 0.05, tKo + 0.1, tKo + 0.3, tKo + 1.2, tRes + 0.5, tRes + resultSecs + 1.0,
    ];
    return {
      seed: s.seed,
      chanceA: s.chanceA,
      winner: s.winner,
      upset: s.upset,
      closeCall: closeCall(s),
      total: totalSecs(s, resultSecs),
      beats: s.beats.map(b => [b.atk, b.kind, b.dmg, b.hpAfter[0], b.hpAfter[1], b.line, b.step]),
      centers: s.centers,
      frames: times.map(t => frameJson(frameAt(s, t, resultSecs))),
      lines: s.beats.map(b => beatLine(b, '가', '나', '필살')),
    };
  }
  function parityDump() {
    const seeds = [1, 7, 42, 1234, 99999, 0xDEADBEEF];
    const powers = [[40, 40], [40, 75], [120, 75], [260, 40], [63.5, 71.25]];
    const scripts = [];
    for (const seed of seeds) {
      for (const [pa, pb] of powers) {
        for (const forced of [null, 0, 1]) {
          const show = buildScript(seed, pa, pb, forced, EXH_BEATS, defaultGates());
          scripts.push(scriptJson(show, RESULT_SECS_SHOW));
          const duel = buildScript(seed, pa, pb, forced, DUEL_BEATS, [[-120, 44], [GATE_X, 0]]);
          scripts.push(scriptJson(duel, RESULT_SECS_DUEL));
        }
      }
    }
    const cycles = [0, 1, 2, 3, 63000000, 63000001, 63071999, 4000000000];
    const matchups = cycles.map(c => {
      const m = matchup(c);
      const s = exhibitionScript(m);
      return {
        cycle: c,
        idx: m.idx,
        power: m.power,
        seed: m.seed,
        chance: m.chance,
        payout: m.payout,
        winner: s.winner,
        beats: s.beats.length,
        matchNumber: matchNumber(c),
      };
    });
    return {
      timing: {
        cycle: CYCLE_SECS,
        intro: INTRO_SECS,
        beat: BEAT_SECS,
        ko: KO_SECS,
        resultShow: RESULT_SECS_SHOW,
        resultDuel: RESULT_SECS_DUEL,
        exhBeats: EXH_BEATS,
        duelBeats: DUEL_BEATS,
        predictLock: PREDICT_LOCK_SECS,
        watchMin: WATCH_MIN_SECS,
        watchRelief: WATCH_STRESS_RELIEF,
        arenaCenter: [ARENA_CX, ARENA_CY],
        watchSpot: WATCH_SPOT,
        fightZone: FIGHT_ZONE,
      },
      specials: SPECIAL_NAMES,
      playerSpecial: PLAYER_SPECIAL,
      rankColors: RANK_COLORS,
      playerColor: PLAYER_COLOR,
      rankBody: RANK_BODY,
      crowd: crowdSpots(),
      texts: [introLine('가', '나'), startLine(), koLine('나'), resultLine('가', false), resultLine('가', true)],
      scripts,
      matchups,
      payouts: [0.05, 0.16, 0.3, 0.5, 0.62, 0.84, 0.95].map(predictPayout),
      cycleOf: [cycleOf(0), cycleOf(27.999), cycleOf(28), cycleOf(1765000000.25), cycleOf(1765000013.5)],
    };
  }

  const api = {
    CYCLE_SECS, INTRO_SECS, BEAT_SECS, KO_SECS, RESULT_SECS_SHOW, RESULT_SECS_DUEL,
    EXH_BEATS, DUEL_BEATS, PREDICT_LOCK_SECS,
    ARENA_CX, ARENA_CY, HALF_GAP, CENTER_X_MIN, CENTER_X_MAX, CENTER_Y_LIMIT, KO_SLIDE, GATE_X, GATE_WEST_X,
    U_WIND, U_HIT, U_SETTLE, U_STRIKE_END,
    WATCH_MIN_SECS, WATCH_STRESS_RELIEF, WATCH_SPOT, FIGHT_ZONE, PREDICT_BASE, PREDICT_MIN, PREDICT_MAX,
    SPECIAL_NAMES, PLAYER_SPECIAL, RANK_COLORS, PLAYER_COLOR, RANK_BODY, crowdSpots,
    KIND, ACT, PHASE, BANNER, MOTION, lands,
    makeRng, mixSeed, defaultGates, buildScript,
    koTime, resultTime, totalSecs, finalHp, closeCall,
    beatLine, introLine, startLine, koLine, resultLine,
    frameAt, predictPayout, cycleOf, matchup, exhibitionScript, matchNumber,
    parityDump,
  };

  root.LeafArenaShow = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
