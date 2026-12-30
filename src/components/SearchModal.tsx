import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  MessageSquare,
  Receipt,
  Search,
} from 'lucide-react';
import { Modal } from './Modal';
import type { Project, TabId } from '../types';

interface SearchResult {
  id: string;
  projectId: string;
  projectName: string;
  tab: TabId;
  kind: string;
  title: string;
  subtitle: string;
}

interface SearchModalProps {
  open: boolean;
  projects: Project[];
  onClose: () => void;
  onNavigate: (projectId: string, tab: TabId) => void;
}

export function SearchModal({ open, projects, onClose, onNavigate }: SearchModalProps) {
  const [query, setQuery] = useState('');

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const all: SearchResult[] = [];
    for (const p of projects) {
      all.push({
        id: `proj-${p.id}`,
        projectId: p.id,
        projectName: p.name,
        tab: 'overview',
        kind: 'Project',
        title: p.name,
        subtitle: `${p.client} · ${p.status}`,
      });
      for (const m of p.milestones) {
        all.push({
          id: `ms-${m.id}`,
          projectId: p.id,
          projectName: p.name,
          tab: 'milestones',
          kind: 'Milestone',
          title: m.title,
          subtitle: `${p.name} · ${m.status}`,
        });
      }
      for (const d of p.deliverables) {
        all.push({
          id: `dv-${d.id}`,
          projectId: p.id,
          projectName: p.name,
          tab: 'deliverables',
          kind: 'Deliverable',
          title: d.title,
          subtitle: `${p.name} · ${d.type} ${d.version}`,
        });
      }
      for (const t of p.tickets) {
        all.push({
          id: `tk-${t.id}`,
          projectId: p.id,
          projectName: p.name,
          tab: 'requests',
          kind: 'Request',
          title: `#${t.id} ${t.title}`,
          subtitle: `${p.name} · ${t.priority} · ${t.status}`,
        });
      }
      for (const inv of p.invoices) {
        all.push({
          id: `inv-${inv.id}`,
          projectId: p.id,
          projectName: p.name,
          tab: 'invoices',
          kind: 'Invoice',
          title: `${inv.number} — ${inv.title}`,
          subtitle: `${p.name} · ${inv.status}`,
        });
      }
    }
    if (!q) return all.slice(0, 14);
    return all
      .filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.subtitle.toLowerCase().includes(q) ||
          r.kind.toLowerCase().includes(q),
      )
      .slice(0, 24);
  }, [projects, query]);

  function renderIcon(kind: string) {
    if (kind === 'Milestone') return <CheckCircle2 size={15} />;
    if (kind === 'Deliverable') return <FolderKanban size={15} />;
    if (kind === 'Request') return <MessageSquare size={15} />;
    if (kind === 'Invoice') return <Receipt size={15} />;
    return <Search size={15} />;
  }

  return (
    <Modal open={open} title="Search Workspace" onClose={onClose}>
      <div className="form-stack">
        <div className="search-box" style={{ width: '100%' }}>
          <Search size={15} />
          <input
            autoFocus
            className="input"
            placeholder="Search projects, milestones, deliverables, tickets, invoices..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 360, overflowY: 'auto' }}>
          {results.length === 0 ? (
            <div style={{ padding: '24px 12px', textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
              {projects.length === 0
                ? 'No projects in your workspace yet.'
                : `No matches found for "${query}".`}
            </div>
          ) : (
            results.map((r) => (
              <button
                key={r.id}
                type="button"
                className="search-result-btn"
                onClick={() => {
                  onNavigate(r.projectId, r.tab);
                  setQuery('');
                  onClose();
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                  <span style={{ color: 'var(--accent)', flexShrink: 0 }}>{renderIcon(r.kind)}</span>
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 13.5,
                        fontWeight: 600,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {r.title}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{r.subtitle}</div>
                  </div>
                </div>
                <span className="tag" style={{ flexShrink: 0 }}>
                  {r.kind} <ArrowRight size={10} />
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
