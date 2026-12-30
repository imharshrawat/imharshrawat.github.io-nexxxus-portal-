import { useEffect } from 'react';
import { BellOff, CheckCheck, Trash2, X } from 'lucide-react';
import type { PortalNotification, TabId } from '../types';
import { formatRelativeTime } from '../utils/format';

interface NotificationsDrawerProps {
  open: boolean;
  notifications: PortalNotification[];
  onClose: () => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onOpenItem: (notification: PortalNotification) => void;
}

export function NotificationsDrawer({
  open,
  notifications,
  onClose,
  onMarkAllRead,
  onClearAll,
  onOpenItem,
}: NotificationsDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div
      className="drawer-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer-panel">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h3 className="modal-title">Notifications</h3>
            {unreadCount > 0 ? <span className="nav-badge accent">{unreadCount}</span> : null}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {unreadCount > 0 ? (
              <button
                type="button"
                className="icon-btn sm"
                title="Mark all as read"
                onClick={onMarkAllRead}
              >
                <CheckCheck size={15} />
              </button>
            ) : null}
            {notifications.length > 0 ? (
              <button
                type="button"
                className="icon-btn sm danger"
                title="Clear notifications"
                onClick={onClearAll}
              >
                <Trash2 size={14} />
              </button>
            ) : null}
            <button type="button" className="icon-btn sm" aria-label="Close" onClick={onClose}>
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="modal-body" style={{ flex: 1 }}>
          {notifications.length === 0 ? (
            <div className="empty-inline" style={{ marginTop: 12 }}>
              <BellOff size={22} />
              <h3>All caught up</h3>
              <p>Updates from milestones, deliverable approvals, tickets, and invoices appear here.</p>
            </div>
          ) : (
            <div className="list-stack">
              {notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  className={`notif-item ${n.read ? '' : 'unread'}`}
                  onClick={() => onOpenItem(n)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{n.title}</span>
                    <span className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)', flexShrink: 0 }}>
                      {formatRelativeTime(n.timestamp)}
                    </span>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.45 }}>
                    {n.message}
                  </div>
                  <div style={{ marginTop: 7 }}>
                    <span className="tag" style={{ textTransform: 'capitalize' }}>
                      {n.tab as TabId}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
