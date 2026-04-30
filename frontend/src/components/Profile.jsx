export default function Profile() {
  return (
    <div className="page-container">
      <div className="profile-header">
        <div className="user-avatar">S</div>
        <div className="user-info">
          <div className="res-eyebrow">Profile Dashboard</div>
          <h1 className="user-name">Saransh <span className="tier-badge">Neural Elite</span></h1>
          <div className="user-meta">Member since April 2026</div>
        </div>
      </div>

      <div className="profile-stats">
        <div className="card stat-card">
          <div className="stat-label">Resumes Tailored</div>
          <div className="stat-value">12</div>
        </div>
        <div className="card stat-card highlight">
          <div className="stat-label">Avg. ATS Lift</div>
          <div className="stat-value">+34%</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Peak Score</div>
          <div className="stat-value">94/100</div>
        </div>
      </div>

      <div className="profile-main">
        <div className="card">
          <div className="card-header-simple">Active Base Configuration</div>
          <p className="text-muted text-sm">This LaTeX template serves as the foundation for all your optimizations.</p>
          
          <div className="file-box" style={{ marginTop: '1.5rem' }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-sm">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--primary)' }}><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--tx1)' }}>Saransh_resume_base.tex</div>
                  <div className="text-sm text-muted">LaTeX Source · Last updated 2 days ago</div>
                </div>
              </div>
              <button className="btn-sm">Replace Base</button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header-simple">Preferences & Engine Settings</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div className="field">
              <label>Default Output Engine</label>
              <select className="input" defaultValue="latex">
                <option value="latex">High-Fidelity LaTeX</option>
                <option value="pdf" disabled>PDF Export (Coming soon)</option>
              </select>
            </div>
            <div className="field">
              <label>ATS Compliance Level</label>
              <select className="input" defaultValue="strict">
                <option value="strict">Strict (Single-Page Forced)</option>
                <option value="relaxed">Relaxed (Full Detail)</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
