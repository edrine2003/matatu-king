import { useState } from 'react'
import { Link } from 'react-router-dom'

const FAQS = [
  {
    q: 'How do I play Matatu?',
    a: 'Matatu is a shedding card game. Each player starts with 5 cards. On your turn, play a card that matches either the rank or suit of the top card on the pile. Special cards: 8 (wild, pick any suit), A/1 (skip next player), J (next player draws 2), K (all opponents draw 1), Q (reverse direction). First to shed all cards wins.',
  },
  {
    q: 'How do I play Ludo?',
    a: 'Roll the dice and move one of your pieces along the board. You need a 6 to move a piece out of your yard. Land on an opponent to send them back to their yard. Reach all 4 pieces home to win. Yellow squares are safe — you cannot be captured there.',
  },
  {
    q: 'How do I play Chess?',
    a: 'Standard chess rules apply. Click a piece to see its legal moves, then click a destination square. PlayZone validates all moves server-side — you cannot make an illegal move. The game detects check, checkmate and stalemate automatically.',
  },
  {
    q: 'What is ELO rating?',
    a: 'ELO is a system for ranking players by skill. You start at 1000. Win against strong players to gain more. Lose to weaker players and you lose more. The system balances over time to reflect your true skill level.',
  },
  {
    q: 'What is XP and Level?',
    a: 'You earn XP (experience points) for every match you play — more for wins (150 XP) than losses (20 XP). XP fills your level bar. Each level requires 500 × level XP. Reaching new levels shows your dedication to the platform.',
  },
  {
    q: 'What are achievements?',
    a: 'Achievements are special badges earned by reaching milestones — your first win, a 5-game streak, winning at all 3 games, reaching certain ELO ratings. Each achievement gives bonus XP.',
  },
  {
    q: 'How do private rooms work?',
    a: 'Create a room, set it to Private, and share the 6-character room code with your friend. They enter the code in the lobby to join your room. Only players with the code can join.',
  },
  {
    q: 'What is the Demo Wallet?',
    a: 'The demo wallet gives you 1,000 practice points when you register. You can add more for free at any time. These are not real money and cannot be withdrawn. Real-money gaming will require regulatory approval before it is enabled.',
  },
  {
    q: 'What is a Tournament?',
    a: 'Tournaments are structured competitions with brackets. Register, wait for the host to start, and compete in elimination rounds. Win your bracket to become champion.',
  },
  {
    q: 'The site doesn\'t load — what do I do?',
    a: 'If you\'re in Uganda, the server may be blocked by your ISP. Download Cloudflare WARP (search "1.1.1.1" in the Play Store) — it\'s a free VPN that takes 30 seconds to set up. The first visit may also take 30–60 seconds if the server was asleep (free tier limitation).',
  },
]

export default function Help() {
  const [open, setOpen] = useState(null)

  return (
    <div className="page">
      <div className="container" style={{ paddingTop: '1.5rem', paddingBottom: '2rem', maxWidth: 700 }}>

        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <span className="badge badge-cyan" style={{ marginBottom: '0.75rem' }}>SUPPORT</span>
          <h2 className="font-display"><span className="gradient-text">HELP CENTER</span></h2>
          <p className="text-secondary text-sm">Answers to common questions about PlayZone Uganda</p>
        </div>

        {/* Quick links */}
        <div className="grid-3" style={{ marginBottom: '2rem', gap: '0.75rem' }}>
          {[
            { icon: '🃏', label: 'How to Play Matatu', idx: 0 },
            { icon: '🎲', label: 'How to Play Ludo',   idx: 1 },
            { icon: '♟️', label: 'How to Play Chess',  idx: 2 },
          ].map(l => (
            <button
              key={l.label}
              className="card card-hover"
              style={{ textAlign: 'center', cursor: 'pointer' }}
              onClick={() => setOpen(open === l.idx ? null : l.idx)}
            >
              <div style={{ fontSize: '1.6rem', marginBottom: '0.4rem' }}>{l.icon}</div>
              <div className="text-sm font-semibold">{l.label}</div>
            </button>
          ))}
        </div>

        {/* FAQ accordion */}
        <h3 style={{ marginBottom: '1rem' }}>Frequently Asked Questions</h3>
        <div className="flex-col gap-xs">
          {FAQS.map((faq, i) => (
            <div
              key={i}
              className="card"
              style={{ cursor: 'pointer', transition: 'border-color var(--mid)' }}
              onClick={() => setOpen(open === i ? null : i)}
            >
              <div className="flex-between">
                <span className="font-semibold text-sm" style={{ flex: 1, paddingRight: '1rem' }}>
                  {faq.q}
                </span>
                <span style={{
                  color: 'var(--cyan)',
                  fontSize: '0.9rem',
                  transform: open === i ? 'rotate(180deg)' : 'rotate(0)',
                  transition: 'transform var(--fast)',
                  flexShrink: 0,
                }}>
                  ▼
                </span>
              </div>
              {open === i && (
                <p style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)', fontSize: '0.88rem' }}>
                  {faq.a}
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Contact */}
        <div
          className="card"
          style={{
            marginTop: '2rem',
            textAlign: 'center',
            background: 'linear-gradient(135deg, rgba(139,92,246,0.1), rgba(34,211,238,0.06))',
            border: '1px solid rgba(139,92,246,0.3)',
          }}
        >
          <h3 style={{ marginBottom: '0.5rem' }}>Still need help?</h3>
          <p className="text-secondary text-sm" style={{ marginBottom: '1rem' }}>
            Can't find what you're looking for? Contact the PlayZone Uganda team.
          </p>
          <a href="mailto:support@playzone.ug" className="btn btn-primary btn-sm">
            📧 Email Support
          </a>
        </div>
      </div>
    </div>
  )
}
