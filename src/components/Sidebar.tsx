import {
  Activity,
  CheckCircle2,
  Download,
  FolderKanban,
  Home,
  MessageSquare,
  Plus,
  Receipt,
  Search,
  Upload,
  X,
} from 'lucide-react';
import type { Project, TabId } from '../types';

interface SidebarProps {
  projects: Project[];
  activeProject: Project | null;
  activeTab: TabId;
  adminMode: boolean;
  open: boolean;
  onClose: () => void;
  onSelectProject: (id: string) => void;
  onSelectTab: (tab: TabId) => void;
  onToggleAdmin: () => void;
  onNewProject: () => void;
  onOpenSearch: () => void;
  onExport: () => void;
  onImport: () => void;
}

const NAV_ITEMS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'overview', label: 'Overview', icon: Home },
  { id: 'milestones', label: 'Milestones', icon: CheckCircle2 },
  { id: 'deliverables', label: 'Deliverables', icon: FolderKanban },
  { id: 'requests', label: 'Requests', icon: MessageSquare },
  { id: 'invoices', label: 'Invoices', icon: Receipt },
  { id: 'activity', label: 'Activity', icon: Activity },
];

export function Sidebar({
  projects,
  activeProject,
  activeTab,
  adminMode,
  open,
  onClose,
  onSelectProject,
  onSelectTab,
  onToggleAdmin,
  onNewProject,
  onOpenSearch,
  onExport,
  onImport,
}: SidebarProps) {
  const openTickets = activeProject
    ? activeProject.tickets.filter((t) => t.status !== 'Resolved').length
    : 0;
  const pendingDeliverables = activeProject
    ? activeProject.deliverables.filter((d) => d.status === 'Pending Review').length
    : 0;
  const unpaidInvoices = activeProject
    ? activeProject.invoices.filter((i) => i.status === 'Sent' || i.status === 'Overdue').length
    : 0;

  function getBadge(id: TabId): { count: number; tone: string } | null {
    if (!activeProject) return null;
    if (id === 'requests' && openTickets > 0) return { count: openTickets, tone: 'accent' };
    if (id === 'deliverables' && pendingDeliverables > 0)
      return { count: pendingDeliverables, tone: 'amber' };
    if (id === 'invoices' && unpaidInvoices > 0) return { count: unpaidInvoices, tone: 'amber' };
    return null;
  }

  return (
    <>
      <div
        className={`sidebar-backdrop ${open ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Portal Navigation">
        <div className="brand-row" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="brand-mark">NL</div>
            <div>
              <div className="brand-name">Nexxxus Labs</div>
              <div className="brand-sub">CLIENT PORTAL v2.0</div>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn sm"
            onClick={onClose}
            aria-label="Close navigation"
            style={{ display: open ? 'inline-flex' : 'none' }}
          >
            <X size={16} />
          </button>
        </div>

        <div className="sidebar-section">
          <button
            type="button"
            id="globalSearchTrigger"
            className="search-trigger"
            onClick={() => {
              onOpenSearch();
              onClose();
            }}
          >
            <span className="search-trigger-left">
              <Search size={14} />
              Search portal...
            </span>
            <span className="kbd">⌘K</span>
          </button>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-label-row">
            <label htmlFor="projectSelect" className="section-label">
              Active Project
            </label>
            {adminMode ? (
              <button
                type="button"
                className="inline-add-btn"
                onClick={() => {
                  onNewProject();
                  onClose();
                }}
              >
                <Plus size={11} />
                New
              </button>
            ) : null}
          </div>
          <select
            id="projectSelect"
            className="select"
            value={activeProject?.id ?? ''}
            onChange={(e) => onSelectProject(e.target.value)}
            disabled={projects.length === 0}
          >
            {projects.length === 0 ? (
              <option value="">No projects yet</option>
            ) : (
              projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))
            )}
          </select>
        </div>

        <nav className="nav-list">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const badge = getBadge(item.id);
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-tab={item.id}
                className={`nav-btn ${active ? 'active' : ''}`}
                disabled={!activeProject}
                style={!activeProject ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
                onClick={() => {
                  onSelectTab(item.id);
                  onClose();
                }}
              >
                <span className="nav-btn-left">
                  <Icon size={16} />
                  {item.label}
                </span>
                {badge ? <span className={`nav-badge ${badge.tone}`}>{badge.count}</span> : null}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="toggle-row" onClick={onToggleAdmin}>
            <div>
              <div className="toggle-title">Agency Admin</div>
              <div className="toggle-sub">Manage projects & billing</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={adminMode}
              aria-label="Toggle Agency Admin mode"
              className="switch"
              onClick={(e) => {
                e.stopPropagation();
                onToggleAdmin();
              }}
            >
              <span className="switch-thumb" />
            </button>
          </div>

          <div className="backup-row">
            <button type="button" className="btn btn-secondary btn-sm" onClick={onExport}>
              <Download size={13} />
              Export
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onImport}>
              <Upload size={13} />
              Import
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
