import { useToasts } from '../store/uiStore'

const ICONS = { success: '✅', error: '⚠️', info: 'ℹ️' }

export default function Toasts() {
  const toasts = useToasts(s => s.toasts)
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast toast-${t.kind}`}>
          <span>{ICONS[t.kind]}</span>
          <span style={{ flex: 1 }}>{t.message}</span>
        </div>
      ))}
    </div>
  )
}
