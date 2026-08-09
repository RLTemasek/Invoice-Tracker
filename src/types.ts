/**
 * InvoicePulse Tracker Types
 */

export type InvoiceStatus = 'Pending' | 'Scheduled' | 'Paid' | 'Processing' | 'Flagged' | 'Overdue';

export type AlertSeverity = 'critical' | 'warning' | 'upcoming' | 'overdue' | 'settled' | 'normal';

export interface Invoice {
  id: string; // Invoice ID / Number
  vendor: string; // Vendor / Supplier Name
  amount: number; // Amount Owed (numerical)
  currencySymbol: string; // Currency symbol ($, €, £, ¥, etc.)
  issueDate: string; // Issue Date (YYYY-MM-DD)
  dueDate: string; // Payment Due Date (YYYY-MM-DD)
  status: InvoiceStatus; // Current Status
  paymentTimestamp?: string | null; // Historical payment timestamp if settled
  notes?: string;
  paymentMethod?: string;
  daysUntilDue: number; // Calculated dynamic value
  severity: AlertSeverity; // Calculated severity tier
  isLocked: boolean; // True if status is Paid or paymentTimestamp exists
  rawRowIndex?: number;
  rawRowData?: Record<string, any>;
}

export interface ColumnMapping {
  idCol: string;
  vendorCol: string;
  amountCol: string;
  issueDateCol: string;
  dueDateCol: string;
  statusCol: string;
  timestampCol: string;
}

export type DataSourceType = 'url' | 'upload' | 'google_sheet';

export interface DataSourceConfig {
  type: DataSourceType;
  url?: string;
  fileName?: string;
  lastSyncTime: string | null;
  pollIntervalSec: number;
  status: 'connected' | 'polling' | 'sync_error' | 'disconnected' | 'waiting';
  errorMessage?: string | null;
  rowCount: number;
  autoSyncEnabled: boolean;
}

export interface CashFlowSummary {
  totalCurrentWeekRequired: number;
  totalCriticalAmount: number;
  totalWarningAmount: number;
  totalUpcomingAmount: number;
  totalOverdueAmount: number;
  totalSettledAmount: number;
  criticalCount: number;
  warningCount: number;
  upcomingCount: number;
  overdueCount: number;
  pendingCount: number;
  settledCount: number;
  currencySymbol: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: 'sync' | 'prevent_duplicate' | 'settle_attempt' | 'status_change' | 'config_update' | 'error';
  invoiceId?: string | null;
  vendor?: string | null;
  amount?: number | null;
  details: string;
  severity: 'info' | 'warning' | 'error' | 'success';
}

export interface SettlementRequest {
  invoiceId: string;
  paymentMethod?: string;
  notes?: string;
  settledBy?: string;
}

export interface SettlementResponse {
  success: boolean;
  message: string;
  invoice?: Invoice;
  alreadySettled?: boolean;
}
