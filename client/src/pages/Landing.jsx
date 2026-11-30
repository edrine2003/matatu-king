import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import useAuthStore from '../store/authStore'
import { toast } from '../store/uiStore'

const games = [
  { slug: 'matatu', emoji: '🃏', name: 'Matatu', desc: 'The classic Ugandan card game — shed your cards to win.', color: '#f59e0b', badge: 'Most Popular' },
  { slug: 'ludo',   emoji: '🎲', name: 'Ludo',   desc: 'Race your pieces home before your opponents do.',      color: '#10b981', badge: 'Up to 4 Players' },
  { slug: 'chess',  emoji: '♟️', name: 'Chess',  desc: 'The ultimate strategy game — outthink your rival.',    color: '#8b5cf6', badge: 'Rated' },
]

const features = [
  { icon: '⚡', title: 'Real-time Multiplayer', desc: 'Play live against friends or strangers worldwide.' },
  { icon: '🏆', title: 'Competitive Rankings', desc: 'Climb the leaderboard and earn your place at the top.' },
  { icon: '👥', title: 'Friend System', desc: 'Invite friends into private rooms for exclusive matches.' },
  { icon: '💳', title: 'Demo Wallet', desc: 'Practice your strategy with demo coins risk-free.' },
]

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
      toast.error('Could not start guest session')
    } finally {
      setLoading(false)
    }
  }
  return (
    <div>
      {/* Hero */}
      <section
        style={{
          minHeight: 'calc(100dvh - 60px)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: '3rem 1rem',
          background:
            'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(245,158,11,.12) 0%, transparent 65%)',
        }}
      >
        <span className="badge badge-gold" style={{ marginBottom: '1rem' }}>🇺🇬 Uganda's #1 Gaming Platform</span>
        <h1 style={{ marginBottom: '1rem', maxWidth: 600 }}>
          Play Your Game.<br />
          <span className="text-gold">Rule the Board.</span>
        </h1>
        <p style={{ maxWidth: 480, marginBottom: '2rem', fontSize: '1rem' }}>
          Compete in Matatu, Ludo and Chess against real players in real time.
          Join tournaments, climb rankings, and win big.
        </p>
        <div className="flex-center gap-sm" style={{ flexWrap: 'wrap' }}>
          <button
            className="btn btn-primary btn-lg"
            onClick={() => playAsGuest()}
            disabled={loading}
            style={{ minWidth: 180 }}
          >
            {loading ? <span className="spinner spinner-sm" /> : '🎮 Play Now — No Sign Up'}
          </button>
          <Link to="/register" className="btn btn-secondary btn-lg">Create Account</Link>
          <Link to="/login" className="btn btn-ghost btn-lg">Log In</Link>
        </div>

        {/* animated cards */}
        <div className="flex-center gap-md" style={{ marginTop: '3rem', flexWrap: 'wrap' }}>
          {['🃏', '🎲', '♟️'].map((e, i) => (
            <div
              key={i}
              className="card"
              style={{
                width: 72, height: 72,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '2rem',
                animation: `pulse 2s ease ${i * 0.4}s infinite`,
              }}
            >
              {e}
            </div>
          ))}
        </div>
      </section>

      {/* Games */}
      <section style={{ padding: '3rem 0' }}>
        <div className="container">
          <h2 style={{ textAlign: 'center', marginBottom: '0.5rem' }}>Three Games. One Platform.</h2>
          <p style={{ textAlign: 'center', marginBottom: '2rem' }}>
            Ugandan classics meet competitive multiplayer.
          </p>
          <div className="grid-3">
            {games.map((g) => (
              <div
                key={g.name}
                className="card card-hover"
                style={{ borderTop: `3px solid ${g.color}`, cursor: 'default' }}
              >
                <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>{g.emoji}</div>
                <div className="flex-center" style={{ gap: '0.5rem', marginBottom: '0.5rem', justifyContent: 'flex-start' }}>
                  <h3>{g.name}</h3>
                  <span className="badge badge-gold" style={{ fontSize: '0.68rem' }}>{g.badge}</span>
                </div>
                <p style={{ marginBottom: '1rem' }}>{g.desc}</p>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => playAsGuest(g.slug)}
                  disabled={loading}
                >
                  Play {g.name}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{ padding: '3rem 0', background: 'var(--bg-raised)' }}>
        <div className="container">
          <h2 style={{ textAlign: 'center', marginBottom: '2rem' }}>Everything You Need</h2>
          <div className="grid-2">
            {features.map((f) => (
              <div key={f.title} className="card" style={{ display: 'flex', gap: '1rem' }}>
                <span style={{ fontSize: '1.6rem', flexShrink: 0 }}>{f.icon}</span>
                <div>
                  <h3 style={{ marginBottom: '0.25rem' }}>{f.title}</h3>
                  <p>{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ padding: '4rem 1rem', textAlign: 'center' }}>
        <h2 style={{ marginBottom: '1rem' }}>Ready to Play?</h2>
        <p style={{ marginBottom: '2rem' }}>Join thousands of Ugandan players. It's free.</p>
        <Link to="/register" className="btn btn-primary btn-lg">Start Playing Now</Link>
      </section>
    </div>
  )
}
