import { useState, useEffect } from 'react'
import Header from './components/Header'
import InputPanel from './components/InputPanel'
import ProgressSteps from './components/ProgressSteps'
import ATSScoreCard from './components/ATSScoreCard'
import LaTeXViewer from './components/LaTeXViewer'
import ApplicationLog from './components/ApplicationLog'
import About from './components/About'
import Profile from './components/Profile'
import Heatmap from './components/Heatmap'
import InterviewPrep from './components/InterviewPrep'

// ── Helpers ───────────────────────────────────────────────────────────────────
function CopyBtn({ text }) {
  const [copied, setCopied] = useState(false)
  function copy() {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button className={`btn-sm ${copied ? 'success' : ''}`} onClick={copy}>
      {copied ? '✓ Copied' : '⧉ Copy'}
    </button>
  )
}

// ── Tab definitions ───────────────────────────────────────────────────────────
const TABS = [
  { id: 'overview',  label: 'Overview' },
  { id: 'latex',     label: 'LaTeX' },
  { id: 'cover',     label: 'Cover Letter' },
  { id: 'linkedin',  label: 'LinkedIn' },
  { id: 'heatmap',   label: 'ATS Heatmap' },
  { id: 'prep',      label: 'Interview Prep' },
  { id: 'history',   label: 'History' },
]

// ── Results Panel ─────────────────────────────────────────────────────────────
function ResultsPanel({ result, jdText, company }) {
  const [tab, setTab] = useState('overview')
  const [localLatex, setLocalLatex] = useState(result.latex || '')
  
  // Persistent Interview Prep states
  const [prepMode, setPrepMode] = useState('technical') // 'technical' or 'hr'
  
  const [prepTechnical, setPrepTechnical] = useState(null)
  const [prepLoadingTech, setPrepLoadingTech] = useState(false)
  
  const [prepHr, setPrepHr] = useState(null)
  const [prepLoadingHr, setPrepLoadingHr] = useState(false)
  
  const [prepError, setPrepError] = useState(null)

  // Sync localLatex if result changes (e.g. new generation)
  useEffect(() => {
    if (result.latex) {
      setLocalLatex(result.latex)
      setPrepTechnical(null)
      setPrepHr(null)
    }
  }, [result.latex])

  const handleGeneratePrep = async (mode) => {
    if (mode === 'technical') setPrepLoadingTech(true)
    else setPrepLoadingHr(true)
    
    setPrepError(null)
    try {
      const res = await fetch('/api/interview_prep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          company, 
          jd_text: jdText, 
          resume_latex: localLatex,
          mode: mode
        })
      })
      if (!res.ok) throw new Error('Failed to generate interview prep')
      const data = await res.json()
      
      if (mode === 'technical') setPrepTechnical(data.prep)
      else setPrepHr(data.prep)
    } catch (e) {
      setPrepError(e.message)
    } finally {
      setPrepLoadingTech(false)
      setPrepLoadingHr(false)
    }
  }

  const changesList = result.changes
    ? result.changes.split('\n').filter(l => l.trim())
    : []

  const gapsList = result.gaps && result.gaps.toUpperCase() !== 'NONE'
    ? result.gaps.split('\n').filter(l => l.trim())
    : []

  const recList = result.recommendations
    ? result.recommendations.split('\n').filter(l => l.trim())
    : []

  // Parse LinkedIn options — split on "Option" keyword
  const linkedinRaw = result.linkedin || ''
  const linkedinOptions = linkedinRaw
    .split(/Option\s+[A-Z]/i)
    .map(s => s.trim())
    .filter(Boolean)

  const handleOpenOverleaf = () => {
    if (!localLatex) return
    console.log("Opening in Overleaf with current LaTeX (length):", localLatex.length)
    
    const form = document.createElement('form')
    form.method = 'POST'
    form.action = 'https://www.overleaf.com/docs'
    form.target = '_blank'
    
    // Use encoded_snip for better reliability with newlines/special chars
    const input = document.createElement('input')
    input.type = 'hidden'
    input.name = 'encoded_snip'
    input.value = encodeURIComponent(localLatex)
    
    form.appendChild(input)
    document.body.appendChild(form)
    form.submit()
    document.body.removeChild(form)
  }

  return (
    <div className="results-panel">
      {/* ── Minimalist Header ── */}
      <div className="res-header-premium">
        <div className="res-header-mesh" />
        <div className="res-title-group">
          <div className="res-eyebrow">Neural Optimization Report</div>
          <h1 className="res-title-interactive">
            {result.role_title} <span className="res-company-lite">@ {company}</span>
          </h1>
          <div className="res-meta-tags">
            <span className="res-tag">One-Page Enforced</span>
            <span className="res-tag">Neural v2.5</span>
            <span className="res-tag">LaTeX Engine</span>
          </div>
        </div>
        <div className="res-actions-group">
          <div className="res-stats-mini">
            <div className="res-stat-mini-badge pulse">
              <span className="stat-label">Lift</span>
              <span className="stat-val">+{result.ats_improvement}</span>
            </div>
            <div className={`res-stat-mini-badge rating rating-${result.ats_rating}`}>
              <span className="stat-label">Grade</span>
              <span className="stat-val">{result.ats_rating}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <button className="btn-export-premium overleaf" onClick={handleOpenOverleaf}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '6px' }}><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
              Open in Overleaf
            </button>
          </div>
        </div>
      </div>

      {/* ── Clean Tab Navigation ── */}
      <div className="res-tabs">
        {TABS.map(t => (
          <button
            key={t.id}
            className={`res-tab-btn ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
            {tab === t.id && <div className="res-tab-line" />}
          </button>
        ))}
      </div>

      <div className="res-content">
        {/* Overview */}
        {tab === 'overview' && (
          <div className="res-overview-stack">
            <ATSScoreCard
              before={result.ats_before}
              after={result.ats_after}
              improvement={result.ats_improvement}
              rating={result.ats_rating}
              onDetailsClick={() => setTab('heatmap')}
            />

            <div className="card neural-log-card">
              <div className="card-header-simple">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ color: 'var(--primary)' }}><path d="M12 2a10 10 0 1 0 10 10H12V2z"/><path d="M12 12L2.5 12"/><path d="M12 12l9.17 4.83"/></svg>
                Neural Optimization Log
              </div>
              <div className="neural-log">
                {changesList.map((c, i) => (
                  <div key={i} className="log-item">
                    <div className="log-status-wrap">
                      <div className="log-line" />
                      <div className="log-dot" />
                    </div>
                    <div className="log-content">
                      <div className="log-text">{c.replace(/^\d+\.\s*/, '')}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="res-grid-two">
              <div className="card">
                <div className="card-header-simple">Keyword Gaps</div>
                {gapsList.length > 0 ? (
                  <div className="gaps-list">
                    {gapsList.map((g, i) => (
                      <div key={i} className="gap-item">{g}</div>
                    ))}
                  </div>
                ) : <div className="no-gaps">Optimized.</div>}
              </div>
              <div className="card advice-card">
                <div className="card-header-simple">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ color: 'var(--accent)' }}><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="m9 12 2 2 4-4"/></svg>
                  Strategic Objectives
                </div>
                <div className="advice-stack">
                  {recList.map((r, i) => (
                    <div key={i} className="advice-item">
                      <div className="advice-num">{i + 1}</div>
                      <div className="advice-text">{r.replace(/^\d+\.\s*/, '')}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Other Tabs */}
        {tab === 'latex' && localLatex && (
          <LaTeXViewer 
            latex={localLatex} 
            setLatex={setLocalLatex}
            filename={result.output_file} 
          />
        )}
        
        {tab === 'cover' && (
          <div className="card">
            <div className="flex items-center justify-between" style={{ marginBottom: '1.2rem' }}>
              <div className="card-header-simple" style={{ marginBottom: 0 }}>Cover Letter Snippet</div>
              <CopyBtn text={result.cover_letter || ''} />
            </div>
            <div className="cover-letter-text">{result.cover_letter}</div>
          </div>
        )}
        
        {tab === 'linkedin' && (
          <div className="linkedin-stack">
            {linkedinOptions.map((opt, i) => (
              <div key={i} className={`card linkedin-card ${i === 1 ? 'best' : ''}`}>
                <div className="flex items-center justify-between" style={{ marginBottom: '1rem' }}>
                  <div className="linkedin-label">Option {String.fromCharCode(65 + i)}</div>
                  <CopyBtn text={opt.split('\n')[0]} />
                </div>
                <div className="linkedin-text">{opt.replace(/^\s*[\(\:\-–]\s*/, '').split('\n')[0]}</div>
              </div>
            ))}
          </div>
        )}
        
        {tab === 'heatmap' && <Heatmap jdText={jdText} latex={localLatex} company={company} />}
        {tab === 'prep' && (
          <InterviewPrep 
            mode={prepMode}
            setMode={setPrepMode}
            data={prepMode === 'technical' ? prepTechnical : prepHr} 
            loading={prepMode === 'technical' ? prepLoadingTech : prepLoadingHr} 
            error={prepError} 
            onGenerate={() => handleGeneratePrep(prepMode)} 
          />
        )}
        {tab === 'history' && <ApplicationLog />}
      </div>
    </div>
  )
}

// ── Empty State ───────────────────────────────────────────────────────────────
function EmptyState() {
  return (
    <div className="empty-state">
      <svg className="empty-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
      <h2>Ready to tailor your resume</h2>
      <p>Paste a job description and your company name to get started. Results appear here.</p>
      <div className="empty-features">
        {['ATS Scoring','LaTeX Output','Cover Letter','LinkedIn Headlines','One-Page Enforced','Application Log'].map(f => (
          <span key={f} className="feature-chip">{f}</span>
        ))}
      </div>
    </div>
  )
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [currentRoute, setCurrentRoute] = useState('home')
  const [loading,  setLoading]  = useState(false)
  const [steps,    setSteps]    = useState([])
  const [result,   setResult]   = useState(null)
  const [error,    setError]    = useState(null)
  const [company,  setCompany]  = useState('')
  const [jdText,   setJdText]   = useState('')

  function handleSubmit({ company: c, jd_text }) {
    setLoading(true)
    setSteps([])
    setResult(null)
    setError(null)
    setCompany(c)
    setJdText(jd_text)

    // SSE via fetch + ReadableStream (EventSource doesn't support POST)
    fetch('/api/tailor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ company: c, jd_text }),
    }).then(async res => {
      const reader = res.body.getReader()
      const dec    = new TextDecoder()
      let buf = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        const parts = buf.split('\n\n')
        buf = parts.pop()

        for (const part of parts) {
          const line = part.replace(/^data:\s*/, '').trim()
          if (!line) continue
          try {
            const ev = JSON.parse(line)
            if (ev.type === 'progress') {
              setSteps(prev => {
                const updated = prev.filter(s => s.step !== ev.step)
                return [...updated, ev].sort((a, b) => a.step - b.step)
              })
            } else if (ev.type === 'result') {
              setResult(ev)
              setLoading(false)
            } else if (ev.type === 'error') {
              setError(ev.message)
              setLoading(false)
            }
          } catch { /* skip malformed */ }
        }
      }
      setLoading(false)
    }).catch(err => {
      setError(err.message)
      setLoading(false)
    })
  }

  return (
    <div className="app">
      <Header currentRoute={currentRoute} setCurrentRoute={setCurrentRoute} />
      
      {currentRoute === 'home' && (
        <div className="main-grid">
          <InputPanel onSubmit={handleSubmit} loading={loading} />

          <div className="right-panel">
            {error && (
              <div className="error-banner">
                <strong>Error:</strong> {error}
              </div>
            )}

            {!error && !loading && !result && <EmptyState />}

            {loading && (
              <ProgressSteps steps={steps} company={company} />
            )}

            {!loading && result && (
              <ResultsPanel result={result} jdText={jdText} company={company} />
            )}
          </div>
        </div>
      )}

      {currentRoute === 'about' && (
        <div className="right-panel" style={{ gridColumn: '1 / -1', padding: '3rem' }}>
          <About />
        </div>
      )}

      {currentRoute === 'profile' && (
        <div className="right-panel" style={{ gridColumn: '1 / -1', padding: '3rem' }}>
          <Profile />
        </div>
      )}
    </div>
  )
}
