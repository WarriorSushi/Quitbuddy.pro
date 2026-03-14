import { TextStyle, ViewStyle } from 'react-native';

/**
 * QuitBuddy Design System
 * Every value here is intentional. Do not use ad-hoc values.
 */

// ─── COLORS ──────────────────────────────────────────────
export const COLORS = {
  // Brand
  primary: '#00FF87',
  primaryDim: '#00CC6A',
  primaryDark: '#009952',
  primaryMuted: 'rgba(0,255,135,0.15)',
  primarySubtle: 'rgba(0,255,135,0.08)',
  primaryGlow: 'rgba(0,255,135,0.3)',

  secondary: '#FFB800',
  secondaryDim: '#CC9300',
  secondaryMuted: 'rgba(255,184,0,0.15)',
  secondarySubtle: 'rgba(255,184,0,0.08)',

  danger: '#FF4444',
  dangerDim: '#CC2222',
  dangerMuted: 'rgba(255,68,68,0.15)',
  dangerSubtle: 'rgba(255,68,68,0.08)',

  success: '#00E676',
  info: '#40C4FF',

  // Surfaces
  dark900: '#0A0E1A',
  dark850: '#0D1220',
  dark800: '#111827',
  dark700: '#1A2332',
  dark600: '#243044',
  dark500: '#2E3D56',

  // Glass / Frosted
  glass: {
    subtle: 'rgba(255,255,255,0.04)',
    light: 'rgba(255,255,255,0.08)',
    medium: 'rgba(255,255,255,0.12)',
    heavy: 'rgba(255,255,255,0.18)',
    bright: 'rgba(255,255,255,0.24)',
  },

  // Text
  text: {
    primary: '#FFFFFF',
    secondary: 'rgba(255,255,255,0.7)',
    tertiary: 'rgba(255,255,255,0.5)',
    quaternary: 'rgba(255,255,255,0.3)',
    disabled: 'rgba(255,255,255,0.15)',
  },

  // Borders
  border: {
    subtle: 'rgba(255,255,255,0.06)',
    light: 'rgba(255,255,255,0.1)',
    medium: 'rgba(255,255,255,0.15)',
  },

  // Legacy aliases
  white: '#FFFFFF',
  white70: 'rgba(255,255,255,0.7)',
  white50: 'rgba(255,255,255,0.5)',
  white30: 'rgba(255,255,255,0.3)',
  white10: 'rgba(255,255,255,0.1)',
  glassLight: 'rgba(255,255,255,0.08)',
  glassMedium: 'rgba(255,255,255,0.12)',
  glassHeavy: 'rgba(255,255,255,0.18)',
} as const;

// ─── TYPOGRAPHY ──────────────────────────────────────────
// 4-point scale: 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 28, 32, 40, 48, 64, 80
export const TYPE = {
  // Display — Hero numbers, streak counter
  displayXL: { fontSize: 80, fontWeight: '900', letterSpacing: -3, lineHeight: 88 } as TextStyle,
  displayLG: { fontSize: 64, fontWeight: '900', letterSpacing: -2, lineHeight: 72 } as TextStyle,
  displayMD: { fontSize: 48, fontWeight: '900', letterSpacing: -1.5, lineHeight: 56 } as TextStyle,

  // Headings
  h1: { fontSize: 32, fontWeight: '900', letterSpacing: -0.8, lineHeight: 40 } as TextStyle,
  h2: { fontSize: 28, fontWeight: '900', letterSpacing: -0.5, lineHeight: 36 } as TextStyle,
  h3: { fontSize: 24, fontWeight: '800', letterSpacing: -0.3, lineHeight: 32 } as TextStyle,
  h4: { fontSize: 20, fontWeight: '800', letterSpacing: -0.2, lineHeight: 28 } as TextStyle,
  h5: { fontSize: 18, fontWeight: '700', letterSpacing: -0.1, lineHeight: 26 } as TextStyle,

  // Body
  bodyLG: { fontSize: 16, fontWeight: '400', letterSpacing: 0, lineHeight: 24 } as TextStyle,
  bodyMD: { fontSize: 15, fontWeight: '400', letterSpacing: 0, lineHeight: 22 } as TextStyle,
  bodySM: { fontSize: 14, fontWeight: '400', letterSpacing: 0, lineHeight: 20 } as TextStyle,

  // Labels
  labelLG: { fontSize: 15, fontWeight: '700', letterSpacing: -0.1, lineHeight: 20 } as TextStyle,
  labelMD: { fontSize: 13, fontWeight: '700', letterSpacing: 0, lineHeight: 18 } as TextStyle,
  labelSM: { fontSize: 12, fontWeight: '700', letterSpacing: 0.2, lineHeight: 16 } as TextStyle,
  labelXS: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5, lineHeight: 14 } as TextStyle,

  // Caption
  caption: { fontSize: 12, fontWeight: '500', letterSpacing: 0, lineHeight: 16 } as TextStyle,
  captionSM: { fontSize: 11, fontWeight: '500', letterSpacing: 0.2, lineHeight: 14 } as TextStyle,

  // Overline — section headers, tags
  overline: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, lineHeight: 14, textTransform: 'uppercase' } as TextStyle,
  overlineLG: { fontSize: 13, fontWeight: '800', letterSpacing: 1, lineHeight: 18, textTransform: 'uppercase' } as TextStyle,

  // Mono — numbers, timers
  mono: { fontVariant: ['tabular-nums'] as TextStyle['fontVariant'] },
} as const;

// ─── SPACING ─────────────────────────────────────────────
// 4-point grid: 2, 4, 6, 8, 12, 16, 20, 24, 28, 32, 40, 48, 56, 64, 80
export const SPACE = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 48,
  '6xl': 64,
  '7xl': 80,
  // Page padding
  pagePadding: 20,
  // Card padding
  cardPadding: 20,
  // Section gap
  sectionGap: 20,
} as const;

// ─── RADII ───────────────────────────────────────────────
export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 28,
  full: 9999,
} as const;

// ─── SHADOWS ─────────────────────────────────────────────
export const SHADOWS = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 1,
  } as ViewStyle,
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 3,
  } as ViewStyle,
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 6,
  } as ViewStyle,
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 4,
  }) as ViewStyle,
  glowStrong: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 8,
  }) as ViewStyle,
} as const;

// ─── ANIMATION ───────────────────────────────────────────
export const ANIM = {
  // Spring presets
  spring: {
    gentle: { damping: 20, stiffness: 150 },
    snappy: { damping: 15, stiffness: 300 },
    bouncy: { damping: 10, stiffness: 200 },
    stiff: { damping: 20, stiffness: 400 },
  },
  // Duration presets (ms)
  duration: {
    fast: 150,
    normal: 250,
    slow: 400,
    xslow: 600,
  },
  // Stagger delay
  stagger: {
    fast: 30,
    normal: 50,
    slow: 80,
  },
  // Press scale
  pressScale: 0.97,
  pressScaleSmall: 0.95,
} as const;

// ─── GRADIENTS ───────────────────────────────────────────
export const GRADIENTS = {
  // Page backgrounds
  pageBg: [COLORS.dark900, '#0D1B2A', COLORS.dark800] as const,
  pageBgDeep: [COLORS.dark900, '#0D1B2A', '#0A1628'] as const,

  // Accent gradients
  primarySoft: ['rgba(0,255,135,0.1)', 'rgba(0,255,135,0.02)'] as readonly [string, string],
  primaryGlow: ['rgba(0,255,135,0.15)', 'rgba(0,255,135,0.04)', 'transparent'] as const,
  secondarySoft: ['rgba(255,184,0,0.1)', 'rgba(255,184,0,0.02)'] as readonly [string, string],
  dangerSoft: [COLORS.danger, '#CC2222'] as readonly [string, string],

  // Fade out (for bottom CTAs)
  fadeToBlack: ['transparent', COLORS.dark900, COLORS.dark900] as const,
} as const;
