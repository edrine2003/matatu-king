import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import api from '../lib/api'
import useAuthStore from '../store/authStore'
import { getSocket } from '../lib/socket'
import { toast } from '../store/uiStore'
import CreateRoomModal from '../components/CreateRoomModal'
import MatchmakingModal from '../components/MatchmakingModal'
import VsBotModal from '../components/VsBotModal'

const GAMES = [
  { slug: 'all',    label: 'All',    emoji: '🎮', color: null },
  { slug: 'matatu', label: 'Matatu', emoji: '🃏', color: '#F59E0B', grad: 'linear-gradient(135deg,#F59E0B,#EF4444)', players: '2–4' },
  { slug: 'ludo',   label: 'Ludo',   emoji: '🎲', color: '#10B981', grad: 'linear-gradient(135deg,#10B981,#22D3EE)', players: '2–4' },
  { slug: 'chess',  label: 'Chess',  emoji: '♟️', color: '#8B5CF6', grad: 'linear-gradient(135deg,#8B5CF6,#3B82F6)', players: '2' },
]

function gameColor(slug) { return GAMES.find(g => g.slug === slug)?.color || '#8B5CF6' }
function gameEmoji(slug) { return GAMES.find(g => g.slug === slug)?.emoji || '🎮' }
function gameGrad(slug)  { return GAMES.find(g => g.slug === slug)?.grad  || 'var(--grad-primary)' }

export default function Lobby() {
  const [params, setParams] = useSearchParams()
  const game = params.get('game') || 'all'
  const setGame = g => setParams(g === 'all' ? {} : { game: g })

  const [showCreate, setShowCreate] = useState(false)
  const [showVsBot,  setShowVsBot]  = useState(false)
  const [mmGame,     setMmGame]     = useState(null)
  const [joinCode,   setJoinCode]   = useState('')
  const [joinErr,    setJoinErr]    = useState('')
  const [joining,    setJoining]    = useState(false)

  const navigate = useNavigate()
  const user = useAuthStore(s => s.user)

  const { data, isLoading } = useQuery({
    queryKey: ['lobby', game],
    queryFn: () => api.get(`/rooms/lobby${game !== 'all' ? `?gameType=${game}` : ''}`),
    refetchInterval: 10000,
  })
  const rooms = data?.rooms || []

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return
    const handler = ({ roomCode, gameType, from }) => {
      toast.info(`${from.username} invited you to a ${gameType} room! Code: ${roomCode}`)
    }
    socket.on('room:invited', handler)
    return () => socket.off('room:invited', handler)
  }, [])

  const handleJoinCode = async e => {
    e.preventDefault()
    if (!joinCode.trim()) return
    setJoining(true); setJoinErr('')
    try {
      const data = await api.post(`/rooms/join/${joinCode.trim().toUpperCase()}`)
      navigate(`/room/${data.room.code}`)
    } catch (err) {
      setJoinErr(err.message)
    } finally {
      setJoining(false)
    }
  }

  const handleJoinRoom = async code => {
    try {
      await api.post(`/rooms/join/${code}`)
      navigate(`/room/${code}`)
    } catch (err) {
      toast.error(err.message)
    }
  }

  return (
    <div className="page">
      <div className="container" style={{ paddingTop: '1.5rem', paddingBottom: '2rem' }}>

        {/* Header */}
        <div className="flex-between" style={{ marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2 className="font-display" style={{ marginBottom: '0.2rem' }}>
              <span className="gradient-text">GAME LOBBY</span>
            </h2>
            <p className="text-sm text-secondary">Find opponents or challenge the computer</p>
          </div>
          <div className="flex-center gap-sm">
            <button className="btn btn-secondary btn-sm" onClick={() => setShowVsBot(true)}>
              🤖 vs Computer
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
              + Create Room
            </button>
          </div>
        </div>

        {/* Join by code */}
        <form
          onSubmit={handleJoinCode}
          className="card"
          style={{
            marginBottom: '1.25rem',
            display: 'flex', gap: '0.75rem', flexWrap: 'wrap',
            background: 'rgba(34,211,238,0.04)',
            border: '1px solid rgba(34,211,238,0.2)',
          }}
        >
          <input
            className="input"
            style={{ flex: 1, minWidth: 160 }}
            placeholder="Enter room code (e.g. ABC123)"
            value={joinCode}
            onChange={e => { setJoinCode(e.target.value.toUpperCase()); setJoinErr('') }}
            maxLength={8}
          />
          <button className="btn btn-cyan btn-sm" disabled={joining}>
            {joining ? <span className="spinner spinner-sm" /> : '🔑 Join Room'}
          </button>
          {joinErr && <span className="form-error w-full">{joinErr}</span>}
        </form>

        {/* Quick Match */}
        <h3 style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ color: 'var(--cyan)' }}>⚡</span> Quick Match
        </h3>
        <div className="grid-3" style={{ marginBottom: '1.75rem', gap: '0.75rem' }}>
          {GAMES.filter(g => g.slug !== 'all').map(g => (
            <button
              key={g.slug}
              className="card card-hover"
              style={{
                textAlign: 'center', border: `1px solid ${g.color}33`,
                background: `linear-gradient(135deg, ${g.color}0D 0%, var(--bg-card) 60%)`,
                cursor: 'pointer',
              }}
              onClick={() => setMmGame(g.slug)}
            >
              <div style={{
                width: 44, height: 44,
                background: g.grad,
                borderRadius: 'var(--radius-md)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1.5rem',
                margin: '0 auto 0.6rem',
                boxShadow: `0 4px 12px ${g.color}44`,
              }}>
                {g.emoji}
              </div>
              <div className="font-semibold font-display" style={{ fontSize: '0.82rem', letterSpacing: '0.05em', color: g.color }}>
                {g.label}
              </div>
              <div className="text-xs text-muted" style={{ marginTop: '0.2rem' }}>Find opponent</div>
            </button>
          ))}
        </div>

        {/* Filter tabs */}
        <div className="tabs" style={{ marginBottom: '1rem' }}>
          {GAMES.map(g => (
            <button
              key={g.slug}
              className={`tab ${game === g.slug ? 'active' : ''}`}
              onClick={() => setGame(g.slug)}
            >
              {g.emoji} {g.label}
            </button>
          ))}
        </div>

        {/* Open rooms */}
        <div className="flex-between" style={{ marginBottom: '0.75rem' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="online-dot online-dot-sm" />
            Open Rooms
          </h3>
          <span className="badge badge-muted text-xs">{rooms.length} available</span>
        </div>

        {isLoading ? (
          <div className="flex-center" style={{ padding: '3rem' }}>
            <span className="spinner spinner-lg" />
          </div>
        ) : rooms.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🎮</div>
            <div className="font-semibold" style={{ marginBottom: '0.5rem' }}>No open rooms right now</div>
            <p>Use Quick Match to find an opponent, or create a private room for friends.</p>
            <button className="btn btn-primary btn-sm" style={{ marginTop: '1rem' }} onClick={() => setShowCreate(true)}>
              + Create Room
            </button>
          </div>
        ) : (
          <div className="flex-col gap-sm">
            {rooms.map(r => {
              const gc = gameColor(r.gameType)
              const gg = gameGrad(r.gameType)
              return (
                <div
                  key={r.id}
                  className="card"
                  style={{
                    borderLeft: `3px solid ${gc}`,
                    background: `linear-gradient(135deg, ${gc}08 0%, var(--bg-card) 60%)`,
                    display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap',
                  }}
                >
                  <div style={{
                    width: 40, height: 40, flexShrink: 0,
                    background: gg,
                    borderRadius: 'var(--radius-sm)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '1.2rem',
                  }}>
                    {gameEmoji(r.gameType)}
                  </div>

                  <div style={{ flex: 1, minWidth: 120 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span className="font-semibold" style={{ textTransform: 'capitalize' }}>
                        {r.gameType}
                      </span>
                      <span className="badge badge-muted text-xs">{r.code}</span>
                      {r.isFull && <span className="badge badge-red text-xs">Full</span>}
                    </div>
                    <div className="text-xs text-secondary">
                      Host: {r.createdBy.username} · {r.members.length}/{r.maxPlayers} players
                    </div>
                    {r.members.length > 0 && (
                      <div style={{ display: 'flex', gap: '0.25rem', marginTop: '0.3rem' }}>
                        {r.members.map(m => (
                          <span
                            key={m.id}
                            className="avatar avatar-sm"
                            title={m.username}
                            style={{ background: m.avatar?.color, width: 22, height: 22, fontSize: '0.65rem' }}
                          >
                            {m.avatar?.emoji}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    className="btn btn-sm"
                    style={{ background: gg, color: '#fff', border: 'none', flexShrink: 0 }}
                    disabled={r.isFull}
                    onClick={() => handleJoinRoom(r.code)}
                  >
                    {r.isFull ? 'Full' : 'Join →'}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {showCreate && (
        <CreateRoomModal
          onClose={() => setShowCreate(false)}
          onCreated={code => navigate(`/room/${code}`)}
        />
      )}
      {mmGame && (
        <MatchmakingModal
          gameType={mmGame}
          onClose={() => setMmGame(null)}
          onMatched={code => { setMmGame(null); navigate(`/room/${code}`) }}
        />
      )}
      {showVsBot && <VsBotModal onClose={() => setShowVsBot(false)} />}
    </div>
  )
}
