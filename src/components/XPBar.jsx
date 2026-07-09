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
      <div className="h-3 rounded-full bg-white/10 overflow-hidden">
        <div className="xp-fill h-full rounded-full" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
