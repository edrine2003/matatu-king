/**
 * StreakBadge — displays current win streak with fire animation.
 */
export default function StreakBadge({ streak = 0, best = 0, size = 'md' }) {
  if (streak === 0 && best === 0) return null

  const isHot   = streak >= 3
  const isOnFire = streak >= 5

  const sizes = {
    sm: { badge: 28, font: '0.65rem', emoji: '0.9rem' },
    md: { badge: 40, font: '0.75rem', emoji: '1.1rem' },
    lg: { badge: 56, font: '0.9rem',  emoji: '1.4rem' },
  }
  const s = sizes[size] || sizes.md

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <div
        style={{
          width: s.badge, height: s.badge,
          borderRadius: '50%',
          background: isOnFire
            ? 'linear-gradient(135deg, #EF4444, #F59E0B)'
            : isHot
            ? 'linear-gradient(135deg, #F59E0B, #EAB308)'
            : 'rgba(255,255,255,0.08)',
          border: `1.5px solid ${isOnFire ? '#EF4444' : isHot ? '#F59E0B' : 'var(--border)'}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: s.emoji,
          boxShadow: isOnFire
            ? '0 0 16px rgba(239,68,68,0.5)'
            : isHot
            ? '0 0 12px rgba(245,158,11,0.4)'
            : 'none',
          animation: isOnFire ? 'glow-pulse 2s ease infinite' : 'none',
        }}
      >
        {isOnFire ? '🔥' : isHot ? '⚡' : '💪'}
      </div>
      <div>
        <div style={{ fontSize: s.font, fontWeight: 800, color: isOnFire ? '#F87171' : isHot ? '#FCD34D' : 'var(--text-secondary)', lineHeight: 1 }}>
          {streak} win streak
        </div>
        {best > 0 && (
          <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
            Best: {best}
          </div>
        )}
      </div>
    </div>
  )
}
