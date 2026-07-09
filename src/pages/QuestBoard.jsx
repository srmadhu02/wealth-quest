import { useEffect, useState } from 'react'
import { onSnapshot, doc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { watchAuthState } from '../lib/userService.js'
import { watchUserGoals } from '../lib/goalService.js'
import { watchUserTransactions, getMonthlySpending, getMonthlyIncome, getSpendingByCategory } from '../lib/transactionService.js'
import { watchUserQuests, seedAIQuests, completeQuest, deleteCompletedQuests } from '../lib/questService.js'
import { buildAvatarContext } from '../lib/avatarContext.js'
import { awardXP } from '../lib/xpService.js'

export default function QuestBoard() {
  const [authUser, setAuthUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [goals, setGoals] = useState([])
  const [transactions, setTransactions] = useState([])
  const [quests, setQuests] = useState([])
  const [loading, setLoading] = useState(true)
  const [seeding, setSeeding] = useState(false)
  const [levelUpMessage, setLevelUpMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [completingId, setCompletingId] = useState(null)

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
    if (completingId) return
    setCompletingId(quest.id)
    setErrorMessage('')

    try {
      await completeQuest(quest.id)
      const result = await awardXP(authUser.uid, quest.xpReward)

      if (result.leveledUp) {
        setLevelUpMessage(`Level up! You reached Level ${result.level} 🎉`)
        setTimeout(() => setLevelUpMessage(''), 4000)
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
      {levelUpMessage && (
        <div className="quest-scroll p-4 text-center font-display text-lg animate-pulse">
          {levelUpMessage}
        </div>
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

      <div className="grid gap-4 sm:grid-cols-2">
        {quests.map((q) => (
          <div key={q.id} className="quest-scroll p-5 flex flex-col gap-2 transition-transform hover:-translate-y-0.5">
            <p className="font-display text-lg">{q.title}</p>
            <p className="text-sm text-night/70">{q.description}</p>
            <p className="text-sm text-night/60">+{q.xpReward} XP</p>

            <div className="flex items-center justify-between mt-1">
              <span
                className={`text-xs font-bold uppercase w-fit px-2 py-1 rounded ${q.status === 'completed' ? 'bg-growth/20 text-growth' : 'bg-alert/20 text-alert'
                  }`}
              >
                {q.status}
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
        ))}
      </div>
    </div>
  )
}