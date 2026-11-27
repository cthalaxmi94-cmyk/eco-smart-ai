import React, { useState } from 'react';
import { Recycle, Sparkles, Check, X, Package, Leaf, Wrench, Search } from 'lucide-react';
import { REUSE_LIBRARY } from '../data/defaults';
import { WasteAnalysisResult, WasteRecord } from '../types';

interface ReuseAndRecyclingProps {
  records: WasteRecord[];
  latestAnalysis: WasteAnalysisResult | null;
  selectedRecord: WasteRecord | null;
  onSelectRecord: (record: WasteRecord | null) => void;
}

export const ReuseAndRecycling: React.FC<ReuseAndRecyclingProps> = ({
  records,
  latestAnalysis,
  selectedRecord,
  onSelectRecord,
}) => {
  const [filterText, setFilterText] = useState('');

  const activeReuse = selectedRecord
    ? {
        itemName: selectedRecord.itemName,
        category: selectedRecord.category,
        canBeReused: selectedRecord.reusable,
        canBeRecycled: selectedRecord.recyclable,
        ideas: selectedRecord.reuseIdeas,
        preparation: selectedRecord.preparationBeforeRecycling,
        benefits: selectedRecord.environmentalBenefits,
        examples: selectedRecord.reuseIdeas.slice(0, 3),
      }
    : latestAnalysis?.status === 'identified'
      ? {
          itemName: latestAnalysis.primaryItem.name,
          category: latestAnalysis.primaryItem.category,
          canBeReused: latestAnalysis.reuseIdeas.canBeReused,
          canBeRecycled: latestAnalysis.reuseIdeas.canBeRecycled,
          ideas: latestAnalysis.reuseIdeas.ideas,
          preparation: latestAnalysis.reuseIdeas.preparationBeforeRecycling,
          benefits: latestAnalysis.reuseIdeas.environmentalBenefits,
          examples: latestAnalysis.reuseIdeas.practicalExamples,
        }
      : null;

  const filteredLibrary = REUSE_LIBRARY.filter((card) => {
    const q = filterText.trim().toLowerCase();
    if (!q) return true;
    return (
      card.category.toLowerCase().includes(q) ||
      card.ideas.some((i) => i.toLowerCase().includes(q)) ||
      card.examples.some((e) => e.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Reuse &amp; Recycling Ideas</h1>
          <p className="mt-1 text-sm text-slate-600 max-w-3xl">
            Creative upcycling, household reuse opportunities, and preparation steps before recycling to maximize material lifespan and reduce landfill waste.
          </p>
        </div>
        {records.length > 0 && (
          <select
            value={selectedRecord?.id ?? ''}
            onChange={(e) => {
              const found = records.find((r) => r.id === e.target.value) ?? null;
              onSelectRecord(found);
            }}
            aria-label="Inspect reuse ideas for saved record"
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700 max-w-[240px] shrink-0"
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
      </div>

      {/* Highlighted Reuse Guidance for Active/Selected Item */}
      {activeReuse && (
        <div className="bg-white border border-emerald-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <p className="text-xs font-medium text-emerald-800">Selected Analysis · {activeReuse.category}</p>
              <h2 className="text-lg font-bold text-slate-900">{activeReuse.itemName}</h2>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="inline-flex items-center gap-1 text-slate-800">
                {activeReuse.canBeReused ? (
                  <Check className="w-4 h-4 text-emerald-700" />
                ) : (
                  <X className="w-4 h-4 text-slate-500" />
                )}
                Reusable: {activeReuse.canBeReused ? 'Yes' : 'No'}
              </span>
              <span className="inline-flex items-center gap-1 text-slate-800">
                {activeReuse.canBeRecycled ? (
                  <Check className="w-4 h-4 text-emerald-700" />
                ) : (
                  <X className="w-4 h-4 text-slate-500" />
                )}
                Recyclable: {activeReuse.canBeRecycled ? 'Yes' : 'No'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-700">Suggested Reuse Ideas</h3>
              <ul className="list-disc list-inside space-y-1.5 text-sm text-slate-700">
                {activeReuse.ideas.map((idea, idx) => (
                  <li key={idx}>{idea}</li>
                ))}
              </ul>
              {activeReuse.examples.length > 0 && (
                <p className="text-xs text-slate-500 pt-1">
                  Practical examples: {activeReuse.examples.join(' · ')}
                </p>
              )}
            </div>
            <div className="space-y-3 text-sm">
              <div>
                <h3 className="text-xs font-semibold text-slate-700 mb-1">Preparation Before Recycling</h3>
                <p className="text-slate-600">{activeReuse.preparation}</p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-700 mb-1">Environmental Benefits</h3>
                <p className="text-slate-600">{activeReuse.benefits}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Searchable Material Reuse Library */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">Material Reuse &amp; Preparation Library</h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter materials or ideas..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredLibrary.map((card) => (
            <div key={card.category} className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
                      {card.category === 'Organic Waste' ? (
                        <Leaf className="w-4 h-4" />
                      ) : card.category === 'E-Waste' ? (
                        <Wrench className="w-4 h-4" />
                      ) : card.category === 'Plastic' ? (
                        <Recycle className="w-4 h-4" />
                      ) : (
                        <Package className="w-4 h-4" />
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">{card.category}</h3>
                  </div>
                  <div className="text-xs text-slate-500 text-right">
                    {card.canBeReused ? 'Reusable' : 'Limited Reuse'} · {card.canBeRecycled ? 'Recyclable' : 'Special'}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700">Suggested Reuse Ideas</p>
                  <ul className="list-disc list-inside space-y-1 text-sm text-slate-600">
                    {card.ideas.map((idea, i) => (
                      <li key={i}>{idea}</li>
                    ))}
                  </ul>
                </div>

                <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                  <p>
                    <span className="font-semibold text-slate-800">Prep: </span>
                    {card.preparation}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-800">Benefit: </span>
                    {card.benefits}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 text-xs text-emerald-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Examples: {card.examples.join(' · ')}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
