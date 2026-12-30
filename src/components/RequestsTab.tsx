import { useMemo, useState } from 'react';
import { MessageSquare, Pencil, RotateCw, Search, Trash2 } from 'lucide-react';
import type { Ticket, TicketPriority, TicketStatus } from '../types';
import { statusTone } from '../utils/format';
import { Modal } from './Modal';

interface RequestsTabProps {
  tickets: Ticket[];
  adminMode: boolean;
  onCreate: (data: { title: string; category: string; priority: TicketPriority; desc: string }) => void;
  onUpdate: (
    id: string,
    data: { title: string; category: string; priority: TicketPriority; status: TicketStatus; desc: string; responseNote: string },
  ) => void;
  onCycleStatus: (id: string) => void;
  onDelete: (ticket: Ticket) => void;
}

const CATEGORIES = ['Change Request', 'Design Feedback', 'Bug Fix', 'Content Update', 'Billing Question'];
const FILTERS: ('All' | TicketStatus)[] = ['All', 'Open', 'In Progress', 'Resolved'];

export function RequestsTab({
  tickets,
  adminMode,
  onCreate,
  onUpdate,
  onCycleStatus,
  onDelete,
}: RequestsTabProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Change Request');
  const [priority, setPriority] = useState<TicketPriority>('Medium');
  const [desc, setDesc] = useState('');

  const [statusFilter, setStatusFilter] = useState<'All' | TicketStatus>('All');
  const [query, setQuery] = useState('');

  const [editing, setEditing] = useState<Ticket | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('Change Request');
  const [editPriority, setEditPriority] = useState<TicketPriority>('Medium');
  const [editStatus, setEditStatus] = useState<TicketStatus>('Open');
  const [editDesc, setEditDesc] = useState('');
  const [editNote, setEditNote] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.desc.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [tickets, statusFilter, query]);

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !desc.trim()) return;
    onCreate({
      title: title.trim(),
      category,
      priority,
      desc: desc.trim(),
    });
    setTitle('');
    setCategory('Change Request');
    setPriority('Medium');
    setDesc('');
  }

  function openEdit(t: Ticket) {
    setEditing(t);
    setEditTitle(t.title);
    setEditCategory(t.category || 'Change Request');
    setEditPriority(t.priority);
    setEditStatus(t.status);
    setEditDesc(t.desc);
    setEditNote(t.responseNote ?? '');
  }

  function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || !editTitle.trim()) return;
    onUpdate(editing.id, {
      title: editTitle.trim(),
      category: editCategory,
      priority: editPriority,
      status: editStatus,
      desc: editDesc.trim(),
      responseNote: editNote.trim(),
    });
    setEditing(null);
  }

  function priorityTone(p: TicketPriority): string {
    if (p === 'High') return 'rose';
    if (p === 'Medium') return 'amber';
    return 'zinc';
  }

  return (
    <div className="requests-grid">
      <div className="card">
        <h2 className="card-title">Submit a Request</h2>
        <p className="card-subtitle" style={{ marginBottom: 16 }}>
          Log feedback, revisions, or support tickets directly for this project.
        </p>

        <form className="form-stack" onSubmit={handleCreate}>
          <div className="field">
            <label className="field-label" htmlFor="reqTitle">
              Title *
            </label>
            <input
              id="reqTitle"
              className="input"
              required
              placeholder="e.g., Update pricing card copy"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
            />
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label className="field-label" htmlFor="reqCat">
                Category
              </label>
              <select
                id="reqCat"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="reqPrio">
                Priority
              </label>
              <select
                id="reqPrio"
                className="select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TicketPriority)}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="reqDesc">
              Details *
            </label>
            <textarea
              id="reqDesc"
              className="textarea"
              required
              placeholder="Describe what should be updated or resolved..."
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              maxLength={600}
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            Submit Ticket
          </button>
        </form>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="toolbar">
          <div className="filter-group">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                className={`filter-chip ${statusFilter === f ? 'active' : ''}`}
                onClick={() => setStatusFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="search-box">
            <Search size={14} />
            <input
              className="input"
              placeholder="Search tickets..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-inline">
            <MessageSquare size={24} />
            <h3>{tickets.length === 0 ? 'No requests submitted yet' : 'No matching tickets'}</h3>
            <p>
              {tickets.length === 0
                ? 'Use the form to log your first revision, question, or support ticket.'
                : 'Try adjusting your filter or search query.'}
            </p>
          </div>
        ) : (
          <div className="list-stack">
            {filtered.map((t) => (
              <div className="card card-hover" key={t.id} style={{ padding: '16px 18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="mono" style={{ fontSize: 11.5, color: '#34d399', fontWeight: 700 }}>
                        #{t.id}
                      </span>
                      <span style={{ fontSize: 14.5, fontWeight: 600 }}>{t.title}</span>
                      <span className={`pill ${priorityTone(t.priority)}`}>{t.priority}</span>
                      <span className="tag">{t.category}</span>
                    </div>
                    <p style={{ margin: '7px 0 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                      {t.desc}
                    </p>
                    {t.responseNote ? (
                      <div
                        style={{
                          marginTop: 10,
                          padding: '9px 12px',
                          borderRadius: 8,
                          background: 'var(--accent-soft)',
                          border: '1px solid var(--accent-border)',
                          fontSize: 12.5,
                          color: 'var(--text-primary)',
                        }}
                      >
                        <span className="mono" style={{ fontSize: 10.5, color: '#34d399', display: 'block', marginBottom: 3 }}>
                          AGENCY RESPONSE
                        </span>
                        {t.responseNote}
                      </div>
                    ) : null}
                    <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 9 }}>
                      Submitted {t.date}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                    {adminMode ? (
                      <button
                        type="button"
                        className={`pill clickable ${statusTone(t.status)}`}
                        title="Click to cycle status"
                        onClick={() => onCycleStatus(t.id)}
                      >
                        {t.status} <RotateCw size={10} />
                      </button>
                    ) : (
                      <span className={`pill ${statusTone(t.status)}`}>{t.status}</span>
                    )}
                    {adminMode ? (
                      <>
                        <button type="button" className="icon-btn sm" title="Edit / reply" onClick={() => openEdit(t)}>
                          <Pencil size={13} />
                        </button>
                        <button type="button" className="icon-btn sm danger" title="Delete ticket" onClick={() => onDelete(t)}>
                          <Trash2 size={13} />
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(editing)}
        title={editing ? `Edit Ticket #${editing.id}` : 'Edit Ticket'}
        onClose={() => setEditing(null)}
        footer={
          <>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button type="submit" form="editTicketForm" className="btn btn-primary btn-sm">
              Save Ticket
            </button>
          </>
        }
      >
        <form id="editTicketForm" className="form-stack" onSubmit={handleSaveEdit}>
          <div className="field">
            <label className="field-label" htmlFor="etTitle">
              Title *
            </label>
            <input
              id="etTitle"
              className="input"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
          </div>
          <div className="form-grid-3">
            <div className="field">
              <label className="field-label" htmlFor="etCat">
                Category
              </label>
              <select id="etCat" className="select" value={editCategory} onChange={(e) => setEditCategory(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="etPrio">
                Priority
              </label>
              <select id="etPrio" className="select" value={editPriority} onChange={(e) => setEditPriority(e.target.value as TicketPriority)}>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="etStatus">
                Status
              </label>
              <select id="etStatus" className="select" value={editStatus} onChange={(e) => setEditStatus(e.target.value as TicketStatus)}>
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="etDesc">
              Details
            </label>
            <textarea id="etDesc" className="textarea" value={editDesc} onChange={(e) => setEditDesc(e.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="etNote">
              Agency Response Note
            </label>
            <textarea
              id="etNote"
              className="textarea"
              placeholder="Share progress or resolution summary with the client..."
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
