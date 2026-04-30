const STEPS = [
  { id: 0, label: 'Pre-Flight Check' },
  { id: 1, label: 'Reading Source Files' },
  { id: 2, label: 'Versioning Guard' },
  { id: 3, label: 'Calling GPT-4o' },
  { id: 4, label: 'Parsing Response' },
  { id: 5, label: 'Validating LaTeX' },
  { id: 6, label: 'Saving Files' },
]

const STATUS_ICON = {
  pending: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.3 }}><circle cx="12" cy="12" r="10"/></svg>
  ),
  running: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="spin-icon"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
  ),
  done: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
  ),
  warn: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
  ),
  error: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>
  ),
}

export default function ProgressSteps({ steps, company }) {
  return (
    <div className="progress-panel cool-progress">
      <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div className="pulsing-dot" />
        Tailoring resume for <span style={{ color: 'var(--primary)' }}>{company}</span>…
      </h2>
      <div className="steps">
        {STEPS.map((s, i) => {
          const stepData = steps.find(x => x.step === s.id)
          const status = stepData?.status ?? 'pending'
          const msg    = stepData?.message ?? ''
          return (
            <div
              key={s.id}
              className={`step ${status}`}
              style={{ animationDelay: `${i * 60}ms` }}
            >
              {status === 'running' && <div className="step-shimmer" />}
              <div className="step-icon-wrap">{STATUS_ICON[status]}</div>
              <div className="step-content">
                <div className="step-label">{s.label}</div>
                {msg && <div className="step-msg">{msg}</div>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
