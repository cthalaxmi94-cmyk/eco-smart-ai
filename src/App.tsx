import React, { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Camera,
  Compass,
  Recycle,
  MessageSquare,
  BarChart3,
  History,
  BookOpen,
  FileText,
  FolderKanban,
  Settings as SettingsIcon,
  Menu,
  X,
  Play,
} from 'lucide-react';
import { THEME_PALETTES } from './data/defaults';
import {
  addWasteRecordUnique,
  clearSampleRecordsFromStore,
  loadChatHistory,
  loadProjectDocs,
  loadRecords,
  loadSampleRecordsIntoStore,
  loadSettings,
  resetProjectDocs,
  resetSettings,
  saveChatHistory,
  saveProjectDocs,
  saveRecords,
  saveSettings,
} from './services/storage';
import {
  computeTodayGoalProgress,
  getLocalDateKey,
  getNotificationPermission,
  parseTimeToMinutes,
  sendDailyGoalNotification,
} from './services/notifications';
import {
  AppSettings,
  ChatMessage,
  NavPage,
  ProjectDocSection,
  WasteAnalysisResult,
  WasteRecord,
} from './types';
import { EcoSmartLogo } from './components/EcoSmartLogo';
import { DemoModeBar } from './components/DemoModeBar';
import { HomeDashboard } from './components/HomeDashboard';
import { IdentifyWaste } from './components/IdentifyWaste';
import { SmartDisposalGuide } from './components/SmartDisposalGuide';
import { ReuseAndRecycling } from './components/ReuseAndRecycling';
import { EcoBotChat } from './components/EcoBotChat';
import { WasteAnalytics } from './components/WasteAnalytics';
import { WasteHistory } from './components/WasteHistory';
import { ReportsPage } from './components/ReportsPage';
import { SustainabilityTips } from './components/SustainabilityTips';
import { ProjectDocsPage } from './components/ProjectDocsPage';
import { SettingsPage } from './components/SettingsPage';
import { SharedRecordModal } from './components/SharedRecordModal';
import {
  clearShareParamFromUrl,
  decodeSharedWasteRecord,
  extractShareTokenFromLocation,
} from './services/shareRecord';

interface NavItem {
  id: NavPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'core' | 'insights' | 'config';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Home Dashboard', icon: LayoutDashboard, group: 'core' },
  { id: 'identify', label: 'Identify Waste', icon: Camera, group: 'core' },
  { id: 'disposal', label: 'Smart Disposal Guide', icon: Compass, group: 'core' },
  { id: 'reuse', label: 'Reuse and Recycling', icon: Recycle, group: 'core' },
  { id: 'chatbot', label: 'AI Recycling Assistant', icon: MessageSquare, group: 'core' },
  { id: 'analytics', label: 'Waste Analytics', icon: BarChart3, group: 'insights' },
  { id: 'history', label: 'Waste History', icon: History, group: 'insights' },
  { id: 'reports', label: 'Reports', icon: FileText, group: 'insights' },
  { id: 'tips', label: 'Sustainability Tips', icon: BookOpen, group: 'config' },
  { id: 'docs', label: 'Project Information', icon: FolderKanban, group: 'config' },
  { id: 'settings', label: 'Settings', icon: SettingsIcon, group: 'config' },
];

export default function App() {
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [records, setRecords] = useState<WasteRecord[]>(() => loadRecords());
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => loadChatHistory());
  const [projectDocs, setProjectDocs] = useState<ProjectDocSection[]>(() => loadProjectDocs());

  const [latestAnalysis, setLatestAnalysis] = useState<WasteAnalysisResult | null>(null);
  const [selectedRecord, setSelectedRecord] = useState<WasteRecord | null>(null);
  const [sharedRecord, setSharedRecord] = useState<WasteRecord | null>(() =>
    decodeSharedWasteRecord(extractShareTokenFromLocation())
  );

  // Buildathon Demonstration Mode state
  const [demoModeOpen, setDemoModeOpen] = useState(false);
  const [demoStep, setDemoStep] = useState(1);
  const [demoCompleted, setDemoCompleted] = useState<number[]>([1]);

  const activePalette = useMemo(() => {
    const found = THEME_PALETTES.find((p) => p.id === settings.themeId) ?? THEME_PALETTES[0];
    if (found.id === 'custom') {
      return {
        ...found,
        primary: settings.customPrimaryColor || '#14532d',
        accentLight: settings.customAccentColor || '#dcfce7',
      };
    }
    return found;
  }, [settings]);

  React.useEffect(() => {
    document.title = `${settings.appName} — AI-Powered Waste Identification and Recycling Assistant`;
  }, [settings.appName]);

  React.useEffect(() => {
    const syncFromLocation = () => {
      const decoded = decodeSharedWasteRecord(extractShareTokenFromLocation());
      if (decoded) {
        setSharedRecord(decoded);
      }
    };
    window.addEventListener('hashchange', syncFromLocation);
    return () => window.removeEventListener('hashchange', syncFromLocation);
  }, []);

  React.useEffect(() => {
    if (!settings.dailyReminder?.enabled) return;

    const checkAndNotify = () => {
      if (getNotificationPermission() !== 'granted') return;
      const now = new Date();
      const todayKey = getLocalDateKey(now);
      if (settings.dailyReminder.lastNotifiedDate === todayKey) return;

      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const targetMinutes = parseTimeToMinutes(settings.dailyReminder.time);
      if (currentMinutes < targetMinutes) return;

      const progress = computeTodayGoalProgress(
        records,
        settings.dashboardPrefs.dailyIdentifyGoal,
        settings.dashboardPrefs.dailyRecycleGoal
      );

      const sent = sendDailyGoalNotification({
        appName: settings.appName,
        ...progress,
        onFocusClick: () => setActivePage('dashboard'),
      });

      if (sent) {
        const updatedSettings: AppSettings = {
          ...settings,
          dailyReminder: {
            ...settings.dailyReminder,
            lastNotifiedDate: todayKey,
          },
        };
        setSettings(updatedSettings);
        saveSettings(updatedSettings);
      }
    };

    checkAndNotify();
    const intervalId = window.setInterval(checkAndNotify, 30_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        checkAndNotify();
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [settings, records]);

  const getNavLabel = (item: NavItem) => {
    const custom = settings.navLabels?.[item.id]?.trim();
    return custom || item.label;
  };

  const advanceDemoStep = (step: number) => {
    setDemoCompleted((prev) => (prev.includes(step) ? prev : [...prev, step]));
    setDemoStep(step);
  };

  const handleNavigate = (page: NavPage) => {
    setActivePage(page);
    setMobileMenuOpen(false);
    if (page === 'analytics') advanceDemoStep(8);
    if (page === 'disposal') advanceDemoStep(4);
    if (page === 'reuse') advanceDemoStep(5);
    if (page === 'reports') advanceDemoStep(9);
  };

  const handleSaveAnalysis = (record: WasteRecord) => {
    const result = addWasteRecordUnique(records, record);
    setRecords(result.records);
    setSelectedRecord(record);
    return { saved: !result.duplicateDetected, duplicate: result.duplicateDetected };
  };

  const handleUpdateRecord = (updated: WasteRecord) => {
    const next = records.map((r) => (r.id === updated.id ? updated : r));
    setRecords(next);
    saveRecords(next);
  };

  const handleDeleteRecord = (id: string) => {
    const next = records.filter((r) => r.id !== id);
    setRecords(next);
    saveRecords(next);
    if (selectedRecord?.id === id) {
      setSelectedRecord(null);
    }
  };

  const handleLoadSampleData = () => {
    const next = loadSampleRecordsIntoStore(records);
    setRecords(next);
  };

  const handleClearSampleData = () => {
    const next = clearSampleRecordsFromStore(records);
    setRecords(next);
  };

  const handleSaveSettings = (nextSettings: AppSettings) => {
    setSettings(nextSettings);
    saveSettings(nextSettings);
  };

  const handleResetSettings = () => {
    const defaults = resetSettings();
    setSettings(defaults);
  };

  const handleUpdateChat = (nextMessages: ChatMessage[]) => {
    setChatMessages(nextMessages);
    saveChatHistory(nextMessages);
  };

  const handleSaveDocs = (nextDocs: ProjectDocSection[]) => {
    setProjectDocs(nextDocs);
    saveProjectDocs(nextDocs);
  };

  const handleResetDocs = () => {
    const defaults = resetProjectDocs();
    setProjectDocs(defaults);
  };

  const activeNavItem = NAV_ITEMS.find((n) => n.id === activePage) ?? NAV_ITEMS[0];
  const sampleCount = records.filter((r) => r.isSample).length;

  const renderNavList = () => (
    <nav className="space-y-6" aria-label="Main navigation">
      {(
        [
          { key: 'core', heading: 'Assistant' },
          { key: 'insights', heading: 'Data & Reports' },
          { key: 'config', heading: 'Learn & Configure' },
        ] as const
      ).map((group) => (
        <div key={group.key} className="space-y-1">
          <p className="px-3 text-[11px] font-semibold text-slate-400 tracking-wide">
            {group.heading}
          </p>
          {NAV_ITEMS.filter((i) => i.group === group.key).map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                style={
                  isActive
                    ? { backgroundColor: activePalette.accentLight, color: activePalette.primary }
                    : undefined
                }
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{getNavLabel(item)}</span>
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#f7faf8] text-slate-900">
      {/* Buildathon Demonstration Mode Bar */}
      <DemoModeBar
        isOpen={demoModeOpen}
        currentStep={demoStep}
        completedSteps={demoCompleted}
        primaryColor={activePalette.primary}
        onClose={() => setDemoModeOpen(false)}
        onJumpToStep={(step, page) => {
          advanceDemoStep(step);
          setActivePage(page);
        }}
        onResetDemo={() => {
          setDemoStep(1);
          setDemoCompleted([1]);
          setActivePage('dashboard');
        }}
      />

      <div className="flex-1 flex min-h-0">
        {/* Desktop Sidebar */}
        <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 bg-white border-r border-slate-200 shrink-0">
          <div className="px-5 py-5 border-b border-slate-100 flex items-center gap-3">
            <EcoSmartLogo
              primaryColor={activePalette.primary}
              styleVariant={settings.logoStyle}
              size={36}
            />
            <span className="text-lg font-bold tracking-tight text-slate-900 truncate">
              {settings.appName}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-5">{renderNavList()}</div>

          <div className="px-4 py-4 border-t border-slate-100 text-xs text-slate-500">
            <p className="font-medium text-slate-700 truncate">{settings.appName}</p>
            <p className="mt-0.5 line-clamp-2">{settings.tagline}</p>
          </div>
        </aside>

        {/* Mobile Slide-Over Sidebar */}
        {mobileMenuOpen && (
          <div className="no-print fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-900/50"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-slate-200 z-10">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <EcoSmartLogo
                    primaryColor={activePalette.primary}
                    styleVariant={settings.logoStyle}
                    size={32}
                  />
                  <span className="text-base font-bold text-slate-900 truncate">
                    {settings.appName}
                  </span>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-3 py-4">{renderNavList()}</div>
            </aside>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Bar */}
          <header className="no-print bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                  {settings.appName}
                </span>
                <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                  /
                </span>
                <span className="font-semibold text-slate-900 truncate">
                  {getNavLabel(activeNavItem)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={() => setDemoModeOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  demoModeOpen
                    ? 'bg-emerald-950 text-white border-emerald-950'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                Demo Mode
              </button>

              {activePage !== 'identify' && (
                <button
                  onClick={() => handleNavigate('identify')}
                  style={{ backgroundColor: activePalette.primary }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white rounded-lg hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Identify Waste
                </button>
              )}
            </div>
          </header>

          {/* Page Viewport */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto">
              {activePage === 'dashboard' && (
                <HomeDashboard
                  records={records}
                  settings={settings}
                  primaryColor={activePalette.primary}
                  onNavigate={handleNavigate}
                  onLoadSampleData={handleLoadSampleData}
                  onClearSampleData={handleClearSampleData}
                  onUpdateDailyGoals={(dailyIdentifyGoal, dailyRecycleGoal) =>
                    handleSaveSettings({
                      ...settings,
                      dashboardPrefs: {
                        ...settings.dashboardPrefs,
                        dailyIdentifyGoal,
                        dailyRecycleGoal,
                      },
                    })
                  }
                  onUpdateDailyReminder={(enabled, time) => {
                    const now = new Date();
                    const nowMinutes = now.getHours() * 60 + now.getMinutes();
                    const nextTargetMinutes = parseTimeToMinutes(time);
                    const todayKey = getLocalDateKey(now);
                    const shouldClearNotified =
                      enabled &&
                      nextTargetMinutes > nowMinutes &&
                      settings.dailyReminder.lastNotifiedDate === todayKey;

                    handleSaveSettings({
                      ...settings,
                      dailyReminder: {
                        ...settings.dailyReminder,
                        enabled,
                        time,
                        lastNotifiedDate: shouldClearNotified
                          ? undefined
                          : settings.dailyReminder.lastNotifiedDate,
                      },
                    });
                  }}
                  onSelectRecord={(rec) => {
                    setSelectedRecord(rec);
                    handleNavigate('disposal');
                  }}
                />
              )}

              {activePage === 'identify' && (
                <IdentifyWaste
                  settings={settings}
                  primaryColor={activePalette.primary}
                  onSaveAnalysis={handleSaveAnalysis}
                  onNavigate={handleNavigate}
                  onAnalysisCompleted={(res) => setLatestAnalysis(res)}
                  onDemoStepAdvance={advanceDemoStep}
                />
              )}

              {activePage === 'disposal' && (
                <SmartDisposalGuide
                  settings={settings}
                  records={records}
                  latestAnalysis={latestAnalysis}
                  selectedRecord={selectedRecord}
                  onSelectRecord={setSelectedRecord}
                  onNavigate={handleNavigate}
                />
              )}

              {activePage === 'reuse' && (
                <ReuseAndRecycling
                  records={records}
                  latestAnalysis={latestAnalysis}
                  selectedRecord={selectedRecord}
                  onSelectRecord={setSelectedRecord}
                />
              )}

              {activePage === 'chatbot' && (
                <EcoBotChat
                  messages={chatMessages}
                  onUpdateMessages={handleUpdateChat}
                  settings={settings}
                  records={records}
                  primaryColor={activePalette.primary}
                  onDemoStepAdvance={advanceDemoStep}
                />
              )}

              {activePage === 'analytics' && (
                <WasteAnalytics
                  records={records}
                  settings={settings}
                  primaryColor={activePalette.primary}
                  onNavigate={handleNavigate}
                />
              )}

              {activePage === 'history' && (
                <WasteHistory
                  records={records}
                  settings={settings}
                  primaryColor={activePalette.primary}
                  onCreateRecord={(record) => {
                    handleSaveAnalysis(record);
                  }}
                  onUpdateRecord={handleUpdateRecord}
                  onDeleteRecord={handleDeleteRecord}
                  onNavigate={handleNavigate}
                  onPreviewSharedRecord={(rec) => setSharedRecord(rec)}
                />
              )}

              {activePage === 'reports' && (
                <ReportsPage
                  records={records}
                  settings={settings}
                  primaryColor={activePalette.primary}
                  onNavigate={handleNavigate}
                  onDemoStepAdvance={advanceDemoStep}
                />
              )}

              {activePage === 'tips' && (
                <SustainabilityTips
                  settings={settings}
                  primaryColor={activePalette.primary}
                />
              )}

              {activePage === 'docs' && (
                <ProjectDocsPage
                  docs={projectDocs}
                  settings={settings}
                  primaryColor={activePalette.primary}
                  onSaveDocs={handleSaveDocs}
                  onResetDocs={handleResetDocs}
                />
              )}

              {activePage === 'settings' && (
                <SettingsPage
                  settings={settings}
                  primaryColor={activePalette.primary}
                  onSaveSettings={handleSaveSettings}
                  onResetSettings={handleResetSettings}
                  onLoadSampleData={handleLoadSampleData}
                  onClearSampleData={handleClearSampleData}
                  sampleCount={sampleCount}
                  totalCount={records.length}
                />
              )}
            </div>
          </main>
        </div>
      </div>

      {sharedRecord && (
        <SharedRecordModal
          record={sharedRecord}
          primaryColor={activePalette.primary}
          alreadySaved={records.some((r) => r.id === sharedRecord.id)}
          onSaveToHistory={(rec) => {
            handleSaveAnalysis(rec);
          }}
          onOpenDisposalGuide={(rec) => {
            setSelectedRecord(rec);
            setSharedRecord(null);
            clearShareParamFromUrl();
            handleNavigate('disposal');
          }}
          onClose={() => {
            setSharedRecord(null);
            clearShareParamFromUrl();
          }}
        />
      )}
    </div>
  );
}
