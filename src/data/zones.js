// Shared zone configuration — single source of truth for the skill tree path.
// Used by SkillTree.jsx for rendering and by GoalTracker/QuestBoard
// to detect when a level-up crosses a zone boundary.

export const zones = [
  {
    name: 'Budgeting Village',
    minLevel: 1,
    icon: '🏡',
    colorClass: 'text-amber-400',
    borderClass: 'border-amber-400',
    glowClass: 'shadow-amber-400/40',
    description: 'Learn to track every coin you spend.',
  },
  {
    name: 'Emergency Fund Outpost',
    minLevel: 2,
    icon: '🛡️',
    colorClass: 'text-orange-400',
    borderClass: 'border-orange-400',
    glowClass: 'shadow-orange-400/40',
    description: 'Build a safety net for life\'s surprises.',
  },
  {
    name: 'Savings Forest',
    minLevel: 3,
    icon: '🌲',
    colorClass: 'text-growth',
    borderClass: 'border-growth',
    glowClass: 'shadow-growth/40',
    description: 'Grow your savings with steady discipline.',
  },
  {
    name: 'Debt-Free Crossroads',
    minLevel: 4,
    icon: '⚖️',
    colorClass: 'text-teal-400',
    borderClass: 'border-teal-400',
    glowClass: 'shadow-teal-400/40',
    description: 'Break free from the chains of debt.',
  },
  {
    name: 'Credit Checkpoint',
    minLevel: 5,
    icon: '✅',
    colorClass: 'text-cyan-400',
    borderClass: 'border-cyan-400',
    glowClass: 'shadow-cyan-400/40',
    description: 'Master your credit score and borrowing power.',
  },
  {
    name: 'Investment Mountain',
    minLevel: 6,
    icon: '⛰️',
    colorClass: 'text-sky-400',
    borderClass: 'border-sky-400',
    glowClass: 'shadow-sky-400/40',
    description: 'Climb toward long-term wealth through investing.',
  },
  {
    name: 'Diversification Valley',
    minLevel: 7,
    icon: '📊',
    colorClass: 'text-violet-400',
    borderClass: 'border-violet-400',
    glowClass: 'shadow-violet-400/40',
    description: 'Spread your assets across categories.',
  },
  {
    name: 'Compound Interest Peak',
    minLevel: 8,
    icon: '🚀',
    colorClass: 'text-purple-400',
    borderClass: 'border-purple-400',
    glowClass: 'shadow-purple-400/40',
    description: 'Let your money make money over time.',
  },
  {
    name: 'Retirement Ridge',
    minLevel: 9,
    icon: '🌅',
    colorClass: 'text-rose-400',
    borderClass: 'border-rose-400',
    glowClass: 'shadow-rose-400/40',
    description: 'Secure your future with long-horizon planning.',
  },
  {
    name: 'Wealth Kingdom',
    minLevel: 10,
    icon: '👑',
    colorClass: 'text-gold',
    borderClass: 'border-gold',
    glowClass: 'shadow-gold/40',
    description: 'The summit. You have mastered your finances.',
  },
]

/**
 * Given a level number, return the zone the player is currently in.
 */
export function getZoneForLevel(level) {
  return [...zones].reverse().find((z) => level >= z.minLevel) ?? zones[0]
}
