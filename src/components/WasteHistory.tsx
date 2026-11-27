import React, { useMemo, useState } from 'react';
import {
  Search,
  Download,
  Eye,
  Pencil,
  Trash2,
  X,
  Check,
  CheckCircle2,
  Database,
  Camera,
  Plus,
  Printer,
  QrCode,
  Share2,
  Copy,
  Mail,
} from 'lucide-react';
import { buildWasteRecordEmailDraft, EmailDraft } from '../services/emailReport';
import { encodeWasteRecordToShareUrl } from '../services/shareRecord';
import { exportRecordsToCsv } from '../services/storage';
import { AppSettings, NavPage, WasteRecord } from '../types';
import { EmailReportModal } from './EmailReportModal';
import { WasteRecordQrModal } from './WasteRecordQrModal';

interface WasteHistoryProps {
  records: WasteRecord[];
  settings: AppSettings;
  primaryColor: string;
  onCreateRecord: (record: WasteRecord) => void;
  onUpdateRecord: (updated: WasteRecord) => void;
  onDeleteRecord: (id: string) => void;
  onNavigate: (page: NavPage) => void;
  onPreviewSharedRecord?: (record: WasteRecord) => void;
}

export const WasteHistory: React.FC<WasteHistoryProps> = ({
  records,
  settings,
  primaryColor,
  onCreateRecord,
  onUpdateRecord,
  onDeleteRecord,
  onNavigate,
  onPreviewSharedRecord,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'user' | 'sample'>('all');

  const [viewingRecord, setViewingRecord] = useState<WasteRecord | null>(null);
  const [qrRecord, setQrRecord] = useState<WasteRecord | null>(null);
  const [emailDraft, setEmailDraft] = useState<EmailDraft | null>(null);
  const [editingRecord, setEditingRecord] = useState<WasteRecord | null>(null);
  const [confirmDeleteRecord, setConfirmDeleteRecord] = useState<WasteRecord | null>(null);
  const [creatingOpen, setCreatingOpen] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newCategory, setNewCategory] = useState(settings.categories[0] ?? 'Plastic');
  const [newMaterialType, setNewMaterialType] = useState('');
  const [newDisposalMethod, setNewDisposalMethod] = useState('');
  const [newRecyclable, setNewRecyclable] = useState(true);
  const [newReusable, setNewReusable] = useState(false);
  const [newSpecialDisposal, setNewSpecialDisposal] = useState(false);
  const [newNotes, setNewNotes] = useState('');
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [copiedRecordId, setCopiedRecordId] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<{
    record: WasteRecord;
    url: string;
    copied: boolean;
  } | null>(null);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records
      .filter((r) => {
        if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
        if (sourceFilter === 'user' && r.isSample) return false;
        if (sourceFilter === 'sample' && !r.isSample) return false;
        if (!q) return true;
        return (
          r.itemName.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q) ||
          r.materialType.toLowerCase().includes(q) ||
          r.recommendedDisposalMethod.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [records, searchQuery, categoryFilter, sourceFilter]);

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord) return;
    onUpdateRecord(editingRecord);
    setEditingRecord(null);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    const cfg = settings.disposalConfigs.find((c) => c.category === newCategory);
    const created: WasteRecord = {
      id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      itemName: newItemName.trim(),
      category: newCategory,
      materialType: newMaterialType.trim() || newCategory,
      description: 'Manually logged waste record.',
      confidenceLevel: 'Manual Entry',
      recyclable: newRecyclable,
      reusable: newReusable,
      specialDisposalRequired: newSpecialDisposal,
      recommendedDisposalMethod:
        newDisposalMethod.trim() || cfg?.recommendedMethod || 'Follow local waste guidelines.',
      binCategory: cfg?.binCategory || 'Verify Local Bin',
      disposalSteps: cfg ? [cfg.instructions] : ['Verify local bin placement.'],
      recyclingInstructions: cfg?.instructions || '',
      safetyPrecautions: cfg?.safetyNote || 'Handle safely.',
      localConsiderations: settings.localGuidelines,
      reuseIdeas: [],
      preparationBeforeRecycling: 'Empty and clean before disposal.',
      environmentalBenefits: 'Proper sorting prevents recycling contamination.',
      additionalItems: [],
      isSample: false,
      notes: newNotes.trim() || undefined,
    };
    onCreateRecord(created);
    setNewItemName('');
    setNewMaterialType('');
    setNewDisposalMethod('');
    setNewNotes('');
    setCreatingOpen(false);
  };

  const handleExportCsv = (targetRecords: WasteRecord[], label: 'filtered' | 'all') => {
    if (targetRecords.length === 0) return;
    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename =
      label === 'filtered' && targetRecords.length !== records.length
        ? `ecosmart-waste-history-filtered-${dateStamp}.csv`
        : `ecosmart-waste-history-${dateStamp}.csv`;
    const exportedCount = exportRecordsToCsv(targetRecords, filename);
    setExportNotice(
      `Exported ${exportedCount} ${exportedCount === 1 ? 'record' : 'records'} to ${filename}.`
    );
    window.setTimeout(() => setExportNotice(null), 5000);
  };

  const isFiltered = filteredRecords.length !== records.length;

  const historyMetrics = useMemo(() => {
    const total = filteredRecords.length;
    const recyclable = filteredRecords.filter((r) => r.recyclable).length;
    const reusable = filteredRecords.filter((r) => r.reusable).length;
    const special = filteredRecords.filter((r) => r.specialDisposalRequired).length;
    const userCount = filteredRecords.filter((r) => !r.isSample).length;
    const sampleCount = filteredRecords.filter((r) => r.isSample).length;
    return {
      total,
      recyclable,
      reusable,
      special,
      userCount,
      sampleCount,
      recyclablePct: total > 0 ? Math.round((recyclable / total) * 100) : 0,
      reusablePct: total > 0 ? Math.round((reusable / total) * 100) : 0,
    };
  }, [filteredRecords]);

  const handlePrint = () => {
    if (filteredRecords.length === 0) return;
    window.print();
  };

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'absolute';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  };

  const handleShareRecord = async (record: WasteRecord) => {
    const shareUrl = encodeWasteRecordToShareUrl(record);
    const copied = await copyTextToClipboard(shareUrl);
    setShareFeedback({ record, url: shareUrl, copied });
    if (copied) {
      setCopiedRecordId(record.id);
      window.setTimeout(() => {
        setCopiedRecordId((prev) => (prev === record.id ? null : prev));
      }, 2500);
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Waste Analysis History</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, search, inspect, edit, delete, and export your saved waste identification records.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCreatingOpen(true)}
            style={{ backgroundColor: primaryColor }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white rounded-lg hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Manual Record
          </button>
          <button
            type="button"
            onClick={() => handleExportCsv(filteredRecords, isFiltered ? 'filtered' : 'all')}
            disabled={filteredRecords.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {isFiltered ? `Export Filtered CSV (${filteredRecords.length})` : `Export to CSV (${filteredRecords.length})`}
          </button>
          {isFiltered && records.length > 0 && (
            <button
              type="button"
              onClick={() => handleExportCsv(records, 'all')}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export All ({records.length})
            </button>
          )}
          <button
            type="button"
            onClick={handlePrint}
            disabled={filteredRecords.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
        </div>
      </div>

      {exportNotice && (
        <div className="no-print bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-sm text-emerald-950 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />
            <span>{exportNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setExportNotice(null)}
            className="p-1 text-emerald-800 hover:text-emerald-950 rounded cursor-pointer"
            aria-label="Dismiss export confirmation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {shareFeedback && (
        <div className="no-print bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-emerald-950">
              <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />
              <span>
                {shareFeedback.copied
                  ? `Shareable link copied for "${shareFeedback.record.itemName}".`
                  : `Shareable link generated for "${shareFeedback.record.itemName}".`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShareFeedback(null)}
              className="p-1 text-emerald-800 hover:text-emerald-950 rounded cursor-pointer"
              aria-label="Dismiss share link banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareFeedback.url}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Generated shareable link"
              className="flex-1 px-3 py-1.5 text-xs font-mono text-slate-700 bg-white border border-emerald-200 rounded-lg truncate"
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleShareRecord(shareFeedback.record)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-900 bg-white border border-emerald-200 rounded-lg hover:bg-emerald-100 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                {shareFeedback.copied ? 'Copy Again' : 'Copy Link'}
              </button>
              {onPreviewSharedRecord && (
                <button
                  type="button"
                  onClick={() => onPreviewSharedRecord(shareFeedback.record)}
                  style={{ backgroundColor: primaryColor }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white rounded-lg hover:opacity-95 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Preview Link
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by item name, material, category, or disposal method..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter history by category"
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700"
        >
          <option value="All">All Categories</option>
          {settings.categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg shrink-0">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'user', label: 'User' },
              { id: 'sample', label: 'Sample' },
            ] as const
          ).map((tab) => (
            <button
              type="button"
              key={tab.id}
              onClick={() => setSourceFilter(tab.id)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sourceFilter === tab.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Records Table */}
      {filteredRecords.length === 0 ? (
        <div className="no-print bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
          <Database className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-900">No Waste Records Found</h2>
          <p className="mt-1 text-sm text-slate-600">
            {records.length === 0
              ? 'Analyze a waste image to create your first saved record.'
              : 'Try clearing your search or category filter.'}
          </p>
          {records.length === 0 && (
            <button
              type="button"
              onClick={() => onNavigate('identify')}
              style={{ backgroundColor: primaryColor }}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-lg cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              Identify Waste
            </button>
          )}
        </div>
      ) : (
        <div className="print-container bg-white border border-slate-200 rounded-xl overflow-hidden print:space-y-6">
          {/* Print-only Sustainability Metrics Masthead */}
          <div className="hidden print:block space-y-5 pb-4 border-b border-slate-200">
            <div className="print-avoid-break flex items-end justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-semibold text-emerald-800">{settings.appName} Sustainability Document</p>
                <h2 className="text-xl font-bold text-slate-900 mt-0.5">Waste History &amp; Sustainability Metrics</h2>
              </div>
              <div className="text-xs text-slate-500 tabular-nums text-right">
                <p>Generated: {new Date().toLocaleString()}</p>
                <p>
                  Filter: {categoryFilter} ·{' '}
                  {sourceFilter === 'all' ? 'All Sources' : sourceFilter === 'user' ? 'User Only' : 'Sample Only'}
                  {searchQuery.trim() ? ` · "${searchQuery.trim()}"` : ''}
                </p>
                <p>
                  Records Included: {historyMetrics.total} ({historyMetrics.userCount} User · {historyMetrics.sampleCount} Sample)
                </p>
              </div>
            </div>

            <div className="print-avoid-break grid grid-cols-4 gap-3">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <p className="text-xs text-slate-500">Total Logged Items</p>
                <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">{historyMetrics.total}</p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <p className="text-xs text-slate-500">Recyclable</p>
                <p className="mt-1 text-lg font-bold text-emerald-800 tabular-nums">
                  {historyMetrics.recyclable} ({historyMetrics.recyclablePct}%)
                </p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <p className="text-xs text-slate-500">Reusable</p>
                <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                  {historyMetrics.reusable} ({historyMetrics.reusablePct}%)
                </p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <p className="text-xs text-slate-500">Special Disposal</p>
                <p className="mt-1 text-lg font-bold text-amber-800 tabular-nums">{historyMetrics.special}</p>
              </div>
            </div>
          </div>

          {/* Mobile Result Cards */}
          <div className="no-print md:hidden divide-y divide-slate-100">
            {filteredRecords.map((record) => (
              <div key={record.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 text-sm truncate">{record.itemName}</p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">{record.materialType}</p>
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums shrink-0">
                    {new Date(record.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                  <span className="font-medium text-slate-800">{record.category}</span>
                  <span>·</span>
                  <span>{record.recyclable ? 'Recyclable' : 'Non-recyclable'}</span>
                  <span>·</span>
                  <span className={record.isSample ? 'text-amber-700 font-medium' : 'text-emerald-800 font-medium'}>
                    {record.isSample ? 'Sample Data' : 'User Analysis'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setViewingRecord(record)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleShareRecord(record)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-md cursor-pointer"
                  >
                    {copiedRecordId === record.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                    ) : (
                      <Share2 className="w-3.5 h-3.5" />
                    )}
                    {copiedRecordId === record.id ? 'Copied' : 'Share'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrRecord(record)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmailDraft(buildWasteRecordEmailDraft(record, settings.appName))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Email
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingRecord({ ...record })}
                    aria-label={`Edit ${record.itemName}`}
                    className="p-1.5 text-slate-600 hover:text-emerald-800 hover:bg-emerald-50 rounded-md cursor-pointer ml-auto"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteRecord(record)}
                    aria-label={`Delete ${record.itemName}`}
                    className="p-1.5 text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop & Print Table */}
          <div className="hidden md:block print:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Item Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 hidden print:table-cell">Recommended Bin</th>
                  <th className="py-3 px-4">Recyclable / Reusable</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="no-print py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRecords.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(record.createdAt).toLocaleString([], {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{record.itemName}</p>
                      <p className="text-xs text-slate-500 truncate max-w-xs">{record.materialType}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{record.category}</td>
                    <td className="py-3 px-4 text-xs text-slate-600 hidden print:table-cell">
                      {record.binCategory}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {record.recyclable ? 'Recyclable' : 'Non-recyclable'} · {record.reusable ? 'Reusable' : 'Single-use'}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <span className={record.isSample ? 'text-amber-700 font-medium' : 'text-emerald-800 font-medium'}>
                        {record.isSample ? 'Sample Data' : 'User Analysis'}
                      </span>
                    </td>
                    <td className="no-print py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void handleShareRecord(record)}
                          title="Share analysis link"
                          aria-label={`Share ${record.itemName}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-md cursor-pointer mr-1"
                        >
                          {copiedRecordId === record.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Share2 className="w-3.5 h-3.5" />
                          )}
                          {copiedRecordId === record.id ? 'Copied' : 'Share'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewingRecord(record)}
                          title="View Details"
                          aria-label={`View details for ${record.itemName}`}
                          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setQrRecord(record)}
                          title="Generate QR Code"
                          aria-label={`Generate QR code for ${record.itemName}`}
                          className="p-1.5 text-slate-600 hover:text-emerald-800 hover:bg-emerald-50 rounded-md cursor-pointer"
                        >
                          <QrCode className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEmailDraft(buildWasteRecordEmailDraft(record, settings.appName))
                          }
                          title="Email Analysis Report"
                          aria-label={`Email ${record.itemName} analysis report`}
                          className="p-1.5 text-slate-600 hover:text-emerald-800 hover:bg-emerald-50 rounded-md inline-flex items-center justify-center cursor-pointer"
                        >
                          <Mail className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingRecord({ ...record })}
                          title="Edit Record"
                          aria-label={`Edit ${record.itemName}`}
                          className="p-1.5 text-slate-600 hover:text-emerald-800 hover:bg-emerald-50 rounded-md cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteRecord(record)}
                          title="Delete Record"
                          aria-label={`Delete ${record.itemName}`}
                          className="p-1.5 text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewingRecord && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs text-slate-500 tabular-nums">
                  ID: {viewingRecord.id} · {new Date(viewingRecord.createdAt).toLocaleString()}
                </p>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">{viewingRecord.itemName}</h2>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleShareRecord(viewingRecord)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 cursor-pointer"
                >
                  {copiedRecordId === viewingRecord.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                  {copiedRecordId === viewingRecord.id ? 'Link Copied' : 'Share'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingRecord;
                    setViewingRecord(null);
                    setQrRecord(target);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  QR
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingRecord;
                    setViewingRecord(null);
                    setEmailDraft(buildWasteRecordEmailDraft(target, settings.appName));
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Email
                </button>
                <button
                  type="button"
                  onClick={() => setViewingRecord(null)}
                  className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {viewingRecord.imagePreview && (
              <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-50 max-h-60 flex items-center justify-center">
                <img
                  src={viewingRecord.imagePreview}
                  alt={viewingRecord.itemName}
                  referrerPolicy="no-referrer"
                  className="max-h-60 object-contain"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-500">Category</p>
                <p className="font-medium text-slate-900">{viewingRecord.category}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Material Type</p>
                <p className="font-medium text-slate-900">{viewingRecord.materialType}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Recommended Bin</p>
                <p className="font-medium text-slate-900">{viewingRecord.binCategory}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Confidence</p>
                <p className="font-medium text-slate-900">{viewingRecord.confidenceLevel}</p>
              </div>
            </div>

            <div className="text-sm space-y-2 pt-2 border-t border-slate-100">
              <p className="font-semibold text-slate-800">Recommended Disposal Method</p>
              <p className="text-slate-600">{viewingRecord.recommendedDisposalMethod}</p>
              <p className="font-semibold text-slate-800 pt-1">Safety Precautions</p>
              <p className="text-slate-600">{viewingRecord.safetyPrecautions}</p>
              {viewingRecord.reuseIdeas.length > 0 && (
                <>
                  <p className="font-semibold text-slate-800 pt-1">Reuse Ideas</p>
                  <ul className="list-disc list-inside text-slate-600 space-y-1">
                    {viewingRecord.reuseIdeas.map((idea, idx) => (
                      <li key={idx}>{idea}</li>
                    ))}
                  </ul>
                </>
              )}
              {viewingRecord.notes && (
                <p className="text-xs text-slate-500 pt-2">Notes: {viewingRecord.notes}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingRecord && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Edit Waste Record</h2>
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Waste Item Name</label>
                <input
                  type="text"
                  required
                  value={editingRecord.itemName}
                  onChange={(e) => setEditingRecord({ ...editingRecord, itemName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={editingRecord.category}
                    onChange={(e) => setEditingRecord({ ...editingRecord, category: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    {settings.categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Material Type</label>
                  <input
                    type="text"
                    required
                    value={editingRecord.materialType}
                    onChange={(e) => setEditingRecord({ ...editingRecord, materialType: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Recommended Disposal Method</label>
                <textarea
                  rows={2}
                  value={editingRecord.recommendedDisposalMethod}
                  onChange={(e) =>
                    setEditingRecord({ ...editingRecord, recommendedDisposalMethod: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingRecord.recyclable}
                    onChange={(e) => setEditingRecord({ ...editingRecord, recyclable: e.target.checked })}
                  />
                  <span>Recyclable</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingRecord.reusable}
                    onChange={(e) => setEditingRecord({ ...editingRecord, reusable: e.target.checked })}
                  />
                  <span>Reusable</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingRecord.specialDisposalRequired}
                    onChange={(e) =>
                      setEditingRecord({ ...editingRecord, specialDisposalRequired: e.target.checked })
                    }
                  />
                  <span>Special Disposal</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  value={editingRecord.notes ?? ''}
                  onChange={(e) => setEditingRecord({ ...editingRecord, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  placeholder="Optional verification or audit note"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{ backgroundColor: primaryColor }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white rounded-lg cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteRecord && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Confirm Record Deletion</h2>
            <p className="text-sm text-slate-600">
              Are you sure you want to permanently delete <span className="font-semibold text-slate-900">{confirmDeleteRecord.itemName}</span>? Dashboard metrics and reports will recalculate immediately.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmDeleteRecord(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onDeleteRecord(confirmDeleteRecord.id);
                  setConfirmDeleteRecord(null);
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Manual Record Modal */}
      {creatingOpen && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateSubmit}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Add Manual Waste Record</h2>
              <button
                type="button"
                onClick={() => setCreatingOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Waste Item Name</label>
                <input
                  type="text"
                  required
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder="e.g., Glass Olive Oil Bottle"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    {settings.categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Material Type</label>
                  <input
                    type="text"
                    value={newMaterialType}
                    onChange={(e) => setNewMaterialType(e.target.value)}
                    placeholder="e.g., Clear Soda-Lime Glass"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Disposal Method (Optional)</label>
                <input
                  type="text"
                  value={newDisposalMethod}
                  onChange={(e) => setNewDisposalMethod(e.target.value)}
                  placeholder="Defaults to category disposal rule if left blank"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newRecyclable}
                    onChange={(e) => setNewRecyclable(e.target.checked)}
                  />
                  <span>Recyclable</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newReusable}
                    onChange={(e) => setNewReusable(e.target.checked)}
                  />
                  <span>Reusable</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newSpecialDisposal}
                    onChange={(e) => setNewSpecialDisposal(e.target.checked)}
                  />
                  <span>Special Disposal</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Optional audit note"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setCreatingOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{ backgroundColor: primaryColor }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white rounded-lg cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Save Record
              </button>
            </div>
          </form>
        </div>
      )}

      {/* QR Code Share Modal */}
      {qrRecord && (
        <WasteRecordQrModal
          record={qrRecord}
          primaryColor={primaryColor}
          onClose={() => setQrRecord(null)}
          onPreviewShared={(rec) => {
            setQrRecord(null);
            if (onPreviewSharedRecord) {
              onPreviewSharedRecord(rec);
            } else {
              setViewingRecord(rec);
            }
          }}
        />
      )}

      {/* Email Report Modal */}
      {emailDraft && (
        <EmailReportModal
          draft={emailDraft}
          primaryColor={primaryColor}
          onClose={() => setEmailDraft(null)}
        />
      )}
    </div>
  );
};
