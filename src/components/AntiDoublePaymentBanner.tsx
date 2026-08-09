import React from 'react';
import { Lock, ShieldAlert, CheckCircle, Clock } from 'lucide-react';
import { Invoice } from '../types';

interface AntiDoublePaymentBannerProps {
  invoice: Invoice;
  onDismiss?: () => void;
}

export const AntiDoublePaymentBanner: React.FC<AntiDoublePaymentBannerProps> = ({
  invoice,
  onDismiss
}) => {
  return (
    <div className="bg-red-600 text-white p-4 sm:p-5 rounded-xl shadow-lg border-2 border-red-700 animate-fadeIn">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start space-x-3.5">
          <div className="w-10 h-10 rounded-full bg-red-800 flex items-center justify-center shrink-0 border border-red-400/40">
            <Lock className="w-5 h-5 text-red-100" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-red-950 text-red-100 text-xs font-black uppercase px-2.5 py-0.5 rounded tracking-wide border border-red-500/50">
                SECURITY LOCKOUT
              </span>
              <h3 className="text-base font-extrabold tracking-tight text-white">
                DUPLICATE PREVENTION ACTIVE: This invoice has already been settled.
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-red-100">
              Record for <strong className="underline text-white">{invoice.id}</strong> ({invoice.vendor} - {invoice.currencySymbol}{invoice.amount.toLocaleString()}) was verified as settled. Payment execution controls have been permanently locked.
            </p>
            {invoice.paymentTimestamp && (
              <div className="inline-flex items-center gap-1.5 text-xs bg-red-800/80 px-2.5 py-1 rounded text-red-100 mt-1 border border-red-700">
                <Clock className="w-3.5 h-3.5 text-red-200" />
                <span>Historical Settlement Timestamp: <strong>{invoice.paymentTimestamp}</strong></span>
              </div>
            )}
          </div>
        </div>

        {onDismiss && (
          <button
            onClick={onDismiss}
            className="text-xs font-semibold px-3 py-1.5 rounded bg-red-800 hover:bg-red-900 text-white border border-red-700 shrink-0 transition-colors cursor-pointer"
          >
            Acknowledge & Close
          </button>
        )}
      </div>
    </div>
  );
};
