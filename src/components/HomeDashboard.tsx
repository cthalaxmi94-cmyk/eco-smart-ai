import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import {
  Camera,
  MessageSquare,
  FileText,
  Recycle,
  RefreshCw,
  Database,
  Trash2,
  ArrowRight,
  Leaf,
  Package,
  Target,
  CheckCircle2,
  Pencil,
  Bell,
  BellOff,
  Lightbulb,
  ShieldAlert,
  BarChart3,
  TrendingUp,
  Layers,
} from 'lucide-react';
import {
  BrowserNotificationPermission,
  formatTimeDisplay,
  getLocalDateKey,
  getNotificationPermission,
  requestNotificationPermission,
  sendDailyGoalNotification,
} from '../services/notifications';
import { AppSettings, NavPage, WasteRecord } from '../types';
import { VisualProgressRing } from './VisualProgressRing';
import { SustainabilityMilestones } from './SustainabilityMilestones';

interface HomeDashboardProps {
  records: WasteRecord[];
  settings: AppSettings;
  primaryColor: string;
  onNavigate: (page: NavPage) => void;
  onLoadSampleData: () => void;
  onClearSampleData: () => void;
  onUpdateDailyGoals: (dailyIdentifyGoal: number, dailyRecycleGoal: number) => void;
  onUpdateDailyReminder: (enabled: boolean, time: string) => void;
  onSelectRecord: (record: WasteRecord) => void;
}

const CHART_COLORS = [
  '#14532d',
  '#15803d',
  '#22c55e',
  '#0d9488',
  '#65a30d',
  '#ca8a04',
  '#0284c7',
  '#dc2626',
  '#64748b',
];

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  records,
  settings,
  primaryColor,
  onNavigate,
  onLoadSampleData,
  onClearSampleData,
  onUpdateDailyGoals,
  onUpdateDailyReminder,
  onSelectRecord,
}) => {
  const [sourceScope, setSourceScope] = useState<'all' | 'user' | 'sample'>('all');
  const [periodView, setPeriodView] = useState<'weekly' | 'monthly'>('weekly');
  const [isEditingGoals, setIsEditingGoals] = useState(false);
  const [draftIdentifyGoal, setDraftIdentifyGoal] = useState<number>(
    settings.dashboardPrefs.dailyIdentifyGoal || 5
  );
  const [draftRecycleGoal, setDraftRecycleGoal] = useState<number>(
    settings.dashboardPrefs.dailyRecycleGoal || 3
  );
  const [goalSavedMsg, setGoalSavedMsg] = useState(false);

  const [notificationPermission, setNotificationPermission] =
    useState<BrowserNotificationPermission>(() => getNotificationPermission());
  const [reminderTime, setReminderTime] = useState<string>(
    settings.dailyReminder?.time || '18:00'
  );
  const [reminderStatusMsg, setReminderStatusMsg] = useState<{
    type: 'info' | 'error';
    text: string;
  } | null>(null);

  React.useEffect(() => {
    setDraftIdentifyGoal(settings.dashboardPrefs.dailyIdentifyGoal || 5);
    setDraftRecycleGoal(settings.dashboardPrefs.dailyRecycleGoal || 3);
  }, [settings.dashboardPrefs.dailyIdentifyGoal, settings.dashboardPrefs.dailyRecycleGoal]);

  React.useEffect(() => {
    setReminderTime(settings.dailyReminder?.time || '18:00');
  }, [settings.dailyReminder?.time]);

  // Global counts across all saved records (for unambiguous sample vs. user visibility)
  const globalCounts = useMemo(() => {
    const total = records.length;
    const sampleCount = records.filter((r) => r.isSample).length;
    const userCount = total - sampleCount;
    return { total, userCount, sampleCount };
  }, [records]);

  // Records scoped to the selected source filter (All / User Only / Sample Only)
  const scopedRecords = useMemo(() => {
    if (sourceScope === 'user') return records.filter((r) => !r.isSample);
    if (sourceScope === 'sample') return records.filter((r) => r.isSample);
    return records;
  }, [records, sourceScope]);

  const stats = useMemo(() => {
    const total = scopedRecords.length;
    const userRecords = scopedRecords.filter((r) => !r.isSample);
    const sampleRecords = scopedRecords.filter((r) => r.isSample);

    const plastic = scopedRecords.filter((r) => r.category.toLowerCase() === 'plastic').length;
    const paper = scopedRecords.filter((r) => r.category.toLowerCase() === 'paper').length;
    const organic = scopedRecords.filter((r) => r.category.toLowerCase() === 'organic waste').length;
    const special = scopedRecords.filter((r) => r.specialDisposalRequired).length;

    const recyclable = scopedRecords.filter((r) => r.recyclable).length;
    const recyclableUser = userRecords.filter((r) => r.recyclable).length;
    const recyclableSample = sampleRecords.filter((r) => r.recyclable).length;

    const reusable = scopedRecords.filter((r) => r.reusable).length;
    const reusableUser = userRecords.filter((r) => r.reusable).length;
    const reusableSample = sampleRecords.filter((r) => r.reusable).length;

    const distinctCategories = new Set(
      scopedRecords.map((r) => r.category.trim()).filter(Boolean)
    ).size;

    const recyclableRate = total > 0 ? Math.round((recyclable / total) * 100) : 0;
    const reusableRate = total > 0 ? Math.round((reusable / total) * 100) : 0;

    return {
      total,
      userCount: userRecords.length,
      sampleCount: sampleRecords.length,
      plastic,
      paper,
      organic,
      special,
      recyclable,
      recyclableUser,
      recyclableSample,
      nonRecyclable: total - recyclable,
      recyclableRate,
      reusable,
      reusableUser,
      reusableSample,
      singleUse: total - reusable,
      reusableRate,
      distinctCategories,
    };
  }, [scopedRecords]);

  // #4 Waste Category Distribution Chart data
  const categoryDistribution = useMemo(() => {
    const counts = new Map<string, { value: number; user: number; sample: number }>();
    for (const r of scopedRecords) {
      const curr = counts.get(r.category) ?? { value: 0, user: 0, sample: 0 };
      curr.value += 1;
      if (r.isSample) curr.sample += 1;
      else curr.user += 1;
      counts.set(r.category, curr);
    }
    return Array.from(counts.entries())
      .map(([name, info]) => ({ name, ...info }))
      .sort((a, b) => b.value - a.value);
  }, [scopedRecords]);

  // #5 Daily Waste Identification Chart data (last 7 local calendar days)
  const dailyChartData = useMemo(() => {
    const now = new Date();
    const buckets: {
      dateKey: string;
      label: string;
      total: number;
      user: number;
      sample: number;
      recyclable: number;
      reusable: number;
    }[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dateKey = getLocalDateKey(d);
      const dayRecords = scopedRecords.filter(
        (r) => getLocalDateKey(new Date(r.createdAt)) === dateKey
      );
      const user = dayRecords.filter((r) => !r.isSample).length;
      const sample = dayRecords.filter((r) => r.isSample).length;

      buckets.push({
        dateKey,
        label:
          i === 0
            ? 'Today'
            : d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' }),
        total: dayRecords.length,
        user,
        sample,
        recyclable: dayRecords.filter((r) => r.recyclable).length,
        reusable: dayRecords.filter((r) => r.reusable).length,
      });
    }
    return buckets;
  }, [scopedRecords]);

  // #6 Weekly and Monthly Analytics data
  const periodAnalytics = useMemo(() => {
    const now = new Date();

    // Last 4 rolling 7-day weeks
    const weeklyBuckets: {
      label: string;
      total: number;
      recyclable: number;
      reusable: number;
      user: number;
      sample: number;
    }[] = [];
    for (let w = 3; w >= 0; w--) {
      const start = new Date(now);
      start.setDate(now.getDate() - (w + 1) * 7 + 1);
      start.setHours(0, 0, 0, 0);
      const end = new Date(now);
      end.setDate(now.getDate() - w * 7);
      end.setHours(23, 59, 59, 999);

      const weekRecords = scopedRecords.filter((r) => {
        const t = new Date(r.createdAt).getTime();
        return t >= start.getTime() && t <= end.getTime();
      });

      weeklyBuckets.push({
        label: w === 0 ? 'This Week' : `${w}w ago`,
        total: weekRecords.length,
        recyclable: weekRecords.filter((r) => r.recyclable).length,
        reusable: weekRecords.filter((r) => r.reusable).length,
        user: weekRecords.filter((r) => !r.isSample).length,
        sample: weekRecords.filter((r) => r.isSample).length,
      });
    }

    // Last 6 calendar months
    const monthlyBuckets: {
      label: string;
      total: number;
      recyclable: number;
      reusable: number;
      user: number;
      sample: number;
    }[] = [];
    for (let m = 5; m >= 0; m--) {
      const target = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const y = target.getFullYear();
      const monthIdx = target.getMonth();

      const monthRecords = scopedRecords.filter((r) => {
        const d = new Date(r.createdAt);
        return d.getFullYear() === y && d.getMonth() === monthIdx;
      });

      monthlyBuckets.push({
        label: target.toLocaleDateString(undefined, { month: 'short' }),
        total: monthRecords.length,
        recyclable: monthRecords.filter((r) => r.recyclable).length,
        reusable: monthRecords.filter((r) => r.reusable).length,
        user: monthRecords.filter((r) => !r.isSample).length,
        sample: monthRecords.filter((r) => r.isSample).length,
      });
    }

    const thisWeek = weeklyBuckets[weeklyBuckets.length - 1];
    const thisMonth = monthlyBuckets[monthlyBuckets.length - 1];

    return {
      weeklyBuckets,
      monthlyBuckets,
      thisWeekTotal: thisWeek?.total ?? 0,
      thisWeekRecyclablePct:
        thisWeek && thisWeek.total > 0
          ? Math.round((thisWeek.recyclable / thisWeek.total) * 100)
          : 0,
      thisMonthTotal: thisMonth?.total ?? 0,
      thisMonthRecyclablePct:
        thisMonth && thisMonth.total > 0
          ? Math.round((thisMonth.recyclable / thisMonth.total) * 100)
          : 0,
    };
  }, [scopedRecords]);

  // #7 Recent Waste Activity
  const recentRecords = useMemo(() => {
    return [...scopedRecords]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, settings.dashboardPrefs.recentActivityLimit || 6);
  }, [scopedRecords, settings.dashboardPrefs.recentActivityLimit]);

  // #8 Dynamic Sustainability Insights (strictly computed from saved records)
  const sustainabilityInsights = useMemo(() => {
    if (scopedRecords.length === 0) {
      return [];
    }

    const topCategory = categoryDistribution[0];
    const topCategoryPct = topCategory
      ? Math.round((topCategory.value / stats.total) * 100)
      : 0;

    const insights: {
      id: string;
      title: string;
      detail: string;
      tone: 'emerald' | 'amber' | 'slate';
    }[] = [
      {
        id: 'recovery',
        title: `${stats.recyclableRate}% Recyclable Recovery Rate`,
        detail: `${stats.recyclable} of ${stats.total} logged ${
          stats.total === 1 ? 'item is' : 'items are'
        } recyclable, and ${stats.reusable} (${stats.reusableRate}%) can be reused before recycling.`,
        tone: 'emerald',
      },
    ];

    if (topCategory) {
      insights.push({
        id: 'top-stream',
        title: `Primary Waste Stream: ${topCategory.name}`,
        detail: `${topCategory.name} accounts for ${topCategoryPct}% of analysed items (${topCategory.value} total: ${topCategory.user} user, ${topCategory.sample} sample).`,
        tone: 'slate',
      });
    }

    if (stats.special > 0) {
      insights.push({
        id: 'special-disposal',
        title: `${stats.special} ${
          stats.special === 1 ? 'Item Requires' : 'Items Require'
        } Special Drop-Off`,
        detail: `Keep e-waste, batteries, or hazardous household materials out of curbside bins and route them to certified collection points.`,
        tone: 'amber',
      });
    } else {
      insights.push({
        id: 'clean-stream',
        title: 'No Hazardous Drop-Off Items Flagged',
        detail: `None of the ${stats.total} records in this view require hazardous facility handling—continue rinsing containers before sorting.`,
        tone: 'emerald',
      });
    }

    if (stats.sampleCount > 0 && stats.userCount > 0) {
      insights.push({
        id: 'data-mix',
        title: 'User vs. Sample Composition',
        detail: `${stats.userCount} real user-analysed ${
          stats.userCount === 1 ? 'record' : 'records'
        } and ${stats.sampleCount} demonstration sample ${
          stats.sampleCount === 1 ? 'record' : 'records'
        } are included in the current view.`,
        tone: 'slate',
      });
    }

    return insights;
  }, [scopedRecords, categoryDistribution, stats]);

  // #9 Daily Identification & Recycling Goal (tracks user-generated records)
  const dailyGoalStats = useMemo(() => {
    const todayKey = getLocalDateKey(new Date());
    const todayUserRecords = records.filter(
      (r) => !r.isSample && getLocalDateKey(new Date(r.createdAt)) === todayKey
    );
    const todaySampleCount = records.filter(
      (r) => r.isSample && getLocalDateKey(new Date(r.createdAt)) === todayKey
    ).length;

    const identifiedToday = todayUserRecords.length;
    const recycledToday = todayUserRecords.filter((r) => r.recyclable).length;

    const identifyTarget = Math.max(1, settings.dashboardPrefs.dailyIdentifyGoal || 5);
    const recycleTarget = Math.max(1, settings.dashboardPrefs.dailyRecycleGoal || 3);

    const identifyPct = Math.min(100, Math.round((identifiedToday / identifyTarget) * 100));
    const recyclePct = Math.min(100, Math.round((recycledToday / recycleTarget) * 100));

    let daysGoalMetLast7 = 0;
    const now = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dayKey = getLocalDateKey(d);
      const dayItems = records.filter(
        (r) => !r.isSample && getLocalDateKey(new Date(r.createdAt)) === dayKey
      );
      if (
        dayItems.length >= identifyTarget &&
        dayItems.filter((r) => r.recyclable).length >= recycleTarget
      ) {
        daysGoalMetLast7 += 1;
      }
    }

    return {
      identifiedToday,
      recycledToday,
      todaySampleCount,
      identifyTarget,
      recycleTarget,
      identifyPct,
      recyclePct,
      bothGoalsMet: identifiedToday >= identifyTarget && recycledToday >= recycleTarget,
      daysGoalMetLast7,
    };
  }, [
    records,
    settings.dashboardPrefs.dailyIdentifyGoal,
    settings.dashboardPrefs.dailyRecycleGoal,
  ]);

  const handleSaveGoalForm = (e: React.FormEvent) => {
    e.preventDefault();
    const safeIdentify = Math.max(1, Math.min(100, Math.round(Number(draftIdentifyGoal) || 5)));
    const safeRecycle = Math.max(1, Math.min(100, Math.round(Number(draftRecycleGoal) || 3)));
    onUpdateDailyGoals(safeIdentify, safeRecycle);
    setDraftIdentifyGoal(safeIdentify);
    setDraftRecycleGoal(safeRecycle);
    setIsEditingGoals(false);
    setGoalSavedMsg(true);
    window.setTimeout(() => setGoalSavedMsg(false), 3000);
  };

  const handleToggleDailyReminder = async () => {
    setReminderStatusMsg(null);
    if (settings.dailyReminder?.enabled) {
      onUpdateDailyReminder(false, reminderTime);
      setReminderStatusMsg({
        type: 'info',
        text: 'Daily browser reminder paused.',
      });
      return;
    }

    const permission = await requestNotificationPermission();
    setNotificationPermission(permission);

    if (permission === 'unsupported') {
      setReminderStatusMsg({
        type: 'error',
        text: 'This browser does not support desktop/mobile Notification API alerts.',
      });
      return;
    }

    if (permission === 'denied') {
      setReminderStatusMsg({
        type: 'error',
        text: 'Notification permission is blocked in your browser settings. Allow notifications for this site and try again.',
      });
      return;
    }

    if (permission === 'granted') {
      onUpdateDailyReminder(true, reminderTime);
      setReminderStatusMsg({
        type: 'info',
        text: `Daily reminder active for ${formatTimeDisplay(reminderTime)} local time while EcoSmart AI is open.`,
      });
    } else {
      setReminderStatusMsg({
        type: 'error',
        text: 'Notification permission was dismissed. Grant permission when prompted to enable daily reminders.',
      });
    }
  };

  const handleReminderTimeChange = (nextTime: string) => {
    setReminderTime(nextTime);
    if (settings.dailyReminder?.enabled) {
      onUpdateDailyReminder(true, nextTime);
      setReminderStatusMsg({
        type: 'info',
        text: `Daily reminder updated to ${formatTimeDisplay(nextTime)} local time.`,
      });
    } else {
      onUpdateDailyReminder(false, nextTime);
    }
  };

  const handleSendTestNotification = async () => {
    setReminderStatusMsg(null);
    const permission = await requestNotificationPermission();
    setNotificationPermission(permission);

    if (permission !== 'granted') {
      setReminderStatusMsg({
        type: 'error',
        text:
          permission === 'unsupported'
            ? 'Notifications are not supported in this browser.'
            : 'Please allow browser notifications first to preview a reminder.',
      });
      return;
    }

    const sent = sendDailyGoalNotification({
      appName: settings.appName,
      identifiedToday: dailyGoalStats.identifiedToday,
      identifyTarget: dailyGoalStats.identifyTarget,
      recycledToday: dailyGoalStats.recycledToday,
      recycleTarget: dailyGoalStats.recycleTarget,
      isTest: true,
    });

    if (sent) {
      setReminderStatusMsg({
        type: 'info',
        text: 'Test notification sent via your browser Notification API.',
      });
    } else {
      setReminderStatusMsg({
        type: 'error',
        text: 'Unable to display notification in this browser context (for example, restricted iframe permissions).',
      });
    }
  };

  const activePeriodData =
    periodView === 'weekly' ? periodAnalytics.weeklyBuckets : periodAnalytics.monthlyBuckets;

  const materialBreakdownCards = [
    {
      label: 'Plastic Identified',
      value: stats.plastic,
      detail: stats.total ? `${Math.round((stats.plastic / stats.total) * 100)}% of view` : '0% of view',
    },
    {
      label: 'Paper Identified',
      value: stats.paper,
      detail: stats.total ? `${Math.round((stats.paper / stats.total) * 100)}% of view` : '0% of view',
    },
    {
      label: 'Organic Waste',
      value: stats.organic,
      detail: stats.total ? `${Math.round((stats.organic / stats.total) * 100)}% of view` : '0% of view',
    },
    {
      label: 'Special Disposal',
      value: stats.special,
      detail: stats.total ? `${Math.round((stats.special / stats.total) * 100)}% requires drop-off` : '0 items flagged',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner & Quick Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-emerald-800">{settings.tagline}</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Waste Management &amp; Sustainability Overview
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every metric, chart, and insight below updates automatically from your actual saved waste records, with clear separation between personal analyses and sample demonstration records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('identify')}
            style={{ backgroundColor: primaryColor }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white rounded-lg hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            Identify Waste
          </button>
          <button
            type="button"
            onClick={() => onNavigate('chatbot')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            Ask EcoBot
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            View Reports
          </button>
        </div>
      </div>

      {/* Data Source, Scope Filter & Sample Data Control Strip */}
      <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl px-5 py-3.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5 text-sm text-emerald-950">
          <Database className="w-4 h-4 text-emerald-800 shrink-0 mt-0.5 sm:mt-0" />
          <span className="tabular-nums">
            {globalCounts.total === 0
              ? 'No analysis records stored yet. Identify a waste image or load sample demonstration data.'
              : `Database: ${globalCounts.total} saved ${
                  globalCounts.total === 1 ? 'record' : 'records'
                } (${globalCounts.userCount} user-generated, ${globalCounts.sampleCount} sample).`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div
            className="inline-flex items-center p-1 bg-white border border-emerald-200 rounded-lg"
            role="group"
            aria-label="Filter dashboard by record source"
          >
            {(
              [
                { id: 'all', label: `All (${globalCounts.total})` },
                { id: 'user', label: `User Only (${globalCounts.userCount})` },
                { id: 'sample', label: `Sample (${globalCounts.sampleCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSourceScope(opt.id)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  sourceScope === opt.id
                    ? 'bg-emerald-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onLoadSampleData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-900 bg-white border border-emerald-300 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {globalCounts.sampleCount > 0 ? 'Reset Sample Data' : 'Load Sample Records'}
          </button>
          {globalCounts.sampleCount > 0 && (
            <button
              type="button"
              onClick={onClearSampleData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Sample Data
            </button>
          )}
        </div>
      </div>

      {/* #1 Total Waste Analysed, #2 Recyclable Waste Statistics, #3 Reusable Waste Statistics */}
      {settings.dashboardPrefs.showKpiCards && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 1. Total Waste Items Analysed */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-500">Total Waste Items Analysed</p>
                  <p className="mt-1.5 text-3xl font-bold text-slate-900 tabular-nums">
                    {stats.total}
                  </p>
                </div>
                <div
                  style={{ backgroundColor: primaryColor }}
                  className="w-10 h-10 rounded-lg text-white flex items-center justify-center shrink-0"
                >
                  <Layers className="w-5 h-5" />
                </div>
              </div>
              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 tabular-nums">
                <span>
                  <strong className="text-emerald-800">{stats.userCount}</strong> user ·{' '}
                  <strong className="text-amber-700">{stats.sampleCount}</strong> sample
                </span>
                <span>{stats.distinctCategories} categories</span>
              </div>
            </div>

            {/* 2. Recyclable Waste Statistics */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-500">Recyclable Waste Statistics</p>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <p className="text-3xl font-bold text-emerald-900 tabular-nums">
                      {stats.recyclable}
                    </p>
                    <span className="text-sm font-semibold text-emerald-700 tabular-nums">
                      ({stats.recyclableRate}% recovery)
                    </span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center shrink-0">
                  <Recycle className="w-5 h-5" />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                    style={{ width: `${stats.recyclableRate}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                  <span>
                    {stats.recyclableUser} user · {stats.recyclableSample} sample
                  </span>
                  <span>{stats.nonRecyclable} non-recyclable</span>
                </div>
              </div>
            </div>

            {/* 3. Reusable Waste Statistics */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-500">Reusable Waste Statistics</p>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <p className="text-3xl font-bold text-slate-900 tabular-nums">
                      {stats.reusable}
                    </p>
                    <span className="text-sm font-semibold text-teal-700 tabular-nums">
                      ({stats.reusableRate}% reuse potential)
                    </span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 flex items-center justify-center shrink-0">
                  <Leaf className="w-5 h-5" />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-teal-600 rounded-full transition-all duration-300"
                    style={{ width: `${stats.reusableRate}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                  <span>
                    {stats.reusableUser} user · {stats.reusableSample} sample
                  </span>
                  <span>{stats.singleUse} single-use</span>
                </div>
              </div>
            </div>
          </div>

          {/* Material Breakdown Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {materialBreakdownCards.map((card) => (
              <div
                key={card.label}
                className="bg-white border border-slate-200 rounded-xl px-4 py-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-medium text-slate-500">{card.label}</p>
                  <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">{card.value}</p>
                </div>
                <span className="text-xs text-slate-500 tabular-nums text-right">{card.detail}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* #9 Daily Identification and Recycling Goal */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900">
                  Daily Identification &amp; Recycling Goal
                </h2>
                {dailyGoalStats.bothGoalsMet && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Today&apos;s Goal Met
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Today ({new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}) ·{' '}
                {dailyGoalStats.daysGoalMetLast7} of 7 recent days met both targets
                {dailyGoalStats.todaySampleCount > 0
                  ? ` · ${dailyGoalStats.todaySampleCount} sample ${
                      dailyGoalStats.todaySampleCount === 1 ? 'record' : 'records'
                    } excluded from personal goal`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {goalSavedMsg && (
              <span className="text-xs font-medium text-emerald-800">Goals saved</span>
            )}
            <button
              type="button"
              onClick={() => setIsEditingGoals((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              {isEditingGoals ? 'Close Editor' : 'Set Daily Goal'}
            </button>
            {!dailyGoalStats.bothGoalsMet && (
              <button
                type="button"
                onClick={() => onNavigate('identify')}
                style={{ backgroundColor: primaryColor }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white rounded-lg hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                Log Item
              </button>
            )}
          </div>
        </div>

        {isEditingGoals && (
          <form
            onSubmit={handleSaveGoalForm}
            className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="daily-identify-goal"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Daily Items to Identify
                </label>
                <input
                  id="daily-identify-goal"
                  type="number"
                  min={1}
                  max={100}
                  required
                  value={draftIdentifyGoal}
                  onChange={(e) => setDraftIdentifyGoal(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="daily-recycle-goal"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Daily Recyclable Items Goal
                </label>
                <input
                  id="daily-recycle-goal"
                  type="number"
                  min={1}
                  max={100}
                  required
                  value={draftRecycleGoal}
                  onChange={(e) => setDraftRecycleGoal(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 tabular-nums"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-500 font-medium">Quick presets:</span>
                {[
                  { id: 3, rec: 2, label: 'Starter (3 / 2)' },
                  { id: 5, rec: 3, label: 'Standard (5 / 3)' },
                  { id: 10, rec: 6, label: 'Zero-Waste (10 / 6)' },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setDraftIdentifyGoal(preset.id);
                      setDraftRecycleGoal(preset.rec);
                    }}
                    className="px-2.5 py-1 text-xs font-medium text-emerald-900 bg-white border border-emerald-200 rounded-md hover:bg-emerald-50 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingGoals(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ backgroundColor: primaryColor }}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white rounded-lg hover:opacity-95 cursor-pointer"
                >
                  Save Goals
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-4">
            <VisualProgressRing
              identifyPct={dailyGoalStats.identifyPct}
              recyclePct={dailyGoalStats.recyclePct}
              identifiedToday={dailyGoalStats.identifiedToday}
              identifyTarget={dailyGoalStats.identifyTarget}
              recycledToday={dailyGoalStats.recycledToday}
              recycleTarget={dailyGoalStats.recycleTarget}
              primaryColor={primaryColor}
            />
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-4">
            <div className="p-4 rounded-lg bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">Waste Items Identified Today</span>
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  {dailyGoalStats.identifiedToday} / {dailyGoalStats.identifyTarget}{' '}
                  <span className="text-xs font-medium text-slate-500">({dailyGoalStats.identifyPct}%)</span>
                </span>
              </div>
              <div
                className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden"
                role="progressbar"
                aria-valuenow={dailyGoalStats.identifiedToday}
                aria-valuemin={0}
                aria-valuemax={dailyGoalStats.identifyTarget}
                aria-label="Daily identified waste items progress"
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${dailyGoalStats.identifyPct}%`,
                    backgroundColor: primaryColor,
                  }}
                />
              </div>
              <p className="text-xs text-slate-500">
                {dailyGoalStats.identifiedToday >= dailyGoalStats.identifyTarget
                  ? 'Daily identification target achieved!'
                  : `${dailyGoalStats.identifyTarget - dailyGoalStats.identifiedToday} more ${
                      dailyGoalStats.identifyTarget - dailyGoalStats.identifiedToday === 1
                        ? 'item'
                        : 'items'
                    } to reach today's identification target.`}
              </p>
            </div>

            <div className="p-4 rounded-lg bg-slate-50/80 border border-slate-200/80 flex flex-col justify-between space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">Recyclable Items Sorted Today</span>
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  {dailyGoalStats.recycledToday} / {dailyGoalStats.recycleTarget}{' '}
                  <span className="text-xs font-medium text-slate-500">({dailyGoalStats.recyclePct}%)</span>
                </span>
              </div>
              <div
                className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden"
                role="progressbar"
                aria-valuenow={dailyGoalStats.recycledToday}
                aria-valuemin={0}
                aria-valuemax={dailyGoalStats.recycleTarget}
                aria-label="Daily recyclable waste items progress"
              >
                <div
                  className="h-full rounded-full transition-all duration-300 bg-emerald-600"
                  style={{ width: `${dailyGoalStats.recyclePct}%` }}
                />
              </div>
              <p className="text-xs text-slate-500">
                {dailyGoalStats.recycledToday >= dailyGoalStats.recycleTarget
                  ? 'Daily recycling target achieved!'
                  : `${dailyGoalStats.recycleTarget - dailyGoalStats.recycledToday} more recyclable ${
                      dailyGoalStats.recycleTarget - dailyGoalStats.recycledToday === 1
                        ? 'item'
                        : 'items'
                    } to reach today's recycling target.`}
              </p>
            </div>
          </div>
        </div>

        {/* Daily Browser Notification Reminder Controls */}
        <div className="pt-3 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-xs text-slate-600">
            {settings.dailyReminder?.enabled && notificationPermission === 'granted' ? (
              <Bell className="w-4 h-4 text-emerald-800 shrink-0 mt-0.5 sm:mt-0" />
            ) : (
              <BellOff className="w-4 h-4 text-slate-400 shrink-0 mt-0.5 sm:mt-0" />
            )}
            <span>
              {notificationPermission === 'unsupported'
                ? 'Browser notifications are not supported in this environment.'
                : notificationPermission === 'denied'
                  ? 'Browser notifications are blocked in site settings.'
                  : settings.dailyReminder?.enabled
                    ? `Daily reminder scheduled at ${formatTimeDisplay(reminderTime)} (fires once per day when tab is open).`
                    : 'Set a daily browser notification to remind you to check your waste and recycling goals.'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label htmlFor="daily-reminder-time" className="text-xs font-medium text-slate-600">
              Reminder Time:
            </label>
            <input
              id="daily-reminder-time"
              type="time"
              value={reminderTime}
              onChange={(e) => handleReminderTimeChange(e.target.value)}
              disabled={notificationPermission === 'unsupported'}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-800 tabular-nums"
            />
            <button
              type="button"
              onClick={() => void handleToggleDailyReminder()}
              disabled={notificationPermission === 'unsupported'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                settings.dailyReminder?.enabled && notificationPermission === 'granted'
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {settings.dailyReminder?.enabled && notificationPermission === 'granted' ? (
                <>
                  <BellOff className="w-3.5 h-3.5" />
                  Pause Reminder
                </>
              ) : (
                <>
                  <Bell className="w-3.5 h-3.5" />
                  Enable Daily Reminder
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => void handleSendTestNotification()}
              disabled={notificationPermission === 'unsupported'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              Test Notification
            </button>
          </div>
        </div>

        {reminderStatusMsg && (
          <p
            className={`text-xs rounded-lg px-3 py-2 border ${
              reminderStatusMsg.type === 'error'
                ? 'bg-amber-50 border-amber-200 text-amber-950'
                : 'bg-emerald-50 border-emerald-200 text-emerald-950'
            }`}
          >
            {reminderStatusMsg.text}
          </p>
        )}
      </div>

      {/* Charts: #4 Category Distribution, #5 Daily Identification Chart, #6 Weekly & Monthly Analytics */}
      {scopedRecords.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center mx-auto mb-4">
            <Recycle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            {records.length === 0
              ? 'No Waste Analyses Recorded Yet'
              : `No ${sourceScope === 'user' ? 'User-Generated' : 'Sample'} Records in Current Filter`}
          </h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            {records.length === 0
              ? 'Your dashboard charts and statistics are calculated dynamically from real saved records. Upload an image in Identify Waste or load sample records to preview the analytics experience.'
              : 'Switch the record filter above or add a new waste identification record to populate charts for this view.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('identify')}
              style={{ backgroundColor: primaryColor }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white rounded-lg hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              Identify Waste Item
            </button>
            {records.length === 0 ? (
              <button
                type="button"
                onClick={onLoadSampleData}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Database className="w-4 h-4" />
                Load Sample Records
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSourceScope('all')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Show All Records ({globalCounts.total})
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* #4 Waste Category Distribution Chart */}
            {settings.dashboardPrefs.showCategoryChart && (
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">Waste Category Distribution</h2>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {stats.total} {stats.total === 1 ? 'record' : 'records'} across {stats.distinctCategories}{' '}
                      {stats.distinctCategories === 1 ? 'category' : 'categories'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('analytics')}
                    className="text-xs font-medium text-emerald-800 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Full Analytics
                  </button>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryDistribution}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={84}
                        paddingAngle={2}
                      >
                        {categoryDistribution.map((entry, idx) => (
                          <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value, name) => {
                          const numeric = Number(value ?? 0);
                          const pct = Math.round((numeric / Math.max(1, stats.total)) * 100);
                          return [`${numeric} items (${pct}%)`, String(name ?? '')];
                        }}
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderColor: '#e2e8f0',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* #5 Daily Waste Identification Chart */}
            {settings.dashboardPrefs.showTrendChart && (
              <div
                className={`${
                  settings.dashboardPrefs.showCategoryChart ? 'lg:col-span-7' : 'lg:col-span-12'
                } bg-white border border-slate-200 rounded-xl p-5 flex flex-col`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-emerald-800" />
                      <h2 className="text-base font-semibold text-slate-900">
                        Daily Waste Identification Chart
                      </h2>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      Last 7 days · Daily items identified vs. recyclable and reusable items
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md px-2.5 py-1 tabular-nums">
                    Today: {dailyChartData[dailyChartData.length - 1]?.total ?? 0} total
                  </span>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dailyChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderColor: '#e2e8f0',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="total" name="Total Identified" fill={primaryColor} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="recyclable" name="Recyclable" fill="#16a34a" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="reusable" name="Reusable" fill="#0d9488" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>

          {/* #6 Weekly and Monthly Analytics */}
          {settings.dashboardPrefs.showTrendChart && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-emerald-800" />
                    <h2 className="text-base font-semibold text-slate-900">
                      Weekly &amp; Monthly Analytics
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Rolling 4-week and 6-month recovery trends across saved records
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-3 text-xs tabular-nums">
                    <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
                      <span className="text-slate-500">This Week: </span>
                      <strong className="text-slate-900">{periodAnalytics.thisWeekTotal}</strong>{' '}
                      <span className="text-emerald-800">({periodAnalytics.thisWeekRecyclablePct}% rec.)</span>
                    </div>
                    <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
                      <span className="text-slate-500">This Month: </span>
                      <strong className="text-slate-900">{periodAnalytics.thisMonthTotal}</strong>{' '}
                      <span className="text-emerald-800">({periodAnalytics.thisMonthRecyclablePct}% rec.)</span>
                    </div>
                  </div>

                  <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setPeriodView('weekly')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        periodView === 'weekly'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Weekly (4w)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPeriodView('monthly')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        periodView === 'monthly'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Monthly (6m)
                    </button>
                  </div>
                </div>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activePeriodData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="ecoTotalFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={primaryColor} stopOpacity={0.22} />
                        <stop offset="95%" stopColor={primaryColor} stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="ecoRecFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#16a34a" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#16a34a" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#e2e8f0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Area
                      type="monotone"
                      dataKey="total"
                      name="Total Analysed"
                      stroke={primaryColor}
                      strokeWidth={2}
                      fill="url(#ecoTotalFill)"
                    />
                    <Area
                      type="monotone"
                      dataKey="recyclable"
                      name="Recyclable"
                      stroke="#16a34a"
                      strokeWidth={2}
                      fill="url(#ecoRecFill)"
                    />
                    <Area
                      type="monotone"
                      dataKey="reusable"
                      name="Reusable"
                      stroke="#0d9488"
                      strokeWidth={2}
                      fill="none"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sustainability Milestones */}
      <SustainabilityMilestones
        records={records}
        primaryColor={primaryColor}
        onNavigate={onNavigate}
      />

      {/* #8 Sustainability Insights & Editable Awareness Tips */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div
          className={`${
            settings.dashboardPrefs.showTipsPanel ? 'lg:col-span-7' : 'lg:col-span-12'
          } bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4`}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-emerald-800" />
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Sustainability Insights</h2>
                  <p className="text-xs text-slate-500">
                    Live recommendations calculated directly from your saved waste records
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Full Report
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {sustainabilityInsights.length === 0 ? (
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-600">
                No records available in this filter yet. Identify waste items or load sample demonstration data to generate live sustainability insights.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {sustainabilityInsights.map((insight) => (
                  <div
                    key={insight.id}
                    className={`p-3.5 rounded-lg border text-xs leading-relaxed ${
                      insight.tone === 'emerald'
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                        : insight.tone === 'amber'
                          ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                      {insight.tone === 'amber' && (
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                      )}
                      {insight.title}
                    </p>
                    <p className="mt-1">{insight.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">Local Disposal Guideline: </span>
            {settings.localGuidelines}
          </div>
        </div>

        {settings.dashboardPrefs.showTipsPanel && (
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Leaf className="w-4 h-4 text-emerald-800" />
                  <h2 className="text-base font-semibold text-slate-900">Environmental Awareness Tips</h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('tips')}
                  className="text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Quiz &amp; Guides
                </button>
              </div>
              <ul className="space-y-3">
                {settings.sustainabilityTips.slice(0, 4).map((tip, idx) => (
                  <li
                    key={idx}
                    className="text-sm text-slate-600 leading-relaxed pb-3 border-b border-slate-100 last:border-b-0 last:pb-0"
                  >
                    <span className="font-mono text-xs font-semibold text-emerald-800 mr-2 tabular-nums">
                      0{idx + 1}.
                    </span>
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Tips are editable in Settings</span>
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="font-medium text-emerald-800 hover:underline cursor-pointer"
              >
                Customize Tips
              </button>
            </div>
          </div>
        )}
      </div>

      {/* #7 Recent Waste Activity */}
      {settings.dashboardPrefs.showRecentActivity && (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recent Waste Activity</h2>
              <p className="text-xs text-slate-500">
                Click any saved item to inspect disposal and reuse instructions
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Manage All
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentRecords.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No recent waste activity recorded in this view.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentRecords.map((record) => (
                <button
                  type="button"
                  key={record.id}
                  onClick={() => onSelectRecord(record)}
                  className="w-full py-3 flex items-center justify-between gap-4 text-left hover:bg-slate-50 px-2 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {record.imagePreview ? (
                      <img
                        src={record.imagePreview}
                        alt={record.itemName}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
                        <Package className="w-4 h-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{record.itemName}</p>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                        <span>{record.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{record.binCategory}</span>
                        <span aria-hidden="true">·</span>
                        <span>{record.recyclable ? 'Recyclable' : 'Non-recyclable'}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            record.isSample ? 'text-amber-700 font-medium' : 'text-emerald-800 font-medium'
                          }
                        >
                          {record.isSample ? 'Sample Data' : 'User Analysis'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap shrink-0">
                    {new Date(record.createdAt).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
