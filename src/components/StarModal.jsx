import { motion } from 'framer-motion';

/**
 * The message that appears after zooming toward a discovered special star.
 */
export default function StarModal({ index, message, onClose }) {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center px-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
    >
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <motion.div
        className="relative z-10 max-w-lg text-center flex flex-col items-center gap-8"
        initial={{ opacity: 0, scale: 0.9, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <p
          className="font-serif text-2xl md:text-3xl leading-relaxed text-white glow-pink"
          key={index}
        >
          {message}
        </p>

        <div className="flex items-center gap-3 text-soft/70 text-sm tracking-widest uppercase">
          <span className="h-px w-10 bg-white/30" />
          star {index + 1}
          <span className="h-px w-10 bg-white/30" />
        </div>

        <motion.button
          onClick={onClose}
          className="px-8 py-3 rounded-full text-sm uppercase tracking-[0.25em] text-soft/90 border border-white/25 bg-white/5 backdrop-blur hover:bg-white/10 transition-colors"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
        >
          Return to the universe
        </motion.button>
      </motion.div>
    </motion.div>
  );
}