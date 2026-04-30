import { useState, useEffect } from 'react'

function CircleGauge({ score, color }) {
  const [displayScore, setDisplayScore] = useState(0)
  const r   = 72
  const circ = 2 * Math.PI * r
  const offset = circ - (displayScore / 100) * circ
  const gradId = `g${score}${String(color).replace('#','')}`

  useEffect(() => {
    let start = 0
    const end = score
    const duration = 1200
    let startTimestamp = null
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp
      const progress = Math.min((timestamp - startTimestamp) / duration, 1)
      setDisplayScore(Math.floor(progress * end))
      if (progress < 1) {
        window.requestAnimationFrame(step)
      }
    }
    window.requestAnimationFrame(step)
  }, [score])

  return (
    <div className="gauge-container">
      <svg width="180" height="180" viewBox="0 0 180 180">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%"   stopColor="#c59b27" />
            <stop offset="50%"  stopColor="#8a1c2b" />
            <stop offset="100%" stopColor="#c59b27" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {/* Track */}
        <circle cx="90" cy="90" r={r} fill="none" stroke="rgba(0,0,0,0.05)" strokeWidth="14" />
        {/* Fill */}
        <circle
          cx="90" cy="90" r={r}
          fill="none"
          stroke={color === 'grad' ? `url(#${gradId})` : color}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform="rotate(-90 90 90)"
          filter={color === 'grad' ? 'url(#glow)' : 'none'}
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)' }}
        />
        <text x="90" y="85" textAnchor="middle" dominantBaseline="middle"
          fill="var(--tx1)"
          fontSize="42" fontWeight="900" fontFamily="Inter">
          {displayScore}
        </text>
        <text x="90" y="115" textAnchor="middle" fill="var(--tx3)"
          fontSize="14" fontWeight="700" fontFamily="Inter" style={{ textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          / 100
        </text>
      </svg>
      {score > 80 && <div className="gauge-badge elite">Elite</div>}
      {score > 60 && score <= 80 && <div className="gauge-badge strong">Strong</div>}
      {score <= 60 && <div className="gauge-badge basic">Developing</div>}
    </div>
  )
}

export default function ATSScoreCard({ before, after, improvement, rating, onDetailsClick }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="ats-grid-large">
        {/* Before */}
        <div className="card ats-card-big interactive" onClick={onDetailsClick}>
          <div className="res-eyebrow">Baseline Score</div>
          <div className="ats-gauge-wrap">
            <CircleGauge score={before} color="#94a3b8" />
          </div>
          <div className="ats-bar-section">
            <div className="ats-bar-label">
              <span>Keyword Saturation</span><span>{before}/100</span>
            </div>
            <div className="ats-bar-track-big">
              <div className="ats-bar-fill-big before" style={{ width: `${before}%` }} />
            </div>
          </div>
        </div>

        {/* After */}
        <div className="card ats-card-big interactive featured" onClick={onDetailsClick}>
          <div className="res-eyebrow">Neural Optimization</div>
          <div className="ats-gauge-wrap">
            <CircleGauge score={after} color="grad" />
          </div>
          <div className="ats-bar-section">
            <div className="ats-bar-label">
              <span>ATS Semantic Match</span><span>{after}/100</span>
            </div>
            <div className="ats-bar-track-big">
              <div className="ats-bar-fill-big after" style={{ width: `${after}%` }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
