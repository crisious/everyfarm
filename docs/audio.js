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
  }

  toggleMute() {
    this.muted = !this.muted;
    if (!this.muted && !this.started) this.start();
    return this.muted;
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
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playBgmBeat() {
    const { m, b } = this.melodyForSeason();
    const i = this.step % 16;
    this.step++;
    const note = m[i];
    if (note > 0) {
      this.playTone(note, 0.38, this.indoors ? 0.045 : 0.055, this.indoors ? 'triangle' : 'sine');
    }
    if (i % 2 === 0) {
      this.playTone(b[Math.floor(i / 4)], 0.52, 0.032, 'sine');
    }
  }

  playSfx(kind) {
    if (this.muted) return;
    const ac = this.ensureCtx();
    if (!ac) return;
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
    }
  }
}

window.LeafAudio = LeafAudio;
