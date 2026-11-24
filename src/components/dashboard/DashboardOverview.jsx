/* eslint-disable react/prop-types */
import { CalendarClock, CreditCard, ImageIcon, Sparkles, TrendingUp } from 'lucide-react'

const formatDate = (value) =>
  value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '—'

const relativeTime = (value) => {
  if (!value) return 'No activity yet'
  const diff = Date.now() - new Date(value).getTime()
  const minutes = Math.round(diff / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hr ago`
  const days = Math.round(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

export default function DashboardOverview({ uploads, profile, user, loading }) {
  const now = new Date()
  const thisMonth = uploads.filter((item) => {
    const created = new Date(item.created_at)
    return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear()
  }).length
  const lastUpload = uploads[0]

  const stats = [
    { icon: ImageIcon, label: 'Total cutouts', value: uploads.length, hint: 'All-time background removals' },
    { icon: TrendingUp, label: 'This month', value: thisMonth, hint: 'Cutouts in the current month' },
    { icon: CalendarClock, label: 'Last activity', value: relativeTime(lastUpload?.created_at), hint: lastUpload ? formatDate(lastUpload.created_at) : 'Nothing yet' },
    { icon: CreditCard, label: 'Current plan', value: (profile?.plan || 'free').toUpperCase(), hint: 'Manage it in Settings' },
  ]

  const recent = uploads.slice(0, 5)
  const greetingName = profile?.full_name || user.email.split('@')[0]

  return (
    <div className="dash-section">
      <div className="dash-welcome">
        <div className="dash-welcome-icon"><Sparkles size={20} /></div>
        <div>
          <h2>Welcome back, {greetingName}</h2>
          <p>Here is everything happening across your BgTool workspace.</p>
        </div>
      </div>

      <div className="stat-grid">
        {stats.map(({ icon: Icon, label, value, hint }) => (
          <article className="stat-card" key={label}>
            <div className="stat-card-top"><span>{label}</span><span className="stat-icon"><Icon size={16} /></span></div>
            <strong>{loading ? '—' : value}</strong>
            <small>{hint}</small>
          </article>
        ))}
      </div>

      <div className="dash-panel">
        <div className="dash-panel-head">
          <h3>Recent activity</h3>
          <span>{uploads.length} total</span>
        </div>
        {loading ? (
          <div className="dash-loading">Loading activity...</div>
        ) : recent.length === 0 ? (
          <div className="dash-empty">
            <ImageIcon size={22} />
            <strong>No activity yet</strong>
            <span>Remove a background from the workspace and it will appear here.</span>
          </div>
        ) : (
          <ul className="dash-list">
            {recent.map((item) => (
              <li className="dash-list-item" key={item.id}>
                <span className="dash-thumb checker-preview"><img src={item.result_url} alt={item.file_name || 'cutout'} loading="lazy" /></span>
                <div className="dash-list-info">
                  <strong>{item.file_name || 'cutout.png'}</strong>
                  <small>{formatDate(item.created_at)}</small>
                </div>
                <span className="dash-badge">{(item.status || 'success')}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
