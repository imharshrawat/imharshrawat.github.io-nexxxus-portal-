export type TabId =
  | 'overview'
  | 'milestones'
  | 'deliverables'
  | 'requests'
  | 'invoices'
  | 'activity';

export type ProjectStatus = 'Planning' | 'In Progress' | 'Review' | 'Completed' | 'On Hold';
export type MilestoneStatus = 'Pending' | 'In Progress' | 'Completed';
export type DeliverableStatus = 'In Progress' | 'Pending Review' | 'Changes Requested' | 'Approved';
export type TicketPriority = 'Low' | 'Medium' | 'High';
export type TicketStatus = 'Open' | 'In Progress' | 'Resolved';
export type InvoiceStatus = 'Draft' | 'Sent' | 'Paid' | 'Overdue';
export type CurrencyCode = 'USD' | 'INR' | 'EUR' | 'GBP';

export type ActivityCategory = 'project' | 'milestone' | 'deliverable' | 'request' | 'invoice';

export interface Milestone {
  id: string;
  title: string;
  desc: string;
  date: string;
  status: MilestoneStatus;
}

export interface Deliverable {
  id: string;
  title: string;
  type: string;
  version: string;
  status: DeliverableStatus;
  url: string;
  notes: string;
  updatedAt: string;
}

export interface Ticket {
  id: string;
  title: string;
  category: string;
  priority: TicketPriority;
  status: TicketStatus;
  date: string;
  desc: string;
  responseNote?: string;
}

export interface InvoiceLineItem {
  id: string;
  label: string;
  qty: number;
  rate: number;
}

export interface Invoice {
  id: string;
  number: string;
  title: string;
  status: InvoiceStatus;
  issuedDate: string;
  dueDate: string;
  taxPercent: number;
  discount: number;
  notes: string;
  items: InvoiceLineItem[];
}

export interface ActivityItem {
  id: string;
  category: ActivityCategory;
  text: string;
  timestamp: string;
}

export interface Project {
  id: string;
  name: string;
  client: string;
  clientEmail: string;
  status: ProjectStatus;
  dueDate: string;
  lead: string;
  budget: number;
  currency: CurrencyCode;
  description: string;
  createdAt: string;
  milestones: Milestone[];
  deliverables: Deliverable[];
  tickets: Ticket[];
  invoices: Invoice[];
  activity: ActivityItem[];
}

export interface PortalNotification {
  id: string;
  projectId: string;
  tab: TabId;
  category: ActivityCategory;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface PortalState {
  schemaVersion: number;
  activeProjectId: string | null;
  activeTab: TabId;
  adminMode: boolean;
  ticketCounter: number;
  invoiceCounter: number;
  projects: Project[];
  notifications: PortalNotification[];
}
