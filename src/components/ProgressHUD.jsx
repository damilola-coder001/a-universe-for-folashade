import { motion } from 'framer-motion';

/**
 * Small HUD showing how many special stars have been discovered.
 * Visually hidden on non-explore phases via the `visible` prop.
 */
export default function ProgressHUD({ count = 0, total = 0, visible }) {
  if (!visible) return null;

  // Always keep the displayed value sane: non-negative integers, and never
  // let the count exceed the total (e.g. transiently during discovery).
  const safeTotal = Math.min(total, Number.MAX_SAFE_INTEGER);
  const cleanTotal = Math.max(0, Math.floor(safeTotal));
  const cleanCount = Math.min(Math.max(0, Math.floor(count)), cleanTotal);

  const label = `${cleanCount} / ${cleanTotal} stars discovered`;

  return (
    <motion.div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 select-none"
      role="status"
      aria-live="polite"
      aria-label={label}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, ease: 'easeOut' }}
    >
      <div className="flex items-center gap-3 px-5 py-3 rounded-full bg-black/30 border border-white/10 backdrop-blur-md">
        <span className="text-soft/80 text-xs md:text-sm tracking-widest uppercase">
          {label}
        </span>
        <span className="w-px h-4 bg-white/20" aria-hidden="true" />
        <div className="flex items-center gap-2" aria-hidden="true">
          {cleanTotal > 0 &&
            Array.from({ length: cleanTotal }).map((_, i) => (
              <span key={i} className={`progress-dot ${i < cleanCount ? 'found' : ''}`} />
            ))}
        </div>
      </div>
    </motion.div>
  );
}