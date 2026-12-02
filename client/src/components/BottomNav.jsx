import { NavLink } from 'react-router-dom'

const items = [
  { to: '/dashboard',  icon: '⌂',  label: 'Home',       end: true },
  { to: '/lobby',      icon: '🎮',  label: 'Games' },
  { to: '/challenges', icon: '🎯',  label: 'Missions' },
  { to: '/friends',    icon: '👥',  label: 'Friends' },
  { to: '/messages',   icon: '💬',  label: 'Messages' },
]

export default function BottomNav() {
  return (
    <nav className="bottom-nav">
      {items.map(i => (
        <NavLink
          key={i.to}
          to={i.to}
          end={i.end}
          className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
        >
          <span className="bottom-nav-icon">{i.icon}</span>
          {i.label}
        </NavLink>
      ))}
    </nav>
  )
}
