import { useMemo, useState } from 'react';
import { Pencil, Plus, Printer, Receipt, Search, Trash2 } from 'lucide-react';
import type { CurrencyCode, Invoice, InvoiceLineItem, InvoiceStatus, Project } from '../types';
import {
  createId,
  formatCurrency,
  formatShortDate,
  getInvoiceSubtotal,
  getInvoiceTotal,
  statusTone,
  todayIsoDate,
} from '../utils/format';
import { Modal } from './Modal';

interface InvoicesTabProps {
  project: Project;
  nextInvoiceNumber: string;
  adminMode: boolean;
  onAdd: (data: Omit<Invoice, 'id'>) => void;
  onUpdate: (id: string, data: Omit<Invoice, 'id'>) => void;
  onSetStatus: (id: string, status: InvoiceStatus) => void;
  onDelete: (invoice: Invoice) => void;
}

const FILTERS: ('All' | InvoiceStatus)[] = ['All', 'Draft', 'Sent', 'Paid', 'Overdue'];

export function InvoicesTab({
  project,
  nextInvoiceNumber,
  adminMode,
  onAdd,
  onUpdate,
  onSetStatus,
  onDelete,
}: InvoicesTabProps) {
  const [filter, setFilter] = useState<'All' | InvoiceStatus>('All');
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Invoice | null>(null);
  const [previewInv, setPreviewInv] = useState<Invoice | null>(null);

  const [number, setNumber] = useState('');
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState<InvoiceStatus>('Draft');
  const [issuedDate, setIssuedDate] = useState(todayIsoDate());
  const [dueDate, setDueDate] = useState('');
  const [taxPercent, setTaxPercent] = useState('0');
  const [discount, setDiscount] = useState('0');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<InvoiceLineItem[]>([]);

  const currency: CurrencyCode = project.currency;

  const totals = useMemo(() => {
    let billed = 0;
    let paid = 0;
    let overdue = 0;
    for (const inv of project.invoices) {
      const amount = getInvoiceTotal(inv);
      if (inv.status !== 'Draft') billed += amount;
      if (inv.status === 'Paid') paid += amount;
      if (inv.status === 'Overdue') overdue += amount;
    }
    return {
      billed,
      paid,
      outstanding: Math.max(0, billed - paid),
      overdue,
    };
  }, [project.invoices]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return project.invoices.filter((inv) => {
      if (filter !== 'All' && inv.status !== filter) return false;
      if (!q) return true;
      return inv.number.toLowerCase().includes(q) || inv.title.toLowerCase().includes(q);
    });
  }, [project.invoices, filter, query]);

  function openCreate() {
    setEditing(null);
    setNumber(nextInvoiceNumber);
    setTitle('');
    setStatus('Draft');
    setIssuedDate(todayIsoDate());
    setDueDate('');
    setTaxPercent('0');
    setDiscount('0');
    setNotes('Payment via bank transfer or UPI. Thank you for working with Nexxxus Labs.');
    setItems([{ id: createId('li'), label: '', qty: 1, rate: 0 }]);
    setFormOpen(true);
  }

  function openEdit(inv: Invoice) {
    setEditing(inv);
    setNumber(inv.number);
    setTitle(inv.title);
    setStatus(inv.status);
    setIssuedDate(inv.issuedDate);
    setDueDate(inv.dueDate);
    setTaxPercent(String(inv.taxPercent ?? 0));
    setDiscount(String(inv.discount ?? 0));
    setNotes(inv.notes);
    setItems(inv.items.length > 0 ? inv.items.map((i) => ({ ...i })) : [{ id: createId('li'), label: '', qty: 1, rate: 0 }]);
    setFormOpen(true);
  }

  function updateLineItem(id: string, patch: Partial<InvoiceLineItem>) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }

  function removeLineItem(id: string) {
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));
  }

  const draftInvoicePreview: Invoice = {
    id: 'preview',
    number,
    title,
    status,
    issuedDate,
    dueDate,
    taxPercent: Number(taxPercent) || 0,
    discount: Number(discount) || 0,
    notes,
    items,
  };

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !number.trim()) return;
    const cleanItems = items
      .filter((i) => i.label.trim().length > 0)
      .map((i) => ({
        ...i,
        label: i.label.trim(),
        qty: Math.max(0, Number(i.qty) || 0),
        rate: Math.max(0, Number(i.rate) || 0),
      }));
    const payload: Omit<Invoice, 'id'> = {
      number: number.trim(),
      title: title.trim(),
      status,
      issuedDate: issuedDate || todayIsoDate(),
      dueDate,
      taxPercent: Math.max(0, Number(taxPercent) || 0),
      discount: Math.max(0, Number(discount) || 0),
      notes: notes.trim(),
      items: cleanItems.length > 0 ? cleanItems : [{ id: createId('li'), label: title.trim(), qty: 1, rate: 0 }],
    };
    if (editing) {
      onUpdate(editing.id, payload);
    } else {
      onAdd(payload);
    }
    setFormOpen(false);
  }

  return (
    <>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Invoiced</div>
          <div className="kpi-value">{formatCurrency(totals.billed, currency)}</div>
          <div className="kpi-foot">Excludes draft invoices</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Collected</div>
          <div className="kpi-value emerald">{formatCurrency(totals.paid, currency)}</div>
          <div className="kpi-foot">Paid invoices</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Outstanding</div>
          <div className={`kpi-value ${totals.outstanding > 0 ? 'amber' : ''}`}>
            {formatCurrency(totals.outstanding, currency)}
          </div>
          <div className="kpi-foot">Awaiting payment</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Overdue</div>
          <div className={`kpi-value ${totals.overdue > 0 ? 'rose' : ''}`}>
            {formatCurrency(totals.overdue, currency)}
          </div>
          <div className="kpi-foot">Requires follow-up</div>
        </div>
      </div>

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
              placeholder="Search invoices..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {adminMode ? (
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
              <Plus size={14} /> New Invoice
            </button>
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-inline">
          <Receipt size={24} />
          <h3>{project.invoices.length === 0 ? 'No invoices created yet' : 'No matching invoices'}</h3>
          <p>
            {project.invoices.length === 0
              ? 'Create itemized invoices with tax, discounts, status tracking, and print-ready PDF views.'
              : 'Try switching status filters or clearing your search.'}
          </p>
          {adminMode && project.invoices.length === 0 ? (
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
              <Plus size={14} /> Create First Invoice
            </button>
          ) : null}
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Description</th>
                  <th>Issued</th>
                  <th>Due</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Total</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv) => (
                  <tr key={inv.id}>
                    <td className="mono" style={{ color: '#34d399', fontWeight: 700 }}>
                      {inv.number}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{inv.title}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {inv.items.length} line item{inv.items.length === 1 ? '' : 's'}
                      </div>
                    </td>
                    <td className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {formatShortDate(inv.issuedDate)}
                    </td>
                    <td className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {formatShortDate(inv.dueDate)}
                    </td>
                    <td>
                      {adminMode ? (
                        <select
                          aria-label={`Status for ${inv.number}`}
                          className="select"
                          style={{ padding: '4px 8px', fontSize: 11.5, width: 112 }}
                          value={inv.status}
                          onChange={(e) => onSetStatus(inv.id, e.target.value as InvoiceStatus)}
                        >
                          <option value="Draft">Draft</option>
                          <option value="Sent">Sent</option>
                          <option value="Paid">Paid</option>
                          <option value="Overdue">Overdue</option>
                        </select>
                      ) : (
                        <span className={`pill ${statusTone(inv.status)}`}>{inv.status}</span>
                      )}
                    </td>
                    <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                      {formatCurrency(getInvoiceTotal(inv), currency)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setPreviewInv(inv)}
                        >
                          View
                        </button>
                        {adminMode ? (
                          <>
                            <button
                              type="button"
                              className="icon-btn sm"
                              title="Edit invoice"
                              onClick={() => openEdit(inv)}
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn sm danger"
                              title="Delete invoice"
                              onClick={() => onDelete(inv)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        title={editing ? `Edit ${editing.number}` : 'Create Invoice'}
        size="lg"
        onClose={() => setFormOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setFormOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="invoiceForm" className="btn btn-primary btn-sm">
              {editing ? 'Save Invoice' : 'Create Invoice'}
            </button>
          </>
        }
      >
        <form id="invoiceForm" className="form-stack" onSubmit={handleSubmit}>
          <div className="form-grid-3">
            <div className="field">
              <label className="field-label" htmlFor="invNum">
                Invoice # *
              </label>
              <input id="invNum" className="input mono" required value={number} onChange={(e) => setNumber(e.target.value)} />
            </div>
            <div className="field" style={{ gridColumn: 'span 2' }}>
              <label className="field-label" htmlFor="invTitle">
                Title *
              </label>
              <input
                id="invTitle"
                className="input"
                required
                placeholder="e.g., Phase 1 Design & Build Deposit"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
          </div>

          <div className="form-grid-3">
            <div className="field">
              <label className="field-label" htmlFor="invIssued">
                Issued Date
              </label>
              <input id="invIssued" type="date" className="input" value={issuedDate} onChange={(e) => setIssuedDate(e.target.value)} />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="invDue">
                Due Date
              </label>
              <input id="invDue" type="date" className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="invStatus">
                Status
              </label>
              <select id="invStatus" className="select" value={status} onChange={(e) => setStatus(e.target.value as InvoiceStatus)}>
                <option value="Draft">Draft</option>
                <option value="Sent">Sent</option>
                <option value="Paid">Paid</option>
                <option value="Overdue">Overdue</option>
              </select>
            </div>
          </div>

          <div className="field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="field-label">Line Items ({currency})</span>
              <button
                type="button"
                className="inline-add-btn"
                onClick={() => setItems((prev) => [...prev, { id: createId('li'), label: '', qty: 1, rate: 0 }])}
              >
                <Plus size={11} /> Add Line
              </button>
            </div>

            <div className="list-stack" style={{ marginTop: 4 }}>
              {items.map((item) => (
                <div className="invoice-item-row" key={item.id}>
                  <input
                    className="input"
                    placeholder="Service or deliverable"
                    value={item.label}
                    onChange={(e) => updateLineItem(item.id, { label: e.target.value })}
                  />
                  <input
                    type="number"
                    min="0"
                    step="any"
                    className="input mono"
                    aria-label="Quantity"
                    value={item.qty}
                    onChange={(e) => updateLineItem(item.id, { qty: Number(e.target.value) })}
                  />
                  <input
                    type="number"
                    min="0"
                    step="any"
                    className="input mono"
                    aria-label="Rate"
                    value={item.rate}
                    onChange={(e) => updateLineItem(item.id, { rate: Number(e.target.value) })}
                  />
                  <button
                    type="button"
                    className="icon-btn sm danger"
                    aria-label="Remove line"
                    onClick={() => removeLineItem(item.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label className="field-label" htmlFor="invDiscount">
                Discount ({currency})
              </label>
              <input
                id="invDiscount"
                type="number"
                min="0"
                step="any"
                className="input mono"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="invTax">
                Tax (%)
              </label>
              <input
                id="invTax"
                type="number"
                min="0"
                step="any"
                className="input mono"
                value={taxPercent}
                onChange={(e) => setTaxPercent(e.target.value)}
              />
            </div>
          </div>

          <div className="invoice-summary">
            <div className="invoice-summary-row">
              <span>Subtotal</span>
              <span className="mono">{formatCurrency(getInvoiceSubtotal(draftInvoicePreview), currency)}</span>
            </div>
            {draftInvoicePreview.discount > 0 ? (
              <div className="invoice-summary-row">
                <span>Discount</span>
                <span className="mono">-{formatCurrency(draftInvoicePreview.discount, currency)}</span>
              </div>
            ) : null}
            {draftInvoicePreview.taxPercent > 0 ? (
              <div className="invoice-summary-row">
                <span>Tax ({draftInvoicePreview.taxPercent}%)</span>
                <span className="mono">
                  {formatCurrency(
                    Math.max(0, getInvoiceSubtotal(draftInvoicePreview) - draftInvoicePreview.discount) *
                      (draftInvoicePreview.taxPercent / 100),
                    currency,
                  )}
                </span>
              </div>
            ) : null}
            <div className="invoice-summary-row total">
              <span>Total</span>
              <span className="mono">{formatCurrency(getInvoiceTotal(draftInvoicePreview), currency)}</span>
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="invNotes">
              Payment Notes
            </label>
            <textarea id="invNotes" className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </form>
      </Modal>

      {/* Printable Invoice Preview Modal */}
      <Modal
        open={Boolean(previewInv)}
        title={previewInv ? `Invoice ${previewInv.number}` : 'Invoice'}
        size="lg"
        onClose={() => setPreviewInv(null)}
        footer={
          <>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPreviewInv(null)}>
              Close
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
              <Printer size={14} /> Print / Save PDF
            </button>
          </>
        }
      >
        {previewInv ? (
          <div className="invoice-sheet">
            <div className="invoice-sheet-head">
              <div>
                <div className="brand-name" style={{ fontSize: 18 }}>
                  Nexxxus Labs
                </div>
                <div className="card-subtitle">Helloimharsh.rawat@gmail.com</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="mono" style={{ fontSize: 16, fontWeight: 700, color: '#34d399' }}>
                  {previewInv.number}
                </div>
                <div style={{ marginTop: 6 }}>
                  <span className={`pill ${statusTone(previewInv.status)}`}>{previewInv.status}</span>
                </div>
              </div>
            </div>

            <div className="form-grid-2" style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
              <div>
                <div className="kpi-label">Billed To</div>
                <div style={{ fontWeight: 600, marginTop: 4 }}>{project.client}</div>
                <div className="card-subtitle">{project.name}</div>
                {project.clientEmail ? <div className="card-subtitle">{project.clientEmail}</div> : null}
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="kpi-label">Dates</div>
                <div className="card-subtitle mono">Issued: {formatShortDate(previewInv.issuedDate)}</div>
                <div className="card-subtitle mono">Due: {formatShortDate(previewInv.dueDate)}</div>
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th style={{ textAlign: 'right' }}>Qty</th>
                    <th style={{ textAlign: 'right' }}>Rate</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {previewInv.items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.label}</td>
                      <td className="mono" style={{ textAlign: 'right' }}>
                        {item.qty}
                      </td>
                      <td className="mono" style={{ textAlign: 'right' }}>
                        {formatCurrency(item.rate, currency)}
                      </td>
                      <td className="mono" style={{ textAlign: 'right', fontWeight: 600 }}>
                        {formatCurrency(item.qty * item.rate, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="invoice-summary">
              <div className="invoice-summary-row">
                <span>Subtotal</span>
                <span className="mono">{formatCurrency(getInvoiceSubtotal(previewInv), currency)}</span>
              </div>
              {previewInv.discount > 0 ? (
                <div className="invoice-summary-row">
                  <span>Discount</span>
                  <span className="mono">-{formatCurrency(previewInv.discount, currency)}</span>
                </div>
              ) : null}
              {previewInv.taxPercent > 0 ? (
                <div className="invoice-summary-row">
                  <span>Tax ({previewInv.taxPercent}%)</span>
                  <span className="mono">
                    {formatCurrency(
                      Math.max(0, getInvoiceSubtotal(previewInv) - previewInv.discount) *
                        (previewInv.taxPercent / 100),
                      currency,
                    )}
                  </span>
                </div>
              ) : null}
              <div className="invoice-summary-row total">
                <span>Total Due</span>
                <span className="mono">{formatCurrency(getInvoiceTotal(previewInv), currency)}</span>
              </div>
            </div>

            {previewInv.notes ? (
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
                {previewInv.notes}
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </>
  );
}
