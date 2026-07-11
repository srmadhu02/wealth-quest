import { useEffect, useState, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'

// Stable particle positions — computed once per mount via useMemo.
// Using Math.random() directly in render causes particles to jump on every re-render.
function Particles({ count = 12, colors }) {
  const particles = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        left:  `${Math.random() * 88 + 6}%`,
        delay: `${(Math.random() * 0.7).toFixed(2)}s`,
        size:  `${(Math.random() * 8 + 6).toFixed(1)}px`,
        color: colors[i % colors.length],
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [] // intentionally stable — only computed once per mount
  )

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {particles.map((p, i) => (
        <div
          key={i}
          className="absolute bottom-8 animate-float-up rounded-full"
          style={{
            left: p.left,
            animationDelay: p.delay,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
          }}
        />
      ))}
    </div>
  )
}

// Floating "+XP" chip shown after every quest completion.
function XpChip({ xp }) {
  return (
    <div className="flex items-center gap-1 animate-slide-up">
      <span
        className="font-display text-lg text-gold px-3 py-1 rounded-full border border-gold/40 bg-gold/10"
        style={{ boxShadow: '0 0 12px rgba(242,168,59,0.5)' }}
      >
        +{xp} XP
      </span>
    </div>
  )
}

/**
 * Reusable celebration overlay rendered via a React portal so it always sits
 * on top of every element regardless of parent stacking contexts.
 *
 * Props:
 *   type        – 'level-up' | 'zone-unlock' | 'goal-complete' | 'xp-only'
 *   message     – primary headline text
 *   subMessage  – secondary text or { icon, description } for zone-unlock
 *   xp          – XP amount awarded (shown as "+N XP" chip when provided)
 *   onDismiss   – called when the overlay hides itself
 */
export default function Celebration({ type, message, subMessage, xp, onDismiss }) {
  // 'visible' → 'fading' → 'hidden'
  // xp-only uses a two-phase fade-out; full-screen overlays use instant removal.
  const [phase, setPhase] = useState('visible')

  // Store onDismiss in a ref so the effect doesn't re-run when the parent
  // re-renders and creates a new function reference.
  const onDismissRef = useRef(onDismiss)
  useEffect(() => { onDismissRef.current = onDismiss }, [onDismiss])

  useEffect(() => {
    if (type === 'xp-only') {
      // 2.5 s visible, then 300 ms CSS fade-out, then unmount
      const fadeTimer = setTimeout(() => setPhase('fading'), 2500)
      const hideTimer = setTimeout(() => {
        setPhase('hidden')
        onDismissRef.current?.()
      }, 2800)
      return () => { clearTimeout(fadeTimer); clearTimeout(hideTimer) }
    } else {
      // Full-screen overlays auto-dismiss after 3.5 s
      const t = setTimeout(() => {
        setPhase('hidden')
        onDismissRef.current?.()
      }, 3500)
      return () => clearTimeout(t)
    }
  }, [type])

  if (phase === 'hidden') return null

  function dismiss() {
    setPhase('hidden')
    onDismissRef.current?.()
  }

  // ── XP-only (no level up) ─────────────────────────────────────────────────
  // Prominent bouncy toast anchored top-right, clear of the nav bar.
  // Entrance: scale-bounce (xpPop) + outward glow ring (glowPulse).
  // Exit: CSS opacity+scale fade driven by the 'fading' phase.
  if (type === 'xp-only') {
    return createPortal(
      <div
        aria-live="polite"
        // top-[4.5rem] clears the ~56 px nav bar with a comfortable gap.
        // right-4 + max-w keeps it from clipping on narrow phones.
        className="fixed top-[4.5rem] right-4 z-50 max-w-[calc(100vw-2rem)] pointer-events-none"
        style={{
          // CSS transition drives the smooth fade-out when phase === 'fading'
          transition: 'opacity 300ms ease, transform 300ms ease',
          opacity: phase === 'fading' ? 0 : 1,
          transform: phase === 'fading' ? 'translateY(-8px) scale(0.92)' : 'translateY(0) scale(1)',
        }}
      >
        {/* animate-xp-pop: scale-bounce entrance. animate-glow-pulse: one-shot ring on the border. */}
        <div className="animate-xp-pop flex flex-col items-end gap-1">
          <div
            className="animate-glow-pulse flex items-center gap-2 font-display text-lg text-gold
                        px-5 py-2.5 rounded-2xl border-2 border-gold/60
                        bg-nightcard/95 backdrop-blur-sm whitespace-nowrap"
          >
            <span className="text-base leading-none" aria-hidden="true">⚡</span>
            <span>+{xp} XP</span>
          </div>
          {message && (
            <p className="text-parchment/55 text-xs pr-1 text-right font-body">{message}</p>
          )}
        </div>
      </div>,
      document.body
    )
  }


  // ── Shared full-screen overlay wrapper ────────────────────────────────────
  const Overlay = ({ children }) => (
    <div
      role="dialog"
      aria-modal="true"
      aria-live="polite"
      className="fixed inset-0 z-50 flex items-center justify-center animate-fade-in cursor-pointer"
      onClick={dismiss}
    >
      <div className="absolute inset-0 bg-night/80 backdrop-blur-sm" />
      <div className="relative flex flex-col items-center gap-4 animate-slide-up px-6 text-center">
        {children}
        <p className="text-parchment/40 text-xs mt-2">tap anywhere to continue</p>
      </div>
    </div>
  )

  // ── Level-up ─────────────────────────────────────────────────────────────
  if (type === 'level-up') {
    return createPortal(
      <Overlay>
        <Particles count={16} colors={['#F2A83B', '#F4EFE3', '#2FA88B', '#fde68a']} />
        <div
          className="text-7xl animate-celeb-burst"
          style={{ filter: 'drop-shadow(0 0 20px #F2A83B)' }}
        >
          ⚡
        </div>
        <h2 className="font-display text-3xl text-gold drop-shadow-[0_2px_12px_rgba(242,168,59,0.6)]">
          {message}
        </h2>
        {xp && <XpChip xp={xp} />}
        {subMessage && typeof subMessage === 'string' && (
          <p className="text-parchment/80 text-sm max-w-xs">{subMessage}</p>
        )}
      </Overlay>,
      document.body
    )
  }

  // ── Zone-unlock ───────────────────────────────────────────────────────────
  if (type === 'zone-unlock') {
    return createPortal(
      <Overlay>
        <Particles count={22} colors={['#F2A83B', '#2FA88B', '#a78bfa', '#fde68a', '#6ee7b7']} />
        <div className="text-8xl animate-sway" style={{ filter: 'drop-shadow(0 0 28px #2FA88B)' }}>
          {subMessage?.icon ?? '🗺️'}
        </div>
        <div className="flex flex-col items-center gap-1">
          <p className="font-display text-sm text-growth uppercase tracking-widest">New Zone Unlocked!</p>
          <h2 className="font-display text-3xl text-gold drop-shadow-[0_2px_12px_rgba(242,168,59,0.6)]">
            {message}
          </h2>
          {subMessage?.description && (
            <p className="text-parchment/70 text-sm max-w-xs mt-1">{subMessage.description}</p>
          )}
          {typeof subMessage === 'string' && (
            <p className="text-parchment/70 text-sm max-w-xs mt-1">{subMessage}</p>
          )}
        </div>
        {xp && <XpChip xp={xp} />}
      </Overlay>,
      document.body
    )
  }

  // ── Goal-complete ─────────────────────────────────────────────────────────
  if (type === 'goal-complete') {
    return createPortal(
      <Overlay>
        <Particles count={14} colors={['#2FA88B', '#6ee7b7', '#F4EFE3', '#F2A83B']} />
        <div
          className="w-24 h-24 rounded-full bg-growth/20 border-2 border-growth flex items-center justify-center animate-check-pop"
          style={{ boxShadow: '0 0 32px rgba(47,168,139,0.5)' }}
        >
          <span className="text-5xl leading-none text-growth">✓</span>
        </div>
        <h2 className="font-display text-3xl text-growth drop-shadow-[0_2px_12px_rgba(47,168,139,0.6)]">
          {message}
        </h2>
        {xp && <XpChip xp={xp} />}
        {subMessage && typeof subMessage === 'string' && (
          <p className="text-parchment/80 text-sm max-w-xs">{subMessage}</p>
        )}
      </Overlay>,
      document.body
    )
  }

  return null
}
