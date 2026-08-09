import React from 'react';
import {
  Activity,
  RefreshCw,
  Sliders,
  ShieldCheck,
  FileSpreadsheet,
  Clock,
  History,
  AlertTriangle
} from 'lucide-react';
import { DataSourceConfig } from '../types';

interface HeaderProps {
  config: DataSourceConfig;
  onSyncNow: () => void;
  onOpenConnectModal: () => void;
  onOpenMapperModal: () => void;
  onOpenAuditLogs: () => void;
  isSyncing: boolean;
  totalInvoices: number;
}

export const Header: React.FC<HeaderProps> = ({
  config,
  onSyncNow,
  onOpenConnectModal,
  onOpenMapperModal,
  onOpenAuditLogs,
  isSyncing,
  totalInvoices
}) => {
  const getStatusBadge = () => {
    switch (config.status) {
      case 'connected':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Live Stream Connected
          </span>
        );
      case 'polling':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 border border-amber-500/20">
            <RefreshCw className="w-3 h-3 animate-spin text-amber-500" />
            Polling Cloud Source...
          </span>
        );
      case 'sync_error':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-500/10 text-red-600 border border-red-500/20">
            <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
            Sync Error
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-500/10 text-slate-600 border border-slate-500/20">
            <span className="w-2 h-2 rounded-full bg-slate-400"></span>
            Waiting for Connection
          </span>
        );
    }
  };

  const formatLastSync = (isoStr: string | null) => {
    if (!isoStr) return 'Never';
    try {
      const date = new Date(isoStr);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return 'Unknown';
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-slate-900 border-b border-slate-800 text-slate-100 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Left Branding */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-white">InvoicePulse</h1>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Tracker
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Anti-Double Payment Guard & Live Cloud Excel Sync Engine
            </p>
          </div>
        </div>

        {/* Center Live Stream Status */}
        <div className="hidden md:flex items-center space-x-4 bg-slate-800/80 px-3.5 py-1.5 rounded-lg border border-slate-700/60">
          {getStatusBadge()}

          <div className="h-4 w-px bg-slate-700"></div>

          <div className="flex items-center space-x-2 text-xs text-slate-300">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>Synced: <strong className="text-slate-100">{formatLastSync(config.lastSyncTime)}</strong></span>
          </div>

          <div className="h-4 w-px bg-slate-700"></div>

          <div className="flex items-center space-x-1.5 text-xs text-slate-300">
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Rows: <strong className="text-slate-100">{totalInvoices}</strong></span>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          <button
            onClick={onSyncNow}
            disabled={isSyncing || config.status === 'waiting'}
            title="Force immediate poll refresh from cloud Excel stream"
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-40 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-indigo-400' : ''}`} />
            <span className="hidden sm:inline">Sync Now</span>
          </button>

          <button
            onClick={onOpenConnectModal}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{config.status === 'connected' ? 'Cloud Data Source' : 'Connect Excel'}</span>
          </button>

          <button
            onClick={onOpenMapperModal}
            disabled={config.status === 'waiting'}
            title="Map spreadsheet column headers"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-700/60 disabled:opacity-40 transition-colors cursor-pointer"
          >
            <Sliders className="w-4 h-4" />
          </button>

          <button
            onClick={onOpenAuditLogs}
            title="View Anti-Duplicate Prevention & Audit Logs"
            className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="hidden lg:inline">Audit Log</span>
          </button>
        </div>
      </div>
    </header>
  );
};
