/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        night: '#161225',
        nightcard: '#1F1A33',
        gold: '#F2A83B',
        growth: '#2FA88B',
        alert: '#E2574C',
        parchment: '#F4EFE3',
      },
      fontFamily: {
        display: ['Cinzel', 'serif'],
        body: ['Inter', 'sans-serif'],
      },
      keyframes: {
        // Scale + glow burst for the headline number/icon
        celebBurst: {
          '0%':   { transform: 'scale(0.4)', opacity: '0' },
          '55%':  { transform: 'scale(1.18)', opacity: '1' },
          '75%':  { transform: 'scale(0.94)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        // Particle float upward and fade out
        floatUp: {
          '0%':   { transform: 'translateY(0) scale(1)', opacity: '1' },
          '100%': { transform: 'translateY(-80px) scale(0.4)', opacity: '0' },
        },
        // Gentle sway for zone icon
        sway: {
          '0%, 100%': { transform: 'rotate(-8deg) scale(1)' },
          '50%':       { transform: 'rotate(8deg) scale(1.15)' },
        },
        // Fade in the overlay backdrop
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        // Slide + fade in the card from below
        slideUp: {
          '0%':   { transform: 'translateY(32px)', opacity: '0' },
          '100%': { transform: 'translateY(0)',    opacity: '1' },
        },
        // Checkmark draw: scale in with a bounce
        checkPop: {
          '0%':   { transform: 'scale(0) rotate(-20deg)', opacity: '0' },
          '60%':  { transform: 'scale(1.25) rotate(4deg)', opacity: '1' },
          '100%': { transform: 'scale(1) rotate(0deg)', opacity: '1' },
        },
        // Pulsing glow ring for current zone node
        glowRing: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(242,168,59,0.7)' },
          '50%':       { boxShadow: '0 0 0 10px rgba(242,168,59,0)' },
        },
        // XP toast entrance: scale up from 0.7 with a sharp overshoot bounce
        xpPop: {
          '0%':   { transform: 'scale(0.7) translateY(8px)', opacity: '0' },
          '55%':  { transform: 'scale(1.12) translateY(-3px)', opacity: '1' },
          '80%':  { transform: 'scale(0.96) translateY(1px)' },
          '100%': { transform: 'scale(1) translateY(0)', opacity: '1' },
        },
        // Single outward glow-ring pulse on the XP toast border
        glowPulse: {
          '0%':   { boxShadow: '0 4px 20px rgba(242,168,59,0.35), 0 0 0 0 rgba(242,168,59,0.7)' },
          '55%':  { boxShadow: '0 4px 28px rgba(242,168,59,0.55), 0 0 0 10px rgba(242,168,59,0)' },
          '100%': { boxShadow: '0 4px 20px rgba(242,168,59,0.35), 0 0 0 0 rgba(242,168,59,0)' },
        },
        // Green glow ring on a quest/goal card that was just completed
        cardFlash: {
          '0%':   { boxShadow: '0 0 0 0 rgba(47,168,139,0.9)' },
          '40%':  { boxShadow: '0 0 0 8px rgba(47,168,139,0.4)' },
          '100%': { boxShadow: '0 0 0 0 rgba(47,168,139,0)' },
        },
        // Sweeping shimmer effect for XP bars
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        // Coin icon glint
        coinShine: {
          '0%, 100%': { filter: 'brightness(1)' },
          '50%': { filter: 'brightness(1.5) drop-shadow(0 0 5px rgba(242,168,59,0.8))' },
        },
      },
      animation: {
        'celeb-burst': 'celebBurst 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards',
        'float-up':    'floatUp 1.2s ease-out forwards',
        'sway':        'sway 0.7s ease-in-out infinite',
        'fade-in':     'fadeIn 0.25s ease-out forwards',
        'slide-up':    'slideUp 0.35s ease-out forwards',
        'check-pop':   'checkPop 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards',
        'glow-ring':   'glowRing 1.8s ease-in-out infinite',
        'xp-pop':      'xpPop 0.45s cubic-bezier(0.34,1.56,0.64,1) forwards',
        'glow-pulse':  'glowPulse 0.7s ease-out forwards',
        'card-flash':  'cardFlash 0.9s ease-out forwards',
        'shimmer':     'shimmer 2s infinite',
        'coin-shine':  'coinShine 2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
