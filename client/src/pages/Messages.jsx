/**
 * Messages.jsx — Private messaging (DMs) between friends.
 */
import { useState, useEffect, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import useAuthStore from '../store/authStore'
import { getSocket } from '../lib/socket'
import { toast } from '../store/uiStore'

function timeAgo(ts) {
  const diff = Date.now() - new Date(ts)
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  if (m < 1440) return `${Math.floor(m / 60)}h ago`
  return `${Math.floor(m / 1440)}d ago`
}

export default function Messages() {
  const me = useAuthStore(s => s.user)
  const qc = useQueryClient()
  const [activeId, setActiveId] = useState(null)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([])
  const [sending, setSending] = useState(false)
  const [searchQ, setSearchQ] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const msgEndRef = useRef(null)

  const { data: convData, isLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => api.get('/dm/conversations'),
    refetchInterval: 15000,
  })
  const conversations = convData?.conversations || []

  const { data: threadData } = useQuery({
    queryKey: ['dm', activeId],
    queryFn: () => api.get(`/dm/${activeId}`),
    enabled: !!activeId,
    onSuccess: d => setMessages(d.messages || []),
  })

  useEffect(() => {
    if (threadData?.messages) setMessages(threadData.messages)
  }, [threadData])

  // Real-time new messages
  useEffect(() => {
    const socket = getSocket()
    if (!socket) return
    const handler = msg => {
      if (msg.senderId === activeId || msg.senderId === me?.id) {
        setMessages(p => [...p, msg])
      }
      qc.invalidateQueries(['conversations'])
    }
    socket.on('dm:new', handler)
    return () => socket.off('dm:new', handler)
  }, [activeId, me?.id, qc])

  useEffect(() => {
    msgEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async e => {
    e.preventDefault()
    if (!input.trim() || !activeId) return
    setSending(true)
    try {
      await api.post(`/dm/${activeId}`, { content: input.trim() })
      setInput('')
      qc.invalidateQueries(['dm', activeId])
      qc.invalidateQueries(['conversations'])
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSending(false)
    }
  }

  const searchUsers = async q => {
    setSearchQ(q)
    if (q.length < 2) { setSearchResults([]); return }
    try {
      const data = await api.get(`/users/search?q=${encodeURIComponent(q)}`)
      setSearchResults(data.users || [])
    } catch {}
  }

  const activeConv = conversations.find(c => c.partner.id === activeId)

  return (
    <div className="page">
      <div className="container" style={{ paddingTop: '1.5rem', paddingBottom: '2rem' }}>
        <div style={{ marginBottom: '1.5rem' }}>
          <span className="badge badge-blue" style={{ marginBottom: '0.75rem' }}>SOCIAL</span>
          <h2 className="font-display"><span className="gradient-text">MESSAGES</span></h2>
        </div>

        <div style={{
          display: 'flex', gap: '1rem',
          height: 'calc(100dvh - 240px)',
          minHeight: 400,
        }}>
          {/* ── Sidebar ── */}
          <div style={{
            width: 260, flexShrink: 0,
            display: 'flex', flexDirection: 'column',
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
          }}>
            {/* Search */}
            <div style={{ padding: '0.75rem', borderBottom: '1px solid var(--border)' }}>
              <input
                className="input"
                placeholder="Search players…"
                value={searchQ}
                onChange={e => searchUsers(e.target.value)}
                style={{ fontSize: '0.82rem' }}
              />
              {searchResults.length > 0 && (
                <div style={{ marginTop: '0.4rem' }}>
                  {searchResults.map(u => (
                    <button
                      key={u.id}
                      onClick={() => { setActiveId(u.id); setSearchQ(''); setSearchResults([]) }}
                      style={{
                        width: '100%', display: 'flex', alignItems: 'center', gap: '0.5rem',
                        padding: '0.4rem 0.5rem', borderRadius: 6, cursor: 'pointer',
                        background: 'var(--bg-hover)', border: 'none',
                        color: 'var(--text-primary)', marginBottom: '0.25rem',
                      }}
                    >
                      <span className="avatar avatar-sm" style={{ background: u.avatar?.color, width: 24, height: 24, fontSize: '0.65rem' }}>
                        {u.avatar?.emoji}
                      </span>
                      <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>{u.username}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Conversation list */}
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {isLoading ? (
                <div className="flex-center" style={{ padding: '2rem' }}><span className="spinner" /></div>
              ) : conversations.length === 0 ? (
                <div className="empty-state" style={{ padding: '1.5rem' }}>
                  <div className="empty-icon">💬</div>
                  <p style={{ fontSize: '0.8rem' }}>Search for a player above to start a conversation</p>
                </div>
              ) : (
                conversations.map(c => (
                  <button
                    key={c.partner.id}
                    onClick={() => setActiveId(c.partner.id)}
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', gap: '0.6rem',
                      padding: '0.75rem 0.9rem', cursor: 'pointer',
                      background: activeId === c.partner.id ? 'rgba(34,211,238,0.1)' : 'transparent',
                      borderLeft: activeId === c.partner.id ? '3px solid var(--cyan)' : '3px solid transparent',
                      border: 'none', textAlign: 'left',
                      transition: 'all var(--fast)',
                    }}
                  >
                    <span className="avatar avatar-sm" style={{ background: c.partner.avatar?.color }}>
                      {c.partner.avatar?.emoji}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {c.partner.username}
                        </span>
                        {c.unread > 0 && (
                          <span style={{
                            background: 'var(--cyan)', color: '#000',
                            borderRadius: '50%', width: 16, height: 16,
                            fontSize: '0.6rem', fontWeight: 800,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            flexShrink: 0,
                          }}>
                            {c.unread}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {c.lastMessage.isMe ? 'You: ' : ''}{c.lastMessage.content}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* ── Message thread ── */}
          <div style={{
            flex: 1,
            display: 'flex', flexDirection: 'column',
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
          }}>
            {!activeId ? (
              <div className="flex-center flex-col gap-md" style={{ flex: 1, color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '3rem' }}>💬</div>
                <p className="text-sm">Select a conversation or search for a player</p>
              </div>
            ) : (
              <>
                {/* Header */}
                <div style={{
                  padding: '0.75rem 1rem',
                  borderBottom: '1px solid var(--border)',
                  display: 'flex', alignItems: 'center', gap: '0.6rem',
                }}>
                  {activeConv && (
                    <>
                      <span className="avatar avatar-sm" style={{ background: activeConv.partner.avatar?.color }}>
                        {activeConv.partner.avatar?.emoji}
                      </span>
                      <span className="font-semibold">{activeConv.partner.username}</span>
                    </>
                  )}
                </div>

                {/* Messages */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {messages.map(m => {
                    const isMe = m.senderId === me?.id
                    return (
                      <div key={m.id} style={{ display: 'flex', justifyContent: isMe ? 'flex-end' : 'flex-start' }}>
                        <div style={{
                          maxWidth: '70%',
                          padding: '0.5rem 0.9rem',
                          borderRadius: isMe ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                          background: isMe ? 'rgba(34,211,238,0.15)' : 'var(--bg-raised)',
                          border: `1px solid ${isMe ? 'rgba(34,211,238,0.3)' : 'var(--border)'}`,
                          fontSize: '0.85rem',
                          color: 'var(--text-primary)',
                        }}>
                          {m.content}
                          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '0.2rem', textAlign: isMe ? 'right' : 'left' }}>
                            {timeAgo(m.createdAt)}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                  <div ref={msgEndRef} />
                </div>

                {/* Input */}
                <form onSubmit={send} style={{ display: 'flex', borderTop: '1px solid var(--border)' }}>
                  <input
                    className="input"
                    style={{ flex: 1, border: 'none', borderRadius: 0, background: 'transparent' }}
                    placeholder="Type a message…"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    maxLength={500}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    style={{ borderRadius: 0, borderTopRightRadius: 'var(--radius-lg)', borderBottomRightRadius: 'var(--radius-lg)', margin: '0.25rem' }}
                    disabled={sending || !input.trim()}
                  >
                    {sending ? <span className="spinner spinner-sm" /> : 'Send'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
