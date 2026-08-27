/**
 * ============================================================
 *  ✦  A UNIVERSE MADE FOR YOU  —  EDIT EVERYTHING HERE  ✦
 * ------------------------------------------------------------
 *  This is the single source of truth for all text and content
 *  shown on the page. Change anything below and it updates
 *  across the whole site. No other files need editing for copy.
 * ============================================================
 */

export const config = {
  // ---- The hero of this universe ----
  name: 'Folashade',

  // ---- Opening ----
  opening: 'Tonight, the universe has something to tell you…',
  welcome: 'Welcome to your universe, Folashade',
  enterButton: 'ENTER THE UNIVERSE',

  // ---- The special (clickable) stars ----
  // Each entry = one glowing special star the visitor can discover.
  specialStars: [
    { message: 'You make ordinary moments feel extraordinary.' },
    { message: 'The world is a little brighter because you’re in it.' },
    { message: 'Never forget how incredibly special you are.' },
    { message: 'Some people are stars. You’re an entire constellation.' },
    { message: 'Your smile could quiet the whole galaxy into wonder.' },
    { message: 'If light had a favourite form, it would be exactly you.' },
  ],

  // ---- Constellation completion ----
  foundAll: 'You found them all.',
  forgotten: 'But there’s one thing the stars forgot to tell you…',

  // ---- Birthday reveal ----
  birthdayText: 'HAPPY BIRTHDAY',
  revealNote:
    'May this new chapter of your life be brighter, happier, and more beautiful than you imagined.',

  // ---- Final message ----
  finalTop: 'If the universe is this beautiful…',
  finalBottom: '…imagine how beautiful your year is going to be.',
  finalBirthday: 'Happy Birthday, Folashade.',
  madeFor: 'Made especially for you.',

  // ---- Experience toggles ----
  // music: ambient synth pad generated in-browser (no audio file).
  music: true,
  // Special stars to render (must be <= specialStars.length, used as the
  // number the constellation forms). Set to specialStars.length normally.
  starDiscoveryCount: 6,
};

/** Visual palette — used by the starfield shaders. */
export const PALETTE = {
  bg: '#04020f',
  gold: '#ffd27e',
  goldDeep: '#ffbe5c',
  pink: '#ff9ec7',
  pinkDeep: '#ff7fb2',
  purple: '#b79bff',
  purpleDeep: '#9a74ff',
  white: '#f6f4ff',
  soft: '#cfe0ff',
};

/** Ambient colour fields used for the CSS nebula glow behind the stars. */
export const NEBULAE = [
  { color: '#2a1a6b', op: 0.5 },
  { color: '#4a1f5e', op: 0.38 },
  { color: '#12255c', op: 0.45 },
  { color: '#5a2a4d', op: 0.28 },
];