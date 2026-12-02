import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getSocket } from '../lib/socket'
import api from '../lib/api'
import useAuthStore from '../store/authStore'
import { toast } from '../store/uiStore'

export default function Friends() {
  const user = useAuthStore(s => s.user)
  const navigate = useNavigate()
  const [friendships, setFriendships] = useState(null)
  const [onlineIds,   setOnlineIds]   = useState([])
  const [addUsername, setAddUsername] = useState('')
  const [addError,    setAddError]    = useState('')

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return
    const refresh = list => setFriendships(list)
    socket.emit('friends:list', refresh)
    socket.on('friends:newRequest', ({ friendship }) => {
      toast.info(`New friend request from ${friendship.user.username}!`)
      socket.emit('friends:list', refresh)
    })
    socket.on('friends:responded', () => socket.emit('friends:list', refresh))
    socket.on('friends:removed',   () => socket.emit('friends:list', refresh))
    socket.on('presence:online', ids => setOnlineIds(ids))
    return () => {
      socket.off('friends:newRequest')
      socket.off('friends:responded')
      socket.off('friends:removed')
    }
  }, [])

  const sendRequest = e => {
    e.preventDefault()
    if (!addUsername.trim()) return
    setAddError('')
    const socket = getSocket()
    socket.emit('friends:request', { username: addUsername.trim() }, res => {
      if (res?.error) return setAddError(res.error)
      toast.success(`Friend request sent to ${addUsername.trim()}!`)
      setAddUsername('')
      socket.emit('friends:list', list => setFriendships(list))
    })
  }

  const respond = (friendshipId, action) => {
    const socket = getSocket()
    socket.emit('friends:respond', { friendshipId, action }, () => {
      socket.emit('friends:list', list => setFriendships(list))
    })
  }

  const remove = friendshipId => {
    const socket = getSocket()
    socket.emit('friends:remove', { friendshipId }, () => {
      socket.emit('friends:list', list => setFriendships(list))
    })
  }

  const invite = async friend => {
    try {
      const data = await api.post('/rooms', { gameType: 'matatu', isPrivate: true })
      const socket = getSocket()
      socket?.emit('room:invite', { friendId: friend.user.id, roomCode: data.room.code })
      toast.success(`Room ${data.room.code} created — ${friend.user.username} invited!`)
      navigate(`/room/${data.room.code}`)
    } catch (err) {
      toast.error(err.message)
    }
  }

  const blockUser = async (userId, username) => {
    if (!window.confirm(`Block ${username}? They won't be able to message you or see your profile.`)) return
    try {
      await api.post(`/blocks/${userId}`)
      toast.success(`${username} has been blocked`)
      const socket = getSocket()
      socket.emit('friends:list', list => setFriendships(list))
    } catch (err) {
      toast.error(err.message)
    }
  }

  const reportUser = async (userId, username) => {
    const reason = window.prompt(`Report ${username}. Reason:\n(cheating / harassment / inappropriate_name / spam / other)`)
    if (!reason) return
    const validReasons = ['cheating', 'harassment', 'inappropriate_name', 'spam', 'other']
    const r = validReasons.includes(reason.trim().toLowerCase()) ? reason.trim().toLowerCase() : 'other'
    try {
      await api.post(`/reports/${userId}`, { reason: r, details: `Reported from friends list` })
      toast.success(`${username} has been reported. Our team will review it.`)
    } catch (err) {
      toast.error(err.message)
    }
  }

  if (!friendships) return (
    <div className="flex-center" style={{ minHeight: '60vh' }}>
      <span className="spinner spinner-lg" />
    </div>
  )

  const accepted = friendships.filter(f => f.status === 'accepted')
  const incoming = friendships.filter(f => f.status === 'pending' && f.direction === 'received')
  const outgoing = friendships.filter(f => f.status === 'pending' && f.direction === 'sent')

  return (
    <div className="page">
      <div className="container" style={{ paddingTop: '1.5rem', paddingBottom: '2rem', maxWidth: 640 }}>

        <div style={{ marginBottom: '2rem' }}>
          <span className="badge badge-purple" style={{ marginBottom: '0.75rem' }}>SOCIAL</span>
          <h2 className="font-display"><span className="gradient-text">FRIENDS</span></h2>
          <p className="text-sm text-secondary">Add friends and invite them to private matches</p>
        </div>

        {/* Add friend */}
        <form
          onSubmit={sendRequest}
          className="card"
          style={{
            marginBottom: '1.5rem',
            display: 'flex', gap: '0.75rem', flexWrap: 'wrap',
            background: 'rgba(139,92,246,0.05)',
            border: '1px solid rgba(139,92,246,0.2)',
          }}
        >
          <input
            className="input"
            style={{ flex: 1, minWidth: 160 }}
            placeholder="Search by username…"
            value={addUsername}
            onChange={e => { setAddUsername(e.target.value); setAddError('') }}
          />
          <button className="btn btn-primary btn-sm" type="submit">Send Request</button>
          {addError && <span className="form-error w-full">⚠️ {addError}</span>}
        </form>

        {/* Incoming requests */}
        {incoming.length > 0 && (
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <h3>Requests</h3>
              <span className="badge badge-red">{incoming.length}</span>
            </div>
            <div className="flex-col gap-sm">
              {incoming.map(f => (
                <div key={f.id} className="card card-glow-purple flex-between">
                  <div className="flex-center gap-sm">
                    <span className="avatar avatar-sm" style={{ background: f.user.avatar?.color }}>
                      {f.user.avatar?.emoji}
                    </span>
                    <span className="font-semibold">{f.user.username}</span>
                  </div>
                  <div className="flex-center gap-xs">
                    <button className="btn btn-success btn-sm" onClick={() => respond(f.id, 'accept')}>Accept</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => respond(f.id, 'reject')}>Reject</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Friends list */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <h3>Friends</h3>
            <span className="badge badge-muted">{accepted.length}</span>
            {accepted.filter(f => onlineIds.includes(f.user.id)).length > 0 && (
              <span className="badge badge-live text-xs">
                {accepted.filter(f => onlineIds.includes(f.user.id)).length} online
              </span>
            )}
          </div>

          {accepted.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">👥</div>
              <div className="font-semibold" style={{ marginBottom: '0.5rem' }}>No friends yet</div>
              <p>Search for a player above to send a friend request.</p>
            </div>
          ) : (
            <div className="flex-col gap-sm">
              {accepted.map(f => {
                const isOnline = onlineIds.includes(f.user.id)
                return (
                  <div key={f.id} className="card flex-between">
                    <div className="flex-center gap-sm">
                      <div style={{ position: 'relative' }}>
                        <span className="avatar avatar-sm" style={{ background: f.user.avatar?.color }}>
                          {f.user.avatar?.emoji}
                        </span>
                        {isOnline && (
                          <span style={{
                            position: 'absolute', bottom: 0, right: 0,
                            width: 8, height: 8, borderRadius: '50%',
                            background: 'var(--green)',
                            border: '1.5px solid var(--bg-card)',
                            boxShadow: '0 0 6px var(--green)',
                          }} />
                        )}
                      </div>
                      <div>
                        <div className="font-semibold text-sm">{f.user.username}</div>
                        <div className="text-xs" style={{ color: isOnline ? 'var(--green)' : 'var(--text-muted)' }}>
                          {isOnline ? '● Online' : 'Offline'}
                        </div>
                      </div>
                    </div>
                    <div className="flex-center gap-xs">
                      <button className="btn btn-primary btn-sm" onClick={() => invite(f)}>
                        Invite
                      </button>
                      <Link to={`/messages`} className="btn btn-ghost btn-sm" onClick={() => {}}>
                        💬
                      </Link>
                      <button className="btn btn-ghost btn-sm" title="Report" onClick={() => reportUser(f.user.id, f.user.username)}>⚑</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => remove(f.id)}>✕</button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Outgoing */}
        {outgoing.length > 0 && (
          <div>
            <h3 style={{ marginBottom: '0.75rem' }}>Pending Sent ({outgoing.length})</h3>
            <div className="flex-col gap-sm">
              {outgoing.map(f => (
                <div key={f.id} className="card flex-between" style={{ opacity: 0.7 }}>
                  <div className="flex-center gap-sm">
                    <span className="avatar avatar-sm" style={{ background: f.user.avatar?.color }}>
                      {f.user.avatar?.emoji}
                    </span>
                    <div>
                      <div className="font-semibold text-sm">{f.user.username}</div>
                      <span className="badge badge-muted text-xs">Awaiting response</span>
                    </div>
                  </div>
                  <button className="btn btn-ghost btn-sm" onClick={() => remove(f.id)}>Cancel</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
