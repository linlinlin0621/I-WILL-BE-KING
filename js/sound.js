// =========================================================================
    // 2. SOUND ENGINE (Web Audio API) & SPEECH SYNTHESIS
    // =========================================================================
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
          gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + dur + 0.02);
        } catch (e) {}
      },
      click() { this.tone(523.25, 0.08, "triangle", 0.06); },
      flip() { this.tone(392, 0.07, "sine", 0.05); this.tone(587.33, 0.09, "sine", 0.05, 0.04); },
      xp() { this.tone(587.33, 0.12, "sine", 0.07); this.tone(880, 0.18, "triangle", 0.07, 0.07); },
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
