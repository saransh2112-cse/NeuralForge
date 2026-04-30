export default function InterviewPrep({ mode, setMode, data, loading, error, onGenerate }) {
  return (
    <div className="card">
      <div className="card-header-simple" style={{ justifyContent: 'space-between' }}>
        <div className="flex items-center gap-2">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ color: 'var(--accent)' }}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          Neural Interview Simulation
        </div>
        
        <div className="prep-toggle">
          <button 
            className={`toggle-btn ${mode === 'technical' ? 'active' : ''}`}
            onClick={() => setMode('technical')}
          >
            Technical
          </button>
          <button 
            className={`toggle-btn ${mode === 'hr' ? 'active' : ''}`}
            onClick={() => setMode('hr')}
          >
            HR/Behavioral
          </button>
        </div>
      </div>
      
      {!data && !loading && (
        <div style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
          <div className="res-eyebrow" style={{ marginBottom: '1rem' }}>{mode === 'technical' ? 'AI Readiness Engine' : 'HR Culture Match'}</div>
          <h3 style={{ color: 'var(--tx1)', marginBottom: '1rem' }}>
            {mode === 'technical' ? 'Simulate Your Technical Round' : 'Master Your Behavioral Interview'}
          </h3>
          <p style={{ color: 'var(--tx3)', marginBottom: '2rem', fontSize: '.85rem', maxWidth: '400px', margin: '0 auto 2rem' }}>
            {mode === 'technical' 
              ? 'Our neural engine will generate 10 deep technical questions and high-impact answers tailored to your stack.'
              : 'Our HR engine will generate 10 critical behavioral questions and strategic STAR-method responses.'}
          </p>
          <button className="btn-submit" onClick={onGenerate} style={{ maxWidth: '280px', margin: '0 auto' }}>
            <span style={{ marginRight: '8px' }}>⚡</span> Generate {mode === 'technical' ? 'Technical' : 'HR'} Prep
          </button>
        </div>
      )}

      {loading && (
        <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <div className="btn-spinner" style={{ margin: '0 auto 1.5rem', borderColor: 'var(--accent)', borderTopColor: 'transparent', width: '36px', height: '36px' }} />
          <div className="res-eyebrow pulse">{mode === 'technical' ? 'Synthesizing Scenarios...' : 'Profiling HR Expectations...'}</div>
          <p style={{ marginTop: '1rem', color: 'var(--tx3)', fontSize: '.85rem' }}>
            {mode === 'technical' ? 'Identifying stack-specific challenges' : 'Aligning background with company culture'}
          </p>
        </div>
      )}

      {error && (
        <div className="error-banner" style={{ margin: '1.5rem' }}>
          <strong>Neural Engine Error:</strong> {error}
        </div>
      )}

      {data && (
        <div className="prep-stack" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', padding: '1rem' }}>
          {data.map((item, i) => (
            <div key={i} className="prep-item-premium" style={{ 
              padding: '1.5rem', 
              borderRadius: '12px', 
              background: 'var(--bg-3)', 
              border: '1px solid var(--border)',
              position: 'relative',
              overflow: 'hidden'
            }}>
              <div className="prep-badge" style={{ 
                position: 'absolute', top: 0, left: 0, 
                background: mode === 'technical' ? 'var(--accent)' : 'var(--success)', color: 'white', 
                padding: '2px 10px', fontSize: '.65rem', fontWeight: 800,
                borderBottomRightRadius: '8px'
              }}>
                {mode === 'technical' ? 'TECH' : 'HR'} ROUND — {i + 1}
              </div>
              
              <div className="prep-question" style={{ marginTop: '.5rem' }}>
                <div style={{ fontSize: '.75rem', fontWeight: 700, color: 'var(--accent)', marginBottom: '.4rem', textTransform: 'uppercase' }}>Interviewer:</div>
                <div style={{ fontSize: '.95rem', color: 'var(--tx1)', fontWeight: 600, lineHeight: 1.5 }}>
                  {item.question}
                </div>
              </div>

              <div className="prep-divider" style={{ height: '1px', background: 'var(--border)', margin: '1.2rem 0' }} />

              <div className="prep-answer">
                <div style={{ fontSize: '.75rem', fontWeight: 700, color: 'var(--success)', marginBottom: '.4rem', textTransform: 'uppercase' }}>Recommended Strategy:</div>
                <div style={{ fontSize: '.88rem', color: 'var(--tx2)', lineHeight: 1.6, fontStyle: 'italic' }}>
                  "{item.answer}"
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
