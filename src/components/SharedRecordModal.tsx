import React, { useState } from 'react';
import { BookmarkPlus, CheckCircle2, Compass, QrCode, X } from 'lucide-react';
import { WasteRecord } from '../types';

interface SharedRecordModalProps {
  record: WasteRecord;
  primaryColor: string;
  alreadySaved: boolean;
  onSaveToHistory: (record: WasteRecord) => void;
  onOpenDisposalGuide: (record: WasteRecord) => void;
  onClose: () => void;
}

export const SharedRecordModal: React.FC<SharedRecordModalProps> = ({
  record,
  primaryColor,
  alreadySaved,
  onSaveToHistory,
  onOpenDisposalGuide,
  onClose,
}) => {
  const [savedNow, setSavedNow] = useState(false);

  const handleSave = () => {
    onSaveToHistory(record);
    setSavedNow(true);
  };

  const isSaved = alreadySaved || savedNow;

  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-900 shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-emerald-800">Shared Waste Identification Record</p>
              <h2 className="text-lg font-bold text-slate-900 mt-0.5">{record.itemName}</h2>
              <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                Recorded {new Date(record.createdAt).toLocaleString()}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shared waste record"
            className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <p className="text-xs text-slate-500">Category</p>
            <p className="font-semibold text-slate-900 mt-0.5">{record.category}</p>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <p className="text-xs text-slate-500">Material</p>
            <p className="font-semibold text-slate-900 mt-0.5">{record.materialType}</p>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <p className="text-xs text-slate-500">Target Bin</p>
            <p className="font-semibold text-emerald-900 mt-0.5">{record.binCategory}</p>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <p className="text-xs text-slate-500">Status</p>
            <p className="font-semibold text-slate-900 mt-0.5">
              {record.recyclable ? 'Recyclable' : 'Non-recyclable'} · {record.reusable ? 'Reusable' : 'Single-use'}
            </p>
          </div>
        </div>

        <div className="space-y-3 text-sm">
          {record.description && (
            <div>
              <p className="text-xs font-semibold text-slate-700">Item Summary</p>
              <p className="text-slate-600 mt-0.5">{record.description}</p>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-slate-700">Recommended Disposal Method</p>
            <p className="text-slate-600 mt-0.5">{record.recommendedDisposalMethod}</p>
          </div>

          {record.disposalSteps.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-700">Disposal Steps</p>
              <ol className="list-decimal list-inside text-slate-600 mt-1 space-y-1">
                {record.disposalSteps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            </div>
          )}

          {record.safetyPrecautions && (
            <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-lg">
              <p className="text-xs font-semibold text-amber-900">Safety Precautions</p>
              <p className="text-xs text-amber-950 mt-0.5">{record.safetyPrecautions}</p>
            </div>
          )}

          {record.reuseIdeas.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-700">Reuse Ideas</p>
              <ul className="list-disc list-inside text-slate-600 mt-1 space-y-1">
                {record.reuseIdeas.map((idea, idx) => (
                  <li key={idx}>{idea}</li>
                ))}
              </ul>
            </div>
          )}

          {record.environmentalBenefits && (
            <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg">
              <p className="text-xs font-semibold text-emerald-900">Environmental Impact</p>
              <p className="text-xs text-emerald-950 mt-0.5">{record.environmentalBenefits}</p>
            </div>
          )}

          {record.notes && (
            <p className="text-xs text-slate-500">Notes: {record.notes}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => onOpenDisposalGuide(record)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            Open Disposal Guide
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaved}
              style={{ backgroundColor: isSaved ? undefined : primaryColor }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                isSaved
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200 cursor-default'
                  : 'text-white hover:opacity-95'
              }`}
            >
              {isSaved ? <CheckCircle2 className="w-4 h-4" /> : <BookmarkPlus className="w-4 h-4" />}
              {isSaved ? 'Saved in History' : 'Save to My History'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
