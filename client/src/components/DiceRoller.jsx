/**
 * DiceRoller — animated dice component for the Ludo game screen.
 * Shows a rolling animation before revealing the final value.
 */
import { useState, useEffect } from 'react'

const DICE_FACES = ['⚀','⚁','⚂','⚃','⚄','⚅']
const COLOR_STYLES = {
  red:    { bg: '#EF4444', shadow: 'rgba(239,68,68,0.5)' },
  green:  { bg: '#10B981', shadow: 'rgba(16,185,129,0.5)' },
  yellow: { bg: '#EAB308', shadow: 'rgba(234,179,8,0.5)' },
  blue:   { bg: '#3B82F6', shadow: 'rgba(59,130,246,0.5)' },
}

export default function DiceRoller({ value, rolling, color = 'red', size = 64 }) {
  const [displayValue, setDisplayValue] = useState(value || 1)
  const [isAnimating, setIsAnimating] = useState(false)

  useEffect(() => {
    if (!rolling) {
      setDisplayValue(value || 1)
      setIsAnimating(false)
      return
    }

    setIsAnimating(true)
    let count = 0
    const max  = 10
    const interval = setInterval(() => {
      setDisplayValue(Math.floor(Math.random() * 6) + 1)
      count++
      if (count >= max) {
        clearInterval(interval)
        setDisplayValue(value || 1)
        setIsAnimating(false)
      }
    }, 60)

    return () => clearInterval(interval)
  }, [rolling, value])

  const cs = COLOR_STYLES[color] || COLOR_STYLES.red

  return (
    <div
      style={{
        width:  size,
        height: size,
        borderRadius: size * 0.2,
        background: `linear-gradient(145deg, ${cs.bg}dd, ${cs.bg})`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.6,
        boxShadow: isAnimating
          ? `0 0 0 3px ${cs.shadow}, 0 0 20px ${cs.shadow}, inset 0 2px 4px rgba(255,255,255,0.3)`
          : `0 4px 16px ${cs.shadow}, inset 0 2px 4px rgba(255,255,255,0.2)`,
        transform: isAnimating ? `rotate(${Math.random() > 0.5 ? 10 : -10}deg)` : 'rotate(0deg)',
        transition: isAnimating ? 'none' : 'transform 300ms cubic-bezier(0.34,1.56,0.64,1), box-shadow 300ms ease',
        userSelect: 'none',
        lineHeight: 1,
      }}
    >
      {DICE_FACES[displayValue - 1]}
    </div>
  )
}
