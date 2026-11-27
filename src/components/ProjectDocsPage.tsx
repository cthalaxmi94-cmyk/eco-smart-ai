import React, { useState } from 'react';
import { Download, Printer, RotateCcw, Save, CheckCircle2, FileText } from 'lucide-react';
import { AppSettings, ProjectDocSection } from '../types';

interface ProjectDocsPageProps {
  docs: ProjectDocSection[];
  settings: AppSettings;
  primaryColor: string;
  onSaveDocs: (docs: ProjectDocSection[]) => void;
  onResetDocs: () => void;
}

export const ProjectDocsPage: React.FC<ProjectDocsPageProps> = ({
  docs,
  settings,
  primaryColor,
  onSaveDocs,
  onResetDocs,
}) => {
  const [draftDocs, setDraftDocs] = useState<ProjectDocSection[]>(docs);
  const [activeId, setActiveId] = useState<string>(docs[0]?.id ?? 'doc-1');
  const [savedToast, setSavedToast] = useState(false);

  const activeSection = draftDocs.find((d) => d.id === activeId) ?? draftDocs[0];

  const handleUpdateSection = (id: string, field: 'title' | 'content', value: string) => {
    setDraftDocs((prev) => prev.map((sec) => (sec.id === id ? { ...sec, [field]: value } : sec)));
    setSavedToast(false);
  };

  const handleSaveAll = () => {
    onSaveDocs(draftDocs);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  };

  const handleReset = () => {
    onResetDocs();
    setSavedToast(false);
  };

  // Sync draft when docs reset externally
  React.useEffect(() => {
    setDraftDocs(docs);
  }, [docs]);

  const handleExportMarkdown = () => {
    const markdown = [
      `# ${settings.appName} — Project Documentation`,
      `> ${settings.tagline}`,
      '',
      ...draftDocs.map((sec) => `## ${sec.number}. ${sec.title}\n\n${sec.content}\n`),
    ].join('\n');

    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ecosmart-ai-project-documentation.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="no-print bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Project Information &amp; Documentation</h1>
          <p className="mt-1 text-sm text-slate-600">
            All 23 Buildathon project documentation templates are editable, saved persistently, and ready to export or print.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Markdown
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print All
          </button>
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Templates
          </button>
          <button
            onClick={handleSaveAll}
            style={{ backgroundColor: primaryColor }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Save Docs
          </button>
        </div>
      </div>

      {savedToast && (
        <div className="no-print bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-sm text-emerald-950 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Project documentation changes saved to local storage.</span>
        </div>
      )}

      {/* Interactive Editor Layout (Screen) */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-3 max-h-[640px] overflow-y-auto space-y-1">
          {draftDocs.map((sec) => (
            <button
              key={sec.id}
              onClick={() => setActiveId(sec.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center gap-2 cursor-pointer ${
                sec.id === activeSection?.id
                  ? 'bg-emerald-50 text-emerald-950 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="font-mono text-xs text-slate-400 tabular-nums w-6 shrink-0">
                {String(sec.number).padStart(2, '0')}.
              </span>
              <span className="truncate">{sec.title}</span>
            </button>
          ))}
        </div>

        {activeSection && (
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
              <FileText className="w-4 h-4" />
              <span>Section {activeSection.number} of {draftDocs.length}</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Section Title</label>
              <input
                type="text"
                value={activeSection.title}
                onChange={(e) => handleUpdateSection(activeSection.id, 'title', e.target.value)}
                className="w-full px-3.5 py-2 text-base font-semibold border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Section Content</label>
              <textarea
                rows={14}
                value={activeSection.content}
                onChange={(e) => handleUpdateSection(activeSection.id, 'content', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm leading-relaxed border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
              <span>Click Save Docs at the top right to persist edits.</span>
              <button
                onClick={handleSaveAll}
                className="font-semibold text-emerald-800 hover:underline cursor-pointer"
              >
                Save Section
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Print-Only Full Document View */}
      <div className="hidden print:block print-container space-y-6">
        <div className="border-b border-slate-300 pb-4">
          <h1 className="text-2xl font-bold">{settings.appName} — Project Documentation</h1>
          <p className="text-sm text-slate-600">{settings.tagline}</p>
        </div>
        {draftDocs.map((sec) => (
          <div key={sec.id} className="space-y-1.5 break-inside-avoid">
            <h2 className="text-base font-bold">
              {sec.number}. {sec.title}
            </h2>
            <p className="text-sm whitespace-pre-wrap leading-relaxed">{sec.content}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
