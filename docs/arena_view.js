// 나뭇잎 섬 이야기 - 투기장 경기 장면 그리기 (웹)
// 무엇을 그릴지는 game.js 가 정하고(scene), 여기서는 캔버스에 그리기만 한다.
// 데스크톱의 src/arena_view.rs 와 같은 모양·같은 수치로 그린다.
//
// 월드 좌표로 그리는 함수(drawGround, drawSpectator, drawFlag, drawFighter, drawWorldOverlay)는
// 캔버스에 카메라 변환이 걸린 상태에서 부르고, drawScreenOverlay 는 화면 좌표에서 부른다.
(function (root) {
  'use strict';
  const S = root.LeafArenaShow;
  const ACT = S.ACT;
  const PI = Math.PI;
  const TAU = Math.PI * 2;
  const FONT = '"Jua", "Noto Sans KR", "Malgun Gothic", sans-serif';

  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (x) => { const v = clamp(x, 0, 1); return v * v * (3 - 2 * v); };
  const fract = (x) => x - Math.floor(x);
  const rad = (deg) => deg * PI / 180;
  const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
  /** 투명도 a 는 0 ~ 255 (데스크톱과 같은 눈금) */
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${(clamp(a, 0, 255) / 255).toFixed(3)})`;
  const lighten = (c, k) => c.map(v => Math.floor(v + (255 - v) * k));
  const darken = (c, k) => c.map(v => Math.floor(v * (1 - k)));

  // ---- 작은 그리기 도구 ----
  function line(c, x0, y0, x1, y1, width, style) {
    if (width <= 0) return;
    c.lineWidth = width; c.strokeStyle = style;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  }
  function disc(c, x, y, r, style) {
    if (r <= 0) return;
    c.fillStyle = style;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  function ring(c, x, y, r, width, style) {
    if (r <= 0 || width <= 0) return;
    c.lineWidth = width; c.strokeStyle = style;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  }
  function oval(c, x, y, rx, ry, style) {
    if (rx <= 0 || ry <= 0) return;
    c.fillStyle = style;
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
  }
  function ovalRing(c, x, y, rx, ry, width, style) {
    if (rx <= 0 || ry <= 0 || width <= 0) return;
    c.lineWidth = width; c.strokeStyle = style;
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.stroke();
  }
  function poly(c, pts, fill, strokeW, stroke) {
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (strokeW > 0 && stroke) { c.lineWidth = strokeW; c.strokeStyle = stroke; c.stroke(); }
  }
  function polyline(c, pts, width, style) {
    if (width <= 0) return;
    c.lineWidth = width; c.strokeStyle = style;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.stroke();
  }
  function star(c, x, y, r, rot, fill, strokeW, stroke) {
    if (r <= 0) return;
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = rot - PI * 0.5 + i * TAU / 10;
      const rr = i % 2 === 0 ? r : r * 0.46;
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
    c.fillStyle = fill; c.fill();
    if (strokeW > 0 && stroke) { c.lineWidth = strokeW; c.strokeStyle = stroke; c.stroke(); }
  }
  /**
   * 어두운 테두리를 두른 글자 (어떤 배경 위에서도 읽힌다).
   * size 는 화면에서 보이는 크기(px), unit 은 화면 1px 이 지금 좌표계에서 얼마인지 (월드에서는 1/배율).
   */
  function outlinedText(c, x, y, text, size, unit, fill, outline, align, baseline) {
    c.font = `${(size * unit).toFixed(2)}px ${FONT}`;
    c.textAlign = align || 'center';
    c.textBaseline = baseline || 'middle';
    c.lineJoin = 'round';
    c.lineWidth = clamp(size * 0.085, 1.2, 3.2) * 2 * unit;
    c.strokeStyle = outline;
    c.strokeText(text, x, y);
    c.fillStyle = fill;
    c.fillText(text, x, y);
  }

  // ---------------------------------------------------------------------------
  // 바닥 장식 (타일 위, 캐릭터 아래)
  // ---------------------------------------------------------------------------
  function drawGround(c, scene) {
    const cx = S.ARENA_CX, cy = S.ARENA_CY;
    c.save();
    // 경기장 바닥에 그려 둔 흰 선
    ovalRing(c, cx, cy, 178, 88, 3, rgba([255, 246, 220], 150));
    ovalRing(c, cx, cy, 170, 82, 1.2, rgba([170, 120, 72], 110));
    for (const s of [-1, 1]) {
      const mx = cx + s * S.HALF_GAP;
      line(c, mx, cy - 9, mx, cy + 9, 2.4, rgba([255, 246, 220], 130));
    }
    // 싸움이 벌어지는 자리를 살짝 밝혀 준다.
    if (scene.fighters.length > 0) {
      const glow = 16 + 26 * scene.hype;
      oval(c, scene.focus[0], scene.focus[1] + 4, 118, 44, rgba([255, 250, 222], glow));
      oval(c, scene.focus[0], scene.focus[1] + 4, 74, 27, rgba([255, 252, 232], glow));
    }
    c.restore();
  }

  // ---------------------------------------------------------------------------
  // 관중과 깃발
  // ---------------------------------------------------------------------------
  const CROWD_SHIRTS = [
    [236, 110, 104], [92, 164, 226], [248, 196, 74], [116, 196, 132],
    [186, 136, 226], [244, 150, 92], [96, 196, 200], [240, 138, 176],
  ];
  const CROWD_HAIR = [[72, 52, 46], [122, 82, 48], [46, 44, 58], [176, 122, 66], [226, 194, 124]];
  const CROWD_SKIN = [[255, 226, 198], [246, 208, 172], [226, 178, 138]];

  /** 관중 한 명. 흥분도가 오르면 뛰어오르고 팔을 흔든다. */
  function drawSpectator(c, x, y, idx, facingCamera, scene) {
    const t = scene.clock;
    const h = Math.floor(idx * 2654435761 / 16);
    const shirt = CROWD_SHIRTS[h % 8];
    const hair = CROWD_HAIR[Math.floor(h / 8) % 5];
    const skin = CROWD_SKIN[Math.floor(h / 40) % 3];
    const seed = idx * 1.713;
    const hype = clamp(scene.hype + scene.cheer * 0.35, 0, 1);
    // 평소에는 살짝 들썩이고, 큰 장면에서는 펄쩍 뛴다.
    const eager = 0.6 + 0.4 * (Math.floor(h / 120) % 5) / 4;
    const jumpAmp = 1.2 + 11 * hype * hype * eager;
    const jump = Math.abs(Math.sin(t * (4.6 + 4 * hype) + seed)) * jumpAmp;
    const sway = Math.sin(t * 1.7 + seed) * 1.2;
    const bx = x + sway, by = y - jump;

    c.save();
    oval(c, x, y + 2, 9, 3.4, 'rgba(30,22,12,0.22)');
    // 다리
    c.fillStyle = 'rgb(92,72,58)';
    for (const s of [-1, 1]) c.fillRect(bx + s * 3.2 - 1.8, by - 6.5, 3.6, 7);
    // 팔: 흥분하면 번쩍 든다.
    const raise = clamp((hype - 0.42) / 0.3, 0, 1);
    const wave = Math.sin(t * 9 + seed * 2) * 0.35 * raise;
    const sleeve = rgb(darken(shirt, 0.12));
    for (const s of [-1, 1]) {
      const shx = bx + s * 6, shy = by - 15;
      const upAngle = -PI * 0.5 + s * (0.55 + wave);
      const hx = shx + lerp(s * 3.5, Math.cos(upAngle) * 10, raise);
      const hy = shy + lerp(7.5, Math.sin(upAngle) * 10, raise);
      line(c, shx, shy, hx, hy, 3, sleeve);
      disc(c, hx, hy, 2, rgb(skin));
    }
    // 몸통
    c.fillStyle = rgb(shirt);
    c.beginPath(); c.roundRect(bx - 6.5, by - 17.5, 13, 12, 3.5); c.fill();
    // 머리
    const hx = bx, hy = by - 23;
    if (facingCamera) {
      disc(c, hx, hy - 1.6, 7.4, rgb(hair));
      disc(c, hx, hy + 0.6, 6.2, rgb(skin));
      for (const s of [-1, 1]) disc(c, hx + s * 2.4, hy + 0.4, 0.95, 'rgb(62,44,36)');
      if (hype > 0.6) disc(c, hx, hy + 3.1, 1.5, 'rgb(196,84,78)');
    } else {
      disc(c, hx, hy, 7.2, rgb(hair));
      disc(c, hx, hy + 5.2, 2.6, rgb(skin));
    }
    // 몇몇은 작은 응원 깃발을 든다.
    if (idx % 4 === 1) {
      const sideColor = scene.flagColors[Math.floor(idx / 4) % 2];
      const px = bx + 8, py = by - 18 - raise * 6;
      const tx = px + 1.5 + wave * 6, ty = py - 17;
      line(c, px, py, tx, ty, 1.5, 'rgb(136,98,60)');
      const flutter = Math.sin(t * (6 + 6 * hype) + seed) * 2.2;
      poly(c, [[tx, ty], [tx + 11, ty + 3.2 + flutter], [tx + 0.6, ty + 7.4]], rgb(sideColor), 0.8, rgb(darken(sideColor, 0.3)));
    }
    c.restore();
  }

  /** 관중석 양 끝의 큰 깃발 (지금 싸우는 두 선수의 상징 색) */
  function drawFlag(c, x, y, side, scene) {
    const color = scene.flagColors[Math.min(side, 1)];
    const dir = side === 0 ? 1 : -1;
    const topY = y - 74;
    c.save();
    oval(c, x, y + 2, 7, 2.8, 'rgba(30,22,12,0.235)');
    line(c, x, y, x, topY, 3.2, 'rgb(132,92,54)');
    const t = scene.clock;
    const speed = 3.2 + 5 * scene.hype;
    const segs = 6, len = 34, height = 22;
    const upper = [], lower = [];
    for (let i = 0; i <= segs; i++) {
      const q = i / segs;
      const wave = Math.sin(t * speed - q * 3.4 + side) * 3.2 * q;
      const px = x + dir * q * len;
      const taper = 1 - 0.45 * q;
      upper.push([px, topY + 3 + wave]);
      lower.push([px, topY + 3 + height * taper + wave]);
    }
    poly(c, upper.concat(lower.slice().reverse()), rgb(color), 0, null);
    // 물결 무늬
    const shade = rgb(darken(color, 0.12));
    for (let i = 1; i < segs; i += 2) poly(c, [upper[i], upper[i + 1], lower[i + 1], lower[i]], shade, 0, null);
    disc(c, x, topY, 3.2, 'rgb(246,206,90)');
    c.restore();
  }

  // ---------------------------------------------------------------------------
  // 선수
  // ---------------------------------------------------------------------------

  /** 투기장 랭크 선수의 겉모습 (rank 0 ~ 4) */
  function gladiatorLook(rank) {
    const r = clamp(Math.floor(rank) || 0, 0, 4);
    return {
      rank: r,
      parts: { bodyStyle: S.RANK_BODY[r], scarfStyle: [4, 3, 1, 4, 2][r], hat: 0, facePart: 0, backPart: 0 },
    };
  }
  /** 도전한 플레이어의 겉모습 */
  function playerLook(p) {
    const part = (v, max) => clamp(Math.floor(Number(v)) || 0, 0, max);
    return {
      rank: -1,
      parts: {
        bodyStyle: part(p && p.bodyStyle, 2), scarfStyle: part(p && p.scarfStyle, 5), hat: part(p && p.hat, 5),
        facePart: part(p && p.facePart, 4), backPart: part(p && p.backPart, 4),
      },
    };
  }

  const WEAPONS = [
    { kind: 'sword', len: 24, width: 5, blade: [196, 146, 92], edge: [128, 86, 48], guard: [128, 86, 48] },
    { kind: 'sword', len: 33, width: 4.2, blade: [224, 232, 242], edge: [112, 130, 158], guard: [86, 152, 214] },
    { kind: 'spear', len: 38, width: 7, blade: [226, 242, 238], edge: [46, 128, 112], guard: [58, 176, 150] },
    { kind: 'sword', len: 36, width: 7.5, blade: [252, 236, 168], edge: [176, 128, 36], guard: [236, 184, 52] },
    { kind: 'sword', len: 40, width: 9, blade: [246, 160, 170], edge: [140, 36, 56], guard: [246, 206, 90] },
  ];
  const PLAYER_WEAPON = { kind: 'leaf', len: 29, width: 10.5, blade: [112, 204, 122], edge: [48, 128, 66], guard: [150, 108, 66] };

  /** 손 위치에서 angle 방향으로 뻗은 무기를 그린다. 무기 끝 위치를 돌려준다. */
  function drawWeapon(c, hx, hy, angle, style, tone) {
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const nx = -dy, ny = dx;
    const at = (along, across) => [hx + dx * along + nx * across, hy + dy * along + ny * across];
    const wood = tone([140, 98, 58]);
    const blade = tone(style.blade), edge = tone(style.edge), guard = tone(style.guard);
    const hw = style.width * 0.5;
    if (style.kind === 'sword') {
      const a = at(-4.5, 0), b = at(4, 0);
      line(c, a[0], a[1], b[0], b[1], 3, wood);
      const base = 4.5, tipAt = base + style.len, shoulder = base + style.len - style.width * 0.9;
      poly(c, [at(base, -hw), at(shoulder, -hw), at(tipAt, 0), at(shoulder, hw), at(base, hw)], blade, 1, edge);
      const s0 = at(base + 2, 0), s1 = at(shoulder, 0);
      line(c, s0[0], s0[1], s1[0], s1[1], 1, 'rgba(255,255,255,0.59)');
      const g0 = at(base, -(hw + 3.2)), g1 = at(base, hw + 3.2);
      line(c, g0[0], g0[1], g1[0], g1[1], 3, guard);
      return at(tipAt, 0);
    }
    if (style.kind === 'spear') {
      const butt = at(-13, 0), base = at(style.len, 0);
      line(c, butt[0], butt[1], base[0], base[1], 2.8, wood);
      const L = style.len;
      poly(c, [at(L, -hw), at(L + 3, -hw * 1.15), at(L + 12, 0), at(L + 3, hw * 1.15), at(L, hw)], blade, 1, edge);
      const knob = at(L - 2, 0);
      disc(c, knob[0], knob[1], 2.6, guard);
      return at(L + 12, 0);
    }
    // 나뭇잎 검
    const a = at(-4.5, 0), b = at(4, 0);
    line(c, a[0], a[1], b[0], b[1], 3, wood);
    const base = 3.5, mid = base + style.len * 0.42, tipAt = base + style.len;
    poly(c, [at(base, 0), at(mid, -hw), at(tipAt, 0), at(mid, hw)], blade, 1.1, edge);
    const v0 = at(base + 1.5, 0), v1 = at(tipAt - 3, 0);
    line(c, v0[0], v0[1], v1[0], v1[1], 1, edge);
    const root0 = at(base, 0);
    disc(c, root0[0], root0[1], 2.2, guard);
    return at(tipAt, 0);
  }

  /** 초승달 모양의 베기 궤적. progress 0 ~ 1. */
  function drawSlashArc(c, cx, cy, dir, radius, progress, color, strength, alpha) {
    const a0 = rad(-150), a1 = rad(50);
    const sweep = Math.min(progress * 1.6, 1);
    const head = lerp(a0, a1, 1 - (1 - sweep) * (1 - sweep));
    const tail = Math.max(head - rad(165), a0);
    const fade = clamp(progress < 0.62 ? 1 : 1 - (progress - 0.62) / 0.38, 0, 1) * alpha;
    if (fade <= 0.01 || head - tail < 0.02) return;
    const segs = 16;
    const thickMax = Math.min(strength, 1.4);
    const crescent = (thinner) => {
      const outer = [], inner = [];
      for (let i = 0; i <= segs; i++) {
        const q = i / segs;
        const a = lerp(tail, head, q);
        const thick = 0.36 * Math.pow(q, 0.8) * thickMax * thinner;
        const ux = Math.cos(a) * dir, uy = Math.sin(a);
        outer.push([cx + ux * radius, cy + uy * radius]);
        inner.push([cx + ux * radius * (1 - thick), cy + uy * radius * (1 - thick)]);
      }
      return outer.concat(inner.reverse());
    };
    // 꼬리에서 머리 쪽으로 갈수록 진해진다.
    const tx = cx + Math.cos(tail) * dir * radius, ty = cy + Math.sin(tail) * radius;
    const hx = cx + Math.cos(head) * dir * radius, hy = cy + Math.sin(head) * radius;
    const tint = lighten(color, 0.35);
    const g1 = c.createLinearGradient(tx, ty, hx, hy);
    g1.addColorStop(0, rgba(tint, 0));
    g1.addColorStop(1, rgba(tint, 150 * fade));
    poly(c, crescent(1), g1, 0, null);
    const g2 = c.createLinearGradient(tx, ty, hx, hy);
    g2.addColorStop(0, 'rgba(255,255,255,0)');
    g2.addColorStop(1, rgba([255, 255, 255], 235 * fade));
    poly(c, crescent(0.55), g2, 0, null);
  }

  function hpColor(ratio) {
    if (ratio > 0.5) return [104, 214, 122];
    if (ratio > 0.25) return [250, 204, 76];
    return [240, 98, 88];
  }

  /**
   * 선수 한 명.
   * env.drawBody(c, parts, flipX): 발밑(0, 0)을 기준으로 캐릭터 몸을 그리는 함수 (game.js 가 넘겨준다)
   * env.elapsed: 잔움직임용 시계, env.zoom: 지금 화면 배율
   */
  function drawFighter(c, f, env) {
    const alpha = clamp(f.alpha, 0, 1);
    if (alpha <= 0.01) return;
    const el = env.elapsed;
    const unit = 1 / Math.max(env.zoom, 0.01);
    const dir = f.side === 0 ? 1 : -1;
    const ph = clamp(f.phase, 0, 1);
    const rank = f.look.rank;
    const style = rank >= 0 ? WEAPONS[Math.min(rank, 4)] : PLAYER_WEAPON;

    // 동작 -> 몸 기울기·늘이기·무기 각도 (무기 각도는 오른쪽을 볼 때 기준, 0 = 앞, -90 = 위)
    let lean = 0, sx = 1, sy = 1, bob = 0, jitter = 0, wpn = -55, reach = 0, dropped = false;
    switch (f.act) {
      case ACT.ENTER:
        bob = Math.abs(Math.sin(ph * TAU)) * 3;
        lean = 0.05 + Math.sin(ph * TAU) * 0.03;
        wpn = -112;
        break;
      case ACT.IDLE: {
        const breath = Math.sin(ph * TAU);
        sy = 1 + breath * 0.02;
        bob = (breath * 0.5 + 0.5) * 1.2;
        wpn = -55 + breath * 5;
        break;
      }
      case ACT.WINDUP: {
        const e = ease(ph);
        lean = -0.17 * e; sx = 1 + 0.07 * e; sy = 1 - 0.08 * e;
        wpn = lerp(-55, -160, e);
        break;
      }
      case ACT.DASH:
        lean = lerp(0.10, 0.30, ph); sx = 1.10; sy = 0.94; wpn = -162; reach = 2;
        break;
      case ACT.STRIKE: {
        const e = 1 - Math.pow(1 - ph, 3);
        lean = lerp(0.32, 0.12, ph); sx = 1.05; sy = 0.97;
        wpn = lerp(-162, 44, e); reach = 5;
        break;
      }
      case ACT.RECOVER: {
        const e = ease(ph);
        lean = lerp(0.10, 0, e); wpn = lerp(40, -55, e); reach = lerp(4, 0, e);
        break;
      }
      case ACT.HIT: {
        const k = 1 - ph;
        lean = -0.10 - 0.34 * k; sx = 1 - 0.05 * k; sy = 1 + 0.05 * k;
        wpn = -96 - 34 * k;
        jitter = Math.sin(f.t * 95) * 1.8 * k;
        break;
      }
      case ACT.GUARD:
        lean = -0.07; sx = 1.04; sy = 0.96; wpn = -93; reach = 6;
        jitter = Math.sin(f.t * 80) * 0.8 * (1 - ph);
        break;
      case ACT.DODGE: {
        const k = Math.sin(PI * ph);
        lean = -0.30 * k; sy = 1 - 0.07 * k;
        wpn = lerp(-55, 14, k);
        break;
      }
      case ACT.CLASH:
        lean = 0.17;
        jitter = Math.sin(f.t * 84) * 1.7;
        wpn = -36 + Math.sin(f.t * 70) * 4;
        reach = 7;
        break;
      case ACT.DOWN:
        lean = -1.46 * ease(Math.min(ph * 1.35, 1));
        dropped = true;
        break;
      case ACT.VICTORY: {
        const pump = Math.sin(ph * TAU);
        sy = 1 + 0.04 * pump; wpn = -90 + pump * 9; reach = -3;
        break;
      }
      default:
        break;
    }

    const px = f.x, py = f.y;
    const fx = px + jitter, fy = py - (f.lift + bob);
    const angle = lean * dir;
    const flash = clamp(f.flash, 0, 1);
    const down = f.act === ACT.DOWN;
    const flipX = dir < 0;
    const tone = (col) => rgb(col.map(v => Math.round(v + (255 - v) * flash)));
    /** 몸의 기울기·늘이기를 거친 자리 (월드 좌표) */
    const bodyPt = (lx, ly) => {
      const x = lx * dir * sx, y = ly * sy;
      const ca = Math.cos(angle), sa = Math.sin(angle);
      return [fx + x * ca - y * sa, fy + x * sa + y * ca];
    };
    const body = (ox, a, fl) => {
      c.save();
      c.translate(fx + ox, fy); c.rotate(angle); c.scale(sx, sy);
      c.globalAlpha = a;
      env.drawBody(c, f.look.parts, flipX);
      if (fl > 0.01) {
        // 맞는 순간의 번쩍임: 같은 몸을 한 번 더 밝게 겹친다.
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = a * fl;
        env.drawBody(c, f.look.parts, flipX);
      }
      c.restore();
    };

    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';

    // 그림자
    const shrink = 1 - clamp(f.lift / 44, 0, 0.45);
    oval(c, down ? px - dir * 20 * ph : px, py + 3, (down ? lerp(15, 27, ph) : 15) * shrink, 5.6 * shrink, rgba([30, 22, 12], 64 * alpha));

    // 필살기 기운
    if (f.aura > 0.01) {
      const ax = fx, ay = fy - 24;
      const pulse = 1 + 0.12 * Math.sin(el * 19);
      const k = clamp(f.aura, 0, 1) * alpha;
      disc(c, ax, ay, 34 * pulse, rgba(f.color, 52 * k));
      disc(c, ax, ay, 24 * pulse, rgba(lighten(f.color, 0.5), 66 * k));
      ovalRing(c, px, py + 2, 20 + 10 * pulse, 7 + 3 * pulse, 2.2, rgba(lighten(f.color, 0.6), 200 * k));
      for (let i = 0; i < 7; i++) {
        const rise = fract(el * 1.7 + i * 0.143);
        const a = el * 3.6 + i * TAU / 7;
        disc(c, ax + Math.cos(a) * (22 - rise * 8), py - rise * 62, 2.6 * (1 - rise), rgba([255, 246, 196], 230 * k * (1 - rise)));
      }
    }

    // 돌진 잔상
    if (f.act === ACT.DASH || (f.act === ACT.STRIKE && ph < 0.55)) {
      for (const [k, a] of [[2, 0.13], [1, 0.26]]) body(-dir * 13 * k, alpha * a, 0.4);
    }

    // 망토 (상위 랭크 선수)
    if (rank >= 2) {
      let flow;
      if (f.act === ACT.DASH || f.act === ACT.STRIKE) flow = 15;
      else if (f.act === ACT.HIT) flow = -6;
      else if (f.act === ACT.ENTER) flow = 7;
      else flow = 3 + Math.sin(el * 2.4 + f.side) * 1.6;
      const wave = Math.sin(el * 7 + f.side * 2) * 1.8;
      const cape = darken(S.RANK_COLORS[Math.min(rank, 4)], 0.22);
      c.globalAlpha = alpha;
      poly(c, [bodyPt(-1, -22), bodyPt(-10, -21), bodyPt(-12 - flow, -3 + wave), bodyPt(-3 - flow * 0.6, 0.5 + wave * 0.6)],
        tone(cape), 1, tone(darken(cape, 0.3)));
      c.globalAlpha = 1;
    }

    // 몸
    body(0, alpha, flash);

    // 랭크 선수의 장식
    c.globalAlpha = alpha;
    if (rank >= 0) {
      const col = S.RANK_COLORS[Math.min(rank, 4)];
      if (rank === 0) {
        // 수련생의 붉은 머리띠 매듭
        const knot = bodyPt(-12.5, -33);
        const band = tone([232, 84, 66]);
        const flap = Math.sin(el * 8) * 1.6;
        const e1 = bodyPt(-19, -30 + flap), e2 = bodyPt(-18, -35.5 - flap);
        line(c, knot[0], knot[1], e1[0], e1[1], 2.4, band);
        line(c, knot[0], knot[1], e2[0], e2[1], 2.4, band);
        disc(c, knot[0], knot[1], 2.3, band);
      } else {
        // 모자에 꽂은 깃털 장식
        const n = rank >= 3 ? 5 : 4;
        const sway = Math.sin(el * 6 + f.side) * 0.8;
        for (let i = 0; i < n; i++) {
          const p = bodyPt(-5 - i * (2.6 + sway * 0.3), -52 - i * 3.3 + i * i * 0.35);
          disc(c, p[0], p[1], 4.4 - i * 0.55, tone(i % 2 === 0 ? col : lighten(col, 0.25)));
        }
      }
      if (rank >= 3) {
        // 어깨 갑옷
        for (const s of [-1, 1]) {
          const sh = bodyPt(s * 10.5, -20.5);
          disc(c, sh[0], sh[1], 4.4, tone([246, 206, 90]));
          ring(c, sh[0], sh[1], 4.4, 1, tone([166, 118, 28]));
        }
      }
      if (rank === 2 && !dropped) {
        // 수호전사의 둥근 방패
        const sc = bodyPt(f.act === ACT.GUARD ? 15 : 9, -13);
        disc(c, sc[0], sc[1], 8.6, tone([66, 164, 146]));
        ring(c, sc[0], sc[1], 8.6, 1.8, tone([246, 214, 110]));
        disc(c, sc[0], sc[1], 2.6, tone([246, 214, 110]));
      }
    }

    // 무기
    let tip;
    if (dropped) {
      tip = drawWeapon(c, px + dir * (16 + 8 * ph), py + 3, dir > 0 ? 0.22 : PI - 0.22, style, tone);
    } else {
      const hand = bodyPt(13 + reach, -14);
      const aRight = rad(wpn) + lean * 0.55;
      tip = drawWeapon(c, hand[0], hand[1], dir > 0 ? aRight : PI - aRight, style, tone);
    }
    c.globalAlpha = 1;

    // 베기 궤적
    if (f.slash >= 0) {
      const scx = fx + dir * 7, scy = fy - 19;
      const radius = (style.len + 17) * f.slashScale;
      drawSlashArc(c, scx, scy, dir, radius, f.slash, f.color, f.slashScale, alpha);
      if (f.slashScale > 1.3) {
        drawSlashArc(c, scx, scy, dir, radius * 1.22, Math.max(f.slash - 0.08, 0), lighten(f.color, 0.3), 1, alpha * 0.7);
      }
    }

    // 승리의 반짝임
    if (f.act === ACT.VICTORY) {
      for (let i = 0; i < 4; i++) {
        const tw = fract(el * 3 + i * 0.25);
        const a = i * TAU / 4 + el * 1.5;
        const spx = tip[0] + Math.cos(a) * 9, spy = tip[1] + Math.sin(a) * 9 - tw * 8;
        const r = 2.6 * (1 - tw) * 1.8;
        const col = rgba([255, 244, 170], 240 * (1 - tw) * alpha);
        line(c, spx - r, spy, spx + r, spy, 1.4, col);
        line(c, spx, spy - r, spx, spy + r, 1.4, col);
      }
    }

    // 쓰러진 선수 머리 위의 별
    if (down && ph >= 0.95) {
      const head = bodyPt(0, -36);
      for (let i = 0; i < 3; i++) {
        const a = el * 4.2 + i * TAU / 3;
        star(c, head[0] + Math.cos(a) * 13, head[1] - 12 + Math.sin(a) * 4.5, 4.2, a * 0.7,
          rgba([255, 226, 96], 240 * alpha), 0.8, rgba([176, 122, 26], 220 * alpha));
      }
    }

    // 이름과 작은 체력 막대 (관전 화면에서는 위쪽 점수판이 대신하므로 색 표시만 한다)
    const tagY = down ? py - 30 : py - (66 + f.lift * 0.6);
    if (f.showBar) {
      // 두 선수가 붙어 있어도 이름이 겹치지 않게, 각자 바깥쪽으로 이름을 뻗는다.
      const size = clamp(10.5 * env.zoom, 11, 18);
      const left = f.side === 0;
      outlinedText(c, left ? px + 12 : px - 12, tagY, f.name, size, unit,
        rgba(lighten(f.color, 0.72), 255 * alpha), rgba([52, 34, 22], 230 * alpha), left ? 'right' : 'left', 'bottom');
      const w = 46, h = 5.4;
      const barX = left ? px + 12 - w : px - 12;
      c.fillStyle = rgba([46, 30, 20], 215 * alpha);
      c.beginPath(); c.roundRect(barX - 1.2, tagY + 2 - 1.2, w + 2.4, h + 2.4, 3); c.fill();
      const ratio = clamp(f.hp / 100, 0, 1);
      if (ratio > 0) {
        c.fillStyle = rgba(hpColor(ratio), 255 * alpha);
        c.beginPath(); c.roundRect(barX, tagY + 2, w * ratio, h, Math.min(2, w * ratio / 2)); c.fill();
      }
    } else if (!down) {
      const bobbing = Math.sin(el * 4 + f.side * 1.6) * 1.6;
      const ty = tagY + 4 + bobbing;
      poly(c, [[px, ty], [px - 5.5, ty - 8], [px + 5.5, ty - 8]], rgba(f.color, 255 * alpha), 1.4, rgba([255, 250, 236], 240 * alpha));
    }
    c.restore();
  }

  // ---------------------------------------------------------------------------
  // 타격 효과, 떠오르는 숫자, 현수막 (캐릭터 위)
  // ---------------------------------------------------------------------------
  const IMPACT_LIFE = { hit: 0.30, crit: 0.44, guard: 0.36, clash: 0.38, special: 0.70, ko: 0.80, dust: 0.45, whiff: 0.32 };
  function impactLife(kind) { return IMPACT_LIFE[kind] || 0.3; }

  function drawImpact(c, fx) {
    const u = clamp(fx.age / impactLife(fx.kind), 0, 1);
    const fade = 1 - u;
    const out = 1 - (1 - u) * (1 - u);
    const x = fx.x, y = fx.y;
    const rays = (count, angle0, r0, r1, longFor, width, style) => {
      for (let i = 0; i < count; i++) {
        const a = angle0 + i * TAU / count;
        const long = longFor(i);
        const dx = Math.cos(a), dy = Math.sin(a);
        line(c, x + dx * r0, y + dy * r0, x + dx * r1(long), y + dy * r1(long), width, style);
      }
    };
    switch (fx.kind) {
      case 'hit':
        rays(8, fx.seed, 7 + 20 * out, () => 15 + 30 * out, () => 1, 2.8 * fade + 0.6, rgba([255, 244, 196], 255 * fade));
        disc(c, x, y, 8 * fade, rgba([255, 255, 255], 210 * fade * fade));
        break;
      case 'crit':
        rays(12, fx.seed, 9 + 22 * out, (long) => 20 + 50 * out * long, (i) => (i % 2 === 0 ? 1 : 0.62), 3.4 * fade + 0.6, rgba([255, 226, 120], 255 * fade));
        ring(c, x, y, 12 + 44 * out, 3.2 * fade, rgba([255, 196, 84], 235 * fade));
        star(c, x, y, 15 - 6 * u, fx.seed, rgba([255, 255, 240], 225 * fade * fade), 0, null);
        break;
      case 'guard': {
        // 공격을 받아낸 방패 모양의 빛
        const cx = x - fx.dir * 4;
        const r = 17 + 7 * out;
        const pts = [];
        for (let i = 0; i <= 12; i++) {
          const a = rad(-70 + i * 140 / 12);
          pts.push([cx + Math.cos(a) * r * fx.dir, y + Math.sin(a) * r]);
        }
        polyline(c, pts, 5 * fade + 1, rgba([170, 222, 255], 250 * fade));
        polyline(c, pts, 2 * fade + 0.5, rgba([255, 255, 255], 250 * fade));
        for (let i = 0; i < 5; i++) {
          const a = fx.seed + i * 1.3;
          const k = 12 + 34 * out;
          disc(c, x + fx.dir * (0.5 + 0.5 * Math.abs(Math.cos(a))) * k, y + Math.sin(a) * k, 2.2 * fade, rgba([214, 240, 255], 240 * fade));
        }
        break;
      }
      case 'clash':
        rays(8, fx.seed * 0.3, 4, (long) => 14 + 34 * out * long, (i) => (i % 2 === 0 ? 1 : 0.5), 3 * fade + 0.5, rgba([255, 232, 140], 255 * fade));
        for (let i = 0; i < 7; i++) {
          const a = fx.seed + i * 0.9;
          const k = 10 + 48 * out;
          disc(c, x + Math.cos(a) * k, y + (Math.sin(a) * 0.8 - 0.3) * k + 26 * u * u, 2.4 * fade, rgba([255, 214, 96], 250 * fade));
        }
        disc(c, x, y, 9 * fade, rgba([255, 255, 255], 240 * fade));
        break;
      case 'special': {
        // 바닥에 퍼지는 충격파
        for (const [delay, width] of [[0, 4.6], [0.22, 3.0]]) {
          const v = clamp((u - delay) / (1 - delay), 0, 1);
          if (v > 0) {
            const vo = 1 - (1 - v) * (1 - v);
            ovalRing(c, x, y + 22, 22 + 104 * vo, 8 + 38 * vo, width * (1 - v), rgba(lighten(fx.color, 0.35), 240 * (1 - v)));
          }
        }
        rays(16, fx.seed, 10 + 26 * out, (long) => 26 + 76 * out * long, (i) => (i % 2 === 0 ? 1 : 0.6), 4 * fade + 0.6, rgba(lighten(fx.color, 0.55), 255 * fade));
        disc(c, x, y, 18 * fade, rgba([255, 255, 255], 215 * fade * fade));
        star(c, x, y, 22 - 8 * u, fx.seed + u, rgba([255, 250, 214], 225 * fade * fade), 0, null);
        break;
      }
      case 'ko':
        ring(c, x, y, 14 + 70 * out, 4 * fade, rgba([255, 214, 96], 235 * fade));
        star(c, x, y - 30, 9 + 12 * out, fx.seed + u * 1.6, rgba([255, 236, 130], 230 * fade), 1.4, rgba([196, 120, 24], 230 * fade));
        break;
      case 'dust':
        for (let i = 0; i < 5; i++) {
          const spread = 5 + i * 4.5;
          disc(c, x - fx.dir * (spread + 20 * out), y - (1 + i * 1.8 * out + 6 * out), 3.2 + 4.2 * out - i * 0.3, rgba([226, 198, 150], 150 * fade));
        }
        break;
      case 'whiff':
        for (let i = 0; i < 3; i++) {
          const ly = y + (i - 1) * 9;
          const x0 = x - fx.dir * (6 + 30 * out);
          line(c, x0, ly, x0 - fx.dir * (22 - i * 4), ly, 2.2 * fade + 0.4, rgba([226, 250, 240], 220 * fade));
        }
        break;
      default:
        break;
    }
  }

  function bannerLook(banner, elapsed) {
    const age = banner.age;
    return {
      pop: 1 + 0.7 * Math.pow(1 - Math.min(age / 0.2, 1), 2),
      alpha: Math.min(age / 0.08, 1),
      wobble: age < 0.45 ? Math.sin(elapsed * 60) * 2 * (1 - age / 0.45) : 0,
    };
  }

  /** 캐릭터들 위에 얹는 효과 (월드 좌표): 타격 불꽃, 떠오르는 숫자, 그리고 관전 중이 아닐 때의 현수막 */
  function drawWorldOverlay(c, scene, env) {
    const unit = 1 / Math.max(env.zoom, 0.01);
    c.save();
    c.lineCap = 'round';
    for (const fx of scene.impacts) drawImpact(c, fx);
    // 관전 중이 아닐 때는 선수 머리 위에 이름표가 있으므로 숫자를 그 위로 띄운다.
    const tagLift = scene.spectating ? 0 : 26;
    for (const fl of scene.floaters) {
      const u = clamp(fl.age / fl.life, 0, 1);
      const rise = 1 - (1 - u) * (1 - u);
      const pop = 1 + 0.5 * (1 - Math.min(fl.age / 0.14, 1));
      const alpha = u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3;
      const size = clamp(fl.size * pop * (0.55 + 0.45 * env.zoom), 10, 46);
      outlinedText(c, fl.x, fl.y - tagLift - rise * 40, fl.text, size, unit, rgba(fl.color, 255 * alpha), rgba([48, 30, 20], 235 * alpha));
    }
    if (scene.banner && !scene.spectating) {
      const look = bannerLook(scene.banner, env.elapsed);
      const size = clamp(30 * env.zoom, 18, 40) * look.pop;
      outlinedText(c, S.ARENA_CX + look.wobble * unit, S.ARENA_CY - 128, scene.banner.text, size, unit,
        rgba(scene.banner.color, 255 * look.alpha), rgba([58, 32, 18], 240 * look.alpha));
    }
    c.restore();
  }

  /**
   * 관전 화면의 연출 (화면 좌표): 필살기 집중선, 위아래 그늘, 결정타의 번쩍임, 큰 현수막.
   * env.w2s(x, y): 월드 좌표를 화면 좌표로 바꾸는 함수, env.W / env.H: 화면 크기
   */
  function drawScreenOverlay(c, scene, env) {
    if (!scene.spectating) return;
    const W = env.W, H = env.H;
    c.save();
    // 필살기를 모으는 동안 화면 가장자리에서 중심으로 달려드는 집중선
    if (scene.speedLines > 0.02) {
      const focus = env.w2s(scene.focus[0], scene.focus[1] - 20);
      const tick = Math.floor(env.elapsed * 24);
      const reach = Math.max(W, H) * 0.85;
      const n = 34;
      for (let i = 0; i < n; i++) {
        const raw = Math.sin(i * 12.9898 + tick * 78.233) * 43758.547;
        const hash = Math.abs(raw - Math.trunc(raw));
        const a = i * TAU / n + hash * 0.12;
        const dx = Math.cos(a), dy = Math.sin(a);
        const inner = reach * (0.42 + 0.22 * hash) * (1.1 - 0.35 * scene.speedLines);
        const width = 3 + 9 * hash;
        const ix = focus[0] + dx * inner, iy = focus[1] + dy * inner;
        const ox = focus[0] + dx * reach, oy = focus[1] + dy * reach;
        const g = c.createLinearGradient(ix, iy, ox, oy);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(1, rgba([255, 255, 255], 150 * scene.speedLines));
        poly(c, [[ix, iy], [ox - dy * width, oy + dx * width], [ox + dy * width, oy - dx * width]], g, 0, null);
      }
    }
    // 영화 화면 같은 위아래 그늘
    const topH = 120, bottomH = 170;
    const gt = c.createLinearGradient(0, 0, 0, topH);
    gt.addColorStop(0, 'rgba(18,12,20,0.59)');
    gt.addColorStop(1, 'rgba(18,12,20,0)');
    c.fillStyle = gt; c.fillRect(0, 0, W, topH);
    const gb = c.createLinearGradient(0, H - bottomH, 0, H);
    gb.addColorStop(0, 'rgba(18,12,20,0)');
    gb.addColorStop(1, 'rgba(18,12,20,0.59)');
    c.fillStyle = gb; c.fillRect(0, H - bottomH, W, bottomH);
    // 결정타의 번쩍임 (눈이 피로하지 않게 옅게)
    if (scene.flashScreen > 0.01) {
      c.fillStyle = rgba([255, 252, 240], clamp(scene.flashScreen, 0, 1) * 96);
      c.fillRect(0, 0, W, H);
    }
    // 싸움 위쪽, 점수판 아래에 크게 띄우는 현수막
    if (scene.banner) {
      const look = bannerLook(scene.banner, env.elapsed);
      const base = env.w2s(S.ARENA_CX, S.ARENA_CY - 128);
      const y = Math.max(150, Math.min(H / 2 - 60, base[1]));
      const chars = Math.max(1, Array.from(scene.banner.text).length);
      const size = Math.min(46 * look.pop, W * 0.8 / (chars * 0.62));
      outlinedText(c, W / 2 + look.wobble, y, scene.banner.text, size, 1,
        rgba(scene.banner.color, 255 * look.alpha), rgba([58, 32, 18], 240 * look.alpha));
    }
    c.restore();
  }

  root.LeafArenaView = {
    drawGround, drawSpectator, drawFlag, drawFighter, drawWorldOverlay, drawScreenOverlay,
    gladiatorLook, playerLook, impactLife, hpColor, lighten, darken, rgb,
  };
})(typeof window !== 'undefined' ? window : globalThis);
