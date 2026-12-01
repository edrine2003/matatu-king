import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import useAuthStore from '../store/authStore'
import { toast } from '../store/uiStore'
import api from '../lib/api'

const GAMES = [
  {
    slug: 'matatu', emoji: '🃏', name: 'MATATU', label: 'Card Arena',
    desc: 'The legendary Ugandan card game. Shed your hand, play specials, dominate the table.',
    color: '#F59E0B', glow: 'rgba(245,158,11,0.25)',
    grad: 'linear-gradient(135deg, #F59E0B, #EF4444)',
    badge: 'Most Popular', players: '2–4',
  },
  {
    slug: 'ludo', emoji: '🎲', name: 'LUDO', label: 'Strategy Arena',
    desc: 'Race all four pieces home. Capture rivals, land on safe squares, claim victory.',
    color: '#10B981', glow: 'rgba(16,185,129,0.25)',
    grad: 'linear-gradient(135deg, #10B981, #22D3EE)',
    badge: 'Up to 4 Players', players: '2–4',
  },
  {
    slug: 'chess', emoji: '♟️', name: 'CHESS', label: 'Elite Arena',
    desc: 'The ultimate mind sport. Outthink, outplay, outmanoeuvre. Rated matches with ELO.',
    color: '#8B5CF6', glow: 'rgba(139,92,246,0.25)',
    grad: 'linear-gradient(135deg, #8B5CF6, #3B82F6)',
    badge: 'Rated', players: '2',
  },
]

const FEATURES = [
  { icon: '⚡', title: 'Real-Time Multiplayer', desc: 'Play live against friends or random opponents anywhere in Uganda.' },
  { icon: '🤖', title: 'AI Opponents', desc: 'Practice against 3 difficulty levels of AI — Easy, Medium or Hard.' },
  { icon: '🏆', title: 'Competitive Rankings', desc: 'ELO-rated matches. Climb the leaderboard and earn your rank.' },
  { icon: '👥', title: 'Friends & Invites', desc: 'Add friends, create private rooms, send invites with a room code.' },
  { icon: '🎖️', title: 'Tournaments', desc: 'Enter single-elimination tournaments and compete for glory.' },
  { icon: '📱', title: 'Mobile First', desc: 'Designed for Ugandan phones. Runs smoothly on affordable Android devices.' },
]

function LiveCount() {
  const [count, setCount] = useState(null)
  useEffect(() => {
    api.get('/admin/sessions').then(d => {
      setCount(d.onlinePlayers || 0)
    }).catch(() => setCount(0))
  }, [])
  if (count === null) return null
  return (
    <div className="flex-center gap-sm" style={{ marginBottom: '1.5rem' }}>
      <span className="online-dot" style={{ width: 10, height: 10 }} />
      <span className="text-sm" style={{ color: 'var(--green)' }}>
        <strong>{count}</strong> players online now
      </span>
    </div>
  )
}

export default function Landing() {
  const loginAsGuest = useAuthStore(s => s.loginAsGuest)
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)

  const playAsGuest = async (gameType) => {
    setLoading(true)
    try {
      await loginAsGuest()
      navigate(gameType ? `/lobby?game=${gameType}` : '/lobby')
    } catch {
      toast.error('Could not start guest session — please try again')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ overflowX: 'hidden' }}>

      {/* ── Hero ────────────────────────────────────────────────────── */}
      <section
        style={{
          minHeight: 'calc(100dvh - 60px)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: '3rem 1rem',
          position: 'relative',
          background: `
            radial-gradient(ellipse 100% 80% at 50% -10%, rgba(139,92,246,0.18) 0%, transparent 60%),
            radial-gradient(ellipse 60% 40% at 80% 50%, rgba(34,211,238,0.07) 0%, transparent 50%),
            radial-gradient(ellipse 60% 40% at 20% 50%, rgba(59,130,246,0.07) 0%, transparent 50%)
          `,
        }}
      >
        {/* Animated grid background */}
        <div style={{
          position: 'absolute', inset: 0, opacity: 0.03,
          backgroundImage: `
            linear-gradient(rgba(139,92,246,1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(139,92,246,1) 1px, transparent 1px)
          `,
          backgroundSize: '48px 48px',
          pointerEvents: 'none',
        }} />

        {/* Badge */}
        <div className="badge badge-purple" style={{ marginBottom: '1.5rem', fontSize: '0.78rem', padding: '0.4rem 1rem' }}>
          🇺🇬 Uganda's Premier Gaming Platform
        </div>

        {/* Headline */}
        <h1
          className="font-display"
          style={{
            maxWidth: 700,
            marginBottom: '0.75rem',
            lineHeight: 1.1,
          }}
        >
          <span className="gradient-text">YOUR GAME.</span>
          <br />
          <span style={{ color: 'var(--text-primary)' }}>YOUR ARENA.</span>
          <br />
          <span className="glow-text-cyan">YOUR VICTORY.</span>
        </h1>

        <p style={{ maxWidth: 520, marginBottom: '1rem', fontSize: '1.05rem', color: 'var(--text-secondary)' }}>
          Challenge friends, compete with players across Uganda and experience
          Matatu, Ludo and Chess in one ultimate gaming destination.
        </p>

        <LiveCount />

        {/* CTA Buttons */}
        <div className="flex-center gap-sm" style={{ flexWrap: 'wrap', marginBottom: '2rem' }}>
          <button
            className="btn btn-primary btn-xl font-display"
            onClick={() => playAsGuest()}
            disabled={loading}
            style={{ letterSpacing: '0.08em', minWidth: 200 }}
          >
            {loading ? <span className="spinner spinner-sm" /> : '⚡ ENTER THE ARENA'}
          </button>
          <Link to="/register" className="btn btn-secondary btn-xl font-display" style={{ letterSpacing: '0.08em' }}>
            SIGN UP FREE
          </Link>
        </div>

        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          No account required · Play instantly as a guest · Save progress when you sign up
        </p>

        {/* Floating game icons */}
        <div className="flex-center gap-lg" style={{ marginTop: '3rem', flexWrap: 'wrap' }}>
          {GAMES.map((g, i) => (
            <button
              key={g.slug}
              onClick={() => playAsGuest(g.slug)}
              disabled={loading}
              style={{
                width: 72, height: 80,
                background: 'var(--bg-card)',
                border: `1px solid ${g.color}44`,
                borderRadius: 'var(--radius-lg)',
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                gap: '0.3rem',
                cursor: 'pointer',
                fontSize: '1.8rem',
                animation: `float ${2.5 + i * 0.4}s ease infinite`,
                boxShadow: `0 4px 20px ${g.glow}`,
                transition: 'transform var(--mid), box-shadow var(--mid)',
              }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow = `0 8px 32px ${g.glow}`; e.currentTarget.style.transform = 'translateY(-4px)' }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow = `0 4px 20px ${g.glow}`; e.currentTarget.style.transform = '' }}
            >
              {g.emoji}
              <span style={{ fontSize: '0.55rem', fontWeight: 700, color: g.color, letterSpacing: '0.05em' }}>
                {g.name}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* ── Games ───────────────────────────────────────────────────── */}
      <section style={{ padding: '5rem 0', position: 'relative' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent, rgba(139,92,246,0.04), transparent)', pointerEvents: 'none' }} />
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <span className="badge badge-cyan" style={{ marginBottom: '0.75rem' }}>THREE ARENAS</span>
            <h2 className="font-display" style={{ marginBottom: '0.5rem' }}>
              Three Games. <span className="gradient-text">One Platform.</span>
            </h2>
            <p style={{ maxWidth: 480, margin: '0 auto' }}>
              Ugandan classics meet competitive multiplayer technology.
            </p>
          </div>

          <div className="grid-3" style={{ gap: '1.5rem' }}>
            {GAMES.map(g => (
              <div
                key={g.slug}
                className="card card-hover"
                style={{
                  borderTop: `3px solid ${g.color}`,
                  background: `linear-gradient(160deg, rgba(${hexToRgb(g.color)},0.06) 0%, var(--bg-card) 60%)`,
                }}
              >
                {/* Header */}
                <div style={{
                  width: 56, height: 56,
                  background: g.grad,
                  borderRadius: 'var(--radius-md)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.8rem',
                  marginBottom: '1rem',
                  boxShadow: `0 4px 20px ${g.glow}`,
                }}>
                  {g.emoji}
                </div>

                <div className="flex-center gap-sm" style={{ justifyContent: 'flex-start', marginBottom: '0.5rem' }}>
                  <h3 className="font-display" style={{ fontSize: '1rem', color: g.color }}>
                    {g.name}
                  </h3>
                  <span className="badge badge-muted text-xs">{g.badge}</span>
                </div>

                <p style={{ marginBottom: '0.5rem', fontSize: '0.88rem' }}>{g.desc}</p>

                <div className="flex-between" style={{ marginBottom: '1rem' }}>
                  <span className="text-xs text-muted">👥 {g.players} players</span>
                  <span className="game-pill game-{g.slug}" style={{
                    '--game-color': g.color,
                    padding: '0.15rem 0.5rem',
                    fontSize: '0.65rem',
                  }}>
                    {g.label}
                  </span>
                </div>

                <button
                  className="btn btn-sm btn-block"
                  onClick={() => playAsGuest(g.slug)}
                  disabled={loading}
                  style={{
                    background: g.grad,
                    color: '#fff',
                    fontWeight: 700,
                    border: 'none',
                    boxShadow: `0 4px 16px ${g.glow}`,
                  }}
                >
                  Play {g.name}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ────────────────────────────────────────────────── */}
      <section style={{ padding: '5rem 0', background: 'rgba(17,21,40,0.5)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <span className="badge badge-purple" style={{ marginBottom: '0.75rem' }}>PLATFORM</span>
            <h2 className="font-display">
              Everything You Need to <span className="gradient-text">Win</span>
            </h2>
          </div>

          <div className="grid-3" style={{ gap: '1rem' }}>
            {FEATURES.map(f => (
              <div key={f.title} className="card glass-panel" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                <div style={{
                  width: 44, height: 44, flexShrink: 0,
                  background: 'rgba(139,92,246,0.15)',
                  border: '1px solid rgba(139,92,246,0.3)',
                  borderRadius: 'var(--radius-sm)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.3rem',
                }}>
                  {f.icon}
                </div>
                <div>
                  <div className="font-semibold" style={{ marginBottom: '0.25rem' }}>{f.title}</div>
                  <p style={{ fontSize: '0.83rem' }}>{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ────────────────────────────────────────────────── */}
      <section style={{
        padding: '5rem 1rem',
        textAlign: 'center',
        background: 'radial-gradient(ellipse 80% 60% at 50% 50%, rgba(139,92,246,0.12) 0%, transparent 70%)',
      }}>
        <span className="badge badge-cyan" style={{ marginBottom: '1.25rem' }}>FREE TO PLAY</span>
        <h2 className="font-display" style={{ marginBottom: '0.75rem' }}>
          Ready to <span className="gradient-text">Dominate</span>?
        </h2>
        <p style={{ marginBottom: '2rem', maxWidth: 420, margin: '0 auto 2rem' }}>
          Join thousands of Ugandan players. Create an account and start climbing the ranks today.
        </p>
        <div className="flex-center gap-sm" style={{ flexWrap: 'wrap' }}>
          <Link to="/register" className="btn btn-primary btn-xl font-display" style={{ letterSpacing: '0.08em' }}>
            CREATE FREE ACCOUNT
          </Link>
          <button
            className="btn btn-secondary btn-xl"
            onClick={() => playAsGuest()}
            disabled={loading}
          >
            {loading ? <span className="spinner spinner-sm" /> : 'Play as Guest'}
          </button>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────── */}
      <footer style={{
        borderTop: '1px solid var(--border)',
        padding: '2rem 0',
        background: 'var(--bg-raised)',
      }}>
        <div className="container">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem', justifyContent: 'space-between', marginBottom: '2rem' }}>
            {/* Brand */}
            <div style={{ maxWidth: 240 }}>
              <div className="nav-logo-text" style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>
                PLAYZONE UGANDA
              </div>
              <p style={{ fontSize: '0.82rem' }}>
                Uganda's premier multiplayer gaming platform. Play Matatu, Ludo and Chess with real opponents in real time.
              </p>
            </div>

            {/* Links */}
            <div style={{ display: 'flex', gap: '3rem', flexWrap: 'wrap' }}>
              <div>
                <div className="text-xs text-muted font-semibold" style={{ marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Games
                </div>
                {GAMES.map(g => (
                  <div key={g.slug} style={{ marginBottom: '0.4rem' }}>
                    <button
                      className="text-sm text-secondary"
                      onClick={() => playAsGuest(g.slug)}
                      style={{ background: 'none', transition: 'color var(--fast)' }}
                      onMouseEnter={e => e.currentTarget.style.color = 'var(--cyan)'}
                      onMouseLeave={e => e.currentTarget.style.color = ''}
                    >
                      {g.emoji} {g.name}
                    </button>
                  </div>
                ))}
              </div>

              <div>
                <div className="text-xs text-muted font-semibold" style={{ marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Platform
                </div>
                {[
                  { to: '/leaderboard', label: 'Leaderboard' },
                  { to: '/tournaments', label: 'Tournaments' },
                  { to: '/login',       label: 'Log In' },
                  { to: '/register',    label: 'Sign Up' },
                ].map(l => (
                  <div key={l.to} style={{ marginBottom: '0.4rem' }}>
                    <Link
                      to={l.to}
                      className="text-sm text-secondary"
                      style={{ transition: 'color var(--fast)' }}
                      onMouseEnter={e => e.currentTarget.style.color = 'var(--cyan)'}
                      onMouseLeave={e => e.currentTarget.style.color = ''}
                    >
                      {l.label}
                    </Link>
                  </div>
                ))}
              </div>

              <div>
                <div className="text-xs text-muted font-semibold" style={{ marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Legal
                </div>
                {['Privacy Policy', 'Terms of Service', 'Responsible Gaming', 'Support'].map(l => (
                  <div key={l} style={{ marginBottom: '0.4rem' }}>
                    <span className="text-sm text-secondary" style={{ cursor: 'default' }}>{l}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center' }}>
            <p className="text-xs text-muted">
              © 2026 PlayZone Uganda. All rights reserved. 🇺🇬 Made in Uganda.
            </p>
            <p className="text-xs text-muted">
              Demo mode · No real-money transactions · For entertainment only
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

// Helper to convert hex to rgb for rgba usage
function hexToRgb(hex) {
  const r = parseInt(hex.slice(1,3),16)
  const g = parseInt(hex.slice(3,5),16)
  const b = parseInt(hex.slice(5,7),16)
  return `${r},${g},${b}`
}
