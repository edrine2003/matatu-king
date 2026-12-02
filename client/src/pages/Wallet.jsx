import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../lib/api'
import { toast } from '../store/uiStore'

const TOPUP_OPTIONS = [100, 500, 1000, 5000]

export default function Wallet() {
  const [amount, setAmount] = useState(500)
  const [showLedger, setShowLedger] = useState(false)
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['wallet'],
    queryFn: () => api.get('/wallet'),
  })

  const { data: ledgerData } = useQuery({
    queryKey: ['wallet-ledger'],
    queryFn: () => api.get('/wallet/ledger'),
    enabled: showLedger,
  })

  const topup = useMutation({
    mutationFn: amt => api.post('/wallet/topup', { amount: amt }),
    onSuccess: () => { qc.invalidateQueries(['wallet']); qc.invalidateQueries(['me']); toast.success('Demo credits added!') },
    onError: e => toast.error(e.message),
  })

  const wallet = data?.wallet

  return (
    <div className="page">
      <div className="container" style={{ paddingTop: '1.5rem', paddingBottom: '2rem', maxWidth: 640 }}>

        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <span className="badge badge-green" style={{ marginBottom: '0.75rem' }}>DEMO MODE</span>
          <h2 className="font-display"><span className="gradient-text">WALLET</span></h2>
          <p className="text-sm text-secondary">Practice balance — no real money involved</p>
        </div>

        {/* Balance card */}
        <div
          className="card"
          style={{
            marginBottom: '1.5rem',
            background: 'linear-gradient(135deg, rgba(16,185,129,0.12) 0%, rgba(34,211,238,0.06) 100%)',
            border: '1px solid rgba(16,185,129,0.3)',
            textAlign: 'center',
            padding: '2.5rem 1.5rem',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div style={{
            position: 'absolute', top: -60, right: -60,
            width: 200, height: 200, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(16,185,129,0.15) 0%, transparent 70%)',
            pointerEvents: 'none',
          }} />
          <div className="text-sm text-secondary" style={{ marginBottom: '0.5rem' }}>Demo Balance</div>
          <div style={{ fontSize: '3.5rem', fontWeight: 900, color: 'var(--green)', lineHeight: 1, marginBottom: '0.5rem' }}>
            {isLoading ? '…' : (wallet?.demoBalance ?? 0).toLocaleString()}
          </div>
          <span className="badge badge-green">POINTS</span>
          <p className="text-xs text-muted" style={{ marginTop: '1rem' }}>
            🔒 For entertainment only · Real-money gaming requires regulatory approval
          </p>
        </div>

        {/* Top up */}
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>Add Demo Credits</h3>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            {TOPUP_OPTIONS.map(n => (
              <button
                key={n}
                className={`btn btn-sm ${amount === n ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setAmount(n)}
              >
                +{n.toLocaleString()}
              </button>
            ))}
          </div>
          <div className="flex-center gap-sm">
            <input
              className="input"
              type="number" min="1" max="10000"
              value={amount}
              onChange={e => setAmount(Math.min(10000, Math.max(1, Number(e.target.value) || 0)))}
              style={{ maxWidth: 130 }}
            />
            <button
              className="btn btn-success"
              onClick={() => topup.mutate(amount)}
              disabled={topup.isPending || amount <= 0}
            >
              {topup.isPending ? <span className="spinner spinner-sm" /> : `Add ${amount.toLocaleString()} pts`}
            </button>
          </div>
        </div>

        {/* Ledger toggle */}
        <div style={{ marginTop: '1.5rem' }}>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setShowLedger(s => !s)}
          >
            {showLedger ? '▲ Hide' : '▼ Show'} Full Audit Ledger
          </button>

          {showLedger && ledgerData?.ledger?.length > 0 && (
            <div className="flex-col gap-xs" style={{ marginTop: '0.75rem' }}>
              {ledgerData.ledger.map(e => (
                <div key={e.id} className="card" style={{ padding: '0.65rem 1rem', fontSize: '0.78rem' }}>
                  <div className="flex-between">
                    <div>
                      <span className="font-semibold">{e.description}</span>
                      <span className="badge badge-muted text-xs" style={{ marginLeft: '0.4rem' }}>{e.type}</span>
                    </div>
                    <span style={{ color: e.type.includes('debit') ? 'var(--red)' : 'var(--green)', fontWeight: 700 }}>
                      {e.type.includes('debit') ? '-' : '+'}{e.amount.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-xs text-muted" style={{ marginTop: '0.2rem' }}>
                    {e.balanceBefore.toLocaleString()} → {e.balanceAfter.toLocaleString()} pts
                    {' · '}{new Date(e.createdAt).toLocaleString('en-UG')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        {/* Recent activity */}
        <h3 style={{ marginBottom: '0.75rem', marginTop: '1.5rem' }}>Recent Activity</h3>
        {isLoading ? (
          <div className="flex-center" style={{ padding: '2rem' }}><span className="spinner" /></div>
        ) : !wallet || wallet.transactions.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🧾</div>
            No transactions yet.
          </div>
        ) : (
          <div className="flex-col gap-xs">
            {wallet.transactions.map(t => (
              <div
                key={t.id}
                className="card"
                style={{
                  padding: '0.75rem 1rem',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                }}
              >
                <div>
                  <div className="text-sm font-semibold">{t.description}</div>
                  <div className="text-xs text-muted">
                    {new Date(t.createdAt).toLocaleString('en-UG', { dateStyle: 'medium', timeStyle: 'short' })}
                  </div>
                </div>
                <span
                  className="font-bold text-lg"
                  style={{ color: t.type === 'credit' ? 'var(--green)' : 'var(--red)' }}
                >
                  {t.type === 'credit' ? '+' : '-'}{t.amount.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}