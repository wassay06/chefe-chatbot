import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { gsap } from 'gsap'

const API_BASE = ''

// ==========================================
// Smart Auth Page Component
// ==========================================
function AuthPage({ onAuthSuccess }) {
  const [email, setEmail] = useState('')
  const [step, setStep] = useState('email') // 'email', 'login', 'signup'
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const cardRef = useRef(null)
  const formFieldsRef = useRef(null)

  // GSAP animation for initial card entry
  useEffect(() => {
    gsap.fromTo(cardRef.current, 
      { opacity: 0, y: 40, scale: 0.95 },
      { opacity: 1, y: 0, scale: 1, duration: 0.8, ease: 'power3.out' }
    )
  }, [])

  // GSAP transition when step changes
  useEffect(() => {
    if (formFieldsRef.current) {
      gsap.fromTo(formFieldsRef.current.children,
        { opacity: 0, y: 15 },
        { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out', stagger: 0.08 }
      )
    }
  }, [step])

  const validateEmail = (emailStr) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr)
  }

  const handleEmailSubmit = async (e) => {
    e.preventDefault()
    setError('')
    
    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setError('Please enter your email.')
      return
    }
    
    if (!validateEmail(trimmedEmail)) {
      setError('Please enter a valid email address.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/auth/check-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail })
      })
      const data = await res.json()
      
      if (!res.ok) {
        throw new Error(data.error || 'Server error checking email')
      }

      setLoading(false)
      if (data.exists) {
        setStep('login')
      } else {
        setStep('signup')
      }
    } catch (err) {
      setLoading(false)
      setError(err.message || 'Failed to connect to authentication server.')
    }
  }

  const handleAuthSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (step === 'login') {
      if (!password) {
        setError('Please enter your password.')
        return
      }

      setLoading(true)
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password })
        })
        const data = await res.json()
        setLoading(false)

        if (!res.ok) {
          setError(data.error || 'Invalid credentials.')
          return
        }

        setSuccess('Logged in successfully! Redirecting...')
        setTimeout(() => {
          onAuthSuccess(data.user)
        }, 1000)

      } catch (err) {
        setLoading(false)
        setError('Failed to log in. Please try again.')
      }

    } else if (step === 'signup') {
      const trimmedName = name.trim()
      if (!trimmedName) {
        setError('Please enter your name.')
        return
      }
      if (!password) {
        setError('Please enter a password.')
        return
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.')
        return
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.')
        return
      }

      setLoading(true)
      try {
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password, name: trimmedName })
        })
        const data = await res.json()
        setLoading(false)

        if (!res.ok) {
          setError(data.error || 'Failed to create account.')
          return
        }

        setSuccess('Account created successfully! Welcome to Chefé.')
        setTimeout(() => {
          onAuthSuccess(data.user)
        }, 1200)

      } catch (err) {
        setLoading(false)
        setError('Failed to register user. Please try again.')
      }
    }
  }

  const handleBack = () => {
    setError('')
    setSuccess('')
    setPassword('')
    setConfirmPassword('')
    setName('')
    setStep('email')
  }

  return (
    <div className="auth-page-container">
      {/* Dynamic Ambient Background Orbs */}
      <div className="decor-orb orb-1"></div>
      <div className="decor-orb orb-2"></div>
      <div className="decor-orb orb-3"></div>

      <div className="auth-card" ref={cardRef}>
        <div className="auth-brand">
          <div className="brand-logo-glowing">C</div>
          <h2>Chefé</h2>
          <p className="brand-tagline">Your AI Recipe Studio</p>
        </div>

        {error && (
          <div className="auth-error-banner">
            <span>⚠️</span> {error}
          </div>
        )}

        {success && (
          <div className="auth-success-banner">
            <span>✅</span> {success}
          </div>
        )}

        <form onSubmit={step === 'email' ? handleEmailSubmit : handleAuthSubmit} noValidate>
          <div ref={formFieldsRef} className="form-fields-wrapper">
            {step === 'email' && (
              <>
                <div className="form-group">
                  <label htmlFor="email">Email Address</label>
                  <input
                    type="email"
                    id="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    autoComplete="email"
                    required
                  />
                </div>
                <button type="submit" className="auth-submit-btn" disabled={loading}>
                  {loading ? <span className="spinner"></span> : 'Continue'}
                </button>
              </>
            )}

            {step === 'login' && (
              <>
                <div className="user-email-preview">
                  <span>👤 {email}</span>
                  <button type="button" className="change-email-btn" onClick={handleBack} disabled={loading}>
                    Change
                  </button>
                </div>
                
                <h3 className="step-title">Welcome back!</h3>
                <p className="step-desc">Enter your password to sign in</p>

                <div className="form-group">
                  <label htmlFor="password">Password</label>
                  <input
                    type="password"
                    id="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    autoFocus
                    required
                  />
                </div>
                
                <div className="auth-actions-row">
                  <button type="button" className="back-btn" onClick={handleBack} disabled={loading}>
                    ← Back
                  </button>
                  <button type="submit" className="auth-submit-btn flex-grow" disabled={loading}>
                    {loading ? <span className="spinner"></span> : 'Log In'}
                  </button>
                </div>
              </>
            )}

            {step === 'signup' && (
              <>
                <div className="user-email-preview">
                  <span>👤 {email}</span>
                  <button type="button" className="change-email-btn" onClick={handleBack} disabled={loading}>
                    Change
                  </button>
                </div>

                <h3 className="step-title">Create your account</h3>
                <p className="step-desc">Let's set up your Chefé profile</p>

                <div className="form-group">
                  <label htmlFor="name">Full Name</label>
                  <input
                    type="text"
                    id="name"
                    placeholder="Chef Parker"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={loading}
                    autoFocus
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="password">Password</label>
                  <input
                    type="password"
                    id="password"
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="confirmPassword">Confirm Password</label>
                  <input
                    type="password"
                    id="confirmPassword"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={loading}
                    required
                  />
                </div>

                <div className="auth-actions-row">
                  <button type="button" className="back-btn" onClick={handleBack} disabled={loading}>
                    ← Back
                  </button>
                  <button type="submit" className="auth-submit-btn flex-grow" disabled={loading}>
                    {loading ? <span className="spinner"></span> : 'Create Account'}
                  </button>
                </div>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}

// ==========================================
// Existing Chat Components
// ==========================================
function ChatBubble({ msg, onReply }) {
  const [replyText, setReplyText] = useState('')
  const [openReply, setOpenReply] = useState(false)

  return (
    <div className={`message-row ${msg.sender}`}>
      <div className="message-avatar">{msg.sender === 'ai' ? 'AI' : 'U'}</div>
      <div className="message-bubble">
        <div className="message-meta">
          <span>{msg.sender === 'ai' ? 'Chefé' : 'You'}</span>
        </div>
        <div className="message-content">{msg.content}</div>
        <div className="message-actions">
          <button type="button" className="reply-button" onClick={() => setOpenReply((state) => !state)}>
            Reply
          </button>
        </div>
        {openReply && (
          <div className="reply-box">
            <input
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write a follow-up..."
            />
            <button
              type="button"
              className="reply-submit"
              onClick={() => {
                onReply(msg.id, replyText)
                setReplyText('')
                setOpenReply(false)
              }}
            >
              Send
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function Thread({ messages, parentId = null, onReply }) {
  return (
    <div className="thread-list">
      {messages
        .filter((msg) => msg.parent_id === parentId)
        .map((msg) => (
          <div key={msg.id} className="thread-item">
            <ChatBubble msg={msg} onReply={onReply} />
            <Thread messages={messages} parentId={msg.id} onReply={onReply} />
          </div>
        ))}
    </div>
  )
}

// ==========================================
// Main Application Component
// ==========================================
function App() {
  const [theme, setTheme] = useState('dark')
  const [sessionId, setSessionId] = useState('')
  const [history, setHistory] = useState([])
  const [allSessions, setAllSessions] = useState([])
  const [sessionNames, setSessionNames] = useState({})
  const [allResponses, setAllResponses] = useState([])
  const [loading, setLoading] = useState(false)
  const [formValues, setFormValues] = useState({ llm_name: '4o', month: '', region: '', text: '' })
  
  // Persistent Auth State
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('chefe_user')
    return savedUser ? JSON.parse(savedUser) : null
  })

  const navRef = useRef(null)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [history])

  // GSAP animation for dashboard load after successful auth
  useEffect(() => {
    if (user && navRef.current) {
      gsap.from(navRef.current.children, {
        y: -24,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.08
      })
    }
  }, [user])

  const persistSessionNames = (names) => {
    localStorage.setItem('chefe_sessions', JSON.stringify(names))
    setSessionNames(names)
  }

  const deriveSessionName = (historyList, sid) => {
    const userMessage = historyList.find((item) => item.sender === 'user' && item.content?.trim())
    const text = userMessage?.content || historyList[0]?.content || ''
    if (!text) return `Session ${sid.slice(0, 8)}`
    const trimmed = text.trim().replace(/\s+/g, ' ')
    return trimmed.length > 35 ? `${trimmed.slice(0, 35).trim()}...` : trimmed
  }

  useEffect(() => {
    if (!user) return

    const initSession = async () => {
      const storedNames = JSON.parse(localStorage.getItem('chefe_sessions') || '{}')
      setSessionNames(storedNames)

      const savedSession = localStorage.getItem('chefe_session_id')
      if (savedSession) {
        await loadChat(savedSession, storedNames)
      } else {
        const res = await fetch(`${API_BASE}/api/new_session`)
        const data = await res.json()
        localStorage.setItem('chefe_session_id', data.session_id)
        setSessionId(data.session_id)
        const updatedNames = { ...storedNames, [data.session_id]: `New session` }
        persistSessionNames(updatedNames)
        await loadChat(data.session_id, updatedNames)
      }
    }
    initSession()
  }, [user])

  const loadChat = async (sid, existingNames = sessionNames) => {
    const res = await fetch(`${API_BASE}/api/chat/${sid}`)
    const data = await res.json()
    setHistory(data.history)
    setAllSessions(data.all_sessions)
    setAllResponses(data.all_responses)
    setSessionId(sid)
    localStorage.setItem('chefe_session_id', sid)

    const name = data.title || deriveSessionName(data.history, sid)
    const updatedNames = { ...existingNames, [sid]: name }
    persistSessionNames(updatedNames)
  }

  const handleInput = (key, value) => {
    setFormValues((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!formValues.text && !event.target.image.files.length) return

    setLoading(true)
    const formData = new FormData(event.target)
    formData.append('session_id', sessionId)

    const res = await fetch(`${API_BASE}/api/generate`, {
      method: 'POST',
      body: formData
    })
    const data = await res.json()

    setHistory(data.history)
    setAllResponses(data.all_responses)

    if (data.title) {
      const updatedNames = { ...sessionNames, [sessionId]: data.title }
      persistSessionNames(updatedNames)
    }

    setLoading(false)
    setFormValues((prev) => ({ ...prev, text: '' }))
    event.target.reset()
  }

  const handleReply = async (parentId, message) => {
    if (!message.trim()) return
    await fetch(`${API_BASE}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ parent_id: parentId, message, role: 'chef', model_name: '4o', session_id: sessionId })
    })
    await loadChat(sessionId)
  }

  const newChat = async () => {
    const res = await fetch(`${API_BASE}/api/new_session`)
    const data = await res.json()
    localStorage.setItem('chefe_session_id', data.session_id)
    const updatedNames = { ...sessionNames, [data.session_id]: `New session` }
    persistSessionNames(updatedNames)
    setSessionId(data.session_id)
    setHistory([])
    setAllResponses([])
    setAllSessions((prev) => [data.session_id, ...prev])
  }

  const deleteSession = async (sid) => {
    const remaining = allSessions.filter((id) => id !== sid)
    const updatedNames = { ...sessionNames }
    delete updatedNames[sid]
    persistSessionNames(updatedNames)
    setAllSessions(remaining)

    if (sid === sessionId) {
      if (remaining.length > 0) {
        await loadChat(remaining[0], updatedNames)
      } else {
        await newChat()
      }
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('chefe_user')
    localStorage.removeItem('chefe_session_id')
    localStorage.removeItem('chefe_sessions')
    setSessionNames({})
    setHistory([])
    setAllSessions([])
    setSessionId('')
    setUser(null)
  }

  // FORCE AUTHENTICATION: Show auth screen if no session
  if (!user) {
    return (
      <AuthPage 
        onAuthSuccess={(userData) => {
          localStorage.setItem('chefe_user', JSON.stringify(userData))
          setUser(userData)
        }} 
      />
    )
  }

  return (
    <div className="app-shell">
      {/* Left Sidebar */}
      <aside className="sidebar" ref={navRef}>
        <div className="sidebar-top">
          <button className="new-chat-btn" onClick={newChat}>
            ➕ New Chat
          </button>
        </div>

        <div className="sessions-container">
          <h3 className="sessions-title">Recent Chats</h3>
          <div className="sessions-list">
            {allSessions.length ? allSessions.map((sid, idx) => (
              <div 
                key={sid} 
                className={`session-item ${sid === sessionId ? 'active' : ''}`}
                onClick={() => loadChat(sid)}
              >
                <span className="session-name">{sessionNames[sid] || `Chat ${idx + 1}`}</span>
                <button 
                  className="session-delete-btn"
                  onClick={(e) => {
                    e.stopPropagation()
                    deleteSession(sid)
                  }}
                  title="Delete chat"
                >
                  🗑️
                </button>
              </div>
            )) : <p className="no-sessions">No chats yet</p>}
          </div>
        </div>

        <div className="sidebar-bottom">
          <button className="theme-toggle-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} title="Toggle theme">
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <button className="logout-btn" onClick={handleLogout} title="Logout">
            🚪 Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-content">
        {/* Top Header */}
        <header className="top-header">
          <div className="header-brand">
            <div className="brand-logo">C</div>
            <h1 className="brand-title">Chefé</h1>
          </div>
          <div className="header-actions">
            {user && <span className="user-name">{user.name || user.email}</span>}
          </div>
        </header>

        {/* Chat Section */}
        <main className="chat-section">
          <div className="chat-window">
            {history.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0, y: 20 }} 
                animate={{ opacity: 1, y: 0 }} 
                className="empty-state"
              >
                <div className="empty-brand">C</div>
                <h2>Welcome to Chefé</h2>
                <p>Ask for recipes, upload food photos, and explore seasonal menu ideas</p>
              </motion.div>
            ) : (
              <>
                <Thread messages={history} onReply={handleReply} />
                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Compose Area */}
          <form className="compose-area" onSubmit={handleSubmit}>
            <div className="compose-controls">
              <select 
                className="select-control" 
                name="llm_name" 
                value={formValues.llm_name} 
                onChange={(e) => handleInput('llm_name', e.target.value)}
                title="Select AI Model"
              >
                <option value="4o">GPT-4o</option>
                <option value="3.5">GPT-3.5</option>
                <option value="mistral">Mistral-7B</option>
                <option value="llama2">Llama-2</option>
              </select>

              <select 
                className="select-control" 
                name="month" 
                value={formValues.month} 
                onChange={(e) => handleInput('month', e.target.value)}
                title="Select Month"
              >
                <option value="">Any month</option>
                <option>January</option>
                <option>February</option>
                <option>March</option>
                <option>April</option>
                <option>May</option>
                <option>June</option>
                <option>July</option>
                <option>August</option>
                <option>September</option>
                <option>October</option>
                <option>November</option>
                <option>December</option>
              </select>

              <input 
                className="input-control" 
                name="region" 
                value={formValues.region} 
                onChange={(e) => handleInput('region', e.target.value)} 
                placeholder="Region..."
              />

              <label className="file-input-label">
                📷
                <input type="file" name="image" accept="image/*" style={{ display: 'none' }} />
              </label>
            </div>

            <div className="input-wrapper">
              <textarea
                name="text"
                value={formValues.text}
                onChange={(e) => handleInput('text', e.target.value)}
                className="message-input"
                placeholder="Ask Chefé... (e.g., Suggest a vegetarian dinner)"
                rows="3"
              />
              <button className="send-btn" type="submit" disabled={loading}>
                {loading ? '⏳' : '➤'}
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  )
}

export default App
