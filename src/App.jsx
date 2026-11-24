import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  CloudUpload,
  CreditCard,
  Download,
  History,
  Image as ImageIcon,
  Layers3,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Menu,
  Play,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Trash2,
  WandSparkles,
  X,
  Zap,
} from 'lucide-react'
import './App.css'
import AuthModal from './components/AuthModal'
import CheckoutModal from './components/CheckoutModal'
import Dashboard from './components/Dashboard'
import { createUpload } from './lib/activity'
import { downloadImage } from './lib/download'
import { supabase } from './lib/supabase'

const MAX_FILE_SIZE = 10 * 1024 * 1024
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const WEBHOOK_URL = 'https://ayushnath17.app.n8n.cloud/webhook/Remove%20background'
const HISTORY_KEY = 'bgtool-history'
const HISTORY_LIMIT = 24

const features = [
  { icon: WandSparkles, title: 'One-click cutouts', description: 'Clean, accurate background removal without the usual editing busywork.' },
  { icon: Sparkles, title: 'AI precision', description: 'Smart edge detection keeps hair, product lines, and fine details intact.' },
  { icon: Layers3, title: 'Transparent PNGs', description: 'Export ready-to-use cutouts with a real transparent background every time.' },
  { icon: Zap, title: 'Fast by design', description: 'From upload to polished result in the time it takes to make a coffee.' },
  { icon: CloudUpload, title: 'Drop and go', description: 'Drag an image in or browse your device. No complicated setup required.' },
  { icon: LockKeyhole, title: 'Private by default', description: 'Files are sent for processing and are not kept as a personal image library.' },
  { icon: ImageIcon, title: 'Your formats', description: 'PNG, JPG, JPEG, and WEBP files are all welcome here.' },
  { icon: Download, title: 'Instant downloads', description: 'Save the final PNG with one click and get back to creating.' },
]

const steps = [
  { number: '01', icon: CloudUpload, title: 'Upload your image', description: 'Drop a product shot, portrait, or any image into the workspace.' },
  { number: '02', icon: ScanLine, title: 'AI finds the subject', description: 'BgTool maps the subject and carefully clears everything behind it.' },
  { number: '03', icon: Download, title: 'Download and use', description: 'Preview the transparent result, then take it anywhere you need.' },
]

const faqs = [
  { question: 'What is BgTool?', answer: 'BgTool is a focused background removal workspace that uses an AI service to isolate the subject in your image and return a transparent PNG.' },
  { question: 'Which image formats are supported?', answer: 'You can upload PNG, JPG, JPEG, and WEBP files up to 10 MB. The downloaded result is always a PNG.' },
  { question: 'Do I need an account?', answer: 'No. Upload an image and process it directly without signing up or entering payment details.' },
  { question: 'Are my images stored permanently?', answer: 'No. The product is designed around temporary processing. Your n8n workflow should remove the source and result files after the response is sent.' },
  { question: 'How long does processing take?', answer: 'Most images should return in a few seconds, depending on the image size and the AI provider connected to the processing workflow.' },
]

const plans = [
  {
    name: 'Free',
    price: '₹0',
    cadence: 'forever',
    description: 'Everything you need to start removing backgrounds today.',
    amount: 0,
    cta: 'Start for free',
    perks: ['Single-image cutouts', 'PNG, JPG, JPEG, and WEBP up to 10 MB', 'Transparent PNG downloads', 'Cutout history in your browser'],
  },
  {
    name: 'Pro',
    price: '₹299',
    cadence: 'per month',
    description: 'For creators shipping product and portrait work every week.',
    amount: 29900,
    cta: 'Upgrade to Pro',
    featured: true,
    perks: ['Everything in Free', 'Priority AI processing queue', 'Larger images up to 25 MB', 'Background replacement', 'Email support'],
  },
  {
    name: 'Business',
    price: '₹999',
    cadence: 'per month',
    description: 'For teams that need volume, seats, and an API.',
    amount: 99900,
    cta: 'Upgrade to Business',
    perks: ['Everything in Pro', '5 team seats', 'API access', 'Custom branding', 'Priority support'],
  },
]

const readDimensions = (url, setter) => {
  const image = new Image()
  image.onload = () => setter({ width: image.naturalWidth, height: image.naturalHeight })
  image.src = url
}

const readImageSize = (url) =>
  new Promise((resolve) => {
    const image = new Image()
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight })
    image.onerror = () => resolve({ width: null, height: null })
    image.src = url
  })

const toSecureUrl = (value) =>
  typeof value === 'string' ? value.replace(/^http:\/\//i, 'https://') : value

const loadHistory = () => {
  try {
    const stored = localStorage.getItem(HISTORY_KEY)
    if (!stored) return []
    const parsed = JSON.parse(stored)
    return Array.isArray(parsed)
      ? parsed
          .filter((item) => item && typeof item.resultUrl === 'string')
          .map((item) => ({ ...item, resultUrl: toSecureUrl(item.resultUrl) }))
      : []
  } catch {
    return []
  }
}

const formatTimestamp = (value) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))

function App() {
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [resultUrl, setResultUrl] = useState('')
  const [dimensions, setDimensions] = useState(null)
  const [resultDimensions, setResultDimensions] = useState(null)
  const [status, setStatus] = useState('idle')
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [comparePosition, setComparePosition] = useState(50)
  const [openFaq, setOpenFaq] = useState(0)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('editor')
  const [history, setHistory] = useState(loadHistory)
  const [user, setUser] = useState(null)
  const [authMode, setAuthMode] = useState(null)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [checkoutPlan, setCheckoutPlan] = useState(null)
  const [pendingPlan, setPendingPlan] = useState(null)
  const [route, setRoute] = useState(() => window.location.hash.replace(/^#\/?/, ''))
  const inputRef = useRef(null)

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  useEffect(() => {
    return () => {
      if (resultUrl) URL.revokeObjectURL(resultUrl)
    }
  }, [resultUrl])

  useEffect(() => {
    try {
      const persistable = history.filter((item) => item.resultUrl.startsWith('http'))
      localStorage.setItem(HISTORY_KEY, JSON.stringify(persistable))
    } catch {
      // Storage can be unavailable (private mode) or full; history stays in memory.
    }
  }, [history])

  useEffect(() => {
    if (!supabase) return undefined

    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (active) setUser(data.session?.user ?? null)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!user || !pendingPlan) return
    setCheckoutPlan(pendingPlan)
    setPendingPlan(null)
  }, [user, pendingPlan])

  useEffect(() => {
    const handleHashChange = () => setRoute(window.location.hash.replace(/^#\/?/, ''))
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  const selectFile = useCallback((nextFile) => {
    setActiveTab('editor')
    setError('')
    setResultUrl('')
    setResultDimensions(null)
    setStatus('idle')
    setProgress(0)

    if (!ACCEPTED_TYPES.includes(nextFile.type)) {
      setError('That file type is not supported. Please choose a PNG, JPG, JPEG, or WEBP image.')
      return
    }

    if (nextFile.size > MAX_FILE_SIZE) {
      setError('That image is larger than 10 MB. Please choose a smaller file.')
      return
    }

    const nextPreviewUrl = URL.createObjectURL(nextFile)
    setFile(nextFile)
    setPreviewUrl(nextPreviewUrl)
    readDimensions(nextPreviewUrl, setDimensions)
  }, [])

  useEffect(() => {
    const handlePaste = (event) => {
      const items = event.clipboardData?.items
      if (!items?.length) return
      const imageItem = Array.from(items).find((item) => item.type.startsWith('image/'))
      if (!imageItem) return
      const pastedFile = imageItem.getAsFile()
      if (!pastedFile) return
      event.preventDefault()
      selectFile(pastedFile)
    }

    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [selectFile])

  const handleFileChange = (event) => {
    const nextFile = event.target.files?.[0]
    if (nextFile) selectFile(nextFile)
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setIsDragging(false)
    const nextFile = event.dataTransfer.files?.[0]
    if (nextFile) selectFile(nextFile)
  }

  const resetWorkspace = () => {
    setFile(null)
    setPreviewUrl('')
    setResultUrl('')
    setDimensions(null)
    setResultDimensions(null)
    setStatus('idle')
    setProgress(0)
    setError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  const requestRemoval = () => {
    if (!file) return

    setError('')
    setStatus('uploading')
    setProgress(0)

    const request = new XMLHttpRequest()
    request.open('POST', WEBHOOK_URL)
    request.responseType = 'blob'
    request.setRequestHeader('Content-Type', file.type || 'application/octet-stream')
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) setProgress(Math.round((event.loaded / event.total) * 100))
    }
    request.onload = async () => {
      if (request.status < 200 || request.status >= 300) {
        setStatus('error')
        setError('The processing service could not complete this image. Please try again.')
        return
      }

      setStatus('processing')
      setProgress(100)
      const responseType = request.getResponseHeader('content-type') || ''
      let outputBlob = request.response
      let remoteSource = ''

      if (responseType.includes('application/json')) {
        try {
          const payload = JSON.parse(await request.response.text())
          const imageSource = payload.url || payload.image || payload.data || payload.result
          if (typeof imageSource !== 'string') throw new Error('Invalid response')
          remoteSource = toSecureUrl(imageSource)
          outputBlob = await fetch(remoteSource).then((response) => response.blob())
        } catch {
          setStatus('error')
          setError('The processing service returned an unexpected response. Please check the n8n workflow output.')
          return
        }
      }

      if (!outputBlob || !outputBlob.type.startsWith('image/')) {
        setStatus('error')
        setError('The processing service did not return an image. Please check the n8n workflow output.')
        return
      }

      const nextResultUrl = URL.createObjectURL(outputBlob)
      setResultUrl(nextResultUrl)
      readDimensions(nextResultUrl, setResultDimensions)
      setStatus('success')
      setHistory((current) =>
        [
          {
            id: `${Date.now()}`,
            name: file.name || 'bgtool-cutout',
            resultUrl: remoteSource || nextResultUrl,
            createdAt: Date.now(),
          },
          ...current,
        ].slice(0, HISTORY_LIMIT),
      )

      if (user && remoteSource) {
        const size = await readImageSize(nextResultUrl)
        createUpload({
          user_id: user.id,
          file_name: file.name || 'bgtool-cutout.png',
          result_url: remoteSource,
          file_size: file.size,
          width: size.width,
          height: size.height,
          status: 'success',
        }).catch(() => {
          // Saving activity is best-effort; the workspace result is already shown.
        })
      }
    }
    request.onerror = () => {
      setStatus('error')
      setError('The processing service could not be reached. Check the webhook connection and try again.')
    }
    request.send(file)
  }

  const downloadResult = () => {
    if (!resultUrl) return
    const baseName = file?.name?.replace(/\.[^/.]+$/, '') || 'bgtool-cutout'
    downloadImage(resultUrl, `${baseName}-no-background.png`)
  }

  const downloadHistoryItem = (item) => {
    const baseName = item.name.replace(/\.[^/.]+$/, '') || 'bgtool-cutout'
    downloadImage(item.resultUrl, `${baseName}-no-background.png`)
  }

  const clearHistory = () => {
    setHistory([])
  }

  const scrollToWorkspace = () => {
    document.getElementById('workspace')?.scrollIntoView({ behavior: 'smooth' })
    setMobileMenuOpen(false)
  }

  const openAuth = (nextMode) => {
    setAuthMode(nextMode)
    setMobileMenuOpen(false)
    setUserMenuOpen(false)
  }

  const closeAuth = () => {
    setAuthMode(null)
    setPendingPlan(null)
  }

  const signOut = async () => {
    setUserMenuOpen(false)
    setMobileMenuOpen(false)
    if (supabase) await supabase.auth.signOut()
  }

  const goToDashboard = () => {
    setUserMenuOpen(false)
    setMobileMenuOpen(false)
    window.location.hash = '/dashboard'
  }

  const handlePlanAction = (plan) => {
    if (plan.amount === 0) {
      if (user) scrollToWorkspace()
      else openAuth('signup')
      return
    }

    if (!user) {
      setPendingPlan(plan)
      openAuth('signup')
      return
    }

    setCheckoutPlan(plan)
  }

  const isDashboard = route.startsWith('dashboard')
  const dashboardSection = route.split('/')[1] || 'overview'

  if (isDashboard) {
    if (!user) {
      return (
        <div className="app-shell">
          <div className="ambient ambient-one" />
          <div className="ambient ambient-two" />
          <div className="dashboard-gate">
            <div className="modal-card">
              <div className="modal-head">
                <div>
                  <div className="eyebrow">Members area</div>
                  <h2>Sign in to your dashboard</h2>
                </div>
              </div>
              <p className="modal-lede">Your dashboard tracks every background you remove. Sign in or create a free account to see your uploads, history, and settings.</p>
              <div className="gate-actions">
                <button className="button button-gradient" onClick={() => openAuth('signin')}>Sign in <ArrowUpRight size={16} /></button>
                <button className="button button-outline" onClick={() => openAuth('signup')}>Create free account</button>
                <button className="text-button" onClick={() => { window.location.hash = 'top' }}>Back to site</button>
              </div>
            </div>
          </div>
          {authMode && (
            <AuthModal
              mode={authMode}
              notice=""
              onClose={closeAuth}
              onModeChange={setAuthMode}
            />
          )}
        </div>
      )
    }

    return <Dashboard user={user} section={dashboardSection} onSignOut={signOut} />
  }

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="site-header">
        <div className="container nav-wrap">
          <a className="brand" href="#top" aria-label="BgTool home">
            <img src="/BgTool_logo.png" alt="BgTool" />
            <span>BgTool</span>
          </a>
          <nav className={`main-nav ${mobileMenuOpen ? 'is-open' : ''}`}>
            <a href="#features" onClick={() => setMobileMenuOpen(false)}>Features</a>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>How it works</a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)}>Pricing</a>
            <a href="#about" onClick={() => setMobileMenuOpen(false)}>About</a>
            {user && (
              <a className="nav-dashboard" href="#/dashboard" onClick={() => setMobileMenuOpen(false)}>
                <LayoutDashboard size={14} /> Dashboard
              </a>
            )}
            {user ? (
              <>
                <span className="mobile-nav-account">{user.email}</span>
                <button className="mobile-nav-cta" onClick={signOut}>Sign out <LogOut size={16} /></button>
              </>
            ) : (
              <>
                <button className="mobile-nav-link" onClick={() => openAuth('signin')}>Sign in</button>
                <button className="mobile-nav-cta" onClick={() => openAuth('signup')}>Start for free <ArrowUpRight size={16} /></button>
              </>
            )}
          </nav>
          <div className="nav-actions">
            {user ? (
              <div className="user-menu">
                <button className="user-chip" onClick={() => setUserMenuOpen(!userMenuOpen)} aria-haspopup="menu" aria-expanded={userMenuOpen}>
                  <span className="user-avatar">{user.email.charAt(0).toUpperCase()}</span>
                  <span className="user-email">{user.email}</span>
                  <ChevronDown size={14} />
                </button>
                {userMenuOpen && (
                  <div className="user-dropdown" role="menu">
                    <div className="user-dropdown-head"><strong>{user.email}</strong><small>Signed in</small></div>
                    <button role="menuitem" onClick={goToDashboard}><LayoutDashboard size={14} /> Dashboard</button>
                    <button role="menuitem" onClick={signOut}><LogOut size={14} /> Sign out</button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <button className="text-button" onClick={() => openAuth('signin')}>Sign in</button>
                <button className="button button-small button-gradient" onClick={() => openAuth('signup')}>Start for free <ArrowUpRight size={16} /></button>
              </>
            )}
            <button className="menu-button" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-label="Toggle navigation">
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="hero-section">
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-dot" /> AI-powered image editing</div>
              <h1>Remove backgrounds.<br /><span>Keep what matters.</span></h1>
              <p className="hero-lede">Create clean, professional images in seconds. BgTool gives every idea a polished edge with one beautifully simple click.</p>
              <div className="hero-actions">
                <button className="button button-gradient button-large" onClick={scrollToWorkspace}>Remove a background <ArrowUpRight size={18} /></button>
                <a className="watch-link" href="#how-it-works"><span className="play-icon"><Play size={13} fill="currentColor" /></span> See how it works</a>
              </div>
              <div className="trust-row"><div className="trust-avatars"><span>JD</span><span>SK</span><span>AR</span><span>+</span></div><div><strong>Loved by 12,000+ creators</strong><small>Made for your next great idea</small></div></div>
            </div>
            <div className="hero-visual">
              <div className="visual-orbit orbit-one" />
              <div className="visual-orbit orbit-two" />
              <div className="hero-card hero-card-main">
                <div className="card-topline"><span className="mini-status"><span /> Ready when you are</span><span className="card-dots">•••</span></div>
                <div className="hero-art">
                  <div className="art-glow" />
                  <div className="art-blob blob-back" />
                  <div className="art-blob blob-front" />
                  <div className="art-cutout"><img src="/BgTool_logo.png" alt="BgTool visual mark" /></div>
                  <div className="floating-tag tag-top"><ScanLine size={14} /> Subject detected</div>
                  <div className="floating-tag tag-bottom"><Check size={14} /> Edge quality: high</div>
                </div>
                <div className="hero-card-footer"><span>bgtool-preview.png</span><span className="footer-check"><Check size={14} /> AI ready</span></div>
              </div>
              <div className="float-stat stat-top"><Sparkles size={16} /><div><strong>99.8%</strong><small>precision</small></div></div>
              <div className="float-stat stat-bottom"><div className="stat-ring"><ArrowUpRight size={15} /></div><div><strong>3.2 sec</strong><small>average time</small></div></div>
            </div>
          </div>
          <div className="container logo-strip"><span>Built for people making</span><div><strong>studio</strong><strong>shopify</strong><strong>notion</strong><strong>canva</strong><strong>figma</strong></div></div>
        </section>

        <section className="workspace-section" id="workspace">
          <div className="container">
            <div className="section-heading workspace-heading"><div><div className="eyebrow">The workspace</div><h2>Your fastest path to a <span>clean cutout.</span></h2></div><p>No layers, no masks, no learning curve. Just upload, remove, and move on.</p></div>
            <div className="workspace-card">
              <div className="workspace-toolbar">
                <div className="toolbar-left">
                  <div className="toolbar-title"><span className="toolbar-pulse" /> Background remover</div>
                  <div className="toolbar-tabs">
                    <button className={activeTab === 'editor' ? 'is-active' : ''} onClick={() => setActiveTab('editor')}>Editor</button>
                    <button className={activeTab === 'history' ? 'is-active' : ''} onClick={() => setActiveTab('history')}><History size={13} /> History{history.length > 0 && <em>{history.length}</em>}</button>
                  </div>
                </div>
                <div className="toolbar-meta"><ShieldCheck size={15} /> Private workspace</div>
              </div>
              {activeTab === 'history' && (
                <div className="history-panel">
                  {history.length === 0 ? (
                    <div className="history-empty">
                      <div className="empty-sparkle"><History size={22} /></div>
                      <strong>No cutouts yet</strong>
                      <span>Images you remove backgrounds from will appear here.</span>
                    </div>
                  ) : (
                    <>
                      <div className="history-grid">
                        {history.map((item) => (
                          <article className="history-card" key={item.id}>
                            <div className="history-thumb checker-preview"><img src={item.resultUrl} alt={item.name} loading="lazy" /></div>
                            <div className="history-info"><strong title={item.name}>{item.name}</strong><small>{formatTimestamp(item.createdAt)}</small></div>
                            <div className="history-card-actions"><button className="button button-quiet" onClick={() => downloadHistoryItem(item)}><Download size={14} /> Save PNG</button></div>
                          </article>
                        ))}
                      </div>
                      <div className="history-footer"><span>{history.length} cutout{history.length === 1 ? '' : 's'} in this workspace</span><button className="text-button" onClick={clearHistory}><Trash2 size={13} /> Clear history</button></div>
                    </>
                  )}
                </div>
              )}
              {activeTab === 'editor' && (
                <>
              {!file ? (
                <div className={`drop-zone ${isDragging ? 'is-dragging' : ''}`} onDragOver={(event) => { event.preventDefault(); setIsDragging(true) }} onDragLeave={() => setIsDragging(false)} onDrop={handleDrop} onClick={() => inputRef.current?.click()}>
                  <input ref={inputRef} type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" onChange={handleFileChange} />
                  <div className="upload-icon"><CloudUpload size={27} /></div>
                  <h3>Drop your image here</h3>
                  <p>or <button className="inline-button" onClick={(event) => { event.stopPropagation(); inputRef.current?.click() }}>browse your device</button></p>
                  <span className="upload-note">PNG, JPG, JPEG, WEBP <i /> Max 10 MB</span>
                </div>
              ) : (
                <div className="workspace-content">
                  <div className="workspace-preview-panel">
                    <div className="preview-heading"><span>Original image</span><button className="icon-button" onClick={resetWorkspace} aria-label="Remove image"><X size={16} /></button></div>
                    <div className="image-preview original-preview"><img src={previewUrl} alt="Original upload" /></div>
                    <div className="preview-meta"><span>{file.name}</span><span>{dimensions ? `${dimensions.width} × ${dimensions.height}` : 'Reading size...'}</span></div>
                  </div>
                  <div className="workspace-divider"><div className={`processing-node ${status === 'success' ? 'is-complete' : ''}`}><WandSparkles size={18} /></div><span /></div>
                  <div className="workspace-preview-panel result-panel">
                    <div className="preview-heading"><span>{resultUrl ? 'Background removed' : 'Your cutout'}</span>{resultUrl && <span className="result-badge"><Check size={13} /> Ready</span>}</div>
                    <div className="image-preview checker-preview">
                      {resultUrl ? <div className="comparison-stage"><img src={resultUrl} alt="Background removed result" className="result-image" style={{ clipPath: `inset(0 ${100 - comparePosition}% 0 0)` }} /><img src={previewUrl} alt="Original comparison" className="comparison-original" style={{ clipPath: `inset(0 0 0 ${comparePosition}%)` }} /><div className="comparison-line" style={{ left: `${comparePosition}%` }}><span><ChevronRight size={14} /><ChevronRight size={14} /></span></div><input className="compare-range" type="range" min="0" max="100" value={comparePosition} onChange={(event) => setComparePosition(event.target.value)} aria-label="Compare original and result" /></div> : <div className="result-empty"><div className="empty-sparkle"><Sparkles size={22} /></div><strong>Your result will appear here</strong><span>Transparent PNG preview</span></div>}
                    </div>
                    <div className="preview-meta"><span>{resultUrl ? 'Drag the line to compare' : 'AI-powered processing'}</span><span>{resultDimensions ? `${resultDimensions.width} × ${resultDimensions.height}` : 'Transparent PNG'}</span></div>
                  </div>
                </div>
              )}
              {file && <div className="workspace-controls"><div className="selected-file"><span className="file-mark"><ImageIcon size={17} /></span><div><strong>{file.name}</strong><small>{(file.size / 1024 / 1024).toFixed(2)} MB · Ready to process</small></div></div><div className="control-actions">{status === 'error' && <button className="button button-quiet" onClick={requestRemoval}><RefreshCw size={16} /> Try again</button>}{resultUrl ? <><button className="button button-quiet" onClick={resetWorkspace}>Process another</button><button className="button button-gradient" onClick={downloadResult}><Download size={17} /> Download PNG</button></> : <button className="button button-gradient" onClick={requestRemoval} disabled={status === 'uploading' || status === 'processing'}>{status === 'uploading' ? `Uploading ${progress}%` : status === 'processing' ? 'Removing background...' : <><WandSparkles size={17} /> Remove background</>}</button>}</div></div>}
              {file && (status === 'uploading' || status === 'processing') && <div className="progress-wrap"><div className="progress-label"><span>{status === 'uploading' ? 'Sending image securely...' : 'AI is finding the cleanest edge...'}</span><strong>{status === 'uploading' ? `${progress}%` : 'Working'}</strong></div><div className="progress-track"><span style={{ width: status === 'processing' ? '92%' : `${progress}%` }} /></div></div>}
              {error && <div className="error-message"><CircleHelp size={16} /> {error}</div>}
              {!file && <div className="workspace-footnote"><LockKeyhole size={14} /> Your image is only used for processing and is never added to a public gallery.</div>}
                </>
              )}
            </div>
          </div>
        </section>

        <section className="features-section" id="features">
          <div className="container"><div className="section-heading centered-heading"><div className="eyebrow">A better way to edit</div><h2>Everything you need for <span>perfect cutouts.</span></h2><p>Simple enough for a first try. Powerful enough to become part of your everyday toolkit.</p></div><div className="feature-grid">{features.map(({ icon: Icon, title, description }) => <article className="feature-card" key={title}><div className="feature-icon"><Icon size={21} /></div><h3>{title}</h3><p>{description}</p><ArrowUpRight className="feature-arrow" size={17} /></article>)}</div></div>
        </section>

        <section className="how-section" id="how-it-works">
          <div className="container how-grid"><div className="how-visual"><div className="how-glow" /><div className="how-image-frame"><div className="how-checker" /><div className="how-subject"><div className="subject-head" /><div className="subject-body" /><div className="subject-shadow" /></div><div className="scan-line"><span>AI edge scan</span></div></div><div className="how-badge"><Check size={15} /> Background gone</div></div><div className="how-copy"><div className="eyebrow">How it works</div><h2>Three simple steps.<br /><span>Perfect results.</span></h2><p className="section-lede">The whole experience is built to stay out of your way. Spend less time editing and more time making.</p><div className="step-list">{steps.map(({ number, icon: Icon, title, description }) => <div className="step-item" key={number}><div className="step-number">{number}</div><div className="step-icon"><Icon size={18} /></div><div><h3>{title}</h3><p>{description}</p></div></div>)}</div><button className="button button-outline" onClick={scrollToWorkspace}>Try it with an image <ArrowUpRight size={17} /></button></div></div>
        </section>

        <section className="use-cases-section" id="about">
          <div className="container"><div className="section-heading workspace-heading"><div><div className="eyebrow">Made for momentum</div><h2>One tool. <span>Many possibilities.</span></h2></div><p>From a product launch to a profile refresh, clean imagery helps good work look its best.</p></div><div className="use-case-grid"><article className="use-case-card use-case-wide"><div className="use-art product-art"><div className="product-bottle"><span>BG</span></div><div className="product-pedestal" /></div><div className="use-card-content"><span>For brands</span><h3>Make every product<br />look shelf-ready.</h3><a href="#workspace">Explore product shots <ArrowUpRight size={16} /></a></div></article><article className="use-case-card"><div className="use-art portrait-art"><div className="portrait-shape" /><div className="portrait-light" /></div><div className="use-card-content"><span>For creators</span><h3>Turn a good portrait into a great one.</h3><a href="#workspace">Create a cutout <ArrowUpRight size={16} /></a></div></article><article className="use-case-card"><div className="use-art campaign-art"><div className="campaign-card"><span>NEW</span><strong>Launch<br />something<br />good.</strong></div></div><div className="use-card-content"><span>For teams</span><h3>Design campaigns that<br />stand apart.</h3><a href="#workspace">Start creating <ArrowUpRight size={16} /></a></div></article></div></div>
        </section>

        <section className="pricing-section" id="pricing">
          <div className="container">
            <div className="section-heading centered-heading">
              <div className="eyebrow">Pricing</div>
              <h2>Start free.<br /><span>Upgrade when you scale.</span></h2>
              <p>Core background removal stays free forever. Paid plans add priority processing, bigger images, and team seats.</p>
            </div>
            <div className="pricing-grid">
              {plans.map((plan) => (
                <article className={`price-card ${plan.featured ? 'is-featured' : ''}`} key={plan.name}>
                  {plan.featured && <span className="popular-pill">Most popular</span>}
                  <div className="price-top">
                    <span>{plan.name}</span>
                    <span className="price-icon">{plan.featured ? <Sparkles size={14} /> : <Zap size={14} />}</span>
                  </div>
                  <div className="price-value">{plan.price}<small>{plan.cadence}</small></div>
                  <p>{plan.description}</p>
                  <div className="price-divider" />
                  <ul>
                    {plan.perks.map((perk) => <li key={perk}><Check size={14} /> {perk}</li>)}
                  </ul>
                  <button className={`button ${plan.featured ? 'button-gradient' : 'button-outline'}`} onClick={() => handlePlanAction(plan)}>
                    {plan.amount === 0 && user ? 'Go to workspace' : plan.cta} <ArrowUpRight size={16} />
                  </button>
                </article>
              ))}
            </div>
            <div className="pricing-note"><CreditCard size={13} /> Paid plans use Razorpay checkout. Card details never touch BgTool servers.</div>
          </div>
        </section>

        <section className="faq-section">
          <div className="container faq-grid"><div className="faq-intro"><div className="eyebrow">Need to know</div><h2>Questions, meet <span>answers.</span></h2><p>Everything you need to feel good about your next upload.</p><button className="button button-outline" onClick={scrollToWorkspace}>Go to workspace <ArrowUpRight size={16} /></button></div><div className="faq-list">{faqs.map((faq, index) => <div className={`faq-item ${openFaq === index ? 'is-open' : ''}`} key={faq.question}><button onClick={() => setOpenFaq(openFaq === index ? -1 : index)}><span>{faq.question}</span><ChevronDown size={18} /></button><div className="faq-answer"><p>{faq.answer}</p></div></div>)}</div></div>
        </section>
      </main>

      <footer className="site-footer"><div className="container"><div className="footer-main"><div className="footer-brand"><a className="brand" href="#top"><img src="/BgTool_logo.png" alt="BgTool" /><span>BgTool</span></a><p>Beautifully simple background removal for everything you are making next.</p><div className="footer-socials"><a href="#top" aria-label="Instagram">ig</a><a href="#top" aria-label="Dribbble">dr</a><a href="#top" aria-label="X">x</a></div></div><div className="footer-links"><div><strong>Product</strong><a href="#features">Features</a><a href="#how-it-works">How it works</a><a href="#pricing">Free plan</a><a href="#workspace">Workspace</a></div><div><strong>Company</strong><a href="#about">About us</a><a href="#top">Contact</a><a href="#top">Privacy</a><a href="#top">Terms</a></div></div><div className="footer-cta"><span>Ready to make<br /><em>something good?</em></span><button className="button button-gradient" onClick={scrollToWorkspace}>Get started <ArrowUpRight size={17} /></button></div></div><div className="footer-bottom"><span>© 2024 BgTool. Built for better ideas.</span><span>Upload. Remove. Download.</span></div></div></footer>
      {authMode && (
        <AuthModal
          mode={authMode}
          notice={pendingPlan ? `Create an account to continue upgrading to ${pendingPlan.name}.` : ''}
          onClose={closeAuth}
          onModeChange={setAuthMode}
        />
      )}
      {checkoutPlan && (
        <CheckoutModal plan={checkoutPlan} user={user} onClose={() => setCheckoutPlan(null)} />
      )}
    </div>
  )
}

export default App
