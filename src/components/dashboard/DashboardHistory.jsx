/* eslint-disable react/prop-types */
import { History } from 'lucide-react'
import { baseNameOf } from '../../lib/download'

const dayLabel = (date) => {
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return 'Today'
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(date)
}

const groupByDay = (uploads) => {
  const groups = []
  uploads.forEach((item) => {
    const date = new Date(item.created_at)
    const key = date.toDateString()
    let group = groups.find((entry) => entry.key === key)
    if (!group) {
      group = { key, label: dayLabel(date), items: [] }
      groups.push(group)
    }
    group.items.push(item)
  })
  return groups
}

export default function DashboardHistory({ uploads, loading }) {
  if (loading) return <div className="dash-loading">Loading history...</div>

  if (!uploads.length) {
    return (
      <div className="dash-empty is-large">
        <History size={22} />
        <strong>No history yet</strong>
        <span>Your timeline of background removals will build up here as you use the workspace.</span>
      </div>
    )
  }

  const groups = groupByDay(uploads)

  return (
    <div className="dash-section">
      <div className="dash-panel-head">
        <h3>Activity timeline</h3>
        <span>{uploads.length} event{uploads.length === 1 ? '' : 's'}</span>
      </div>
      <div className="timeline">
        {groups.map((group) => (
          <div className="timeline-group" key={group.key}>
            <div className="timeline-day">{group.label}</div>
            <ul className="timeline-list">
              {group.items.map((item) => (
                <li className="timeline-item" key={item.id}>
                  <span className="timeline-dot" />
                  <span className="dash-thumb checker-preview">
                    <img src={item.result_url} alt={item.file_name || 'cutout'} loading="lazy" />
                  </span>
                  <div className="timeline-info">
                    <strong>Removed background · {baseNameOf(item.file_name)}</strong>
                    <small>
                      {new Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(new Date(item.created_at))}
                      {item.status ? ` · ${item.status}` : ''}
                    </small>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
