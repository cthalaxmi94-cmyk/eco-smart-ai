import React, { useState } from 'react';
import { Save, RotateCcw, Plus, Trash2, CheckCircle2, Database } from 'lucide-react';
import { THEME_PALETTES } from '../data/defaults';
import { requestNotificationPermission } from '../services/notifications';
import { getStorageModeLabel } from '../services/storage';
import { AppSettings } from '../types';

interface SettingsPageProps {
  settings: AppSettings;
  primaryColor: string;
  onSaveSettings: (settings: AppSettings) => void;
  onResetSettings: () => void;
  onLoadSampleData: () => void;
  onClearSampleData: () => void;
  sampleCount: number;
  totalCount: number;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  primaryColor,
  onSaveSettings,
  onResetSettings,
  onLoadSampleData,
  onClearSampleData,
  sampleCount,
  totalCount,
}) => {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [newCategory, setNewCategory] = useState('');
  const [newTip, setNewTip] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  React.useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(draft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleAddCategory = () => {
    const trimmed = newCategory.trim();
    if (!trimmed || draft.categories.includes(trimmed)) return;
    setDraft((prev) => ({
      ...prev,
      categories: [...prev.categories, trimmed],
      disposalConfigs: [
        ...prev.disposalConfigs,
        {
          category: trimmed,
          binCategory: 'Verify Local Bin Stream',
          recommendedMethod: `Follow municipal guidance for ${trimmed}.`,
          instructions: 'Check local sorting guidelines before placing in curbside bins.',
          safetyNote: 'Handle safely and avoid mixing with wet organic waste.',
        },
      ],
    }));
    setNewCategory('');
  };

  const handleRemoveCategory = (cat: string) => {
    if (draft.categories.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c !== cat),
      disposalConfigs: prev.disposalConfigs.filter((d) => d.category !== cat),
    }));
  };

  const handleAddTip = () => {
    const trimmed = newTip.trim();
    if (!trimmed) return;
    setDraft((prev) => ({
      ...prev,
      sustainabilityTips: [...prev.sustainabilityTips, trimmed],
    }));
    setNewTip('');
  };

  const handleUpdateDisposal = (
    category: string,
    field: 'binCategory' | 'recommendedMethod' | 'instructions' | 'safetyNote',
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      disposalConfigs: prev.disposalConfigs.map((cfg) =>
        cfg.category === category ? { ...cfg, [field]: value } : cfg
      ),
    }));
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings &amp; Customization</h1>
          <p className="mt-1 text-sm text-slate-600">
            Customize branding, theme colors, waste categories, local disposal rules, sustainability tips, and dashboard display preferences.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onResetSettings}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Defaults
          </button>
          <button
            type="submit"
            style={{ backgroundColor: primaryColor }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg hover:opacity-95 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Save Settings
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-sm text-emerald-950 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Settings saved and applied across EcoSmart AI.</span>
        </div>
      )}

      {/* 1. Branding & Theme */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <h2 className="text-base font-semibold text-slate-900">Application Branding &amp; Theme</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Application Name</label>
            <input
              type="text"
              required
              value={draft.appName}
              onChange={(e) => setDraft({ ...draft, appName: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Logo Icon Style</label>
            <select
              value={draft.logoStyle}
              onChange={(e) =>
                setDraft({ ...draft, logoStyle: e.target.value as AppSettings['logoStyle'] })
              }
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="leaf-recycle">Leaf &amp; Recycling Arrows</option>
              <option value="sprout-circle">Eco Sprout Ring</option>
              <option value="shield-leaf">Sustainability Shield</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tagline</label>
            <input
              type="text"
              value={draft.tagline}
              onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700">Theme Color Palette</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {THEME_PALETTES.map((palette) => (
              <button
                key={palette.id}
                type="button"
                onClick={() => setDraft({ ...draft, themeId: palette.id })}
                className={`p-3 border rounded-lg text-left transition-colors cursor-pointer ${
                  draft.themeId === palette.id
                    ? 'border-emerald-700 bg-emerald-50/70'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className="w-4 h-4 rounded-sm border border-black/10"
                    style={{
                      backgroundColor:
                        palette.id === 'custom' ? draft.customPrimaryColor : palette.primary,
                    }}
                  />
                  <span className="text-xs font-semibold text-slate-900">{palette.name}</span>
                </div>
                <p className="text-[11px] text-slate-500 font-mono">
                  {palette.id === 'custom' ? draft.customPrimaryColor : palette.primary}
                </p>
              </button>
            ))}
          </div>

          {draft.themeId === 'custom' && (
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <span>Primary Hex:</span>
                <input
                  type="color"
                  value={draft.customPrimaryColor}
                  onChange={(e) => setDraft({ ...draft, customPrimaryColor: e.target.value })}
                  className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
                />
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <span>Light Accent Hex:</span>
                <input
                  type="color"
                  value={draft.customAccentColor}
                  onChange={(e) => setDraft({ ...draft, customAccentColor: e.target.value })}
                  className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {/* 2. Local Waste Guidelines & AI Prompt */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Local Waste-Management Guidelines &amp; AI Prompt</h2>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Local Disposal Guidelines (Passed to AI Identification &amp; EcoBot)
          </label>
          <textarea
            rows={3}
            value={draft.localGuidelines}
            onChange={(e) => setDraft({ ...draft, localGuidelines: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Additional AI Identification Instructions (Optional)
          </label>
          <input
            type="text"
            value={draft.customIdentificationPrompt}
            onChange={(e) => setDraft({ ...draft, customIdentificationPrompt: e.target.value })}
            placeholder="e.g., Prioritize campus compost bin labels when analyzing food packaging"
            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
          />
        </div>
      </div>

      {/* 3. Waste Categories & Disposal Instructions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">Waste Categories &amp; Disposal Rules</h2>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="New category name..."
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
            />
            <button
              type="button"
              onClick={handleAddCategory}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {draft.disposalConfigs.map((cfg) => (
            <div key={cfg.category} className="border border-slate-200 rounded-lg p-4 space-y-2.5 bg-slate-50/40">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">{cfg.category}</span>
                {draft.categories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveCategory(cfg.category)}
                    className="text-xs text-red-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="block text-slate-500 mb-1">Bin Category</label>
                  <input
                    type="text"
                    value={cfg.binCategory}
                    onChange={(e) => handleUpdateDisposal(cfg.category, 'binCategory', e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Recommended Method</label>
                  <input
                    type="text"
                    value={cfg.recommendedMethod}
                    onChange={(e) =>
                      handleUpdateDisposal(cfg.category, 'recommendedMethod', e.target.value)
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded bg-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-slate-500 mb-1">Disposal Instructions</label>
                  <input
                    type="text"
                    value={cfg.instructions}
                    onChange={(e) => handleUpdateDisposal(cfg.category, 'instructions', e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded bg-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-slate-500 mb-1">Safety Precaution Note</label>
                  <input
                    type="text"
                    value={cfg.safetyNote}
                    onChange={(e) => handleUpdateDisposal(cfg.category, 'safetyNote', e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded bg-white"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Sustainability Tips */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">Editable Sustainability Tips</h2>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newTip}
              onChange={(e) => setNewTip(e.target.value)}
              placeholder="Add new sustainability tip..."
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg w-60"
            />
            <button
              type="button"
              onClick={handleAddTip}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Tip
            </button>
          </div>
        </div>
        <div className="space-y-2">
          {draft.sustainabilityTips.map((tip, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={tip}
                onChange={(e) => {
                  const next = [...draft.sustainabilityTips];
                  next[idx] = e.target.value;
                  setDraft({ ...draft, sustainabilityTips: next });
                }}
                className="flex-1 px-3 py-1.5 text-sm border border-slate-200 rounded-lg"
              />
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    sustainabilityTips: draft.sustainabilityTips.filter((_, i) => i !== idx),
                  })
                }
                className="p-1.5 text-slate-500 hover:text-red-700 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 5. Dashboard Display Preferences & Data Management */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Dashboard Display Preferences</h2>
          <div className="space-y-2.5 text-sm">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.dashboardPrefs.showKpiCards}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    dashboardPrefs: { ...draft.dashboardPrefs, showKpiCards: e.target.checked },
                  })
                }
              />
              <span>Show KPI Summary Cards</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.dashboardPrefs.showCategoryChart}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    dashboardPrefs: { ...draft.dashboardPrefs, showCategoryChart: e.target.checked },
                  })
                }
              />
              <span>Show Category Distribution Pie Chart</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.dashboardPrefs.showTrendChart}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    dashboardPrefs: { ...draft.dashboardPrefs, showTrendChart: e.target.checked },
                  })
                }
              />
              <span>Show Weekly/Monthly Activity Bar Chart</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.dashboardPrefs.showRecentActivity}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    dashboardPrefs: { ...draft.dashboardPrefs, showRecentActivity: e.target.checked },
                  })
                }
              />
              <span>Show Recent Analysis History</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.dashboardPrefs.showTipsPanel}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    dashboardPrefs: { ...draft.dashboardPrefs, showTipsPanel: e.target.checked },
                  })
                }
              />
              <span>Show Environmental Awareness Tips</span>
            </label>
            <div className="pt-2 flex items-center gap-3 text-xs">
              <label className="font-semibold text-slate-700" htmlFor="recent-limit-input">
                Recent Activity Items Shown:
              </label>
              <input
                id="recent-limit-input"
                type="number"
                min={1}
                max={20}
                value={draft.dashboardPrefs.recentActivityLimit}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    dashboardPrefs: {
                      ...draft.dashboardPrefs,
                      recentActivityLimit: Math.max(1, Math.min(20, Number(e.target.value) || 6)),
                    },
                  })
                }
                className="w-16 px-2 py-1 border border-slate-200 rounded tabular-nums"
              />
            </div>
            <div className="pt-3 mt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1" htmlFor="settings-daily-identify-goal">
                  Daily Items to Identify Goal
                </label>
                <input
                  id="settings-daily-identify-goal"
                  type="number"
                  min={1}
                  max={100}
                  value={draft.dashboardPrefs.dailyIdentifyGoal ?? 5}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      dashboardPrefs: {
                        ...draft.dashboardPrefs,
                        dailyIdentifyGoal: Math.max(1, Math.min(100, Number(e.target.value) || 5)),
                      },
                    })
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded tabular-nums bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1" htmlFor="settings-daily-recycle-goal">
                  Daily Recyclable Items Goal
                </label>
                <input
                  id="settings-daily-recycle-goal"
                  type="number"
                  min={1}
                  max={100}
                  value={draft.dashboardPrefs.dailyRecycleGoal ?? 3}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      dashboardPrefs: {
                        ...draft.dashboardPrefs,
                        dailyRecycleGoal: Math.max(1, Math.min(100, Number(e.target.value) || 3)),
                      },
                    })
                  }
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded tabular-nums bg-white"
                />
              </div>
            </div>
            <div className="pt-3 mt-2 border-t border-slate-100 space-y-2.5">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.dailyReminder?.enabled ?? false}
                  onChange={(e) => {
                    const nextEnabled = e.target.checked;
                    if (nextEnabled) {
                      void requestNotificationPermission();
                    }
                    setDraft({
                      ...draft,
                      dailyReminder: {
                        ...draft.dailyReminder,
                        enabled: nextEnabled,
                      },
                    });
                  }}
                />
                <span>Enable Daily Browser Goal Reminder</span>
              </label>
              <div className="flex items-center gap-3 text-xs">
                <label className="font-semibold text-slate-700" htmlFor="settings-reminder-time">
                  Daily Reminder Time:
                </label>
                <input
                  id="settings-reminder-time"
                  type="time"
                  value={draft.dailyReminder?.time || '18:00'}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      dailyReminder: {
                        ...draft.dailyReminder,
                        time: e.target.value,
                      },
                    })
                  }
                  className="px-2.5 py-1 border border-slate-200 rounded tabular-nums"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-800" />
            <h2 className="text-base font-semibold text-slate-900">Storage &amp; Sample Data</h2>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Active Database Mode: <span className="font-semibold text-slate-900">{getStorageModeLabel()}</span>. Records persist across page refreshes. Firebase Firestore is not configured in this prototype environment, so browser localStorage is active.
          </p>
          <p className="text-xs text-slate-500 tabular-nums">
            Saved records: {totalCount} total ({sampleCount} sample · {totalCount - sampleCount} user-generated)
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onLoadSampleData}
              className="px-3 py-1.5 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 cursor-pointer"
            >
              {sampleCount > 0 ? 'Reset Sample Records' : 'Load Sample Records'}
            </button>
            {sampleCount > 0 && (
              <button
                type="button"
                onClick={onClearSampleData}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer"
              >
                Clear Sample Data
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 6. Navigation Menu Labels */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Editable Navigation Menu Labels</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {Object.entries(draft.navLabels).map(([key, label]) => (
            <div key={key}>
              <label className="block text-slate-500 mb-1 capitalize">{key}</label>
              <input
                type="text"
                value={label ?? ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    navLabels: { ...draft.navLabels, [key]: e.target.value },
                  })
                }
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
};
