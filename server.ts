import 'dotenv/config';
import crypto from 'crypto';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

interface CachedAnalysis {
  payload: ReturnType<typeof normalizeAnalysisPayload>;
  expiresAt: number;
}

const analysisCache = new Map<string, CachedAnalysis>();
const ANALYSIS_CACHE_TTL_MS = 60 * 60 * 1000;
const ANALYSIS_CACHE_MAX_ENTRIES = 50;

function getCachedAnalysis(key: string) {
  const entry = analysisCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    analysisCache.delete(key);
    return null;
  }
  return entry.payload;
}

function setCachedAnalysis(key: string, payload: ReturnType<typeof normalizeAnalysisPayload>) {
  if (analysisCache.size >= ANALYSIS_CACHE_MAX_ENTRIES) {
    const oldestKey = analysisCache.keys().next().value;
    if (oldestKey) analysisCache.delete(oldestKey);
  }
  analysisCache.set(key, { payload, expiresAt: Date.now() + ANALYSIS_CACHE_TTL_MS });
}

function isQuotaOrRateLimitError(error: unknown): boolean {
  const errMsg = error instanceof Error ? error.message : String(error);
  return errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('429') || errMsg.includes('quota');
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolvePort(): number {
  const portArgIdx = process.argv.indexOf('--port');
  if (portArgIdx !== -1 && process.argv[portArgIdx + 1]) {
    const parsed = Number(process.argv[portArgIdx + 1]);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  const eqArg = process.argv.find((a) => a.startsWith('--port='));
  if (eqArg) {
    const parsed = Number(eqArg.split('=')[1]);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  if (process.env.NODE_ENV !== 'production') {
    return Number(process.env.DEFAULT_APP_PORT) || 3000;
  }
  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  if (Number.isFinite(envPort) && envPort > 0 && envPort !== nginxPort) {
    return envPort;
  }
  return Number(process.env.DEFAULT_APP_PORT) || 3000;
}

const PORT = resolvePort();
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const MAX_BASE64_BYTES = 10 * 1024 * 1024; // 10MB decoded limit

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastError: unknown;
  const startedAt = Date.now();
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      const isTransient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('502') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('fetch failed') ||
        msg.includes('ECONNRESET') ||
        msg.includes('ETIMEDOUT');
      if (!isTransient || attempt === maxRetries || Date.now() - startedAt > 25_000) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

function extractJsonObject(rawText: string): Record<string, unknown> {
  const stripped = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(stripped) as Record<string, unknown>;
  } catch {
    const start = stripped.indexOf('{');
    const end = stripped.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(stripped.slice(start, end + 1)) as Record<string, unknown>;
    }
    throw new Error('INVALID_JSON_RESPONSE');
  }
}

function normalizeAnalysisPayload(raw: Record<string, unknown>) {
  const statusVal =
    raw.status === 'identified' || raw.status === 'unclear' || raw.status === 'not_waste'
      ? raw.status
      : 'unclear';

  const primary = (raw.primaryItem && typeof raw.primaryItem === 'object'
    ? raw.primaryItem
    : {}) as Record<string, unknown>;
  const disposal = (raw.disposalRecommendation && typeof raw.disposalRecommendation === 'object'
    ? raw.disposalRecommendation
    : {}) as Record<string, unknown>;
  const reuse = (raw.reuseIdeas && typeof raw.reuseIdeas === 'object'
    ? raw.reuseIdeas
    : {}) as Record<string, unknown>;

  return {
    status: statusVal,
    statusReason: typeof raw.statusReason === 'string' ? raw.statusReason : '',
    primaryItem: {
      name: typeof primary.name === 'string' ? primary.name : 'Unclassified Item',
      category: typeof primary.category === 'string' ? primary.category : 'Other / Unknown',
      materialType: typeof primary.materialType === 'string' ? primary.materialType : 'Unknown Material',
      description: typeof primary.description === 'string' ? primary.description : '',
      confidenceLevel: typeof primary.confidenceLevel === 'string' ? primary.confidenceLevel : 'Moderate',
      recyclable: Boolean(primary.recyclable),
      reusable: Boolean(primary.reusable),
      specialDisposalRequired: Boolean(primary.specialDisposalRequired),
    },
    additionalItems: Array.isArray(raw.additionalItems)
      ? raw.additionalItems.map((item) => {
          const i = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
          return {
            name: typeof i.name === 'string' ? i.name : 'Additional Item',
            category: typeof i.category === 'string' ? i.category : 'Other / Unknown',
            materialType: typeof i.materialType === 'string' ? i.materialType : 'Unknown',
            recyclable: Boolean(i.recyclable),
            reusable: Boolean(i.reusable),
            specialDisposalRequired: Boolean(i.specialDisposalRequired),
            note: typeof i.note === 'string' ? i.note : '',
          };
        })
      : [],
    disposalRecommendation: {
      recommendedMethod:
        typeof disposal.recommendedMethod === 'string'
          ? disposal.recommendedMethod
          : 'Follow local municipal waste guidelines.',
      binCategory:
        typeof disposal.binCategory === 'string' ? disposal.binCategory : 'Verify Local Bin',
      steps: Array.isArray(disposal.steps)
        ? disposal.steps.filter((s): s is string => typeof s === 'string')
        : [],
      recyclingInstructions:
        typeof disposal.recyclingInstructions === 'string' ? disposal.recyclingInstructions : '',
      safetyPrecautions:
        typeof disposal.safetyPrecautions === 'string'
          ? disposal.safetyPrecautions
          : 'Handle sharp edges, batteries, and chemical residues safely.',
      localConsiderations:
        typeof disposal.localConsiderations === 'string'
          ? disposal.localConsiderations
          : 'Check local municipal rules for acceptance.',
    },
    reuseIdeas: {
      canBeReused: Boolean(reuse.canBeReused),
      canBeRecycled: Boolean(reuse.canBeRecycled),
      ideas: Array.isArray(reuse.ideas)
        ? reuse.ideas.filter((s): s is string => typeof s === 'string')
        : [],
      preparationBeforeRecycling:
        typeof reuse.preparationBeforeRecycling === 'string' ? reuse.preparationBeforeRecycling : '',
      environmentalBenefits:
        typeof reuse.environmentalBenefits === 'string' ? reuse.environmentalBenefits : '',
      practicalExamples: Array.isArray(reuse.practicalExamples)
        ? reuse.practicalExamples.filter((s): s is string => typeof s === 'string')
        : [],
    },
  };
}

function formatGeminiError(error: unknown): { status: number; message: string; code: string } {
  const errMsg = error instanceof Error ? error.message : String(error);
  if (errMsg === 'GEMINI_API_KEY_MISSING') {
    return {
      status: 500,
      code: 'API_KEY_MISSING',
      message: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to run live AI analysis.',
    };
  }
  if (
    errMsg.includes('PERMISSION_DENIED') ||
    errMsg.includes('API_KEY_INVALID') ||
    errMsg.includes('API key not valid')
  ) {
    return {
      status: 403,
      code: 'API_KEY_INVALID',
      message: 'The Gemini API key could not be authorized. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (errMsg.includes('INVALID_ARGUMENT') || errMsg.includes('Unable to process input image')) {
    return {
      status: 400,
      code: 'INVALID_IMAGE_INPUT',
      message: 'The uploaded image could not be processed by Gemini AI. Please try another clear JPEG, PNG, or WebP photo.',
    };
  }
  if (isQuotaOrRateLimitError(error)) {
    const isDailyQuota =
      errMsg.includes('PerDay') ||
      errMsg.includes('FreeTier') ||
      errMsg.includes('requests per day');
    if (isDailyQuota) {
      return {
        status: 429,
        code: 'QUOTA_EXCEEDED',
        message:
          'The daily free-tier Gemini API quota has been reached for this project. Open Settings > Secrets in AI Studio to select a billing-enabled Gemini API key for higher limits, or try again after the daily quota resets.',
      };
    }
    return {
      status: 429,
      code: 'RATE_LIMITED',
      message: 'AI service rate limit reached. Please wait a moment and try again.',
    };
  }
  if (errMsg === 'INVALID_JSON_RESPONSE') {
    return {
      status: 500,
      code: 'INVALID_AI_FORMAT',
      message: 'The AI response could not be parsed cleanly. Please retry the image analysis.',
    };
  }
  return {
    status: 500,
    code: 'AI_SERVICE_ERROR',
    message: 'Unable to complete AI analysis right now. Please check your connection and try again.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const hasKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
    res.json({ ok: true, aiConfigured: hasKey });
  });

  app.post('/api/identify-waste', async (req: Request, res: Response) => {
    try {
      const {
        imageBase64,
        mimeType,
        categories,
        localGuidelines,
        customPrompt,
      } = req.body ?? {};

      if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
        res.status(400).json({ error: 'Please upload a valid image before running analysis.' });
        return;
      }

      const normalizedMime = typeof mimeType === 'string' ? mimeType.toLowerCase().trim() : '';
      if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
        res.status(400).json({ error: 'Unsupported image format. Please upload a JPEG, PNG, WebP, or GIF image.' });
        return;
      }

      const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '').trim();
      if (!cleanBase64) {
        res.status(400).json({ error: 'The uploaded image data is empty or invalid. Please select another image.' });
        return;
      }
      const approxBytes = Math.floor((cleanBase64.length * 3) / 4);
      if (approxBytes > MAX_BASE64_BYTES) {
        res.status(400).json({ error: 'Image file exceeds the 10 MB limit. Please upload a smaller image.' });
        return;
      }

      const validCategories = Array.isArray(categories) && categories.length > 0
        ? categories.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
        : [
            'Plastic',
            'Paper',
            'Metal',
            'Glass',
            'Organic Waste',
            'E-Waste',
            'Textile Waste',
            'Hazardous Household Waste',
            'Other / Unknown',
          ];

      const cacheKey = crypto
        .createHash('sha256')
        .update(
          JSON.stringify({
            image: cleanBase64,
            mime: normalizedMime,
            categories: validCategories,
            localGuidelines: String(localGuidelines ?? '').slice(0, 600),
            customPrompt: String(customPrompt ?? '').slice(0, 400),
          })
        )
        .digest('hex');

      const cached = getCachedAnalysis(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }

      const ai = getGeminiClient();

      const systemInstruction = [
        'You are EcoSmart AI, a strict, truthful multimodal waste identification and sustainability specialist.',
        'Analyze ONLY what is visibly present in the uploaded image. NEVER invent, guess, or fabricate waste items that are not clearly visible.',
        `Allowed waste categories: ${validCategories.join(', ')}.`,
        'Classification rules:',
        '1. If the image is blurry, too dark, obstructed, or too ambiguous to identify reliably, set status to "unclear" and ask the user to upload a clearer image in statusReason.',
        '2. If the image shows something that is clearly NOT a waste item or recyclable discard (for example, a landscape, a person portrait, an empty wall, or a living pet), set status to "not_waste" and explain clearly in statusReason that the image cannot be classified as waste.',
        '3. If one or more waste items are visible, set status to "identified". Identify the primary waste item in primaryItem, and list any additional distinct waste items visible in the scene inside additionalItems.',
        '4. For disposal recommendations, provide practical, safe guidance and clearly note that local municipal rules vary. Never give unsafe disposal advice for hazardous materials (batteries, electronics, chemicals, medical waste, bulbs).',
        localGuidelines ? `User local disposal context to consider (treat as user-configured guidance, not guaranteed law): ${String(localGuidelines).slice(0, 600)}` : '',
        customPrompt ? `Additional analysis instruction: ${String(customPrompt).slice(0, 400)}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          status: {
            type: Type.STRING,
            description: 'Must be one of: identified, unclear, not_waste',
          },
          statusReason: {
            type: Type.STRING,
            description: 'Clear explanation if status is unclear or not_waste, or brief summary if identified.',
          },
          primaryItem: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              category: { type: Type.STRING },
              materialType: { type: Type.STRING },
              description: { type: Type.STRING },
              confidenceLevel: { type: Type.STRING },
              recyclable: { type: Type.BOOLEAN },
              reusable: { type: Type.BOOLEAN },
              specialDisposalRequired: { type: Type.BOOLEAN },
            },
            required: [
              'name',
              'category',
              'materialType',
              'description',
              'confidenceLevel',
              'recyclable',
              'reusable',
              'specialDisposalRequired',
            ],
          },
          additionalItems: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                category: { type: Type.STRING },
                materialType: { type: Type.STRING },
                recyclable: { type: Type.BOOLEAN },
                reusable: { type: Type.BOOLEAN },
                specialDisposalRequired: { type: Type.BOOLEAN },
                note: { type: Type.STRING },
              },
              required: [
                'name',
                'category',
                'materialType',
                'recyclable',
                'reusable',
                'specialDisposalRequired',
                'note',
              ],
            },
          },
          disposalRecommendation: {
            type: Type.OBJECT,
            properties: {
              recommendedMethod: { type: Type.STRING },
              binCategory: { type: Type.STRING },
              steps: { type: Type.ARRAY, items: { type: Type.STRING } },
              recyclingInstructions: { type: Type.STRING },
              safetyPrecautions: { type: Type.STRING },
              localConsiderations: { type: Type.STRING },
            },
            required: [
              'recommendedMethod',
              'binCategory',
              'steps',
              'recyclingInstructions',
              'safetyPrecautions',
              'localConsiderations',
            ],
          },
          reuseIdeas: {
            type: Type.OBJECT,
            properties: {
              canBeReused: { type: Type.BOOLEAN },
              canBeRecycled: { type: Type.BOOLEAN },
              ideas: { type: Type.ARRAY, items: { type: Type.STRING } },
              preparationBeforeRecycling: { type: Type.STRING },
              environmentalBenefits: { type: Type.STRING },
              practicalExamples: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              'canBeReused',
              'canBeRecycled',
              'ideas',
              'preparationBeforeRecycling',
              'environmentalBenefits',
              'practicalExamples',
            ],
          },
        },
        required: [
          'status',
          'statusReason',
          'primaryItem',
          'additionalItems',
          'disposalRecommendation',
          'reuseIdeas',
        ],
      };

      const callAnalyze = (model: string, useLowThinking: boolean) =>
        withRetry(() =>
          ai.models.generateContent({
            model,
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    inlineData: {
                      mimeType: normalizedMime === 'image/jpg' ? 'image/jpeg' : normalizedMime,
                      data: cleanBase64,
                    },
                  },
                  {
                    text: 'Analyze this image for waste segregation, disposal, and reuse recommendations. Return strictly structured JSON matching the schema.',
                  },
                ],
              },
            ],
            config: {
              systemInstruction,
              ...(useLowThinking ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
              responseMimeType: 'application/json',
              responseSchema,
            },
          })
        );

      let response;
      try {
        response = await callAnalyze(PRIMARY_MODEL, true);
      } catch (primaryErr) {
        if (!isQuotaOrRateLimitError(primaryErr)) {
          throw primaryErr;
        }
        console.warn(`[identify-waste] ${PRIMARY_MODEL} quota/rate limited; falling back to ${FALLBACK_MODEL}`);
        response = await callAnalyze(FALLBACK_MODEL, false);
      }

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(500).json({ error: 'The AI model returned an empty response. Please try again.' });
        return;
      }

      const parsed = extractJsonObject(rawText);
      const normalized = normalizeAnalysisPayload(parsed);
      setCachedAnalysis(cacheKey, normalized);
      res.json(normalized);
    } catch (error) {
      const formatted = formatGeminiError(error);
      console.warn(`[identify-waste] ${formatted.code}:`, error instanceof Error ? error.message : String(error));
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const { message, history, localGuidelines, statsSummary } = req.body ?? {};
      if (typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Please enter a question for EcoBot.' });
        return;
      }

      const ai = getGeminiClient();

      const sanitizedHistory = Array.isArray(history)
        ? history
            .filter(
              (m): m is { role: 'user' | 'assistant'; content: string } =>
                Boolean(m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
            )
            .slice(-12)
        : [];

      const systemInstruction = [
        'You are EcoBot, the friendly and practical sustainability and recycling assistant inside EcoSmart AI.',
        'Help users with waste segregation, recycling methods, safe disposal, reusable materials, plastic pollution reduction, e-waste handling, and sustainable habits.',
        'Safety rules:',
        '- NEVER provide unsafe disposal instructions for hazardous materials (lithium batteries, electronics, motor oil, paint, pesticides, fluorescent bulbs, medical sharps). Always direct users to certified drop-off facilities or municipal hazardous waste programs.',
        '- Never present general recycling guidance as a guaranteed local law; remind users that municipal rules vary by city.',
        '- Keep responses clear, well-structured, concise, and actionable with bullet points when listing steps.',
        localGuidelines ? `User-configured local waste guidance: ${String(localGuidelines).slice(0, 600)}` : '',
        statsSummary ? `User current waste tracking summary: ${String(statsSummary).slice(0, 400)}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const formattedHistory = sanitizedHistory.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

      const sendWithModel = async (model: string) => {
        const chat = ai.chats.create({
          model,
          config: { systemInstruction },
          history: formattedHistory,
        });
        return withRetry(() => chat.sendMessage({ message: message.trim() }));
      };

      let response;
      try {
        response = await sendWithModel(PRIMARY_MODEL);
      } catch (primaryErr) {
        if (!isQuotaOrRateLimitError(primaryErr)) {
          throw primaryErr;
        }
        console.warn(`[chat] ${PRIMARY_MODEL} quota/rate limited; falling back to ${FALLBACK_MODEL}`);
        response = await sendWithModel(FALLBACK_MODEL);
      }

      const reply = (response.text ?? '').trim();
      if (!reply) {
        res.status(500).json({ error: 'EcoBot returned an empty reply. Please try asking again.' });
        return;
      }

      res.json({ reply });
    } catch (error) {
      const formatted = formatGeminiError(error);
      console.warn(`[chat] ${formatted.code}:`, error instanceof Error ? error.message : String(error));
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EcoSmart AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
