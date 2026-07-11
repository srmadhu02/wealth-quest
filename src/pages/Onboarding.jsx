import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ensureAnonymousUser, createUserProfile, createGoal, watchAuthState, getUserProfile, signInOrLinkWithGoogle, signInWithExistingGoogleCredential } from '../lib/userService.js'
import { detectInvestmentCategory, calcTargetAmount } from '../lib/investmentCategories.js'

const avatars = [
  { emoji: '🧙', label: 'Wizard' },
  { emoji: '🛡️', label: 'Guardian' },
  { emoji: '🏹', label: 'Ranger' },
  { emoji: '🗡️', label: 'Rogue' },
  { emoji: '🔮', label: 'Mystic' },
  { emoji: '⚖️', label: 'Merchant' },
]

export default function Onboarding() {
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState(avatars[0].emoji)
  const [goal, setGoal] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [loadingGoogle, setLoadingGoogle] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const unsubscribe = watchAuthState(async (user) => {
      if (user) {
        const profile = await getUserProfile(user.uid)
        if (profile) {
          navigate('/dashboard')
          return
        }
      }
      setCheckingAuth(false)
    })
    return unsubscribe
  }, [navigate])
  const [targetAmount, setTargetAmount] = useState('')
  const [durationValue, setDurationValue] = useState('')
  const [durationUnit, setDurationUnit] = useState('months')
  const [presetOption, setPresetOption] = useState('')
  const [investMode, setInvestMode] = useState('monthly')

  const [titleError, setTitleError] = useState('')
  const [titleHint, setTitleHint] = useState('')
  const [amountError, setAmountError] = useState('')
  const [durationError, setDurationError] = useState('')

  const cleanAmountInput = (val) => String(val).replace(/[₹\s,]|(Rs\.?)/gi, '')

  const parseAmount = (val) => {
    const cleaned = cleanAmountInput(val)
    return cleaned === '' ? NaN : Number(cleaned)
  }

  const extractAmountFromTitle = (titleText) => {
    const match = titleText.match(/(?:₹|Rs\.?)\s*(\d+(?:,\d+)*)|(\d+(?:,\d+)*)\s*(?:₹|Rs\.?)/i)
    if (match) {
      const val = match[1] || match[2]
      return val.replace(/,/g, '')
    }
    return ''
  }

  // --- Category detection ---
  const detectedCategory = detectInvestmentCategory(goal)

  const handleTitleChange = (val) => {
    setGoal(val)

    // 1. Block unsafe intents
    const illegalRegex = /\b(rob|theft|steal|robbery|fraud|violence|illegal|murder|kill|scam|kidnap|heist|hack|blackmail|extort)\b/i
    if (illegalRegex.test(val)) {
      setTitleError("That doesn't look like a valid savings goal — try something like 'Buy a laptop' or 'Emergency fund'.")
    } else {
      setTitleError('')
    }

    // 2. Scan for currency amounts in title
    const amt = extractAmountFromTitle(val)
    if (amt) {
      setTargetAmount(amt)
      setPresetOption('custom')
      setTitleHint('')
    } else {
      setTitleHint('')
      if (val.trim()) {
        const cat = detectInvestmentCategory(val)
        if (cat) {
          setInvestMode(cat.defaultMode)
          setPresetOption(cat.defaultMode === 'monthly' ? 'monthly-1' : 'onetime-1')
        } else {
          setPresetOption('savings-1')
        }
      } else {
        setPresetOption('')
      }
    }
  }

  // --- Resolve final values from current selections ---
  function resolveGoalValues() {
    if (detectedCategory) {
      // Investment goal
      if (presetOption === 'custom') {
        const customAmt = parseAmount(targetAmount)
        const customDur = Number(durationValue)
        return {
          amount: calcTargetAmount(customAmt, customDur, investMode),
          duration: customDur,
          unit: 'months',
          type: detectedCategory.key,
        }
      } else {
        const presetsList = investMode === 'monthly' ? detectedCategory.monthlyPresets : detectedCategory.onetimePresets
        const preset = presetsList.find((p) => p.id === presetOption)
        if (preset) {
          return {
            amount: calcTargetAmount(preset.amount, preset.duration, preset.mode),
            duration: preset.duration,
            unit: 'months',
            type: detectedCategory.key,
          }
        }
      }
    } else {
      // Plain savings goal
      if (presetOption === 'savings-1') return { amount: 10000, duration: 3, unit: 'months', type: null }
      if (presetOption === 'savings-2') return { amount: 25000, duration: 6, unit: 'months', type: null }
      if (presetOption === 'savings-3') return { amount: 50000, duration: 12, unit: 'months', type: null }
      if (presetOption === 'custom') {
        return {
          amount: parseAmount(targetAmount),
          duration: Number(durationValue),
          unit: durationUnit,
          type: null,
        }
      }
    }
    return { amount: 0, duration: 0, unit: 'months', type: null }
  }

  const isGoalValid = (() => {
    if (!goal.trim()) return true // first goal is optional
    if (titleError) return false

    const { amount, duration } = resolveGoalValues()
    if (isNaN(amount) || amount <= 0 || isNaN(duration) || duration <= 0) return false
    if (amountError || durationError) return false
    return true
  })()

  const isFormValid = name.trim().length > 0 && isGoalValid

  async function handleStart(e) {
    e.preventDefault()
    if (!isFormValid || submitting) return
    setSubmitting(true)
    setError('')

    try {
      const user = await ensureAnonymousUser()
      await createUserProfile(user.uid, { name, avatar })

      if (goal.trim()) {
        const { amount, duration, unit, type } = resolveGoalValues()

        await createGoal(user.uid, {
          title: goal,
          targetAmount: amount,
          durationValue: duration,
          durationUnit: unit,
          investmentType: type,
        })
      }

      navigate('/dashboard')
    } catch (err) {
      console.error(err)
      setError('Something went wrong starting your quest. Check your Firebase setup and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleGoogleSignIn() {
    setLoadingGoogle(true)
    setError('')
    try {
      await signInOrLinkWithGoogle()
    } catch (err) {
      if (err.code === 'auth/credential-already-in-use') {
        const confirmSwitch = window.confirm('This Google account is already linked to another quest. Do you want to switch to it? (You will lose your current local progress).')
        if (confirmSwitch) {
          try {
            await signInWithExistingGoogleCredential(err.credential)
          } catch (switchErr) {
            console.error('Failed to switch accounts:', switchErr)
            setError('Could not switch accounts. Please try again.')
          }
        }
      } else {
        console.error('Google sign-in error:', err)
        setError('Failed to connect to Google. Please try again.')
      }
    } finally {
      setLoadingGoogle(false)
    }
  }

  // --- Savings presets (for non-investment goals) ---
  const savingsPresets = [
    { id: 'savings-1', label: '₹10,000 in 3 months' },
    { id: 'savings-2', label: '₹25,000 in 6 months' },
    { id: 'savings-3', label: '₹50,000 in 12 months' },
  ]

  if (checkingAuth) {
    return <p className="text-parchment/60 text-center mt-20">Loading your quest…</p>
  }

  return (
    <div className="max-w-md mx-auto">
      <h1 className="font-display text-3xl text-gold mb-2">Begin your quest</h1>
      <p className="text-parchment/70 mb-8">
        Choose your guide and set your first goal. Your avatar will walk this journey with you.
      </p>

      <form onSubmit={handleStart} className="space-y-6">
        <div>
          <label className="block text-sm mb-2">Your name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg bg-nightcard border border-white/10 px-4 py-2 transition-colors focus:border-gold focus:outline-none"
            placeholder="Adventurer"
            required
          />
        </div>

        <div>
          <label className="block text-sm mb-3">Pick your guide</label>
          <div className="flex flex-wrap gap-4 justify-start">
            {avatars.map((a) => {
              const isSelected = avatar === a.emoji
              return (
                <button
                  type="button"
                  key={a.emoji}
                  onClick={() => setAvatar(a.emoji)}
                  className="flex flex-col items-center gap-1.5 focus:outline-none group"
                >
                  <div
                    className={`w-14 h-14 rounded-full flex items-center justify-center text-3xl transition-all duration-200 ${
                      isSelected
                        ? 'border-2 border-gold bg-nightcard shadow-[0_0_15px_rgba(242,168,59,0.3)] scale-105'
                        : 'border-2 border-white/10 bg-nightcard/50 opacity-60 hover:opacity-80 hover:border-white/30'
                    }`}
                  >
                    {a.emoji}
                  </div>
                  <span
                    className={`text-xs font-display transition-colors duration-200 ${
                      isSelected ? 'text-gold' : 'text-parchment/40'
                    }`}
                  >
                    {a.label}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <label className="block text-sm mb-2">Your first goal (Optional)</label>
          <input
            value={goal}
            onChange={(e) => handleTitleChange(e.target.value)}
            className="w-full rounded-lg bg-nightcard border border-white/10 px-4 py-2 transition-colors focus:border-gold focus:outline-none"
            placeholder="e.g. Save ₹50,000 emergency fund"
          />
          {titleError && <p className="text-xs text-alert mt-1 font-semibold">{titleError}</p>}
          {titleHint && <p className="text-xs text-amber-600 mt-1 font-semibold">{titleHint}</p>}
        </div>

        {/* Goal setup panel — only when a title is entered */}
        {goal.trim() && !titleError && (
          <div className="bg-nightcard/60 p-4 rounded-lg border border-white/10 space-y-4">

            {detectedCategory ? (
              /* ---- Investment goal ---- */
              <div className="space-y-3">
                <p className="text-xs font-bold text-gold uppercase">
                  {detectedCategory.emoji} {detectedCategory.label} Goal Detected
                </p>

                {/* Mode toggle */}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setInvestMode('monthly')
                      if (presetOption !== 'custom') setPresetOption('monthly-1')
                    }}
                    className={`text-xs px-3 py-1 rounded-full font-semibold transition-all ${investMode === 'monthly' ? 'bg-gold text-night' : 'bg-white/5 text-parchment/50'}`}
                  >
                    Monthly / Recurring
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInvestMode('one-time')
                      if (presetOption !== 'custom') setPresetOption('onetime-1')
                    }}
                    className={`text-xs px-3 py-1 rounded-full font-semibold transition-all ${investMode === 'one-time' ? 'bg-gold text-night' : 'bg-white/5 text-parchment/50'}`}
                  >
                    One-time / Lump Sum
                  </button>
                </div>

                <p className="text-xs text-parchment/60 font-semibold">Select a Plan:</p>
                <div className="flex flex-col gap-2">
                  {(investMode === 'monthly' ? detectedCategory.monthlyPresets : detectedCategory.onetimePresets).map((p) => (
                    <label key={p.id} className="flex items-center gap-2 text-sm bg-night/25 p-2 rounded border border-white/5 cursor-pointer">
                      <input
                        type="radio"
                        name="presetOption"
                        checked={presetOption === p.id}
                        onChange={() => setPresetOption(p.id)}
                      />
                      <span>{p.label}</span>
                    </label>
                  ))}
                  <label className="flex items-center gap-2 text-sm bg-night/25 p-2 rounded border border-white/5 cursor-pointer">
                    <input
                      type="radio"
                      name="presetOption"
                      checked={presetOption === 'custom'}
                      onChange={() => {
                        setPresetOption('custom')
                        setTargetAmount('')
                        setDurationValue('12')
                      }}
                    />
                    <span>Custom Plan</span>
                  </label>
                </div>

                {presetOption === 'custom' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-parchment/60 mb-1">
                        {investMode === 'monthly' ? 'Monthly Amount (₹)' : 'Lump Sum (₹)'}
                      </label>
                      <input
                        value={targetAmount}
                        onChange={(e) => {
                          setTargetAmount(e.target.value)
                          const cleaned = cleanAmountInput(e.target.value)
                          const num = Number(cleaned)
                          if (isNaN(num) || num <= 0) {
                            setAmountError('Enter a valid amount.')
                          } else {
                            setAmountError('')
                          }
                        }}
                        placeholder="e.g. 5000"
                        className="w-full rounded-lg bg-night border border-white/10 px-3 py-1.5 text-sm focus:border-gold focus:outline-none text-parchment"
                      />
                      {amountError && <p className="text-xs text-alert mt-1">{amountError}</p>}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-parchment/60 mb-1">Duration (months)</label>
                      <input
                        type="number"
                        value={durationValue}
                        onChange={(e) => {
                          setDurationValue(e.target.value)
                          if (/[₹,]|(Rs)/i.test(e.target.value)) {
                            setDurationError('No currency symbols.')
                          } else {
                            setDurationError('')
                          }
                        }}
                        placeholder="e.g. 12"
                        className="w-full rounded-lg bg-night border border-white/10 px-3 py-1.5 text-sm focus:border-gold focus:outline-none text-parchment"
                      />
                      {durationError && <p className="text-xs text-alert mt-1">{durationError}</p>}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* ---- Plain savings goal ---- */
              <div className="space-y-3">
                <p className="text-xs font-bold text-gold uppercase">Goal Setup</p>
                <p className="text-xs text-parchment/60 font-semibold">Select a Target Preset:</p>
                <div className="flex flex-col gap-2">
                  {savingsPresets.map((p) => (
                    <label key={p.id} className="flex items-center gap-2 text-sm bg-night/25 p-2 rounded border border-white/5 cursor-pointer">
                      <input
                        type="radio"
                        name="presetOption"
                        checked={presetOption === p.id}
                        onChange={() => setPresetOption(p.id)}
                      />
                      <span>{p.label}</span>
                    </label>
                  ))}
                  <label className="flex items-center gap-2 text-sm bg-night/25 p-2 rounded border border-white/5 cursor-pointer">
                    <input
                      type="radio"
                      name="presetOption"
                      checked={presetOption === 'custom'}
                      onChange={() => {
                        setPresetOption('custom')
                        setTargetAmount('')
                        setDurationValue('')
                      }}
                    />
                    <span>Custom Target</span>
                  </label>
                </div>

                {presetOption === 'custom' && (
                  <div className="space-y-2">
                    <div>
                      <label className="block text-xs font-semibold text-parchment/60 mb-1">Target Amount (₹)</label>
                      <input
                        value={targetAmount}
                        onChange={(e) => {
                          setTargetAmount(e.target.value)
                          const cleaned = cleanAmountInput(e.target.value)
                          const num = Number(cleaned)
                          if (isNaN(num) || num <= 100) {
                            setAmountError('Amount must be greater than 100.')
                          } else {
                            setAmountError('')
                          }
                        }}
                        placeholder="Target amount (₹)"
                        className="w-full rounded-lg bg-night border border-white/10 px-3 py-1.5 text-sm focus:border-gold focus:outline-none text-parchment"
                      />
                      {amountError && <p className="text-xs text-alert mt-1">{amountError}</p>}
                    </div>

                    <div className="flex gap-2">
                      <div className="flex-1">
                        <label className="block text-xs font-semibold text-parchment/60 mb-1">Duration</label>
                        <input
                          value={durationValue}
                          onChange={(e) => {
                            setDurationValue(e.target.value)
                            if (/[₹,]|(Rs)/i.test(e.target.value)) {
                              setDurationError('No currency symbols.')
                            } else {
                              setDurationError('')
                            }
                          }}
                          placeholder="e.g. 3"
                          className="w-full rounded-lg bg-night border border-white/10 px-3 py-1.5 text-sm focus:border-gold focus:outline-none text-parchment"
                        />
                        {durationError && <p className="text-xs text-alert mt-1">{durationError}</p>}
                      </div>
                      <div className="w-1/3">
                        <label className="block text-xs font-semibold text-parchment/60 mb-1">Unit</label>
                        <select
                          value={durationUnit}
                          onChange={(e) => setDurationUnit(e.target.value)}
                          className="w-full rounded-lg bg-night border border-white/10 px-3 py-1.5 text-sm focus:border-gold focus:outline-none text-parchment"
                        >
                          <option value="days">Days</option>
                          <option value="weeks">Weeks</option>
                          <option value="months">Months</option>
                          <option value="years">Years</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {error && <p className="text-alert text-sm">{error}</p>}

        <div className="flex flex-col gap-3">
          <button
            type="submit"
            disabled={!isFormValid || submitting || loadingGoogle}
            className="w-full rounded-lg bg-gold text-night font-display font-bold py-3 hover:brightness-110 transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100"
          >
            {submitting ? 'Setting up your quest…' : 'Start the quest'}
          </button>
          
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={submitting || loadingGoogle}
            className="w-full rounded-lg bg-white/10 text-parchment font-display font-bold py-3 hover:bg-white/20 transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100"
          >
            {loadingGoogle ? 'Connecting…' : 'Sign in with Google'}
          </button>
        </div>
      </form>
    </div>
  )
}
