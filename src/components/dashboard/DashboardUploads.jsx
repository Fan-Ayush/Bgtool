/* eslint-disable react/prop-types */
import { Download, ImageIcon, Trash2 } from 'lucide-react'
import { downloadImage, baseNameOf } from '../../lib/download'

const formatDate = (value) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))

const formatSize = (bytes) => (bytes ? `${(bytes / 1024 / 1024).toFixed(2)} MB` : '')

export default function DashboardUploads({ uploads, loading, onDelete }) {
  if (loading) return <div className="dash-loading">Loading your uploads...</div>

  if (!uploads.length) {
    return (
      <div className="dash-empty is-large">
        <ImageIcon size={22} />
        <strong>No uploads yet</strong>
        <span>Every background you remove will be saved here, with a link to download it again.</span>
      </div>
    )
  }

  return (
    <div className="dash-section">
      <div className="dash-panel-head">
        <h3>All uploads</h3>
        <span>{uploads.length} image{uploads.length === 1 ? '' : 's'}</span>
      </div>
      <div className="upload-grid">
        {uploads.map((item) => (
          <article className="upload-card" key={item.id}>
            <div className="upload-thumb checker-preview">
              <img src={item.result_url} alt={item.file_name || 'cutout'} loading="lazy" />
            </div>
            <div className="upload-info">
              <strong title={item.file_name}>{item.file_name || 'cutout.png'}</strong>
              <small>{formatDate(item.created_at)}</small>
              {item.file_size ? <small className="upload-size">{formatSize(item.file_size)} · {item.width && item.height ? `${item.width} × ${item.height}` : 'PNG'}</small> : null}
            </div>
            <div className="upload-actions">
              <button
                className="button button-quiet button-small"
                onClick={() => downloadImage(item.result_url, `${baseNameOf(item.file_name)}-no-background.png`)}
              >
                <Download size={14} /> Save PNG
              </button>
              <button className="icon-button" onClick={() => onDelete(item.id)} aria-label="Delete upload">
                <Trash2 size={15} />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
