/**
 * InvoicePulse Tracker - Main Application Entry Point
 * Real-time invoice payment tracking & strict anti-double payment guardrails
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { AlertDashboard } from './components/AlertDashboard';
import { AntiDoublePaymentBanner } from './components/AntiDoublePaymentBanner';
import { InvoiceTable } from './components/InvoiceTable';
import { PaymentModal } from './components/PaymentModal';
import { WaitingState } from './components/WaitingState';
import { ColumnMapperModal } from './components/ColumnMapperModal';
import { AuditLogDrawer } from './components/AuditLogDrawer';
import { DataConnectionModal } from './components/DataConnectionModal';

import {
  Invoice,
  DataSourceConfig,
  ColumnMapping,
  CashFlowSummary,
  AuditLogEntry,
  AlertSeverity
} from './types';
import { createStandardInvoiceTemplate } from './utils/excelTemplate';

export default function App() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [summary, setSummary] = useState<CashFlowSummary>({
    totalCurrentWeekRequired: 0,
    totalCriticalAmount: 0,
    totalWarningAmount: 0,
    totalUpcomingAmount: 0,
    totalOverdueAmount: 0,
    totalSettledAmount: 0,
    criticalCount: 0,
    warningCount: 0,
    upcomingCount: 0,
    overdueCount: 0,
    pendingCount: 0,
    settledCount: 0,
    currencySymbol: '$'
  });

  const [config, setConfig] = useState<DataSourceConfig>({
    type: 'upload',
    url: '',
    fileName: '',
    lastSyncTime: null,
    pollIntervalSec: 10,
    status: 'waiting',
    rowCount: 0,
    autoSyncEnabled: true
  });

  const [mapping, setMapping] = useState<ColumnMapping>({
    idCol: 'Invoice ID',
    vendorCol: 'Vendor / Supplier Name',
    amountCol: 'Amount Owed',
    issueDateCol: 'Invoice Issue Date',
    dueDateCol: 'Payment Due Date',
    statusCol: 'Current Status',
    timestampCol: 'Payment Timestamp'
  });

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  
  // UI State
  const [selectedFilter, setSelectedFilter] = useState<AlertSeverity | 'all'>('all');
  const [selectedInvoiceForPay, setSelectedInvoiceForPay] = useState<Invoice | null>(null);
  const [selectedRowInvoice, setSelectedRowInvoice] = useState<Invoice | null>(null);

  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [isSubmittingSettlement, setIsSubmittingSettlement] = useState<boolean>(false);
  const [settlementErrorMessage, setSettlementErrorMessage] = useState<string | null>(null);

  // Modals
  const [isConnectModalOpen, setIsConnectModalOpen] = useState<boolean>(false);
  const [isMapperModalOpen, setIsMapperModalOpen] = useState<boolean>(false);
  const [isAuditDrawerOpen, setIsAuditDrawerOpen] = useState<boolean>(false);

  // Fetch data from backend
  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/excel/data');
      if (res.ok) {
        const data = await res.json();
        setInvoices(data.invoices || []);
        if (data.summary) setSummary(data.summary);
        if (data.config) setConfig(data.config);
        if (data.mapping) setMapping(data.mapping);
        if (data.auditLogs) setAuditLogs(data.auditLogs);
      }
    } catch (err) {
      console.error('Failed to fetch live excel data:', err);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 4000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Force sync trigger
  const handleSyncNow = async () => {
    setIsSyncing(true);
    try {
      await fetch('/api/excel/sync-now', { method: 'POST' });
      await fetchData();
    } catch (err) {
      console.error('Sync failed:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  // Connect live Cloud URL
  const handleConnectUrl = async (url: string, pollIntervalSec = 10) => {
    setIsConnecting(true);
    try {
      const res = await fetch('/api/excel/connect-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, pollIntervalSec })
      });
      const data = await res.json();
      if (data.success) {
        await fetchData();
        setIsConnectModalOpen(false);
      } else {
        alert(`Failed to connect URL stream: ${data.message}`);
      }
    } catch (err: any) {
      alert(`Connection failed: ${err.message}`);
    } finally {
      setIsConnecting(false);
    }
  };

  // Upload Base64 File
  const handleUploadBase64 = async (base64Data: string, fileName: string) => {
    setIsConnecting(true);
    try {
      const res = await fetch('/api/excel/upload-base64', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ base64Data, fileName })
      });
      const data = await res.json();
      if (data.success) {
        await fetchData();
        setIsConnectModalOpen(false);
      } else {
        alert(`File upload error: ${data.message}`);
      }
    } catch (err: any) {
      alert(`Upload failed: ${err.message}`);
    } finally {
      setIsConnecting(false);
    }
  };

  // Quick 1-click initialize standard template dataset for evaluation
  const handleInitializeStandardTemplate = async () => {
    setIsConnecting(true);
    try {
      const bytes = createStandardInvoiceTemplate();
      let binary = '';
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64 = btoa(binary);

      await handleUploadBase64(
        `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${base64}`,
        'InvoicePulse_Standard_Data_Source.xlsx'
      );
    } catch (err) {
      console.error('Template setup error:', err);
    } finally {
      setIsConnecting(false);
    }
  };

  // Disconnect source
  const handleResetSource = async () => {
    try {
      await fetch('/api/excel/reset-source', { method: 'POST' });
      await fetchData();
      setIsConnectModalOpen(false);
    } catch (err) {
      console.error('Reset error:', err);
    }
  };

  // Save custom column mapping
  const handleSaveMapping = async (newMapping: ColumnMapping) => {
    try {
      await fetch('/api/excel/column-mapping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mapping: newMapping })
      });
      await fetchData();
    } catch (err) {
      console.error('Mapping update error:', err);
    }
  };

  // Execute Settlement with Anti-Double Payment Check
  const handleConfirmSettlement = async (invoiceId: string, paymentMethod: string, notes: string): Promise<boolean> => {
    setIsSubmittingSettlement(true);
    setSettlementErrorMessage(null);

    try {
      const res = await fetch('/api/excel/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoiceId, paymentMethod, notes })
      });

      const data = await res.json();

      if (!res.ok || data.alreadySettled || !data.success) {
        const errorText = data.message || 'DUPLICATE PREVENTION ACTIVE: This invoice has already been settled.';
        setSettlementErrorMessage(errorText);
        await fetchData();
        return false;
      }

      // Success
      await fetchData();
      setSelectedInvoiceForPay(null);
      return true;
    } catch (err: any) {
      setSettlementErrorMessage(`Settlement failed: ${err.message}`);
      return false;
    } finally {
      setIsSubmittingSettlement(false);
    }
  };

  const availableColumns = invoices.length > 0 && invoices[0].rawRowData
    ? Object.keys(invoices[0].rawRowData)
    : Object.values(mapping);

  const showWaitingState = config.status === 'waiting' || invoices.length === 0;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 flex flex-col font-sans">
      {/* App Header */}
      <Header
        config={config}
        onSyncNow={handleSyncNow}
        onOpenConnectModal={() => setIsConnectModalOpen(true)}
        onOpenMapperModal={() => setIsMapperModalOpen(true)}
        onOpenAuditLogs={() => setIsAuditDrawerOpen(true)}
        isSyncing={isSyncing}
        totalInvoices={invoices.length}
      />

      {/* Main App Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {showWaitingState ? (
          <WaitingState
            onConnectUrl={handleConnectUrl}
            onUploadBase64={handleUploadBase64}
            isLoading={isConnecting}
            errorMessage={config.errorMessage || null}
            onInitializeStandardTemplate={handleInitializeStandardTemplate}
          />
        ) : (
          <>
            {/* Alert & Cash Flow Obligation Summary Dashboard */}
            <AlertDashboard
              summary={summary}
              selectedFilter={selectedFilter}
              onSelectFilter={(filter) => setSelectedFilter(filter)}
            />

            {/* Selected Row Anti-Duplicate Guardrail Warning Banner */}
            {selectedRowInvoice && selectedRowInvoice.isLocked && (
              <AntiDoublePaymentBanner
                invoice={selectedRowInvoice}
                onDismiss={() => setSelectedRowInvoice(null)}
              />
            )}

            {/* Real-time Invoice Table */}
            <InvoiceTable
              invoices={invoices}
              onSelectInvoiceToPay={(inv) => setSelectedInvoiceForPay(inv)}
              selectedInvoiceId={selectedRowInvoice?.id}
              onSelectInvoiceRow={(inv) => setSelectedRowInvoice(inv)}
              selectedFilter={selectedFilter}
            />
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-semibold text-slate-700">
            InvoicePulse Tracker &copy; 2026 — Anti-Double Payment Security System
          </p>
          <p className="text-slate-400">
            Live Cloud Stream Sync Active • Direct Anti-Duplicate Guardrail Lockout Engine
          </p>
        </div>
      </footer>

      {/* Modals & Drawers */}
      {selectedInvoiceForPay && (
        <PaymentModal
          invoice={selectedInvoiceForPay}
          onClose={() => {
            setSelectedInvoiceForPay(null);
            setSettlementErrorMessage(null);
          }}
          onConfirmSettlement={handleConfirmSettlement}
          isSubmitting={isSubmittingSettlement}
          errorMessage={settlementErrorMessage}
        />
      )}

      {isConnectModalOpen && (
        <DataConnectionModal
          config={config}
          onClose={() => setIsConnectModalOpen(false)}
          onConnectUrl={handleConnectUrl}
          onUploadBase64={handleUploadBase64}
          onResetSource={handleResetSource}
          onInitializeStandardTemplate={handleInitializeStandardTemplate}
          isConnecting={isConnecting}
        />
      )}

      {isMapperModalOpen && (
        <ColumnMapperModal
          mapping={mapping}
          availableColumns={availableColumns}
          onClose={() => setIsMapperModalOpen(false)}
          onSaveMapping={handleSaveMapping}
        />
      )}

      <AuditLogDrawer
        isOpen={isAuditDrawerOpen}
        onClose={() => setIsAuditDrawerOpen(false)}
        logs={auditLogs}
      />
    </div>
  );
}
