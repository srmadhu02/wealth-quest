import { useEffect, useState } from 'react'
import { onSnapshot, doc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { watchAuthState } from '../lib/userService.js'
import { watchUserGoals } from '../lib/goalService.js'
import { watchUserTransactions, getMonthlySpending, getMonthlyIncome, getSpendingByCategory } from '../lib/transactionService.js'
import { watchUserQuests, seedAIQuests, completeQuest, deleteCompletedQuests } from '../lib/questService.js'
import { buildAvatarContext } from '../lib/avatarContext.js'
import { awardXP } from '../lib/xpService.js'
import { getZoneForLevel } from '../data/zones.js'
import { detectInvestmentCategory } from '../lib/investmentCategories.js'
import Celebration from '../components/Celebration.jsx'

export default function QuestBoard() {
  const [authUser, setAuthUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [goals, setGoals] = useState([])
  const [transactions, setTransactions] = useState([])
  const [quests, setQuests] = useState([])
  const [loading, setLoading] = useState(true)
  const [seeding, setSeeding] = useState(false)
  const [celebration, setCelebration] = useState(null) // { type, message, subMessage }
  const [errorMessage, setErrorMessage] = useState('')
  const [completingId, setCompletingId] = useState(null)
  // Tracks which card should show the green flash ring at the moment of completion.
  const [justCompletedId, setJustCompletedId] = useState(null)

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
    })
    return unsubscribe
  }, [authUser])

  useEffect(() => {
    if (!authUser) return
    return watchUserGoals(authUser.uid, setGoals)
  }, [authUser])

  useEffect(() => {
    if (!authUser) return
    return watchUserTransactions(authUser.uid, setTransactions)
  }, [authUser])

  useEffect(() => {
    if (!authUser) return
    const unsubscribe = watchUserQuests(authUser.uid, (data) => {
      setQuests(data)
      setLoading(false)
    })
    return unsubscribe
  }, [authUser])

  async function handleSeedQuests() {
    setSeeding(true)
    setErrorMessage('')

    try {
      if (quests.length > 0) {
        await deleteCompletedQuests(authUser.uid)
      }

      const context = profile
        ? buildAvatarContext({
          profile,
          goals,
          monthlySpend: getMonthlySpending(transactions),
          monthlyIncome: getMonthlyIncome(transactions),
          topCategories: getSpendingByCategory(transactions),
        })
        : ''

      await seedAIQuests(authUser.uid, context)
    } catch (err) {
      console.error('Seed quests error:', err)
      setErrorMessage("Couldn't set up your quests — check your connection and try again.")
    } finally {
      setSeeding(false)
    }
  }

  async function handleComplete(quest) {
    // Guard per-quest, not globally — prevents one completing quest from
    // blocking clicks on all other quest cards.
    if (completingId === quest.id) return
    setCompletingId(quest.id)
    setErrorMessage('')

    try {
      await completeQuest(quest.id)
      const result = await awardXP(authUser.uid, quest.xpReward)

      // Flash the source card green immediately, clear after the animation ends.
      setJustCompletedId(quest.id)
      setTimeout(() => setJustCompletedId(null), 1000)

      if (result.leveledUp) {
        const oldZone = getZoneForLevel(result.oldLevel)
        const newZone = getZoneForLevel(result.level)
        if (newZone.name !== oldZone.name) {
          setCelebration({
            type: 'zone-unlock',
            message: newZone.name,
            subMessage: { icon: newZone.icon, description: newZone.description },
            xp: quest.xpReward,
          })
        } else {
          setCelebration({
            type: 'level-up',
            message: `Level ${result.level} reached!`,
            subMessage: 'Keep adventuring — the next zone awaits!',
            xp: quest.xpReward,
          })
        }
      } else {
        // No level-up: show a lightweight +XP toast so the user always sees feedback
        setCelebration({
          type: 'xp-only',
          message: 'Quest complete!',
          xp: quest.xpReward,
        })
      }
    } catch (err) {
      console.error('Complete quest error:', err)
      setErrorMessage("Couldn't complete that quest — check your connection and try again.")
    } finally {
      setCompletingId(null)
    }
  }

  if (loading) return <p className="text-parchment/60">Loading your quests…</p>
  if (!authUser) return <p className="text-parchment/60">Start your quest first to see quests.</p>

  const activeQuests = quests.filter((q) => q.status === 'active')
  const allCompleted = quests.length > 0 && activeQuests.length === 0

  return (
    <div className="space-y-6">
      {celebration && (
        <Celebration
          type={celebration.type}
          message={celebration.message}
          subMessage={celebration.subMessage}
          xp={celebration.xp}
          onDismiss={() => setCelebration(null)}
        />
      )}

      {errorMessage && (
        <div className="bg-alert/20 border border-alert/40 text-alert text-sm rounded-lg p-3">
          {errorMessage}
        </div>
      )}

      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl text-gold">Quest board</h1>
        {activeQuests.length === 0 && (
          <button
            onClick={handleSeedQuests}
            disabled={seeding}
            className="text-sm bg-gold text-night font-display px-4 py-2 rounded-lg disabled:opacity-50 transition-all duration-150 hover:brightness-110 active:scale-95 disabled:active:scale-100"
          >
            {seeding ? 'Your guide is thinking…' : allCompleted ? 'Generate new quests' : 'Generate my quests'}
          </button>
        )}
      </div>

      {quests.length === 0 && (
        <p className="text-parchment/60 text-sm">
          No quests yet — click "Generate my quests" and your guide will suggest challenges based on
          your real spending and goals.
        </p>
      )}

      {allCompleted && (
        <p className="text-parchment/60 text-sm">
          You've completed all your quests! Click "Generate new quests" for a fresh set based on your
          latest progress.
        </p>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        {quests.map((q) => {
          const category = detectInvestmentCategory(q.title + ' ' + q.description)
          const tierClass = q.xpReward >= 100 ? 'border-2 border-gold shadow-[0_0_10px_rgba(242,168,59,0.25)]' 
                          : q.xpReward >= 50 ? 'border-2 border-parchment/60' 
                          : 'border-2 border-parchment/20'

          return (
          <div
            key={q.id}
            // animate-card-flash applies a brief green glow ring at the moment
            // the quest is completed — visual cue at the source of the action.
            className={`quest-scroll p-5 flex flex-col gap-2 transition-transform hover:-translate-y-0.5 ${tierClass} ${
              justCompletedId === q.id ? 'animate-card-flash' : ''
            }`}
          >
            <div className="flex justify-between items-start gap-2">
              <p className="font-display text-lg text-gold font-bold leading-tight">{q.title}</p>
              {category && <span className="text-2xl bg-night/20 rounded-full w-10 h-10 flex items-center justify-center border border-night/40 shadow-sm shrink-0" title={category.label}>{category.emoji}</span>}
            </div>
            <p className="text-sm text-parchment/80 leading-relaxed">{q.description}</p>
            <p className="text-sm font-bold text-growth">+{q.xpReward} XP</p>

            <div className="flex items-center justify-between mt-1">
              <span
                className={`text-xs font-bold uppercase w-fit px-2 py-1 rounded flex items-center gap-1 shadow-inner ${
                  q.status === 'completed' ? 'bg-growth/20 text-growth border border-growth/30' : 'bg-alert/10 text-alert border border-alert/20'
                }`}
              >
                {q.status === 'completed' ? '✅' : '⏳'} {q.status}
              </span>

              {q.status === 'active' && (
                <button
                  onClick={() => handleComplete(q)}
                  disabled={completingId === q.id}
                  className="text-xs bg-growth text-white font-display px-3 py-1 rounded-lg transition-all duration-150 hover:brightness-110 active:scale-95 disabled:opacity-50 disabled:active:scale-100"
                >
                  {completingId === q.id ? 'Completing…' : 'Mark complete'}
                </button>
              )}
            </div>
          </div>
        )})}
      </div>
    </div>
  )
}