import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Menu,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  ActivityCategory,
  Deliverable,
  DeliverableStatus,
  Invoice,
  InvoiceStatus,
  Milestone,
  MilestoneStatus,
  PortalNotification,
  PortalState,
  Project,
  TabId,
  Ticket,
  TicketPriority,
  TicketStatus,
} from './types';
import { loadPortalState, savePortalState } from './storage/portalStore';
import {
  copyToClipboard,
  createId,
  downloadJson,
  formatShortDate,
  parseImportedState,
  statusTone,
} from './utils/format';
import { Sidebar } from './components/Sidebar';
import { EmptyWorkspace } from './components/EmptyWorkspace';
import { ProjectModal, type ProjectFormValues } from './components/ProjectModal';
import { SearchModal } from './components/SearchModal';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { ConfirmDialog } from './components/ConfirmDialog';
import { OverviewTab } from './components/OverviewTab';
import { MilestonesTab } from './components/MilestonesTab';
import { DeliverablesTab } from './components/DeliverablesTab';
import { RequestsTab } from './components/RequestsTab';
import { InvoicesTab } from './components/InvoicesTab';
import { ActivityTab } from './components/ActivityTab';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'emerald' | 'rose' | 'default';
}

interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

const SUPPORT_EMAIL = 'Helloimharsh.rawat@gmail.com';

export default function App() {
  const [state, setState] = useState<PortalState>(() => loadPortalState());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [confirmReq, setConfirmReq] = useState<ConfirmRequest | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    savePortalState(state);
  }, [state]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeProject = useMemo(
    () => state.projects.find((p) => p.id === state.activeProjectId) ?? state.projects[0] ?? null,
    [state.projects, state.activeProjectId],
  );

  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications],
  );

  function pushToast(text: string, tone: ToastMessage['tone'] = 'emerald') {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }

  function mutateProject(
    projectId: string,
    updater: (proj: Project) => Project,
    log?: { category: ActivityCategory; tab: TabId; title: string; text: string },
    extra?: Partial<PortalState>,
  ) {
    const now = new Date().toISOString();
    setState((prev) => {
      const nextProjects = prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const updated = updater(p);
        if (!log) return updated;
        return {
          ...updated,
          activity: [
            { id: createId('act'), category: log.category, text: log.text, timestamp: now },
            ...updated.activity,
          ].slice(0, 120),
        };
      });
      const nextNotifications = log
        ? [
            {
              id: createId('ntf'),
              projectId,
              tab: log.tab,
              category: log.category,
              title: log.title,
              message: log.text,
              timestamp: now,
              read: false,
            },
            ...prev.notifications,
          ].slice(0, 60)
        : prev.notifications;

      return {
        ...prev,
        ...extra,
        projects: nextProjects,
        notifications: nextNotifications,
      };
    });
  }

  // Project CRUD
  function handleSaveProject(values: ProjectFormValues) {
    const now = new Date().toISOString();
    if (editingProject) {
      mutateProject(
        editingProject.id,
        (p) => ({ ...p, ...values }),
        {
          category: 'project',
          tab: 'overview',
          title: 'Project Updated',
          text: `Updated details for "${values.name}"`,
        },
      );
      pushToast('Project updated');
      return;
    }

    const newProj: Project = {
      id: createId('proj'),
      ...values,
      createdAt: now,
      milestones: [],
      deliverables: [],
      tickets: [],
      invoices: [],
      activity: [
        {
          id: createId('act'),
          category: 'project',
          text: `Project "${values.name}" created for ${values.client}`,
          timestamp: now,
        },
      ],
    };

    const notification: PortalNotification = {
      id: createId('ntf'),
      projectId: newProj.id,
      tab: 'overview',
      category: 'project',
      title: 'New Project Created',
      message: `"${newProj.name}" added for ${newProj.client}`,
      timestamp: now,
      read: false,
    };

    setState((prev) => ({
      ...prev,
      activeProjectId: newProj.id,
      activeTab: 'overview',
      projects: [newProj, ...prev.projects],
      notifications: [notification, ...prev.notifications].slice(0, 60),
    }));
    pushToast(`Created "${newProj.name}"`);
  }

  function confirmDeleteProject(proj: Project) {
    setConfirmReq({
      title: `Delete "${proj.name}"?`,
      message:
        'This permanently removes the project along with its milestones, deliverables, tickets, and invoices from this browser workspace.',
      confirmLabel: 'Delete Project',
      onConfirm: () => {
        setState((prev) => {
          const remaining = prev.projects.filter((p) => p.id !== proj.id);
          return {
            ...prev,
            projects: remaining,
            activeProjectId: remaining[0]?.id ?? null,
            activeTab: 'overview',
            notifications: prev.notifications.filter((n) => n.projectId !== proj.id),
          };
        });
        pushToast(`Deleted "${proj.name}"`, 'default');
      },
    });
  }

  // Milestones
  function addMilestone(data: Omit<Milestone, 'id'>) {
    if (!activeProject) return;
    mutateProject(
      activeProject.id,
      (p) => ({ ...p, milestones: [...p.milestones, { id: createId('ms'), ...data }] }),
      {
        category: 'milestone',
        tab: 'milestones',
        title: 'Milestone Added',
        text: `Added milestone "${data.title}"`,
      },
    );
    pushToast('Milestone added');
  }

  function updateMilestone(id: string, data: Omit<Milestone, 'id'>) {
    if (!activeProject) return;
    mutateProject(
      activeProject.id,
      (p) => ({ ...p, milestones: p.milestones.map((m) => (m.id === id ? { ...m, ...data } : m)) }),
      {
        category: 'milestone',
        tab: 'milestones',
        title: 'Milestone Updated',
        text: `Updated milestone "${data.title}" (${data.status})`,
      },
    );
    pushToast('Milestone updated');
  }

  function cycleMilestoneStatus(id: string) {
    if (!activeProject) return;
    const target = activeProject.milestones.find((m) => m.id === id);
    if (!target) return;
    const order: MilestoneStatus[] = ['Pending', 'In Progress', 'Completed'];
    const next = order[(order.indexOf(target.status) + 1) % order.length];
    mutateProject(
      activeProject.id,
      (p) => ({ ...p, milestones: p.milestones.map((m) => (m.id === id ? { ...m, status: next } : m)) }),
      {
        category: 'milestone',
        tab: 'milestones',
        title: 'Milestone Status Changed',
        text: `Milestone "${target.title}" marked ${next}`,
      },
    );
  }

  function confirmDeleteMilestone(milestone: Milestone) {
    if (!activeProject) return;
    const pid = activeProject.id;
    setConfirmReq({
      title: 'Delete milestone?',
      message: `Remove "${milestone.title}" from this project?`,
      confirmLabel: 'Delete',
      onConfirm: () => {
        mutateProject(
          pid,
          (p) => ({ ...p, milestones: p.milestones.filter((m) => m.id !== milestone.id) }),
          {
            category: 'milestone',
            tab: 'milestones',
            title: 'Milestone Removed',
            text: `Deleted milestone "${milestone.title}"`,
          },
        );
        pushToast('Milestone deleted', 'default');
      },
    });
  }

  // Deliverables
  function addDeliverable(data: Omit<Deliverable, 'id' | 'updatedAt'>) {
    if (!activeProject) return;
    const now = new Date().toISOString();
    mutateProject(
      activeProject.id,
      (p) => ({
        ...p,
        deliverables: [{ id: createId('dv'), ...data, updatedAt: now }, ...p.deliverables],
      }),
      {
        category: 'deliverable',
        tab: 'deliverables',
        title: 'New Deliverable',
        text: `Added deliverable "${data.title}" ${data.version}`,
      },
    );
    pushToast('Deliverable added');
  }

  function updateDeliverable(id: string, data: Omit<Deliverable, 'id' | 'updatedAt'>) {
    if (!activeProject) return;
    const now = new Date().toISOString();
    mutateProject(
      activeProject.id,
      (p) => ({
        ...p,
        deliverables: p.deliverables.map((d) => (d.id === id ? { ...d, ...data, updatedAt: now } : d)),
      }),
      {
        category: 'deliverable',
        tab: 'deliverables',
        title: 'Deliverable Updated',
        text: `Updated "${data.title}" (${data.version})`,
      },
    );
    pushToast('Deliverable updated');
  }

  function setDeliverableStatus(id: string, nextStatus: DeliverableStatus) {
    if (!activeProject) return;
    const target = activeProject.deliverables.find((d) => d.id === id);
    if (!target) return;
    const now = new Date().toISOString();
    mutateProject(
      activeProject.id,
      (p) => ({
        ...p,
        deliverables: p.deliverables.map((d) =>
          d.id === id ? { ...d, status: nextStatus, updatedAt: now } : d,
        ),
      }),
      {
        category: 'deliverable',
        tab: 'deliverables',
        title: `Deliverable ${nextStatus}`,
        text: `"${target.title}" marked ${nextStatus}`,
      },
    );
    pushToast(`Marked as ${nextStatus}`);
  }

  function confirmDeleteDeliverable(d: Deliverable) {
    if (!activeProject) return;
    const pid = activeProject.id;
    setConfirmReq({
      title: 'Delete deliverable?',
      message: `Remove "${d.title}" from this project?`,
      confirmLabel: 'Delete',
      onConfirm: () => {
        mutateProject(
          pid,
          (p) => ({ ...p, deliverables: p.deliverables.filter((x) => x.id !== d.id) }),
          {
            category: 'deliverable',
            tab: 'deliverables',
            title: 'Deliverable Removed',
            text: `Deleted deliverable "${d.title}"`,
          },
        );
        pushToast('Deliverable deleted', 'default');
      },
    });
  }

  // Requests / Tickets
  function createTicket(data: { title: string; category: string; priority: TicketPriority; desc: string }) {
    if (!activeProject) return;
    const id = `NL-${state.ticketCounter}`;
    const date = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    mutateProject(
      activeProject.id,
      (p) => ({
        ...p,
        tickets: [{ id, status: 'Open', date, ...data }, ...p.tickets],
      }),
      {
        category: 'request',
        tab: 'requests',
        title: `New Request #${id}`,
        text: `Submitted ticket #${id}: "${data.title}"`,
      },
      { ticketCounter: state.ticketCounter + 1 },
    );
    pushToast(`Ticket #${id} submitted`);
  }

  function updateTicket(
    id: string,
    data: {
      title: string;
      category: string;
      priority: TicketPriority;
      status: TicketStatus;
      desc: string;
      responseNote: string;
    },
  ) {
    if (!activeProject) return;
    mutateProject(
      activeProject.id,
      (p) => ({ ...p, tickets: p.tickets.map((t) => (t.id === id ? { ...t, ...data } : t)) }),
      {
        category: 'request',
        tab: 'requests',
        title: `Ticket #${id} Updated`,
        text: `Updated #${id}: "${data.title}" (${data.status})`,
      },
    );
    pushToast(`Ticket #${id} updated`);
  }

  function cycleTicketStatus(id: string) {
    if (!activeProject) return;
    const target = activeProject.tickets.find((t) => t.id === id);
    if (!target) return;
    const order: TicketStatus[] = ['Open', 'In Progress', 'Resolved'];
    const next = order[(order.indexOf(target.status) + 1) % order.length];
    mutateProject(
      activeProject.id,
      (p) => ({ ...p, tickets: p.tickets.map((t) => (t.id === id ? { ...t, status: next } : t)) }),
      {
        category: 'request',
        tab: 'requests',
        title: `Ticket #${id} ${next}`,
        text: `Ticket #${id} marked ${next}`,
      },
    );
  }

  function confirmDeleteTicket(ticket: Ticket) {
    if (!activeProject) return;
    const pid = activeProject.id;
    setConfirmReq({
      title: `Delete ticket #${ticket.id}?`,
      message: `Remove "${ticket.title}" permanently?`,
      confirmLabel: 'Delete',
      onConfirm: () => {
        mutateProject(
          pid,
          (p) => ({ ...p, tickets: p.tickets.filter((t) => t.id !== ticket.id) }),
          {
            category: 'request',
            tab: 'requests',
            title: 'Ticket Removed',
            text: `Deleted ticket #${ticket.id}`,
          },
        );
        pushToast(`Deleted #${ticket.id}`, 'default');
      },
    });
  }

  // Invoices
  function addInvoice(data: Omit<Invoice, 'id'>) {
    if (!activeProject) return;
    mutateProject(
      activeProject.id,
      (p) => ({ ...p, invoices: [{ id: createId('inv'), ...data }, ...p.invoices] }),
      {
        category: 'invoice',
        tab: 'invoices',
        title: `Invoice ${data.number}`,
        text: `Created invoice ${data.number} — "${data.title}"`,
      },
      { invoiceCounter: state.invoiceCounter + 1 },
    );
    pushToast(`Created ${data.number}`);
  }

  function updateInvoice(id: string, data: Omit<Invoice, 'id'>) {
    if (!activeProject) return;
    mutateProject(
      activeProject.id,
      (p) => ({ ...p, invoices: p.invoices.map((inv) => (inv.id === id ? { ...inv, ...data } : inv)) }),
      {
        category: 'invoice',
        tab: 'invoices',
        title: `Invoice ${data.number} Updated`,
        text: `Updated invoice ${data.number} (${data.status})`,
      },
    );
    pushToast(`Updated ${data.number}`);
  }

  function setInvoiceStatus(id: string, status: InvoiceStatus) {
    if (!activeProject) return;
    const target = activeProject.invoices.find((i) => i.id === id);
    if (!target) return;
    mutateProject(
      activeProject.id,
      (p) => ({ ...p, invoices: p.invoices.map((inv) => (inv.id === id ? { ...inv, status } : inv)) }),
      {
        category: 'invoice',
        tab: 'invoices',
        title: `Invoice ${target.number}`,
        text: `Invoice ${target.number} marked ${status}`,
      },
    );
    pushToast(`${target.number} marked ${status}`);
  }

  function confirmDeleteInvoice(inv: Invoice) {
    if (!activeProject) return;
    const pid = activeProject.id;
    setConfirmReq({
      title: `Delete ${inv.number}?`,
      message: `Remove invoice "${inv.title}" permanently?`,
      confirmLabel: 'Delete',
      onConfirm: () => {
        mutateProject(
          pid,
          (p) => ({ ...p, invoices: p.invoices.filter((i) => i.id !== inv.id) }),
          {
            category: 'invoice',
            tab: 'invoices',
            title: 'Invoice Deleted',
            text: `Deleted invoice ${inv.number}`,
          },
        );
        pushToast(`Deleted ${inv.number}`, 'default');
      },
    });
  }

  // Backup Export / Import
  function handleExport() {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadJson(state, `nexxxus-labs-portal-${stamp}.json`);
    pushToast('Workspace backup exported');
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = parseImportedState(String(reader.result || ''));
        setState(imported);
        pushToast(`Imported ${imported.projects.length} project${imported.projects.length === 1 ? '' : 's'}`);
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Invalid backup file', 'rose');
      }
    };
    reader.readAsText(file);
  }

  async function handleCopyEmail() {
    const ok = await copyToClipboard(SUPPORT_EMAIL);
    if (ok) {
      pushToast('Support email copied');
    } else {
      pushToast(SUPPORT_EMAIL, 'default');
    }
  }

  function openNotification(n: PortalNotification) {
    setState((prev) => ({
      ...prev,
      activeProjectId: prev.projects.some((p) => p.id === n.projectId) ? n.projectId : prev.activeProjectId,
      activeTab: n.tab,
      notifications: prev.notifications.map((x) => (x.id === n.id ? { ...x, read: true } : x)),
    }));
    setNotifOpen(false);
  }

  return (
    <div className="app-shell">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        style={{ display: 'none' }}
        onChange={handleImportFile}
      />

      {/* Mobile Topbar */}
      <header className="mobile-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="brand-mark sm">NL</div>
          <div>
            <div className="brand-name" style={{ fontSize: 14 }}>
              Nexxxus Labs
            </div>
            <div className="brand-sub">Client Portal</div>
          </div>
        </div>
        <div className="mobile-actions">
          <button
            type="button"
            className="icon-btn"
            aria-label="Notifications"
            onClick={() => setNotifOpen(true)}
          >
            <Bell size={16} />
            {unreadCount > 0 ? <span className="notif-dot">{unreadCount}</span> : null}
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="Open menu"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={18} />
          </button>
        </div>
      </header>

      <Sidebar
        projects={state.projects}
        activeProject={activeProject}
        activeTab={state.activeTab}
        adminMode={state.adminMode}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onSelectProject={(id) => setState((prev) => ({ ...prev, activeProjectId: id }))}
        onSelectTab={(tab) => setState((prev) => ({ ...prev, activeTab: tab }))}
        onToggleAdmin={() => {
          setState((prev) => ({ ...prev, adminMode: !prev.adminMode }));
          pushToast(state.adminMode ? 'Switched to Client View' : 'Agency Admin enabled', 'default');
        }}
        onNewProject={() => {
          setEditingProject(null);
          setProjectModalOpen(true);
        }}
        onOpenSearch={() => setSearchOpen(true)}
        onExport={handleExport}
        onImport={() => fileInputRef.current?.click()}
      />

      <main className="main-col">
        {activeProject ? (
          <>
            <header className="topbar">
              <div className="topbar-title-wrap">
                <div className="topbar-title-row">
                  <h1 className="page-title">{activeProject.name}</h1>
                  <span className={`pill ${statusTone(activeProject.status)}`}>
                    {activeProject.status}
                  </span>
                  {state.adminMode ? <span className="pill amber">ADMIN MODE</span> : null}
                </div>
                <p className="page-meta">
                  Client: {activeProject.client} · Lead: {activeProject.lead}
                  {activeProject.dueDate ? ` · Target: ${formatShortDate(activeProject.dueDate)}` : ''}
                </p>
              </div>

              <div className="topbar-actions">
                <button
                  type="button"
                  className="icon-btn desktop-only"
                  aria-label="Notifications"
                  onClick={() => setNotifOpen(true)}
                >
                  <Bell size={16} />
                  {unreadCount > 0 ? <span className="notif-dot">{unreadCount}</span> : null}
                </button>

                {state.adminMode ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setEditingProject(activeProject);
                        setProjectModalOpen(true);
                      }}
                    >
                      <Pencil size={13} /> Edit
                    </button>
                    <button
                      type="button"
                      className="icon-btn danger"
                      title="Delete project"
                      aria-label="Delete project"
                      onClick={() => confirmDeleteProject(activeProject)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </>
                ) : null}

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setState((prev) => ({ ...prev, activeTab: 'requests' }))}
                >
                  <Plus size={14} /> New Request
                </button>
              </div>
            </header>

            <div className="content-container">
              {state.activeTab === 'overview' ? (
                <OverviewTab
                  project={activeProject}
                  adminMode={state.adminMode}
                  onNavigateTab={(tab) => setState((prev) => ({ ...prev, activeTab: tab }))}
                  onEditProject={() => {
                    setEditingProject(activeProject);
                    setProjectModalOpen(true);
                  }}
                />
              ) : null}

              {state.activeTab === 'milestones' ? (
                <MilestonesTab
                  milestones={activeProject.milestones}
                  adminMode={state.adminMode}
                  onAdd={addMilestone}
                  onUpdate={updateMilestone}
                  onCycleStatus={cycleMilestoneStatus}
                  onDelete={confirmDeleteMilestone}
                />
              ) : null}

              {state.activeTab === 'deliverables' ? (
                <DeliverablesTab
                  deliverables={activeProject.deliverables}
                  adminMode={state.adminMode}
                  onAdd={addDeliverable}
                  onUpdate={updateDeliverable}
                  onSetStatus={setDeliverableStatus}
                  onDelete={confirmDeleteDeliverable}
                />
              ) : null}

              {state.activeTab === 'requests' ? (
                <RequestsTab
                  tickets={activeProject.tickets}
                  adminMode={state.adminMode}
                  onCreate={createTicket}
                  onUpdate={updateTicket}
                  onCycleStatus={cycleTicketStatus}
                  onDelete={confirmDeleteTicket}
                />
              ) : null}

              {state.activeTab === 'invoices' ? (
                <InvoicesTab
                  project={activeProject}
                  nextInvoiceNumber={`INV-${state.invoiceCounter}`}
                  adminMode={state.adminMode}
                  onAdd={addInvoice}
                  onUpdate={updateInvoice}
                  onSetStatus={setInvoiceStatus}
                  onDelete={confirmDeleteInvoice}
                />
              ) : null}

              {state.activeTab === 'activity' ? (
                <ActivityTab activity={activeProject.activity} />
              ) : null}
            </div>
          </>
        ) : (
          <EmptyWorkspace
            onCreateProject={() => {
              setEditingProject(null);
              setProjectModalOpen(true);
            }}
            onImport={() => fileInputRef.current?.click()}
          />
        )}

        <footer className="site-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="mono" style={{ color: 'var(--text-muted)' }}>
              Nexxxus Labs Support:
            </span>
            <button type="button" className="email-copy-btn" onClick={handleCopyEmail}>
              {SUPPORT_EMAIL}
            </button>
          </div>
          <div className="footer-links">
            <a href="https://t.me/NexXxus_Labs" target="_blank" rel="noopener noreferrer" className="footer-link">
              Telegram: @NexXxus_Labs
            </a>
            <a href="https://instagram.com/nexxxus_labs" target="_blank" rel="noopener noreferrer" className="footer-link">
              IG: @nexxxus_labs
            </a>
          </div>
        </footer>
      </main>

      <ProjectModal
        open={projectModalOpen}
        editingProject={editingProject}
        onClose={() => setProjectModalOpen(false)}
        onSave={handleSaveProject}
      />

      <SearchModal
        open={searchOpen}
        projects={state.projects}
        onClose={() => setSearchOpen(false)}
        onNavigate={(projectId, tab) =>
          setState((prev) => ({ ...prev, activeProjectId: projectId, activeTab: tab }))
        }
      />

      <NotificationsDrawer
        open={notifOpen}
        notifications={state.notifications}
        onClose={() => setNotifOpen(false)}
        onMarkAllRead={() =>
          setState((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) => ({ ...n, read: true })),
          }))
        }
        onClearAll={() => {
          setState((prev) => ({ ...prev, notifications: [] }));
          pushToast('Notifications cleared', 'default');
        }}
        onOpenItem={openNotification}
      />

      <ConfirmDialog
        open={Boolean(confirmReq)}
        title={confirmReq?.title ?? ''}
        message={confirmReq?.message ?? ''}
        confirmLabel={confirmReq?.confirmLabel}
        onConfirm={() => confirmReq?.onConfirm()}
        onCancel={() => setConfirmReq(null)}
      />

      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.tone}`}>
            <span className={`status-dot ${t.tone === 'rose' ? 'rose' : 'emerald'}`} style={{ marginTop: 0 }} />
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
