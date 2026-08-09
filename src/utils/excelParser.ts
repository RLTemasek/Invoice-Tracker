import * as XLSX from 'xlsx';
import {
  Invoice,
  InvoiceStatus,
  AlertSeverity,
  ColumnMapping,
  CashFlowSummary
} from '../types';

/**
 * Default column mapping heuristics for flexible header matching
 */
export const DEFAULT_COLUMN_KEYWORDS = {
  idCol: ['invoice id', 'invoice #', 'invoice_id', 'inv_num', 'invoice number', 'inv #', 'number', 'id', 'ref'],
  vendorCol: ['vendor', 'supplier', 'vendor name', 'supplier name', 'vendor / supplier name', 'company', 'payee', 'biller'],
  amountCol: ['amount owed', 'amount', 'total', 'total amount', 'cost', 'balance', 'price', 'value', 'amount due'],
  issueDateCol: ['invoice issue date', 'issue date', 'invoice date', 'date issued', 'created date', 'date', 'issue_date'],
  dueDateCol: ['payment due date', 'due date', 'payment due', 'due_date', 'due', 'due date / deadline', 'deadline'],
  statusCol: ['current status', 'status', 'payment status', 'state', 'invoice status', 'payment state'],
  timestampCol: ['payment timestamp', 'settlement date', 'paid date', 'paid at', 'historical timestamp', 'paid timestamp', 'settled at']
};

/**
 * Normalizes string keys for flexible mapping
 */
function normalizeHeader(str: string): string {
  return String(str || '').trim().toLowerCase().replace(/[^a-z0-9]/g, ' ');
}

/**
 * Detects the best matching header column from raw sheet keys
 */
export function autoDetectColumns(headers: string[]): ColumnMapping {
  const result: ColumnMapping = {
    idCol: '',
    vendorCol: '',
    amountCol: '',
    issueDateCol: '',
    dueDateCol: '',
    statusCol: '',
    timestampCol: ''
  };

  const normalizedHeaders = headers.map(h => ({ original: h, norm: normalizeHeader(h) }));

  for (const [fieldKey, keywords] of Object.entries(DEFAULT_COLUMN_KEYWORDS)) {
    const key = fieldKey as keyof ColumnMapping;
    for (const kw of keywords) {
      const match = normalizedHeaders.find(h => h.norm === kw || h.norm.includes(kw));
      if (match) {
        result[key] = match.original;
        break;
      }
    }
  }

  // Fallback positional assignment if auto-detect missed critical columns
  if (!result.idCol && headers.length > 0) result.idCol = headers[0];
  if (!result.vendorCol && headers.length > 1) result.vendorCol = headers[1];
  if (!result.amountCol && headers.length > 2) result.amountCol = headers[2];
  if (!result.issueDateCol && headers.length > 3) result.issueDateCol = headers[3];
  if (!result.dueDateCol && headers.length > 4) result.dueDateCol = headers[4];
  if (!result.statusCol && headers.length > 5) result.statusCol = headers[5];

  return result;
}

/**
 * Extracts numerical value and currency symbol from string/number
 */
export function parseAmountAndCurrency(rawVal: any): { amount: number; currencySymbol: string } {
  if (typeof rawVal === 'number') {
    return { amount: Math.abs(rawVal), currencySymbol: '$' };
  }
  if (!rawVal) return { amount: 0, currencySymbol: '$' };

  const str = String(rawVal).trim();
  
  // Extract currency symbol if present
  let symbol = '$';
  if (str.includes('€')) symbol = '€';
  else if (str.includes('£')) symbol = '£';
  else if (str.includes('¥')) symbol = '¥';
  else if (str.includes('₹')) symbol = '₹';
  else if (str.includes('AUD')) symbol = 'A$';
  else if (str.includes('CAD')) symbol = 'C$';
  else if (str.includes('SGD')) symbol = 'S$';

  // Extract clean number
  const cleanNumStr = str.replace(/[^0-9.-]/g, '');
  const parsed = parseFloat(cleanNumStr);
  const amount = isNaN(parsed) ? 0 : Math.abs(parsed);

  return { amount, currencySymbol: symbol };
}

/**
 * Converts Excel serial numbers or standard date strings into YYYY-MM-DD
 */
export function parseExcelDate(rawVal: any): string {
  if (!rawVal) return new Date().toISOString().split('T')[0];

  // Excel serial date number check (e.g. 45519)
  if (typeof rawVal === 'number' && rawVal > 20000 && rawVal < 60000) {
    const excelEpoch = new Date(1899, 11, 30);
    const dateMs = excelEpoch.getTime() + rawVal * 86400000;
    const parsedDate = new Date(dateMs);
    if (!isNaN(parsedDate.getTime())) {
      return parsedDate.toISOString().split('T')[0];
    }
  }

  const str = String(rawVal).trim();
  
  // Attempt standard JS Date parsing
  const parsedDate = new Date(str);
  if (!isNaN(parsedDate.getTime())) {
    return parsedDate.toISOString().split('T')[0];
  }

  // Handle DD/MM/YYYY or MM/DD/YYYY formats
  const parts = str.split(/[/.-]/);
  if (parts.length === 3) {
    let year = parseInt(parts[2], 10);
    let month = parseInt(parts[0], 10);
    let day = parseInt(parts[1], 10);

    if (year < 100) year += 2000;
    if (month > 12) {
      // Swap if format was DD/MM/YYYY
      const temp = month;
      month = day;
      day = temp;
    }
    const constructed = new Date(year, month - 1, day);
    if (!isNaN(constructed.getTime())) {
      return constructed.toISOString().split('T')[0];
    }
  }

  return new Date().toISOString().split('T')[0];
}

/**
 * Calculates days remaining until payment due date relative to target reference date
 */
export function calculateDaysUntilDue(dueDateStr: string, referenceDate: Date = new Date()): number {
  const due = new Date(dueDateStr + 'T00:00:00');
  const today = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const diffTime = due.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Determines alert severity based on rules:
 * - Settled: If status is Paid or timestamp present
 * - Overdue: <= 0 days
 * - Critical: 1 to 3 days (Red)
 * - Warning: 4 to 7 days (Yellow)
 * - Upcoming: 8 to 14 days (Blue)
 * - Normal: > 14 days
 */
export function determineSeverity(daysUntilDue: number, isSettled: boolean): AlertSeverity {
  if (isSettled) return 'settled';
  if (daysUntilDue <= 0) return 'overdue';
  if (daysUntilDue <= 3) return 'critical';
  if (daysUntilDue <= 7) return 'warning';
  if (daysUntilDue <= 14) return 'upcoming';
  return 'normal';
}

/**
 * Checks if an invoice status or payment timestamp indicates it is already settled
 */
export function checkIsInvoiceSettled(status: string, timestamp?: string | null): boolean {
  const normStatus = String(status || '').trim().toLowerCase();
  const settledKeywords = ['paid', 'settled', 'completed', 'cleared', 'processed'];
  
  const isPaidStatus = settledKeywords.some(k => normStatus === k || normStatus.includes(k));
  const hasTimestamp = Boolean(timestamp && String(timestamp).trim().length > 0);

  return isPaidStatus || hasTimestamp;
}

/**
 * Parses raw Excel / CSV Workbook buffer into typed Invoices array
 */
export function parseWorkbookToInvoices(
  workbook: XLSX.WorkBook,
  customMapping?: Partial<ColumnMapping>
): { invoices: Invoice[]; mapping: ColumnMapping; sheetNames: string[] } {
  const sheetNames = workbook.SheetNames;
  if (!sheetNames || sheetNames.length === 0) {
    return { invoices: [], mapping: autoDetectColumns([]), sheetNames: [] };
  }

  const firstSheetName = sheetNames[0];
  const sheet = workbook.Sheets[firstSheetName];
  const rawData: Record<string, any>[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

  if (rawData.length === 0) {
    return { invoices: [], mapping: autoDetectColumns([]), sheetNames };
  }

  const headers = Object.keys(rawData[0]);
  const autoMapping = autoDetectColumns(headers);
  const mapping: ColumnMapping = { ...autoMapping, ...(customMapping || {}) };

  const invoices: Invoice[] = [];

  rawData.forEach((row, index) => {
    const rawId = row[mapping.idCol];
    const rawVendor = row[mapping.vendorCol];
    const rawAmount = row[mapping.amountCol];
    const rawIssueDate = row[mapping.issueDateCol];
    const rawDueDate = row[mapping.dueDateCol];
    const rawStatus = row[mapping.statusCol];
    const rawTimestamp = row[mapping.timestampCol];

    if (!rawId && !rawVendor && !rawAmount) {
      // Skip empty row
      return;
    }

    const id = String(rawId || `INV-${index + 1001}`).trim();
    const vendor = String(rawVendor || 'Unknown Vendor').trim();
    const { amount, currencySymbol } = parseAmountAndCurrency(rawAmount);
    const issueDate = parseExcelDate(rawIssueDate);
    const dueDate = parseExcelDate(rawDueDate);
    
    // Status normalization
    let statusStr = String(rawStatus || 'Pending').trim();
    if (!statusStr) statusStr = 'Pending';

    const timestampStr = rawTimestamp ? String(rawTimestamp).trim() : null;
    const isLocked = checkIsInvoiceSettled(statusStr, timestampStr);

    let status: InvoiceStatus = 'Pending';
    if (isLocked) {
      status = 'Paid';
    } else if (statusStr.toLowerCase().includes('sched')) {
      status = 'Scheduled';
    } else if (statusStr.toLowerCase().includes('proc')) {
      status = 'Processing';
    } else if (statusStr.toLowerCase().includes('flag')) {
      status = 'Flagged';
    }

    const daysUntilDue = calculateDaysUntilDue(dueDate);
    if (daysUntilDue <= 0 && status !== 'Paid') {
      status = 'Overdue';
    }

    const severity = determineSeverity(daysUntilDue, isLocked);

    invoices.push({
      id,
      vendor,
      amount,
      currencySymbol,
      issueDate,
      dueDate,
      status,
      paymentTimestamp: isLocked ? (timestampStr || new Date().toISOString()) : null,
      daysUntilDue,
      severity,
      isLocked,
      rawRowIndex: index,
      rawRowData: row
    });
  });

  return { invoices, mapping, sheetNames };
}

/**
 * Calculates Cash Flow Summary metrics for upcoming liabilities
 */
export function calculateCashFlowSummary(invoices: Invoice[]): CashFlowSummary {
  let totalCurrentWeekRequired = 0;
  let totalCriticalAmount = 0;
  let totalWarningAmount = 0;
  let totalUpcomingAmount = 0;
  let totalOverdueAmount = 0;
  let totalSettledAmount = 0;

  let criticalCount = 0;
  let warningCount = 0;
  let upcomingCount = 0;
  let overdueCount = 0;
  let pendingCount = 0;
  let settledCount = 0;

  let symbol = '$';

  invoices.forEach(inv => {
    if (inv.currencySymbol) symbol = inv.currencySymbol;

    if (inv.isLocked || inv.status === 'Paid') {
      settledCount++;
      totalSettledAmount += inv.amount;
      return;
    }

    pendingCount++;

    // Current week obligation: due within next 7 days (or overdue)
    if (inv.daysUntilDue <= 7) {
      totalCurrentWeekRequired += inv.amount;
    }

    if (inv.severity === 'overdue' || inv.daysUntilDue <= 0) {
      overdueCount++;
      totalOverdueAmount += inv.amount;
    } else if (inv.severity === 'critical') {
      criticalCount++;
      totalCriticalAmount += inv.amount;
    } else if (inv.severity === 'warning') {
      warningCount++;
      totalWarningAmount += inv.amount;
    } else if (inv.severity === 'upcoming') {
      upcomingCount++;
      totalUpcomingAmount += inv.amount;
    }
  });

  return {
    totalCurrentWeekRequired,
    totalCriticalAmount,
    totalWarningAmount,
    totalUpcomingAmount,
    totalOverdueAmount,
    totalSettledAmount,
    criticalCount,
    warningCount,
    upcomingCount,
    overdueCount,
    pendingCount,
    settledCount,
    currencySymbol: symbol
  };
}
