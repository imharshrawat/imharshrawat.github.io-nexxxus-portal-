import { ArrowRight, Plus } from 'lucide-react';
import type { Project, TabId } from '../types';
import {
  formatCurrency,
  formatRelativeTime,
  formatShortDate,
  getInvoiceTotal,
  statusTone,
} from '../utils/format';

interface OverviewTabProps {
  project: Project;
  adminMode: boolean;
  onNavigateTab: (tab: TabId) => void;
  onEditProject: () => void;
}

export function OverviewTab({ project, adminMode, onNavigateTab, onEditProject }: OverviewTabProps) {
  const doneMilestones = project.milestones.filter((m) => m.status === 'Completed').length;
  const totalMilestones = project.milestones.length;
  const progressPct = totalMilestones > 0 ? Math.round((doneMilestones / totalMilestones) * 100) : 0;

  const pendingDeliverables = project.deliverables.filter(
    (d) => d.status === 'Pending Review' || d.status === 'Changes Requested',
  ).length;
  const openTickets = project.tickets.filter((t) => t.status !== 'Resolved').length;

  const totalInvoiced = project.invoices
    .filter((inv) => inv.status !== 'Draft')
    .reduce((sum, inv) => sum + getInvoiceTotal(inv), 0);
  const totalPaid = project.invoices
    .filter((inv) => inv.status === 'Paid')
    .reduce((sum, inv) => sum + getInvoiceTotal(inv), 0);
  const outstanding = Math.max(0, totalInvoiced - totalPaid);

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Overall Progress</div>
          <div className="kpi-value">{progressPct}%</div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="kpi-foot">
            {totalMilestones === 0
              ? 'No milestones added yet'
              : `${doneMilestones} of ${totalMilestones} milestones completed`}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Pending Review</div>
          <div className={`kpi-value ${pendingDeliverables > 0 ? 'amber' : ''}`}>
            {pendingDeliverables}
          </div>
          <div className="kpi-foot">
            {pendingDeliverables === 1 ? 'Deliverable awaiting action' : 'Deliverables awaiting action'}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Open Requests</div>
          <div className={`kpi-value ${openTickets > 0 ? 'emerald' : ''}`}>{openTickets}</div>
          <div className="kpi-foot">Active client tickets & feedback</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">Outstanding Balance</div>
          <div className={`kpi-value ${outstanding > 0 ? 'amber' : 'emerald'}`}>
            {formatCurrency(outstanding, project.currency)}
          </div>
          <div className="kpi-foot">
            {totalInvoiced > 0
              ? `${formatCurrency(totalPaid, project.currency)} collected`
              : project.budget > 0
                ? `Budget ${formatCurrency(project.budget, project.currency)}`
                : 'No invoices issued yet'}
          </div>
        </div>
      </div>

      {project.description ? (
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ maxWidth: 740 }}>
            <div className="kpi-label" style={{ marginBottom: 6 }}>
              Scope Summary
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
              {project.description}
            </p>
          </div>
          {adminMode ? (
            <button type="button" className="btn btn-secondary btn-sm" style={{ alignSelf: 'center' }} onClick={onEditProject}>
              Edit Details
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="overview-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Project Milestones</h2>
              <p className="card-subtitle">Upcoming checkpoints and completion status</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ color: '#34d399' }}
              onClick={() => onNavigateTab('milestones')}
            >
              View all <ArrowRight size={13} />
            </button>
          </div>

          {project.milestones.length === 0 ? (
            <div className="empty-inline">
              <h3>No milestones scheduled</h3>
              <p>Break the engagement into clear deliverables and target dates.</p>
              <button
                type="button"
                className="btn btn-accent-soft btn-sm"
                onClick={() => onNavigateTab('milestones')}
              >
                <Plus size={13} /> Go to Milestones
              </button>
            </div>
          ) : (
            <div className="list-stack">
              {project.milestones.slice(0, 5).map((m) => (
                <div className="list-item" key={m.id}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 11, minWidth: 0, flex: 1 }}>
                    <span className={`status-dot ${statusTone(m.status)}`} />
                    <div className="list-item-main">
                      <div className="list-item-title">{m.title}</div>
                      {m.desc ? <div className="list-item-desc">{m.desc}</div> : null}
                    </div>
                  </div>
                  <div className="list-item-right" style={{ flexDirection: 'column', alignItems: 'flex-end', gap: 5 }}>
                    <span className={`pill ${statusTone(m.status)}`}>{m.status}</span>
                    <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {formatShortDate(m.date)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent Activity</h2>
              <p className="card-subtitle">Latest changes in this project</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ color: '#34d399' }}
              onClick={() => onNavigateTab('activity')}
            >
              History <ArrowRight size={13} />
            </button>
          </div>

          {project.activity.length === 0 ? (
            <div className="empty-inline">
              <h3>No activity yet</h3>
              <p>Actions across milestones, files, requests, and invoices are logged here.</p>
            </div>
          ) : (
            <div className="activity-list">
              {project.activity.slice(0, 7).map((a) => (
                <div className="activity-item" key={a.id}>
                  <span className="status-dot emerald" />
                  <div>
                    <div className="activity-text">{a.text}</div>
                    <div className="activity-time">{formatRelativeTime(a.timestamp)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {project.invoices.length > 0 ? (
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Billing Snapshot</h2>
              <p className="card-subtitle">Recent invoices for {project.client}</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ color: '#34d399' }}
              onClick={() => onNavigateTab('invoices')}
            >
              Manage invoices <ArrowRight size={13} />
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Title</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {project.invoices.slice(0, 3).map((inv) => (
                  <tr key={inv.id}>
                    <td className="mono" style={{ color: '#34d399' }}>
                      {inv.number}
                    </td>
                    <td>{inv.title}</td>
                    <td className="mono" style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
                      {formatShortDate(inv.dueDate)}
                    </td>
                    <td>
                      <span className={`pill ${statusTone(inv.status)}`}>{inv.status}</span>
                    </td>
                    <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                      {formatCurrency(getInvoiceTotal(inv), project.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </>
  );
}
