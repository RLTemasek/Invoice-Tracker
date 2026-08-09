import React, { useState } from 'react';
import {
  X,
  Lock,
  ShieldAlert,
  CheckCircle2,
  DollarSign,
  Building2,
  Calendar,
  CreditCard,
  FileText,
  AlertTriangle
} from 'lucide-react';
import { Invoice } from '../types';

interface PaymentModalProps {
  invoice: Invoice;
  onClose: () => void;
  onConfirmSettlement: (invoiceId: string, paymentMethod: string, notes: string) => Promise<boolean>;
  isSubmitting: boolean;
  errorMessage: string | null;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  invoice,
  onClose,
  onConfirmSettlement,
  isSubmitting,
  errorMessage
}) => {
  const [paymentMethod, setPaymentMethod] = useState('Corporate ACH Transfer');
  const [notes, setNotes] = useState('');
  const [duplicateBlocked, setDuplicateBlocked] = useState(false);

  // If already locked on load
  const isAlreadyPaid = invoice.isLocked || invoice.status === 'Paid';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isAlreadyPaid) {
      setDuplicateBlocked(true);
      return;
    }

    const success = await onConfirmSettlement(invoice.id, paymentMethod, notes);
    if (!success) {
      setDuplicateBlocked(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden text-slate-800">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Execute Settlement</h3>
              <p className="text-xs text-slate-400">Pre-Payment Anti-Duplicate Check Active</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5">
          {/* Duplicate Prevention Alert Banner */}
          {(isAlreadyPaid || duplicateBlocked || errorMessage) && (
            <div className="bg-red-600 text-white p-4 rounded-xl shadow-md border border-red-700 animate-shake">
              <div className="flex items-start space-x-3">
                <Lock className="w-5 h-5 text-white shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-sm font-extrabold uppercase tracking-tight">
                    DUPLICATE PREVENTION ACTIVE: This invoice has already been settled.
                  </h4>
                  <p className="text-xs text-red-100">
                    System blocked payment authorization. Invoice #{invoice.id} status is locked in the cloud dataset to prevent duplicate cash disbursement.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Invoice Summary Box */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 font-semibold uppercase">Invoice ID</span>
              <span className="text-sm font-bold text-slate-900">{invoice.id}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 font-semibold uppercase">Vendor</span>
              <span className="text-sm font-semibold text-slate-800">{invoice.vendor}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 font-semibold uppercase">Payment Due Date</span>
              <span className="text-sm font-semibold text-slate-800">{invoice.dueDate}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-extrabold uppercase">Total Amount Owed</span>
              <span className="text-xl font-black text-indigo-600">
                {invoice.currencySymbol}{invoice.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {!isAlreadyPaid && !duplicateBlocked && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Payment Method Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer"
                >
                  <option value="Corporate ACH Transfer">Corporate ACH Transfer</option>
                  <option value="SWIFT Wire Transfer">SWIFT Wire Transfer</option>
                  <option value="Commercial Credit Card">Commercial Credit Card</option>
                  <option value="Virtual Single-Use Card">Virtual Single-Use Card</option>
                  <option value="Corporate Check">Corporate Check</option>
                </select>
              </div>

              {/* Notes Input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  Settlement Reference / Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Enter transaction ref # or approval code (e.g. ACH-99824-OK)..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl p-3 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                ></textarea>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md disabled:opacity-50 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  {isSubmitting ? (
                    <span>Verifying Guardrails...</span>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirm Settlement</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {(isAlreadyPaid || duplicateBlocked) && (
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl text-xs font-extrabold bg-slate-900 text-white shadow-md hover:bg-slate-800 cursor-pointer"
              >
                Close Guardrail Notice
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
