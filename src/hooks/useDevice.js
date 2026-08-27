import { useMemo } from 'react';

/**
 * Detect device capability once: WebGL support, quality tier and motion
 * preference. Used to pick particle counts and fall back to a CSS starfield.
 */
export function useDevice() {
  return useMemo(() => {
    const webgl = detectWebGL();
    const isMobile =
      typeof window !== 'undefined' &&
      (window.innerWidth <= 768 || 'ontouchstart' in window);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let quality = 'none';
    if (webgl) quality = isMobile ? 'mid' : reduced ? 'low' : 'high';
    if (webgl && reduced) quality = 'low';

    return { webgl, isMobile, reduced, quality };
  }, []);
}

export function detectWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch (e) {
    return false;
  }
}