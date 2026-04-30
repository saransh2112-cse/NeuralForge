export default function About() {
  return (
    <div className="page-container">
      <div className="about-hero">
        <div className="res-eyebrow">The Mission</div>
        <h1 className="about-title">Automating the <span className="brand-accent">Neural Edge</span> in Hiring.</h1>
        <p className="about-subtitle">
          Neural Forge is an elite resume orchestration platform that eliminates the friction between talent and opportunity.
        </p>
      </div>

      <div className="about-grid">
        <div className="card about-card">
          <div className="about-icon-wrap">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
          </div>
          <h3>Neural Analysis</h3>
          <p>We decompose job descriptions using GPT-4o to identify core competencies and "hidden" domain keywords.</p>
        </div>
        <div className="card about-card">
          <div className="about-icon-wrap">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
          </div>
          <h3>Strategic Alignment</h3>
          <p>We intelligently map your experience, rewriting summaries and bullets for maximum resonance with ATS parsers.</p>
        </div>
        <div className="card about-card">
          <div className="about-icon-wrap">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 7 14 3 7 7v10l7 4 7-4z"/><path d="m7 7 7 4 7-4"/><path d="M14 21v-10"/></svg>
          </div>
          <h3>LaTeX Precision</h3>
          <p>Final outputs are delivered in high-fidelity LaTeX, ensuring a strict one-page constraint and perfect machine readability.</p>
        </div>
      </div>

      <div className="card mission-card">
        <div className="card-header-simple">Eliminating Application Friction</div>
        <p>
          The modern hiring process is broken. Great candidates are rejected daily because they didn't manually 
          re-word their history to match a robot's criteria. Neural Forge bridges this gap, allowing humans 
          to focus on interviews while we handle the data-alignment.
        </p>
      </div>
    </div>
  )
}
