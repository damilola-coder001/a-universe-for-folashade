import { useRef } from 'react';

/**
 * Ambient soundtrack generated entirely in the browser with WebAudio.
 * `start()` is always called from a user gesture (the ENTER button),
 * which unlocks the AudioContext on mobile browsers.
 *
 * Debugged & rewritten for genuinely pleasant audio (no clicks, no drone):
 *  - warm pad: detuned sine pairs gliding Cmaj7 -> Fmaj7 every ~9 s so the
 *    music keeps evolving instead of droning on one frozen chord
 *  - gentle overall lowpass "softener" + compressor for even loudness on
 *    tiny phone speakers
 *  - very slow amplitude breathing on the pad (subtle life, not warble)
 *  - sparse, soft pentatonic music-box plucks instead of a harsh timer ping
 *  - the whole track fades in after ENTER and fades out on mute/stop
 */
export function useAmbientAudio() {
  const ctxRef = useRef(null);
  const masterRef = useRef(null);
  const startedRef = useRef(false);
  const mutedRef = useRef(false);
  const sparkTimerRef = useRef(null);
  const stopFnsRef = useRef([]);

  function onStop(fn) {
    stopFnsRef.current.push(fn);
  }

  function start() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || startedRef.current) return;
    startedRef.current = true;

    const ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    ctxRef.current = ctx;

    // ---- master bus: gain -> compressor -> speakers ----
    const master = ctx.createGain();
    master.gain.value = 0.0001; // start silent, fade in below
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -22;
    comp.knee.value = 12;
    comp.ratio.value = 5;
    comp.attack.value = 0.005;
    comp.release.value = 0.25;
    master.connect(comp);
    comp.connect(ctx.destination);
    masterRef.current = master;

    // ---- dreamy pad: Cmaj7 (C4 E4 G4 B4) morphing to Fmaj7 (F3 A3 C4 E4) ----
    const padBus = ctx.createGain();
    padBus.gain.value = 0.85;
    const padLP = ctx.createBiquadFilter();
    padLP.type = 'lowpass';
    padLP.frequency.value = 1400;
    padLP.Q.value = 0.4;
    padBus.connect(padLP);
    padLP.connect(master);

    const chordA = [261.63, 329.63, 392.0, 493.88];
    const chordB = [174.61, 220.0, 261.63, 329.63];
    const perNoteGain = [0.085, 0.07, 0.06, 0.045];

    const gliders = [];
    chordA.forEach((base, i) => {
      for (const cents of [-3.5, 3.5]) {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = base;
        o.detune.value = cents;
        const g = ctx.createGain();
        g.gain.value = 0.0001;
        // slow ~2 s attack so the pad swells in, never clicks
        g.gain.exponentialRampToValueAtTime(perNoteGain[i], ctx.currentTime + 2.0);
        o.connect(g);
        g.connect(padBus);
        o.start();
        gliders.push({ osc: o, a: base, b: chordB[i] });
        onStop(() => {
          try { o.stop(); } catch (e) {}
        });
      }
    });

    // Morph the chord every ~9 s by gliding frequencies (setTargetAtTime =
    // smooth, click-free transitions).
    let morph = 0;
    const morphTimer = setInterval(() => {
      if (!ctxRef.current) return;
      const t = ctxRef.current.currentTime;
      morph = morph ? 0 : 1;
      gliders.forEach(({ osc, a, b }) => {
        osc.frequency.setTargetAtTime(morph ? b : a, t, 1.8);
      });
    }, 9000);
    onStop(() => clearInterval(morphTimer));

    // Very slow amplitude breathing on the pad bus (subtle life, no warble).
    const breathe = ctx.createOscillator();
    breathe.frequency.value = 0.09;
    const breatheAmt = ctx.createGain();
    breatheAmt.gain.value = 0.05;
    breathe.connect(breatheAmt);
    breatheAmt.connect(padBus.gain);
    breathe.start();
    onStop(() => {
      try { breathe.stop(); } catch (e) {}
    });

    // ---- soft pentatonic music-box plucks (sparse, self-cleaning) ----
    const MUSIC_BOX = [523.25, 587.33, 659.25, 783.99, 880.0]; // C5 D5 E5 G5 A5
    const scheduleSparkle = () => {
      if (ctxRef.current && !mutedRef.current) {
        const t0 = ctxRef.current.currentTime;
        const f = MUSIC_BOX[Math.floor(Math.random() * MUSIC_BOX.length)];
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = f;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.045, t0 + 0.018); // tiny, soft attack
        g.gain.setTargetAtTime(0.0001, t0 + 0.018, 0.55); // long smooth decay
        o.connect(g);
        g.connect(master);
        o.start(t0);
        // stop this short-lived voice after its decay (aligned to audio time)
        const waitMs = Math.max(0, (t0 + 2.4 - ctxRef.current.currentTime) * 1000);
        const stopId = setTimeout(() => {
          try { o.stop(); } catch (e) {}
        }, waitMs);
        onStop(() => {
          clearTimeout(stopId);
          try { o.stop(); } catch (e) {}
        });
      }
      sparkTimerRef.current = setTimeout(scheduleSparkle, 3200 + Math.random() * 3400);
    };
    sparkTimerRef.current = setTimeout(scheduleSparkle, 1600);
    onStop(() => clearTimeout(sparkTimerRef.current));

    // ---- fade the whole track in over ~2.5 s ----
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(
      mutedRef.current ? 0.0001 : 0.2,
      ctx.currentTime + 2.5
    );
  }

  function setMuted(m) {
    mutedRef.current = m;
    if (masterRef.current && ctxRef.current) {
      masterRef.current.gain.setTargetAtTime(
        m ? 0.0001 : 0.2,
        ctxRef.current.currentTime,
        0.3
      );
    }
  }

  function stop() {
    if (ctxRef.current && masterRef.current) {
      const t = ctxRef.current.currentTime;
      masterRef.current.gain.setTargetAtTime(0.0001, t, 0.15);
    }
    const fns = stopFnsRef.current.slice();
    stopFnsRef.current = [];
    // Let the fade-out apply before tearing nodes down.
    setTimeout(() => {
      fns.forEach((fn) => {
        try { fn(); } catch (e) {}
      });
      const ctx = ctxRef.current;
      ctxRef.current = null;
      masterRef.current = null;
      if (ctx) {
        try { ctx.close(); } catch (e) {}
      }
    }, 350);
    startedRef.current = false;
  }

  return { start, setMuted, stop, isMuted: () => mutedRef.current };
}