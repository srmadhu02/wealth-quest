import { useEffect, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { onSnapshot, doc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { watchAuthState } from '../lib/userService.js'
import { watchUserGoals } from '../lib/goalService.js'
import { watchUserQuests } from '../lib/questService.js'
import { updateDailyStreak } from '../lib/streakService.js'
import { getOrGenerateInsight } from '../lib/insightService.js'
import { getOrGenerateMoodMessage } from '../lib/moodService.js'
import { buildAvatarContext } from '../lib/avatarContext.js'
import {
  importMockTransactionsForUser,
  watchUserTransactions,
  getMonthlySpending,
  getMonthlyIncome,
  getSpendingByCategory,
} from '../lib/transactionService.js'
import { getAvatarMood } from '../lib/avatarMood.js'
import { getZoneForLevel } from '../data/zones.js'
import XPBar from '../components/XPBar.jsx'

function getCategoryIcon(category) {
  const c = category.toLowerCase()
  if (c.includes('food') || c.includes('restaurant') || c.includes('dining') || c.includes('groc')) return '🍲'
  if (c.includes('transport') || c.includes('gas') || c.includes('fuel') || c.includes('taxi') || c.includes('auto') || c.includes('travel')) return '🚌'
  if (c.includes('shop') || c.includes('cloth') || c.includes('amazon') || c.includes('flipkart')) return '🛍️'
  if (c.includes('rent') || c.includes('house') || c.includes('home') || c.includes('utilit')) return '🏠'
  if (c.includes('health') || c.includes('medic') || c.includes('doctor') || c.includes('pharm')) return '🏥'
  if (c.includes('entertain') || c.includes('movie') || c.includes('game') || c.includes('ott')) return '🍿'
  if (c.includes('salary') || c.includes('income')) return '💰'
  return '💸'
}

export default function Dashboard() {
  const [authUser, setAuthUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [goals, setGoals] = useState([])
  const [quests, setQuests] = useState([])
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [importing, setImporting] = useState(false)
  const [insight, setInsight] = useState('')
  const [insightLoading, setInsightLoading] = useState(false)
  const [moodMessage, setMoodMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const insightFetched = useRef(false)
  const moodFetched = useRef(false)

  useEffect(() => {
    const unsubscribe = watchAuthState((user) => {
      setAuthUser(user)
      if (!user) setLoading(false)
    })
    return unsubscribe
  }, [])

  useEffect(() => {
    if (!authUser) return
    const unsubscribe = onSnapshot(
      doc(db, 'users', authUser.uid),
      (snap) => {
        setProfile(snap.exists() ? snap.data() : null)
        setLoading(false)
      },
      (err) => {
        console.error('Profile listener error:', err)
        setErrorMessage("Couldn't load your profile — check your connection and refresh.")
        setLoading(false)
      }
    )
    return unsubscribe
  }, [authUser])

  useEffect(() => {
    if (!authUser) return
    const unsubscribe = watchUserGoals(authUser.uid, setGoals, (err) => {
      setErrorMessage("Couldn't load your goals — check your connection and refresh.")
    })
    return unsubscribe
  }, [authUser])

  useEffect(() => {
    if (!authUser) return
    const unsubscribe = watchUserQuests(authUser.uid, setQuests, (err) => {
      setErrorMessage("Couldn't load your quests — check your connection and refresh.")
    })
    return unsubscribe
  }, [authUser])

  useEffect(() => {
    if (!authUser) return
    updateDailyStreak(authUser.uid).catch((err) => console.error('Streak update error:', err))
  }, [authUser])

  useEffect(() => {
    if (!authUser) return
    const unsubscribe = watchUserTransactions(authUser.uid, setTransactions, (err) => {
      setErrorMessage("Couldn't load your transactions — check your connection and refresh.")
    })
    return unsubscribe
  }, [authUser])

  async function handleImportTransactions() {
    setImporting(true)
    setErrorMessage('')
    try {
      await importMockTransactionsForUser(authUser.uid)
    } catch (err) {
      console.error('Import transactions error:', err)
      setErrorMessage("Couldn't import transactions — check your connection and try again.")
    } finally {
      setImporting(false)
    }
  }

  useEffect(() => {
    if (!authUser || !profile || insightFetched.current) return
    insightFetched.current = true
    setInsightLoading(true)

    const context = buildAvatarContext({
      profile,
      goals,
      monthlySpend: getMonthlySpending(transactions),
      monthlyIncome: getMonthlyIncome(transactions),
      topCategories: getSpendingByCategory(transactions),
    })

    getOrGenerateInsight(authUser.uid, context)
      .then(setInsight)
      .catch((err) => console.error('Insight generation error:', err))
      .finally(() => setInsightLoading(false))
  }, [authUser, profile, goals, transactions])

  useEffect(() => {
    if (!authUser || !profile || moodFetched.current) return
    moodFetched.current = true

    const spendRatioForMood =
      getMonthlyIncome(transactions) > 0
        ? getMonthlySpending(transactions) / getMonthlyIncome(transactions)
        : null
    const currentMood = getAvatarMood({ streak: profile.streak, spendRatio: spendRatioForMood })

    const context = buildAvatarContext({
      profile,
      goals,
      monthlySpend: getMonthlySpending(transactions),
      monthlyIncome: getMonthlyIncome(transactions),
      topCategories: getSpendingByCategory(transactions),
    })

    getOrGenerateMoodMessage(authUser.uid, context, currentMood.label)
      .then(setMoodMessage)
      .catch((err) => console.error('Mood message generation error:', err))
  }, [authUser, profile, goals, transactions])

  if (loading) {
    return <p className="text-parchment/60">Loading your quest…</p>
  }

  if (!authUser || !profile) {
    return (
      <div className="text-center py-20">
        <p className="text-parchment/70 mb-4">You haven't started your quest yet.</p>
        <Link to="/" className="text-gold underline font-display">
          Go to onboarding
        </Link>
      </div>
    )
  }

  const monthlySpend = getMonthlySpending(transactions)
  const monthlyIncome = getMonthlyIncome(transactions)
  const spendRatio = monthlyIncome > 0 ? monthlySpend / monthlyIncome : null
  const mood = getAvatarMood({ streak: profile.streak, spendRatio })

  return (
    <div className="space-y-8">
      {errorMessage && (
        <div className="bg-alert/20 border border-alert/40 text-alert text-sm rounded-lg p-3">
          {errorMessage}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <div className="flex items-center gap-4 sm:contents">
          <div className="relative shrink-0">
            <div className="w-20 h-20 rounded-full border-2 border-gold bg-nightcard shadow-[0_0_15px_rgba(242,168,59,0.3)] flex items-center justify-center text-5xl">
              {profile.avatar}
            </div>
            <span className="absolute -bottom-1 -right-1 text-2xl drop-shadow-md">{mood.emoji}</span>
          </div>
          <div className="sm:hidden flex items-center gap-1.5">
            <span className="text-xl animate-coin-shine">🪙</span>
            <p className="font-display text-xl text-gold">{profile.coins}</p>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <h1 className="font-display text-2xl text-gold">Welcome back, {profile.name}</h1>
          <p className="text-parchment/70 text-sm mb-3 flex items-center gap-1.5">
            <span 
              className="text-lg transition-all duration-300"
              style={{
                filter: `drop-shadow(0 0 ${Math.min(10, profile.streak / 2)}px rgba(242,168,59,0.8))`,
                transform: `scale(${Math.min(1.3, 1 + profile.streak / 50)})`
              }}
            >
              🔥
            </span>
            <span>{profile.streak}-day streak</span>
          </p>
          <div className="relative inline-block">
            <p className="text-sm bg-nightcard rounded-xl px-4 py-3 text-parchment/90 border border-night/20 shadow-md">
              {moodMessage || mood.fallbackMessage}
            </p>
            <div className="absolute -left-2 top-5 w-4 h-4 bg-nightcard border-l border-t border-night/20 rotate-[-45deg] rounded-tl-sm z-[-1] hidden sm:block" />
            <div className="absolute left-6 -top-2 w-4 h-4 bg-nightcard border-t border-r border-night/20 rotate-[-45deg] rounded-tr-sm z-[-1] sm:hidden" />
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-right shrink-0">
          <p className="font-display text-2xl text-gold">{profile.coins}</p>
          <span className="text-2xl animate-coin-shine">🪙</span>
        </div>
      </div>

      <XPBar xp={profile.xp} xpToNextLevel={profile.xpToNextLevel} level={profile.level} />

      {(insight || insightLoading) && (
        <div className="quest-scroll p-4">
          <p className="text-xs uppercase tracking-wide text-parchment/50 mb-1">Weekly insight</p>
          <p className="text-sm text-parchment/90">
            {insightLoading && !insight ? 'Your guide is reviewing your progress…' : insight}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="quest-scroll p-5">
          <p className="text-sm text-parchment/60">Active goals</p>
          <p className="font-display text-2xl text-gold">{goals.length}</p>
        </div>
        <div className="quest-scroll p-5">
          <p className="text-sm text-parchment/60">Active quests</p>
          <p className="font-display text-2xl text-gold">{quests.filter((q) => q.status === 'active').length}</p>
        </div>
        <div className="quest-scroll p-5">
          <p className="text-sm text-parchment/60">Current zone</p>
          <p className="font-display text-2xl text-gold">{getZoneForLevel(profile.level).name}</p>
        </div>
      </div>

      <div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
          <h2 className="font-display text-xl text-gold">Spending</h2>
          {transactions.length === 0 && (
            <button
              onClick={handleImportTransactions}
              disabled={importing}
              className="text-sm bg-gold text-night font-display px-4 py-2 rounded-lg disabled:opacity-50 transition-all duration-150 hover:brightness-110 active:scale-95 disabled:active:scale-100 self-start sm:self-auto"
            >
              {importing ? 'Importing…' : 'Import mock transactions'}
            </button>
          )}
        </div>

        {transactions.length === 0 ? (
          <p className="text-parchment/60 text-sm">
            No transaction data yet — click "Import mock transactions" to simulate a bank feed for
            your demo.
          </p>
        ) : (
          <>
            <div className="quest-scroll p-5 mb-4">
              <p className="text-sm text-parchment/60">Spent this month</p>
              <p className="font-display text-2xl text-gold">₹{monthlySpend.toLocaleString('en-IN')}</p>
            </div>

            <div className="space-y-3">
              {transactions.slice(0, 8).map((t) => (
                <div
                  key={t.id}
                  className="quest-scroll p-3 flex flex-wrap justify-between items-center gap-x-3 gap-y-1 sm:grid sm:grid-cols-3 text-sm transition-transform hover:-translate-y-0.5"
                >
                  <div className="flex items-center gap-2 text-parchment/90 font-medium">
                    <span className="text-lg">{getCategoryIcon(t.category)}</span>
                    <span>{t.category}</span>
                  </div>
                  <span className="text-parchment/50 sm:text-center order-3 sm:order-none w-full sm:w-auto text-xs sm:text-sm">
                    {t.date}
                  </span>
                  <span
                    className={`sm:text-right ${t.type === 'credit' ? 'text-growth' : 'text-alert'}`}
                  >
                    {t.type === 'credit' ? '+' : '-'}₹{t.amount.toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}