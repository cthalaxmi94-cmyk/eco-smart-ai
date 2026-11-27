import {
  DEFAULT_PROJECT_DOCS,
  DEFAULT_SETTINGS,
  SAMPLE_WASTE_RECORDS,
} from '../data/defaults';
import { AppSettings, ChatMessage, ProjectDocSection, WasteRecord } from '../types';

const KEYS = {
  RECORDS: 'ecosmart_records_v1',
  SETTINGS: 'ecosmart_settings_v1',
  CHAT: 'ecosmart_chat_v1',
  DOCS: 'ecosmart_docs_v1',
  QUIZ_BEST: 'ecosmart_quiz_best_v1',
} as const;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function getStorageModeLabel(): string {
  return 'Browser Local Storage (Prototype)';
}

export function loadRecords(): WasteRecord[] {
  const data = safeRead<WasteRecord[]>(KEYS.RECORDS, []);
  return Array.isArray(data) ? data : [];
}

export function saveRecords(records: WasteRecord[]): boolean {
  if (safeWrite(KEYS.RECORDS, records)) {
    return true;
  }
  // If base64 thumbnails exceed browser localStorage quota (~5MB), strip older previews first
  const keepLatestOnly = records.map((r, idx) => (idx === 0 ? r : { ...r, imagePreview: undefined }));
  if (safeWrite(KEYS.RECORDS, keepLatestOnly)) {
    return true;
  }
  const strippedAll = records.map((r) => ({ ...r, imagePreview: undefined }));
  return safeWrite(KEYS.RECORDS, strippedAll);
}

export function addWasteRecordUnique(
  existing: WasteRecord[],
  nextRecord: WasteRecord
): { records: WasteRecord[]; duplicateDetected: boolean } {
  // Prevent accidental double-saves of the exact same item within 60 seconds
  const nextTime = new Date(nextRecord.createdAt).getTime();
  const isDuplicate = existing.some((r) => {
    if (r.id === nextRecord.id) return true;
    const diffMs = Math.abs(new Date(r.createdAt).getTime() - nextTime);
    return (
      diffMs < 60_000 &&
      r.itemName.trim().toLowerCase() === nextRecord.itemName.trim().toLowerCase() &&
      r.category === nextRecord.category &&
      r.isSample === nextRecord.isSample
    );
  });

  if (isDuplicate) {
    return { records: existing, duplicateDetected: true };
  }

  const updated = [nextRecord, ...existing];
  saveRecords(updated);
  return { records: updated, duplicateDetected: false };
}

export function loadSampleRecordsIntoStore(existing: WasteRecord[]): WasteRecord[] {
  const userOnly = existing.filter((r) => !r.isSample);
  const merged = [...userOnly, ...SAMPLE_WASTE_RECORDS].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  saveRecords(merged);
  return merged;
}

export function clearSampleRecordsFromStore(existing: WasteRecord[]): WasteRecord[] {
  const userOnly = existing.filter((r) => !r.isSample);
  saveRecords(userOnly);
  return userOnly;
}

export function loadSettings(): AppSettings {
  const saved = safeRead<Partial<AppSettings>>(KEYS.SETTINGS, {});
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    dashboardPrefs: {
      ...DEFAULT_SETTINGS.dashboardPrefs,
      ...(saved.dashboardPrefs ?? {}),
      dailyIdentifyGoal:
        typeof saved.dashboardPrefs?.dailyIdentifyGoal === 'number' &&
        saved.dashboardPrefs.dailyIdentifyGoal >= 1
          ? Math.round(saved.dashboardPrefs.dailyIdentifyGoal)
          : DEFAULT_SETTINGS.dashboardPrefs.dailyIdentifyGoal,
      dailyRecycleGoal:
        typeof saved.dashboardPrefs?.dailyRecycleGoal === 'number' &&
        saved.dashboardPrefs.dailyRecycleGoal >= 1
          ? Math.round(saved.dashboardPrefs.dailyRecycleGoal)
          : DEFAULT_SETTINGS.dashboardPrefs.dailyRecycleGoal,
    },
    dailyReminder: {
      enabled: Boolean(saved.dailyReminder?.enabled),
      time:
        typeof saved.dailyReminder?.time === 'string' &&
        /^\d{2}:\d{2}$/.test(saved.dailyReminder.time)
          ? saved.dailyReminder.time
          : DEFAULT_SETTINGS.dailyReminder.time,
      lastNotifiedDate:
        typeof saved.dailyReminder?.lastNotifiedDate === 'string'
          ? saved.dailyReminder.lastNotifiedDate
          : undefined,
    },
    navLabels: {
      ...DEFAULT_SETTINGS.navLabels,
      ...(saved.navLabels ?? {}),
    },
    categories:
      Array.isArray(saved.categories) && saved.categories.length > 0
        ? saved.categories
        : DEFAULT_SETTINGS.categories,
    disposalConfigs:
      Array.isArray(saved.disposalConfigs) && saved.disposalConfigs.length > 0
        ? saved.disposalConfigs
        : DEFAULT_SETTINGS.disposalConfigs,
    sustainabilityTips:
      Array.isArray(saved.sustainabilityTips) && saved.sustainabilityTips.length > 0
        ? saved.sustainabilityTips
        : DEFAULT_SETTINGS.sustainabilityTips,
  };
}

export function saveSettings(settings: AppSettings): boolean {
  return safeWrite(KEYS.SETTINGS, settings);
}

export function resetSettings(): AppSettings {
  saveSettings(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

export function loadChatHistory(): ChatMessage[] {
  const saved = safeRead<ChatMessage[]>(KEYS.CHAT, []);
  return Array.isArray(saved) ? saved : [];
}

export function saveChatHistory(messages: ChatMessage[]): boolean {
  return safeWrite(KEYS.CHAT, messages);
}

export function loadProjectDocs(): ProjectDocSection[] {
  const saved = safeRead<ProjectDocSection[]>(KEYS.DOCS, []);
  return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_PROJECT_DOCS;
}

export function saveProjectDocs(docs: ProjectDocSection[]): boolean {
  return safeWrite(KEYS.DOCS, docs);
}

export function resetProjectDocs(): ProjectDocSection[] {
  saveProjectDocs(DEFAULT_PROJECT_DOCS);
  return DEFAULT_PROJECT_DOCS;
}

export function loadQuizBestScore(): number | null {
  return safeRead<number | null>(KEYS.QUIZ_BEST, null);
}

export function saveQuizBestScore(score: number): void {
  safeWrite(KEYS.QUIZ_BEST, score);
}

export function exportRecordsToCsv(records: WasteRecord[], filename?: string): number {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const resolvedFilename = filename || `ecosmart-waste-history-${dateStamp}.csv`;

  const headers = [
    'Record ID',
    'Date & Time',
    'Source Type',
    'Item Name',
    'Category',
    'Material Type',
    'Description',
    'Confidence',
    'Recyclable',
    'Reusable',
    'Special Disposal Required',
    'Bin Category',
    'Recommended Disposal Method',
    'Disposal Steps',
    'Recycling Instructions',
    'Safety Precautions',
    'Local Considerations',
    'Reuse Ideas',
    'Preparation Before Recycling',
    'Environmental Benefits',
    'Additional Detected Items',
    'Notes',
  ];

  const escapeCell = (value: unknown): string => {
    let str = String(value ?? '');
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = records.map((r) => [
    r.id,
    new Date(r.createdAt).toLocaleString(),
    r.isSample ? 'Sample Data' : 'User Analysis',
    r.itemName,
    r.category,
    r.materialType,
    r.description ?? '',
    r.confidenceLevel,
    r.recyclable ? 'Yes' : 'No',
    r.reusable ? 'Yes' : 'No',
    r.specialDisposalRequired ? 'Yes' : 'No',
    r.binCategory,
    r.recommendedDisposalMethod,
    (r.disposalSteps ?? []).join(' | '),
    r.recyclingInstructions ?? '',
    r.safetyPrecautions ?? '',
    r.localConsiderations ?? '',
    (r.reuseIdeas ?? []).join(' | '),
    r.preparationBeforeRecycling ?? '',
    r.environmentalBenefits ?? '',
    (r.additionalItems ?? []).map((item) => `${item.name} (${item.category})`).join(' | '),
    r.notes ?? '',
  ]);

  const csvContent = `\uFEFF${[
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\r\n')}`;

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = resolvedFilename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return records.length;
}
