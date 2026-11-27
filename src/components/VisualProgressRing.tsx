import React from 'react';

interface VisualProgressRingProps {
  identifyPct: number;
  recyclePct: number;
  identifiedToday: number;
  identifyTarget: number;
  recycledToday: number;
  recycleTarget: number;
  primaryColor: string;
}

export const VisualProgressRing: React.FC<VisualProgressRingProps> = ({
  identifyPct,
  recyclePct,
  identifiedToday,
  identifyTarget,
  recycledToday,
  recycleTarget,
  primaryColor,
}) => {
  const safeIdentifyPct = Math.max(0, Math.min(100, identifyPct));
  const safeRecyclePct = Math.max(0, Math.min(100, recyclePct));
  const overallPct = Math.round((safeIdentifyPct + safeRecyclePct) / 2);

  // Outer ring: Identification goal
  const outerRadius = 64;
  const outerCircumference = 2 * Math.PI * outerRadius;
  const outerOffset = outerCircumference * (1 - safeIdentifyPct / 100);

  // Inner ring: Recycling goal
  const innerRadius = 48;
  const innerCircumference = 2 * Math.PI * innerRadius;
  const innerOffset = innerCircumference * (1 - safeRecyclePct / 100);

  return (
    <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 flex flex-col items-center justify-center text-center gap-3">
      <div className="relative w-40 h-40 flex items-center justify-center">
        <svg
          viewBox="0 0 160 160"
          className="w-40 h-40 -rotate-90"
          role="img"
          aria-label={`Daily goal completion ring: ${overallPct}% overall (${safeIdentifyPct}% identification, ${safeRecyclePct}% recycling)`}
        >
          {/* Outer track & progress: Daily Identification */}
          <circle
            cx="80"
            cy="80"
            r={outerRadius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="10"
          />
          <circle
            cx="80"
            cy="80"
            r={outerRadius}
            fill="none"
            stroke={primaryColor}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={outerCircumference}
            strokeDashoffset={outerOffset}
            className="transition-all duration-500 ease-out"
          />

          {/* Inner track & progress: Daily Recycling */}
          <circle
            cx="80"
            cy="80"
            r={innerRadius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="10"
          />
          <circle
            cx="80"
            cy="80"
            r={innerRadius}
            fill="none"
            stroke="#16a34a"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={innerCircumference}
            strokeDashoffset={innerOffset}
            className="transition-all duration-500 ease-out"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-2xl font-bold text-slate-900 tabular-nums leading-none">
            {overallPct}%
          </span>
          <span className="text-[11px] font-medium text-slate-500 mt-1">
            Daily Goal
          </span>
        </div>
      </div>

      <div className="w-full flex items-center justify-center gap-4 text-xs pt-1">
        <div className="flex items-center gap-1.5">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: primaryColor }}
            aria-hidden="true"
          />
          <span className="text-slate-600 tabular-nums">
            Identify <strong className="text-slate-900">{safeIdentifyPct}%</strong>{' '}
            <span className="text-slate-400">({identifiedToday}/{identifyTarget})</span>
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className="w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0"
            aria-hidden="true"
          />
          <span className="text-slate-600 tabular-nums">
            Recycle <strong className="text-slate-900">{safeRecyclePct}%</strong>{' '}
            <span className="text-slate-400">({recycledToday}/{recycleTarget})</span>
          </span>
        </div>
      </div>
    </div>
  );
};
