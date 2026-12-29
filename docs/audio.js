// Cozy Web Audio API Synthesizer for Leaf Island Online (GitHub Pages)
// Zero external MP3s needed — seasonal marimba/music-box BGM + crisp SFX!

class LeafAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.season = 'spring';
    this.indoors = false;
    this.step = 0;
    this.timer = null;
    this.started = false;
    // 지금 내는 효과음의 크기 배율 (멀리서 들리는 투기장 소리는 작게)
    this.sfxVol = 1;
    this.noiseBuf = null;
    // 설정의 소리 크기 (0 ~ 1): 배경음악과 효과음이 저마다의 길(bus)로 나간다
    this.musicLevel = 1;
    this.sfxLevel = 1;
    this.inMusic = false;
    this.busMusic = null;
    this.busSfx = null;
    // 비 오는 날의 잔잔한 빗소리 (효과음 길로 나간다)
    this.rainOn = false;
    this.rain = null;

    const unlock = () => {
      if (!this.started) this.start();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
  }

  ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  start() {
    if (this.started) return;
    const ac = this.ensureCtx();
    if (!ac) return;
    this.started = true;
    const tick = () => {
      if (!this.muted && this.ctx && this.ctx.state === 'running') {
        this.playBgmBeat();
      }
      this.timer = setTimeout(tick, this.indoors ? 540 : 460);
    };
    tick();
    this.rainSync();
  }

  toggleMute() {
    this.setMuted(!this.muted);
    if (!this.muted && !this.started) this.start();
    return this.muted;
  }

  /** 설정에서 읽은 '모두 끄기'를 그대로 적용한다 (소리 장치는 처음 누를 때 켜진다). */
  setMuted(m) {
    this.muted = !!m;
    this.rainSync();
  }

  /** 지금 내는 소리가 나갈 길: 배경음악이면 음악 길, 아니면 효과음 길 */
  out() {
    const ac = this.ctx;
    if (!this.busMusic) {
      this.busMusic = ac.createGain(); this.busSfx = ac.createGain();
      this.busMusic.gain.value = this.musicLevel; this.busSfx.gain.value = this.sfxLevel;
      this.busMusic.connect(ac.destination); this.busSfx.connect(ac.destination);
    }
    return this.inMusic ? this.busMusic : this.busSfx;
  }

  /** 설정의 소리 크기 (저마다 0 ~ 1) */
  setLevels(music, sfx) {
    this.musicLevel = Math.max(0, Math.min(1, Number(music) || 0));
    this.sfxLevel = Math.max(0, Math.min(1, Number(sfx) || 0));
    if (this.busMusic) { this.busMusic.gain.value = this.musicLevel; this.busSfx.gain.value = this.sfxLevel; }
    this.rainSync();
  }

  setRain(on) {
    this.rainOn = !!on;
    this.rainSync();
  }

  /** 빗소리를 켜거나 끈다: 비 오는 날 · 밖 · 소리가 켜져 있을 때만 난다. */
  rainSync() {
    const want = this.rainOn && !this.muted && this.sfxLevel > 0 && this.started && !!this.ctx;
    if (want && !this.rain) {
      const ac = this.ctx, len = Math.floor(ac.sampleRate * 2);
      const buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 2600; filter.Q.value = 0.6;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.0001, ac.currentTime);
      gain.gain.linearRampToValueAtTime(0.045, ac.currentTime + 1.5);
      const was = this.inMusic; this.inMusic = false;
      src.connect(filter); filter.connect(gain); gain.connect(this.out());
      this.inMusic = was;
      src.start();
      this.rain = { src, gain };
    } else if (!want && this.rain) {
      try { this.rain.src.stop(); } catch (_) { /* 이미 멈췄다 */ }
      this.rain = null;
    }
  }

  setSeason(s) {
    this.season = s;
  }

  setIndoors(inside) {
    this.indoors = inside;
  }

  melodyForSeason() {
    const tables = {
      spring: {
        m: [523.25, 659.25, 783.99, 659.25, 880, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 0],
        b: [261.63, 220, 174.61, 196],
      },
      summer: {
        m: [587.33, 783.99, 880, 987.77, 880, 783.99, 659.25, 783.99, 587.33, 659.25, 783.99, 880, 783.99, 659.25, 587.33, 0],
        b: [196, 246.94, 261.63, 293.66],
      },
      autumn: {
        m: [523.25, 440, 587.33, 523.25, 698.46, 659.25, 587.33, 523.25, 440, 523.25, 587.33, 440, 392, 440, 349.23, 0],
        b: [174.61, 220, 233.08, 196],
      },
      winter: {
        m: [659.25, 783.99, 1046.5, 987.77, 783.99, 659.25, 587.33, 659.25, 783.99, 880, 783.99, 659.25, 587.33, 523.25, 523.25, 0],
        b: [261.63, 246.94, 220, 196],
      },
    };
    return tables[this.season] || tables.spring;
  }

  playTone(freq, dur, vol = 0.08, type = 'sine', delay = 0) {
    const ac = this.ensureCtx();
    if (!ac || this.muted || freq <= 0) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol * this.sfxVol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.out());
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  /** 높이가 f0 에서 f1 로 미끄러지는 소리 (기합, 쓰러지는 소리) */
  playSweep(f0, f1, dur, vol = 0.08, type = 'sine', delay = 0) {
    const ac = this.ensureCtx();
    if (!ac || this.muted) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, f0), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol * this.sfxVol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.out());
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  /** 걸러 낸 잡음 한 줄기 (타격, 바람 가르는 소리, 관중 함성) */
  playNoise(dur, vol = 0.08, filterType = 'lowpass', f0 = 1000, f1 = f0, delay = 0, attack = 0.005) {
    const ac = this.ensureCtx();
    if (!ac || this.muted) return;
    if (!this.noiseBuf) {
      const len = Math.floor(ac.sampleRate * 1.2);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    }
    const now = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(20, f0), now);
    if (f1 !== f0) filter.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol * this.sfxVol, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.out());
    src.start(now, Math.random() * 0.5);
    src.stop(now + dur + 0.03);
  }

  playBgmBeat() {
    const { m, b } = this.melodyForSeason();
    const i = this.step % 16;
    this.step++;
    const note = m[i];
    this.inMusic = true;
    if (note > 0) {
      this.playTone(note, 0.38, this.indoors ? 0.045 : 0.055, this.indoors ? 'triangle' : 'sine');
    }
    if (i % 2 === 0) {
      this.playTone(b[Math.floor(i / 4)], 0.52, 0.032, 'sine');
    }
    this.inMusic = false;
  }

  /**
   * 남쪽 섬마을 음악당의 악기 한 음. sound: drum·mallet·pluck·wind·bell·harp (music.js 의 악기 표),
   * freq: 음높이(Hz), vol: 0 ~ 1 크기 배율, delay: 몇 초 뒤에 울릴지
   */
  playInstrument(sound, freq, vol = 1, delay = 0) {
    if (this.muted || !(vol > 0.01) || !(freq > 0)) return;
    const ac = this.ensureCtx();
    if (!ac) return;
    this.sfxVol = Math.min(1, vol);
    try {
      if (sound === 'drum') {
        // 손바닥 북: 낮게 떨어지는 울림과 짧은 손바닥 소리
        this.playSweep(freq * 1.9, freq, 0.34, 0.22, 'sine', delay);
        this.playNoise(0.07, 0.07, 'bandpass', 1900, 800, delay);
      } else if (sound === 'mallet') {
        // 나무 건반: 맑은 기본음에 높은 배음이 빨리 사라진다
        this.playTone(freq, 0.45, 0.13, 'sine', delay);
        this.playTone(freq * 4, 0.1, 0.035, 'sine', delay);
        this.playNoise(0.025, 0.035, 'highpass', 3200, 3200, delay);
      } else if (sound === 'pluck') {
        // 줄 튕기기: 밝게 시작해 금세 부드러워진다
        this.playFiltered(freq, 0.8, 0.12, 'sawtooth', freq * 7, freq * 1.3, delay);
        this.playTone(freq * 2, 0.22, 0.025, 'triangle', delay);
      } else if (sound === 'wind') {
        // 피리: 천천히 부풀고 살짝 떨린다
        this.playWind(freq, 0.6, 0.11, delay);
      } else if (sound === 'bell') {
        // 작은 종: 맑게 오래 울리는 배음
        this.playTone(freq, 1.4, 0.075, 'sine', delay);
        this.playTone(freq * 2.76, 0.6, 0.028, 'sine', delay);
        this.playTone(freq * 5.4, 0.25, 0.014, 'sine', delay);
      } else {
        // 하프: 부드럽게 퍼지는 줄 소리
        this.playFiltered(freq, 1.2, 0.11, 'triangle', freq * 5, freq * 1.6, delay);
        this.playTone(freq * 2, 0.55, 0.028, 'sine', delay);
      }
    } finally {
      this.sfxVol = 1;
    }
  }

  /** 걸러 낸 음 하나: 소리를 걸러 내는 문(lowpass)이 f0 에서 f1 으로 닫힌다 */
  playFiltered(freq, dur, vol, type, f0, f1, delay = 0) {
    const ac = this.ensureCtx();
    if (!ac || this.muted) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const filter = ac.createBiquadFilter();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(16000, Math.max(60, f0)), now);
    filter.frequency.exponentialRampToValueAtTime(Math.min(16000, Math.max(60, f1)), now + dur * 0.6);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol * this.sfxVol, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.out());
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  /** 피리 소리: 부드럽게 부풀고 떨림이 있으며, 숨소리가 조금 섞인다 */
  playWind(freq, dur, vol, delay = 0) {
    const ac = this.ensureCtx();
    if (!ac || this.muted) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const lfo = ac.createOscillator();
    const depth = ac.createGain();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    lfo.frequency.setValueAtTime(5.5, now);
    depth.gain.setValueAtTime(freq * 0.012, now);
    lfo.connect(depth);
    depth.connect(osc.frequency);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol * this.sfxVol, now + 0.06);
    gain.gain.setValueAtTime(vol * this.sfxVol, now + dur * 0.55);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.out());
    osc.start(now);
    lfo.start(now);
    osc.stop(now + dur + 0.02);
    lfo.stop(now + dur + 0.02);
    this.playNoise(dur * 0.8, 0.012, 'bandpass', freq * 2, freq * 2, delay, 0.05);
  }

  /** 곡 연주의 박자 소리 (accent 면 마디의 첫 박). delay: 몇 초 뒤에 */
  playBeat(accent = false, delay = 0) {
    if (this.muted) return;
    this.playNoise(0.035, accent ? 0.05 : 0.03, 'highpass', 5200, 5200, delay);
    this.playTone(accent ? 1567.98 : 1174.66, 0.05, accent ? 0.03 : 0.017, 'sine', delay);
  }

  /** vol: 0 ~ 1 크기 배율 (기본 1) */
  playSfx(kind, vol = 1) {
    if (this.muted || !(vol > 0.01)) return;
    const ac = this.ensureCtx();
    if (!ac) return;
    this.sfxVol = Math.min(1, vol);
    try {
      this.playSfxKind(kind);
    } finally {
      this.sfxVol = 1;
    }
  }

  playSfxKind(kind) {
    if (kind === 'pop') {
      this.playTone(520, 0.08, 0.11, 'sine');
    } else if (kind === 'pickup') {
      this.playTone(523.25, 0.08, 0.10, 'sine', 0);
      this.playTone(659.25, 0.08, 0.10, 'sine', 0.06);
      this.playTone(783.99, 0.14, 0.11, 'sine', 0.12);
    } else if (kind === 'splash') {
      this.playTone(280, 0.12, 0.10, 'triangle', 0);
      this.playTone(420, 0.12, 0.08, 'sine', 0.05);
    } else if (kind === 'bite') {
      this.playTone(880, 0.09, 0.14, 'triangle', 0);
      this.playTone(1174.66, 0.14, 0.14, 'triangle', 0.08);
    } else if (kind === 'fanfare') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) =>
        this.playTone(f, idx === 3 ? 0.25 : 0.09, 0.12, 'triangle', idx * 0.075)
      );
    } else if (kind === 'place') {
      this.playTone(330, 0.07, 0.11, 'triangle', 0);
      this.playTone(493.88, 0.11, 0.10, 'sine', 0.05);
    } else if (kind === 'door') {
      [440, 554.37, 659.25].forEach((f, idx) => this.playTone(f, 0.13, 0.10, 'sine', idx * 0.08));
    } else if (kind === 'chat') {
      this.playTone(680, 0.06, 0.08, 'sine', 0);
      this.playTone(820, 0.06, 0.07, 'sine', 0.04);
    } else if (kind === 'coin') {
      this.playTone(987.77, 0.07, 0.10, 'sine', 0);
      this.playTone(1318.51, 0.18, 0.11, 'sine', 0.06);
    } else if (kind === 'firework') {
      this.playTone(140, 0.22, 0.16, 'triangle', 0);
      [980, 1240, 1560].forEach((f, idx) => this.playTone(f, 0.12, 0.07, 'sine', 0.08 + idx * 0.05));
    } else if (kind === 'emote_wave') {
      this.playTone(587.33, 0.09, 0.13, 'sine', 0);
      this.playTone(880.0, 0.15, 0.14, 'triangle', 0.08);
    } else if (kind === 'emote_heart') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) =>
        this.playTone(f, idx === 3 ? 0.22 : 0.09, 0.12, 'sine', idx * 0.07)
      );
    } else if (kind === 'emote_joy') {
      [783.99, 987.77, 1174.66, 1567.98].forEach((f, idx) =>
        this.playTone(f, idx === 3 ? 0.18 : 0.07, 0.12, 'triangle', idx * 0.055)
      );
    } else if (kind === 'emote_music') {
      [523.25, 587.33, 659.25, 783.99, 659.25].forEach((f, idx) =>
        this.playTone(f, idx === 4 ? 0.18 : 0.09, 0.13, 'sine', idx * 0.085)
      );
    } else if (kind === 'emote_sparkle') {
      [880, 1108.73, 1318.51, 1760].forEach((f, idx) =>
        this.playTone(f, idx === 3 ? 0.22 : 0.06, 0.11, 'sine', idx * 0.05)
      );
    } else if (kind === 'arena_gong') {
      // 경기 시작을 알리는 징
      this.playTone(196, 1.1, 0.16, 'sine', 0);
      this.playTone(293.66, 0.9, 0.09, 'triangle', 0);
      this.playTone(587.33, 0.5, 0.05, 'sine', 0.01);
      this.playNoise(0.12, 0.06, 'bandpass', 2400, 1200);
    } else if (kind === 'arena_whoosh') {
      this.playNoise(0.2, 0.09, 'bandpass', 500, 2200, 0, 0.05);
    } else if (kind === 'arena_hit') {
      this.playSweep(170, 62, 0.14, 0.2, 'sine');
      this.playNoise(0.09, 0.13, 'lowpass', 1500, 500);
    } else if (kind === 'arena_crit') {
      this.playSweep(210, 52, 0.2, 0.24, 'sine');
      this.playNoise(0.14, 0.17, 'lowpass', 2600, 500);
      this.playTone(1318.51, 0.16, 0.07, 'triangle', 0.02);
      this.playTone(1760, 0.22, 0.06, 'sine', 0.05);
    } else if (kind === 'arena_guard') {
      this.playTone(622.25, 0.12, 0.1, 'triangle', 0);
      this.playTone(932.33, 0.16, 0.06, 'sine', 0.01);
      this.playNoise(0.06, 0.07, 'highpass', 2400);
    } else if (kind === 'arena_clash') {
      this.playTone(1244.51, 0.22, 0.09, 'triangle', 0);
      this.playTone(1864.66, 0.28, 0.07, 'sine', 0.01);
      this.playNoise(0.07, 0.09, 'highpass', 3200);
    } else if (kind === 'arena_charge') {
      // 필살기를 모으는 기합
      this.playSweep(196, 880, 0.36, 0.09, 'sawtooth');
      this.playSweep(392, 1568, 0.36, 0.05, 'sine', 0.02);
    } else if (kind === 'arena_special') {
      this.playSweep(150, 38, 0.42, 0.28, 'sine');
      this.playNoise(0.34, 0.2, 'lowpass', 3200, 240);
      [1046.5, 1318.51, 1567.98, 2093].forEach((f, idx) => this.playTone(f, 0.2, 0.06, 'triangle', 0.03 + idx * 0.04));
    } else if (kind === 'arena_ko') {
      this.playSweep(330, 55, 0.5, 0.2, 'triangle');
      this.playNoise(0.2, 0.12, 'lowpass', 900, 200, 0.05);
      this.playTone(98, 0.9, 0.14, 'sine', 0.12);
    } else if (kind === 'arena_cheer') {
      // 관중의 함성: 천천히 부풀었다 가라앉는 잡음에 높은 환호를 조금 얹는다.
      this.playNoise(1.1, 0.085, 'bandpass', 900, 1500, 0, 0.3);
      this.playNoise(0.9, 0.05, 'bandpass', 2200, 2800, 0.08, 0.25);
      [880, 1046.5, 1174.66].forEach((f, idx) => this.playTone(f, 0.18, 0.025, 'sine', 0.1 + idx * 0.11));
    } else if (kind === 'stamp') {
      // 나뭇잎 수첩의 도장: 낮은 '쿵' 뒤에 맑은 종소리
      this.playTone(90, 0.08, 0.2, 'sine', 0);
      this.playTone(1320, 0.15, 0.09, 'sine', 0.03);
    }
  }
}

window.LeafAudio = LeafAudio;
