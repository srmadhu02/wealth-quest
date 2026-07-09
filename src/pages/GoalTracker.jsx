import { useEffect, useState } from 'react'
import { watchAuthState } from '../lib/userService.js'
import { watchUserGoals, addGoal, addProgressToGoal } from '../lib/goalService.js'
import { awardXP } from '../lib/xpService.js'
import { watchUserTransactions, getMonthlySpending, getMonthlyIncome } from '../lib/transactionService.js'
import { detectInvestmentCategory, getSuggestedInvestment, calcTargetAmount, getCategoryBadge } from '../lib/investmentCategories.js'

export default function GoalTracker() {
  const [authUser, setAuthUser] = useState(null)
  const [goals, setGoals] = useState([])
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [levelUpMessage, setLevelUpMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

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
      await addProgressToGoal(goalId, parsedLogAmt)

      const xpEarned = Math.max(1, Math.floor(parsedLogAmt / 100))
      const result = await awardXP(authUser.uid, xpEarned)

      if (result.leveledUp) {
        setLevelUpMessage(`Level up! You reached Level ${result.level} 🎉 (+${xpEarned} XP)`)
        setTimeout(() => setLevelUpMessage(''), 4000)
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
            <label className="block text-xs font-bold uppercase text-night/60 mb-1">Goal Title</label>
            <input
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="Goal title, e.g. Buy a laptop"
              className="w-full rounded-lg border border-night/20 px-3 py-2 bg-white/60 transition-colors focus:border-growth focus:outline-none"
              required
            />
            {titleError && <p className="text-xs text-alert mt-1 font-semibold">{titleError}</p>}
            {titleHint && <p className="text-xs text-amber-600 mt-1 font-semibold">{titleHint}</p>}
          </div>

          {/* Investment category detected */}
          {detectedCategory ? (
            <div className="bg-night/5 p-3 rounded-lg border border-night/10 space-y-3">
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
                  className={`text-xs px-3 py-1 rounded-full font-semibold transition-all ${investMode === 'monthly' ? 'bg-growth text-white' : 'bg-night/10 text-night/60'}`}
                >
                  Monthly / Recurring
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInvestMode('one-time')
                    if (investOption !== 'custom' && investOption !== 'recommended') setInvestOption('onetime-1')
                  }}
                  className={`text-xs px-3 py-1 rounded-full font-semibold transition-all ${investMode === 'one-time' ? 'bg-growth text-white' : 'bg-night/10 text-night/60'}`}
                >
                  One-time / Lump Sum
                </button>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-night/70">Select Plan:</label>

                {/* Data-driven recommendation */}
                {suggestion && (
                  <label className="flex items-center gap-2 text-sm bg-white/60 p-2 rounded border border-growth/20 cursor-pointer">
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
                  <label key={p.id} className="flex items-center gap-2 text-sm bg-white/60 p-2 rounded border border-night/10 cursor-pointer">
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
                <label className="flex items-center gap-2 text-sm bg-white/60 p-2 rounded border border-night/10 cursor-pointer">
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
                    <label className="block text-xs font-semibold text-night/70 mb-1">
                      {investMode === 'monthly' ? 'Monthly Amount (₹)' : 'Lump Sum Amount (₹)'}
                    </label>
                    <input
                      value={investAmount}
                      onChange={(e) => setInvestAmount(e.target.value)}
                      placeholder="e.g. 5000"
                      className="w-full rounded-lg border border-night/20 px-3 py-1.5 bg-white/80 text-sm focus:border-growth focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-night/70 mb-1">Duration (months)</label>
                    <input
                      type="number"
                      value={investDuration}
                      onChange={(e) => setInvestDuration(e.target.value)}
                      placeholder="e.g. 12"
                      className="w-full rounded-lg border border-night/20 px-3 py-1.5 bg-white/80 text-sm focus:border-growth focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Plain savings goal */
            <>
              <div>
                <label className="block text-xs font-bold uppercase text-night/60 mb-1">Target Amount (₹)</label>
                <input
                  value={targetAmount}
                  onChange={(e) => handleTargetAmountChange(e.target.value)}
                  placeholder="Target amount (₹)"
                  className="w-full rounded-lg border border-night/20 px-3 py-2 bg-white/60 transition-colors focus:border-growth focus:outline-none"
                />
                {amountError && <p className="text-xs text-alert mt-1 font-semibold">{amountError}</p>}
              </div>

              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-bold uppercase text-night/60 mb-1">Duration</label>
                  <input
                    value={durationValue}
                    onChange={(e) => handleDurationChange(e.target.value)}
                    placeholder="e.g. 3"
                    className="w-full rounded-lg border border-night/20 px-3 py-2 bg-white/60 transition-colors focus:border-growth focus:outline-none"
                  />
                  {durationError && <p className="text-xs text-alert mt-1 font-semibold">{durationError}</p>}
                </div>
                <div className="w-1/3">
                  <label className="block text-xs font-bold uppercase text-night/60 mb-1">Unit</label>
                  <select
                    value={durationUnit}
                    onChange={(e) => setDurationUnit(e.target.value)}
                    className="w-full rounded-lg border border-night/20 px-3 py-2 bg-white/60 transition-colors focus:border-growth focus:outline-none"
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
      <div className="space-y-4">
        {goals.map((g) => {
          const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0
          const badge = getCategoryBadge(g.investmentType)
          return (
            <div key={g.id} className="quest-scroll p-5">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  <p className="font-display text-lg">{g.title}</p>
                  {badge && (
                    <span className="text-xs font-bold uppercase bg-night/10 text-night/70 px-2 py-0.5 rounded-full whitespace-nowrap">
                      {badge.emoji} {badge.label}
                    </span>
                  )}
                </div>
                <p className="text-sm text-night/60 whitespace-nowrap ml-2">
                  ₹{g.currentAmount.toLocaleString('en-IN')} / ₹{g.targetAmount.toLocaleString('en-IN')}
                  {g.durationValue && ` · ${getDurationLeft(g)}`}
                </p>
              </div>
              <div className="h-3 rounded-full bg-night/10 overflow-hidden mb-3">
                <div
                  className="h-full rounded-full bg-growth transition-all duration-700 ease-out"
                  style={{ width: `${pct}%` }}
                />
              </div>

              {loggingGoalId === g.id ? (
                <form onSubmit={(e) => handleLogProgress(e, g.id)} className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      value={logAmount}
                      onChange={(e) => handleLogAmountChange(e.target.value)}
                      placeholder="Amount saved (₹)"
                      className="flex-1 rounded-lg border border-night/20 px-3 py-1 text-sm bg-white/60 transition-colors focus:border-growth focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="submit"
                      disabled={loggingProgress || !!logAmountError || !logAmount}
                      className="text-sm bg-growth text-white px-3 py-1 rounded-lg transition-all duration-150 hover:brightness-110 active:scale-95 disabled:opacity-50 disabled:active:scale-100"
                    >
                      {loggingProgress ? 'Saving…' : 'Add'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLoggingGoalId(null)
                        setLogAmountError('')
                        setLogAmount('')
                      }}
                      className="text-sm text-night/50 px-2 transition-colors hover:text-night"
                    >
                      Cancel
                    </button>
                  </div>
                  {logAmountError && <p className="text-xs text-alert font-semibold">{logAmountError}</p>}
                </form>
              ) : (
                <button
                  onClick={() => setLoggingGoalId(g.id)}
                  className="text-sm text-night/70 underline transition-colors hover:text-night"
                >
                  Log progress
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}