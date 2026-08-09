import React, { useState } from 'react';
import {
  X,
  Globe,
  Upload,
  RefreshCw,
  CheckCircle,
  FileSpreadsheet,
  Download,
  Trash2,
  Sparkles
} from 'lucide-react';
import { DataSourceConfig } from '../types';
import { downloadStandardTemplate } from '../utils/excelTemplate';

interface DataConnectionModalProps {
  config: DataSourceConfig;
  onClose: () => void;
  onConnectUrl: (url: string, intervalSec: number) => void;
  onUploadBase64: (base64: string, fileName: string) => void;
  onResetSource: () => void;
  onInitializeStandardTemplate: () => void;
  isConnecting: boolean;
}

export const DataConnectionModal: React.FC<DataConnectionModalProps> = ({
  config,
  onClose,
  onConnectUrl,
  onUploadBase64,
  onResetSource,
  onInitializeStandardTemplate,
  isConnecting
}) => {
  const [url, setUrl] = useState(config.url || '');
  const [pollInterval, setPollInterval] = useState(config.pollIntervalSec || 10);
  const [tab, setTab] = useState<'url' | 'upload'>('url');

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim()) {
      onConnectUrl(url.trim(), pollInterval);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden text-slate-800">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            <FileSpreadsheet className="w-5 h-5 text-indigo-400" />
            <div>
              <h3 className="text-base font-bold text-white">Live Cloud Excel Source Configuration</h3>
              <p className="text-xs text-slate-400">Stream or upload production invoice datasets</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Active Connection Info Box */}
          {config.status === 'connected' && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                <div className="text-xs">
                  <p className="font-bold text-emerald-900">
                    Active Connection: {config.type === 'url' ? 'Live Cloud Stream' : config.fileName}
                  </p>
                  <p className="text-emerald-700">
                    {config.rowCount} rows loaded • Auto-polling every {config.pollIntervalSec}s
                  </p>
                </div>
              </div>

              <button
                onClick={onResetSource}
                title="Disconnect current data source"
                className="p-2 rounded-lg text-red-600 hover:bg-red-100/80 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Connection Tabs */}
          <div className="flex border-b border-slate-200">
            <button
              onClick={() => setTab('url')}
              className={`pb-2 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
                tab === 'url'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>Live Cloud Stream URL</span>
            </button>
            <button
              onClick={() => setTab('upload')}
              className={`pb-2 px-4 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
                tab === 'upload'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Upload className="w-4 h-4" />
              <span>Upload Local Excel File</span>
            </button>
          </div>

          {tab === 'url' ? (
            <form onSubmit={handleUrlSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Cloud Stream / Google Sheets URL
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Real-time Polling Interval (Seconds)
                </label>
                <select
                  value={pollInterval}
                  onChange={(e) => setPollInterval(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer"
                >
                  <option value={5}>Every 5 Seconds (Ultra Live)</option>
                  <option value={10}>Every 10 Seconds (Recommended)</option>
                  <option value={30}>Every 30 Seconds</option>
                  <option value={60}>Every 60 Seconds</option>
                </select>
              </div>

              <div className="pt-2 flex justify-between items-center">
                <button
                  type="button"
                  onClick={onInitializeStandardTemplate}
                  className="text-xs text-indigo-600 hover:underline flex items-center gap-1 font-medium cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Use Standard Test Dataset</span>
                </button>

                <button
                  type="submit"
                  disabled={isConnecting}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isConnecting ? 'animate-spin' : ''}`} />
                  <span>{isConnecting ? 'Connecting Stream...' : 'Connect Stream'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center bg-slate-50 hover:bg-slate-100 transition-colors relative cursor-pointer">
                <input
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <Upload className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-800">Select or drop Excel file (.xlsx, .csv)</p>
              </div>

              <div className="flex justify-between items-center pt-2">
                <button
                  type="button"
                  onClick={onInitializeStandardTemplate}
                  className="text-xs text-indigo-600 hover:underline flex items-center gap-1 font-medium cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Use Standard Test Dataset</span>
                </button>

                <button
                  onClick={downloadStandardTemplate}
                  className="text-xs text-slate-600 hover:text-slate-900 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Download Blank Template</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
