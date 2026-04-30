import { useState, useRef, useEffect } from 'react'

export default function LaTeXViewer({ latex, setLatex, filename }) {
  const [copied, setCopied] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [selection, setSelection] = useState(null)
  const [synonyms, setSynonyms] = useState([])
  const [powerLoading, setPowerLoading] = useState(false)
  const viewerRef = useRef(null)

  function copy() {
    navigator.clipboard.writeText(latex)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function download() {
    const a = document.createElement('a')
    a.href = `/api/download/${filename}`
    a.download = filename
    a.click()
  }
  
  async function save() {
    setSaving(true)
    try {
      const res = await fetch('/api/save_latex', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename, latex: latex })
      })
      if (res.ok) setIsEditing(false)
    } catch (e) {
      alert("Failed to save: " + e.message)
    } finally {
      setSaving(false)
    }
  }

  const handleSelection = (e) => {
    let text = ''
    let x = 0
    let y = 0

    if (isEditing) {
      const el = e.target
      text = el.value.substring(el.selectionStart, el.selectionEnd).trim()
      if (text) {
        // Approximate position for textarea (rough but works)
        const rect = el.getBoundingClientRect()
        x = rect.left + (rect.width / 2)
        y = rect.top + 20 
      }
    } else {
      const sel = window.getSelection()
      text = sel.toString().trim()
      if (text) {
        const range = sel.getRangeAt(0)
        const rect = range.getBoundingClientRect()
        x = rect.left + (rect.width / 2)
        y = rect.top
      }
    }

    if (text && text.length > 2 && text.length < 40) {
      setSelection({ text, x, y })
    } else {
      if (!synonyms.length) setSelection(null)
    }
  }

  const getPowerUps = async () => {
    if (!selection) return
    setPowerLoading(true)
    setSynonyms([])
    try {
      const resp = await fetch('/api/power_up', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: selection.text })
      })
      if (!resp.ok) throw new Error('Neural engine busy')
      const data = await resp.json()
      setSynonyms(Array.isArray(data.synonyms) ? data.synonyms : [])
    } catch (err) {
      console.error(err)
      alert("Neural Power-Up failed. Please try a different word.")
      setSelection(null)
    } finally {
      setPowerLoading(false)
    }
  }

  const applyPowerUp = (syn) => {
    const newLatex = latex.replace(selection.text, syn)
    setLatex(newLatex)
    setSelection(null)
    setSynonyms([])
  }

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '650px', position: 'relative' }}>
      <div className="latex-toolbar">
        <div className="card-title">📄 LaTeX — {filename}</div>
        <div className="btn-row">
          {isEditing ? (
            <>
              <button className="btn-sm" onClick={() => setIsEditing(false)}>Cancel</button>
              <button className="btn-sm featured" onClick={save} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </>
          ) : (
            <>
              <button className="btn-sm" onClick={() => setIsEditing(true)}>✏️ Edit</button>
              <button className={`btn-sm ${copied ? 'success' : ''}`} onClick={copy}>
                {copied ? '✓ Copied' : '⧉ Copy'}
              </button>
              <button className="btn-sm" onClick={download}>⬇ Download .tex</button>
            </>
          )}
        </div>
      </div>
      
      <div 
        ref={viewerRef}
        className="latex-container" 
        onMouseUp={handleSelection}
        style={{ flex: 1, position: 'relative' }}
      >
        {isEditing ? (
          <textarea 
            className="latex-code" 
            style={{ width: '100%', height: '100%', resize: 'none', border: 'none', outline: 'none' }}
            value={latex}
            onChange={e => setLatex(e.target.value)}
            onSelect={handleSelection}
            spellCheck={false}
          />
        ) : (
          <pre className="latex-code" style={{ height: '100%', margin: 0 }}>{latex}</pre>
        )}

        {selection && (
          <div 
            className="power-up-bubble"
            style={{ 
              position: 'fixed', 
              left: selection.x, 
              top: selection.y - 60,
              zIndex: 1000,
              transform: 'translateX(-50%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center'
            }}
          >
            {synonyms.length > 0 ? (
              <div className="synonym-list card">
                <div className="res-eyebrow" style={{ color: 'var(--primary)', marginBottom: '.5rem' }}>Neural Power-Ups</div>
                <div className="flex flex-wrap gap-xs">
                  {synonyms.map(s => (
                    <button key={s} className="btn-tag" onClick={() => applyPowerUp(s)}>{s}</button>
                  ))}
                  <button className="btn-tag" style={{ background: 'var(--bg-3)' }} onClick={() => setSelection(null)}>✕</button>
                </div>
              </div>
            ) : (
              <button className="btn-power-up" onClick={getPowerUps} disabled={powerLoading}>
                {powerLoading ? 'Thinking...' : '⚡ Power-Up Selection'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}


