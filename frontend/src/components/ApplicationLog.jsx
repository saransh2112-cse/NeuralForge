import { useEffect, useState } from 'react'

function StatPill({ label, value, color }) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      padding: '.6rem 1.1rem',
      borderRadius: '10px',
      background: 'var(--card)',
      border: `1px solid ${color}33`,
      minWidth: '110px',
    }}>
      <span style={{ fontSize: '1.35rem', fontWeight: 800, color }}>{value}</span>
      <span style={{ fontSize: '.68rem', color: 'var(--tx3)', textTransform: 'uppercase', letterSpacing: '.5px', marginTop: '.1rem' }}>{label}</span>
    </div>
  )
}

export default function ApplicationLog() {
  const [entries, setEntries] = useState([])
  const [stats,   setStats]   = useState(null)
  const [loading, setLoading] = useState(true)

  function load() {
    setLoading(true)
    Promise.all([
      fetch('/api/log').then(r => r.json()),
      fetch('/api/log/stats').then(r => r.json()),
    ]).then(([logData, statsData]) => {
      setEntries(logData.entries || [])
      setStats(statsData)
      setLoading(false)
    }).catch(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  function deleteEntry(id) {
    fetch(`/api/log/${id}`, { method: 'DELETE' })
      .then(() => setEntries(prev => prev.filter(e => e.id !== id)))
  }

  const ratingColor = r => ({
    POOR: 'var(--error)', FAIR: 'var(--warn)',
    GOOD: 'var(--accent)', GREAT: 'var(--success)'
  })[r] || 'var(--tx2)'

  if (loading) return <div className="log-empty">Loading history…</div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

      {/* Stats bar */}
      {stats && stats.total_applications > 0 && (
        <div style={{ display: 'flex', gap: '.75rem', flexWrap: 'wrap' }}>
          <StatPill label="Total Runs"     value={stats.total_applications}    color="var(--primary-2)" />
          <StatPill label="Avg Improvement" value={`+${stats.avg_improvement}pts`} color="var(--success)" />
          {stats.best_score && (
            <StatPill label="Best ATS"
              value={`${stats.best_score.ats_after}/100`}
              color="var(--accent)" />
          )}
          {stats.by_domain?.[0] && (
            <StatPill label="Top Domain"   value={stats.by_domain[0].jd_domain} color="var(--secondary)" />
          )}
        </div>
      )}

      {/* Table */}
      <div className="card">
        <div className="card-title" style={{ marginBottom: '.75rem' }}>
          📒 Application History
          {entries.length > 0 && (
            <span style={{ marginLeft: 'auto', fontSize: '.7rem', color: 'var(--tx3)', fontWeight: 400 }}>
              {entries.length} run{entries.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>

        {entries.length === 0 ? (
          <div className="log-empty">No applications yet. Tailor a resume to see history here.</div>
        ) : (
          <div className="log-table-wrap">
            <table className="log-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Company</th>
                  <th>Role</th>
                  <th>Domain</th>
                  <th>Before</th>
                  <th>After</th>
                  <th>+Δ</th>
                  <th>Rating</th>
                  <th>Gaps</th>
                  <th>File</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id}>
                    <td style={{ color: 'var(--tx3)', whiteSpace: 'nowrap', fontSize: '.72rem' }}>{e.date}</td>
                    <td style={{ fontWeight: 600, color: 'var(--tx1)' }}>{e.company}</td>
                    <td style={{ color: 'var(--tx2)', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {e.role_title}
                    </td>
                    <td style={{ color: 'var(--tx3)' }}>{e.jd_domain}</td>
                    <td style={{ color: 'var(--tx3)' }}>
                      {(() => { const v = e.ats_before ?? e.ats_score_before; return v != null ? parseInt(v) : '—'; })()}
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--primary-2)' }}>
                      {(() => { const v = e.ats_after ?? e.ats_score_after; return v != null ? parseInt(v) : '—'; })()}
                    </td>
                    <td style={{ color: 'var(--success)', fontWeight: 600 }}>
                      {e.ats_improvement != null
                        ? (String(e.ats_improvement).startsWith('+') ? e.ats_improvement : `+${e.ats_improvement}`)
                        : '—'}
                    </td>
                    <td>
                      <span style={{ color: ratingColor(e.ats_rating), fontWeight: 700, fontSize: '.72rem' }}>
                        {e.ats_rating}
                      </span>
                    </td>
                    <td style={{ color: e.gaps_count > 0 ? 'var(--warn)' : 'var(--success)' }}>
                      {e.gaps_count}
                    </td>
                    <td>
                      {e.output_file ? (
                        <a
                          href={`/api/download/${e.output_folder ? e.output_folder + '/' : ''}${e.output_file}`}
                          download
                          style={{ color: 'var(--primary-2)', textDecoration: 'none', fontSize: '.72rem', whiteSpace: 'nowrap' }}
                        >
                          ⬇ {e.output_file}
                        </a>
                      ) : '—'}
                    </td>
                    <td>
                      <button
                        onClick={() => deleteEntry(e.id)}
                        style={{
                          background: 'none', border: 'none', cursor: 'pointer',
                          color: 'var(--tx3)', fontSize: '.75rem', padding: '.2rem .4rem',
                          borderRadius: '4px', transition: 'color .2s',
                        }}
                        onMouseEnter={ev => ev.target.style.color = 'var(--error)'}
                        onMouseLeave={ev => ev.target.style.color = 'var(--tx3)'}
                        title="Delete entry"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
