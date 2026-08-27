import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { config } from './config';
import { useDevice } from './hooks/useDevice';
import { useAmbientAudio } from './hooks/useAmbientAudio';
import { SpaceBackdrop, FallbackStars } from './components/Backdrop';
import Starfield from './components/Starfield';
import Intro from './components/Intro';
import StarModal from './components/StarModal';
import ProgressHUD from './components/ProgressHUD';
import MusicToggle from './components/MusicToggle';

const TOTAL = config.starDiscoveryCount || config.specialStars.length;

export default function App() {
  const { webgl, quality, isMobile } = useDevice();
  const audio = useAmbientAudio();

  const [phase, setPhase] = useState('intro'); // intro | explore | star | foundall | birthday | note | final
  const [count, setCount] = useState(0);
  const [selected, setSelected] = useState(-1);
  const [hovered, setHovered] = useState(false);
  const [muted, setMuted] = useState(false);
  const [hint, setHint] = useState(true);

  const engineRef = useRef(null);
  const helpersRef = useRef({});
  const timersRef = useRef([]); // pending timeouts + intervals (cleaned on unmount)
  const haloRef = useRef(null);

  // ---- engine interaction callbacks ----
  // Assigned inside an effect (not during render) so React StrictMode
  // double-invocation never mutates refs in the render body.
  useEffect(() => {
    helpersRef.current = {
      onSpec: (i) => {
        setSelected(i);
        setPhase('star');
      },
      onProgress: (c) => {
        setCount(c);
        if (c >= TOTAL) {
          timersRef.current.push(
            setTimeout(() => {
              engineRef.current?.completeConstellation();
              setPhase('foundall');
            }, 900)
          );
        }
      },
      onHover: setHovered,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => {
        clearTimeout(t);
        clearInterval(t);
      });
      timersRef.current = [];
      audio.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // tell the freshly-mounted engine to fade the starfield in when elected
  useEffect(() => {
    if (phase === 'explore' && engineRef.current) {
      engineRef.current?.initializeExplore();
    }
  }, [phase]);

  // custom cursor halo inside the explorable universe
  useEffect(() => {
    if (phase !== 'explore' || isMobile) {
      document.body.classList.remove('universe-cursor');
      return;
    }
    document.body.classList.add('universe-cursor');
    const move = (e) => {
      const h = haloRef.current;
      if (h) {
        h.style.left = `${e.clientX}px`;
        h.style.top = `${e.clientY}px`;
      }
    };
    window.addEventListener('pointermove', move);
    return () => {
      window.removeEventListener('pointermove', move);
      document.body.classList.remove('universe-cursor');
    };
  }, [phase, isMobile]);

  const enterUniverse = () => {
    audio.start();
    setPhase('explore'); // mounts the starfield; the [phase] effect fades it in
    timersRef.current.push(setTimeout(() => setHint(false), 7000));
  };

  // The transition to "foundall" is driven by onProgress when the final star
  // is discovered, so here we simply return to the explorable universe.
  const closeStar = () => {
    const idx = selected;
    setSelected(-1);
    setPhase('explore');
    engineRef.current?.returnToUniverse(idx);
  };

  const beginCelebration = () => {
    if (phase !== 'foundall') return;
    setPhase('birthday');
    engineRef.current?.startCelebration(() => {
      engineRef.current?.triggerFireworks();
      timersRef.current.push(
        setInterval(() => engineRef.current?.triggerFireworks(), 1900)
      );
    });
    timersRef.current.push(setTimeout(() => setPhase('note'), 4600));
    timersRef.current.push(
      setTimeout(() => {
        setPhase('final');
        // let the burst fireworks play out, then stop them so particles
        // settle on the final card instead of looping forever.
        timersRef.current.push(
          setTimeout(() => {
            timersRef.current.forEach((t) => {
              clearTimeout(t);
              clearInterval(t);
            });
            timersRef.current = [];
          }, 4000)
        );
      }, 7800)
    );
  };

  const showCelebrationTitle = phase === 'birthday' || phase === 'note' || phase === 'final';
  const showHoverRing = hovered && phase === 'explore';
  const progressVisible = phase === 'explore' || phase === 'star';

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none">
      <SpaceBackdrop />
      {webgl && phase !== 'intro' ? (
        <Starfield
          quality={quality}
          handlersRef={helpersRef}
          onEngineReady={(e) => (engineRef.current = e)}
        />
      ) : (
        !webgl && <FallbackStars />
      )}

      {/* cursor halo */}
      <div
        ref={haloRef}
        className={`cursor-halo ${showHoverRing ? 'hovering' : ''}`}
        style={{ opacity: phase === 'explore' && !isMobile ? 1 : 0 }}
      />

      {/* hint */}
      {phase === 'explore' && hint && (
        <motion.div
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-30 text-soft/60 text-xs md:text-sm tracking-[0.3em] uppercase"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.4, delay: 0.6 }}
        >
          ✦ touch a glowing star ✦
        </motion.div>
      )}

      <ProgressHUD count={count} total={TOTAL} visible={progressVisible} />
      <MusicToggle
        muted={muted}
        onToggle={() => {
          setMuted((m) => {
            audio.setMuted(!m);
            return !m;
          });
        }}
      />

      {showCelebrationTitle && <CelebrationTitle fade={phase === 'final'} />}

      <AnimatePresence mode="wait">
        {phase === 'intro' && <Intro key="intro" onEnter={enterUniverse} />}
        {phase === 'star' && selected >= 0 && (
          <StarModal
            key="star"
            index={selected}
            message={config.specialStars[selected]?.message || ''}
            onClose={closeStar}
          />
        )}
        {phase === 'foundall' && <FoundAllOverlay key="foundall" onDone={beginCelebration} />}
        {phase === 'note' && <NoteOverlay key="note" text={config.revealNote} />}
        {phase === 'final' && <FinalCard key="final" />}
      </AnimatePresence>
    </div>
  );
}

/* ============================================================
   Presentational overlays
   ============================================================ */

function CelebrationTitle({ fade }) {
  return (
    <motion.div
      className="fixed inset-0 z-20 flex flex-col items-center justify-center text-center pointer-events-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: fade ? 0.25 : 1 }}
      transition={{ duration: 1.6 }}
    >
      <motion.p
        className="font-serif text-4xl md:text-7xl shimmer-text tracking-[0.08em] leading-tight"
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        transition={{ duration: 2.4, ease: [0.22, 1, 0.36, 1] }}
      >
        {config.birthdayText}
      </motion.p>
      <motion.p
        className="mt-4 font-serif text-2xl md:text-4xl text-white glow-pink"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.6, delay: 0.6 }}
      >
        {config.name} ✨
      </motion.p>
    </motion.div>
  );
}

function NoteOverlay({ text }) {
  return (
    <motion.div
      className="fixed inset-0 z-40 flex items-center justify-center px-6 text-center pointer-events-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.4 }}
    >
      <motion.p
        className="max-w-xl font-serif text-xl md:text-3xl leading-relaxed text-white glow-soft"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.6, delay: 0.4 }}
      >
        {text}
      </motion.p>
    </motion.div>
  );
}

function FinalCard() {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.6 }}
    >
      <motion.div
        className="max-w-2xl w-[min(92vw,40rem)] text-center flex flex-col items-center gap-7 px-8 py-12 rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur"
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
      >
        <p className="font-serif text-xl md:text-2xl text-soft/90 glow-soft leading-relaxed">
          {config.finalTop}
        </p>
        <p className="font-serif text-2xl md:text-3xl text-white glow-gold leading-relaxed">
          {config.finalBottom}
        </p>
        <span className="hairline" />
        <p className="font-serif text-3xl md:text-5xl shimmer-text leading-tight">
          {config.finalBirthday}
        </p>
        <p className="text-xs md:text-sm text-soft/60 tracking-[0.35em] uppercase">
          {config.madeFor}
        </p>
      </motion.div>
    </motion.div>
  );
}

function FoundAllOverlay({ onDone }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t1 = setTimeout(() => setStep(1), 2600);
    const t2 = setTimeout(() => onDone(), 5200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <motion.div
      className="fixed inset-0 z-40 flex items-center justify-center px-6 text-center pointer-events-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.2 }}
    >
      <AnimatePresence mode="wait">
        {step === 0 ? (
          <motion.p
            key="a"
            className="font-serif text-3xl md:text-5xl text-white glow-gold"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.4 }}
          >
            {config.foundAll}
          </motion.p>
        ) : (
          <motion.p
            key="b"
            className="max-w-lg font-serif text-xl md:text-2xl text-soft/90 glow-soft leading-relaxed"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.4 }}
          >
            {config.forgotten}
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );
}