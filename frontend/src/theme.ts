// Color psychology for fresh meat delivery:
// RED (#DC2626) — stimulates appetite, conveys boldness, urgency, energy (Zomato / Swiggy / KFC)
// WHITE — cleanliness, hygiene, food-safety, FSSAI trust signal
// GREEN (#16A34A) — freshness, organic, "live/fresh today"
// AMBER (#F59E0B) — discount/deal badges (grabs attention without competing with primary)

export const colors = {
  primary: '#DC2626',         // Bold appetizing red
  primaryLight: '#EF4444',    // Hover/active lift
  primaryDark: '#991B1B',     // Pressed / dark accents
  primarySoft: '#FEE2E2',     // Light-red wash backgrounds
  onPrimary: '#FFFFFF',

  bg: '#FFFFFF',              // Pure white — hygiene
  bgPaper: '#FFFFFF',
  bgSubtle: '#F9FAFB',        // Near-white section bg
  bgMuted: '#F3F4F6',         // Slightly darker than subtle

  accent: '#F59E0B',          // Amber for discount chips
  accentLight: '#FCD34D',
  accentDark: '#B45309',
  onAccent: '#78350F',

  text: '#111827',            // Near-black for strong contrast
  textMuted: '#6B7280',
  textSubtle: '#9CA3AF',

  border: '#E5E7EB',
  borderStrong: '#D1D5DB',

  success: '#16A34A',
  fresh: '#16A34A',
  warning: '#F59E0B',
  error: '#B91C1C',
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
    shadowColor: '#111827',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  md: {
    shadowColor: '#111827',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  lg: {
    shadowColor: '#111827',
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
};
