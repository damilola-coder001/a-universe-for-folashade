import { useMemo } from 'react';
import { NEBULAE } from '../config';

/**
 * Deep-space backdrop with soft drifting nebulae. Always rendered behind
 * the WebGL canvas.
 */
export function SpaceBackdrop() {
  return (
    <div className="space">
      <div className="nebula" style={blobStyle(26, -6, 620, 0.55, 'driftA', NEBULAE[0].color)} />
      <div className="nebula" style={blobStyle(76, 12, 520, 0.42, 'driftB', NEBULAE[1].color)} />
      <div className="nebula" style={blobStyle(40, 78, 540, 0.4, 'driftC', NEBULAE[2].color)} />
      <div className="nebula" style={blobStyle(84, 74, 620, 0.34, 'driftD', NEBULAE[3].color)} />
      <div className="vignette" />
    </div>
  );
}

function blobStyle(left, top, size, op, anim, color) {
  return {
    left: `${left}%`,
    top: `${top}%`,
    width: size,
    height: size,
    background: `radial-gradient(circle, ${color} 0%, transparent 70%)`,
    opacity: op,
    animation: `${anim} 26s ease-in-out infinite`,
  };
}

/**
 * Pure-CSS fallback starfield for devices without WebGL.
 * ~140 twinkling dots overlay the same space backdrop.
 */
export function FallbackStars() {
  const stars = useMemo(() => {
    return Array.from({ length: 140 }).map((_, i) => ({
      left: Math.random() * 100,
      top: Math.random() * 100,
      size: 1 + Math.random() * 2.5,
      dur: 2 + Math.random() * 4,
      delay: Math.random() * 5,
      glow: Math.random() > 0.75,
    }));
  }, []);

  return (
    <div className="fallback-stars">
      {stars.map((s, i) => (
        <span
          key={i}
          className="fallback-star"
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: s.size,
            height: s.size,
            boxShadow: s.glow ? '0 0 8px rgba(255,210,126,0.7)' : 'none',
            '--dur': `${s.dur}s`,
            animationDelay: `${s.delay}s`,
          }}
        />
      ))}
    </div>
  );
}