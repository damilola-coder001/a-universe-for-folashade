import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { config } from '../config';

/**
 * Opening sequence: starts on a dark screen, the words fade in slowly,
 * then a glowing ENTER button appears. Tapping it begins the universe.
 */
export default function Intro({ onEnter }) {
  const [stage, setStage] = useState(0); // 0 opening text, 1 welcome, 2 button

  useEffect(() => {
    const t1 = setTimeout(() => setStage(1), 3600);
    const t2 = setTimeout(() => setStage(2), 7000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return (
    <motion.div
      className="fixed inset-0 z-40 flex flex-col items-center justify-center px-6 text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.2 }}
    >
      <AnimatePresence mode="wait">
        {stage === 0 && (
          <motion.p
            key="opening"
            className="font-serif text-lg md:text-2xl tracking-[0.25em] text-soft/80 glow-soft max-w-xl"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.2, ease: 'easeOut' }}
          >
            {config.opening}
          </motion.p>
        )}
        {stage === 1 && (
          <motion.div
            key="welcome"
            className="flex flex-col items-center gap-6"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.6, ease: 'easeOut' }}
          >
            <p className="font-serif text-2xl md:text-4xl tracking-[0.18em] text-white glow-soft">
              {config.welcome}
            </p>
            <span className="hairline" />
          </motion.div>
        )}
        {stage === 2 && (
          <motion.button
            key="enter"
            onClick={onEnter}
            className="btn-enter mt-8 px-10 py-4 rounded-full text-white text-sm md:text-base font-medium uppercase bg-white/5 backdrop-blur border border-white/20 hover:bg-white/10 transition-colors glow-gold"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
          >
            {config.enterButton}
          </motion.button>
        )}
      </AnimatePresence>
    </motion.div>
  );
}