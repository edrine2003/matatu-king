import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import useAuthStore from '../store/authStore'
import api from '../lib/api'
import { toast } from '../store/uiStore'
import NotificationSettings from '../components/NotificationSettings'

const AVATARS = Array.from({ length: 12 }, (_, i) => i)
const EMOJIS  = ['🦁','🐅','🦅','🐘','🦍','🦏','🐆','🦓','🦒','🐃','🦜','🐊']
const COLORS  = ['#F59E0B','#10B981','#3B82F6','#8B5CF6','#EF4444','#14B8A6','#EAB308','#22C55E','#6366F1','#EC4899','#0EA5E9','#F97316']

function XPBar({ xpPercent, xpThisLevel, xpNeeded }) {
  return (
    <div>
      <div className="flex-between" style={{ marginBottom: '0.4rem' }}>
        <span className="text-xs text-secondary">XP Progress</span>
        <span className="text-xs" style={{ color: 'var(--purple-lt)' }}>{xpThisLevel} / {xpNeeded}</span>
      </div>
      <div className="xp-bar-track">
        <div className="xp-bar-fill" style={{ width: `${xpPercent}%` }} />
      </div>
    </div>
  )
}

function AchievementBadge({ ach }) {
  return (
    <div
      title={ach.description}
      style={{
        padding: '0.6rem 0.75rem',
        background: ach.earned ? 'rgba(139,92,246,0.12)' : 'rgba(255,255,255,0.03)',
        border: `1px solid ${ach.earned ? 'rgba(139,92,246,0.4)' : 'var(--border)'}`,
        borderRadius: 'var(--radius-sm)',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        gap: '0.3rem',
        opacity: ach.earned ? 1 : 0.4,
        filter: ach.earned ? 'none' : 'grayscale(1)',
        transition: 'all var(--mid)',
        minWidth: 90,
      }}
    >
      <span style={{ fontSize: '1.4rem' }}>{ach.icon}</span>
      <span className="text-xs font-semibold" style={{ textAlign: 'center', color: ach.earned ? 'var(--text-primary)' : 'var(--text-muted)' }}>
        {ach.name}
      </span>
      {ach.earned && (
        <span className="text-xs" style={{ color: 'var(--purple-lt)', fontSize: '0.65rem' }}>
          +{ach.xpReward} XP
        </span>
      )}
    </div>
  )
}

export default function Profile() {
  const user   = useAuthStore(s => s.user)
  const setUser = useAuthStore(s => s.setUser)
  const qc     = useQueryClient()

  const [editing, setEditing] = useState(false)
  const [form,    setForm]    = useState({ bio: '', avatarIndex: 0 })

  const { data: profileData } = useQuery({
    queryKey: ['me'],
    queryFn: () => api.get('/users/me'),
  })
  const { data: achData } = useQuery({
    queryKey: ['achievements'],
    queryFn: () => api.get('/achievements'),
  })

  const profile = profileData?.user || user
  const stats   = profile?.stats
  const achievements = achData?.achievements || []
  const earned  = achievements.filter(a => a.earned)

  const startEdit = () => {
    setForm({ bio: profile.bio || '', avatarIndex: profile.avatar?.index ?? 0 })
    setEditing(true)
  }

  const mutation = useMutation({
    mutationFn: body => api.patch('/users/me', body),
    onSuccess: data => {
      setUser(data.user)
      qc.invalidateQueries(['me'])
      setEditing(false)
      toast.success('Profile updated!')
    },
    onError: err => toast.error(err.message),
  })

  const gameRows = [
    { key: 'matatu', label: '🃏 Matatu', grad: 'linear-gradient(135deg,#F59E0B,#EF4444)', color: '#F59E0B' },
    { key: 'ludo',   label: '🎲 Ludo',   grad: 'linear-gradient(135deg,#10B981,#22D3EE)', color: '#10B981' },
    { key: 'chess',  label: '♟️ Chess',  grad: 'linear-gradient(135deg,#8B5CF6,#3B82F6)', color: '#8B5CF6' },
  ]

  if (!profile) return null

  return (
    <div className="page">
      <div className="container" style={{ paddingTop: '1.5rem', paddingBottom: '2rem', maxWidth: 640 }}>

        {/* ── Profile card ── */}
        <div
          className="card"
          style={{
            marginBottom: '1.5rem',
            background: 'linear-gradient(135deg, rgba(139,92,246,0.1) 0%, rgba(34,211,238,0.05) 100%)',
            border: '1px solid rgba(139,92,246,0.3)',
          }}
        >
          {editing ? (
            <div className="flex-col gap-md">
              <h3>Edit Profile</h3>
              <div className="input-group">
                <span className="input-label">Avatar</span>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {AVATARS.map(i => (
                    <button key={i} type="button"
                      onClick={() => setForm(p => ({ ...p, avatarIndex: i }))}
                      style={{
                        width: 36, height: 36, borderRadius: '50%',
                        background: COLORS[i],
                        border: `2px solid ${form.avatarIndex === i ? '#fff' : 'transparent'}`,
                        outline: form.avatarIndex === i ? `2px solid ${COLORS[i]}` : 'none',
                        outlineOffset: 2,
                        fontSize: '0.9rem', cursor: 'pointer',
                        transform: form.avatarIndex === i ? 'scale(1.2)' : 'scale(1)',
                        transition: 'transform 150ms var(--spring)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      {EMOJIS[i]}
                    </button>
                  ))}
                </div>
              </div>
              <div className="input-group">
                <label className="input-label">Bio</label>
                <textarea
                  className="input"
                  rows={3}
                  maxLength={200}
                  placeholder="Tell other players about yourself…"
                  value={form.bio}
                  onChange={e => setForm(p => ({ ...p, bio: e.target.value }))}
                />
                <span className="text-xs text-muted">{form.bio.length}/200</span>
              </div>
              <div className="flex-center gap-sm" style={{ justifyContent: 'flex-end' }}>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>Cancel</button>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => mutation.mutate({ bio: form.bio, avatarIndex: Number(form.avatarIndex) })}
                  disabled={mutation.isPending}
                >
                  {mutation.isPending ? <span className="spinner spinner-sm" /> : 'Save Changes'}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
                <span
                  className="avatar avatar-xl"
                  style={{
                    background: profile.avatar?.color,
                    border: '3px solid rgba(139,92,246,0.5)',
                    boxShadow: '0 0 24px rgba(139,92,246,0.3)',
                  }}
                >
                  {profile.avatar?.emoji}
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
                    <h2 style={{ marginBottom: 0 }}>{profile.username}</h2>
                    {stats?.level && (
                      <span className="badge badge-purple">Lvl {stats.level}</span>
                    )}
                  </div>
                  <p style={{ fontSize: '0.88rem', marginBottom: '0.5rem' }}>
                    {profile.bio || <span className="text-muted">No bio yet.</span>}
                  </p>
                  <p className="text-xs text-muted">
                    Joined {new Date(profile.createdAt).toLocaleDateString('en-UG', { year: 'numeric', month: 'long' })}
                  </p>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={startEdit}>Edit</button>
              </div>

              {stats && (
                <XPBar
                  xpPercent={stats.xpPercent}
                  xpThisLevel={stats.xpThisLevel}
                  xpNeeded={stats.xpNeeded}
                />
              )}
            </div>
          )}
        </div>

        {/* ── Stats overview ── */}
        <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
          {[
            { label: 'ELO',      value: stats?.rating     ?? 1000, color: 'var(--cyan)',      icon: '⭐' },
            { label: 'Wins',     value: stats?.totalWins  ?? 0,    color: 'var(--green)',     icon: '🏆' },
            { label: 'Losses',   value: stats?.totalLosses ?? 0,   color: 'var(--red)',       icon: '💀' },
            { label: 'Streak',   value: stats?.winStreak  ?? 0,    color: 'var(--gold)',      icon: '🔥' },
          ].map(s => (
            <div key={s.label} className="stat-block">
              <div style={{ fontSize: '1.1rem' }}>{s.icon}</div>
              <div className="stat-value" style={{ color: s.color, fontSize: '1.3rem' }}>{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        {/* ── Per-game stats ── */}
        <h3 style={{ marginBottom: '0.75rem' }}>Game Stats</h3>
        <div className="flex-col gap-sm" style={{ marginBottom: '1.5rem' }}>
          {gameRows.map(g => {
            const w = stats?.[g.key]?.wins   || 0
            const l = stats?.[g.key]?.losses || 0
            const total = w + l
            const pct   = total ? Math.round((w / total) * 100) : 0
            return (
              <div key={g.key} className="card" style={{ borderLeft: `3px solid ${g.color}` }}>
                <div className="flex-between" style={{ marginBottom: '0.5rem' }}>
                  <span className="font-semibold">{g.label}</span>
                  <span className="text-xs text-muted">{total} matches</span>
                </div>
                <div className="flex-between">
                  <span className="text-sm">
                    <span style={{ color: 'var(--green)', fontWeight: 600 }}>{w}W</span>
                    {' / '}
                    <span style={{ color: 'var(--red)', fontWeight: 600 }}>{l}L</span>
                  </span>
                  <span className="badge badge-purple">{pct}% win rate</span>
                </div>
              </div>
            )
          })}
        </div>

        {/* ── Achievements ── */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <h3>Achievements</h3>
            <span className="badge badge-gold">{earned.length} / {achievements.length}</span>
          </div>

          {achievements.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">🎖️</div>Play matches to earn achievements!</div>
          ) : (
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {achievements.map(a => <AchievementBadge key={a.key} ach={a} />)}
            </div>
          )}
        </div>

        {/* ── History shortcut ── */}
        <Link to="/history" className="btn btn-secondary btn-block" style={{ marginBottom: '1rem' }}>
          📋 View Match History
        </Link>

        {/* ── Notifications ── */}
        <NotificationSettings />
      </div>
    </div>
  )
}
