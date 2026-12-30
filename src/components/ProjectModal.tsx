import { useEffect, useState } from 'react';
import { Modal } from './Modal';
import type { CurrencyCode, Project, ProjectStatus } from '../types';

export interface ProjectFormValues {
  name: string;
  client: string;
  clientEmail: string;
  status: ProjectStatus;
  dueDate: string;
  lead: string;
  budget: number;
  currency: CurrencyCode;
  description: string;
}

interface ProjectModalProps {
  open: boolean;
  editingProject: Project | null;
  onClose: () => void;
  onSave: (values: ProjectFormValues) => void;
}

const STATUSES: ProjectStatus[] = ['Planning', 'In Progress', 'Review', 'Completed', 'On Hold'];
const CURRENCIES: CurrencyCode[] = ['USD', 'INR', 'EUR', 'GBP'];

export function ProjectModal({ open, editingProject, onClose, onSave }: ProjectModalProps) {
  const [name, setName] = useState('');
  const [client, setClient] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('Planning');
  const [dueDate, setDueDate] = useState('');
  const [lead, setLead] = useState('Harsh Rawat');
  const [budget, setBudget] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingProject) {
      setName(editingProject.name);
      setClient(editingProject.client);
      setClientEmail(editingProject.clientEmail);
      setStatus(editingProject.status);
      setDueDate(editingProject.dueDate);
      setLead(editingProject.lead);
      setBudget(editingProject.budget ? String(editingProject.budget) : '');
      setCurrency(editingProject.currency);
      setDescription(editingProject.description);
    } else {
      setName('');
      setClient('');
      setClientEmail('');
      setStatus('Planning');
      setDueDate('');
      setLead('Harsh Rawat');
      setBudget('');
      setCurrency('USD');
      setDescription('');
    }
  }, [open, editingProject]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !client.trim()) {
      setError('Project name and client name are required.');
      return;
    }
    const parsedBudget = Number(budget);
    if (budget && (!Number.isFinite(parsedBudget) || parsedBudget < 0)) {
      setError('Budget must be a valid non-negative number.');
      return;
    }
    onSave({
      name: name.trim(),
      client: client.trim(),
      clientEmail: clientEmail.trim(),
      status,
      dueDate,
      lead: lead.trim() || 'Harsh Rawat',
      budget: budget ? parsedBudget : 0,
      currency,
      description: description.trim(),
    });
    onClose();
  }

  return (
    <Modal
      open={open}
      title={editingProject ? 'Edit Project' : 'New Client Project'}
      size="lg"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="projectForm" className="btn btn-primary btn-sm">
            {editingProject ? 'Save Changes' : 'Create Project'}
          </button>
        </>
      }
    >
      <form id="projectForm" className="form-stack" onSubmit={handleSubmit}>
        {error ? <div className="form-error">{error}</div> : null}

        <div className="form-grid-2">
          <div className="field">
            <label className="field-label" htmlFor="pName">
              Project Name *
            </label>
            <input
              id="pName"
              className="input"
              placeholder="e.g., Brand Website Redesign"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={120}
              required
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="pClient">
              Client / Organization *
            </label>
            <input
              id="pClient"
              className="input"
              placeholder="e.g., Studio North"
              value={client}
              onChange={(e) => setClient(e.target.value)}
              maxLength={120}
              required
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label className="field-label" htmlFor="pEmail">
              Client Email
            </label>
            <input
              id="pEmail"
              type="email"
              className="input"
              placeholder="client@company.com"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              maxLength={140}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="pLead">
              Project Lead
            </label>
            <input
              id="pLead"
              className="input"
              placeholder="Harsh Rawat"
              value={lead}
              onChange={(e) => setLead(e.target.value)}
              maxLength={80}
            />
          </div>
        </div>

        <div className="form-grid-3">
          <div className="field">
            <label className="field-label" htmlFor="pStatus">
              Status
            </label>
            <select
              id="pStatus"
              className="select"
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="pDue">
              Target Launch Date
            </label>
            <input
              id="pDue"
              type="date"
              className="input"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="pBudget">
              Budget ({currency})
            </label>
            <div style={{ display: 'flex', gap: 6 }}>
              <select
                aria-label="Currency"
                className="select"
                style={{ width: 82, padding: '9px 8px' }}
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                id="pBudget"
                type="number"
                min="0"
                step="any"
                className="input"
                placeholder="0"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="pDesc">
            Scope Summary
          </label>
          <textarea
            id="pDesc"
            className="textarea"
            placeholder="Brief overview of deliverables, goals, and key expectations..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={600}
          />
        </div>
      </form>
    </Modal>
  );
}
