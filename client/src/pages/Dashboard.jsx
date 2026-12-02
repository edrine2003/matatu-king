import { Link } from 'react-router-dom'
import useAuthStore from '../store/authStore'
import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import StreakBadge from '../components/StreakBadge'

const GAMES = [
  { slug: 'matatu', name: 'Matatu', emoji: '🃏', grad: 'linear-gradient(135deg,#F59E0B,#EF4444)', color: '#F59E0B', desc: 'Ugandan card shedding game' },
  { slug: 'ludo',   name: 'Ludo',   emoji: '🎲', grad: 'linear-gradient(135deg,#10B981,#22D3EE)', color: '#10B981', desc: 'Race your pieces home' },
  { slug: 'chess',  name: 'Chess',  emoji: '♟️', grad: 'linear-gradient(135deg,#8B5CF6,#3B82F6)', color: '#8B5CF6', desc: 'The ultimate strategy game' },
]

function StatCard({ value, label, color = 'var(--cyan)', icon }) {
  return (
    <div className="stat-block">
      <div style={{ fontSize: '1.4rem', marginBottom: '0.3rem' }}>{icon}</div>
      <div className="stat-value" style={{ color }}>{value ?? '—'}</div>
      <div className="stat-label">{label}</div>
    </div>
  )
}

function XPBar({ xp = 0, level = 1 }) {
  const xpForNext = level * 500
  const pct = Math.min(100, Math.round((xp % xpForNext) / xpForNext * 100))
  return (
    <div>
      <div className="flex-between" style={{ marginBottom: '0.4rem' }}>
        <span className="text-xs text-secondary">Level {level}</span>
        <span className="text-xs" style={{ color: 'var(--purple-lt)' }}>{xp % xpForNext} / {xpForNext} XP</span>
      </div>
      <div className="xp-bar-track">
        <div className="xp-bar-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export default function Dashboard() {
  const user = useAuthStore(s => s.user)

  const { data } = useQuery({
    queryKey: ['me'],
    queryFn: () => api.get('/users/me'),
  })
  const profile = data?.user || user
  const stats  = profile?.stats
  const wallet = profile?.wallet

  const totalGames = (stats?.totalWins || 0) + (stats?.totalLosses || 0)
  const winRate = totalGames > 0
    ? Math.round((stats.totalWins / totalGames) * 100)
    : 0

  return (
    <div className="page">
      <div className="container" style={{ paddingTop: '1.5rem', paddingBottom: '2rem' }}>

        {/* ── Welcome banner ── */}
        <div
          className="card"
          style={{
            marginBottom: '1.5rem',
            background: 'linear-gradient(135deg, rgba(139,92,246,0.15) 0%, rgba(34,211,238,0.08) 100%)',
            border: '1px solid rgba(139,92,246,0.3)',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          {/* glow decoration */}
          <div style={{
            position: 'absolute', top: -40, right: -40,
            width: 180, height: 180,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(139,92,246,0.2) 0%, transparent 70%)',
            pointerEvents: 'none',
          }} />

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <span
              className="avatar avatar-xl"
              style={{
                background: profile?.avatar?.color || '#8B5CF6',
                border: '3px solid rgba(139,92,246,0.5)',
                boxShadow: '0 0 20px rgba(139,92,246,0.4)',
              }}
            >
              {profile?.avatar?.emoji}
            </span>
            <div style={{ flex: 1, minWidth: 160 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
                <h2 style={{ marginBottom: 0 }}>
                  Welcome, <span className="gradient-text">{profile?.username}</span>
                </h2>
                {profile?.isGuest && <span className="badge badge-muted">Guest</span>}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                <span className="badge badge-purple">⭐ {stats?.rating ?? 1000} ELO</span>
                <span className="badge badge-cyan">🎮 {totalGames} matches</span>
                {stats?.level && <span className="badge badge-gold">Lvl {stats.level}</span>}
                {!profile?.isGuest && (
                  <Link to="/profile" className="badge badge-muted" style={{ cursor: 'pointer' }}>
                    Edit Profile →
                  </Link>
                )}
              </div>
              {/* Win streak */}
              {stats?.winStreak > 0 && (
                <div style={{ marginBottom: '0.5rem' }}>
                  <StreakBadge streak={stats.winStreak} best={stats.bestStreak} size="sm" />
                </div>
              )}
              <XPBar xp={stats?.totalWins ? stats.totalWins * 100 : 0} level={Math.floor((stats?.totalWins || 0) / 5) + 1} />
            </div>
          </div>
        </div>

        {/* ── Stats row ── */}
        <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
          <StatCard icon="🏆" value={stats?.totalWins ?? 0}   label="Total Wins"   color="var(--cyan)" />
          <StatCard icon="💀" value={stats?.totalLosses ?? 0} label="Total Losses" color="var(--red)" />
          <StatCard icon="📊" value={`${winRate}%`}            label="Win Rate"     color="var(--green)" />
          <StatCard icon="⭐" value={stats?.rating ?? 1000}    label="ELO Rating"   color="var(--purple-lt)" />
        </div>

        {/* ── Wallet quick view ── */}
        {!profile?.isGuest && (
          <div
            className="card"
            style={{
              marginBottom: '1.5rem',
              background: 'linear-gradient(135deg, rgba(16,185,129,0.1) 0%, rgba(34,211,238,0.06) 100%)',
              border: '1px solid rgba(16,185,129,0.25)',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <span style={{ fontSize: '1.2rem' }}>💳</span>
                <span className="font-semibold">Demo Wallet</span>
                <span className="badge badge-green text-xs">DEMO</span>
              </div>
              <p className="text-sm">Your practice balance — no real money</p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--green)', lineHeight: 1 }}>
                {wallet ? wallet.demoBalance.toLocaleString() : '—'}
                <span style={{ fontSize: '0.75rem', marginLeft: '0.3rem', color: 'var(--text-muted)' }}>pts</span>
              </div>
              <Link to="/wallet" className="text-xs" style={{ color: 'var(--cyan)' }}>Manage →</Link>
            </div>
          </div>
        )}

        {/* ── Play now ── */}
        <div style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ color: 'var(--cyan)' }}>⚡</span> Play Now
          </h3>
          <div className="flex-col gap-sm">
            {GAMES.map(g => (
              <Link
                key={g.slug}
                to={`/lobby?game=${g.slug}`}
                className="card card-hover"
                style={{
                  display: 'flex', alignItems: 'center', gap: '1rem',
                  borderLeft: `3px solid ${g.color}`,
                  background: `linear-gradient(135deg, ${g.color}0D 0%, var(--bg-card) 60%)`,
                }}
              >
                <div style={{
                  width: 48, height: 48, flexShrink: 0,
                  background: g.grad,
                  borderRadius: 'var(--radius-md)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.5rem',
                  boxShadow: `0 4px 12px ${g.color}44`,
                }}>
                  {g.emoji}
                </div>
                <div style={{ flex: 1 }}>
                  <div className="font-semibold font-display" style={{ fontSize: '0.9rem', letterSpacing: '0.05em' }}>{g.name}</div>
                  <div className="text-xs text-secondary">{g.desc}</div>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
                  <span
                    className="btn btn-sm"
                    style={{ background: g.grad, color: '#fff', border: 'none', fontSize: '0.78rem' }}
                  >
                    Quick Play
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* ── Bottom grid ── */}
        <div className="grid-2">
          <Link to="/leaderboard" className="card card-hover" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🏆</div>
            <div className="font-semibold">Leaderboard</div>
            <p className="text-xs" style={{ marginTop: '0.25rem' }}>See your global ranking</p>
          </Link>
          <Link to="/tournaments" className="card card-hover" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🎖️</div>
            <div className="font-semibold">Tournaments</div>
            <p className="text-xs" style={{ marginTop: '0.25rem' }}>Compete in brackets</p>
          </Link>
          <Link to="/challenges" className="card card-hover" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🎯</div>
            <div className="font-semibold">Challenges</div>
            <p className="text-xs" style={{ marginTop: '0.25rem' }}>Daily &amp; weekly missions</p>
          </Link>
          <Link to="/friends" className="card card-hover" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>👥</div>
            <div className="font-semibold">Friends</div>
            <p className="text-xs" style={{ marginTop: '0.25rem' }}>Invite &amp; play together</p>
          </Link>
          <Link to="/messages" className="card card-hover" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>💬</div>
            <div className="font-semibold">Messages</div>
            <p className="text-xs" style={{ marginTop: '0.25rem' }}>Private chat</p>
          </Link>
          <Link to="/history" className="card card-hover" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📋</div>
            <div className="font-semibold">Match History</div>
            <p className="text-xs" style={{ marginTop: '0.25rem' }}>Review your past games</p>
          </Link>
        </div>
      </div>
    </div>
  )
}
