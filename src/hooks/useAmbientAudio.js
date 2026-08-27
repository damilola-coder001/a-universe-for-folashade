import { useRef } from 'react';

/**
 * Ambient music generated entirely in the browser with WebAudio —
 * a soft, dreamy pad plus occasional sparkle. No audio file needed.
 * `start()` is called on a user gesture (the ENTER button).
 */
export function useAmbientAudio() {
  const ctxRef = useRef(null);
  const masterRef = useRef(null);
  const startedRef = useRef(false);
  const mutedRef = useRef(false);
  const stopFnsRef = useRef([]);

  function start() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || startedRef.current) return;
    startedRef.current = true;

    const ctx = new AC();
    ctx.resume();
    ctxRef.current = ctx;

    const master = ctx.createGain();
    master.gain.value = mutedRef.current ? 0.0001 : 0.14;
    master.connect(ctx.destination);
    masterRef.current = master;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.7;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 820;
    filter.Q.value = 0.4;
    padGain.connect(filter);
    filter.connect(master);

    // warm chord (C major-ish)
    const notes = [130.81, 196.0, 261.63, 329.63];
    const oscillators = notes.map((f, i) => {
      const o = ctx.createOscillator();
      o.type = i < 2 ? 'sine' : 'triangle';
      o.frequency.value = f;
      o.detune.value = i % 2 === 0 ? 4 : -5;
      const g = ctx.createGain();
      g.gain.value = i < 2 ? 0.16 : 0.05;
      o.connect(g);
      g.connect(padGain);
      o.start();
      return { o, g };
    });

    // slow breathing LFO on the filter cutoff
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.05;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 340;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    // occasional sparkle on top
    const spark = ctx.createOscillator();
    spark.type = 'sine';
    spark.frequency.value = 1567.98;
    const sparkGain = ctx.createGain();
    sparkGain.gain.value = 0;
    spark.connect(sparkGain);
    sparkGain.connect(master);
    spark.start();

    const twinkle = setInterval(() => {
      if (!ctxRef.current || mutedRef.current) return;
      const now = ctx.currentTime;
      sparkGain.gain.linearRampToValueAtTime(0.012 + Math.random() * 0.02, now + 0.05);
      sparkGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5 + Math.random());
    }, 900);

    stopFnsRef.current.push(() => {
      clearInterval(twinkle);
      oscillators.forEach((o) => {
        try { o.o.stop(); } catch (e) {}
      });
      try { lfo.stop(); } catch (e) {}
      try { spark.stop(); } catch (e) {}
      ctx.close();
    });
  }

  function setMuted(m) {
    mutedRef.current = m;
    if (masterRef.current && ctxRef.current) {
      masterRef.current.gain.setTargetAtTime(m ? 0.0001 : 0.14, ctxRef.current.currentTime, 0.35);
    }
  }

  function stop() {
    stopFnsRef.current.forEach((fn) => {
      try { fn(); } catch (e) {}
    });
    stopFnsRef.current = [];
    ctxRef.current = null;
    masterRef.current = null;
    startedRef.current = false;
  }

  return { start, setMuted, stop, isMuted: () => mutedRef.current };
}