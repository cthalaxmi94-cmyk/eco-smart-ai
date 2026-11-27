export type NavPage =
  | 'dashboard'
  | 'identify'
  | 'disposal'
  | 'reuse'
  | 'chatbot'
  | 'analytics'
  | 'history'
  | 'tips'
  | 'reports'
  | 'docs'
  | 'settings';

export type WasteCategoryName =
  | 'Plastic'
  | 'Paper'
  | 'Metal'
  | 'Glass'
  | 'Organic Waste'
  | 'E-Waste'
  | 'Textile Waste'
  | 'Hazardous Household Waste'
  | 'Other / Unknown'
  | string;

export interface WasteIdentifiedItem {
  name: string;
  category: WasteCategoryName;
  materialType: string;
  description: string;
  confidenceLevel: string;
  recyclable: boolean;
  reusable: boolean;
  specialDisposalRequired: boolean;
}

export interface AdditionalWasteItem {
  name: string;
  category: WasteCategoryName;
  materialType: string;
  recyclable: boolean;
  reusable: boolean;
  specialDisposalRequired: boolean;
  note: string;
}

export interface DisposalRecommendation {
  recommendedMethod: string;
  binCategory: string;
  steps: string[];
  recyclingInstructions: string;
  safetyPrecautions: string;
  localConsiderations: string;
}

export interface ReuseRecommendation {
  canBeReused: boolean;
  canBeRecycled: boolean;
  ideas: string[];
  preparationBeforeRecycling: string;
  environmentalBenefits: string;
  practicalExamples: string[];
}

export interface WasteAnalysisResult {
  status: 'identified' | 'unclear' | 'not_waste';
  statusReason: string;
  primaryItem: WasteIdentifiedItem;
  additionalItems: AdditionalWasteItem[];
  disposalRecommendation: DisposalRecommendation;
  reuseIdeas: ReuseRecommendation;
}

export interface WasteRecord {
  id: string;
  createdAt: string; // ISO timestamp
  itemName: string;
  category: WasteCategoryName;
  materialType: string;
  description: string;
  confidenceLevel: string;
  recyclable: boolean;
  reusable: boolean;
  specialDisposalRequired: boolean;
  recommendedDisposalMethod: string;
  binCategory: string;
  disposalSteps: string[];
  recyclingInstructions: string;
  safetyPrecautions: string;
  localConsiderations: string;
  reuseIdeas: string[];
  preparationBeforeRecycling: string;
  environmentalBenefits: string;
  additionalItems: AdditionalWasteItem[];
  imagePreview?: string; // Optional compressed thumbnail data URL or sample path
  isSample: boolean;
  notes?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ThemePalette {
  id: string;
  name: string;
  primary: string;
  primaryHover: string;
  accentLight: string;
  accentText: string;
}

export interface CategoryDisposalConfig {
  category: string;
  binCategory: string;
  recommendedMethod: string;
  instructions: string;
  safetyNote: string;
}

export interface DashboardPreferences {
  showKpiCards: boolean;
  showCategoryChart: boolean;
  showTrendChart: boolean;
  showRecentActivity: boolean;
  showTipsPanel: boolean;
  recentActivityLimit: number;
  dailyIdentifyGoal: number;
  dailyRecycleGoal: number;
}

export interface DailyReminderSettings {
  enabled: boolean;
  time: string; // HH:MM 24-hour local time
  lastNotifiedDate?: string; // YYYY-MM-DD local date
}

export interface AppSettings {
  appName: string;
  tagline: string;
  logoStyle: 'leaf-recycle' | 'sprout-circle' | 'shield-leaf';
  themeId: string;
  customPrimaryColor: string;
  customAccentColor: string;
  categories: string[];
  disposalConfigs: CategoryDisposalConfig[];
  localGuidelines: string;
  sustainabilityTips: string[];
  customIdentificationPrompt: string;
  dashboardPrefs: DashboardPreferences;
  dailyReminder: DailyReminderSettings;
  navLabels: Partial<Record<NavPage, string>>;
}

export interface ProjectDocSection {
  id: string;
  number: number;
  title: string;
  content: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
}

export interface SampleImageItem {
  id: string;
  label: string;
  categoryHint: string;
  src: string;
  description: string;
}
