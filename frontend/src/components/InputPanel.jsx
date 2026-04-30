import { useState } from 'react'

export default function InputPanel({ onSubmit, loading }) {
  const [company, setCompany] = useState('')
  const [jd, setJd]           = useState('')

  const wordCount = jd.trim().split(/\s+/).filter(Boolean).length
  const wcClass = wordCount === 0 ? '' : wordCount < 50 ? 'low' : 'ok'

  function handleSubmit(e) {
    e.preventDefault()
    if (!company.trim() || !jd.trim()) return
    onSubmit({ company: company.trim(), jd_text: jd.trim() })
  }

  return (
    <aside className="input-panel">
      <div className="side-section">
        <div className="res-eyebrow">Engine Control</div>
        <div className="side-title">Neural Forge <span className="v-badge">v2.5</span></div>
        <p className="side-desc">
          Upload your job requirements and let the Neural Forge orchestrate your optimization.
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="field">
          <label htmlFor="company">Company Name</label>
          <input
            id="company"
            className="input"
            type="text"
            placeholder="e.g. Google, Anthropic, Stripe"
            value={company}
            onChange={e => setCompany(e.target.value)}
            disabled={loading}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="jd">Job Description</label>
          <textarea
            id="jd"
            className="textarea"
            placeholder="Paste the full job description here..."
            value={jd}
            onChange={e => setJd(e.target.value)}
            disabled={loading}
            required
          />
          <span className={`word-count ${wcClass}`}>
            {wordCount === 0
              ? 'Paste the full JD for best results'
              : wordCount < 50
              ? `Warning: ${wordCount} words — too short, accuracy may be limited`
              : `${wordCount} words`}
          </span>
        </div>

        <button
          type="submit"
          className="btn-submit"
          disabled={loading || !company.trim() || !jd.trim()}
        >
          {loading ? (
            <>
              <div className="btn-spinner" />
              Tailoring your resume…
            </>
          ) : (
            <>
              Tailor Resume
            </>
          )}
        </button>
      </form>

      <div className="side-section">
        <div className="res-eyebrow">Optimization Suite</div>
        <div className="side-feature-list">
          {[
            'Neural Skill Alignment',
            'ATS Score Benchmarking',
            'One-Page Logic Enforcement',
            'Cover Letter Synthesis',
            'LinkedIn Headline Engine',
            'Application History Vault',
          ].map(t => (
            <div key={t} className="side-feature">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
              <span>{t}</span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  )
}
