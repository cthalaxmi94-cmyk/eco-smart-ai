import React, { useMemo } from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  Leaf,
  Lock,
  Recycle,
  ShieldCheck,
  Sparkles,
  Sprout,
  Trophy,
} from 'lucide-react';
import {
  computeSustainabilityMilestones,
  MilestoneIconKey,
} from '../services/milestones';
import { NavPage, WasteRecord } from '../types';

interface SustainabilityMilestonesProps {
  records: WasteRecord[];
  primaryColor: string;
  onNavigate: (page: NavPage) => void;
}

const BADGE_ICONS: Record<MilestoneIconKey, React.ComponentType<{ className?: string }>> = {
  rookie: Sprout,
  sorter: Leaf,
  warrior: ShieldCheck,
  champion: Recycle,
  pioneer: Sparkles,
  master: Award,
};

export const SustainabilityMilestones: React.FC<SustainabilityMilestonesProps> = ({
  records,
  primaryColor,
  onNavigate,
}) => {
  const summary = useMemo(() => computeSustainabilityMilestones(records), [records]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">Sustainability Milestones</h2>
              <span className="text-xs font-semibold text-emerald-800 tabular-nums">
                {summary.unlockedCount} of {summary.totalCount} Badges Unlocked
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Based on {summary.userRecordCount} user-recorded{' '}
              {summary.userRecordCount === 1 ? 'item' : 'items'} in your database
              {summary.sampleRecordCount > 0
                ? ` · ${summary.sampleRecordCount} sample ${
                    summary.sampleRecordCount === 1 ? 'record' : 'records'
                  } excluded`
                : ''}
              {summary.nextMilestone
                ? ` · Next: ${summary.nextMilestone.title} (${
                    summary.nextMilestone.target - summary.nextMilestone.current
                  } remaining)`
                : ' · All milestones unlocked!'}
            </p>
          </div>
        </div>

        {summary.nextMilestone && (
          <button
            type="button"
            onClick={() => onNavigate('identify')}
            style={{ backgroundColor: primaryColor }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white rounded-lg hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <Camera className="w-3.5 h-3.5" />
            Identify Next Item
          </button>
        )}
      </div>

      {/* Overall Milestone Bar */}
      <div className="space-y-1.5">
        <div
          className="w-full h-2 bg-slate-100 rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={summary.unlockedCount}
          aria-valuemin={0}
          aria-valuemax={summary.totalCount}
          aria-label="Unlocked sustainability milestone badges"
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${summary.overallPct}%`,
              backgroundColor: primaryColor,
            }}
          />
        </div>
      </div>

      {/* Virtual Badges Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {summary.milestones.map((badge) => {
          const Icon = BADGE_ICONS[badge.icon];
          return (
            <div
              key={badge.id}
              className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                badge.unlocked
                  ? 'bg-emerald-50/60 border-emerald-200'
                  : 'bg-slate-50/70 border-slate-200 border-dashed'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  style={
                    badge.unlocked ? { backgroundColor: primaryColor } : undefined
                  }
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
                    badge.unlocked
                      ? 'text-white border-transparent shadow-sm'
                      : 'bg-white text-slate-400 border-slate-200'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className={`text-sm font-bold truncate ${
                        badge.unlocked ? 'text-slate-900' : 'text-slate-700'
                      }`}
                    >
                      {badge.title}
                    </h3>
                    {badge.unlocked ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Unlocked
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 shrink-0">
                        <Lock className="w-3 h-3" />
                        Locked
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {badge.description}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-200/70">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">{badge.requirementLabel}</span>
                  <span className="font-semibold text-slate-800 tabular-nums">
                    {Math.min(badge.current, badge.target)} / {badge.target}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      badge.unlocked ? 'bg-emerald-600' : 'bg-slate-400'
                    }`}
                    style={{ width: `${badge.pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
