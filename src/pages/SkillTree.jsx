import { useEffect, useState } from 'react'
import { onSnapshot, doc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { watchAuthState } from '../lib/userService.js'
import { zones } from '../data/zones.js'

export default function SkillTree() {
  const [authUser, setAuthUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = watchAuthState((user) => {
      setAuthUser(user)
      if (!user) setLoading(false)
    })
    return unsubscribe
  }, [])

  useEffect(() => {
    if (!authUser) return
    const unsubscribe = onSnapshot(doc(db, 'users', authUser.uid), (snap) => {
      setProfile(snap.exists() ? snap.data() : null)
      setLoading(false)
    })
    return unsubscribe
  }, [authUser])

  if (loading) return <p className="text-parchment/60">Loading your journey…</p>
  if (!authUser || !profile) {
    return <p className="text-parchment/60">Start your quest first to see your journey.</p>
  }

  const currentLevel = profile.level

  // Current zone index in the array
  const currentZoneIndex = [...zones].reduceRight((found, z, i) => {
    if (found !== -1) return found
    return currentLevel >= z.minLevel ? i : -1
  }, -1)

  const currentZone = zones[currentZoneIndex]
  const nextZone = zones[currentZoneIndex + 1] ?? null

  // Progress to next zone: how far through the level gap we are
  const progressToNext = nextZone
    ? Math.min(100, Math.round(
        ((currentLevel - currentZone.minLevel) / (nextZone.minLevel - currentZone.minLevel)) * 100
      ))
    : 100

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="font-display text-2xl text-gold">Your journey</h1>
        <p className="text-parchment/60 text-sm mt-1">
          Level {currentLevel} · {currentZone?.name}
        </p>
      </div>

      {/* ── Journey path ─────────────────────────────────────── */}
      <div className="relative flex flex-col items-center gap-0">
        {zones.map((zone, index) => {
          const unlocked = currentLevel >= zone.minLevel
          const isCurrent = index === currentZoneIndex
          const isLast = index === zones.length - 1

          // Connector state — the line connects THIS node to the NEXT one
          const nextUnlocked = index < zones.length - 1 && currentLevel >= zones[index + 1].minLevel

          return (
            <div key={zone.name} className="flex flex-col items-center w-full max-w-xl">
              {/* ── Node ──────────────────────────────────────── */}
              <div className="relative w-full flex items-center gap-4">

                {/* Left: connector line + node circle column */}
                <div className="flex flex-col items-center flex-shrink-0" style={{ width: '52px' }}>
                  {/* Vertical line ABOVE this node (skip for first) */}
                  {index > 0 && (
                    <div
                      className={`w-0.5 h-6 ${nextUnlocked || unlocked ? 'bg-gold' : 'border-l-2 border-dashed border-white/20'}`}
                      style={unlocked && index > 0 ? { background: 'linear-gradient(to bottom, #F2A83B, #F2A83B)' } : {}}
                    />
                  )}

                  {/* Node circle */}
                  <div
                    className={`
                      relative flex items-center justify-center rounded-full border-2 transition-all duration-500
                      ${isCurrent
                        ? `w-14 h-14 ${zone.borderClass} bg-nightcard animate-glow-ring`
                        : unlocked
                          ? `w-12 h-12 ${zone.borderClass} bg-nightcard`
                          : 'w-11 h-11 border-white/20 bg-nightcard/40 grayscale opacity-40'
                      }
                    `}
                  >
                    {/* "You are here" pulsing pin */}
                    {isCurrent && (
                      <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gold opacity-75" />
                        <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-gold" />
                      </span>
                    )}

                    {/* Locked icon overlay */}
                    {!unlocked ? (
                      <span className="text-lg">🔒</span>
                    ) : (
                      <span className={`text-xl ${isCurrent ? 'text-2xl' : ''}`}>{zone.icon}</span>
                    )}
                  </div>

                  {/* Vertical line BELOW this node (skip for last) */}
                  {!isLast && (
                    <div
                      className={`w-0.5 h-6 ${nextUnlocked ? 'bg-gold' : 'border-l-2 border-dashed border-white/20'}`}
                    />
                  )}
                </div>

                {/* Right: zone info card */}
                <div
                  className={`
                    flex-1 rounded-xl border px-4 py-3 transition-all duration-300
                    ${isCurrent
                      ? `${zone.borderClass} bg-nightcard shadow-lg ${zone.glowClass}`
                      : unlocked
                        ? 'border-white/20 bg-nightcard/70'
                        : 'border-white/10 bg-nightcard/30 grayscale opacity-40'
                    }
                  `}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className={`font-display text-sm leading-tight ${isCurrent ? zone.colorClass : unlocked ? 'text-parchment' : 'text-parchment/50'}`}>
                      {zone.name}
                    </p>
                    {isCurrent && (
                      <span className="text-xs font-semibold bg-gold/20 text-gold px-2 py-0.5 rounded-full whitespace-nowrap flex-shrink-0">
                        You are here
                      </span>
                    )}
                    {unlocked && !isCurrent && (
                      <span className="text-xs text-growth font-semibold">✓ Complete</span>
                    )}
                    {!unlocked && (
                      <span className="text-xs text-parchment/40">Lv {zone.minLevel}</span>
                    )}
                  </div>
                  <p className={`text-xs mt-0.5 leading-snug ${isCurrent ? 'text-parchment/70' : unlocked ? 'text-parchment/50' : 'text-parchment/30'}`}>
                    {zone.description}
                  </p>

                  {/* Mini progress bar — only shown for current zone */}
                  {isCurrent && nextZone && (
                    <div className="mt-2">
                      <div className="flex justify-between text-xs text-parchment/50 mb-1">
                        <span>Lv {currentZone.minLevel}</span>
                        <span>Next zone at Lv {nextZone.minLevel}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gold transition-all duration-700 ease-out"
                          style={{ width: `${progressToNext}%` }}
                        />
                      </div>
                      <p className="text-xs text-parchment/40 mt-1">
                        Level {currentLevel} → {nextZone.name} unlocks at Level {nextZone.minLevel}
                      </p>
                    </div>
                  )}
                  {isCurrent && !nextZone && (
                    <p className="text-xs text-gold/70 mt-2">🏆 You've reached the pinnacle!</p>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}