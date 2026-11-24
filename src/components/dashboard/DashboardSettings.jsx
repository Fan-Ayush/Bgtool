/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import { Check, CircleHelp, KeyRound, LogOut, Mail, ShieldCheck, Trash2, User } from 'lucide-react'
import { updateProfile } from '../../lib/activity'
import { supabase } from '../../lib/supabase'

const emptyState = { busy: false, error: '', ok: '' }

export default function DashboardSettings({ user, profile, uploadCount, onProfileSaved, onClearActivity, onSignOut }) {
  const [fullName, setFullName] = useState(profile?.full_name || '')
  const [nameState, setNameState] = useState(emptyState)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [pwState, setPwState] = useState(emptyState)
  const [confirmClear, setConfirmClear] = useState(false)

  useEffect(() => {
    setFullName(profile?.full_name || '')
  }, [profile?.full_name])

  const saveName = async (event) => {
    event.preventDefault()
    setNameState({ busy: true, error: '', ok: '' })
    try {
      const value = fullName.trim() || null
      const updated = await updateProfile(user.id, { full_name: value })
      onProfileSaved(updated || { ...profile, full_name: value })
      setNameState({ busy: false, error: '', ok: 'Display name updated.' })
    } catch (caught) {
      setNameState({ busy: false, error: caught.message || 'Could not save your name.', ok: '' })
    }
  }

  const savePassword = async (event) => {
    event.preventDefault()
    if (password.length < 6) {
      setPwState({ busy: false, error: 'Use a password with at least 6 characters.', ok: '' })
      return
    }
    if (password !== confirm) {
      setPwState({ busy: false, error: 'The two passwords do not match.', ok: '' })
      return
    }
    setPwState({ busy: true, error: '', ok: '' })
    try {
      if (!supabase) throw new Error('Supabase is not configured.')
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      setPassword('')
      setConfirm('')
      setPwState({ busy: false, error: '', ok: 'Password updated. Use it next time you sign in.' })
    } catch (caught) {
      setPwState({ busy: false, error: caught.message || 'Could not update your password.', ok: '' })
    }
  }

  const clearActivity = async () => {
    if (!confirmClear) {
      setConfirmClear(true)
      return
    }
    setConfirmClear(false)
    await onClearActivity()
  }

  return (
    <div className="dash-section settings-grid">
      <section className="settings-card">
        <div className="settings-card-head">
          <span className="settings-icon"><User size={16} /></span>
          <div><h3>Profile</h3><p>How your name appears across BgTool.</p></div>
        </div>
        <form onSubmit={saveName}>
          <label className="field">
            <span>Display name</span>
            <input
              type="text"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Add your name"
              maxLength={60}
            />
          </label>
          <label className="field">
            <span>Email</span>
            <input type="email" value={user.email} readOnly disabled />
          </label>
          {nameState.error && <div className="modal-note is-error"><CircleHelp size={15} /> {nameState.error}</div>}
          {nameState.ok && <div className="modal-note is-ok"><Check size={15} /> {nameState.ok}</div>}
          <button className="button button-gradient button-small" type="submit" disabled={nameState.busy}>
            {nameState.busy ? 'Saving...' : 'Save profile'}
          </button>
        </form>
      </section>

      <section className="settings-card">
        <div className="settings-card-head">
          <span className="settings-icon"><KeyRound size={16} /></span>
          <div><h3>Change password</h3><p>Update the password used to sign in.</p></div>
        </div>
        <form onSubmit={savePassword}>
          <label className="field">
            <span>New password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 6 characters"
              autoComplete="new-password"
            />
          </label>
          <label className="field">
            <span>Confirm new password</span>
            <input
              type="password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              placeholder="Repeat your new password"
              autoComplete="new-password"
            />
          </label>
          {pwState.error && <div className="modal-note is-error"><CircleHelp size={15} /> {pwState.error}</div>}
          {pwState.ok && <div className="modal-note is-ok"><Check size={15} /> {pwState.ok}</div>}
          <button className="button button-gradient button-small" type="submit" disabled={pwState.busy}>
            {pwState.busy ? 'Updating...' : 'Update password'}
          </button>
        </form>
      </section>

      <section className="settings-card">
        <div className="settings-card-head">
          <span className="settings-icon"><ShieldCheck size={16} /></span>
          <div><h3>Account</h3><p>Your plan and account details.</p></div>
        </div>
        <div className="settings-rows">
          <div className="settings-row"><span><Mail size={14} /> Signed in as</span><strong>{user.email}</strong></div>
          <div className="settings-row"><span>Current plan</span><strong className="dash-plan-pill">{(profile?.plan || 'free')} plan</strong></div>
          <div className="settings-row"><span>Saved cutouts</span><strong>{uploadCount}</strong></div>
        </div>
        <button className="button button-quiet button-small" onClick={onSignOut}><LogOut size={15} /> Sign out</button>
      </section>

      <section className="settings-card is-danger">
        <div className="settings-card-head">
          <span className="settings-icon"><Trash2 size={16} /></span>
          <div><h3>Danger zone</h3><p>Remove all saved cutouts from your account. This cannot be undone.</p></div>
        </div>
        <button className={`button button-small ${confirmClear ? 'button-danger' : 'button-quiet'}`} onClick={clearActivity} disabled={uploadCount === 0}>
          <Trash2 size={15} /> {confirmClear ? 'Click again to confirm' : 'Clear all activity'}
        </button>
      </section>
    </div>
  )
}
