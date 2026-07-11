import { useEffect, useState } from 'react'
import { onSnapshot, doc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { watchAuthState } from '../lib/userService.js'
import { watchUserGoals } from '../lib/goalService.js'
import { watchUserTransactions, getMonthlySpending, getMonthlyIncome, getSpendingByCategory } from '../lib/transactionService.js'
import { buildAvatarContext } from '../lib/avatarContext.js'
import { askAvatar, isRateLimitError } from '../lib/gemini.js'
import { searchFallbackKnowledge } from '../lib/knowledgeSearch.js'

const RATE_LIMIT_FALLBACKS = [
  "My crystal ball is overwhelmed with requests right now — give me just a moment, adventurer.",
  "So many quests to attend to at once! Ask me again in a few seconds.",
  "The scrying magic is recharging — try your question again shortly.",
]

const GENERAL_FALLBACKS = [
  "The arcane channels between us have been disrupted — a strange interference I haven't encountered before. Try reaching me again, adventurer.",
  "Something in the realm has unsettled my focus just now. Give me a moment to gather myself, then ask again.",
  "My connection to the knowledge vaults faltered unexpectedly — not a matter of patience, but of circumstance. Your question deserves a proper answer, so please try once more.",
]

function pickFallback(list) {
  return list[Math.floor(Math.random() * list.length)]
}

export default function AvatarChat() {
  const [authUser, setAuthUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [goals, setGoals] = useState([])
  const [transactions, setTransactions] = useState([])

  const [messages, setMessages] = useState([
    { role: 'avatar', text: "I'm your guide on this quest. Ask me anything about your money." },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => watchAuthState(setAuthUser), [])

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

  async function handleSend(e) {
    e.preventDefault()
    if (!input.trim()) return

    const userMsg = { role: 'user', text: input }
    setMessages((m) => [...m, userMsg])
    setInput('')
    setLoading(true)

    try {
      const context = profile
        ? buildAvatarContext({
          profile,
          goals,
          monthlySpend: getMonthlySpending(transactions),
          monthlyIncome: getMonthlyIncome(transactions),
          topCategories: getSpendingByCategory(transactions),
        })
        : ''

      const reply = await askAvatar(userMsg.text, context)
      setMessages((m) => [...m, { role: 'avatar', text: reply }])
    } catch (err) {
      console.error('Avatar chat error:', err)
      let fallback = searchFallbackKnowledge(userMsg.text)
      if (!fallback) {
        fallback = isRateLimitError(err) ? pickFallback(RATE_LIMIT_FALLBACKS) : pickFallback(GENERAL_FALLBACKS)
      }
      setMessages((m) => [...m, { role: 'avatar', text: fallback }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto flex flex-col h-[70vh]">
      <h1 className="font-display text-2xl text-gold mb-4">Your guide</h1>

      <div className="flex-1 overflow-y-auto space-y-3 mb-4">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[80%] px-4 py-2 rounded-2xl text-sm whitespace-pre-wrap ${m.role === 'user'
              ? 'bg-gold text-night ml-auto'
              : 'bg-nightcard text-parchment mr-auto'
              }`}
          >
            {m.text}
          </div>
        ))}
        {loading && <div className="text-parchment/50 text-sm">Guide is thinking…</div>}
      </div>

      <form onSubmit={handleSend} className="flex gap-2">
        <input
          id="avatar-chat-input"
          name="avatarMessage"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 rounded-lg bg-nightcard border border-white/10 px-4 py-2"
          placeholder="Ask your guide something…"
        />
        <button className="rounded-lg bg-gold text-night font-display px-5 py-2" type="submit">
          Send
        </button>
      </form>
    </div>
  )
}