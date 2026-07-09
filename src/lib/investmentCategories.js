// Shared investment category detection and configuration.
// Used by GoalTracker.jsx and Onboarding.jsx to detect investment types
// from goal titles and provide category-specific presets.

export const INVESTMENT_CATEGORIES = {
  stocks: {
    key: 'stocks',
    label: 'Stocks',
    emoji: '📈',
    defaultMode: 'one-time',
    keywords: /\b(stock|stocks|shares?|equity|equities|nifty|sensex)\b/i,
    monthlyPresets: [
      { id: 'monthly-1', amount: 2000,  duration: 12, mode: 'monthly', label: '₹2,000/mo for 12 mos' },
      { id: 'monthly-2', amount: 5000,  duration: 24, mode: 'monthly', label: '₹5,000/mo for 24 mos' },
      { id: 'monthly-3', amount: 10000, duration: 36, mode: 'monthly', label: '₹10,000/mo for 36 mos' },
    ],
    onetimePresets: [
      { id: 'onetime-1', amount: 10000, duration: 12, mode: 'one-time', label: '₹10,000 lump sum, review in 12 mos' },
      { id: 'onetime-2', amount: 25000, duration: 24, mode: 'one-time', label: '₹25,000 lump sum, review in 24 mos' },
      { id: 'onetime-3', amount: 50000, duration: 36, mode: 'one-time', label: '₹50,000 lump sum, review in 36 mos' },
    ],
    suggestedPct: 0.10,
  },
  bonds: {
    key: 'bonds',
    label: 'Bonds',
    emoji: '🏛️',
    defaultMode: 'one-time',
    keywords: /\b(bond|bonds|debenture|debentures|govt?\s*bond|government\s*bond)\b/i,
    monthlyPresets: [
      { id: 'monthly-1', amount: 1000, duration: 12, mode: 'monthly', label: '₹1,000/mo for 12 mos' },
      { id: 'monthly-2', amount: 5000, duration: 24, mode: 'monthly', label: '₹5,000/mo for 24 mos' },
      { id: 'monthly-3', amount: 10000, duration: 36, mode: 'monthly', label: '₹10,000/mo for 36 mos' },
    ],
    onetimePresets: [
      { id: 'onetime-1', amount: 10000, duration: 12, mode: 'one-time', label: '₹10,000 lump sum, review in 12 mos' },
      { id: 'onetime-2', amount: 25000, duration: 24, mode: 'one-time', label: '₹25,000 lump sum, review in 24 mos' },
      { id: 'onetime-3', amount: 50000, duration: 36, mode: 'one-time', label: '₹50,000 lump sum, review in 36 mos' },
    ],
    suggestedPct: 0.12,
  },
  mutual_funds: {
    key: 'mutual_funds',
    label: 'Mutual Funds',
    emoji: '📊',
    defaultMode: 'monthly',
    keywords: /\b(mutual\s*fund|mutual\s*funds|sip|systematic\s*investment|mf)\b/i,
    monthlyPresets: [
      { id: 'monthly-1', amount: 1000,  duration: 12, mode: 'monthly', label: '₹1,000/mo for 12 mos' },
      { id: 'monthly-2', amount: 2500,  duration: 24, mode: 'monthly', label: '₹2,500/mo for 24 mos' },
      { id: 'monthly-3', amount: 5000,  duration: 36, mode: 'monthly', label: '₹5,000/mo for 36 mos' },
    ],
    onetimePresets: [
      { id: 'onetime-1', amount: 10000, duration: 12, mode: 'one-time', label: '₹10,000 lump sum, review in 12 mos' },
      { id: 'onetime-2', amount: 25000, duration: 24, mode: 'one-time', label: '₹25,000 lump sum, review in 24 mos' },
      { id: 'onetime-3', amount: 50000, duration: 36, mode: 'one-time', label: '₹50,000 lump sum, review in 36 mos' },
    ],
    suggestedPct: 0.15,
  },
  etfs: {
    key: 'etfs',
    label: 'ETFs',
    emoji: '📉',
    defaultMode: 'monthly',
    keywords: /\b(etf|etfs|exchange[\s-]*traded\s*fund|index\s*fund)\b/i,
    monthlyPresets: [
      { id: 'monthly-1', amount: 1000,  duration: 12, mode: 'monthly', label: '₹1,000/mo for 12 mos' },
      { id: 'monthly-2', amount: 3000,  duration: 24, mode: 'monthly', label: '₹3,000/mo for 24 mos' },
      { id: 'monthly-3', amount: 5000,  duration: 36, mode: 'monthly', label: '₹5,000/mo for 36 mos' },
    ],
    onetimePresets: [
      { id: 'onetime-1', amount: 10000, duration: 12, mode: 'one-time', label: '₹10,000 lump sum, review in 12 mos' },
      { id: 'onetime-2', amount: 25000, duration: 24, mode: 'one-time', label: '₹25,000 lump sum, review in 24 mos' },
      { id: 'onetime-3', amount: 50000, duration: 36, mode: 'one-time', label: '₹50,000 lump sum, review in 36 mos' },
    ],
    suggestedPct: 0.12,
  },
  real_estate: {
    key: 'real_estate',
    label: 'Real Estate',
    emoji: '🏢',
    defaultMode: 'one-time',
    keywords: /\b(real\s*estate|property|land|flat|apartment|house|reit|reits|plot)\b/i,
    monthlyPresets: [
      { id: 'monthly-1', amount: 10000, duration: 36, mode: 'monthly', label: '₹10,000/mo for 36 mos' },
      { id: 'monthly-2', amount: 25000, duration: 60, mode: 'monthly', label: '₹25,000/mo for 60 mos' },
      { id: 'monthly-3', amount: 50000, duration: 60, mode: 'monthly', label: '₹50,000/mo for 60 mos' },
    ],
    onetimePresets: [
      { id: 'onetime-1', amount: 100000, duration: 12, mode: 'one-time', label: '₹1,00,000 lump sum, review in 12 mos' },
      { id: 'onetime-2', amount: 250000, duration: 24, mode: 'one-time', label: '₹2,50,000 lump sum, review in 24 mos' },
      { id: 'onetime-3', amount: 500000, duration: 36, mode: 'one-time', label: '₹5,00,000 lump sum, review in 36 mos' },
    ],
    suggestedPct: 0.20,
  },
  commodities: {
    key: 'commodities',
    label: 'Commodities',
    emoji: '🥇',
    defaultMode: 'one-time',
    keywords: /\b(gold|silver|commodity|commodities|precious\s*metal|crude|oil)\b/i,
    monthlyPresets: [
      { id: 'monthly-1', amount: 1000, duration: 12, mode: 'monthly', label: '₹1,000/mo for 12 mos' },
      { id: 'monthly-2', amount: 2500, duration: 24, mode: 'monthly', label: '₹2,500/mo for 24 mos' },
      { id: 'monthly-3', amount: 5000, duration: 36, mode: 'monthly', label: '₹5,000/mo for 36 mos' },
    ],
    onetimePresets: [
      { id: 'onetime-1', amount: 25000, duration: 12, mode: 'one-time', label: '₹25,000 lump sum, review in 12 mos' },
      { id: 'onetime-2', amount: 50000, duration: 24, mode: 'one-time', label: '₹50,000 lump sum, review in 24 mos' },
      { id: 'onetime-3', amount: 100000, duration: 36, mode: 'one-time', label: '₹1,00,000 lump sum, review in 36 mos' },
    ],
    suggestedPct: 0.08,
  },
  cash_equivalents: {
    key: 'cash_equivalents',
    label: 'Cash Equivalents',
    emoji: '🏦',
    defaultMode: 'monthly',
    keywords: /\b(fd|fixed\s*deposit|rd|recurring\s*deposit|savings?\s*account|money\s*market|liquid\s*fund|ppf|nsc)\b/i,
    monthlyPresets: [
      { id: 'monthly-1', amount: 1000,  duration: 6,  mode: 'monthly', label: '₹1,000/mo for 6 mos' },
      { id: 'monthly-2', amount: 2500,  duration: 12, mode: 'monthly', label: '₹2,500/mo for 12 mos' },
      { id: 'monthly-3', amount: 5000,  duration: 24, mode: 'monthly', label: '₹5,000/mo for 24 mos' },
    ],
    onetimePresets: [
      { id: 'onetime-1', amount: 10000, duration: 6, mode: 'one-time', label: '₹10,000 lump sum, review in 6 mos' },
      { id: 'onetime-2', amount: 25000, duration: 12, mode: 'one-time', label: '₹25,000 lump sum, review in 12 mos' },
      { id: 'onetime-3', amount: 50000, duration: 24, mode: 'one-time', label: '₹50,000 lump sum, review in 24 mos' },
    ],
    suggestedPct: 0.10,
  },
}

// Also catch generic "invest" keyword — maps to mutual_funds as the most
// common generic investment intent in India.
const GENERIC_INVEST_REGEX = /\b(invest|investing|investment)\b/i

/**
 * Detect which investment category a goal title maps to.
 * Returns the category config object, or null for plain savings goals.
 */
export function detectInvestmentCategory(title) {
  if (!title) return null

  for (const cat of Object.values(INVESTMENT_CATEGORIES)) {
    if (cat.keywords.test(title)) return cat
  }

  // Fallback: generic "invest" → mutual_funds
  if (GENERIC_INVEST_REGEX.test(title)) {
    return INVESTMENT_CATEGORIES.mutual_funds
  }

  return null
}

/**
 * Given surplus income and a category, calculate a suggested investment amount.
 * Returns { amount, duration, mode } or null if not enough data.
 */
export function getSuggestedInvestment(surplus, hasEnoughHistory, category) {
  if (!hasEnoughHistory || surplus <= 0 || !category) return null

  const rawAmount = surplus * category.suggestedPct
  // Round to nearest 500 for cleaner numbers, minimum 500
  const amount = Math.max(500, Math.round(rawAmount / 500) * 500)
  const duration = category.defaultMode === 'monthly' ? 12 : 6
  return { amount, duration, mode: category.defaultMode }
}

/**
 * Calculate total target amount from an investment selection.
 */
export function calcTargetAmount(amount, duration, mode) {
  if (mode === 'monthly') return amount * duration
  return amount // one-time: target is the lump sum itself
}

/**
 * Get the display badge for a category stored on a goal.
 */
export function getCategoryBadge(investmentType) {
  if (!investmentType) return null
  const cat = INVESTMENT_CATEGORIES[investmentType]
  if (!cat) return null
  return { emoji: cat.emoji, label: cat.label }
}
