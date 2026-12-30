import type { CurrencyCode, Invoice, PortalState } from '../types';

const CURRENCY_LOCALES: Record<CurrencyCode, string> = {
  USD: 'en-US',
  INR: 'en-IN',
  EUR: 'de-DE',
  GBP: 'en-GB',
};

export function createId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'USD'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(CURRENCY_LOCALES[currency] || 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: safeAmount % 1 === 0 ? 0 : 2,
    }).format(safeAmount);
  } catch {
    return `${currency} ${safeAmount.toFixed(2)}`;
  }
}

export function getInvoiceSubtotal(invoice: Invoice): number {
  return invoice.items.reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.rate) || 0), 0);
}

export function getInvoiceTotal(invoice: Invoice): number {
  const subtotal = getInvoiceSubtotal(invoice);
  const discount = Math.max(0, Number(invoice.discount) || 0);
  const taxable = Math.max(0, subtotal - discount);
  const tax = taxable * (Math.max(0, Number(invoice.taxPercent) || 0) / 100);
  return Math.round((taxable + tax) * 100) / 100;
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return 'No date';
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeTime(isoString: string): string {
  const time = new Date(isoString).getTime();
  if (Number.isNaN(time)) return isoString;
  const diffSec = Math.floor((Date.now() - time) / 1000);
  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return new Date(time).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function sanitizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const candidate = /^https?:\/\//i.test(trimmed) || /^mailto:/i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const url = new URL(candidate);
    if (url.protocol === 'https:' || url.protocol === 'http:' || url.protocol === 'mailto:') {
      return url.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy
    }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function downloadJson(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseImportedState(raw: string): PortalState {
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Backup file must be a JSON object.');
  }
  const obj = parsed as Partial<PortalState>;
  if (!Array.isArray(obj.projects)) {
    throw new Error('Backup file is missing a valid projects list.');
  }
  return {
    schemaVersion: 2,
    activeProjectId:
      typeof obj.activeProjectId === 'string' && obj.projects.some((p) => p?.id === obj.activeProjectId)
        ? obj.activeProjectId
        : obj.projects[0]?.id ?? null,
    activeTab:
      obj.activeTab &&
      ['overview', 'milestones', 'deliverables', 'requests', 'invoices', 'activity'].includes(obj.activeTab)
        ? obj.activeTab
        : 'overview',
    adminMode: Boolean(obj.adminMode),
    ticketCounter: typeof obj.ticketCounter === 'number' && obj.ticketCounter >= 100 ? obj.ticketCounter : 101,
    invoiceCounter: typeof obj.invoiceCounter === 'number' && obj.invoiceCounter >= 1000 ? obj.invoiceCounter : 1001,
    projects: obj.projects.map((p) => ({
      id: p.id || createId('proj'),
      name: String(p.name || 'Untitled Project'),
      client: String(p.client || 'Unnamed Client'),
      clientEmail: String(p.clientEmail || ''),
      status: p.status || 'Planning',
      dueDate: String(p.dueDate || ''),
      lead: String(p.lead || 'Harsh Rawat'),
      budget: Number.isFinite(Number(p.budget)) ? Number(p.budget) : 0,
      currency: p.currency && ['USD', 'INR', 'EUR', 'GBP'].includes(p.currency) ? p.currency : 'USD',
      description: String(p.description || ''),
      createdAt: String(p.createdAt || new Date().toISOString()),
      milestones: Array.isArray(p.milestones) ? p.milestones : [],
      deliverables: Array.isArray(p.deliverables) ? p.deliverables : [],
      tickets: Array.isArray(p.tickets) ? p.tickets : [],
      invoices: Array.isArray(p.invoices) ? p.invoices : [],
      activity: Array.isArray(p.activity) ? p.activity : [],
    })),
    notifications: Array.isArray(obj.notifications) ? obj.notifications.slice(0, 60) : [],
  };
}

export function statusTone(status: string): string {
  const s = status.toLowerCase();
  if (['completed', 'approved', 'resolved', 'paid'].includes(s)) return 'emerald';
  if (['in progress', 'pending review', 'review', 'sent', 'open'].includes(s)) return 'amber';
  if (['overdue', 'changes requested', 'high'].includes(s)) return 'rose';
  return 'zinc';
}
