import { useState, useEffect } from 'react'
import websiteLogo from '../../../logo.png'

export default function Header({ currentRoute, setCurrentRoute }) {
  const [isDark, setIsDark] = useState(false)

  useEffect(() => {
    if (isDark) {
      document.documentElement.setAttribute('data-theme', 'dark')
    } else {
      document.documentElement.removeAttribute('data-theme')
    }
  }, [isDark])

  return (
    <header className="header">
      <div className="header-left">
        <div className="header-logo" onClick={() => setCurrentRoute('home')}>
          <img src={websiteLogo} alt="Neural Forge Logo" width="28" height="28" style={{ objectFit: 'contain' }} />
          <span className="logo-text">Neural Forge</span>
          <span className="header-badge">v2.1</span>
        </div>
        
        <nav className="header-nav">
          <button 
            className={`nav-link ${currentRoute === 'home' ? 'active' : ''}`}
            onClick={() => setCurrentRoute('home')}
          >
            Dashboard
          </button>
          <button 
            className={`nav-link ${currentRoute === 'about' ? 'active' : ''}`}
            onClick={() => setCurrentRoute('about')}
          >
            About
          </button>
          <button 
            className={`nav-link ${currentRoute === 'profile' ? 'active' : ''}`}
            onClick={() => setCurrentRoute('profile')}
          >
            Profile
          </button>
        </nav>
      </div>

      <div className="flex items-center gap-sm">
        <button 
          onClick={() => setIsDark(!isDark)} 
          className="btn-sm" 
          style={{ padding: '0.4rem', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
          title="Toggle Dark Mode"
        >
          {isDark ? '☀️' : '🌙'}
        </button>
        <span className="text-sm text-muted" style={{ marginLeft: '1rem' }}>AI · ATS · One-Page Enforced</span>
      </div>
    </header>
  )
}
