import type { PortalState } from '../types';

export const STORAGE_KEY = 'nexxxus_labs_portal_v2';

export function createEmptyState(): PortalState {
  return {
    schemaVersion: 2,
    activeProjectId: null,
    activeTab: 'overview',
    adminMode: true,
    ticketCounter: 101,
    invoiceCounter: 1001,
    projects: [],
    notifications: [],
  };
}

export function loadPortalState(): PortalState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw) as Partial<PortalState>;
    if (!parsed || !Array.isArray(parsed.projects)) {
      return createEmptyState();
    }
    const projects = parsed.projects.map((p) => ({
      ...p,
      clientEmail: p.clientEmail ?? '',
      budget: typeof p.budget === 'number' ? p.budget : Number(p.budget) || 0,
      currency: p.currency ?? 'USD',
      description: p.description ?? '',
      createdAt: p.createdAt ?? new Date().toISOString(),
      milestones: Array.isArray(p.milestones) ? p.milestones : [],
      deliverables: Array.isArray(p.deliverables) ? p.deliverables : [],
      tickets: Array.isArray(p.tickets) ? p.tickets : [],
      invoices: Array.isArray(p.invoices) ? p.invoices : [],
      activity: Array.isArray(p.activity) ? p.activity : [],
    }));
    const validActive = projects.some((p) => p.id === parsed.activeProjectId)
      ? (parsed.activeProjectId as string)
      : projects[0]?.id ?? null;

    return {
      schemaVersion: 2,
      activeProjectId: validActive,
      activeTab: parsed.activeTab ?? 'overview',
      adminMode: typeof parsed.adminMode === 'boolean' ? parsed.adminMode : true,
      ticketCounter: typeof parsed.ticketCounter === 'number' ? parsed.ticketCounter : 101,
      invoiceCounter: typeof parsed.invoiceCounter === 'number' ? parsed.invoiceCounter : 1001,
      projects,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
    };
  } catch {
    return createEmptyState();
  }
}

export function savePortalState(state: PortalState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
