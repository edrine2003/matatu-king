import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../lib/api'
import { toast } from '../store/uiStore'

export default function ForgotPassword() {
  const [step, setStep] = useState('request') // 'request' | 'reset'
  const [login, setLogin] = useState('')
  const [token, setToken] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [devToken, setDevToken] = useState(null)
  const [error, setError] = useState('')

  const requestReset = async e => {
    e.preventDefault()
    if (!login.trim()) return setError('Enter your phone number or username')
    setLoading(true); setError('')
    try {
      const data = await api.post('/auth/password/request', { login })
      if (data.devToken) setDevToken(data.devToken)
      toast.success('Reset code sent! Check your phone or email.')
      setStep('reset')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const resetPassword = async e => {
    e.preventDefault()
    if (password.length < 6) return setError('Password must be at least 6 characters')
    if (password !== confirm) return setError('Passwords do not match')
    if (!token.trim()) return setError('Enter the reset code')
    setLoading(true); setError('')
    try {
      await api.post('/auth/password/reset', { token: token.toUpperCase(), password })
      toast.success('Password changed! You can now log in.')
      setStep('done')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="flex-center"
      style={{
        minHeight: 'calc(100dvh - 60px)',
        padding: '2rem 1rem',
        background: 'radial-gradient(ellipse 60% 50% at 50% 0%, rgba(59,130,246,0.1) 0%, transparent 60%)',
      }}
    >
      <div style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: 56, height: 56,
            background: 'linear-gradient(135deg, #3B82F6, #22D3EE)',
            borderRadius: 'var(--radius-md)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '1.5rem', margin: '0 auto 1rem',
            boxShadow: '0 0 24px rgba(59,130,246,0.4)',
          }}>
            🔑
          </div>
          <h2 className="font-display" style={{ marginBottom: '0.25rem' }}>
            {step === 'done' ? 'Password Reset!' : 'Reset Password'}
          </h2>
          <p className="text-sm text-secondary">
            {step === 'request' && 'Enter your phone number or username'}
            {step === 'reset'   && 'Enter the reset code and your new password'}
            {step === 'done'    && 'Your password has been updated'}
          </p>
        </div>

        <div className="card card-glass" style={{ padding: '2rem' }}>
          {error && (
            <div style={{
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: 'var(--radius-sm)', padding: '0.65rem 1rem',
              marginBottom: '1rem', color: 'var(--red)', fontSize: '0.85rem',
            }}>
              ⚠️ {error}
            </div>
          )}

          {step === 'request' && (
            <form onSubmit={requestReset} className="flex-col gap-md">
              <div className="input-group">
                <label className="input-label">Phone, Username or Email</label>
                <input
                  className="input"
                  placeholder="0771234567 or YourUsername"
                  value={login}
                  onChange={e => { setLogin(e.target.value); setError('') }}
                />
              </div>
              <button className="btn btn-primary btn-block btn-lg" disabled={loading}>
                {loading ? <span className="spinner spinner-sm" /> : 'Send Reset Code'}
              </button>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={resetPassword} className="flex-col gap-md">
              {devToken && (
                <div style={{
                  background: 'rgba(34,211,238,0.1)', border: '1px solid rgba(34,211,238,0.3)',
                  borderRadius: 'var(--radius-sm)', padding: '0.65rem 1rem', fontSize: '0.85rem',
                }}>
                  <div className="text-xs text-muted" style={{ marginBottom: '0.25rem' }}>Dev mode — your reset code:</div>
                  <div className="font-bold" style={{ color: 'var(--cyan)', letterSpacing: '0.15em', fontSize: '1.1rem' }}>{devToken}</div>
                </div>
              )}
              <div className="input-group">
                <label className="input-label">Reset Code</label>
                <input
                  className="input"
                  placeholder="8-character code"
                  value={token}
                  onChange={e => { setToken(e.target.value.toUpperCase()); setError('') }}
                  maxLength={8}
                  style={{ letterSpacing: '0.1em', fontFamily: 'monospace' }}
                />
              </div>
              <div className="input-group">
                <label className="input-label">New Password</label>
                <input className="input" type="password" placeholder="Min. 6 characters" value={password} onChange={e => setPassword(e.target.value)} />
              </div>
              <div className="input-group">
                <label className="input-label">Confirm Password</label>
                <input className="input" type="password" placeholder="Repeat password" value={confirm} onChange={e => setConfirm(e.target.value)} />
              </div>
              <button className="btn btn-primary btn-block btn-lg" disabled={loading}>
                {loading ? <span className="spinner spinner-sm" /> : 'Reset Password'}
              </button>
              <button type="button" className="btn btn-ghost btn-sm btn-block" onClick={() => setStep('request')}>
                ← Try a different account
              </button>
            </form>
          )}

          {step === 'done' && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✅</div>
              <p className="text-secondary text-sm" style={{ marginBottom: '1.5rem' }}>
                You can now sign in with your new password.
              </p>
              <Link to="/login" className="btn btn-primary btn-block btn-lg">
                Go to Login →
              </Link>
            </div>
          )}

          <div className="separator" style={{ margin: '1.5rem 0' }} />
          <p className="text-sm text-secondary" style={{ textAlign: 'center' }}>
            Remembered it? <Link to="/login" className="font-semibold" style={{ color: 'var(--cyan)' }}>Sign in →</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
