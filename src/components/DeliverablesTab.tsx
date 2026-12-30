import { useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  FolderKanban,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { Deliverable, DeliverableStatus } from '../types';
import { formatRelativeTime, sanitizeUrl, statusTone } from '../utils/format';
import { Modal } from './Modal';

interface DeliverablesTabProps {
  deliverables: Deliverable[];
  adminMode: boolean;
  onAdd: (data: Omit<Deliverable, 'id' | 'updatedAt'>) => void;
  onUpdate: (id: string, data: Omit<Deliverable, 'id' | 'updatedAt'>) => void;
  onSetStatus: (id: string, status: DeliverableStatus) => void;
  onDelete: (deliverable: Deliverable) => void;
}

const FILTERS: ('All' | DeliverableStatus)[] = [
  'All',
  'Pending Review',
  'In Progress',
  'Changes Requested',
  'Approved',
];

export function DeliverablesTab({
  deliverables,
  adminMode,
  onAdd,
  onUpdate,
  onSetStatus,
  onDelete,
}: DeliverablesTabProps) {
  const [filter, setFilter] = useState<'All' | DeliverableStatus>('All');
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Deliverable | null>(null);
  const [previewItem, setPreviewItem] = useState<Deliverable | null>(null);

  const [title, setTitle] = useState('');
  const [type, setType] = useState('Web App');
  const [version, setVersion] = useState('v1.0');
  const [status, setStatus] = useState<DeliverableStatus>('Pending Review');
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return deliverables.filter((d) => {
      if (filter !== 'All' && d.status !== filter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.type.toLowerCase().includes(q) ||
        d.notes.toLowerCase().includes(q)
      );
    });
  }, [deliverables, filter, query]);

  function openCreate() {
    setEditing(null);
    setTitle('');
    setType('Web App');
    setVersion('v1.0');
    setStatus('Pending Review');
    setUrl('');
    setNotes('');
    setError('');
    setFormOpen(true);
  }

  function openEdit(d: Deliverable) {
    setEditing(d);
    setTitle(d.title);
    setType(d.type);
    setVersion(d.version);
    setStatus(d.status);
    setUrl(d.url);
    setNotes(d.notes);
    setError('');
    setFormOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError('Deliverable title is required.');
      return;
    }
    let cleanUrl = '';
    if (url.trim()) {
      const sanitized = sanitizeUrl(url);
      if (!sanitized) {
        setError('Please enter a valid http://, https://, or mailto: link.');
        return;
      }
      cleanUrl = sanitized;
    }
    const payload = {
      title: title.trim(),
      type: type.trim() || 'Asset',
      version: version.trim() || 'v1.0',
      status,
      url: cleanUrl,
      notes: notes.trim(),
    };
    if (editing) {
      onUpdate(editing.id, payload);
    } else {
      onAdd(payload);
    }
    setFormOpen(false);
  }

  const previewUrl = previewItem?.url ? sanitizeUrl(previewItem.url) : null;

  return (
    <>
      <div className="toolbar">
        <div className="filter-group">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className={`filter-chip ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div className="search-box">
            <Search size={14} />
            <input
              className="input"
              placeholder="Search deliverables..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {adminMode ? (
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
              <Plus size={14} /> Add Deliverable
            </button>
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-inline">
          <FolderKanban size={24} />
          <h3>{deliverables.length === 0 ? 'No deliverables uploaded' : 'No matching deliverables'}</h3>
          <p>
            {deliverables.length === 0
              ? 'Share staging URLs, design decks, PDF specs, or APK builds for client review.'
              : 'Adjust the status filter or search query to see other files.'}
          </p>
          {adminMode && deliverables.length === 0 ? (
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
              <Plus size={14} /> Add Deliverable
            </button>
          ) : null}
        </div>
      ) : (
        <div className="deliverables-grid">
          {filtered.map((d) => (
            <div className="deliverable-card" key={d.id}>
              <div>
                <div className="deliverable-meta-row">
                  <span className="tag">
                    {d.type} · {d.version}
                  </span>
                  <span className={`pill ${statusTone(d.status)}`}>{d.status}</span>
                </div>
                <div style={{ fontSize: 15.5, fontWeight: 600, lineHeight: 1.3 }}>{d.title}</div>
                {d.notes ? (
                  <p style={{ margin: '7px 0 0', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {d.notes}
                  </p>
                ) : null}
                <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 10 }}>
                  Updated {formatRelativeTime(d.updatedAt)}
                </div>
              </div>

              <div className="deliverable-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => setPreviewItem(d)}
                >
                  Preview
                </button>
                {d.status !== 'Approved' ? (
                  <button
                    type="button"
                    className="btn btn-accent-soft btn-sm"
                    onClick={() => onSetStatus(d.id, 'Approved')}
                  >
                    <Check size={13} /> Approve
                  </button>
                ) : null}
                {adminMode ? (
                  <>
                    <button
                      type="button"
                      className="icon-btn sm"
                      title="Edit deliverable"
                      onClick={() => openEdit(d)}
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn sm danger"
                      title="Delete deliverable"
                      onClick={() => onDelete(d)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        title={editing ? 'Edit Deliverable' : 'Add Deliverable'}
        onClose={() => setFormOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setFormOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="deliverableForm" className="btn btn-primary btn-sm">
              {editing ? 'Save Changes' : 'Add Deliverable'}
            </button>
          </>
        }
      >
        <form id="deliverableForm" className="form-stack" onSubmit={handleSubmit}>
          {error ? <div className="form-error">{error}</div> : null}
          <div className="field">
            <label className="field-label" htmlFor="dTitle">
              Title *
            </label>
            <input
              id="dTitle"
              className="input"
              required
              placeholder="e.g., Responsive Landing Page"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
            />
          </div>
          <div className="form-grid-3">
            <div className="field">
              <label className="field-label" htmlFor="dType">
                Type
              </label>
              <input
                id="dType"
                className="input"
                placeholder="PDF, Web App, APK"
                value={type}
                onChange={(e) => setType(e.target.value)}
                maxLength={40}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="dVer">
                Version
              </label>
              <input
                id="dVer"
                className="input"
                placeholder="v1.0"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                maxLength={20}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="dStatus">
                Status
              </label>
              <select
                id="dStatus"
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value as DeliverableStatus)}
              >
                <option value="In Progress">In Progress</option>
                <option value="Pending Review">Pending Review</option>
                <option value="Changes Requested">Changes Requested</option>
                <option value="Approved">Approved</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="dUrl">
              Asset / Preview URL
            </label>
            <input
              id="dUrl"
              className="input"
              placeholder="https://..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              maxLength={400}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="dNotes">
              Review Notes
            </label>
            <textarea
              id="dNotes"
              className="textarea"
              placeholder="Context for client sign-off or what changed in this version..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={600}
            />
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      <Modal
        open={Boolean(previewItem)}
        title={previewItem?.title ?? 'Deliverable Preview'}
        onClose={() => setPreviewItem(null)}
        footer={
          previewItem ? (
            <>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPreviewItem(null)}>
                Close
              </button>
              {previewItem.status !== 'Changes Requested' && previewItem.status !== 'Approved' ? (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    onSetStatus(previewItem.id, 'Changes Requested');
                    setPreviewItem(null);
                  }}
                >
                  Request Changes
                </button>
              ) : null}
              {previewItem.status !== 'Approved' ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    onSetStatus(previewItem.id, 'Approved');
                    setPreviewItem(null);
                  }}
                >
                  Approve Asset
                </button>
              ) : null}
            </>
          ) : null
        }
      >
        {previewItem ? (
          <div className="form-stack">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="tag">{previewItem.type}</span>
              <span className="tag">{previewItem.version}</span>
              <span className={`pill ${statusTone(previewItem.status)}`}>{previewItem.status}</span>
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
              {previewItem.notes || 'No review notes attached to this deliverable.'}
            </p>
            {previewUrl ? (
              <div className="helper-link-box" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <a href={previewUrl} target="_blank" rel="noopener noreferrer">
                  {previewUrl}
                </a>
                <ExternalLink size={14} style={{ color: '#34d399', flexShrink: 0 }} />
              </div>
            ) : (
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                No external link attached yet.
              </div>
            )}
          </div>
        ) : null}
      </Modal>
    </>
  );
}
