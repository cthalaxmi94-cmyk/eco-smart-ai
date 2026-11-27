import { WasteRecord } from '../types';

interface CompactSharePayload {
  v: 1;
  id?: string;
  dt: string;
  n: string;
  c: string;
  m: string;
  d: string;
  cf: string;
  rc: 0 | 1;
  ru: 0 | 1;
  sp: 0 | 1;
  rm: string;
  bc: string;
  ds: string[];
  ri: string;
  sf: string;
  lc?: string;
  ui: string[];
  pb: string;
  eb: string;
  nt?: string;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value.trim() : fallback;
}

function asStringArray(value: unknown, maxItems = 6): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .slice(0, maxItems)
    .map((item) => item.trim());
}

export function encodeWasteRecordToShareUrl(record: WasteRecord, baseUrl?: string): string {
  const payload: CompactSharePayload = {
    v: 1,
    id: record.id,
    dt: record.createdAt,
    n: record.itemName.slice(0, 120),
    c: record.category.slice(0, 80),
    m: record.materialType.slice(0, 120),
    d: record.description.slice(0, 260),
    cf: record.confidenceLevel.slice(0, 40),
    rc: record.recyclable ? 1 : 0,
    ru: record.reusable ? 1 : 0,
    sp: record.specialDisposalRequired ? 1 : 0,
    rm: record.recommendedDisposalMethod.slice(0, 260),
    bc: record.binCategory.slice(0, 80),
    ds: record.disposalSteps.slice(0, 4).map((s) => s.slice(0, 140)),
    ri: record.recyclingInstructions.slice(0, 220),
    sf: record.safetyPrecautions.slice(0, 200),
    ui: record.reuseIdeas.slice(0, 4).map((s) => s.slice(0, 140)),
    pb: record.preparationBeforeRecycling.slice(0, 180),
    eb: record.environmentalBenefits.slice(0, 180),
    ...(record.notes ? { nt: record.notes.slice(0, 140) } : {}),
  };

  const json = JSON.stringify(payload);
  const encoded = bytesToBase64Url(new TextEncoder().encode(json));
  const fallbackBase =
    baseUrl ??
    (typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://ecosmart.local/');

  try {
    const url = new URL(fallbackBase);
    url.hash = '';
    url.searchParams.set('share', encoded);
    return url.toString();
  } catch {
    const separator = fallbackBase.includes('?') ? '&' : '?';
    return `${fallbackBase}${separator}share=${encodeURIComponent(encoded)}`;
  }
}

export function extractShareTokenFromLocation(): string | null {
  if (typeof window === 'undefined') return null;

  const hash = window.location.hash || '';
  if (hash.startsWith('#share=')) {
    return decodeURIComponent(hash.slice('#share='.length)).trim() || null;
  }

  const searchParams = new URLSearchParams(window.location.search);
  const queryToken = searchParams.get('share');
  if (queryToken && queryToken.trim()) {
    return queryToken.trim();
  }

  return null;
}

export function decodeSharedWasteRecord(token: string | null): WasteRecord | null {
  if (!token) return null;
  try {
    const bytes = base64UrlToBytes(token);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<CompactSharePayload>;

    if (!parsed || parsed.v !== 1) return null;
    const itemName = asString(parsed.n);
    const category = asString(parsed.c);
    if (!itemName || !category) return null;

    const createdAtRaw = asString(parsed.dt);
    const createdAt =
      createdAtRaw && !Number.isNaN(Date.parse(createdAtRaw))
        ? createdAtRaw
        : new Date().toISOString();

    return {
      id: asString(parsed.id) || `shared-${Date.now()}`,
      createdAt,
      itemName,
      category,
      materialType: asString(parsed.m, category),
      description: asString(parsed.d, 'Shared EcoSmart waste identification record.'),
      confidenceLevel: asString(parsed.cf, 'Shared Record'),
      recyclable: parsed.rc === 1,
      reusable: parsed.ru === 1,
      specialDisposalRequired: parsed.sp === 1,
      recommendedDisposalMethod: asString(
        parsed.rm,
        'Follow local municipal sorting and recycling guidelines.'
      ),
      binCategory: asString(parsed.bc, 'Verify Local Bin'),
      disposalSteps: asStringArray(parsed.ds, 6),
      recyclingInstructions: asString(parsed.ri),
      safetyPrecautions: asString(parsed.sf, 'Handle safely according to material type.'),
      localConsiderations: asString(
        parsed.lc,
        'Check your local municipal collection schedule and drop-off rules.'
      ),
      reuseIdeas: asStringArray(parsed.ui, 6),
      preparationBeforeRecycling: asString(parsed.pb, 'Empty and clean before recycling.'),
      environmentalBenefits: asString(
        parsed.eb,
        'Proper sorting reduces landfill waste and recovers reusable materials.'
      ),
      additionalItems: [],
      isSample: false,
      notes: asString(parsed.nt) || undefined,
    };
  } catch {
    return null;
  }
}

export function clearShareParamFromUrl(): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    let changed = false;
    if (url.hash.startsWith('#share=')) {
      url.hash = '';
      changed = true;
    }
    if (url.searchParams.has('share')) {
      url.searchParams.delete('share');
      changed = true;
    }
    if (changed) {
      window.history.replaceState(null, '', url.toString());
    }
  } catch {
    // Ignore history replace errors
  }
}
