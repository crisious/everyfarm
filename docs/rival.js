/* 나뭇잎 섬 콘테스트 라이벌 - 규칙과 표 (웹 버전)
 *
 * 1. 콘테스트 종목마다 이름 있는 라이벌이 한 명씩 있다 (아린 · 세이 · 단우 · 루미).
 * 2. 라이벌의 점수는 예전 그대로 리그 표와 balance.js 의 식으로 정해진다. 여기서는 승패를 바꾸지 않는다.
 * 3. 경기 뒤에 건네는 한마디(우정 / 승부)로 인연이 쌓인다. 인연은 줄어들지 않고, 져도 잃는 것이 없다.
 *    0 낯선 사이 → 1 아는 사이(3) → 2 좋은 상대(9) → 3 단짝 친구 또는 평생의 맞수(18)
 *
 * 여기에는 계산과 문구만 있고 화면·입력·저장은 game.js 가 맡는다.
 * 데스크톱 버전의 src/rival.rs 와 반드시 같은 값을 내야 한다.
 * (tools/balance_check.mjs 가 데스크톱의 --rival-dump 출력과 parityDump() 를 비교한다.)
 */
(function (root) {
  'use strict';
  /** 벨 액수는 어디서나 세 자리마다 쉼표를 찍는다 (윗줄의 벨 표시와 같은 모양) */
  function fmtBell(n) { return String(Math.trunc(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  const COUNT = 4;
  /** 인연 단계가 오르는 값 (우정 + 승부) */
  const STAGE_AT = [3, 9, 18];
  /** 단계 코드의 이름: 0~2 는 단계 그대로, 3 = 3단계·우정이 앞섬, 4 = 3단계·승부가 앞섬 */
  const STAGE_NAMES = ['낯선 사이', '아는 사이', '좋은 상대', '단짝 친구', '평생의 맞수'];
  /** 답을 골랐을 때 그쪽에 쌓이는 값 */
  const REPLY_GAIN = 3;
  /** 답 없이 다음 경기를 맞았을 때 양쪽에 쌓이는 값 */
  const SKIP_GAIN = 1;
  const BOND_MAX = 99;
  const COUNT_MAX = 9999;
  /** 단계 보상: [단계, 벨, 그 종목 주 능력치] */
  const GIFTS = [[2, 200, 2], [3, 400, 3]];
  /** 종목별 주 능력치 번호 (체력 0 · 지성 1 · 감성 2 · 매력 3 · 사교 4 · 기품 5) */
  const PRIMARY = [2, 3, 0, 1];
  const STAT_NAMES = ['체력', '지성', '감성', '매력', '사교', '기품'];
  const CONTEST_SHORT = ['예술·음악', '매력·기품', '체력·무술', '지식 퀴즈'];
  /** 라이벌 점수가 흔들리는 폭 (balance 의 contestRivalScore 와 같은 값) */
  const SWING_LO = 0.94, SWING_HI = 1.06;

  // look = [몸, 머리 장식, 얼굴, 등, 목도리], 색은 [r, g, b]
  const RIVALS = [
    {
      name: '아린', title: '등대 섬에서 온 화가 지망생',
      story: '그림은 자신 있지만 남 앞에서 연주하는 건 처음이에요. 콩쿠르에서 "소리로 그리는 법"을 배우고 싶대요.',
      look: [2, 0, 3, 0, 5], skin: [255, 226, 204], hair: [88, 64, 110], shirt: [150, 120, 220],
      trophy: '아린과의 약속',
      hello: '안녕! 난 아린이야. 무대는 처음이라 떨리네.',
      win: '와, 네 소리에는 색이 있구나. 한 수 배웠어!',
      lose: '오늘은 내 붓이 좀 더 빨랐나 봐. 다음엔 모르겠는걸?',
      friend: '정말? 그럼 내일 등대 앞에서 같이 연습하자!',
      rival: '좋아, 다음 무대에서도 양보 안 할 거야!',
      idle: [
        '다음 콩쿠르에서 만나자!',
        '네 연주, 자꾸 생각나더라. 또 들려줘!',
        '요즘은 네 소리를 떠올리며 그림을 그려.',
        '새 그림이 완성되면 제일 먼저 너한테 보여 줄게!',
        '올해도 같은 무대에서 겨루는 거야. 약속!',
      ],
      epi: [
        '아린과는 콩쿠르장에서 만나면 반갑게 손을 흔들어요.',
        '아린과는 가끔 등대 앞에서 서로의 연습을 봐 줘요.',
        '아린은 지금도 새 그림이 완성되면 가장 먼저 보여 주러 와요.',
        '아린과는 해마다 같은 무대에서 다시 겨루기로 약속했어요.',
      ],
    },
    {
      name: '세이', title: '찻집의 막내',
      story: '무대에만 서면 얼어붙는 걸 고치려고 나왔어요. 할머니의 다도를 이어받는 게 꿈이래요.',
      look: [1, 0, 0, 0, 1], skin: [255, 232, 214], hair: [70, 96, 84], shirt: [120, 190, 170],
      trophy: '세이와의 약속',
      hello: '아, 안녕하세요… 세이예요. 잘 부탁드려요.',
      win: '역시 멋져요. 저도 그렇게 당당해지고 싶어요.',
      lose: '어… 제가 이겼어요? 손이 아직도 떨려요.',
      friend: '정말요? 그럼 찻집에서 차 한잔하면서 연습해요!',
      rival: '네! 다음에는 떨지 않고 겨뤄 볼게요.',
      idle: [
        '다음 무대에서도 뵐 수 있을까요?',
        '지난번보다 덜 떨었어요. 덕분이에요.',
        '무대가 조금씩 좋아지고 있어요.',
        '새 차를 우렸어요. 연습 끝나고 꼭 들러 주세요!',
        '올해 무대도 진지하게 겨뤄요. 물러서지 않을게요!',
      ],
      epi: [
        '세이와는 콘테스트장에서 만나면 수줍게 인사를 나눠요.',
        '세이는 가끔 찻집에서 새 차를 내어 주며 무대 이야기를 해요.',
        '세이의 찻집에는 지금도 내 이름이 적힌 찻잔이 놓여 있어요.',
        '세이는 이제 떨지 않아요. 해마다 가장 당당한 맞수로 무대에 서요.',
      ],
    },
    {
      name: '단우', title: '투기장의 수련생',
      story: '힘은 넘치는데 덜렁대요. 사범님께 "상대를 존중하는 법"을 배우는 중이래요.',
      look: [0, 0, 0, 3, 2], skin: [246, 208, 176], hair: [60, 48, 44], shirt: [232, 130, 90],
      trophy: '단우와의 약속',
      hello: '오! 네가 내 상대야? 난 단우. 살살 해 줘… 아니, 전력으로!',
      win: '으아, 졌다! 근데 속은 시원하네. 한 번 더!',
      lose: '헤헤, 이겼다! 그래도 네 발놀림은 진짜 멋졌어.',
      friend: '좋아! 새벽 달리기부터다. 늦으면 안 깨워 준다?',
      rival: '그 말 기다렸어! 다음엔 더 세게 간다!',
      idle: [
        '다음 대회에서 또 붙자!',
        '너랑 겨루고 나면 밥이 더 맛있어.',
        '사범님이 그러시는데, 좋은 상대는 보물이래.',
        '내일도 해변 달리기지? 먼저 가서 기다릴게!',
        '도전장 써 왔어! 올해도 받아 줄 거지?',
      ],
      epi: [
        '단우와는 대회장에서 만나면 주먹을 가볍게 맞대요.',
        '단우는 가끔 찾아와 새로 익힌 기술을 자랑해요.',
        '단우와는 지금도 새벽마다 해변을 함께 달려요.',
        '단우는 해마다 도전장을 들고 찾아와요. 물론 받아 줘요.',
      ],
    },
    {
      name: '루미', title: '별을 세는 책벌레',
      story: '밤마다 북쪽 설산에서 별을 봐요. 퀴즈보다 "같이 궁금해할 친구"를 찾고 있대요.',
      look: [0, 5, 1, 0, 3], skin: [252, 224, 200], hair: [52, 70, 120], shirt: [100, 140, 210],
      trophy: '루미와의 약속',
      hello: '안녕. 난 루미. 넌 어떤 문제를 좋아해?',
      win: '그 문제를 그렇게 풀다니… 풀이 좀 알려 줄래?',
      lose: '이번엔 내가 맞혔네. 근데 네 답도 재미있었어.',
      friend: '좋아. 오늘 밤 설산에서 별 보면서 문제 내기 하자.',
      rival: '응. 다음에는 더 어려운 문제로 겨루자.',
      idle: [
        '다음 퀴즈 대회에서 봐.',
        '네가 틀린 문제, 사실 나도 헷갈렸어.',
        '같이 궁금해하는 게 이렇게 재미있는 줄 몰랐어.',
        '새 별을 찾았어. 이름은 같이 짓자!',
        '올해의 마지막 문제는 네가 내 줘. 꼭 맞힐 거야.',
      ],
      epi: [
        '루미와는 대회장에서 만나면 새로 읽은 책 이야기를 해요.',
        '루미는 가끔 어려운 문제를 적은 쪽지를 건네고 가요.',
        '루미와는 지금도 맑은 밤이면 설산에서 함께 별을 세요.',
        '루미는 해마다 가장 어려운 문제를 들고 와요. 승부는 아직도 반반이에요.',
      ],
    },
  ];
  const UI = {
    friendBtn: '같이 연습하자', rivalBtn: '다음에도 승부다',
    replyNote: '답은 안 해도 돼요. 져도, 답하지 않아도 인연은 줄지 않아요.',
    head: '라이벌',
  };

  // ---- 상태 ----
  function emptyBond() {
    return { met: false, wins: 0, losses: 0, friend: 0, rivalry: 0, pending: false, lastWon: false, gift: 0 };
  }
  function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
  function int(v, def, lo, hi) {
    return isNum(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : def;
  }
  function normalizeBond(raw) {
    const out = emptyBond();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    out.wins = int(raw.wins, 0, 0, COUNT_MAX);
    out.losses = int(raw.losses, 0, 0, COUNT_MAX);
    out.friend = int(raw.friend, 0, 0, BOND_MAX);
    out.rivalry = int(raw.rivalry, 0, 0, BOND_MAX);
    out.met = raw.met === true || out.wins + out.losses > 0 || out.friend + out.rivalry > 0;
    out.pending = raw.pending === true && out.met;
    out.lastWon = raw.lastWon === true;
    // 받은 보상은 지금 단계를 넘을 수 없다.
    out.gift = Math.min(int(raw.gift, 0, 0, 3), stage(out));
    return out;
  }
  /** 저장된 라이벌 인연 4개를 다듬는다. */
  function normalize(raw) {
    const list = Array.isArray(raw) ? raw : [];
    return [0, 1, 2, 3].map(i => normalizeBond(list[i]));
  }

  // ---- 인연 ----
  function bondTotal(b) { return b.friend + b.rivalry; }
  /** 인연 단계 0~3 */
  function stage(b) {
    const t = bondTotal(b);
    return t >= STAGE_AT[2] ? 3 : t >= STAGE_AT[1] ? 2 : t >= STAGE_AT[0] ? 1 : 0;
  }
  /** 단계 코드 0~4 (3단계는 우정이 앞서면 3, 승부가 앞서면 4) */
  function code(b) {
    const s = stage(b);
    return s < 3 ? s : (b.friend >= b.rivalry ? 3 : 4);
  }
  /** 다음 단계까지 남은 인연 (3단계면 0) */
  function toNext(b) {
    const s = stage(b);
    return s >= 3 ? 0 : STAGE_AT[s] - bondTotal(b);
  }
  /** 아직 받지 않은 단계 보상을 챙긴다. 받을 단계의 목록을 돌려준다. */
  function settle(b) {
    const s = stage(b);
    const due = [];
    for (const [st] of GIFTS) if (st > b.gift && st <= s) due.push(st);
    if (s > b.gift) b.gift = s;
    return due;
  }
  /** 경기 한 번을 적는다. 지난 경기의 답이 없었으면 양쪽에 조금씩 쌓고 마무리한다. 새로 받을 단계 보상의 목록을 돌려준다. */
  function afterMatch(b, won) {
    if (b.pending) {
      b.friend = Math.min(BOND_MAX, b.friend + SKIP_GAIN);
      b.rivalry = Math.min(BOND_MAX, b.rivalry + SKIP_GAIN);
    }
    b.met = true;
    if (won) b.wins = Math.min(COUNT_MAX, b.wins + 1); else b.losses = Math.min(COUNT_MAX, b.losses + 1);
    b.lastWon = !!won;
    b.pending = true;
    return settle(b);
  }
  /** 경기 뒤의 답 (0 우정, 1 승부). 답을 기다리는 중이 아니면 아무 일도 없다(null). */
  function reply(b, choice) {
    if (!b.pending) return null;
    if (choice === 0) b.friend = Math.min(BOND_MAX, b.friend + REPLY_GAIN);
    else b.rivalry = Math.min(BOND_MAX, b.rivalry + REPLY_GAIN);
    b.pending = false;
    return settle(b);
  }
  /** 단계 보상 [벨, 능력치] */
  function gift(st) {
    for (const [s, bells, stat] of GIFTS) if (s === st) return [bells, stat];
    return [0, 0];
  }
  /** 인연 3단계인 라이벌 수 */
  function topCount(bonds) {
    let n = 0;
    for (const b of bonds) if (stage(b) >= 3) n++;
    return n;
  }
  /** 리그의 라이벌 기준 점수로 본 예상 점수 범위 [낮게, 높게] */
  function scoreRange(rivalBase) {
    return [Math.round(rivalBase * SWING_LO), Math.round(rivalBase * SWING_HI)];
  }

  // ---- 문구 ----
  /** "아린 · 아는 사이 · 2승 1패" */
  function headLine(k, b) {
    const r = RIVALS[k];
    if (!b.met) return `${r.name} · ${r.title}`;
    return `${r.name} · ${STAGE_NAMES[code(b)]} · ${b.wins}승 ${b.losses}패`;
  }
  function rangeLine(rivalBase) {
    const [lo, hi] = scoreRange(rivalBase);
    return `라이벌 예상 점수 ${lo}~${hi}`;
  }
  /** 지금 라이벌이 건네는 한마디 */
  function line(k, b) {
    const r = RIVALS[k];
    if (!b.met) return r.hello;
    if (b.pending) return b.lastWon ? r.win : r.lose;
    return r.idle[code(b)];
  }
  /** 답한 뒤 라이벌이 돌려주는 말 */
  function replyLine(k, choice) { return choice === 0 ? RIVALS[k].friend : RIVALS[k].rival; }
  /** 인연의 진행: "인연 5 (우정 3 · 승부 2) · 다음 단계까지 4" */
  function bondLine(b) {
    const left = toNext(b);
    return `인연 ${bondTotal(b)} (우정 ${b.friend} · 승부 ${b.rivalry})` + (left > 0 ? ` · 다음 단계까지 ${left}` : ' · 가장 깊은 사이');
  }
  /** 단계가 올랐을 때의 안내 */
  function stageToast(k, b, st) {
    const [bells, stat] = gift(st);
    const name = STAGE_NAMES[st < 3 ? st : code(b)];
    return `${RIVALS[k].name}: '${name}' 사이가 되었어요! +${fmtBell(bells)}벨 · ${STAT_NAMES[PRIMARY[k]]} +${stat}` + (st >= 3 ? ` · 트로피 '${RIVALS[k].trophy}'` : '');
  }
  function stageDiary(k, b, st) {
    return `${RIVALS[k].name}와(과) '${STAGE_NAMES[st < 3 ? st : code(b)]}' 사이가 되었어요!`;
  }
  /** 앨범의 라이벌 요약 한 줄 */
  function summaryLine(k, b) {
    const r = RIVALS[k];
    if (!b.met) return `${r.name} (${CONTEST_SHORT[k]}) · 아직 만나지 않았어요`;
    return `${r.name} (${CONTEST_SHORT[k]}) · ${STAGE_NAMES[code(b)]} · ${b.wins}승 ${b.losses}패`;
  }
  /** 후일담의 라이벌 줄 (단계 코드 0 이면 없음) */
  function epilogueLine(k, c) {
    return c >= 1 && c <= 4 ? RIVALS[k].epi[c - 1] : null;
  }

  // ---- 두 버전 비교용 표 ----
  function parityDump() {
    const mk = (friend, rivalry, pending, lastWon, gift, wins, losses) =>
      ({ met: true, wins, losses, friend, rivalry, pending, lastWon, gift });
    const bonds = [
      emptyBond(), mk(0, 0, true, true, 0, 1, 0), mk(0, 0, true, false, 0, 0, 1), mk(3, 0, false, true, 1, 1, 0),
      mk(1, 1, false, false, 0, 0, 1), mk(2, 1, true, true, 0, 2, 0), mk(6, 3, false, true, 2, 3, 0), mk(4, 4, true, false, 1, 1, 3),
      mk(9, 9, false, true, 3, 6, 0), mk(8, 10, false, false, 3, 2, 5), mk(17, 0, true, true, 2, 6, 0), mk(0, 17, true, false, 2, 0, 6),
      mk(99, 99, true, true, 3, 9999, 9999), mk(12, 6, false, true, 0, 4, 2),
    ];
    const clone = (b) => ({ ...b });
    const raws = [
      null, 5, 'x', {}, [],
      [{ met: true, wins: 2, losses: 1, friend: 3, rivalry: 3, pending: true, lastWon: true, gift: 1 }],
      [null, { wins: -1, losses: 1e9, friend: 200, rivalry: 2.9, gift: 9 }, { met: false, friend: 1 }, { pending: true }, { met: true }],
      [{ met: true, friend: 18, gift: 3 }, { met: true, friend: 3, gift: 3 }, { met: 'yes', wins: 1, pending: true, lastWon: 1 }, { friend: 'a', rivalry: null, gift: 2 }],
    ];
    // 종목마다 경기와 답을 이어 가는 흐름: [이겼나, 답(-1 없음, 0 우정, 1 승부)]
    const scripts = [
      [[true, 0], [false, 0], [true, 0], [true, 0], [false, 0], [true, 0], [true, 0]],
      [[false, 1], [false, 1], [false, 1], [false, 1], [false, 1], [false, 1]],
      [[true, -1], [true, -1], [false, -1], [true, -1], [true, -1], [false, -1], [true, -1], [true, -1], [true, -1], [true, -1]],
      [[true, 0], [true, 1], [false, -1], [true, 1], [false, 0], [true, 1], [true, 1], [false, 0]],
    ];
    const flows = scripts.map((steps, k) => {
      const b = emptyBond();
      return steps.map(([won, ans]) => {
        const due1 = afterMatch(b, won);
        const said = line(k, b);
        const due2 = ans >= 0 ? reply(b, ans) : [];
        return { bond: clone(b), due: due1.concat(due2), said, stage: stage(b), code: code(b), head: headLine(k, b), bondLine: bondLine(b), toasts: due1.concat(due2).map(st => stageToast(k, b, st)) };
      });
    });
    return {
      rules: {
        count: COUNT, stageAt: STAGE_AT, stageNames: STAGE_NAMES, replyGain: REPLY_GAIN, skipGain: SKIP_GAIN, bondMax: BOND_MAX, countMax: COUNT_MAX,
        gifts: GIFTS, primary: PRIMARY, statNames: STAT_NAMES, contestShort: CONTEST_SHORT, swing: [SWING_LO, SWING_HI], ui: UI,
        giftOf: [0, 1, 2, 3, 4].map(gift),
      },
      rivals: RIVALS.map((r, k) => ({
        name: r.name, title: r.title, story: r.story, look: r.look, skin: r.skin, hair: r.hair, shirt: r.shirt, trophy: r.trophy,
        hello: r.hello, win: r.win, lose: r.lose, friend: r.friend, rival: r.rival, idle: r.idle, epi: r.epi,
        replies: [replyLine(k, 0), replyLine(k, 1)],
        epilogue: [0, 1, 2, 3, 4, 5].map(c => epilogueLine(k, c)),
        views: bonds.map(b => ({ head: headLine(k, b), line: line(k, b), summary: summaryLine(k, b), diary: stageDiary(k, b, stage(b)), toast: stageToast(k, b, Math.max(2, stage(b))) })),
      })),
      bonds: bonds.map(b => ({ stage: stage(b), code: code(b), total: bondTotal(b), toNext: toNext(b), line: bondLine(b), due: settle(clone(b)) })),
      tops: [[0, 1, 2, 3], [8, 9, 10, 11], [8, 0, 0, 12], [3, 4, 5, 6]].map(ix => topCount(ix.map(i => bonds[i]))),
      noReply: (() => { const b = mk(3, 0, false, true, 1, 1, 0); return [reply(b, 0), reply(b, 1), clone(b)]; })(),
      normalized: raws.map(normalize),
      ranges: [130, 220, 340, 500, 700].map(v => ({ range: scoreRange(v), line: rangeLine(v) })),
      flows,
    };
  }

  const api = {
    COUNT, STAGE_AT, STAGE_NAMES, REPLY_GAIN, SKIP_GAIN, BOND_MAX, COUNT_MAX, GIFTS, PRIMARY, STAT_NAMES, CONTEST_SHORT, RIVALS, UI,
    emptyBond, normalizeBond, normalize, bondTotal, stage, code, toNext, settle, afterMatch, reply, gift, topCount, scoreRange,
    headLine, rangeLine, line, replyLine, bondLine, stageToast, stageDiary, summaryLine, epilogueLine,
    parityDump,
  };
  root.LeafRival = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
