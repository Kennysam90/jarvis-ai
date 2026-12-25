/** Jarvis design system — premium dark "liquid glass" AI assistant look. */
export const C = {
  // backgrounds (deep violet-black)
  bg0: '#070510',
  bg1: '#0C0918',
  bg2: '#140E24',
  bg3: '#1A1230',

  // glass surfaces
  card: 'rgba(255,255,255,0.045)',
  cardStrong: 'rgba(255,255,255,0.08)',
  cardBorder: 'rgba(255,255,255,0.085)',
  cardBorderStrong: 'rgba(167,139,250,0.28)',

  // text
  text: '#F3F1FB',
  textDim: '#A39FC0',
  textFaint: '#6E6990',

  // accents
  violet: '#8B5CF6',
  violetLite: '#A78BFA',
  indigo: '#6366F1',
  purple: '#A855F7',
  pink: '#EC4899',
  cyan: '#38BDF8',
  green: '#34D399',
  amber: '#FBBF24',
  red: '#FB5E6B',

  white: '#FFFFFF'
};

export const G = {
  brand: ['#8B5CF6', '#A855F7'],          // primary buttons
  brandDeep: ['#6D28D9', '#9333EA'],
  orb: ['#A855F7', '#6366F1', '#38BDF8'], // glossy AI sphere
  orbRing: ['#C084FC', '#818CF8'],
  user: ['#7C3AED', '#A855F7'],           // user bubble
  bg: ['#0A0714', '#0E0920', '#080611'],
  glow: ['rgba(139,92,246,0.35)', 'rgba(139,92,246,0)'],
  danger: ['#FB5E6B', '#E11D48'],
  mic: ['#A855F7', '#6366F1'],
  card: ['rgba(255,255,255,0.07)', 'rgba(255,255,255,0.02)']
};

export const R = { xs: 10, sm: 14, md: 18, lg: 22, xl: 28, xxl: 34, pill: 999 };

// time-based greeting helper
export function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  if (h < 21) return 'Good Evening';
  return 'Good Evening';
}
