import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getSocket } from '../lib/socket'
import { toast } from '../store/uiStore'

const GAMES = [
  { slug: 'matatu', label: 'Matatu', emoji: '🃏', grad: 'linear-gradient(135deg,#F59E0B,#EF4444)', color: '#F59E0B' },
  { slug: 'ludo',   label: 'Ludo',   emoji: '🎲', grad: 'linear-gradient(135deg,#10B981,#22D3EE)', color: '#10B981' },
  { slug: 'chess',  label: 'Chess',  emoji: '♟️', grad: 'linear-gradient(135deg,#8B5CF6,#3B82F6)', color: '#8B5CF6' },
]

const DIFFICULTIES = [
  { key: 'easy',   label: '😊 Easy',   desc: 'Random moves — perfect for beginners',     color: 'var(--green)' },
  { key: 'medium', label: '🧠 Medium', desc: 'Smart play — a decent challenge',           color: 'var(--gold)' },
  { key: 'hard',   label: '💀 Hard',   desc: 'Strategic — will punish every mistake',    color: 'var(--red)' },
]

const ROUTES = {
  matatu: c => `/play/matatu/${c}`,
  ludo:   c => `/play/ludo/${c}`,
  chess:  c => `/play/chess/${c}`,
}

export default function VsBotModal({ onClose }) {
  const [gameType,   setGameType]   = useState('matatu')
  const [difficulty, setDifficulty] = useState('medium')
  const [loading,    setLoading]    = useState(false)
  const navigate = useNavigate()

  const start = () => {
    const socket = getSocket()
    if (!socket) { toast.error('Not connected — please refresh'); return }
    setLoading(true)
    socket.emit('game:vsBot', { gameType, difficulty }, res => {
      setLoading(false)
      if (res?.error) { toast.error(res.error); return }
      toast.success(`Playing vs ${res.botName}!`)
      onClose()
      navigate(ROUTES[gameType](res.roomCode))
    })
    setTimeout(() => { setLoading(false) }, 10000)
  }

  const selGame = GAMES.find(g => g.slug === gameType)

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>

        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div style={{
            width: 56, height: 56,
            background: 'linear-gradient(135deg, #6366F1, #22D3EE)',
            borderRadius: 'var(--radius-md)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.6rem', margin: '0 auto 0.75rem',
            boxShadow: '0 0 20px rgba(99,102,241,0.4)',
          }}>
            🤖
          </div>
          <h3 className="font-display" style={{ letterSpacing: '0.05em', marginBottom: '0.25rem' }}>
            VS COMPUTER
          </h3>
          <p className="text-sm text-secondary">Instant match · No waiting for opponents</p>
        </div>

        {/* Game */}
        <span className="input-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Choose Game</span>
        <div className="grid-3" style={{ marginBottom: '1.25rem', gap: '0.5rem' }}>
          {GAMES.map(g => (
            <button
              key={g.slug}
              onClick={() => setGameType(g.slug)}
              style={{
                padding: '0.75rem 0.5rem',
                borderRadius: 'var(--radius-md)',
                border: gameType === g.slug ? `2px solid ${g.color}` : '1px solid var(--border)',
                background: gameType === g.slug ? `${g.color}12` : 'var(--bg-raised)',
                textAlign: 'center', cursor: 'pointer',
                transition: 'all var(--fast)',
              }}
            >
              <div style={{ fontSize: '1.4rem' }}>{g.emoji}</div>
              <div className="text-xs font-semibold" style={{ marginTop: '0.3rem', color: gameType === g.slug ? g.color : 'var(--text-secondary)' }}>
                {g.label}
              </div>
            </button>
          ))}
        </div>

        {/* Difficulty */}
        <span className="input-label" style={{ display: 'block', marginBottom: '0.5rem' }}>Difficulty</span>
        <div className="flex-col gap-xs" style={{ marginBottom: '1.5rem' }}>
          {DIFFICULTIES.map(d => (
            <button
              key={d.key}
              onClick={() => setDifficulty(d.key)}
              style={{
                padding: '0.7rem 1rem',
                borderRadius: 'var(--radius-sm)',
                border: difficulty === d.key ? `1.5px solid ${d.color}` : '1px solid var(--border)',
                background: difficulty === d.key ? `${d.color}12` : 'var(--bg-raised)',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                cursor: 'pointer', transition: 'all var(--fast)',
              }}
            >
              <span className="font-semibold text-sm">{d.label}</span>
              <span className="text-xs text-secondary">{d.desc}</span>
            </button>
          ))}
        </div>

        <button
          className="btn btn-block btn-lg"
          style={{ background: selGame?.grad, color: '#fff', border: 'none', fontWeight: 700 }}
          onClick={start}
          disabled={loading}
        >
          {loading
            ? <><span className="spinner spinner-sm" /> Setting up…</>
            : '▶ Start Game'}
        </button>
      </div>
    </div>
  )
}
