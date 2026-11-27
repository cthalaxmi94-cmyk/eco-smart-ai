import React, { useState } from 'react';
import { ShieldAlert, Settings as SettingsIcon, CheckCircle2, Info, Search } from 'lucide-react';
import { AppSettings, NavPage, WasteAnalysisResult, WasteRecord } from '../types';

interface SmartDisposalGuideProps {
  settings: AppSettings;
  records: WasteRecord[];
  latestAnalysis: WasteAnalysisResult | null;
  selectedRecord: WasteRecord | null;
  onSelectRecord: (record: WasteRecord | null) => void;
  onNavigate: (page: NavPage) => void;
}

export const SmartDisposalGuide: React.FC<SmartDisposalGuideProps> = ({
  settings,
  records,
  latestAnalysis,
  selectedRecord,
  onSelectRecord,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const activeItem = selectedRecord
    ? {
        name: selectedRecord.itemName,
        category: selectedRecord.category,
        method: selectedRecord.recommendedDisposalMethod,
        bin: selectedRecord.binCategory,
        steps: selectedRecord.disposalSteps,
        instructions: selectedRecord.recyclingInstructions,
        safety: selectedRecord.safetyPrecautions,
        local: selectedRecord.localConsiderations,
      }
    : latestAnalysis?.status === 'identified'
      ? {
          name: latestAnalysis.primaryItem.name,
          category: latestAnalysis.primaryItem.category,
          method: latestAnalysis.disposalRecommendation.recommendedMethod,
          bin: latestAnalysis.disposalRecommendation.binCategory,
          steps: latestAnalysis.disposalRecommendation.steps,
          instructions: latestAnalysis.disposalRecommendation.recyclingInstructions,
          safety: latestAnalysis.disposalRecommendation.safetyPrecautions,
          local: latestAnalysis.disposalRecommendation.localConsiderations,
        }
      : null;

  const filteredConfigs = settings.disposalConfigs.filter((cfg) => {
    const matchesCat = selectedCategory === 'All' || cfg.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      cfg.category.toLowerCase().includes(q) ||
      cfg.binCategory.toLowerCase().includes(q) ||
      cfg.recommendedMethod.toLowerCase().includes(q) ||
      cfg.instructions.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Smart Disposal Guide</h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Clear bin placement, preparation steps, and safety precautions. Guidance below reflects general best practices alongside your configured local municipal notes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {records.length > 0 && (
            <select
              value={selectedRecord?.id ?? ''}
              onChange={(e) => {
                const found = records.find((r) => r.id === e.target.value) ?? null;
                onSelectRecord(found);
              }}
              aria-label="Inspect disposal guidance for saved record"
              className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700 max-w-[220px]"
            >
              <option value="">
                {latestAnalysis?.status === 'identified'
                  ? `Latest AI: ${latestAnalysis.primaryItem.name}`
                  : 'Select a saved item...'}
              </option>
              {records.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.itemName} ({r.category})
                </option>
              ))}
            </select>
          )}
          <button
            onClick={() => onNavigate('settings')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SettingsIcon className="w-3.5 h-3.5" />
            Edit Local Disposal Rules
          </button>
        </div>
      </div>

      {/* User Configured Local Guidelines Notice */}
      <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-5 flex items-start gap-3">
        <Info className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
        <div className="space-y-1 text-sm">
          <p className="font-semibold text-emerald-950">Your Configured Local Guidelines</p>
          <p className="text-emerald-900 leading-relaxed">{settings.localGuidelines}</p>
          <p className="text-xs text-emerald-800">
            Note: General disposal recommendations are informational and not guaranteed local regulations; check your municipality’s official directory when unsure.
          </p>
        </div>
      </div>

      {/* Active / Recently Analyzed Item Disposal Breakdown */}
      {activeItem && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <p className="text-xs font-medium text-emerald-800">Active Identified Item · {activeItem.category}</p>
              <h2 className="text-lg font-bold text-slate-900">{activeItem.name}</h2>
            </div>
            <span className="text-xs font-semibold text-slate-800 bg-slate-100 px-3 py-1.5 rounded-lg">
              {activeItem.bin}
            </span>
          </div>

          <p className="text-sm font-medium text-slate-900">{activeItem.method}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-xs font-semibold text-slate-700 mb-2">Step-by-Step Disposal</h3>
              <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-600">
                {activeItem.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>
            <div className="space-y-3 text-sm">
              <div>
                <h3 className="text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                  Recycling Instructions
                </h3>
                <p className="text-slate-600">{activeItem.instructions}</p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-amber-800 mb-1 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Safety Precautions
                </h3>
                <p className="text-slate-600">{activeItem.safety}</p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-700 mb-1">Local Recycling Considerations</h3>
                <p className="text-slate-600">{activeItem.local}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Search & Filter Bar for All Categories */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search disposal guidance by material or bin..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter disposal guide by category"
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-700"
          >
            <option value="All">All Waste Categories</option>
            {settings.disposalConfigs.map((c) => (
              <option key={c.category} value={c.category}>
                {c.category}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredConfigs.map((cfg) => (
            <div key={cfg.category} className="border border-slate-200 rounded-xl p-5 space-y-3 bg-slate-50/40">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-semibold text-slate-900">{cfg.category}</h3>
                <span className="text-xs font-medium text-emerald-900 text-right">{cfg.binCategory}</span>
              </div>
              <p className="text-sm font-medium text-slate-800">{cfg.recommendedMethod}</p>
              <p className="text-sm text-slate-600 leading-relaxed">{cfg.instructions}</p>
              <div className="pt-2 border-t border-slate-200/70 text-xs text-amber-900 flex items-start gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{cfg.safetyNote}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
