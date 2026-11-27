import { ChatMessage, WasteAnalysisResult } from '../types';

export interface IdentifyWastePayload {
  imageBase64: string;
  mimeType: string;
  categories: string[];
  localGuidelines: string;
  customPrompt?: string;
}

export async function identifyWasteImage(payload: IdentifyWastePayload): Promise<WasteAnalysisResult> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 75_000);

  try {
    const response = await fetch('/api/identify-waste', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const rawText = await response.text();
    let parsed: Record<string, unknown> = {};
    if (rawText) {
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        if (!response.ok) {
          throw new Error(`AI analysis failed (${response.status}). Please try again.`);
        }
        throw new Error('Received an unexpected response from the server while waking up. Please click Retry.');
      }
    }

    if (!response.ok) {
      const errMsg = typeof parsed.error === 'string' ? parsed.error : '';
      throw new Error(errMsg || `AI analysis failed (${response.status}). Please try again.`);
    }

    if (
      !parsed ||
      (parsed.status !== 'identified' && parsed.status !== 'unclear' && parsed.status !== 'not_waste') ||
      !parsed.primaryItem ||
      typeof parsed.primaryItem !== 'object'
    ) {
      throw new Error('The AI response was incomplete. Please try analysing the image again.');
    }

    return parsed as unknown as WasteAnalysisResult;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('AI analysis timed out. Try a smaller or clearer image and click Retry.');
    }
    if (err instanceof TypeError) {
      throw new Error('Network error while contacting the EcoSmart AI server. Please check your connection and retry.');
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function sendEcoBotMessage(params: {
  message: string;
  history: ChatMessage[];
  localGuidelines: string;
  statsSummary: string;
}): Promise<string> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `EcoBot request failed (${response.status}). Please try again.`);
  }

  return data.reply as string;
}

export async function checkApiHealth(): Promise<{ ok: boolean; aiConfigured: boolean }> {
  try {
    const response = await fetch('/api/health');
    if (!response.ok) {
      return { ok: false, aiConfigured: false };
    }
    return response.json();
  } catch {
    return { ok: false, aiConfigured: false };
  }
}
