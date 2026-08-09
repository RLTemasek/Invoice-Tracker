import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Lock,
  ArrowUpDown,
  AlertCircle,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Calendar,
  DollarSign,
  Building2,
  ChevronRight,
  ShieldCheck,
  FileText
} from 'lucide-react';
import { Invoice, AlertSeverity } from '../types';

interface InvoiceTableProps {
  invoices: Invoice[];
  onSelectInvoiceToPay: (invoice: Invoice) => void;
  selectedInvoiceId?: string | null;
  onSelectInvoiceRow: (invoice: Invoice) => void;
  selectedFilter: AlertSeverity | 'all';
}

type SortField = 'id' | 'vendor' | 'amount' | 'dueDate' | 'daysUntilDue' | 'status';

export const InvoiceTable: React.FC<InvoiceTableProps> = ({
  invoices,
  onSelectInvoiceToPay,
  selectedInvoiceId,
  onSelectInvoiceRow,
  selectedFilter
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<SortField>('daysUntilDue');
  const [sortAsc, setSortAsc] = useState<boolean>(true);

  // Filter & Search Logic
  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      // Severity Filter
      if (selectedFilter !== 'all') {
        if (selectedFilter === 'critical' && inv.severity !== 'critical') return false;
        if (selectedFilter === 'warning' && inv.severity !== 'warning') return false;
        if (selectedFilter === 'upcoming' && inv.severity !== 'upcoming') return false;
        if (selectedFilter === 'settled' && !inv.isLocked) return false;
        if (selectedFilter === 'overdue' && inv.severity !== 'overdue') return false;
      }

      // Status Filter
      if (statusFilter !== 'all') {
        if (statusFilter === 'pending' && (inv.isLocked || inv.status === 'Paid')) return false;
        if (statusFilter === 'settled' && !inv.isLocked) return false;
        if (statusFilter === 'scheduled' && inv.status !== 'Scheduled') return false;
      }

      // Search Term (Vendor ID / Vendor Name / Amount / Notes)
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchId = inv.id.toLowerCase().includes(term);
        const matchVendor = inv.vendor.toLowerCase().includes(term);
        const matchAmount = String(inv.amount).includes(term);
        const matchNotes = inv.notes?.toLowerCase().includes(term) || false;
        if (!matchId && !matchVendor && !matchAmount && !matchNotes) return false;
      }

      return true;
    });
  }, [invoices, selectedFilter, statusFilter, searchTerm]);

  // Sort Logic
  const sortedInvoices = useMemo(() => {
    return [...filteredInvoices].sort((a, b) => {
      let comparison = 0;
      if (sortField === 'id') {
        comparison = a.id.localeCompare(b.id);
      } else if (sortField === 'vendor') {
        comparison = a.vendor.localeCompare(b.vendor);
      } else if (sortField === 'amount') {
        comparison = a.amount - b.amount;
      } else if (sortField === 'dueDate') {
        comparison = new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      } else if (sortField === 'daysUntilDue') {
        comparison = a.daysUntilDue - b.daysUntilDue;
      } else if (sortField === 'status') {
        comparison = a.status.localeCompare(b.status);
      }
      return sortAsc ? comparison : -comparison;
    });
  }, [filteredInvoices, sortField, sortAsc]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const renderThresholdBadge = (inv: Invoice) => {
    if (inv.isLocked || inv.status === 'Paid') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-200 text-slate-700 border border-slate-300">
          <Lock className="w-3 h-3 text-slate-600" />
          Settled & Locked
        </span>
      );
    }

    if (inv.severity === 'overdue' || inv.daysUntilDue <= 0) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-fuchsia-100 text-fuchsia-900 border border-fuchsia-300 animate-pulse">
          <AlertCircle className="w-3 h-3 text-fuchsia-700" />
          Overdue ({Math.abs(inv.daysUntilDue)}d ago)
        </span>
      );
    }

    if (inv.severity === 'critical') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-extrabold bg-red-100 text-red-900 border border-red-300">
          <AlertCircle className="w-3 h-3 text-red-600" />
          Critical ({inv.daysUntilDue}d left)
        </span>
      );
    }

    if (inv.severity === 'warning') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
          <AlertTriangle className="w-3 h-3 text-amber-600" />
          Warning ({inv.daysUntilDue}d left)
        </span>
      );
    }

    if (inv.severity === 'upcoming') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-900 border border-blue-300">
          <Clock className="w-3 h-3 text-blue-600" />
          Upcoming ({inv.daysUntilDue}d left)
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
        Normal ({inv.daysUntilDue}d left)
      </span>
    );
  };

  const getRowStyle = (inv: Invoice) => {
    if (inv.isLocked) {
      return 'bg-slate-100/90 hover:bg-slate-200/80 text-slate-600 border-l-4 border-l-slate-400';
    }
    if (inv.severity === 'critical') {
      return 'bg-red-50/60 hover:bg-red-100/60 border-l-4 border-l-red-500 text-slate-900';
    }
    if (inv.severity === 'warning') {
      return 'bg-amber-50/60 hover:bg-amber-100/60 border-l-4 border-l-amber-500 text-slate-900';
    }
    if (inv.severity === 'upcoming') {
      return 'bg-blue-50/60 hover:bg-blue-100/60 border-l-4 border-l-blue-500 text-slate-900';
    }
    return 'bg-white hover:bg-slate-50 border-l-4 border-l-slate-200 text-slate-900';
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Table Filter Controls */}
      <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search invoice #, vendor name, or amount..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
          />
        </div>

        {/* Quick Filters */}
        <div className="flex items-center space-x-3 overflow-x-auto pb-1 md:pb-0">
          <div className="flex items-center space-x-1.5 text-xs text-slate-500 font-medium">
            <Filter className="w-3.5 h-3.5" />
            <span>Status:</span>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Only</option>
            <option value="settled">Settled / Paid Only</option>
            <option value="scheduled">Scheduled Only</option>
          </select>

          <span className="text-xs text-slate-400 font-semibold px-2 py-1 bg-slate-200 rounded-md">
            Showing {sortedInvoices.length} of {invoices.length}
          </span>
        </div>
      </div>

      {/* Main Data Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-100/80 text-slate-700 text-xs font-bold uppercase tracking-wider border-b border-slate-200">
              <th className="py-3.5 px-4 cursor-pointer hover:bg-slate-200/60" onClick={() => toggleSort('id')}>
                <div className="flex items-center gap-1.5">
                  <span>Invoice ID</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              <th className="py-3.5 px-4 cursor-pointer hover:bg-slate-200/60" onClick={() => toggleSort('vendor')}>
                <div className="flex items-center gap-1.5">
                  <span>Vendor / Supplier</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              <th className="py-3.5 px-4 text-right cursor-pointer hover:bg-slate-200/60" onClick={() => toggleSort('amount')}>
                <div className="flex items-center justify-end gap-1.5">
                  <span>Amount Owed</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              <th className="py-3.5 px-4 cursor-pointer hover:bg-slate-200/60" onClick={() => toggleSort('dueDate')}>
                <div className="flex items-center gap-1.5">
                  <span>Due Date</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              <th className="py-3.5 px-4 cursor-pointer hover:bg-slate-200/60" onClick={() => toggleSort('daysUntilDue')}>
                <div className="flex items-center gap-1.5">
                  <span>Liability Tier / Status</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </div>
              </th>
              <th className="py-3.5 px-4 text-center">
                <span>Guardrail Lock</span>
              </th>
              <th className="py-3.5 px-4 text-right">
                <span>Action</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
            {sortedInvoices.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-500">
                  <div className="max-w-xs mx-auto space-y-2">
                    <FileText className="w-8 h-8 text-slate-300 mx-auto" />
                    <p className="font-semibold text-slate-700">No matching invoices found</p>
                    <p className="text-xs text-slate-400">Try adjusting search query or liability tier filters.</p>
                  </div>
                </td>
              </tr>
            ) : (
              sortedInvoices.map((inv) => {
                const isSelected = selectedInvoiceId === inv.id;
                return (
                  <tr
                    key={inv.id}
                    onClick={() => onSelectInvoiceRow(inv)}
                    className={`transition-colors cursor-pointer ${getRowStyle(inv)} ${
                      isSelected ? 'ring-2 ring-indigo-500/80 bg-indigo-50/40' : ''
                    }`}
                  >
                    {/* Invoice ID */}
                    <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {inv.isLocked && <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
                        <span>{inv.id}</span>
                      </div>
                    </td>

                    {/* Vendor */}
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[180px] sm:max-w-[240px]">{inv.vendor}</span>
                      </div>
                    </td>

                    {/* Amount Owed */}
                    <td className="py-3.5 px-4 text-right font-extrabold text-slate-900 whitespace-nowrap">
                      <span className={inv.isLocked ? 'line-through text-slate-500 font-semibold' : ''}>
                        {inv.currencySymbol}{inv.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </td>

                    {/* Due Date */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-700 font-medium">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{inv.dueDate}</span>
                      </div>
                    </td>

                    {/* Liability Tier */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {renderThresholdBadge(inv)}
                    </td>

                    {/* Anti-Duplicate Guardrail Indicator */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      {inv.isLocked ? (
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-100 text-red-800 text-[11px] font-bold border border-red-200">
                          <Lock className="w-3 h-3 text-red-600" />
                          LOCKED
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-medium border border-emerald-200">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          Active Guard
                        </div>
                      )}
                    </td>

                    {/* Payment Action */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {inv.isLocked ? (
                        <button
                          disabled
                          title="DUPLICATE PREVENTION ACTIVE: This invoice has already been settled."
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed opacity-75 inline-flex items-center gap-1"
                        >
                          <Lock className="w-3 h-3" />
                          Settled
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectInvoiceToPay(inv);
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors cursor-pointer inline-flex items-center gap-1"
                        >
                          <span>Process Settle</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
