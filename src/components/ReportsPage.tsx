import React, { useMemo, useState } from 'react';
import { Download, Printer, FileText, Camera, Mail } from 'lucide-react';
import { buildSummaryReportEmailDraft, EmailDraft } from '../services/emailReport';
import { exportRecordsToCsv } from '../services/storage';
import { AppSettings, NavPage, WasteRecord } from '../types';
import { EmailReportModal } from './EmailReportModal';

interface ReportsPageProps {
  records: WasteRecord[];
  settings: AppSettings;
  primaryColor: string;
  onNavigate: (page: NavPage) => void;
  onDemoStepAdvance?: (step: number) => void;
}

type ReportType = 'summary' | 'category' | 'monthly' | 'recycling' | 'insights';

export const ReportsPage: React.FC<ReportsPageProps> = ({
  records,
  settings,
  primaryColor,
  onNavigate,
  onDemoStepAdvance,
}) => {
  const [reportType, setReportType] = useState<ReportType>('summary');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'user' | 'sample'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | '7d' | '30d'>('all');
  const [emailDraft, setEmailDraft] = useState<EmailDraft | null>(null);

  const scopedRecords = useMemo(() => {
    const now = new Date();
    return records.filter((r) => {
      if (sourceFilter === 'user' && r.isSample) return false;
      if (sourceFilter === 'sample' && !r.isSample) return false;
      if (dateFilter !== 'all') {
        const days = dateFilter === '7d' ? 7 : 30;
        const cutoff = new Date(now);
        cutoff.setDate(now.getDate() - days);
        if (new Date(r.createdAt).getTime() < cutoff.getTime()) return false;
      }
      return true;
    });
  }, [records, sourceFilter, dateFilter]);

  const stats = useMemo(() => {
    const total = scopedRecords.length;
    const recyclable = scopedRecords.filter((r) => r.recyclable).length;
    const reusable = scopedRecords.filter((r) => r.reusable).length;
    const special = scopedRecords.filter((r) => r.specialDisposalRequired).length;
    const userRecords = scopedRecords.filter((r) => !r.isSample).length;
    const sampleRecords = scopedRecords.filter((r) => r.isSample).length;

    const byCategory = new Map<string, { total: number; recyclable: number; reusable: number; special: number }>();
    const byMonth = new Map<string, { total: number; recyclable: number; reusable: number }>();

    for (const r of scopedRecords) {
      const cat = byCategory.get(r.category) ?? { total: 0, recyclable: 0, reusable: 0, special: 0 };
      cat.total += 1;
      if (r.recyclable) cat.recyclable += 1;
      if (r.reusable) cat.reusable += 1;
      if (r.specialDisposalRequired) cat.special += 1;
      byCategory.set(r.category, cat);

      const monthKey = new Date(r.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long' });
      const mon = byMonth.get(monthKey) ?? { total: 0, recyclable: 0, reusable: 0 };
      mon.total += 1;
      if (r.recyclable) mon.recyclable += 1;
      if (r.reusable) mon.reusable += 1;
      byMonth.set(monthKey, mon);
    }

    return {
      total,
      recyclable,
      reusable,
      special,
      userRecords,
      sampleRecords,
      categoryRows: Array.from(byCategory.entries()).map(([category, v]) => ({ category, ...v })),
      monthRows: Array.from(byMonth.entries()).map(([month, v]) => ({ month, ...v })),
    };
  }, [scopedRecords]);

  const reportTitle = useMemo(() => {
    switch (reportType) {
      case 'summary':
        return 'Waste Analysis Summary Report';
      case 'category':
        return 'Category-Wise Waste Distribution Report';
      case 'monthly':
        return 'Monthly Waste Activity Report';
      case 'recycling':
        return 'Recycling & Reuse Recovery Summary';
      case 'insights':
        return 'Sustainability Insights & Guidance Report';
    }
  }, [reportType]);

  const handleOpenEmailModal = () => {
    if (scopedRecords.length === 0) return;
    onDemoStepAdvance?.(9);
    setEmailDraft(
      buildSummaryReportEmailDraft({
        appName: settings.appName,
        reportTitle,
        reportType,
        dateFilter,
        sourceFilter,
        localGuidelines: settings.localGuidelines,
        stats,
        scopedRecords,
      })
    );
  };

  const handlePrint = () => {
    onDemoStepAdvance?.(9);
    window.print();
  };

  const handleCsvExport = () => {
    onDemoStepAdvance?.(9);
    exportRecordsToCsv(scopedRecords, `ecosmart-${reportType}-report.csv`);
  };

  return (
    <div className="space-y-6">
      <div className="no-print bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sustainability &amp; Waste Reports</h1>
          <p className="mt-1 text-sm text-slate-600">
            Generate print-ready or CSV reports directly from your actual saved waste records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as 'all' | '7d' | '30d')}
            aria-label="Filter report timeframe"
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            <option value="all">All Time</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as 'all' | 'user' | 'sample')}
            aria-label="Filter report record source"
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            <option value="all">All Records</option>
            <option value="user">User Analysis Only</option>
            <option value="sample">Sample Data Only</option>
          </select>
          <button
            type="button"
            onClick={handleCsvExport}
            disabled={scopedRecords.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleOpenEmailModal}
            disabled={scopedRecords.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Mail className="w-4 h-4" />
            Email Report
          </button>
          <button
            type="button"
            onClick={handlePrint}
            disabled={scopedRecords.length === 0}
            style={{ backgroundColor: scopedRecords.length === 0 ? undefined : primaryColor }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-lg disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Report
          </button>
        </div>
      </div>

      {/* Report Type Selector */}
      <div className="no-print flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl">
        {(
          [
            { id: 'summary', label: 'Waste Analysis Summary' },
            { id: 'category', label: 'Category-Wise Report' },
            { id: 'monthly', label: 'Monthly Waste Report' },
            { id: 'recycling', label: 'Recycling Summary' },
            { id: 'insights', label: 'Sustainability Insights Report' },
          ] as const
        ).map((tab) => (
          <button
            type="button"
            key={tab.id}
            onClick={() => setReportType(tab.id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              reportType === tab.id ? 'bg-emerald-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {scopedRecords.length === 0 ? (
        <div className="no-print bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
          <FileText className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-900">No Records Available for Reporting</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Reports strictly reflect actual saved records. Identify a waste item or load sample records on the Home Dashboard to generate reports.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('identify')}
            style={{ backgroundColor: primaryColor }}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-lg cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            Identify Waste
          </button>
        </div>
      ) : (
        <div className="print-container bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          {/* Report Masthead */}
          <div className="print-avoid-break border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-emerald-800">{settings.appName} Official Report</p>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                {reportType === 'summary' && 'Waste Analysis Summary Report'}
                {reportType === 'category' && 'Category-Wise Waste Distribution Report'}
                {reportType === 'monthly' && 'Monthly Waste Activity Report'}
                {reportType === 'recycling' && 'Recycling & Reuse Recovery Summary'}
                {reportType === 'insights' && 'Sustainability Insights & Guidance Report'}
              </h2>
            </div>
            <div className="text-xs text-slate-500 tabular-nums sm:text-right">
              <p>Generated: {new Date().toLocaleString()}</p>
              <p>
                Scope: {dateFilter === 'all' ? 'All Time' : dateFilter === '7d' ? 'Last 7 Days' : 'Last 30 Days'} ·{' '}
                {sourceFilter === 'all' ? 'All Sources' : sourceFilter === 'user' ? 'User Only' : 'Sample Only'}
              </p>
              <p>Records Included: {stats.total} ({stats.userRecords} User · {stats.sampleRecords} Sample)</p>
            </div>
          </div>

          {/* Core Summary KPIs */}
          <div className="print-avoid-break grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <p className="text-xs text-slate-500">Total Items</p>
              <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">{stats.total}</p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <p className="text-xs text-slate-500">Recyclable</p>
              <p className="mt-1 text-xl font-bold text-emerald-800 tabular-nums">
                {stats.recyclable} ({Math.round((stats.recyclable / stats.total) * 100)}%)
              </p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <p className="text-xs text-slate-500">Reusable</p>
              <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                {stats.reusable} ({Math.round((stats.reusable / stats.total) * 100)}%)
              </p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <p className="text-xs text-slate-500">Special Disposal</p>
              <p className="mt-1 text-xl font-bold text-amber-800 tabular-nums">{stats.special}</p>
            </div>
          </div>

          {/* Report Body by Type */}
          {(reportType === 'summary' || reportType === 'recycling') && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Item</th>
                    <th className="py-2.5 pr-4">Category</th>
                    <th className="py-2.5 pr-4">Bin / Method</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {scopedRecords.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-slate-900">{r.itemName}</td>
                      <td className="py-2.5 pr-4 text-slate-700">{r.category}</td>
                      <td className="py-2.5 pr-4 text-xs text-slate-600">{r.binCategory}</td>
                      <td className="py-2.5 text-xs text-slate-600 whitespace-nowrap">
                        {r.recyclable ? 'Recyclable' : 'Non-recyclable'} · {r.isSample ? 'Sample' : 'User'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {reportType === 'category' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 pr-4">Waste Category</th>
                    <th className="py-2.5 pr-4 text-right">Total Items</th>
                    <th className="py-2.5 pr-4 text-right">Recyclable</th>
                    <th className="py-2.5 pr-4 text-right">Reusable</th>
                    <th className="py-2.5 text-right">Special Disposal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.categoryRows.map((row) => (
                    <tr key={row.category}>
                      <td className="py-2.5 pr-4 font-medium text-slate-900">{row.category}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums">{row.total}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums">{row.recyclable}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums">{row.reusable}</td>
                      <td className="py-2.5 text-right tabular-nums">{row.special}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {reportType === 'monthly' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 pr-4">Month</th>
                    <th className="py-2.5 pr-4 text-right">Total Analysed</th>
                    <th className="py-2.5 pr-4 text-right">Recyclable</th>
                    <th className="py-2.5 text-right">Reusable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.monthRows.map((row) => (
                    <tr key={row.month}>
                      <td className="py-2.5 pr-4 font-medium text-slate-900">{row.month}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums">{row.total}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums">{row.recyclable}</td>
                      <td className="py-2.5 text-right tabular-nums">{row.reusable}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {reportType === 'insights' && (
            <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
              <p>
                Based strictly on {stats.total} logged waste {stats.total === 1 ? 'record' : 'records'},{' '}
                <span className="font-semibold text-slate-900">
                  {Math.round((stats.recyclable / stats.total) * 100)}%
                </span>{' '}
                of items are recyclable and{' '}
                <span className="font-semibold text-slate-900">
                  {Math.round((stats.reusable / stats.total) * 100)}%
                </span>{' '}
                are eligible for direct household reuse before recycling.
              </p>
              {stats.special > 0 && (
                <p>
                  Special handling alert: {stats.special} recorded {stats.special === 1 ? 'item requires' : 'items require'} certified drop-off facilities (such as e-waste or hazardous household materials) rather than curbside bins.
                </p>
              )}
              <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-lg text-xs text-emerald-950">
                <p className="font-semibold mb-1">Configured Local Disposal Note</p>
                <p>{settings.localGuidelines}</p>
              </div>
            </div>
          )}
        </div>
      )}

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
