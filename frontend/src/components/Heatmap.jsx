import { useMemo, useState } from 'react'

export default function Heatmap({ jdText, latex, company }) {
  const [killing, setKilling] = useState(null)
  const [suggestion, setSuggestion] = useState(null)

  const analysis = useMemo(() => {
    if (!jdText || !latex) return { found: [], missing: [] }
    
    const stopWords = new Set(['about','above','after','again','against','all','am','an','and','any','are','aren','as','at','be','because','been','before','being','below','between','both','but','by','can','cannot','could','couldn','did','didn','do','does','doesn','doing','don','down','during','each','few','for','from','further','had','hadn','has','hasn','have','haven','having','he','her','here','hers','herself','him','himself','his','how','if','in','into','is','isn','it','its','itself','let','me','more','most','mustn','my','myself','no','nor','not','of','off','on','once','only','or','other','ought','our','ours','ourselves','out','over','own','same','shan','she','should','shouldn','so','some','such','than','that','the','their','theirs','them','themselves','then','there','these','they','this','those','through','to','too','under','until','up','very','was','wasn','we','were','weren','what','when','where','which','while','who','whom','why','with','won','would','wouldn','you','your','yours','yourself','yourselves', 'experience', 'work', 'years', 'team', 'skills', 'required', 'preferred'])
    
    const rawWords = jdText.toLowerCase().replace(/[^a-z0-9]/g, ' ').split(/\s+/)
    const uniqueWords = [...new Set(rawWords)].filter(w => w.length > 3 && !stopWords.has(w))
    
    const latexLower = latex.toLowerCase()
    const found = []
    const missing = []
    
    uniqueWords.forEach(w => {
      if (latexLower.includes(w)) found.push(w)
      else missing.push(w)
    })
    
    found.sort((a, b) => b.length - a.length)
    missing.sort((a, b) => b.length - a.length)
    
    return { found: found.slice(0, 40), missing: missing.slice(0, 20) }
  }, [jdText, latex])

  const killKeyword = async (word) => {
    setKilling(word)
    setSuggestion(null)
    try {
      const resp = await fetch('/api/keyword_kill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keyword: word,
          company: company || 'Target Company',
          jd_text: jdText,
          resume_latex: latex.substring(0, 5000) // snippet
        })
      })
      const data = await resp.json()
      setSuggestion({ word, bullet: data.bullet })
    } catch (err) {
      console.error(err)
    } finally {
      setKilling(null)
    }
  }

  return (
    <div className="card">
      <div className="card-header-simple">ATS Keyword Heatmap</div>
      <p style={{ fontSize: '.85rem', color: 'var(--tx2)', marginBottom: '1.5rem' }}>
        Identify gaps and use <strong>Keyword Kill</strong> mode to auto-generate missing bullet points.
      </p>
      
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        <div>
          <div style={{ fontSize: '.75rem', fontWeight: 800, color: 'var(--success)', marginBottom: '.75rem', textTransform: 'uppercase', letterSpacing: '.05em' }}>
            Injected ({analysis.found.length})
          </div>
          <div className="gaps-list">
            {analysis.found.map(w => (
              <span key={w} className="gap-item" style={{ borderColor: 'var(--success)', color: 'var(--success)', background: 'transparent' }}>
                {w}
              </span>
            ))}
          </div>
        </div>
        
        <div>
          <div style={{ fontSize: '.75rem', fontWeight: 800, color: 'var(--primary)', marginBottom: '.75rem', textTransform: 'uppercase', letterSpacing: '.05em' }}>
            Missing / Gaps ({analysis.missing.length})
          </div>
          <div className="gaps-list">
            {analysis.missing.map(w => (
              <button 
                key={w} 
                className="gap-item interactive" 
                onClick={() => killKeyword(w)}
                disabled={killing === w}
                style={{ cursor: 'pointer' }}
              >
                {killing === w ? 'Kill...' : w}
              </button>
            ))}
          </div>
        </div>
      </div>

      {suggestion && (
        <div className="card" style={{ marginTop: '2rem', border: '1px dashed var(--primary)', background: 'rgba(138, 28, 43, 0.02)' }}>
          <div className="flex items-center justify-between" style={{ marginBottom: '.5rem' }}>
            <div className="res-eyebrow" style={{ color: 'var(--primary)' }}>Keyword Kill: {suggestion.word}</div>
            <button className="btn-sm" onClick={() => setSuggestion(null)}>Dismiss</button>
          </div>
          <div style={{ fontSize: '.95rem', color: 'var(--tx1)', fontWeight: 600, fontStyle: 'italic', padding: '1rem', background: 'var(--bg)', borderRadius: '8px', border: '1px solid var(--border)' }}>
            {suggestion.bullet}
          </div>
          <p style={{ fontSize: '.7rem', color: 'var(--tx3)', marginTop: '.5rem' }}>
            Copy this bullet into your LaTeX summary or experience section to fix the gap.
          </p>
        </div>
      )}
    </div>
  )
}

