import { useEffect, useRef, useState } from 'react'
import { getSocket } from '../lib/socket'

const LABELS = { matatu: 'Matatu 🃏', ludo: 'Ludo 🎲', chess: 'Chess ♟️' }
const GRADS  = {
  matatu: 'linear-gradient(135deg,#F59E0B,#EF4444)',
  ludo:   'linear-gradient(135deg,#10B981,#22D3EE)',
  chess:  'linear-gradient(135deg,#8B5CF6,#3B82F6)',
}

export default function MatchmakingModal({ gameType, onClose, onMatched }) {
  const [elapsed, setElapsed] = useState(0)
  const matched = useRef(false)

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return
    const onWaiting = () => {}
    const onMatch = ({ room }) => {
      if (matched.current) return
      matched.current = true
      onMatched(room.code)
    }
    const onError = ({ error }) => { alert(error); onClose() }
    socket.on('matchmaking:waiting', onWaiting)
    socket.on('matchmaking:matched', onMatch)
    socket.on('matchmaking:error', onError)
    socket.emit('matchmaking:join', { gameType })
    const timer = setInterval(() => setElapsed(e => e + 1), 1000)
    return () => {
      clearInterval(timer)
      socket.off('matchmaking:waiting', onWaiting)
      socket.off('matchmaking:matched', onMatch)
      socket.off('matchmaking:error', onError)
      if (!matched.current) socket.emit('matchmaking:leave')
    }
  }, [gameType])

  return (
    <div className="overlay">
      <div className="modal" style={{ textAlign: 'center', maxWidth: 380 }}>
        {/* Pulsing circle */}
        <div style={{ position: 'relative', width: 80, height: 80, margin: '0 auto 1.25rem' }}>
          <div style={{
            position: 'absolute', inset: 0,
            borderRadius: '50%',
            background: GRADS[gameType],
            opacity: 0.2,
            animation: 'glow-pulse 2s ease infinite',
          }} />
          <div style={{
            position: 'absolute', inset: 8,
            borderRadius: '50%',
            background: GRADS[gameType],
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.6rem',
            boxShadow: '0 0 24px rgba(139,92,246,0.4)',
          }}>
            🔎
          </div>
        </div>

        <h3 className="font-display" style={{ letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
          Finding Opponent
        </h3>
        <p className="text-secondary text-sm" style={{ marginBottom: '0.25rem' }}>
          {LABELS[gameType]}
        </p>
        <div className="badge badge-cyan" style={{ marginBottom: '1.5rem' }}>
          {elapsed}s elapsed
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '4px', marginBottom: '1.5rem' }}>
          {[0,1,2].map(i => (
            <div key={i} style={{
              width: 8, height: 8, borderRadius: '50%',
              background: 'var(--cyan)',
              animation: `pulse 1.2s ease ${i * 0.2}s infinite`,
            }} />
          ))}
        </div>

        <p className="text-xs text-muted" style={{ marginBottom: '1.25rem' }}>
          You'll be matched with the next available player automatically.
        </p>
        <button className="btn btn-ghost btn-sm btn-block" onClick={onClose}>Cancel</button>
      </div>
    </div>
  )
}
