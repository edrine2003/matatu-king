/**
 * VsBotModal — lets a player pick a game and difficulty to play vs the computer.
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getSocket } from '../lib/socket'
import { toast } from '../store/uiStore'

const GAMES = [
  { slug: 'matatu', label: 'Matatu', emoji: '🃏', color: '#f59e0b', desc: 'Ugandan card shedding game' },
  { slug: 'ludo',   label: 'Ludo',   emoji: '🎲', color: '#10b981', desc: 'Race your pieces home' },
  { slug: 'chess',  label: 'Chess',  emoji: '♟️', color: '#8b5cf6', desc: 'The classic strategy game' },
]

const DIFFICULTIES = [
  { key: 'easy',   label: '😊 Easy',   desc: 'Random moves — good for beginners' },
  { key: 'medium', label: '🧠 Medium', desc: 'Smart play — a decent challenge' },
  { key: 'hard',   label: '💀 Hard',   desc: 'Strategic — will punish mistakes' },
]

const GAME_ROUTES = {
  matatu: (code) => `/play/matatu/${code}`,
  ludo:   (code) => `/play/ludo/${code}`,
  chess:  (code) => `/play/chess/${code}`,
}

export default function VsBotModal({ onClose }) {
  const [gameType, setGameType] = useState('matatu')
  const [difficulty, setDifficulty] = useState('medium')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const start = () => {
    const socket = getSocket()
    if (!socket) { toast.error('Not connected — please refresh'); return }
    setLoading(true)
    socket.emit('game:vsBot', { gameType, difficulty }, (res) => {
      setLoading(false)
      if (res?.error) { toast.error(res.error); return }
      toast.success(`Playing vs ${res.botName}!`)
      onClose()
      navigate(GAME_ROUTES[gameType](res.roomCode))
    })
    // Timeout fallback
    setTimeout(() => { if (loading) { setLoading(false); toast.error('Timed out — try again') } }, 10000)
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 440 }}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <h3 style={{ marginBottom: '0.25rem' }}>🤖 Play vs Computer</h3>
        <p className="text-secondary text-sm" style={{ marginBottom: '1.25rem' }}>
          Instant match — no waiting for other players.
        </p>

        {/* Game picker */}
        <span className="input-label">Choose game</span>
        <div className="grid-3" style={{ margin: '0.5rem 0 1.25rem' }}>
          {GAMES.map(g => (
            <button key={g.slug} onClick={() => setGameType(g.slug)}
              className="card"
              style={{
                textAlign: 'center', cursor: 'pointer', padding: '0.75rem 0.5rem',
                border: gameType === g.slug ? `2px solid ${g.color}` : '1px solid var(--border)',
              }}
            >
              <div style={{ fontSize: '1.6rem' }}>{g.emoji}</div>
              <div className="text-xs font-semibold" style={{ marginTop: '0.25rem' }}>{g.label}</div>
            </button>
          ))}
        </div>

        {/* Difficulty */}
        <span className="input-label">Difficulty</span>
        <div className="flex-col gap-xs" style={{ margin: '0.5rem 0 1.5rem' }}>
          {DIFFICULTIES.map(d => (
            <button key={d.key} onClick={() => setDifficulty(d.key)}
              style={{
                padding: '0.6rem 0.9rem',
                borderRadius: 8,
                border: `1.5px solid ${difficulty === d.key ? 'var(--gold)' : 'var(--border)'}`,
                background: difficulty === d.key ? 'rgba(245,158,11,.1)' : 'var(--bg-raised)',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                cursor: 'pointer',
              }}
            >
              <span className="font-semibold text-sm">{d.label}</span>
              <span className="text-xs text-secondary">{d.desc}</span>
            </button>
          ))}
        </div>

        <button className="btn btn-primary btn-block btn-lg" onClick={start} disabled={loading}>
          {loading
            ? <><span className="spinner spinner-sm" /> Setting up game…</>
            : '▶ Start Game'}
        </button>
      </div>
    </div>
  )
}
