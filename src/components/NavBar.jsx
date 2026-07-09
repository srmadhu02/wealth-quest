import { NavLink, useNavigate } from 'react-router-dom'
import { signOutUser } from '../lib/userService.js'

const links = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/avatar', label: 'Avatar' },
  { to: '/quests', label: 'Quests' },
  { to: '/goals', label: 'Goals' },
  { to: '/skill-tree', label: 'Skill tree' },
]

export default function NavBar() {
  const navigate = useNavigate()

  async function handleSwitchAccount() {
    if (!confirm('Start a fresh quest? This signs out of the current account on this browser.')) return
    await signOutUser()
    navigate('/')
  }

  return (
    <header className="border-b border-white/10">
      <div className="max-w-5xl mx-auto px-4 py-3 sm:py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0">
        <span className="font-display text-gold text-lg sm:text-xl tracking-wide">Wealth Quest</span>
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
          <button
            onClick={handleSwitchAccount}
            className="text-sm font-medium text-parchment/40 hover:text-alert transition-colors whitespace-nowrap"
          >
            New quest
          </button>
        </nav>
      </div>
    </header>
  )
}