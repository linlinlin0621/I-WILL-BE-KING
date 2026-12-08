const SoundEngine = {
      ctx: null,
      ensure() {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) this.ctx = new AC();
        }
        if (this.ctx && this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
      },
      tone(freq, dur = 0.12, type = "sine", vol = 0.08, delay = 0) {
        if (state.muted) return;
        try {
          this.ensure();
          if (!this.ctx) return;
          const now = this.ctx.currentTime + delay;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.001, now);
          const mv = (typeof state !== "undefined" && typeof state.audioVolume === "number") ? state.audioVolume : 0.65;
          gain.gain.exponentialRampToValueAtTime(Math.max(0.001, vol * mv), now + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + dur + 0.02);
        } catch (e) {}
      },
      click() { this.tone(523.25, 0.08, "triangle", 0.06); },
      dramaChime() {
        [523.25, 587.33, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.24, "sine", 0.05, i * 0.08));
      },
      dramaSting() {
        this.tone(220, 0.28, "sawtooth", 0.04);
        this.tone(311.13, 0.3, "triangle", 0.06, 0.06);
      },
      bgmTimer: null,
      bgmMood: null,
      playBgm(mood = "sect") {
        if (typeof state !== "undefined" && (state.muted || state.bgmEnabled === false)) { this.stopBgm(); return; }
        if (this.bgmMood === mood && this.bgmTimer) return;
        this.stopBgm();
        this.bgmMood = mood;
        const scales = {
          cover:  [261.63, 293.66, 329.63, 392.00, 440.00, 523.25],
          sect:   [293.66, 329.63, 392.00, 440.00, 523.25, 587.33],
          indoor: [220.00, 261.63, 293.66, 329.63, 392.00],
          battle: [196.00, 220.00, 261.63, 293.66, 329.63, 392.00]
        };
        const sc = scales[mood] || scales.sect;
        const tempo = mood === "battle" ? 380 : mood === "indoor" ? 860 : 640;
        let step = 0;
        this.bgmTimer = setInterval(() => {
          if (typeof state !== "undefined" && (state.muted || state.bgmEnabled === false)) { this.stopBgm(); return; }
          if (!this.ctx || this.ctx.state !== "running") return;
          const idx = (step * 3 + (step % 2)) % sc.length;
          const freq = sc[idx];
          this.tone(freq, tempo / 900, mood === "battle" ? "triangle" : "sine", mood === "battle" ? 0.032 : 0.025);
          if (step % 4 === 0) this.tone(freq * 0.5, tempo / 600, "sine", 0.02);
          step++;
        }, tempo);
      },
      stopBgm() {
        if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; }
        this.bgmMood = null;
      },
      spit() {
        this.tone(760, 0.06, "triangle", 0.08);
        this.tone(410, 0.09, "sine", 0.08, 0.035);
        this.tone(980, 0.09, "sine", 0.07, 0.09);
      },
      flip() { this.tone(392, 0.07, "sine", 0.05); this.tone(587.33, 0.09, "sine", 0.05, 0.04); },
      xp() { this.tone(587.33, 0.12, "sine", 0.07); this.tone(880, 0.18, "triangle", 0.07, 0.07); },
      combo(n) { const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]; const f = scale[Math.min(n - 1, scale.length - 1)]; this.tone(f, 0.14, "triangle", 0.08); this.tone(f * 1.25, 0.2, "sine", 0.08, 0.06); },
      hit() { this.tone(220, 0.1, "sawtooth", 0.06); this.tone(440, 0.14, "triangle", 0.07, 0.05); },
      breakthrough() {
        [523.25, 587.33, 659.25, 783.99, 880, 1046.5].forEach((f, idx) => {
          this.tone(f, 0.28, "triangle", 0.09, idx * 0.085);
        });
      },
      meow() {
        if (state.muted) return;
        try {
          this.ensure();
          if (!this.ctx) return;
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(520, now);
          osc.frequency.exponentialRampToValueAtTime(840, now + 0.14);
          osc.frequency.exponentialRampToValueAtTime(440, now + 0.42);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.exponentialRampToValueAtTime(0.11, now + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.46);
        } catch (e) {}
      },
      bark() {
        if (state.muted) return;
        try {
          this.ensure();
          if (!this.ctx) return;
          [0, 0.16].forEach((offset) => {
            const now = this.ctx.currentTime + offset;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(420, now);
            osc.frequency.exponentialRampToValueAtTime(175, now + 0.11);
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.13);
          });
        } catch (e) {}
      }
    };

    function speakText(text) {
      SoundEngine.click();
      if (!("speechSynthesis" in window)) {
        showToast("此瀏覽器不支援語音發音功能", "plum");
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "en-US";
        u.rate = 0.92;
        window.speechSynthesis.speak(u);
      } catch (e) {
        showToast("無法播放發音", "plum");
      }
    }

    // =========================================================================
    // 3. STATE & PERSISTENCE
    // =========================================================================
