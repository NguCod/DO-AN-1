// Design System Utilities — AceBadminton Frontend Rebuild (Radical Redesign)
// Centralized design tokens and helper utilities
// NEW VISUAL SYSTEM: Midnight Navy + Burnt Orange/Clay — Premium athletic editorial
// Departing from Obsidian/Emerald per user mandate

// Color tokens (matching Tailwind config)
export const colors = {
  midnight: {
    950: '#05080c',
    900: '#0c0f14',
    800: '#11161d',
    700: '#1a202c',
    600: '#242b3a',
  },
  clay: {
    400: '#ff9f43',
    500: '#e86c00',
    600: '#cc5700',
    700: '#a04500',
  },
  zinc: {
    800: '#27272a',
    700: '#3f3f46',
    600: '#52525b',
    400: '#a1a1aa',
    300: '#d4d4d8',
  },
  // Semantic aliases
  background: '#0c0f14',
  surface: '#11161d',
  surfaceHover: '#1a202c',
  border: '#242b3a',
  primary: '#e86c00',
  primaryHover: '#ff9f43',
  textPrimary: '#fafafa',
  textSecondary: '#a1a1aa',
  textMuted: '#71717a',
  badge: {
    bestSeller: '#e86c00',
    new: '#0ea5e9',
    topRated: '#f59e0b',
    popular: '#a855f7',
  },
};

// Spacing scale
export const spacing = {
  xs: '0.25rem',
  sm: '0.5rem',
  md: '1rem',
  lg: '1.5rem',
  xl: '2rem',
  '2xl': '3rem',
  '3xl': '4rem',
};

// Typography
export const typography = {
  fontDisplay: 'var(--font-display)',
  fontBody: 'var(--font-body)',
  sizes: {
    xs: '0.75rem',
    sm: '0.875rem',
    base: '1rem',
    lg: '1.125rem',
    xl: '1.25rem',
    '2xl': '1.5rem',
    '3xl': '1.875rem',
    '4xl': '2.25rem',
    '5xl': '3rem',
    '6xl': '4rem',
  },
  weights: {
    light: 300,
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
    black: 900,
  },
};

// Badge types
export type BadgeType = 'bestSeller' | 'new' | 'topRated' | 'popular' | 'default';

export const badgeStyles: Record<BadgeType, string> = {
  bestSeller: 'bg-clay-500 text-white border-clay-400',
  new: 'bg-sky-500 text-white border-sky-400',
  topRated: 'bg-amber-400 text-midnight-950 border-amber-300',
  popular: 'bg-purple-500 text-white border-purple-400',
  default: 'bg-zinc-700 text-zinc-100 border-zinc-500',
};

// Button variants
export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';

export const buttonStyles: Record<ButtonVariant, string> = {
  primary: 'bg-clay-500 text-white font-bold uppercase tracking-wider text-xs py-3 px-6 rounded-xl shadow-lg shadow-clay-500/20 hover:shadow-clay-500/40 hover:bg-clay-400 transition-all duration-300 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed',
  secondary: 'bg-zinc-800/80 text-white font-semibold tracking-wide text-sm py-2.5 px-5 rounded-xl border border-zinc-700 hover:border-clay-500/50 hover:bg-zinc-700 transition-all duration-300 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed',
  outline: 'bg-transparent text-white font-semibold tracking-wide text-sm py-2.5 px-5 rounded-xl border-2 border-zinc-700 hover:border-clay-500 hover:text-clay-400 transition-all duration-300 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed',
  ghost: 'bg-transparent text-zinc-300 font-medium text-sm px-3 py-2 rounded-lg hover:bg-zinc-800/50 hover:text-white transition-all duration-200 active:scale-[0.98]',
  danger: 'bg-red-500/20 text-red-400 font-semibold tracking-wide text-sm py-2.5 px-5 rounded-xl border border-red-500/30 hover:bg-red-500/30 hover:border-red-500 transition-all duration-300 active:scale-[0.98]',
};

// Card variants
export type CardVariant = 'default' | 'elevated' | 'interactive';

export const cardStyles: Record<CardVariant, string> = {
  default: 'rounded-2xl bg-zinc-900/80 border border-zinc-800/80 p-5',
  elevated: 'rounded-2xl bg-zinc-900/90 border border-zinc-800/50 p-6 shadow-xl shadow-clay-500/5',
  interactive: 'rounded-2xl bg-zinc-900/80 border border-zinc-800/80 p-5 hover:border-clay-500/40 hover:bg-zinc-900/90 transition-all duration-300',
};

// Input styles
export const inputStyles = 'w-full px-4 py-3 bg-zinc-900/80 border border-zinc-700 rounded-xl text-white placeholder-zinc-500 focus:border-clay-400 focus:ring-2 focus:ring-clay-400/20 focus:outline-none transition-all duration-200 text-base';

// Label styles
export const labelStyles = 'block text-sm font-medium text-zinc-300 mb-2';

// Page container
export const pageContainer = 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8';

// Section spacing
export const sectionSpacing = 'py-16 sm:py-24';

// Grid layouts
export const grids = {
  products: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6',
  products3: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6',
  products2: 'grid grid-cols-1 sm:grid-cols-2 gap-6',
  bento: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4',
  stats: 'grid grid-cols-2 sm:grid-cols-4 gap-4',
};

// Animations
export const animations = {
  stagger: (index: number, baseDelay = 100) => ({
    animationDelay: `${index * baseDelay}ms`,
  }),
  slideUp: (delay = 0) => ({
    opacity: 0,
    transform: 'translateY(20px)',
    animation: `slideUp 0.6s ease-out ${delay}ms forwards`,
  }),
  fadeIn: (delay = 0) => ({
    opacity: 0,
    animation: `fadeIn 0.4s ease-out ${delay}ms forwards`,
  }),
};

// Price formatter
export const formatVND = (price: number): string => {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(price);
};

// Price parser (from backend format: "6 triệu" -> 6000000)
export const parsePrice = (priceStr: string): number => {
  if (!priceStr) return 0;
  const map: Record<string, number> = { 'triệu': 1_000_000, 'tỷ': 1_000_000_000, 'nghìn': 1_000 };
  const matches = [...priceStr.matchAll(/([\d,.]+)\s*([a-zà-ỹ]+)/gi)];
  if (matches.length > 0) {
    const lastMatch = matches[matches.length - 1];
    const num = parseFloat(lastMatch[1].replace(',', '.'));
    const unit = lastMatch[2].toLowerCase();
    return num * (map[unit] || 1);
  }
  const nums = priceStr.match(/[\d,.]+/g);
  if (nums && nums.length > 0) {
    return parseFloat(nums[nums.length - 1].replace(',', '.'));
  }
  return 0;
};

// Status colors
export const statusStyles: Record<string, string> = {
  pending: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  processing: 'bg-clay-500/20 text-clay-400 border-clay-500/30',
  shipped: 'bg-sky-500/20 text-sky-400 border-sky-500/30',
  delivered: 'bg-clay-500/20 text-clay-400 border-clay-500/30',
  cancelled: 'bg-red-500/20 text-red-400 border-red-500/30',
};

export const statusLabels: Record<string, string> = {
  pending: 'Chờ xử lý',
  processing: 'Đang xử lý',
  shipped: 'Đã giao',
  delivered: 'Đã nhận hàng',
  cancelled: 'Đã hủy',
};