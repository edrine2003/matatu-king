/**
 * GuestSignupPrompt — shown after a guest finishes a game.
 * Encourages them to create an account to save their stats.
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useAuthStore from '../store/authStore'
import api from '../lib/api'
import { toast } from '../store/uiStore'
import { connectSocket } from '../lib/socket'

export default function GuestSignupPrompt({ onDismiss }) {
  const user = useAuthStore(s => s.user)
  const setUser = useAuthStore(s => s.setUser)
  const navigate = useNavigate()
  const [showing, setShowing] = useState('prompt') // 'prompt' | 'form'
  const [form, setForm] = useState({ email: '', username: user?.username || '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!user?.isGuest) return null

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const data = await api.post('/auth/register', {
        email: form.email,
        username: form.username,
        password: form.password,
        avatarIndex: user.avatar?.index ?? 0,
      })
      localStorage.setItem('pz_token', data.token)
      connectSocket(data.token)
      setUser(data.user)
      // Update auth store
      useAuthStore.setState({ token: data.token, user: data.user })
      toast.success('Account created! Your session continues.')
      onDismiss?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      position: 'fixed',
      bottom: '1.5rem',
      left: '50%',
      transform: 'translateX(-50%)',
      width: 'calc(100% - 2rem)',
      maxWidth: 420,
      background: '#1a2235',
      border: '1.5px solid var(--gold)',
      borderRadius: 16,
      padding: '1.25rem',
      zIndex: 300,
      boxShadow: '0 8px 32px rgba(0,0,0,.6)',
    }}>
      {showing === 'prompt' ? (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
            <div>
              <div className="font-bold" style={{ color: 'var(--gold)' }}>🏆 Save Your Progress!</div>
              <p className="text-sm text-secondary" style={{ marginTop: '0.2rem' }}>
                You're playing as a guest. Create a free account to save your stats, track wins, and climb the leaderboard.
              </p>
            </div>
            <button onClick={onDismiss} style={{ color: '#64748b', flexShrink: 0, marginLeft: '0.5rem' }}>✕</button>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => setShowing('form')}>
              Create Account
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/register')}>
              Full Sign Up
            </button>
            <button className="btn btn-ghost btn-sm" onClick={onDismiss}>
              Later
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="flex-between" style={{ marginBottom: '0.75rem' }}>
            <span className="font-bold text-gold">Create Account</span>
            <button onClick={() => setShowing('prompt')} style={{ color: '#64748b' }}>←</button>
          </div>
          {error && <p className="form-error" style={{ marginBottom: '0.5rem' }}>{error}</p>}
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <input className="input" type="email" placeholder="Email" value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
            <input className="input" placeholder="Username" value={form.username}
              onChange={e => setForm(p => ({ ...p, username: e.target.value }))} required />
            <input className="input" type="password" placeholder="Password (min 8 chars)" value={form.password}
              onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required />
            <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
              {loading ? <span className="spinner spinner-sm" /> : 'Create & Save Progress'}
            </button>
          </form>
        </>
      )}
    </div>
  )
}
