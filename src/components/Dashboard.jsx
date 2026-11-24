/* eslint-disable react/prop-types */
import { useCallback, useEffect, useState } from 'react'
import {
  ArrowLeft,
  History,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Settings,
  Upload,
} from 'lucide-react'
import { clearUploads, deleteUpload, fetchProfile, fetchUploads } from '../lib/activity'
import DashboardOverview from './dashboard/DashboardOverview'
import DashboardUploads from './dashboard/DashboardUploads'
import DashboardHistory from './dashboard/DashboardHistory'
import DashboardSettings from './dashboard/DashboardSettings'

const sections = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'uploads', label: 'Uploads', icon: Upload },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
]

const navigate = (id) => {
  window.location.hash = id === 'overview' ? '/dashboard' : `/dashboard/${id}`
}

export default function Dashboard({ user, section, onSignOut }) {
  const [uploads, setUploads] = useState([])
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!user) return
    try {
      const [items, record] = await Promise.all([fetchUploads(user.id), fetchProfile(user.id)])
      setUploads(items)
      setProfile(record)
      setError('')
    } catch (caught) {
      setError(caught.message || 'Could not load your activity right now.')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    setLoading(true)
    load()
  }, [load])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [section])

  const refresh = async () => {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }

  const handleDelete = async (id) => {
    const previous = uploads
    setUploads((current) => current.filter((item) => item.id !== id))
    try {
      await deleteUpload(id)
    } catch (caught) {
      setUploads(previous)
      setError(caught.message || 'Could not delete that item.')
    }
  }

  const handleClear = async () => {
    const previous = uploads
    setUploads([])
    try {
      await clearUploads(user.id)
    } catch (caught) {
      setUploads(previous)
      setError(caught.message || 'Could not clear your activity.')
    }
  }

  const goHome = () => {
    window.location.hash = 'top'
  }

  const signOut = async () => {
    await onSignOut()
    goHome()
  }

  return (
    <div className="app-shell dashboard-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="dashboard-topbar">
        <div className="dashboard-topbar-inner">
          <a className="brand" href="#top" onClick={goHome}>
            <img src="/BgTool_logo.png" alt="BgTool" />
            <span>BgTool</span>
          </a>
          <div className="dashboard-topbar-actions">
            <button className="text-button dash-back" onClick={goHome}>
              <ArrowLeft size={15} /> Back to site
            </button>
            <div className="user-menu">
              <span className="user-chip is-static">
                <span className="user-avatar">{(profile?.full_name || user.email).charAt(0).toUpperCase()}</span>
                <span className="user-email">{profile?.full_name || user.email}</span>
              </span>
            </div>
            <button className="button button-small button-quiet" onClick={signOut}>
              <LogOut size={15} /> Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="dashboard-body">
        <aside className="dash-nav">
          <span className="dash-nav-label">Workspace</span>
          {sections.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`dash-nav-item ${section === id ? 'is-active' : ''}`}
              onClick={() => navigate(id)}
            >
              <Icon size={17} />
              <span>{label}</span>
            </button>
          ))}
          <div className="dash-nav-foot">
            <span className="dash-plan-pill">{profile?.plan || 'free'} plan</span>
          </div>
        </aside>

        <main className="dash-main">
          <div className="dash-head">
            <div>
              <h1>{sections.find((item) => item.id === section)?.label || 'Dashboard'}</h1>
              <p>Signed in as {user.email}</p>
            </div>
            <button className="button button-quiet button-small" onClick={refresh} disabled={refreshing}>
              <RefreshCw size={15} className={refreshing ? 'is-spinning' : ''} /> {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>

          {error && <div className="error-message">{error}</div>}

          {section === 'overview' && (
            <DashboardOverview uploads={uploads} profile={profile} user={user} loading={loading} />
          )}
          {section === 'uploads' && (
            <DashboardUploads uploads={uploads} loading={loading} onDelete={handleDelete} />
          )}
          {section === 'history' && <DashboardHistory uploads={uploads} loading={loading} />}
          {section === 'settings' && (
            <DashboardSettings
              user={user}
              profile={profile}
              uploadCount={uploads.length}
              onProfileSaved={setProfile}
              onClearActivity={handleClear}
              onSignOut={signOut}
            />
          )}
        </main>
      </div>
    </div>
  )
}
