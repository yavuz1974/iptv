export interface ExternalSubtitle {
  id: string;
  label: string;
  vttText: string;
  blobUrl: string;
}

function parseTimestampToMs(ts: string): number {
  const cleaned = ts.trim().replace(',', '.');
  const parts = cleaned.split(':');
  if (parts.length === 3) {
    const h = Number(parts[0]) || 0;
    const m = Number(parts[1]) || 0;
    const s = Number(parts[2]) || 0;
    return Math.round((h * 3600 + m * 60 + s) * 1000);
  }
  if (parts.length === 2) {
    const m = Number(parts[0]) || 0;
    const s = Number(parts[1]) || 0;
    return Math.round((m * 60 + s) * 1000);
  }
  return 0;
}

function formatMsToVtt(ms: number): string {
  const safe = Math.max(0, Math.round(ms));
  const h = Math.floor(safe / 3600000);
  const m = Math.floor((safe % 3600000) / 60000);
  const s = Math.floor((safe % 60000) / 1000);
  const rem = safe % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(
    2,
    '0'
  )}.${String(rem).padStart(3, '0')}`;
}

/**
 * Convert SRT or ASS/SSA subtitle text to WebVTT format
 */
export function convertToWebVtt(rawContent: string, fileName = ''): string {
  const text = rawContent.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  if (text.trimStart().startsWith('WEBVTT')) {
    return text;
  }

  // Basic ASS / SSA support
  if (fileName.toLowerCase().endsWith('.ass') || fileName.toLowerCase().endsWith('.ssa') || text.includes('[Events]')) {
    const lines = text.split('\n');
    const cues: string[] = ['WEBVTT', ''];
    for (const line of lines) {
      if (!line.startsWith('Dialogue:')) continue;
      const parts = line.slice('Dialogue:'.length).split(',');
      if (parts.length < 10) continue;
      const startMs = parseTimestampToMs(parts[1]);
      const endMs = parseTimestampToMs(parts[2]);
      const body = parts
        .slice(9)
        .join(',')
        .replace(/\{[^}]*\}/g, '')
        .replace(/\\N/gi, '\n')
        .trim();
      if (!body) continue;
      cues.push(`${formatMsToVtt(startMs)} --> ${formatMsToVtt(endMs)}`);
      cues.push(body);
      cues.push('');
    }
    return cues.join('\n');
  }

  // Standard SRT -> WebVTT conversion
  const blocks = text.trim().split(/\n{2,}/);
  const out: string[] = ['WEBVTT', ''];

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trimEnd());
    if (lines.length < 2) continue;

    let timeIdx = 0;
    if (!lines[0].includes('-->') && lines[1]?.includes('-->')) {
      timeIdx = 1;
    }
    const timeLine = lines[timeIdx];
    if (!timeLine || !timeLine.includes('-->')) continue;

    const normalizedTime = timeLine.replace(
      /(\d{1,2}:\d{2}:\d{2}),(\d{3})/g,
      '$1.$2'
    );
    const payload = lines
      .slice(timeIdx + 1)
      .join('\n')
      .replace(/\{\\[^}]+\}/g, '')
      .trim();

    if (!payload) continue;
    out.push(normalizedTime);
    out.push(payload);
    out.push('');
  }

  return out.join('\n');
}

/**
 * Shift all cue timestamps in a WebVTT string by offsetSeconds (can be negative or positive)
 */
export function shiftWebVtt(vttText: string, offsetSeconds: number): string {
  if (!offsetSeconds) return vttText;
  const deltaMs = Math.round(offsetSeconds * 1000);
  return vttText.replace(
    /(\d{1,2}:\d{2}:\d{2}\.\d{3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}\.\d{3})/g,
    (_, start, end) => {
      const s = parseTimestampToMs(start) + deltaMs;
      const e = parseTimestampToMs(end) + deltaMs;
      return `${formatMsToVtt(s)} --> ${formatMsToVtt(Math.max(s + 100, e))}`;
    }
  );
}

/**
 * Friendly language display name mapper for ISO 639-1 / 639-2 codes
 */
const LANG_NAMES: Record<string, string> = {
  tr: 'Türkçe',
  tur: 'Türkçe',
  en: 'English',
  eng: 'English',
  de: 'Deutsch',
  deu: 'Deutsch',
  ger: 'Deutsch',
  fr: 'Français',
  fra: 'Français',
  fre: 'Français',
  es: 'Español',
  spa: 'Español',
  it: 'Italiano',
  ita: 'Italiano',
  ar: 'العربية (Arapça)',
  ara: 'العربية (Arapça)',
  ru: 'Русский (Rusça)',
  rus: 'Русский (Rusça)',
  nl: 'Nederlands',
  nld: 'Nederlands',
  pt: 'Português',
  por: 'Português',
  az: 'Azərbaycanca',
  aze: 'Azərbaycanca',
  ku: 'Kurdî',
  kur: 'Kurdî',
  und: 'Varsayılan',
};

export function formatTrackLanguage(name?: string, lang?: string, fallbackIndex = 1): string {
  const code = (lang || '').toLowerCase().trim().split('-')[0];
  const friendly = LANG_NAMES[code];
  const cleanName = (name || '').trim();

  if (cleanName && friendly && !cleanName.toLowerCase().includes(friendly.toLowerCase())) {
    return `${cleanName} (${friendly})`;
  }
  if (cleanName) return cleanName;
  if (friendly) return friendly;
  if (code) return code.toUpperCase();
  return `Kanal ${fallbackIndex}`;
}
