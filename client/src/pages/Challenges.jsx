/**
 * Challenges.jsx — Daily and weekly challenges with XP rewards.
 */
import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import api from '../lib/api'
import { getSocket } from '../lib/socket'
import { toast } from '../store/uiStore'
import { useQueryClient } from '@tanstack/react-query'

const GAME_EMOJI = { matatu: '🃏', ludo: '🎲', chess: '♟️', any: '🎮' }
const GAME_COLOR = { matatu: '#F59E0B', ludo: '#10B981', chess: '#8B5CF6', any: 'var(--cyan)' }

function timeLeft(until) {
  const diff = new Date(until) - Date.now()
  if (diff <= 0) return 'Expired'
  const h = Math.floor(diff / 3600000)
  const m = Math.floor((diff % 3600000) / 60000)
  if (h > 24) return `${Math.floor(h / 24)}d left`
  if (h > 0) return `${h}h ${m}m left`
  return `${m}m left`
}

function ChallengeCard({ c }) {
  const pct = Math.min(100, Math.round((c.progress / c.goal) * 100))
  const gc  = GAME_COLOR[c.gameType] || 'var(--cyan)'

  return (
    <div
      className="card"
      style={{
        borderLeft: `3px solid ${gc}`,
        background: c.completed
          ? 'rgba(16,185,129,0.06)'
          : `linear-gradient(135deg, ${gc}08 0%, var(--bg-card) 60%)`,
        opacity: c.completed ? 0.85 : 1,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Completed glow */}
      {c.completed && (
        <div style={{
          position: 'absolute', top: 0, right: 0,
          width: 60, height: 60,
          background: 'radial-gradient(circle, rgba(16,185,129,0.2), transparent)',
          pointerEvents: 'none',
        }} />
      )}

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
        {/* Icon */}
        <div style={{
          width: 44, height: 44, flexShrink: 0,
          background: `${gc}22`,
          border: `1px solid ${gc}44`,
          borderRadius: 'var(--radius-sm)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.3rem',
        }}>
          {GAME_EMOJI[c.gameType]}
        </div>

        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem', flexWrap: 'wrap' }}>
            <span className="font-semibold">{c.title}</span>
            <span className="badge badge-muted text-xs" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {c.type}
            </span>
            {c.completed && <span className="badge badge-green text-xs">✅ Done</span>}
          </div>
          <p style={{ fontSize: '0.82rem', marginBottom: '0.6rem' }}>{c.description}</p>

          {/* Progress bar */}
          <div style={{ marginBottom: '0.4rem' }}>
            <div className="xp-bar-track">
              <div
                className="xp-bar-fill"
                style={{
                  width: `${pct}%`,
                  background: c.completed
                    ? 'linear-gradient(90deg, var(--green), #22D3EE)'
                    : `linear-gradient(90deg, ${gc}, ${gc}aa)`,
                }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="text-xs text-secondary">
              {c.progress} / {c.goal} {c.metric}
            </span>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <span className="badge badge-purple text-xs">+{c.xpReward} XP</span>
              <span className="text-xs text-muted">{timeLeft(c.validUntil)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Challenges() {
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['challenges'],
    queryFn: () => api.get('/challenges'),
    refetchInterval: 60000,
  })

  // Listen for real-time challenge completions
  useEffect(() => {
    const socket = getSocket()
    if (!socket) return
    const handler = ({ title, xpReward }) => {
      toast.success(`🎯 Challenge complete: "${title}" +${xpReward} XP!`)
      qc.invalidateQueries(['challenges'])
      qc.invalidateQueries(['me'])
    }
    socket.on('challenge:completed', handler)
    return () => socket.off('challenge:completed', handler)
  }, [qc])

  const challenges  = data?.challenges || []
  const daily       = challenges.filter(c => c.type === 'daily')
  const weekly      = challenges.filter(c => c.type === 'weekly')
  const doneCount   = challenges.filter(c => c.completed).length
  const totalXp     = challenges.filter(c => c.completed).reduce((s, c) => s + c.xpReward, 0)

  return (
    <div className="page">
      <div className="container" style={{ paddingTop: '1.5rem', paddingBottom: '2rem', maxWidth: 700 }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <span className="badge badge-gold" style={{ marginBottom: '0.75rem' }}>CHALLENGES</span>
          <h2 className="font-display">
            Daily & Weekly <span className="gradient-text">Missions</span>
          </h2>
          <p className="text-secondary text-sm">Complete challenges to earn bonus XP and climb faster</p>
        </div>

        {/* Summary */}
        {challenges.length > 0 && (
          <div className="grid-3" style={{ marginBottom: '2rem', gap: '0.75rem' }}>
            <div className="stat-block">
              <div className="stat-value" style={{ color: 'var(--gold)' }}>{doneCount}</div>
              <div className="stat-label">Completed</div>
            </div>
            <div className="stat-block">
              <div className="stat-value" style={{ color: 'var(--purple-lt)' }}>{challenges.length - doneCount}</div>
              <div className="stat-label">Remaining</div>
            </div>
            <div className="stat-block">
              <div className="stat-value" style={{ color: 'var(--cyan)' }}>{totalXp}</div>
              <div className="stat-label">XP Earned Today</div>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="flex-center" style={{ padding: '3rem' }}><span className="spinner spinner-lg" /></div>
        ) : challenges.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🎯</div>
            <div className="font-semibold" style={{ marginBottom: '0.5rem' }}>No active challenges</div>
            <p>Challenges are refreshed daily and weekly. Check back soon!</p>
          </div>
        ) : (
          <>
            {/* Daily */}
            {daily.length > 0 && (
              <div style={{ marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <h3>🌅 Daily Challenges</h3>
                  <span className="badge badge-gold text-xs">Resets at midnight</span>
                </div>
                <div className="flex-col gap-sm">
                  {daily.map(c => <ChallengeCard key={c.id} c={c} />)}
                </div>
              </div>
            )}

            {/* Weekly */}
            {weekly.length > 0 && (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <h3>📅 Weekly Challenges</h3>
                  <span className="badge badge-purple text-xs">Resets on Monday</span>
                </div>
                <div className="flex-col gap-sm">
                  {weekly.map(c => <ChallengeCard key={c.id} c={c} />)}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
