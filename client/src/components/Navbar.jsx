import { Link, NavLink, useNavigate } from 'react-router-dom'
import useAuthStore from '../store/authStore'

const links = [
  { to: '/dashboard',   label: 'Dashboard', end: true },
  { to: '/lobby',       label: 'Games' },
  { to: '/challenges',  label: 'Challenges' },
  { to: '/tournaments', label: 'Tournaments' },
  { to: '/leaderboard', label: 'Rankings' },
  { to: '/friends',     label: 'Friends' },
  { to: '/messages',    label: 'Messages' },
  { to: '/wallet',      label: 'Wallet' },
]

export default function Navbar() {
  const user     = useAuthStore(s => s.user)
  const logout   = useAuthStore(s => s.logout)
  const navigate = useNavigate()

  return (
    <nav className="navbar">
      <div className="container navbar-inner">
        {/* Logo */}
        <Link to={user ? '/dashboard' : '/'} className="nav-logo">
          <div style={{
            width: 32, height: 32,
            borderRadius: 8,
            background: 'linear-gradient(135deg, #8B5CF6, #22D3EE)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1rem', fontWeight: 900,
            boxShadow: '0 0 12px rgba(139,92,246,0.5)',
          }}>
            PZ
          </div>
          <span className="nav-logo-text">PLAYZONE</span>
          <span className="text-xs" style={{
            color: 'var(--cyan)',
            marginLeft: '-0.3rem',
            fontWeight: 600,
            fontSize: '0.6rem',
            letterSpacing: '0.15em',
            alignSelf: 'flex-end',
            marginBottom: '2px',
          }}>
            UGANDA
          </span>
        </Link>

        {/* Desktop nav links */}
        {user && (
          <div className="nav-links">
            {links.map(l => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                {l.label}
              </NavLink>
            ))}
          </div>
        )}

        {/* Right side */}
        <div className="flex-center gap-sm">
          {user ? (
            <>
              {user.isGuest && (
                <Link to="/register" className="btn btn-cyan btn-sm" style={{ display: 'none' }}>
                  Save Progress
                </Link>
              )}
              <Link to="/profile" className="flex-center gap-sm" style={{ textDecoration: 'none' }}>
                <span
                  className="avatar avatar-sm"
                  style={{
                    background: user.avatar?.color || '#8B5CF6',
                    border: '2px solid rgba(139,92,246,0.5)',
                    boxShadow: '0 0 8px rgba(139,92,246,0.3)',
                  }}
                >
                  {user.avatar?.emoji}
                </span>
                <span className="nav-username text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {user.username}
                  {user.isGuest && (
                    <span className="badge badge-muted text-xs" style={{ marginLeft: '0.3rem' }}>Guest</span>
                  )}
                </span>
              </Link>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => { logout(); navigate('/') }}
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">Log In</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Sign Up</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
