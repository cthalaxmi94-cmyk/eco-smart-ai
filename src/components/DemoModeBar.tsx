import React from 'react';
import { Play, X, CheckCircle2, ArrowRight } from 'lucide-react';
import { NavPage } from '../types';

interface DemoModeBarProps {
  isOpen: boolean;
  currentStep: number;
  completedSteps: number[];
  primaryColor: string;
  onClose: () => void;
  onJumpToStep: (step: number, page: NavPage) => void;
  onResetDemo: () => void;
}

const DEMO_STEPS: { step: number; title: string; page: NavPage }[] = [
  { step: 1, title: 'Open Dashboard', page: 'dashboard' },
  { step: 2, title: 'Select / Upload Bottle Image', page: 'identify' },
  { step: 3, title: 'Run AI Identification', page: 'identify' },
  { step: 4, title: 'View Disposal Guide', page: 'disposal' },
  { step: 5, title: 'Explore Reuse Ideas', page: 'reuse' },
  { step: 6, title: 'Ask EcoBot', page: 'chatbot' },
  { step: 7, title: 'Save Analysis', page: 'identify' },
  { step: 8, title: 'View Updated Analytics', page: 'analytics' },
  { step: 9, title: 'Generate Report', page: 'reports' },
];

export const DemoModeBar: React.FC<DemoModeBarProps> = ({
  isOpen,
  currentStep,
  completedSteps,
  primaryColor,
  onClose,
  onJumpToStep,
  onResetDemo,
}) => {
  if (!isOpen) return null;

  return (
    <div className="no-print bg-emerald-950 text-white border-b border-emerald-900 px-4 sm:px-6 py-3.5">
      <div className="max-w-7xl mx-auto space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Play className="w-4 h-4 text-emerald-300 shrink-0" />
            <span className="text-sm font-semibold">Buildathon Demonstration Sequence</span>
            <span className="text-xs text-emerald-200 tabular-nums">
              ({completedSteps.length} / {DEMO_STEPS.length} live steps completed)
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onResetDemo}
              className="text-xs text-emerald-200 hover:text-white underline cursor-pointer"
            >
              Reset Progress
            </button>
            <button
              onClick={onClose}
              aria-label="Close Demonstration Mode"
              className="p-1 text-emerald-200 hover:text-white rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {DEMO_STEPS.map((item) => {
            const isDone = completedSteps.includes(item.step);
            const isCurrent = currentStep === item.step;
            return (
              <button
                key={item.step}
                onClick={() => onJumpToStep(item.step, item.page)}
                style={isCurrent ? { backgroundColor: primaryColor } : undefined}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  isCurrent
                    ? 'border-emerald-300 text-white'
                    : isDone
                      ? 'bg-emerald-900/80 border-emerald-700 text-emerald-100'
                      : 'bg-emerald-900/40 border-emerald-800 text-emerald-200 hover:bg-emerald-900'
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                ) : (
                  <span className="font-mono text-[11px] tabular-nums">{item.step}.</span>
                )}
                <span>{item.title}</span>
                {isCurrent && <ArrowRight className="w-3 h-3 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
