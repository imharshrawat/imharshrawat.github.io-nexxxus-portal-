import { FolderPlus, Upload } from 'lucide-react';

interface EmptyWorkspaceProps {
  onCreateProject: () => void;
  onImport: () => void;
}

export function EmptyWorkspace({ onCreateProject, onImport }: EmptyWorkspaceProps) {
  return (
    <div className="empty-workspace">
      <div className="empty-workspace-card">
        <div className="empty-icon-wrap">
          <FolderPlus size={24} />
        </div>
        <h2>Your Nexxxus Labs workspace is ready</h2>
        <p>
          Start fresh with your real client projects, milestones, deliverable reviews, support
          requests, and invoices—or restore a previously exported workspace backup.
        </p>
        <div className="empty-actions">
          <button type="button" className="btn btn-primary" onClick={onCreateProject}>
            <FolderPlus size={15} />
            Create First Project
          </button>
          <button type="button" className="btn btn-secondary" onClick={onImport}>
            <Upload size={15} />
            Import Backup
          </button>
        </div>
      </div>
    </div>
  );
}
