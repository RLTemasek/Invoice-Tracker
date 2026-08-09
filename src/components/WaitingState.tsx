import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Link,
  Upload,
  Download,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  Globe,
  Sparkles
} from 'lucide-react';
import { downloadStandardTemplate, createStandardInvoiceTemplate } from '../utils/excelTemplate';

interface WaitingStateProps {
  onConnectUrl: (url: string) => void;
  onUploadBase64: (base64: string, fileName: string) => void;
  isLoading: boolean;
  errorMessage: string | null;
  onInitializeStandardTemplate: () => void;
}

export const WaitingState: React.FC<WaitingStateProps> = ({
  onConnectUrl,
  onUploadBase64,
  isLoading,
  errorMessage,
  onInitializeStandardTemplate
}) => {
  const [cloudUrl, setCloudUrl] = useState('');
  const [activeTab, setActiveTab] = useState<'url' | 'upload'>('url');

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cloudUrl.trim()) {
      onConnectUrl(cloudUrl.trim());
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const base64 = evt.target?.result as string;
      if (base64) {
        onUploadBase64(base64, file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 text-slate-800">
      <div className="bg-white rounded-3xl shadow-xl border border-slate-200/80 overflow-hidden">
        {/* Header Hero Banner */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-8 sm:p-10 border-b border-slate-800 relative overflow-hidden">
          <div className="absolute right-0 top-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="max-w-2xl space-y-3 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              Waiting for live data connection...
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Connect Your Live Excel Data Stream
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              InvoicePulse Tracker connects directly to a live, production-hosted Excel data file or cloud endpoint. Attach your spreadsheet stream URL or upload a file to begin real-time liability tracking and anti-double payment enforcement.
            </p>
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="m-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 flex items-start space-x-3 text-xs sm:text-sm">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-red-900">Connection or Parsing Error</p>
              <p>{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Connection Tabs & Options */}
        <div className="p-6 sm:p-8 space-y-8">
          <div className="flex border-b border-slate-200">
            <button
              onClick={() => setActiveTab('url')}
              className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
                activeTab === 'url'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>Live Cloud URL Stream</span>
            </button>
            <button
              onClick={() => setActiveTab('upload')}
              className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
                activeTab === 'upload'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Upload className="w-4 h-4" />
              <span>Upload Local Excel / CSV File</span>
            </button>
          </div>

          {/* TAB 1: LIVE CLOUD URL */}
          {activeTab === 'url' && (
            <form onSubmit={handleUrlSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-2">
                  Cloud Excel / Google Sheets Direct Stream URL
                </label>
                <div className="relative">
                  <Link className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="url"
                    required
                    placeholder="https://docs.google.com/spreadsheets/d/... or https://cloud.server.com/invoices.xlsx"
                    value={cloudUrl}
                    onChange={(e) => setCloudUrl(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
                  />
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  Supports public Google Sheets CSV export links, Dropbox direct download links, OneDrive/SharePoint direct links, or S3/HTTP file streams.
                </p>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  {isLoading ? 'Connecting...' : 'Connect Live Stream'}
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onInitializeStandardTemplate}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 underline cursor-pointer flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Or initialize with live standard test dataset</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: FILE UPLOAD */}
          {activeTab === 'upload' && (
            <div className="space-y-4">
              <div className="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center bg-slate-50 hover:bg-slate-100/80 transition-colors relative cursor-pointer">
                <input
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <FileSpreadsheet className="w-12 h-12 text-indigo-600 mx-auto mb-3" />
                <h4 className="text-sm font-bold text-slate-800">
                  Drop your Excel or CSV spreadsheet here
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Supports .XLSX, .XLS, and .CSV formats with standard column headers
                </p>
                <button
                  type="button"
                  className="mt-4 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white shadow-sm pointer-events-none"
                >
                  Browse Computer
                </button>
              </div>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={onInitializeStandardTemplate}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 underline cursor-pointer flex items-center justify-center gap-1 mx-auto"
                >
                  <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Or initialize with live standard test dataset</span>
                </button>
              </div>
            </div>
          )}

          {/* DOWNLOAD SCHEMA TEMPLATE SECTION */}
          <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <h4 className="text-sm font-bold text-slate-900 flex items-center justify-center sm:justify-start gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                Need a formatted Excel spreadsheet template?
              </h4>
              <p className="text-xs text-slate-500">
                Download our standardized Excel schema containing exact column headers: Invoice ID, Vendor, Amount Owed, Issue Date, Due Date, and Status.
              </p>
            </div>
            <button
              onClick={downloadStandardTemplate}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white shadow transition-colors cursor-pointer shrink-0 flex items-center gap-2"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Download Excel Template</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
