import { useMemo, useState } from 'react';
import { CheckCircle2, Pencil, Plus, RotateCw, Search, Trash2 } from 'lucide-react';
import type { Milestone, MilestoneStatus } from '../types';
import { formatShortDate, statusTone } from '../utils/format';
import { Modal } from './Modal';

interface MilestonesTabProps {
  milestones: Milestone[];
  adminMode: boolean;
  onAdd: (data: Omit<Milestone, 'id'>) => void;
  onUpdate: (id: string, data: Omit<Milestone, 'id'>) => void;
  onCycleStatus: (id: string) => void;
  onDelete: (milestone: Milestone) => void;
}

const FILTERS: ('All' | MilestoneStatus)[] = ['All', 'Pending', 'In Progress', 'Completed'];

export function MilestonesTab({
  milestones,
  adminMode,
  onAdd,
  onUpdate,
  onCycleStatus,
  onDelete,
}: MilestonesTabProps) {
  const [filter, setFilter] = useState<'All' | MilestoneStatus>('All');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Milestone | null>(null);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState<MilestoneStatus>('Pending');
  const [desc, setDesc] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return milestones.filter((m) => {
      if (filter !== 'All' && m.status !== filter) return false;
      if (!q) return true;
      return m.title.toLowerCase().includes(q) || m.desc.toLowerCase().includes(q);
    });
  }, [milestones, filter, query]);

  function openCreate() {
    setEditing(null);
    setTitle('');
    setDate('');
    setStatus('Pending');
    setDesc('');
    setModalOpen(true);
  }

  function openEdit(m: Milestone) {
    setEditing(m);
    setTitle(m.title);
    setDate(m.date);
    setStatus(m.status);
    setDesc(m.desc);
    setModalOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      date,
      status,
      desc: desc.trim(),
    };
    if (editing) {
      onUpdate(editing.id, payload);
    } else {
      onAdd(payload);
    }
    setModalOpen(false);
  }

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
              placeholder="Search milestones..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {adminMode ? (
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
              <Plus size={14} /> Add Milestone
            </button>
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-inline">
          <CheckCircle2 size={24} />
          <h3>{milestones.length === 0 ? 'No milestones yet' : 'No matching milestones'}</h3>
          <p>
            {milestones.length === 0
              ? 'Add delivery phases and target dates so your client can track progress clearly.'
              : 'Try changing the status filter or clearing your search.'}
          </p>
          {adminMode && milestones.length === 0 ? (
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
              <Plus size={14} /> Create Milestone
            </button>
          ) : null}
        </div>
      ) : (
        <div className="list-stack">
          {filtered.map((m) => (
            <div className="card card-hover" key={m.id} style={{ padding: '16px 20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: 1, minWidth: 220 }}>
                  <span className={`status-dot ${statusTone(m.status)}`} />
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 600 }}>{m.title}</div>
                    {m.desc ? (
                      <p style={{ margin: '5px 0 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                        {m.desc}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    {formatShortDate(m.date)}
                  </span>

                  {adminMode ? (
                    <button
                      type="button"
                      className={`pill clickable ${statusTone(m.status)}`}
                      title="Click to advance status"
                      onClick={() => onCycleStatus(m.id)}
                    >
                      {m.status} <RotateCw size={10} />
                    </button>
                  ) : (
                    <span className={`pill ${statusTone(m.status)}`}>{m.status}</span>
                  )}

                  {adminMode ? (
                    <div style={{ display: 'flex', gap: 2 }}>
                      <button
                        type="button"
                        className="icon-btn sm"
                        title="Edit milestone"
                        onClick={() => openEdit(m)}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn sm danger"
                        title="Delete milestone"
                        onClick={() => onDelete(m)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Milestone' : 'Add Milestone'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="milestoneForm" className="btn btn-primary btn-sm">
              {editing ? 'Save Changes' : 'Add Milestone'}
            </button>
          </>
        }
      >
        <form id="milestoneForm" className="form-stack" onSubmit={handleSubmit}>
          <div className="field">
            <label className="field-label" htmlFor="mTitle">
              Title *
            </label>
            <input
              id="mTitle"
              className="input"
              required
              placeholder="e.g., Discovery & Wireframes"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
            />
          </div>
          <div className="form-grid-2">
            <div className="field">
              <label className="field-label" htmlFor="mDate">
                Target Date
              </label>
              <input
                id="mDate"
                type="date"
                className="input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="mStatus">
                Status
              </label>
              <select
                id="mStatus"
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value as MilestoneStatus)}
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="mDesc">
              Description
            </label>
            <textarea
              id="mDesc"
              className="textarea"
              placeholder="Key outputs and acceptance criteria..."
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              maxLength={500}
            />
          </div>
        </form>
      </Modal>
    </>
  );
}
