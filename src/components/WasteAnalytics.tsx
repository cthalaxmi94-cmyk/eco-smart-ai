import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { BarChart3, Camera, Filter } from 'lucide-react';
import { AppSettings, NavPage, WasteRecord } from '../types';

interface WasteAnalyticsProps {
  records: WasteRecord[];
  settings: AppSettings;
  primaryColor: string;
  onNavigate: (page: NavPage) => void;
}

export const WasteAnalytics: React.FC<WasteAnalyticsProps> = ({
  records,
  settings,
  primaryColor,
  onNavigate,
}) => {
  const [dateRange, setDateRange] = useState<'all' | 'today' | '7d' | '30d' | 'custom'>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const filteredRecords = useMemo(() => {
    const now = new Date();
    return records.filter((r) => {
      if (categoryFilter !== 'All' && r.category !== categoryFilter) {
        return false;
      }
      if (dateRange === 'all') return true;
      const created = new Date(r.createdAt);
      if (dateRange === 'today') {
        return created.toDateString() === now.toDateString();
      }
      if (dateRange === 'custom') {
        if (startDate) {
          const s = new Date(`${startDate}T00:00:00`);
          if (created.getTime() < s.getTime()) return false;
        }
        if (endDate) {
          const e = new Date(`${endDate}T23:59:59.999`);
          if (created.getTime() > e.getTime()) return false;
        }
        return true;
      }
      const days = dateRange === '7d' ? 7 : 30;
      const cutoff = new Date(now);
      cutoff.setDate(now.getDate() - days);
      return created.getTime() >= cutoff.getTime();
    });
  }, [records, dateRange, startDate, endDate, categoryFilter]);

  const summary = useMemo(() => {
    const now = new Date();
    const todayCount = records.filter((r) => new Date(r.createdAt).toDateString() === now.toDateString()).length;

    const weekAgo = new Date(now);
    weekAgo.setDate(now.getDate() - 7);
    const weeklyCount = records.filter((r) => new Date(r.createdAt).getTime() >= weekAgo.getTime()).length;

    const monthAgo = new Date(now);
    monthAgo.setDate(now.getDate() - 30);
    const monthlyCount = records.filter((r) => new Date(r.createdAt).getTime() >= monthAgo.getTime()).length;

    const totalFiltered = filteredRecords.length;
    const recyclableCount = filteredRecords.filter((r) => r.recyclable).length;
    const nonRecyclableCount = totalFiltered - recyclableCount;
    const reusableCount = filteredRecords.filter((r) => r.reusable).length;
    const specialCount = filteredRecords.filter((r) => r.specialDisposalRequired).length;

    return {
      todayCount,
      weeklyCount,
      monthlyCount,
      totalFiltered,
      recyclableCount,
      nonRecyclableCount,
      reusableCount,
      specialCount,
    };
  }, [records, filteredRecords]);

  const categoryChartData = useMemo(() => {
    const map = new Map<string, { category: string; count: number; recyclable: number }>();
    for (const r of filteredRecords) {
      const existing = map.get(r.category) ?? { category: r.category, count: 0, recyclable: 0 };
      existing.count += 1;
      if (r.recyclable) existing.recyclable += 1;
      map.set(r.category, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [filteredRecords]);

  const recyclableComparison = useMemo(() => {
    return [
      { name: 'Recyclable', value: summary.recyclableCount },
      { name: 'Non-Recyclable', value: summary.nonRecyclableCount },
    ].filter((d) => d.value > 0);
  }, [summary]);

  const trendData = useMemo(() => {
    const buckets = new Map<string, { date: string; total: number; recyclable: number }>();
    const sorted = [...filteredRecords].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    for (const r of sorted) {
      const dayKey = new Date(r.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      const entry = buckets.get(dayKey) ?? { date: dayKey, total: 0, recyclable: 0 };
      entry.total += 1;
      if (r.recyclable) entry.recyclable += 1;
      buckets.set(dayKey, entry);
    }
    return Array.from(buckets.values());
  }, [filteredRecords]);

  // Evidence-backed insights computed strictly from stored records
  const insights = useMemo(() => {
    if (filteredRecords.length === 0) return [];
    const list: string[] = [];
    const recyclablePct = Math.round((summary.recyclableCount / filteredRecords.length) * 100);
    const reusablePct = Math.round((summary.reusableCount / filteredRecords.length) * 100);

    list.push(
      `Out of ${filteredRecords.length} filtered waste ${filteredRecords.length === 1 ? 'record' : 'records'}, ${summary.recyclableCount} (${recyclablePct}%) are classified as recyclable and ${summary.reusableCount} (${reusablePct}%) have reuse potential.`
    );

    if (categoryChartData.length > 0) {
      const top = categoryChartData[0];
      list.push(
        `Most frequent waste category in this view is ${top.category} with ${top.count} ${top.count === 1 ? 'item' : 'items'} (${Math.round((top.count / filteredRecords.length) * 100)}% of filtered items).`
      );
    }

    if (summary.specialCount > 0) {
      list.push(
        `${summary.specialCount} ${summary.specialCount === 1 ? 'item requires' : 'items require'} special disposal (such as e-waste or hazardous household waste) and must be kept out of curbside bins.`
      );
    }

    return list;
  }, [filteredRecords, summary, categoryChartData]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Waste Analytics &amp; Insights</h1>
          <p className="mt-1 text-sm text-slate-600">
            Daily, weekly, and monthly tracking calculated strictly from your stored waste records.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Filter className="w-3.5 h-3.5" />
            <span>Range:</span>
          </div>
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'all', label: 'All Time' },
                { id: 'today', label: 'Daily' },
                { id: '7d', label: 'Weekly' },
                { id: '30d', label: 'Monthly' },
                { id: 'custom', label: 'Custom' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setDateRange(opt.id)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  dateRange === opt.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {dateRange === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                aria-label="Start date"
                className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                aria-label="End date"
                className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
              />
            </div>
          )}

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter analytics by category"
            className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          >
            <option value="All">All Categories</option>
            {settings.categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Period KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Today (Daily)</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">{summary.todayCount}</p>
          <p className="mt-1 text-xs text-slate-500">Items analyzed today</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Past 7 Days (Weekly)</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">{summary.weeklyCount}</p>
          <p className="mt-1 text-xs text-slate-500">Items analyzed this week</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Past 30 Days (Monthly)</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">{summary.monthlyCount}</p>
          <p className="mt-1 text-xs text-slate-500">Items analyzed this month</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Filtered Recyclability</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {summary.totalFiltered > 0 ? `${Math.round((summary.recyclableCount / summary.totalFiltered) * 100)}%` : '0%'}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {summary.recyclableCount} of {summary.totalFiltered} items
          </p>
        </div>
      </div>

      {filteredRecords.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
          <BarChart3 className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-900">No Matching Analytics Data</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            No saved records match your current date range and category filters. Analyze a waste item or adjust filters to view charts.
          </p>
          <button
            onClick={() => onNavigate('identify')}
            style={{ backgroundColor: primaryColor }}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-lg cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            Identify Waste
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Category-wise Analysis */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-base font-semibold text-slate-900 mb-1">Category-Wise Waste Breakdown</h2>
              <p className="text-xs text-slate-500 mb-4">Total items vs. recyclable items per category</p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData} margin={{ top: 8, right: 12, left: -16, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="category"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      axisLine={false}
                      tickLine={false}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="count" name="Total Items" fill={primaryColor} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="recyclable" name="Recyclable" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recyclable vs Non-Recyclable Comparison */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-base font-semibold text-slate-900 mb-1">Recyclable vs. Non-Recyclable</h2>
              <p className="text-xs text-slate-500 mb-4">Share of filtered waste items</p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={recyclableComparison}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                    >
                      <Cell fill="#15803d" />
                      <Cell fill="#94a3b8" />
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Trend Over Time */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-base font-semibold text-slate-900 mb-1">Waste Analysis Trend</h2>
            <p className="text-xs text-slate-500 mb-4">Daily chronological volume across filtered records</p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line type="monotone" dataKey="total" name="Total Analysed" stroke={primaryColor} strokeWidth={2.2} dot={{ r: 3.5 }} />
                  <Line type="monotone" dataKey="recyclable" name="Recyclable" stroke="#22c55e" strokeWidth={2.2} dot={{ r: 3.5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Calculated Sustainability Insights */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">Calculated Sustainability Insights</h2>
            <ul className="space-y-2 text-sm text-slate-700 list-disc list-inside">
              {insights.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
};
