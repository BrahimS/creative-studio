export interface ThemeColors {
  bg: string;
  bgElevated: string;
  bgSubtle: string;
  surface: string;
  surfaceHover: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primaryHover: string;
  primaryText: string;
  accent: string;
  danger: string;
  dangerHover: string;
  success: string;
  warning: string;
  canvasBg: string;
  overlay: string;
  inputBg: string;
  focusRing: string;
}

export interface AppTheme {
  name: 'light' | 'dark';
  colors: ThemeColors;
  typography: {
    fontFamily: string;
    monoFamily: string;
    sizes: { xs: string; sm: string; md: string; lg: string; xl: string; xxl: string; display: string };
    weights: { regular: number; medium: number; semibold: number; bold: number };
  };
  spacing: (n: number) => string;
  radii: { sm: string; md: string; lg: string; full: string };
  shadows: { sm: string; md: string; lg: string };
  breakpoints: { mobile: string; tablet: string; desktop: string };
  transitions: { fast: string; normal: string; slow: string };
  zIndex: { base: number; dropdown: number; sticky: number; overlay: number; modal: number; toast: number };
}

const typography: AppTheme['typography'] = {
  fontFamily: `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`,
  monoFamily: `'SF Mono', Menlo, Consolas, monospace`,
  sizes: { xs: '0.75rem', sm: '0.875rem', md: '1rem', lg: '1.125rem', xl: '1.25rem', xxl: '1.5rem', display: '2.25rem' },
  weights: { regular: 400, medium: 500, semibold: 600, bold: 700 },
};

const base = {
  typography,
  spacing: (n: number) => `${n * 0.25}rem`,
  radii: { sm: '4px', md: '8px', lg: '14px', full: '9999px' },
  breakpoints: { mobile: '480px', tablet: '768px', desktop: '1024px' },
  transitions: { fast: '120ms ease', normal: '200ms ease', slow: '350ms ease' },
  zIndex: { base: 0, dropdown: 100, sticky: 200, overlay: 300, modal: 400, toast: 500 },
};

export const lightTheme: AppTheme = {
  name: 'light',
  colors: {
    bg: '#f5f6f8',
    bgElevated: '#ffffff',
    bgSubtle: '#eceef1',
    surface: '#ffffff',
    surfaceHover: '#f0f1f4',
    border: '#dcdfe4',
    borderStrong: '#b8bec8',
    text: '#1a1d23',
    textSecondary: '#4a4f58',
    textMuted: '#7c828d',
    primary: '#4f46e5',
    primaryHover: '#4338ca',
    primaryText: '#ffffff',
    accent: '#0ea5e9',
    danger: '#dc2626',
    dangerHover: '#b91c1c',
    success: '#16a34a',
    warning: '#d97706',
    canvasBg: '#e8eaee',
    overlay: 'rgba(15, 17, 21, 0.45)',
    inputBg: '#ffffff',
    focusRing: 'rgba(79, 70, 229, 0.35)',
  },
  shadows: {
    sm: '0 1px 2px rgba(16, 24, 40, 0.06)',
    md: '0 4px 12px rgba(16, 24, 40, 0.10)',
    lg: '0 12px 32px rgba(16, 24, 40, 0.16)',
  },
  ...base,
};

export const darkTheme: AppTheme = {
  name: 'dark',
  colors: {
    bg: '#121419',
    bgElevated: '#1a1d24',
    bgSubtle: '#16181e',
    surface: '#1f232c',
    surfaceHover: '#272c37',
    border: '#2e3440',
    borderStrong: '#454d5c',
    text: '#e8eaef',
    textSecondary: '#b3b9c4',
    textMuted: '#7d8591',
    primary: '#6d64f0',
    primaryHover: '#7d75f5',
    primaryText: '#ffffff',
    accent: '#38bdf8',
    danger: '#ef4444',
    dangerHover: '#f87171',
    success: '#22c55e',
    warning: '#f59e0b',
    canvasBg: '#0e1013',
    overlay: 'rgba(0, 0, 0, 0.6)',
    inputBg: '#16181e',
    focusRing: 'rgba(109, 100, 240, 0.45)',
  },
  shadows: {
    sm: '0 1px 2px rgba(0, 0, 0, 0.4)',
    md: '0 4px 12px rgba(0, 0, 0, 0.5)',
    lg: '0 12px 32px rgba(0, 0, 0, 0.6)',
  },
  ...base,
};
