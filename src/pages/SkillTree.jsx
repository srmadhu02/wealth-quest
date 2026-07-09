import { useEffect, useState } from 'react'
import { onSnapshot, doc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { watchAuthState } from '../lib/userService.js'

const zones = [
  { name: 'Budgeting Village', minLevel: 1 },
  { name: 'Emergency Fund Outpost', minLevel: 2 },
  { name: 'Savings Forest', minLevel: 3 },
  { name: 'Debt-Free Crossroads', minLevel: 4 },
  { name: 'Credit Checkpoint', minLevel: 5 },
  { name: 'Investment Mountain', minLevel: 6 },
  { name: 'Diversification Valley', minLevel: 7 },
  { name: 'Compound Interest Peak', minLevel: 8 },
  { name: 'Retirement Ridge', minLevel: 9 },
  { name: 'Wealth Kingdom', minLevel: 10 },
]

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

  // Current zone = the highest-level zone the player has unlocked
  const currentZone = [...zones].reverse().find((z) => currentLevel >= z.minLevel)

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl text-gold">Your journey</h1>
      <p className="text-parchment/70 text-sm">
        Level {currentLevel} — currently in {currentZone?.name}
      </p>

      <div className="space-y-4">
        {zones.map((z) => {
          const unlocked = currentLevel >= z.minLevel
          const isCurrent = z.name === currentZone?.name
          return (
            <div
              key={z.name}
              className={`p-5 rounded-xl border ${isCurrent
                  ? 'border-gold bg-nightcard shadow-[0_0_12px_rgba(242,168,59,0.4)]'
                  : unlocked
                    ? 'border-gold/50 bg-nightcard'
                    : 'border-white/10 bg-nightcard/40 opacity-50'
                }`}
            >
              <p className="font-display text-lg">
                {z.name} {isCurrent && '📍'}
              </p>
              <p className="text-sm text-parchment/60">
                {isCurrent ? 'Unlocked' : unlocked ? 'Completed' : `Unlocks at level ${z.minLevel}`}
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}