export const colors = {
  primary: '#D85A30',
  primaryLight: '#E57C58',
  primaryDark: '#A64220',
  onPrimary: '#FFFFFF',
  bg: '#FAF6F0',
  bgPaper: '#FFFFFF',
  bgSubtle: '#F2EBE1',
  accent: '#F4B942',
  accentLight: '#F7D17D',
  accentDark: '#D99A29',
  onAccent: '#4A330F',
  text: '#2E241F',
  textMuted: '#6B5C55',
  textSubtle: '#A39791',
  border: '#EBE4DE',
  borderStrong: '#D6CEC8',
  success: '#2D8A56',
  fresh: '#34A853',
  warning: '#E89B1A',
  error: '#D33F3F',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const font = {
  h1: { fontSize: 28, fontWeight: '800' as const, letterSpacing: -0.5, color: colors.text },
  h2: { fontSize: 22, fontWeight: '700' as const, color: colors.text },
  h3: { fontSize: 18, fontWeight: '700' as const, color: colors.text },
  body: { fontSize: 15, color: colors.text },
  bodySm: { fontSize: 13, color: colors.textMuted },
  label: { fontSize: 11, fontWeight: '700' as const, letterSpacing: 1, textTransform: 'uppercase' as const, color: colors.textMuted },
};

export const shadow = {
  sm: {
    shadowColor: '#2E241F',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  md: {
    shadowColor: '#2E241F',
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
};
