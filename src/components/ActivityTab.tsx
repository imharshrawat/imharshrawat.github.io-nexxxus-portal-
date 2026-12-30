import { useMemo, useState } from 'react';
import { Activity, Search } from 'lucide-react';
import type { ActivityCategory, ActivityItem } from '../types';
import { formatRelativeTime } from '../utils/format';

interface ActivityTabProps {
  activity: ActivityItem[];
}

const FILTERS: ('all' | ActivityCategory)[] = [
  'all',
  'project',
  'milestone',
  'deliverable',
  'request',
  'invoice',
];

export function ActivityTab({ activity }: ActivityTabProps) {
  const [filter, setFilter] = useState<'all' | ActivityCategory>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activity.filter((a) => {
      if (filter !== 'all' && a.category !== filter) return false;
      if (!q) return true;
      return a.text.toLowerCase().includes(q) || a.category.toLowerCase().includes(q);
    });
  }, [activity, filter, query]);

  return (
    <>
      <div className="toolbar">
        <div className="filter-group">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className={`filter-chip ${filter === f ? 'active' : ''}`}
              style={{ textTransform: 'capitalize' }}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="search-box">
          <Search size={14} />
          <input
            className="input"
            placeholder="Search log..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-inline">
          <Activity size={24} />
          <h3>{activity.length === 0 ? 'No activity recorded yet' : 'No matching entries'}</h3>
          <p>Every project update, milestone change, approval, ticket, and invoice event appears here.</p>
        </div>
      ) : (
        <div className="card">
          <div className="activity-list">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="activity-item"
                style={{ paddingBottom: 12, borderBottom: '1px solid rgba(255,255,255,0.04)' }}
              >
                <span className="status-dot emerald" />
                <div style={{ flex: 1 }}>
                  <div className="activity-text">{item.text}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <span className="tag" style={{ textTransform: 'capitalize' }}>
                      {item.category}
                    </span>
                    <span className="activity-time" style={{ marginTop: 0 }}>
                      {formatRelativeTime(item.timestamp)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
