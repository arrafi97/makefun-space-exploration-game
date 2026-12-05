// SAMUDRA — sound, synthesised with WebAudio, no audio files and no
// network. A soft thrust hum, a scan ping that answers, a two-note
// discovery chime, and small clicks for harvest, dock and alarm. Audio
// starts only after the first user gesture, as browsers require.
export function createAudio() {
  let ctx = null;
  let master = null;
  let hum = null;
  let humGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted) return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    } catch {
      /* sound is a garnish; the game plays on without it */
    }
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    setMuted(m) {
      muted = m;
      if (master) master.gain.value = m ? 0 : 0.5;
      if (!m) this.thrust(false);
    },
    isMuted() {
      return muted;
    },
    // The thrust hum follows the throttle: call every frame.
    thrust(on) {
      if (!ensure() || muted) {
        if (hum) humGain.gain.value = 0;
        return;
      }
      try {
        if (!hum) {
          hum = ctx.createOscillator();
          hum.type = 'sawtooth';
          hum.frequency.value = 52;
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 220;
          humGain = ctx.createGain();
          humGain.gain.value = 0;
          hum.connect(filter);
          filter.connect(humGain);
          humGain.connect(master);
          hum.start();
        }
        humGain.gain.setTargetAtTime(on ? 0.055 : 0, ctx.currentTime, 0.08);
      } catch {
        /* ignore */
      }
    },
    scanStart() {
      tone(880, 0.35, 'sine', 0.16, 1320);
    },
    scanDone() {
      tone(660, 0.18, 'sine', 0.2);
      setTimeout(() => tone(990, 0.3, 'sine', 0.2), 140);
    },
    discovery() {
      tone(523, 0.25, 'triangle', 0.22);
      setTimeout(() => tone(784, 0.4, 'triangle', 0.22), 160);
      setTimeout(() => tone(1046, 0.55, 'sine', 0.18), 320);
    },
    harvest() {
      tone(220, 0.12, 'square', 0.12, 180);
      setTimeout(() => tone(330, 0.14, 'square', 0.1), 110);
    },
    dock() {
      tone(392, 0.2, 'sine', 0.18);
      setTimeout(() => tone(587, 0.35, 'sine', 0.18), 150);
    },
    alarm() {
      tone(440, 0.22, 'square', 0.1, 380);
      setTimeout(() => tone(440, 0.22, 'square', 0.1, 380), 260);
    },
    click() {
      tone(1200, 0.05, 'sine', 0.1);
    },
  };
}
