import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import * as XLSX from 'xlsx';
import {
  Invoice,
  DataSourceConfig,
  ColumnMapping,
  AuditLogEntry,
  SettlementRequest,
  SettlementResponse
} from './src/types.js';
import {
  parseWorkbookToInvoices,
  calculateCashFlowSummary,
  checkIsInvoiceSettled
} from './src/utils/excelParser.js';

const app = express();
const PORT = 3000;

// Body parser middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.raw({ type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', limit: '50mb' }));

// In-Memory Server State
let activeWorkbookBuffer: Uint8Array | null = null;
let activeInvoices: Invoice[] = [];
let activeSheetNames: string[] = [];
let customColumnMapping: Partial<ColumnMapping> = {};
let activeColumnMapping: ColumnMapping = {
  idCol: 'Invoice ID',
  vendorCol: 'Vendor / Supplier Name',
  amountCol: 'Amount Owed',
  issueDateCol: 'Invoice Issue Date',
  dueDateCol: 'Payment Due Date',
  statusCol: 'Current Status',
  timestampCol: 'Payment Timestamp'
};

let dataSourceConfig: DataSourceConfig = {
  type: 'upload',
  url: '',
  fileName: '',
  lastSyncTime: null,
  pollIntervalSec: 10,
  status: 'waiting',
  rowCount: 0,
  autoSyncEnabled: true
};

let auditLogs: AuditLogEntry[] = [
  {
    id: 'log-init',
    timestamp: new Date().toISOString(),
    action: 'sync',
    details: 'InvoicePulse Tracker server initialized. Waiting for live data stream connection...',
    severity: 'info'
  }
];

function addAuditLog(
  action: AuditLogEntry['action'],
  details: string,
  severity: AuditLogEntry['severity'] = 'info',
  invoiceId?: string,
  vendor?: string,
  amount?: number
) {
  auditLogs.unshift({
    id: 'log-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
    timestamp: new Date().toISOString(),
    action,
    details,
    severity,
    invoiceId,
    vendor,
    amount
  });
  // Limit log length
  if (auditLogs.length > 200) auditLogs.pop();
}

/**
 * Fetches and parses live stream from HTTP/HTTPS URL
 */
async function fetchAndSyncFromUrl(url: string): Promise<boolean> {
  try {
    dataSourceConfig.status = 'polling';
    
    // Transform Google Sheets edit URL to CSV export URL if needed
    let fetchUrl = url.trim();
    if (fetchUrl.includes('docs.google.com/spreadsheets')) {
      if (!fetchUrl.includes('/export?') && !fetchUrl.includes('/pub?')) {
        // Replace /edit... with /export?format=csv
        fetchUrl = fetchUrl.replace(/\/edit.*$/, '/export?format=csv');
      }
    }

    const res = await fetch(fetchUrl, {
      headers: {
        'User-Agent': 'InvoicePulseTracker/1.0',
        'Accept': '*/*'
      }
    });

    if (!res.ok) {
      throw new Error(`Cloud URL returned HTTP status ${res.status}: ${res.statusText}`);
    }

    const arrayBuffer = await res.arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);

    if (buffer.length === 0) {
      throw new Error('Retrieved live stream file buffer is empty.');
    }

    const workbook = XLSX.read(buffer, { type: 'array' });
    const { invoices, mapping, sheetNames } = parseWorkbookToInvoices(workbook, customColumnMapping);

    activeWorkbookBuffer = buffer;
    activeInvoices = invoices;
    activeSheetNames = sheetNames;
    activeColumnMapping = mapping;

    dataSourceConfig.status = 'connected';
    dataSourceConfig.lastSyncTime = new Date().toISOString();
    dataSourceConfig.rowCount = invoices.length;
    dataSourceConfig.errorMessage = null;

    addAuditLog(
      'sync',
      `Live stream synced successfully from cloud URL. Loaded ${invoices.length} invoices.`,
      'success'
    );
    return true;
  } catch (err: any) {
    console.error('URL Sync Error:', err);
    dataSourceConfig.status = 'sync_error';
    dataSourceConfig.errorMessage = err.message || 'Failed to sync live cloud Excel file';
    addAuditLog('error', `Live stream sync failed: ${err.message}`, 'error');
    return false;
  }
}

// Background Auto-Polling Timer
let pollingTimer: NodeJS.Timeout | null = null;

function setupPollingWorker() {
  if (pollingTimer) clearInterval(pollingTimer);

  pollingTimer = setInterval(async () => {
    if (
      dataSourceConfig.type === 'url' &&
      dataSourceConfig.url &&
      dataSourceConfig.autoSyncEnabled
    ) {
      await fetchAndSyncFromUrl(dataSourceConfig.url);
    }
  }, Math.max(5000, (dataSourceConfig.pollIntervalSec || 10) * 1000));
}

setupPollingWorker();

// API ROUTES
app.get('/api/excel/status', (req: Request, res: Response) => {
  res.json({
    config: dataSourceConfig,
    mapping: activeColumnMapping,
    sheetNames: activeSheetNames,
    invoiceCount: activeInvoices.length
  });
});

app.get('/api/excel/data', (req: Request, res: Response) => {
  const summary = calculateCashFlowSummary(activeInvoices);
  res.json({
    invoices: activeInvoices,
    summary,
    config: dataSourceConfig,
    mapping: activeColumnMapping,
    auditLogs: auditLogs.slice(0, 50)
  });
});

app.post('/api/excel/connect-url', async (req: Request, res: Response) => {
  const { url, pollIntervalSec = 10 } = req.body;
  if (!url || typeof url !== 'string' || !url.trim().startsWith('http')) {
    return res.status(400).json({ success: false, message: 'Valid HTTP/HTTPS cloud stream URL is required.' });
  }

  dataSourceConfig.type = 'url';
  dataSourceConfig.url = url.trim();
  dataSourceConfig.pollIntervalSec = Math.max(5, Number(pollIntervalSec) || 10);
  dataSourceConfig.autoSyncEnabled = true;

  const success = await fetchAndSyncFromUrl(dataSourceConfig.url);
  setupPollingWorker();

  if (success) {
    return res.json({
      success: true,
      message: 'Connected to live cloud stream successfully.',
      invoiceCount: activeInvoices.length,
      invoices: activeInvoices
    });
  } else {
    return res.status(422).json({
      success: false,
      message: dataSourceConfig.errorMessage || 'Unable to fetch or parse Excel stream from URL.',
      config: dataSourceConfig
    });
  }
});

app.post('/api/excel/upload-base64', (req: Request, res: Response) => {
  try {
    const { base64Data, fileName } = req.body;
    if (!base64Data) {
      return res.status(400).json({ success: false, message: 'Missing base64 data.' });
    }

    const cleanBase64 = base64Data.replace(/^data:.*?;base64,/, '');
    const buffer = new Uint8Array(Buffer.from(cleanBase64, 'base64'));

    const workbook = XLSX.read(buffer, { type: 'array' });
    const { invoices, mapping, sheetNames } = parseWorkbookToInvoices(workbook, customColumnMapping);

    activeWorkbookBuffer = buffer;
    activeInvoices = invoices;
    activeSheetNames = sheetNames;
    activeColumnMapping = mapping;

    dataSourceConfig.type = 'upload';
    dataSourceConfig.fileName = fileName || 'Uploaded_Invoices.xlsx';
    dataSourceConfig.status = 'connected';
    dataSourceConfig.lastSyncTime = new Date().toISOString();
    dataSourceConfig.rowCount = invoices.length;
    dataSourceConfig.errorMessage = null;

    addAuditLog(
      'sync',
      `Uploaded file '${dataSourceConfig.fileName}' parsed successfully. ${invoices.length} invoices loaded.`,
      'success'
    );

    return res.json({
      success: true,
      message: 'File processed successfully.',
      invoices,
      mapping
    });
  } catch (err: any) {
    console.error('File Upload Parsing Error:', err);
    return res.status(400).json({
      success: false,
      message: `Failed to parse uploaded Excel file: ${err.message}`
    });
  }
});

app.post('/api/excel/column-mapping', (req: Request, res: Response) => {
  const { mapping } = req.body;
  if (!mapping) {
    return res.status(400).json({ success: false, message: 'Missing mapping parameter.' });
  }

  customColumnMapping = mapping;
  if (activeWorkbookBuffer) {
    const workbook = XLSX.read(activeWorkbookBuffer, { type: 'array' });
    const { invoices, mapping: newMapping } = parseWorkbookToInvoices(workbook, customColumnMapping);
    activeInvoices = invoices;
    activeColumnMapping = newMapping;
    dataSourceConfig.rowCount = invoices.length;
  }

  addAuditLog('config_update', 'Column mapping rules updated by user.', 'info');
  return res.json({
    success: true,
    mapping: activeColumnMapping,
    invoices: activeInvoices
  });
});

/**
 * STRICT ANTI-DOUBLE PAYMENT GUARDRAIL ROUTE
 * Accepts settlement request. Checks if invoice is ALREADY Paid or Settled.
 * If settled, immediately rejects with 409 Conflict.
 */
app.post('/api/excel/update-status', (req: Request, res: Response) => {
  const { invoiceId, paymentMethod, notes, settledBy }: SettlementRequest = req.body;

  if (!invoiceId) {
    return res.status(400).json({ success: false, message: 'Invoice ID is required.' });
  }

  const invoiceIndex = activeInvoices.findIndex(inv => inv.id === invoiceId);
  if (invoiceIndex === -1) {
    return res.status(404).json({ success: false, message: `Invoice '${invoiceId}' not found in active data.` });
  }

  const targetInvoice = activeInvoices[invoiceIndex];

  // STRICT ANTI-DOUBLE PAYMENT CHECK
  const isAlreadyPaid = checkIsInvoiceSettled(targetInvoice.status, targetInvoice.paymentTimestamp);

  if (isAlreadyPaid || targetInvoice.isLocked) {
    const warningMsg = 'DUPLICATE PREVENTION ACTIVE: This invoice has already been settled.';
    
    addAuditLog(
      'prevent_duplicate',
      `BLOCKED DUPLICATE PAYMENT ATTEMPT on Invoice '${targetInvoice.id}' (${targetInvoice.vendor}, ${targetInvoice.currencySymbol}${targetInvoice.amount}). Invoice settled on ${targetInvoice.paymentTimestamp || 'earlier record'}.`,
      'error',
      targetInvoice.id,
      targetInvoice.vendor,
      targetInvoice.amount
    );

    return res.status(409).json({
      success: false,
      alreadySettled: true,
      message: warningMsg,
      invoice: targetInvoice
    } as SettlementResponse);
  }

  // Record valid settlement
  const currentTimestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
  
  targetInvoice.status = 'Paid';
  targetInvoice.paymentTimestamp = currentTimestamp;
  targetInvoice.isLocked = true;
  targetInvoice.severity = 'settled';
  if (notes) targetInvoice.notes = notes;
  if (paymentMethod) targetInvoice.paymentMethod = paymentMethod;

  // Update in-memory Excel workbook buffer if available
  if (activeWorkbookBuffer) {
    try {
      const workbook = XLSX.read(activeWorkbookBuffer, { type: 'array' });
      const sheetName = activeSheetNames[0] || workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const sheetJson: Record<string, any>[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

      const rowIdx = targetInvoice.rawRowIndex !== undefined ? targetInvoice.rawRowIndex : invoiceIndex;
      if (sheetJson[rowIdx]) {
        sheetJson[rowIdx][activeColumnMapping.statusCol] = 'Paid';
        sheetJson[rowIdx][activeColumnMapping.timestampCol] = currentTimestamp;
        
        const newSheet = XLSX.utils.json_to_sheet(sheetJson);
        workbook.Sheets[sheetName] = newSheet;
        
        const newBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
        activeWorkbookBuffer = new Uint8Array(newBuffer);
      }
    } catch (e) {
      console.error('Workbook writeback warning:', e);
    }
  }

  addAuditLog(
    'status_change',
    `Settlement executed for Invoice '${targetInvoice.id}' (${targetInvoice.vendor}, ${targetInvoice.currencySymbol}${targetInvoice.amount}). Status locked to PAID at ${currentTimestamp}.`,
    'success',
    targetInvoice.id,
    targetInvoice.vendor,
    targetInvoice.amount
  );

  return res.json({
    success: true,
    message: `Invoice ${targetInvoice.id} successfully settled and locked.`,
    invoice: targetInvoice
  } as SettlementResponse);
});

app.post('/api/excel/sync-now', async (req: Request, res: Response) => {
  if (dataSourceConfig.type === 'url' && dataSourceConfig.url) {
    const success = await fetchAndSyncFromUrl(dataSourceConfig.url);
    return res.json({
      success,
      config: dataSourceConfig,
      invoiceCount: activeInvoices.length,
      invoices: activeInvoices
    });
  } else {
    return res.json({
      success: true,
      message: 'Active data source re-evaluated.',
      config: dataSourceConfig,
      invoiceCount: activeInvoices.length
    });
  }
});

app.post('/api/excel/reset-source', (req: Request, res: Response) => {
  activeWorkbookBuffer = null;
  activeInvoices = [];
  activeSheetNames = [];
  dataSourceConfig = {
    type: 'upload',
    url: '',
    fileName: '',
    lastSyncTime: null,
    pollIntervalSec: 10,
    status: 'waiting',
    rowCount: 0,
    autoSyncEnabled: true
  };

  addAuditLog('config_update', 'Data source disconnected. App reset to waiting state.', 'info');
  return res.json({ success: true, config: dataSourceConfig });
});

app.get('/api/excel/audit-logs', (req: Request, res: Response) => {
  res.json({ logs: auditLogs });
});

// START SERVER / VITE MIDDLEWARE
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[InvoicePulse Tracker] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
