import React, { useState } from 'react';
import { X, Sliders, CheckCircle, HelpCircle } from 'lucide-react';
import { ColumnMapping } from '../types';

interface ColumnMapperModalProps {
  mapping: ColumnMapping;
  availableColumns: string[];
  onClose: () => void;
  onSaveMapping: (newMapping: ColumnMapping) => void;
}

export const ColumnMapperModal: React.FC<ColumnMapperModalProps> = ({
  mapping,
  availableColumns = [],
  onClose,
  onSaveMapping
}) => {
  const [currentMapping, setCurrentMapping] = useState<ColumnMapping>({ ...mapping });

  const fields: { key: keyof ColumnMapping; label: string; description: string }[] = [
    { key: 'idCol', label: 'Invoice ID / Number', description: 'Unique invoice identifier string' },
    { key: 'vendorCol', label: 'Vendor / Supplier Name', description: 'Biller or supplier company name' },
    { key: 'amountCol', label: 'Amount Owed', description: 'Numerical liability amount (handles currency symbols)' },
    { key: 'issueDateCol', label: 'Invoice Issue Date', description: 'Date invoice was issued' },
    { key: 'dueDateCol', label: 'Payment Due Date', description: 'Deadline for payment' },
    { key: 'statusCol', label: 'Current Status', description: 'Pending, Scheduled, Paid, etc.' },
    { key: 'timestampCol', label: 'Historical Payment Timestamp', description: 'Recorded settlement timestamp for anti-duplicate check' }
  ];

  const handleSelectChange = (key: keyof ColumnMapping, value: string) => {
    setCurrentMapping(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    onSaveMapping(currentMapping);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden text-slate-800">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            <Sliders className="w-5 h-5 text-indigo-400" />
            <div>
              <h3 className="text-base font-bold text-white">Excel Column Parser Mapping</h3>
              <p className="text-xs text-slate-400">Map spreadsheet column headers to target data fields</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs text-slate-600">
            InvoicePulse Tracker auto-detects header names. If your Excel sheet uses custom header names, select the corresponding column for each required field below.
          </div>

          <div className="space-y-3">
            {fields.map(field => (
              <div key={field.key} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-white rounded-xl border border-slate-200 hover:border-indigo-300 transition-colors">
                <div>
                  <label className="text-xs font-bold text-slate-900 block">{field.label}</label>
                  <span className="text-[11px] text-slate-500">{field.description}</span>
                </div>
                <select
                  value={currentMapping[field.key] || ''}
                  onChange={(e) => handleSelectChange(field.key, e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/40 min-w-[180px] cursor-pointer"
                >
                  <option value="">-- Unmapped --</option>
                  {availableColumns.map(col => (
                    <option key={col} value={col}>{col}</option>
                  ))}
                  {currentMapping[field.key] && !availableColumns.includes(currentMapping[field.key]) && (
                    <option value={currentMapping[field.key]}>{currentMapping[field.key]}</option>
                  )}
                </select>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <CheckCircle className="w-4 h-4" />
            <span>Save & Re-Parse Excel</span>
          </button>
        </div>
      </div>
    </div>
  );
};
