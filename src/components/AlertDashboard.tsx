import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Clock,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  ShieldAlert,
  CalendarDays
} from 'lucide-react';
import { CashFlowSummary, AlertSeverity } from '../types';

interface AlertDashboardProps {
  summary: CashFlowSummary;
  selectedFilter: AlertSeverity | 'all';
  onSelectFilter: (severity: AlertSeverity | 'all') => void;
}

export const AlertDashboard: React.FC<AlertDashboardProps> = ({
  summary,
  selectedFilter,
  onSelectFilter
}) => {
  const formatCurrency = (val: number, symbol = '$') => {
    return `${symbol}${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div className="space-y-6">
      {/* Primary Hero Cash Flow Obligation Widget */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-xl border border-indigo-900/40 relative overflow-hidden">
        {/* Subtle background highlight shape */}
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold border border-indigo-500/30">
              <CalendarDays className="w-3.5 h-3.5" />
              Current Calendar Week Obligation Summary
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              {formatCurrency(summary.totalCurrentWeekRequired, summary.currencySymbol)}
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm max-w-xl">
              Total cash flow required to settle liabilities due within the next 7 days. Scanning live Excel columns dynamically.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 min-w-[320px]">
            <div className="bg-slate-800/80 backdrop-blur-sm p-3.5 rounded-xl border border-red-500/30">
              <div className="flex items-center justify-between text-xs text-red-400 font-medium">
                <span>Critical (≤3 Days)</span>
                <AlertCircle className="w-4 h-4 text-red-400" />
              </div>
              <p className="text-lg font-bold text-white mt-1">
                {formatCurrency(summary.totalCriticalAmount, summary.currencySymbol)}
              </p>
              <span className="text-xs text-red-300 font-semibold">{summary.criticalCount} invoices</span>
            </div>

            <div className="bg-slate-800/80 backdrop-blur-sm p-3.5 rounded-xl border border-amber-500/30">
              <div className="flex items-center justify-between text-xs text-amber-400 font-medium">
                <span>Warning (4-7 Days)</span>
                <AlertTriangle className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-lg font-bold text-white mt-1">
                {formatCurrency(summary.totalWarningAmount, summary.currencySymbol)}
              </p>
              <span className="text-xs text-amber-300 font-semibold">{summary.warningCount} invoices</span>
            </div>

            <div className="bg-slate-800/80 backdrop-blur-sm p-3.5 rounded-xl border border-blue-500/30 col-span-2 sm:col-span-1">
              <div className="flex items-center justify-between text-xs text-blue-400 font-medium">
                <span>Upcoming (8-14 Days)</span>
                <Clock className="w-4 h-4 text-blue-400" />
              </div>
              <p className="text-lg font-bold text-white mt-1">
                {formatCurrency(summary.totalUpcomingAmount, summary.currencySymbol)}
              </p>
              <span className="text-xs text-blue-300 font-semibold">{summary.upcomingCount} invoices</span>
            </div>
          </div>
        </div>
      </div>

      {/* Threshold Metric Cards & Interactive Quick Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* All Filter */}
        <button
          onClick={() => onSelectFilter('all')}
          className={`p-4 rounded-xl border transition-all text-left cursor-pointer ${
            selectedFilter === 'all'
              ? 'bg-slate-900 text-white border-slate-700 shadow-md ring-2 ring-indigo-500/50'
              : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
            <span>ALL INVOICES</span>
            <TrendingUp className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-xl font-bold text-slate-900">
            {summary.pendingCount + summary.settledCount} Total
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {summary.pendingCount} Pending / {summary.settledCount} Settled
          </div>
        </button>

        {/* Critical Threshold Card - Red */}
        <button
          onClick={() => onSelectFilter('critical')}
          className={`p-4 rounded-xl border transition-all text-left cursor-pointer ${
            selectedFilter === 'critical'
              ? 'bg-red-950/80 text-white border-red-600 shadow-md ring-2 ring-red-500/80'
              : 'bg-red-50/70 border-red-200 hover:bg-red-100/60 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-red-700 mb-1">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-red-600 animate-ping"></span>
              CRITICAL (≤3 DAYS)
            </span>
            <AlertCircle className="w-4 h-4 text-red-600" />
          </div>
          <div className="text-xl font-bold text-red-900">
            {formatCurrency(summary.totalCriticalAmount, summary.currencySymbol)}
          </div>
          <div className="text-xs text-red-700 font-semibold mt-1">
            {summary.criticalCount} Invoices Due Imminently
          </div>
        </button>

        {/* Warning Threshold Card - Yellow */}
        <button
          onClick={() => onSelectFilter('warning')}
          className={`p-4 rounded-xl border transition-all text-left cursor-pointer ${
            selectedFilter === 'warning'
              ? 'bg-amber-950/80 text-white border-amber-600 shadow-md ring-2 ring-amber-500/80'
              : 'bg-amber-50/70 border-amber-200 hover:bg-amber-100/60 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-amber-700 mb-1">
            <span>WARNING (4–7 DAYS)</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-bold text-amber-900">
            {formatCurrency(summary.totalWarningAmount, summary.currencySymbol)}
          </div>
          <div className="text-xs text-amber-700 font-semibold mt-1">
            {summary.warningCount} Invoices Due Next Week
          </div>
        </button>

        {/* Upcoming Threshold Card - Blue */}
        <button
          onClick={() => onSelectFilter('upcoming')}
          className={`p-4 rounded-xl border transition-all text-left cursor-pointer ${
            selectedFilter === 'upcoming'
              ? 'bg-blue-950/80 text-white border-blue-600 shadow-md ring-2 ring-blue-500/80'
              : 'bg-blue-50/70 border-blue-200 hover:bg-blue-100/60 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-blue-700 mb-1">
            <span>UPCOMING (8–14 DAYS)</span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-bold text-blue-900">
            {formatCurrency(summary.totalUpcomingAmount, summary.currencySymbol)}
          </div>
          <div className="text-xs text-blue-700 font-semibold mt-1">
            {summary.upcomingCount} Invoices Scheduled
          </div>
        </button>

        {/* Settled Protection Card - Green */}
        <button
          onClick={() => onSelectFilter('settled')}
          className={`p-4 rounded-xl border transition-all text-left cursor-pointer ${
            selectedFilter === 'settled'
              ? 'bg-emerald-950/80 text-white border-emerald-600 shadow-md ring-2 ring-emerald-500/80'
              : 'bg-emerald-50/70 border-emerald-200 hover:bg-emerald-100/60 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-emerald-700 mb-1">
            <span>SETTLED (LOCKED)</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-emerald-900">
            {formatCurrency(summary.totalSettledAmount, summary.currencySymbol)}
          </div>
          <div className="text-xs text-emerald-700 font-semibold mt-1">
            {summary.settledCount} Anti-Duplicate Locks Active
          </div>
        </button>
      </div>
    </div>
  );
};
