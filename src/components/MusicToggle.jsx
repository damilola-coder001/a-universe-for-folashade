/**
 * Mute / unmute button for the ambient soundtrack.
 */
export default function MusicToggle({ muted, onToggle }) {
  return (
    <button
      onClick={onToggle}
      aria-label={muted ? 'Unmute ambient music' : 'Mute ambient music'}
      className="fixed top-6 right-6 z-50 grid place-items-center w-11 h-11 rounded-full bg-black/30 border border-white/15 backdrop-blur-md text-soft/80 hover:text-white hover:bg-white/10 transition-colors"
    >
      {muted ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M3 9v6h4l6 5V4L7 9H3z" fill="currentColor" stroke="none" />
          <line x1="16" y1="9" x2="22" y2="15" />
          <line x1="22" y1="9" x2="16" y2="15" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M3 9v6h4l6 5V4L7 9H3z" fill="currentColor" stroke="none" />
          <path d="M16 8a5 5 0 0 1 0 8" />
          <path d="M18.5 5.5a9 9 0 0 1 0 13" />
        </svg>
      )}
    </button>
  );
}