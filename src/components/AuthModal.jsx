/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import { ArrowUpRight, CircleHelp, LockKeyhole, Mail, X } from 'lucide-react'
import { supabase, supabaseConfigured } from '../lib/supabase'

export default function AuthModal({ mode, notice, onClose, onModeChange }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const isSignUp = mode === 'signup'

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')

    if (!supabaseConfigured) {
      setError('Authentication is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then reload the app.')
      return
    }

    if (password.length < 6) {
      setError('Use a password with at least 6 characters.')
      return
    }

    setBusy(true)
    try {
      if (isSignUp) {
        const { data, error: signUpError } = await supabase.auth.signUp({ email, password })
        if (signUpError) throw signUpError
        if (data.session) {
          onClose()
        } else {
          setMessage('Account created. Check your inbox to confirm your email, then sign in.')
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
        if (signInError) throw signInError
        onClose()
      }
    } catch (caught) {
      setError(caught.message || 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const switchMode = () => {
    setError('')
    setMessage('')
    onModeChange(isSignUp ? 'signin' : 'signup')
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-label={isSignUp ? 'Create your BgTool account' : 'Sign in to BgTool'}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <div className="eyebrow">{isSignUp ? 'Start for free' : 'Welcome back'}</div>
            <h2>{isSignUp ? 'Create your account' : 'Sign in'}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>

        <p className="modal-lede">
          {isSignUp
            ? 'No credit card needed. Create an account and start removing backgrounds in seconds.'
            : 'Sign in to keep your account and plan in sync across devices.'}
        </p>

        {notice && <div className="modal-note"><LockKeyhole size={15} /> {notice}</div>}

        <form onSubmit={handleSubmit}>
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 6 characters"
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              required
            />
          </label>

          {error && <div className="modal-note is-error"><CircleHelp size={15} /> {error}</div>}
          {message && <div className="modal-note is-ok"><Mail size={15} /> {message}</div>}

          <button className="button button-gradient modal-submit" type="submit" disabled={busy}>
            {busy ? 'Please wait...' : isSignUp ? <>Create free account <ArrowUpRight size={16} /></> : <>Sign in <ArrowUpRight size={16} /></>}
          </button>
        </form>

        <div className="modal-foot">
          <span>{isSignUp ? 'Already have an account?' : 'New to BgTool?'}</span>
          <button className="text-button" onClick={switchMode}>{isSignUp ? 'Sign in' : 'Create one free'}</button>
        </div>

        <div className="modal-secure"><LockKeyhole size={13} /> Secured by Supabase Auth</div>
      </div>
    </div>
  )
}
