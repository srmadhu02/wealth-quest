import { useEffect, useState } from 'react'
import { watchAuthState } from '../lib/userService.js'
import { watchUserGoals, addGoal, addProgressToGoal } from '../lib/goalService.js'
import { awardXP } from '../lib/xpService.js'
import { watchUserTransactions, getMonthlySpending, getMonthlyIncome } from '../lib/transactionService.js'
import { detectInvestmentCategory, getSuggestedInvestment, calcTargetAmount, getCategoryBadge } from '../lib/investmentCategories.js'
import { zones, getZoneForLevel } from '../data/zones.js'
import Celebration from '../components/Celebration.jsx'

export default function GoalTracker() {
  const [authUser, setAuthUser] = useState(null)
  const [goals, setGoals] = useState([])
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [celebration, setCelebration] = useState(null) // { type, message, subMessage }
  const [errorMessage, setErrorMessage] = useState('')
  // Tracks which goal card should flash green at the moment progress is logged.
  const [justFlashedGoalId, setJustFlashedGoalId] = useState(null)

  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [durationValue, setDurationValue] = useState('')
  const [durationUnit, setDurationUnit] = useState('months')

  const [addingGoal, setAddingGoal] = useState(false)

  const [loggingGoalId, setLoggingGoalId] = useState(null)
  const [logAmount, setLogAmount] = useState('')
  const [loggingProgress, setLoggingProgress] = useState(false)

  // Validation / hint states
  const [titleError, setTitleError] = useState('')
  const [titleHint, setTitleHint] = useState('')
  const [amountError, setAmountError] = useState('')
  const [durationError, setDurationError] = useState('')
  const [logAmountError, setLogAmountError] = useState('')

  // Investment configuration states
  const [investOption, setInvestOption] = useState('monthly-1')
  const [investAmount, setInvestAmount] = useState('')
  const [investDuration, setInvestDuration] = useState('12')
  const [investMode, setInvestMode] = useState('monthly') // 'monthly' | 'one-time'

  useEffect(() => {
    const unsubscribe = watchAuthState((user) => {
      setAuthUser(user)
      if (!user) setLoading(false)
    })
    return unsubscribe
  }, [])

  useEffect(() => {
    if (!authUser) return
    const unsubscribe = watchUserGoals(authUser.uid, (data) => {
      setGoals(data)
      setLoading(false)
    })
    return unsubscribe
  }, [authUser])

  useEffect(() => {
    if (!authUser) return
    const unsubscribe = watchUserTransactions(authUser.uid, (data) => {
      setTransactions(data)
    })
    return unsubscribe
  }, [authUser])

  // --- Transaction-derived data ---
  const monthlyIncome = getMonthlyIncome(transactions)
  const monthlySpending = getMonthlySpending(transactions)
  const surplus = monthlyIncome - monthlySpending
  const hasEnoughHistory = transactions.length >= 5 && surplus > 0

  // --- Category detection ---
  const detectedCategory = detectInvestmentCategory(title)
  const suggestion = detectedCategory ? getSuggestedInvestment(surplus, hasEnoughHistory, detectedCategory) : null

  // When category changes, reset the invest option sensibly
  useEffect(() => {
    if (detectedCategory) {
      setInvestMode(detectedCategory.defaultMode)
      if (suggestion) {
        setInvestOption('recommended')
      } else {
        setInvestOption(detectedCategory.defaultMode === 'monthly' ? 'monthly-1' : 'onetime-1')
      }
    }
  }, [detectedCategory?.key, !!suggestion])

  // --- Helpers ---
  const cleanAmountInput = (val) => String(val).replace(/[₹\s,]|(Rs\.?)/gi, '')

  const parseAmount = (val) => {
    const cleaned = cleanAmountInput(val)
    return cleaned === '' ? NaN : Number(cleaned)
  }

  const handleTitleChange = (val) => {
    setTitle(val)

    // 1. Block unsafe intents
    const illegalRegex = /\b(rob|theft|steal|robbery|fraud|violence|illegal|murder|kill|scam|kidnap|heist|hack|blackmail|extort)\b/i
    if (illegalRegex.test(val)) {
      setTitleError("That doesn't look like a valid savings goal — try something like 'Buy a laptop' or 'Emergency fund'.")
    } else {
      setTitleError('')
    }

    // 2. Scan for currency amounts in title
    const hasAmountInTitle = /(?:₹|Rs\.?)\s*(\d+(?:,\d+)*)|(\d+(?:,\d+)*)\s*(?:₹|Rs\.?)/i.test(val)
    if (hasAmountInTitle) {
      setTitleHint("Hint: It looks like you included an amount in the title. Try moving it to the amount fields below!")
    } else {
      setTitleHint('')
    }
  }

  const handleTargetAmountChange = (val) => {
    setTargetAmount(val)

    if (!val) {
      setAmountError('Target amount is required.')
      return
    }

    const cleaned = cleanAmountInput(val)
    const num = Number(cleaned)

    if (isNaN(num)) {
      setAmountError('Please enter a valid numeric amount.')
    } else if (num <= 0) {
      setAmountError('Amount must be greater than zero.')
    } else if (num <= 100) {
      setAmountError('Target amount looks too small (did you mean to enter a duration, e.g. 2 months?).')
    } else {
      setAmountError('')
    }
  }

  const handleDurationChange = (val) => {
    setDurationValue(val)
    if (/[₹,]|(Rs)/i.test(val)) {
      setDurationError('Duration field cannot contain currency symbols or commas.')
    } else {
      setDurationError('')
    }
  }

  const handleLogAmountChange = (val) => {
    setLogAmount(val)

    if (!val) {
      setLogAmountError('Log amount is required.')
      return
    }

    const cleaned = cleanAmountInput(val)
    const num = Number(cleaned)

    if (isNaN(num)) {
      setLogAmountError('Please enter a valid numeric amount.')
    } else if (num <= 0) {
      setLogAmountError('Amount must be greater than zero.')
    } else {
      setLogAmountError('')
    }
  }

  // --- Form validity ---
  const isFormValid = (() => {
    if (!title || titleError) return false
    if (detectedCategory) {
      if (investOption === 'custom') {
        const amt = parseAmount(investAmount)
        const dur = Number(investDuration)
        if (isNaN(amt) || amt <= 0 || isNaN(dur) || dur <= 0) return false
        if (/[₹,]|(Rs)/i.test(investDuration)) return false
      }
      return true
    } else {
      const amt = parseAmount(targetAmount)
      const dur = Number(durationValue)
      if (isNaN(amt) || amt <= 100 || isNaN(dur) || dur <= 0) return false
      if (amountError || durationError) return false
      return true
    }
  })()

  // --- Submit ---
  async function handleAddGoal(e) {
    e.preventDefault()
    if (!isFormValid || addingGoal) return
    setAddingGoal(true)
    setErrorMessage('')

    try {
      let tAmt = 0
      let dVal = null
      let dUnit = 'months'
      let invType = detectedCategory ? detectedCategory.key : null

      if (detectedCategory) {
        if (investOption === 'recommended' && suggestion) {
          tAmt = calcTargetAmount(suggestion.amount, suggestion.duration, suggestion.mode)
          dVal = suggestion.duration
        } else if (investOption === 'custom') {
          const customAmt = parseAmount(investAmount)
          const customDur = Number(investDuration)
          tAmt = calcTargetAmount(customAmt, customDur, investMode)
          dVal = customDur
        } else {
          // preset
          const presetsList = investMode === 'monthly' ? detectedCategory.monthlyPresets : detectedCategory.onetimePresets
          const preset = presetsList.find((p) => p.id === investOption)
          if (preset) {
            tAmt = calcTargetAmount(preset.amount, preset.duration, preset.mode)
            dVal = preset.duration
          }
        }
      } else {
        tAmt = parseAmount(targetAmount)
        dVal = Number(durationValue)
        dUnit = durationUnit
      }

      await addGoal(authUser.uid, {
        title,
        targetAmount: tAmt,
        durationValue: dVal,
        durationUnit: dUnit,
        investmentType: invType,
      })

      // Reset form
      setTitle('')
      setTargetAmount('')
      setDurationValue('')
      setDurationUnit('months')
      setInvestAmount('')
      setInvestDuration('12')
      setInvestMode('monthly')
      setInvestOption('monthly-1')
      setShowForm(false)
      setTitleHint('')
      setTitleError('')
      setAmountError('')
      setDurationError('')
    } catch (err) {
      console.error('Add goal error:', err)
      setErrorMessage("Couldn't save that goal — check your connection and try again.")
    } finally {
      setAddingGoal(false)
    }
  }

  // --- Log progress ---
  async function handleLogProgress(e, goalId) {
    e.preventDefault()
    const parsedLogAmt = parseAmount(logAmount)

    if (isNaN(parsedLogAmt) || parsedLogAmt <= 0) {
      setLogAmountError('Please enter a valid amount greater than zero.')
      return
    }

    if (loggingProgress) return
    setLoggingProgress(true)
    setErrorMessage('')
    setLogAmountError('')

    try {
      const goal = goals.find((g) => g.id === goalId)
      const newAmount = (goal?.currentAmount ?? 0) + parsedLogAmt
      const goalJustCompleted = goal && newAmount >= goal.targetAmount && goal.currentAmount < goal.targetAmount

      await addProgressToGoal(goalId, parsedLogAmt)

      // Flash the source card green immediately so there's a visual cue at
      // the action site, simultaneous with whatever toast appears.
      setJustFlashedGoalId(goalId)
      setTimeout(() => setJustFlashedGoalId(null), 1000)

      const xpEarned = Math.max(1, Math.floor(parsedLogAmt / 100))

      if (goalJustCompleted) {
        setCelebration({
          type: 'goal-complete',
          message: 'Quest Complete!',
          subMessage: `"${goal.title}" achieved — you're unstoppable, adventurer!`,
          xp: xpEarned,
        })
      }

      const result = await awardXP(authUser.uid, xpEarned)

      if (result.leveledUp && !goalJustCompleted) {
        const oldZone = getZoneForLevel(result.oldLevel)
        const newZone = getZoneForLevel(result.level)
        if (newZone.name !== oldZone.name) {
          setCelebration({
            type: 'zone-unlock',
            message: newZone.name,
            subMessage: { icon: newZone.icon, description: newZone.description },
            xp: xpEarned,
          })
        } else {
          setCelebration({
            type: 'level-up',
            message: `Level ${result.level} reached!`,
            subMessage: 'Keep adventuring — the next zone awaits!',
            xp: xpEarned,
          })
        }
      } else if (!result.leveledUp && !goalJustCompleted) {
        // No level-up and no goal completion: show a lightweight +XP toast
        setCelebration({
          type: 'xp-only',
          message: 'Progress logged!',
          xp: xpEarned,
        })
      }

      setLogAmount('')
      setLoggingGoalId(null)
    } catch (err) {
      console.error('Log progress error:', err)
      setErrorMessage("Couldn't save your progress — check your connection and try again.")
    } finally {
      setLoggingProgress(false)
    }
  }

  // --- Duration display ---
  function getDurationLeft(g) {
    if (!g.durationValue || !g.durationUnit) return ''
    const createdDate = g.createdAt?.toDate ? g.createdAt.toDate() : new Date()
    const durationMs = {
      days: 24 * 60 * 60 * 1000,
      weeks: 7 * 24 * 60 * 60 * 1000,
      months: 30 * 24 * 60 * 60 * 1000,
      years: 365 * 24 * 60 * 60 * 1000,
    }[g.durationUnit] * g.durationValue

    const targetDate = new Date(createdDate.getTime() + durationMs)
    const now = new Date()
    const diffMs = targetDate - now
    if (diffMs <= 0) return 'Passed target'

    const diffDays = Math.ceil(diffMs / (24 * 60 * 60 * 1000))
    if (g.durationUnit === 'days') return `${diffDays}d left`
    if (g.durationUnit === 'weeks') {
      const diffWeeks = Math.ceil(diffDays / 7)
      return `${diffWeeks} ${diffWeeks === 1 ? 'week' : 'weeks'} left`
    }
    if (g.durationUnit === 'months') {
      const diffMonths = Math.ceil(diffDays / 30)
      return `${diffMonths} ${diffMonths === 1 ? 'month' : 'months'} left`
    }
    if (g.durationUnit === 'years') {
      const diffYears = Math.ceil(diffDays / 365)
      return `${diffYears} ${diffYears === 1 ? 'year' : 'years'} left`
    }
    return `${diffDays}d left`
  }

  // --- Render ---
  if (loading) return <p className="text-parchment/60">Loading your goals…</p>
  if (!authUser) return <p className="text-parchment/60">Start your quest first to set goals.</p>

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
        <h1 className="font-display text-2xl text-gold">Your goals</h1>
        <button
          onClick={() => {
            setShowForm((s) => !s)
            setTitle('')
            setTargetAmount('')
            setDurationValue('')
            setDurationUnit('months')
            setInvestAmount('')
            setInvestDuration('12')
            setInvestMode('monthly')
            setInvestOption('monthly-1')
            setTitleError('')
            setTitleHint('')
            setAmountError('')
            setDurationError('')
          }}
          className="text-sm bg-gold text-night font-display px-4 py-2 rounded-lg transition-all duration-150 hover:brightness-110 active:scale-95"
        >
          {showForm ? 'Cancel' : '+ New goal'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAddGoal} className="quest-scroll p-5 flex flex-col gap-3 max-w-md">
          {/* Title */}
          <div>
            <label className="block text-xs font-bold uppercase text-parchment/60 mb-1">Goal Title</label>
            <input
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="Goal title, e.g. Buy a laptop"
              className="w-full rounded-lg border border-night/20 px-3 py-2 bg-night/50 text-parchment placeholder-parchment/40 transition-colors focus:border-growth focus:outline-none"
              required
            />
            {titleError && <p className="text-xs text-alert mt-1 font-semibold">{titleError}</p>}
            {titleHint && <p className="text-xs text-amber-600 mt-1 font-semibold">{titleHint}</p>}
          </div>

          {/* Investment category detected */}
          {detectedCategory ? (
            <div className="bg-night/20 p-3 rounded-lg border border-night/40 space-y-3">
              <p className="text-xs font-bold text-growth uppercase">
                {detectedCategory.emoji} {detectedCategory.label} Goal Detected
              </p>

              {/* Mode toggle */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setInvestMode('monthly')
                    if (investOption !== 'custom' && investOption !== 'recommended') setInvestOption('monthly-1')
                  }}
                  className={`text-xs px-3 py-1 rounded-full font-semibold transition-all ${investMode === 'monthly' ? 'bg-growth text-white' : 'bg-night/30 text-parchment/60'}`}
                >
                  Monthly / Recurring
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInvestMode('one-time')
                    if (investOption !== 'custom' && investOption !== 'recommended') setInvestOption('onetime-1')
                  }}
                  className={`text-xs px-3 py-1 rounded-full font-semibold transition-all ${investMode === 'one-time' ? 'bg-growth text-white' : 'bg-night/30 text-parchment/60'}`}
                >
                  One-time / Lump Sum
                </button>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-parchment/70">Select Plan:</label>

                {/* Data-driven recommendation */}
                {suggestion && (
                  <label className="flex items-center gap-2 text-sm bg-night/50 p-2 rounded border border-growth/50 cursor-pointer text-parchment">
                    <input
                      type="radio"
                      name="investOption"
                      checked={investOption === 'recommended'}
                      onChange={() => setInvestOption('recommended')}
                    />
                    <span>
                      <strong>Recommended:</strong>{' '}
                      {suggestion.mode === 'monthly'
                        ? `₹${suggestion.amount.toLocaleString('en-IN')}/mo for ${suggestion.duration} mos`
                        : `₹${suggestion.amount.toLocaleString('en-IN')} one-time for ${suggestion.duration} mos`}
                    </span>
                  </label>
                )}

                {/* Category-specific presets */}
                {(investMode === 'monthly' ? detectedCategory.monthlyPresets : detectedCategory.onetimePresets).map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-sm bg-night/50 p-2 rounded border border-night/20 cursor-pointer text-parchment/90">
                    <input
                      type="radio"
                      name="investOption"
                      checked={investOption === p.id}
                      onChange={() => setInvestOption(p.id)}
                    />
                    <span>{p.label}</span>
                  </label>
                ))}

                {/* Custom */}
                <label className="flex items-center gap-2 text-sm bg-night/50 p-2 rounded border border-night/20 cursor-pointer text-parchment/90">
                    <input
                    type="radio"
                    name="investOption"
                    checked={investOption === 'custom'}
                    onChange={() => setInvestOption('custom')}
                  />
                  <span>Custom Plan</span>
                </label>
              </div>

              {investOption === 'custom' && (
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div>
                    <label className="block text-xs font-semibold text-parchment/70 mb-1">
                      {investMode === 'monthly' ? 'Monthly Amount (₹)' : 'Lump Sum Amount (₹)'}
                    </label>
                    <input
                      value={investAmount}
                      onChange={(e) => setInvestAmount(e.target.value)}
                      placeholder="e.g. 5000"
                      className="w-full rounded-lg border border-night/20 px-3 py-1.5 bg-night/50 text-sm text-parchment placeholder-parchment/40 focus:border-growth focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-parchment/70 mb-1">Duration (months)</label>
                    <input
                      type="number"
                      value={investDuration}
                      onChange={(e) => setInvestDuration(e.target.value)}
                      placeholder="e.g. 12"
                      className="w-full rounded-lg border border-night/20 px-3 py-1.5 bg-night/50 text-sm text-parchment placeholder-parchment/40 focus:border-growth focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Plain savings goal */
            <>
              <div>
                <label className="block text-xs font-bold uppercase text-parchment/60 mb-1">Target Amount (₹)</label>
                <input
                  value={targetAmount}
                  onChange={(e) => handleTargetAmountChange(e.target.value)}
                  placeholder="Target amount (₹)"
                  className="w-full rounded-lg border border-night/20 px-3 py-2 bg-night/50 text-parchment placeholder-parchment/40 transition-colors focus:border-growth focus:outline-none"
                />
                {amountError && <p className="text-xs text-alert mt-1 font-semibold">{amountError}</p>}
              </div>

              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-bold uppercase text-parchment/60 mb-1">Duration</label>
                  <input
                    value={durationValue}
                    onChange={(e) => handleDurationChange(e.target.value)}
                    placeholder="e.g. 3"
                    className="w-full rounded-lg border border-night/20 px-3 py-2 bg-night/50 text-parchment placeholder-parchment/40 transition-colors focus:border-growth focus:outline-none"
                  />
                  {durationError && <p className="text-xs text-alert mt-1 font-semibold">{durationError}</p>}
                </div>
                <div className="w-1/3">
                  <label className="block text-xs font-bold uppercase text-parchment/60 mb-1">Unit</label>
                  <select
                    value={durationUnit}
                    onChange={(e) => setDurationUnit(e.target.value)}
                    className="w-full rounded-lg border border-night/20 px-3 py-2 bg-night/50 text-parchment transition-colors focus:border-growth focus:outline-none"
                  >
                    <option value="days">Days</option>
                    <option value="weeks">Weeks</option>
                    <option value="months">Months</option>
                    <option value="years">Years</option>
                  </select>
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={!isFormValid || addingGoal}
            className="bg-growth text-white font-display py-2 rounded-lg transition-all duration-150 hover:brightness-110 active:scale-95 disabled:opacity-50 disabled:active:scale-100"
          >
            {addingGoal ? 'Saving…' : 'Create goal'}
          </button>
        </form>
      )}

      {goals.length === 0 && !showForm && (
        <p className="text-parchment/60">No goals yet — add your first one above.</p>
      )}

      {/* Goal cards */}
      <div className="space-y-6">
        {goals.map((g) => {
          const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0
          const remaining = Math.max(0, g.targetAmount - g.currentAmount)
          const badge = getCategoryBadge(g.investmentType)
          const isCompleted = g.currentAmount >= g.targetAmount
          
          return (
            <div
              key={g.id}
              className={`quest-scroll p-6 sm:p-8 flex flex-col gap-6 relative overflow-hidden ${
                isCompleted ? 'border-2 border-gold bg-gold/5 shadow-[0_0_20px_rgba(242,168,59,0.15)]' : ''
              } ${
                justFlashedGoalId === g.id ? 'animate-card-flash' : ''
              }`}
            >
              {isCompleted && (
                <div className="absolute top-0 right-0 p-4 opacity-50 hidden sm:block">
                  <span className="text-6xl" title="Quest Completed">🏆</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-center gap-4 z-10">
                  <div className={`w-16 h-16 shrink-0 rounded-full flex items-center justify-center text-4xl shadow-inner border border-night/10 ${isCompleted ? 'bg-gold/20' : 'bg-nightcard/10'}`}>
                    {badge ? badge.emoji : '🎯'}
                  </div>
                  <div className="pr-12 sm:pr-0">
                    <h3 className="font-display text-2xl text-gold leading-tight">{g.title}</h3>
                    <div className="flex items-center gap-3 mt-1">
                      {badge && (
                        <span className="text-xs font-bold uppercase tracking-wider text-parchment/60">
                          {badge.label}
                        </span>
                      )}
                      {badge && g.durationValue && <span className="text-parchment/30">•</span>}
                      {g.durationValue && (
                        <span className="text-sm text-parchment/70">
                          Target: {getDurationLeft(g)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                
                {loggingGoalId !== g.id && (
                  <button
                    onClick={() => setLoggingGoalId(g.id)}
                    className="text-sm bg-night/50 border border-night/20 hover:bg-night/30 text-parchment font-medium px-4 py-2 rounded-lg transition-colors"
                  >
                    Log progress
                  </button>
                )}
              </div>

              <div>
                <div className="flex flex-wrap justify-between items-end mb-3 gap-4">
                  <div>
                    <p className="text-sm text-parchment/60 mb-0.5">Current savings</p>
                    <p className="font-display text-3xl text-growth">
                      ₹{g.currentAmount.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-parchment/60 mb-0.5">Target amount</p>
                    <p className="font-display text-xl text-parchment/80">
                      ₹{g.targetAmount.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>

                <div className="h-4 sm:h-5 rounded-full bg-white/10 overflow-hidden relative shadow-inner">
                  <div
                    className="h-full rounded-full bg-growth transition-all duration-1000 ease-out relative overflow-hidden"
                    style={{ width: `${pct}%` }}
                  >
                    <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer" />
                  </div>
                  {[25, 50, 75].map(tick => (
                    <div 
                      key={tick} 
                      className={`absolute top-0 bottom-0 w-[2px] z-10 transition-colors ${
                        pct >= tick ? 'bg-gold/90 shadow-[0_0_4px_rgba(242,168,59,0.5)]' : 'bg-parchment/40'
                      }`} 
                      style={{ left: `${tick}%` }} 
                    />
                  ))}
                  <div 
                    className={`absolute top-1/2 -translate-y-1/2 -ml-3 z-10 text-[10px] transition-all duration-500 ${
                      pct >= 100 ? 'scale-125 drop-shadow-[0_0_4px_rgba(242,168,59,0.8)]' : 'opacity-60 grayscale'
                    }`} 
                    style={{ left: '98%' }}
                  >
                    🏁
                  </div>
                </div>

                <div className="flex justify-between items-center mt-3">
                  <span className="font-bold text-growth">{pct}% Completed</span>
                  <span className="text-sm font-medium text-parchment/50">
                    ₹{remaining.toLocaleString('en-IN')} remaining
                  </span>
                </div>
              </div>

              {loggingGoalId === g.id && (
                <form
                  onSubmit={(e) => handleLogProgress(e, g.id)}
                  className="mt-2 pt-5 border-t border-night/40 flex flex-wrap items-center gap-3 animate-fade-in"
                >
                  <span className="text-sm font-medium text-parchment/80 whitespace-nowrap">Log amount:</span>
                  <input
                    value={logAmount}
                    onChange={(e) => handleLogAmountChange(e.target.value)}
                    placeholder="₹ 0"
                    className="w-32 rounded-lg border border-night/20 px-3 py-2 bg-night/50 text-parchment placeholder-parchment/40 transition-colors focus:border-growth focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={loggingProgress || !!logAmountError || !logAmount}
                    className="bg-growth text-white px-5 py-2 rounded-lg transition-all hover:brightness-110 active:scale-95 disabled:opacity-50"
                  >
                    {loggingProgress ? 'Saving…' : 'Add to goal'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLoggingGoalId(null)
                      setLogAmountError('')
                      setLogAmount('')
                    }}
                    className="text-sm text-parchment/50 px-3 py-2 transition-colors hover:text-alert"
                  >
                    Cancel
                  </button>
                  {logAmountError && (
                    <p className="text-xs text-alert font-semibold w-full mt-1">{logAmountError}</p>
                  )}
                </form>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}