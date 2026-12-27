/* 나뭇잎 섬 저장 지킴이 (웹 버전)
 *
 * 브라우저에 저장해 둔 내용을 읽지 못할 때, 무엇이든 덮어쓰기 전에 원본을 따로 보관한다.
 * 데스크톱 버전의 save.rs (load_safely · damaged_parts · preserve_damaged) 와 같은 생각을 따른다.
 *
 * 1. 저장 전체를 읽지 못하거나, 일부(수첩·앨범·발표회 진행 상태·라이벌 인연·탐험 기록·별똥별 기록·재료함 등)를 그대로 읽지 못하면
 *    읽기 전의 원본 글자를 `leaf_island_save_v2_kept` 에 보관한다 (최대 KEEP_MAX 개, 한 개 TEXT_MAX 글자. 같은 내용은 한 번만).
 * 2. 원본을 보관하지 못하면(저장 공간 부족 등) 덮어쓰지 않도록 저장을 멈춘다(hold). 플레이어가 게임 안에서 정할 때까지 그대로다.
 * 3. 아무 문제 없이 읽은 저장은 `leaf_island_save_v2_good` 에 한 벌 남겨 둔다 (지난 정상 저장).
 *    읽지 못한 저장이 나온 뒤에는 플레이어가 확인할 때까지 이 한 벌을 바꾸지 않으므로, 그것으로 되돌릴 수 있다.
 *
 * 여기에는 판단·보관·문구만 있고 화면은 game.js 가 맡는다. 문제가 없는 저장은 예전과 똑같이 읽힌다.
 */
(function (root) {
  'use strict';

  const node = typeof module !== 'undefined' && module.exports && typeof require === 'function';
  const LC = node ? require('./collection.js') : root.LeafCollection;
  const LD = node ? require('./daily.js') : root.LeafDaily;
  const LE = node ? require('./ending.js') : root.LeafEnding;
  const LR = node ? require('./rival.js') : root.LeafRival;
  const LX = node ? require('./explore.js') : root.LeafExplore;
  const LN = node ? require('./starnight.js') : root.LeafStar;
  const LK = node ? require('./craft.js') : root.LeafCraft;

  const KEY = 'leaf_island_save_v2';
  /** 지난 정상 저장 한 벌: { v, at, text } */
  const GOOD_KEY = KEY + '_good';
  /** 읽지 못한 원본들: { v, list: [{ id, at, why, parts, open, text }] } */
  const KEPT_KEY = KEY + '_kept';
  /** 보관하는 원본의 최대 개수 (넘으면 가장 오래된 것부터 뺀다) */
  const KEEP_MAX = 3;
  /** 보관하는 글 한 개의 최대 길이 (글자 수). 보통의 저장은 수천~수만 글자다. */
  const TEXT_MAX = 200000;

  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

  /**
   * 저장에 적힌 값(orig)이 다듬어 읽은 값(norm)에 그대로 남아 있는가.
   * 저장에 없던 항목이 기본값으로 채워진 것은 잃은 것이 아니다. 값이 바뀌었거나 빠졌으면 false.
   */
  function keptAsWritten(orig, norm) {
    if (orig === null || orig === undefined) return true;
    if (Array.isArray(orig)) {
      return Array.isArray(norm) && orig.length === norm.length && orig.every((v, i) => keptAsWritten(v, norm[i]));
    }
    if (typeof orig === 'object') {
      return isObj(norm) && Object.keys(orig).every(k => k in norm && keptAsWritten(orig[k], norm[k]));
    }
    return orig === norm;
  }

  /** 저장된 수첩을 그날(dayNo)의 것으로 다듬는다. game.js 도 이 함수로 읽는다. */
  function normalizeJournal(raw, dayNo) {
    const src = isObj(raw) ? raw : {};
    return {
      ver: 1,
      stamps: LD.normalizeStamps(src.stamps),
      unlocks: LD.normalizeUnlocks(src.unlocks),
      collection: LC.normalize(src.collection),
      daily: LD.normalize(src.daily, dayNo),
    };
  }

  // 모양(목록인지 묶음인지)이 틀리면 통째로 새것이 되는 부분들: [이름, 'obj' | 'arr', 안내에 쓰는 말]
  const TOP_SHAPES = [
    ['growth', 'obj', '육성 기록'], ['inventory', 'arr', '가방'], ['house', 'obj', '집 꾸미기'], ['profile', 'obj', '프로필'],
    ['ownedFurn', 'obj', '가진 야외 가구'], ['ownedIndoor', 'obj', '가진 실내 가구'],
    ['placedFurniture', 'arr', '섬에 놓은 가구'], ['plantedFlowers', 'arr', '심은 꽃'],
  ];
  const GROWTH_SHAPES = [
    ['trophies', 'arr', '트로피'], ['diary', 'arr', '육성 일기'], ['friendship', 'arr', '주민 우정'],
    ['farmQuest', 'obj', '농장 퀘스트'], ['festival', 'obj', '축제 기록'], ['music', 'obj', '악기 기록'],
  ];
  function wrongShape(v, shape) {
    if (v === null || v === undefined) return false;
    return shape === 'arr' ? !Array.isArray(v) : !isObj(v);
  }

  /**
   * 저장 안에서, 적혀 있기는 한데 그대로 읽지 못해 고쳐 읽게 되는 부분의 이름들.
   * 비어 있지 않으면, 다음 저장이 그 부분을 덮어쓰기 전에 원본을 따로 보관해야 한다.
   */
  function damagedParts(data) {
    const out = [];
    if (!isObj(data)) return out;
    // 수첩의 오늘의 판은 날짜가 바뀌면 새로 뽑히므로, 저장된 날짜 그대로 읽어 본다 (날짜가 바뀐 것을 깨진 것으로 보지 않게).
    const dn = isObj(data.journal) && isObj(data.journal.daily) ? data.journal.daily.dayNo : null;
    const savedDay = typeof dn === 'number' && Number.isFinite(dn) ? dn : 1;
    if (!keptAsWritten(data.journal, normalizeJournal(data.journal, savedDay))) out.push('수첩');
    if (!keptAsWritten(data.album, LE.normalizeAlbum(data.album))) out.push('앨범');
    // 탐험 기록 · 별똥별 기록 · 재료함도 한 부분씩 따로 본다 (그 부분만 새로 시작하고 나머지는 그대로 읽는다).
    if (!keptAsWritten(data.explore, LX.normalize(data.explore))) out.push('탐험 기록');
    if (!keptAsWritten(data.stars, LN.normalize(data.stars))) out.push('별똥별 기록');
    if (!keptAsWritten(data.craft, LK.normalize(data.craft))) out.push('재료와 도시락');
    const g = data.growth;
    if (isObj(g)) {
      if (!keptAsWritten(g.run, LE.normalizeRun(g.run))) out.push('발표회 진행 상태');
      if (!keptAsWritten(g.rivals, LR.normalize(g.rivals))) out.push('라이벌 인연');
      if (!keptAsWritten(g.acts, LE.normalizeActs(g.acts))) out.push('활동 횟수');
      for (const [k, shape, label] of GROWTH_SHAPES) if (wrongShape(g[k], shape)) out.push(label);
    }
    for (const [k, shape, label] of TOP_SHAPES) if (wrongShape(data[k], shape)) out.push(label);
    return out;
  }

  // ---- 보관함 읽고 쓰기 (어느 것도 예외를 밖으로 내보내지 않는다) ----
  function getText(storage, key) {
    try {
      const t = storage.getItem(key);
      return typeof t === 'string' ? t : null;
    } catch (_) { return null; }
  }
  function setText(storage, key, text) {
    try { storage.setItem(key, text); return true; } catch (_) { return false; }
  }
  function parseObj(text) {
    try {
      const v = JSON.parse(text);
      return isObj(v) ? v : null;
    } catch (_) { return null; }
  }
  function cleanEntry(e) {
    if (!isObj(e) || typeof e.text !== 'string') return null;
    return {
      id: typeof e.id === 'number' && Number.isFinite(e.id) ? Math.floor(e.id) : 0,
      at: typeof e.at === 'number' && Number.isFinite(e.at) ? e.at : 0,
      why: e.why === 'parts' || e.why === 'replaced' || e.why === 'store' ? e.why : 'whole',
      parts: Array.isArray(e.parts) ? e.parts.filter(p => typeof p === 'string').slice(0, 24) : [],
      open: e.open === true,
      text: e.text,
    };
  }
  /** 보관해 둔 원본들 (오래된 것부터). 보관함 자체를 읽지 못하면 그 글을 통째로 한 칸에 담아 돌려준다. */
  function readKept(storage) {
    const text = getText(storage, KEPT_KEY);
    if (text === null || text === '') return [];
    const box = parseObj(text);
    if (!box || !Array.isArray(box.list)) return [{ id: 1, at: 0, why: 'store', parts: [], open: false, text: text.slice(0, TEXT_MAX) }];
    return box.list.map(cleanEntry).filter(Boolean).slice(-KEEP_MAX);
  }
  function writeKept(storage, list) {
    return setText(storage, KEPT_KEY, JSON.stringify({ v: 1, list }));
  }
  /**
   * 원본 글을 보관한다. 같은 글을 이미 보관해 두었으면 (저장하지 않고 새로고침한 경우) 새로 만들지 않고 그것을 돌려준다.
   * 돌려주는 값: { ok, entry, why } — 보관하지 못했으면 ok = false, why = 'big'(너무 큼) | 'full'(자리가 없음)
   */
  function keep(storage, text, why, parts, now) {
    if (typeof text !== 'string' || text.length > TEXT_MAX) return { ok: false, entry: null, why: 'big' };
    const list = readKept(storage);
    const same = list.find(e => e.text === text);
    if (same) return { ok: true, entry: same, why: '' };
    const entry = { id: list.reduce((m, e) => Math.max(m, e.id), 0) + 1, at: now, why, parts: (parts || []).slice(0, 24), open: true, text };
    let next = list.concat([entry]);
    const dropOne = () => {
      // 이미 확인을 마친 것부터, 그다음에는 가장 오래된 것부터 뺀다. 방금 넣은 것은 빼지 않는다.
      let i = next.findIndex(e => e !== entry && !e.open);
      if (i < 0) i = next.findIndex(e => e !== entry);
      if (i < 0) return false;
      next = next.filter((_, k) => k !== i);
      return true;
    };
    while (next.length > KEEP_MAX) if (!dropOne()) break;
    for (;;) {
      if (writeKept(storage, next)) return { ok: true, entry, why: '' };
      // 자리가 없으면 예전 보관분을 하나씩 내주며 다시 해 본다. 그래도 안 되면 보관함은 예전 그대로다 (쓰기에 실패하면 바뀌지 않는다).
      if (!dropOne()) return { ok: false, entry: null, why: 'full' };
    }
  }
  /** 안내를 확인했다고 적는다 (보관한 원본은 그대로 남는다). */
  function acknowledge(storage) {
    const list = readKept(storage);
    if (!list.some(e => e.open)) return true;
    for (const e of list) e.open = false;
    return writeKept(storage, list);
  }
  /** 보관한 원본들의 목록 (글은 빼고) */
  function listKept(storage) {
    return readKept(storage).map(e => ({ id: e.id, at: e.at, why: e.why, parts: e.parts, open: e.open, size: e.text.length }));
  }
  /** 보관한 원본의 글 (없으면 null) */
  function exportText(storage, id) {
    const e = readKept(storage).find(x => x.id === id);
    return e ? e.text : null;
  }

  /** 저장 한 벌을 한 줄로 알아볼 수 있게: 이름 · 육성 날짜 · 벨 */
  function summary(data) {
    const g = isObj(data) && isObj(data.growth) ? data.growth : {};
    const n = (v, def) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : def);
    const name = isObj(data) && typeof data.name === 'string' && data.name.trim() ? Array.from(data.name.trim()).slice(0, 12).join('') : '나뭇잎 주민';
    return { name, day: Math.max(1, n(g.day, 1)), bells: n(isObj(data) ? data.bells : null, 0) };
  }
  /** 지난 정상 저장 (없거나 읽지 못하면 null): { at, text, summary } */
  function readGood(storage) {
    const box = parseObj(getText(storage, GOOD_KEY) || '');
    if (!box || typeof box.text !== 'string') return null;
    const data = parseObj(box.text);
    if (!data) return null;
    return { at: typeof box.at === 'number' && Number.isFinite(box.at) ? box.at : 0, text: box.text, summary: summary(data) };
  }
  /** 문제 없이 읽은 저장을 지난 정상 저장으로 남긴다. 실패해도 게임에는 지장이 없다. */
  function refreshGood(storage, text, now) {
    if (typeof text !== 'string' || text.length > TEXT_MAX) return false;
    const old = parseObj(getText(storage, GOOD_KEY) || '');
    if (old && old.text === text) return true;
    return setText(storage, GOOD_KEY, JSON.stringify({ v: 1, at: now, text }));
  }
  /**
   * 지난 정상 저장으로 되돌린다 (다음에 화면을 새로 불러오면 그 저장으로 시작한다).
   * 지금의 저장이 멀쩡하면 그것도 보관함에 한 벌 남긴다 (남기지 못해도 되돌리기는 한다: 플레이어가 확인한 일이다).
   */
  function restoreGood(storage, now) {
    const good = readGood(storage);
    if (!good) return false;
    const current = getText(storage, KEY);
    if (current !== null && current !== good.text) {
      const data = parseObj(current);
      if (data && damagedParts(data).length === 0) keep(storage, current, 'replaced', [], now);
    }
    if (!setText(storage, KEY, good.text)) return false;
    acknowledge(storage);
    return true;
  }

  /**
   * 저장을 안전하게 불러온다. 무엇이든 덮어쓰기 전에 한 번만 부른다.
   * 돌려주는 값:
   *   status  'nostorage'(저장 공간을 쓸 수 없음) | 'new'(저장 없음) | 'ok' | 'parts'(일부를 고쳐 읽음) | 'whole'(전체를 읽지 못함)
   *   saved   게임이 읽을 저장 (없거나 전체를 읽지 못했으면 null)
   *   raw     읽기 전의 원본 글 (없으면 null)
   *   parts   고쳐 읽게 되는 부분의 이름들
   *   kept    이번에 읽지 못한 원본을 보관했는가
   *   hold    원본을 보관하지 못해, 플레이어가 정할 때까지 저장을 멈춰야 하는가
   *   keepFail '' | 'big' | 'full'
   *   earlier 이번이 아니라 지난번에 생긴 일인데 아직 확인하지 않았는가
   *   notice  플레이어에게 알려야 하는가
   *   good    되돌릴 수 있는 지난 정상 저장의 요약 { at, name, day, bells } (없으면 null)
   */
  function load(storage, now) {
    const out = { status: 'new', saved: null, raw: null, parts: [], kept: false, hold: false, keepFail: '', earlier: false, notice: false, good: null };
    let raw;
    try { raw = storage.getItem(KEY); } catch (_) { out.status = 'nostorage'; return out; }
    if (typeof raw !== 'string') raw = null;
    out.raw = raw;
    let damaged = false;
    if (raw !== null) {
      const data = parseObj(raw);
      if (!data) {
        out.status = 'whole';
        damaged = true;
      } else {
        out.saved = data;
        out.parts = damagedParts(data);
        out.status = out.parts.length ? 'parts' : 'ok';
        damaged = out.parts.length > 0;
      }
    }
    if (damaged) {
      const k = keep(storage, raw, out.status, out.parts, now);
      out.kept = k.ok;
      out.hold = !k.ok;
      out.keepFail = k.why;
      // 같은 원본을 이미 보관했고 안내도 확인했으면 (확인만 하고 저장 전에 새로고침한 경우) 다시 알리지 않는다.
      out.notice = !(k.ok && k.entry && !k.entry.open);
    } else {
      // 지난번에 읽지 못한 저장을 아직 확인하지 않았으면 다시 알리고, 지난 정상 저장은 그대로 둔다.
      const open = readKept(storage).filter(e => e.open);
      if (open.length) {
        const last = open[open.length - 1];
        out.earlier = true;
        out.notice = true;
        out.kept = true;
        out.parts = last.parts;
        out.earlierWhy = last.why;
      } else if (raw !== null) {
        refreshGood(storage, raw, now);
      }
    }
    if (out.notice) {
      const good = readGood(storage);
      if (good && good.text !== raw) out.good = { at: good.at, ...good.summary };
    }
    return out;
  }

  // ---- 문구 ----
  const UI = {
    title: '저장 데이터 안내',
    pill: '저장 안내', pillHold: '저장 멈춤 · 확인하기',
    downloadBtn: '원본 내려받기', copyBtn: '원본 글자 복사',
    restoreBtn: '지난 정상 저장으로 되돌리기…',
    continueBtn: '이대로 계속하기', newBtn: '새 섬에서 시작하기',
    overwriteBtn: '원본 없이 이어서 하기…',
    restoreTitle: '지난 정상 저장으로 되돌릴까요?',
    restoreGo: '되돌리기', back: '돌아가기',
    overwriteTitle: '원본을 덮어쓰고 이어서 할까요?',
    overwriteNote: '읽지 못한 원본은 따로 보관하지 못했어요. 이어서 하면 다음 저장 때 원본이 지워지고, 되돌릴 수 없어요. 필요하면 먼저 내려받아 두세요.',
    overwriteGo: '원본을 지우고 이어서 하기',
    archiveHead: '보관해 둔 원본',
    archiveNote: '읽지 못한 저장의 원본이에요. 이 브라우저에만 있고, 가장 최근 것 3개까지 남아요.',
    archiveEmpty: '보관해 둔 원본이 없어요.',
    archiveBtn: '내려받기',
    rowBtn: '열기',
    downloaded: '내려받기를 시작했어요. 내려받은 파일은 메모장으로 열 수 있어요.',
    downloadFail: '이 브라우저에서는 내려받지 못했어요. "원본 글자 복사"를 써 보세요.',
    copied: '원본 글자를 복사했어요. 메모장 같은 곳에 붙여 넣어 보관하세요.',
    copyFail: '복사하지 못했어요. "원본 내려받기"를 써 보세요.',
    continued: '알겠어요! 이대로 계속할게요. 보관한 원본은 프로필 창의 "저장 보관함"에서 다시 내려받을 수 있어요.',
    overwritten: '이어서 저장을 시작했어요.',
    restoreFail: '되돌리지 못했어요. 브라우저의 저장 공간을 확인해 주세요.',
    saveFail: '이 브라우저에 저장하지 못했어요 (저장 공간이 꽉 찼거나 막혀 있어요). 지금부터 한 일은 남지 않을 수 있어요.',
    holdToast: '저장이 멈춰 있어요. 왼쪽 위의 "저장 멈춤"을 눌러 확인해 주세요.',
  };
  function two(n) { return n < 10 ? `0${n}` : String(n); }
  /** "2026-12-27 14:05" (시각을 알 수 없으면 빈 글) */
  function dateText(ms) {
    if (!(typeof ms === 'number' && ms > 0)) return '';
    try {
      const d = new Date(ms);
      if (Number.isNaN(d.getTime())) return '';
      return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
    } catch (_) { return ''; }
  }
  /** 내려받는 파일 이름 */
  function fileName(ms) {
    const t = dateText(ms).replace(/[^0-9]/g, '');
    return `leaf-island-save-backup${t ? '-' + t : ''}.txt`;
  }
  function summaryLine(s) { return `${s.name} · 육성 ${s.day}일차 · ${s.bells.toLocaleString('en-US')}벨`; }
  function goodLine(good) {
    const when = dateText(good.at);
    return `지난번에 문제없이 불러온 저장이 남아 있어요: ${summaryLine(good)}${when ? ` (${when}에 남김)` : ''}`;
  }
  /** 보관함 목록의 한 줄 */
  function entryLine(e) {
    const what = e.why === 'parts' ? `일부를 읽지 못한 저장 (${e.parts.join(' · ') || '일부'})`
      : e.why === 'replaced' ? '되돌리기 전의 저장'
        : e.why === 'store' ? '읽지 못한 보관함'
          : '읽지 못한 저장';
    const when = dateText(e.at);
    return `${when ? when + ' · ' : ''}${what} · ${Math.max(1, Math.round(e.size / 1024))}KB`;
  }
  /**
   * 안내 창에 쓸 글. info = load() 의 결과.
   * 돌려주는 값: { head, lines: [..], warn: 보관하지 못했을 때의 경고 글(없으면 ''), good: 지난 정상 저장 줄(없으면 '') }
   */
  function notice(info) {
    const whole = info.status === 'whole' || (info.earlier && info.earlierWhy !== 'parts');
    const parts = info.parts.join(' · ');
    const lines = [];
    let head;
    if (info.earlier) {
      head = whole ? '지난번에 저장해 둔 내용을 읽지 못했어요.' : `지난번에 저장 가운데 읽지 못한 부분이 있었어요: ${parts}`;
      lines.push(whole ? '그래서 새 섬에서 시작했어요.' : '그 부분만 처음 상태로 돌리고, 나머지는 그대로 불러왔어요.');
    } else if (whole) {
      head = '저장해 둔 내용을 읽지 못했어요.';
      lines.push('그래서 지금은 새 섬에서 시작한 상태예요.');
    } else {
      head = `저장해 둔 내용 가운데 읽지 못한 부분이 있어요: ${parts}`;
      lines.push('그 부분만 처음 상태로 돌리고, 나머지(벨·능력치·수집품 등)는 그대로 불러왔어요.');
    }
    let warn = '';
    if (info.hold) {
      warn = (info.keepFail === 'big'
        ? '읽지 못한 원본이 너무 커서 따로 보관하지 못했어요.'
        : '브라우저의 저장 공간이 부족해서 읽지 못한 원본을 따로 보관하지 못했어요.')
        + ' 원본을 덮어쓰지 않도록 지금은 저장을 멈춰 두었어요. 아래에서 정하기 전까지는 새로 한 일이 저장되지 않아요.';
    } else {
      lines.push('읽지 못한 원본은 지우지 않고 이 브라우저에 따로 보관해 두었어요. 아래에서 파일로 내려받을 수 있어요.');
    }
    return { head, lines, warn, whole, good: info.good ? goodLine(info.good) : '' };
  }
  /** 되돌리기 확인 화면의 글 */
  function restoreNote(info, current) {
    const lost = info.hold ? ' 보관하지 못한 원본도 함께 지워져요.' : '';
    return `지금 진행 중인 내용(${summaryLine(current)})은 사라지고, 지난 정상 저장(${summaryLine(info.good)})으로 돌아가요.${lost} 되돌리면 화면을 새로 불러와요.`;
  }
  function rowText(n) { return `저장 보관함: 읽지 못한 저장의 원본 ${n}개`; }

  const api = {
    KEY, GOOD_KEY, KEPT_KEY, KEEP_MAX, TEXT_MAX, UI,
    keptAsWritten, normalizeJournal, damagedParts,
    readKept, keep, acknowledge, listKept, exportText,
    summary, readGood, refreshGood, restoreGood, load,
    dateText, fileName, summaryLine, goodLine, entryLine, notice, restoreNote, rowText,
  };
  root.LeafSave = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
