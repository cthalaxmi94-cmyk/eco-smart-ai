import { WasteAnalysisResult, WasteRecord } from '../types';
import { encodeWasteRecordToShareUrl } from './shareRecord';

const MAX_BODY_CHARS = 1500;

export interface EmailDraft {
  subject: string;
  body: string;
  sourceLabel: string;
}

export function isValidEmailAddress(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed || trimmed.length > 254) return false;
  return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(trimmed);
}

export function buildMailtoUri(recipientEmail: string, subject: string, body: string): string {
  const cleanRecipient = recipientEmail.trim();
  const safeBody =
    body.length > MAX_BODY_CHARS
      ? `${body.slice(0, MAX_BODY_CHARS - 42).trimEnd()}\n\n... [Summary truncated for email link]`
      : body;

  return `mailto:${encodeURIComponent(cleanRecipient)}?subject=${encodeURIComponent(
    subject.trim()
  )}&body=${encodeURIComponent(safeBody)}`;
}

export function buildWasteRecordEmailDraft(
  record: WasteRecord,
  appName = 'EcoSmart AI'
): EmailDraft {
  const subject = `${appName} – Waste Analysis Report`;
  const formattedDate = new Date(record.createdAt).toLocaleString();

  const recyclingSuggestions: string[] = [];
  if (record.recyclingInstructions) {
    recyclingSuggestions.push(record.recyclingInstructions);
  }
  if (record.preparationBeforeRecycling) {
    recyclingSuggestions.push(`Preparation: ${record.preparationBeforeRecycling}`);
  }
  if (record.reuseIdeas.length > 0) {
    recyclingSuggestions.push(
      `Reuse ideas: ${record.reuseIdeas.slice(0, 3).join('; ')}`
    );
  }

  const lines: string[] = [
    `${appName} – Waste Analysis Report`,
    `Date: ${formattedDate}`,
    `Waste Category: ${record.category}`,
    ``,
    `AI Analysis Result:`,
    `- Identified Item: ${record.itemName}`,
    `- Material Type: ${record.materialType}`,
    `- Confidence: ${record.confidenceLevel}`,
    `- Recyclable: ${record.recyclable ? 'Yes' : 'No'} | Reusable: ${record.reusable ? 'Yes' : 'No'}`,
    `- Special Disposal Required: ${record.specialDisposalRequired ? 'Yes' : 'No'}`,
  ];

  if (record.description) {
    lines.push(`- Summary: ${record.description}`);
  }

  lines.push(
    ``,
    `Disposal Instructions:`,
    `- Recommended Bin: ${record.binCategory}`,
    `- Method: ${record.recommendedDisposalMethod}`
  );

  if (record.disposalSteps.length > 0) {
    record.disposalSteps.slice(0, 4).forEach((step, idx) => {
      lines.push(`${idx + 1}. ${step}`);
    });
  }

  if (record.safetyPrecautions) {
    lines.push(`Safety Precautions: ${record.safetyPrecautions}`);
  }

  lines.push(
    ``,
    `Recycling Suggestions:`,
    recyclingSuggestions.length > 0
      ? recyclingSuggestions.join('\n- ').replace(/^/, '- ')
      : '- Rinse and verify local curbside sorting guidelines before placing in recycling.'
  );

  if (record.notes) {
    lines.push(``, `Notes: ${record.notes}`);
  }

  const shareUrl = encodeWasteRecordToShareUrl(record);
  if (shareUrl.length < 550) {
    lines.push(``, `View interactively: ${shareUrl}`);
  }

  return {
    subject,
    body: lines.join('\n'),
    sourceLabel: `${record.itemName} (${record.category})`,
  };
}

export function buildAnalysisResultEmailDraft(
  result: WasteAnalysisResult,
  appName = 'EcoSmart AI'
): EmailDraft {
  const syntheticRecord: WasteRecord = {
    id: `analysis-${Date.now()}`,
    createdAt: new Date().toISOString(),
    itemName: result.primaryItem.name,
    category: result.primaryItem.category,
    materialType: result.primaryItem.materialType,
    description: result.primaryItem.description,
    confidenceLevel: result.primaryItem.confidenceLevel,
    recyclable: result.primaryItem.recyclable,
    reusable: result.primaryItem.reusable,
    specialDisposalRequired: result.primaryItem.specialDisposalRequired,
    recommendedDisposalMethod: result.disposalRecommendation.recommendedMethod,
    binCategory: result.disposalRecommendation.binCategory,
    disposalSteps: result.disposalRecommendation.steps,
    recyclingInstructions: result.disposalRecommendation.recyclingInstructions,
    safetyPrecautions: result.disposalRecommendation.safetyPrecautions,
    localConsiderations: result.disposalRecommendation.localConsiderations,
    reuseIdeas: result.reuseIdeas.ideas,
    preparationBeforeRecycling: result.reuseIdeas.preparationBeforeRecycling,
    environmentalBenefits: result.reuseIdeas.environmentalBenefits,
    additionalItems: result.additionalItems,
    isSample: false,
  };

  return buildWasteRecordEmailDraft(syntheticRecord, appName);
}

export interface SummaryReportMailtoParams {
  appName: string;
  reportTitle: string;
  reportType: 'summary' | 'category' | 'monthly' | 'recycling' | 'insights';
  dateFilter: 'all' | '7d' | '30d';
  sourceFilter: 'all' | 'user' | 'sample';
  localGuidelines: string;
  stats: {
    total: number;
    recyclable: number;
    reusable: number;
    special: number;
    userRecords: number;
    sampleRecords: number;
    categoryRows: { category: string; total: number; recyclable: number; reusable: number; special: number }[];
    monthRows: { month: string; total: number; recyclable: number; reusable: number }[];
  };
  scopedRecords: WasteRecord[];
}

export function buildSummaryReportEmailDraft({
  appName,
  reportTitle,
  reportType,
  dateFilter,
  sourceFilter,
  localGuidelines,
  stats,
  scopedRecords,
}: SummaryReportMailtoParams): EmailDraft {
  const subject = `${appName} – Waste Analysis Report`;
  const scopeDate =
    dateFilter === 'all' ? 'All Time' : dateFilter === '7d' ? 'Last 7 Days' : 'Last 30 Days';
  const scopeSource =
    sourceFilter === 'all'
      ? 'All Sources'
      : sourceFilter === 'user'
        ? 'User Analysis Only'
        : 'Sample Data Only';

  const recyclablePct = stats.total > 0 ? Math.round((stats.recyclable / stats.total) * 100) : 0;
  const reusablePct = stats.total > 0 ? Math.round((stats.reusable / stats.total) * 100) : 0;
  const categoriesCovered = stats.categoryRows.map((c) => `${c.category} (${c.total})`).join(', ');

  const lines: string[] = [
    `${appName} – ${reportTitle}`,
    `Date: ${new Date().toLocaleString()}`,
    `Scope: ${scopeDate} | ${scopeSource} (${stats.userRecords} User, ${stats.sampleRecords} Sample)`,
    `Waste Categories: ${categoriesCovered || 'None recorded'}`,
    ``,
    `Report Summary:`,
    `- Total Items Analysed: ${stats.total}`,
    `- Recyclable Items: ${stats.recyclable} (${recyclablePct}% recovery rate)`,
    `- Reusable Items: ${stats.reusable} (${reusablePct}% reuse potential)`,
    `- Special Disposal Required: ${stats.special}`,
  ];

  if (reportType === 'category' && stats.categoryRows.length > 0) {
    lines.push(``, `Category Breakdown:`);
    stats.categoryRows.slice(0, 8).forEach((row) => {
      lines.push(
        `- ${row.category}: ${row.total} items (${row.recyclable} recyclable, ${row.reusable} reusable, ${row.special} special)`
      );
    });
  } else if (reportType === 'monthly' && stats.monthRows.length > 0) {
    lines.push(``, `Monthly Activity:`);
    stats.monthRows.slice(0, 6).forEach((row) => {
      lines.push(`- ${row.month}: ${row.total} analysed (${row.recyclable} recyclable, ${row.reusable} reusable)`);
    });
  } else if (scopedRecords.length > 0) {
    lines.push(
      ``,
      `Recent AI Analysis Results (${Math.min(6, scopedRecords.length)} of ${scopedRecords.length}):`
    );
    scopedRecords.slice(0, 6).forEach((r, idx) => {
      lines.push(
        `${idx + 1}. ${r.itemName} [${r.category}] — ${r.binCategory} (${
          r.recyclable ? 'Recyclable' : 'Non-recyclable'
        })`
      );
    });
  }

  lines.push(
    ``,
    `Disposal Instructions & Recycling Suggestions:`,
    `- ${localGuidelines}`,
    `- Prioritize clean sorting of recyclable containers (${recyclablePct}% of logged items) and reuse eligible items (${reusablePct}%) before disposal.`
  );

  return {
    subject,
    body: lines.join('\n'),
    sourceLabel: reportTitle,
  };
}
