import { NavLink, useNavigate } from 'react-router-dom'
import { signOutUser, watchAuthState, signInOrLinkWithGoogle, signInWithExistingGoogleCredential } from '../lib/userService.js'
import { watchUserGoals } from '../lib/goalService.js'
import { watchUserQuests } from '../lib/questService.js'
import { onSnapshot, doc } from 'firebase/firestore'
import { db } from '../lib/firebase.js'
import { useState, useEffect } from 'react'

const links = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/avatar', label: 'Avatar' },
  { to: '/quests', label: 'Quests' },
  { to: '/goals', label: 'Goals' },
  { to: '/skill-tree', label: 'Skill tree' },
]

export default function NavBar() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [goals, setGoals] = useState([])
  const [quests, setQuests] = useState([])
  const [loadingGoogle, setLoadingGoogle] = useState(false)
  const [showFreshModal, setShowFreshModal] = useState(false)

  useEffect(() => {
    const unsubscribe = watchAuthState((u) => {
      setUser(u)
      if (!u) setProfile(null)
    })
    return unsubscribe
  }, [])

  // Listen to profile so the nav bar appears instantly once a brand-new user completes onboarding
  useEffect(() => {
    if (!user) return
    const unsubscribe = onSnapshot(doc(db, 'users', user.uid), (snap) => {
      setProfile(snap.exists() ? snap.data() : null)
    })
    return unsubscribe
  }, [user])

  // Subscribe to goals + quests so we can show real counts in the "start fresh" modal.
  useEffect(() => {
    if (!user) return
    const unsub = watchUserGoals(user.uid, setGoals)
    return unsub
  }, [user])

  useEffect(() => {
    if (!user) return
    const unsub = watchUserQuests(user.uid, setQuests)
    return unsub
  }, [user])

  async function handleGoogleSignIn() {
    setLoadingGoogle(true)
    try {
      await signInOrLinkWithGoogle()
    } catch (error) {
      if (error.code === 'auth/credential-already-in-use') {
        const confirmSwitch = window.confirm('This Google account is already linked to another quest. Do you want to switch to it? (You will lose your current local progress).')
        if (confirmSwitch) {
          try {
            await signInWithExistingGoogleCredential(error.credential)
            navigate('/dashboard')
          } catch (switchErr) {
            console.error('Failed to switch accounts:', switchErr)
            alert('Could not switch accounts. Please try again.')
          }
        }
      } else {
        console.error('Google sign-in error:', error)
        alert('Failed to connect to Google. Please try again.')
      }
    } finally {
      setLoadingGoogle(false)
    }
  }

  async function handleSignOut() {
    await signOutUser()
    navigate('/')
  }

  async function handleConfirmFresh() {
    setShowFreshModal(false)
    await signOutUser()
    navigate('/')
  }

  const activeQuestCount = quests.filter((q) => q.status === 'active').length

  return (
    <>
      {/* Destructive "start fresh" confirmation modal */}
      {showFreshModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-night/80 backdrop-blur-sm"
          onClick={() => setShowFreshModal(false)}
        >
          <div
            className="bg-nightcard border border-white/10 rounded-2xl p-6 max-w-sm w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg text-gold mb-2">Start fresh?</h2>
            <p className="text-sm text-parchment/80 mb-4 leading-relaxed">
              Starting fresh will <span className="text-alert font-semibold">permanently erase</span> your
              current progress on this device
              {profile && (
                <> — <span className="text-parchment font-semibold">Level {profile.level}</span>
                {goals.length > 0 && <>, <span className="text-parchment font-semibold">{goals.length} {goals.length === 1 ? 'goal' : 'goals'}</span></>}
                {activeQuestCount > 0 && <>, <span className="text-parchment font-semibold">{activeQuestCount} active {activeQuestCount === 1 ? 'quest' : 'quests'}</span></>}</>
              )}, and all transaction history. <span className="font-semibold">This cannot be undone.</span>
            </p>
            <p className="text-xs text-parchment/50 mb-5">
              If you'd rather keep this progress, choose "Sign in with Google" instead.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowFreshModal(false)}
                className="flex-1 rounded-lg border border-white/20 text-parchment/70 text-sm py-2.5 hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmFresh}
                className="flex-1 rounded-lg bg-alert/90 text-white text-sm font-display font-bold py-2.5 hover:brightness-110 transition-all active:scale-[0.98]"
              >
                Yes, start fresh
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="border-b border-white/10">
        <div className="w-[95%] max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0">
          <span className="font-display text-gold text-lg sm:text-xl tracking-wide">Wealth Quest</span>
          {profile && (
            <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:gap-5">
              {links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    `text-sm font-medium transition-colors whitespace-nowrap ${isActive ? 'text-gold' : 'text-parchment/70 hover:text-parchment'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}

              {user && user.isAnonymous ? (
                <div className="flex items-center gap-3 ml-2 border-l border-white/10 pl-4">
                  <button
                    onClick={handleGoogleSignIn}
                    disabled={loadingGoogle}
                    className="text-sm font-medium bg-gold text-night px-3 py-1.5 rounded hover:brightness-110 transition-all whitespace-nowrap disabled:opacity-50"
                  >
                    {loadingGoogle ? 'Connecting...' : 'Sign in with Google'}
                  </button>
                  <button
                    onClick={() => setShowFreshModal(true)}
                    className="text-xs text-parchment/35 hover:text-alert/80 transition-colors whitespace-nowrap"
                  >
                    Start fresh
                  </button>
                </div>
              ) : user && profile ? (
                <div className="flex items-center gap-3 ml-2 border-l border-white/10 pl-4">
                  <span className="text-sm text-parchment/80 hidden sm:inline">{profile.name}</span>
                  <button
                    onClick={handleSignOut}
                    className="text-sm font-medium text-parchment/40 hover:text-alert transition-colors whitespace-nowrap"
                  >
                    Sign out
                  </button>
                </div>
              ) : null}
            </nav>
          )}
        </div>
      </header>
    </>
  )
}