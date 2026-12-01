import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import useAuthStore from '../store/authStore'

const TABS = [
  { key: 'overall', label: 'Overall',  emoji: '⭐' },
  { key: 'matatu',  label: 'Matatu',   emoji: '🃏' },
  { key: 'ludo',    label: 'Ludo',     emoji: '🎲' },
  { key: 'chess',   label: 'Chess',    emoji: '♟️' },
]

const MEDALS = ['🥇','🥈','🥉']

export default function Leaderboard() {
  const [tab, setTab] = useState('overall')
  const me = useAuthStore(s => s.user)

  const { data, isLoading } = useQuery({
    queryKey: ['leaderboard', tab],
    queryFn: () => api.get(`/leaderboard${tab !== 'overall' ? `?game=${tab}` : ''}`),
  })
  const entries = data?.leaderboard || []

  return (
    <div className="page">
      <div className="container" style={{ paddingTop: '1.5rem', paddingBottom: '2rem', maxWidth: 760 }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <span className="badge badge-gold" style={{ marginBottom: '0.75rem' }}>GLOBAL RANKINGS</span>
          <h2 className="font-display">
            <span className="gradient-text">LEADERBOARD</span>
          </h2>
          <p className="text-sm text-secondary">Top players ranked by ELO rating</p>
        </div>

        {/* Top 3 podium */}
        {entries.length >= 3 && tab === 'overall' && (
          <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '2rem', alignItems: 'flex-end', justifyContent: 'center' }}>
            {[entries[1], entries[0], entries[2]].map((e, i) => {
              const heights = [110, 140, 90]
              const pos = i === 1 ? 0 : i === 0 ? 1 : 2
              const cols = ['rgba(148,163,184,0.15)', 'rgba(252,211,77,0.15)', 'rgba(217,119,6,0.15)']
              const borders = ['rgba(148,163,184,0.4)', 'rgba(252,211,77,0.5)', 'rgba(217,119,6,0.4)']
              return (
                <div key={e.player.id} style={{ flex: 1, textAlign: 'center' }}>
                  <div
                    className="card"
                    style={{
                      height: heights[i],
                      display: 'flex', flexDirection: 'column',
                      alignItems: 'center', justifyContent: 'flex-end',
                      paddingBottom: '0.75rem',
                      background: cols[pos],
                      border: `1.5px solid ${borders[pos]}`,
                    }}
                  >
                    <span className="avatar" style={{ background: e.player.avatar?.color, width: 36, height: 36, fontSize: '1rem' }}>
                      {e.player.avatar?.emoji}
                    </span>
                    <div style={{ fontSize: '1.2rem', marginTop: '0.25rem' }}>{MEDALS[pos]}</div>
                    <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {e.player.username}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--cyan)' }}>{e.rating}</div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Tabs */}
        <div className="tabs" style={{ marginBottom: '1.25rem' }}>
          {TABS.map(t => (
            <button key={t.key} className={`tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
              {t.emoji} {t.label}
            </button>
          ))}
        </div>

        {/* List */}
        {isLoading ? (
          <div className="flex-center" style={{ padding: '3rem' }}><span className="spinner spinner-lg" /></div>
        ) : entries.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🏆</div>
            No ranked players yet. Play a match to appear here!
          </div>
        ) : (
          <div className="flex-col gap-xs">
            {entries.map(e => {
              const isMe = e.player.id === me?.id
              return (
                <div
                  key={e.player.id}
                  className="card"
                  style={{
                    padding: '0.75rem 1rem',
                    display: 'flex', alignItems: 'center', gap: '1rem',
                    background: isMe ? 'rgba(139,92,246,0.1)' : 'var(--bg-card)',
                    border: isMe ? '1.5px solid rgba(139,92,246,0.4)' : '1px solid var(--border)',
                  }}
                >
                  {/* Rank */}
                  <span style={{
                    width: 32, textAlign: 'center', flexShrink: 0,
                    fontWeight: 800, fontSize: '0.9rem',
                    color: e.rank <= 3 ? ['#FCD34D','#94A3B8','#D97706'][e.rank-1] : 'var(--text-muted)',
                  }}>
                    {e.rank <= 3 ? MEDALS[e.rank-1] : e.rank}
                  </span>

                  {/* Player */}
                  <span className="avatar avatar-sm" style={{ background: e.player.avatar?.color }}>
                    {e.player.avatar?.emoji}
                  </span>
                  <span className="font-semibold" style={{ flex: 1, color: isMe ? 'var(--purple-lt)' : 'var(--text-primary)' }}>
                    {e.player.username}
                    {isMe && <span className="badge badge-purple text-xs" style={{ marginLeft: '0.4rem' }}>You</span>}
                  </span>

                  {/* Stats */}
                  <div className="flex-center gap-sm" style={{ flexShrink: 0 }}>
                    <span className="text-sm">
                      <span style={{ color: 'var(--green)', fontWeight: 600 }}>{e.gameWins}W</span>
                      <span className="text-muted"> / {e.totalLosses}L</span>
                    </span>
                    <span className="badge badge-cyan">{e.rating} ELO</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
