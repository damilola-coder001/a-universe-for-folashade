import { useEffect, useRef } from 'react';
import { UniverseEngine } from '../three/universe';

/**
 * Mounts the Three.js universe into a full-screen container.
 * React owns the lifecycle; the engine is plain Three.js for performance.
 * Callbacks are read from `handlersRef` so they're always fresh.
 */
export default function Starfield({ quality, handlersRef, onEngineReady }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || quality === 'none') return;

    const engine = new UniverseEngine(container, {
      quality,
      onSpecSelected: (i) => handlersRef.current?.onSpec?.(i),
      onProgress: (c, t) => handlersRef.current?.onProgress?.(c, t),
      onHover: (h) => handlersRef.current?.onHover?.(h),
    });
    onEngineReady?.(engine);
    return () => engine.destroy();
    // Rebuild the engine only when the quality tier actually changes.
    // `handlersRef` is a stable ref and `onEngineReady` intentionally stays
    // out of the deps (it's a stable callback).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quality]);

  return <div ref={containerRef} className="absolute inset-0 universe-canvas" />;
}