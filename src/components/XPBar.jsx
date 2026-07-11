export default function XPBar({ xp, xpToNextLevel, level }) {
  const pct = Math.min(100, Math.round((xp / xpToNextLevel) * 100))

  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="font-display text-gold">Level {level}</span>
        <span className="text-parchment/70">
          {xp} / {xpToNextLevel} XP
        </span>
      </div>
      <div className="h-3 rounded-full bg-white/10 overflow-hidden relative shadow-inner">
        <div className="xp-fill h-full rounded-full relative overflow-hidden" style={{ width: `${pct}%` }}>
          <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer" />
        </div>
        {[25, 50, 75].map(tick => (
          <div key={tick} className="absolute top-0 bottom-0 w-px bg-nightcard/80" style={{ left: `${tick}%` }} />
        ))}
      </div>
    </div>
  )
}
