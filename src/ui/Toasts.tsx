import { useStore } from '../store'

export function Toasts() {
  const toasts = useStore((s) => s.toasts)
  const dismiss = useStore((s) => s.dismissToast)
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <button key={t.id} className={`toast toast--${t.kind}`} onClick={() => dismiss(t.id)}>
          <span className="toast-icon">{t.kind === 'achievement' ? '★' : '!'}</span>
          <span>
            <small>{t.kind === 'achievement' ? 'ACHIEVEMENT UNLOCKED' : 'SYSTEM'}</small>
            <b>{t.title}</b>
            <em>{t.desc}</em>
          </span>
        </button>
      ))}
    </div>
  )
}
