import { ChannelItem, EpgIndex, EpgProgram } from '../types';
import { normalizeTurkish } from './bridge';

/**
 * Parse XMLTV timestamp format: YYYYMMDDHHMMSS +0300 (or +0000 / Z / no offset)
 */
function parseXmltvTime(raw: string): number {
  if (!raw) return 0;
  const cleaned = raw.trim();
  const match = cleaned.match(
    /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?\s*([+-]\d{4}|Z)?/
  );
  if (!match) return 0;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6] || '0');
  const tz = match[7];

  let utcMs = Date.UTC(year, month, day, hour, minute, second);

  if (tz && tz !== 'Z') {
    const sign = tz[0] === '-' ? -1 : 1;
    const tzHours = Number(tz.slice(1, 3));
    const tzMins = Number(tz.slice(3, 5));
    const offsetMs = sign * (tzHours * 60 + tzMins) * 60 * 1000;
    utcMs -= offsetMs;
  }

  return utcMs;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)));
}

/**
 * High-speed streaming-style regex XMLTV parser (handles huge 50MB+ EPG files without crashing DOMParser)
 */
export function parseXmltv(xmlText: string): EpgIndex {
  const byChannelId: Record<string, EpgProgram[]> = {};
  const byNormalizedName: Record<string, EpgProgram[]> = {};
  const channelNamesById = new Map<string, string[]>();

  // Only keep programs within [-6 hours, +48 hours] to save memory & stay blazing fast
  const now = Date.now();
  const minWindow = now - 6 * 3600 * 1000;
  const maxWindow = now + 48 * 3600 * 1000;

  // 1. Parse <channel id="..."> ... <display-name>...</display-name> </channel>
  const channelRegex = /<channel\s+[^>]*id=["']([^"']+)["'][^>]*>([\s\S]*?)<\/channel>/gi;
  let cMatch: RegExpExecArray | null;
  while ((cMatch = channelRegex.exec(xmlText)) !== null) {
    const cid = decodeXmlEntities(cMatch[1]).trim();
    const inner = cMatch[2];
    const names: string[] = [];
    const dnRegex = /<display-name[^>]*>([\s\S]*?)<\/display-name>/gi;
    let dnMatch: RegExpExecArray | null;
    while ((dnMatch = dnRegex.exec(inner)) !== null) {
      const n = normalizeTurkish(decodeXmlEntities(dnMatch[1]));
      if (n) names.push(n);
    }
    if (cid) {
      channelNamesById.set(cid.toLowerCase(), names);
    }
  }

  // 2. Parse <programme start="..." stop="..." channel="...">
  const progRegex = /<programme\s+([^>]+)>([\s\S]*?)<\/programme>/gi;
  let pMatch: RegExpExecArray | null;
  let programCount = 0;

  while ((pMatch = progRegex.exec(xmlText)) !== null) {
    const attrs = pMatch[1];
    const body = pMatch[2];

    const startM = attrs.match(/start=["']([^"']+)["']/i);
    const stopM = attrs.match(/stop=["']([^"']+)["']/i);
    const chanM = attrs.match(/channel=["']([^"']+)["']/i);

    if (!startM || !chanM) continue;

    const start = parseXmltvTime(startM[1]);
    const stop = stopM ? parseXmltvTime(stopM[1]) : start + 3600 * 1000;

    if (!start || stop < minWindow || start > maxWindow) continue;

    const channelId = decodeXmlEntities(chanM[1]).trim().toLowerCase();
    const titleM = body.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const descM = body.match(/<desc[^>]*>([\s\S]*?)<\/desc>/i);
    const catM = body.match(/<category[^>]*>([\s\S]*?)<\/category>/i);

    const title = titleM ? decodeXmlEntities(titleM[1]).trim() : 'Program';
    const description = descM ? decodeXmlEntities(descM[1]).trim() : undefined;
    const category = catM ? decodeXmlEntities(catM[1]).trim() : undefined;

    const prog: EpgProgram = {
      channelId,
      title,
      description,
      category,
      start,
      stop,
    };

    if (!byChannelId[channelId]) {
      byChannelId[channelId] = [];
    }
    byChannelId[channelId].push(prog);
    programCount++;
  }

  // Sort each channel's programs chronologically and map normalized display names
  for (const [cid, list] of Object.entries(byChannelId)) {
    list.sort((a, b) => a.start - b.start);
    const displayNames = channelNamesById.get(cid);
    if (displayNames) {
      for (const norm of displayNames) {
        if (!byNormalizedName[norm]) {
          byNormalizedName[norm] = list;
        }
      }
    }
    const normId = normalizeTurkish(cid.replace(/\.(tr|tv|hd|sd|com)$/i, ''));
    if (normId && !byNormalizedName[normId]) {
      byNormalizedName[normId] = list;
    }
  }

  return {
    byChannelId,
    byNormalizedName,
    channelCount: Object.keys(byChannelId).length,
    programCount,
    loadedAt: Date.now(),
  };
}

export function getProgramsForChannel(
  channel: ChannelItem | null | undefined,
  epg: EpgIndex | null
): EpgProgram[] {
  if (!channel || !epg) return [];

  if (channel.tvgId) {
    const exact = epg.byChannelId[channel.tvgId.toLowerCase()];
    if (exact && exact.length) return exact;
  }

  if (channel.tvgName) {
    const byTvgName = epg.byNormalizedName[normalizeTurkish(channel.tvgName)];
    if (byTvgName && byTvgName.length) return byTvgName;
  }

  const normName = normalizeTurkish(
    channel.name.replace(/\b(hd|fhd|uhd|4k|sd|tr|raw|hevc|h265)\b/gi, '')
  );
  if (normName && epg.byNormalizedName[normName]) {
    return epg.byNormalizedName[normName];
  }

  return [];
}

export function getCurrentAndNextProgram(
  programs: EpgProgram[],
  nowMs: number = Date.now()
): { current: EpgProgram | null; next: EpgProgram | null; progress: number } {
  if (!programs.length) {
    return { current: null, next: null, progress: 0 };
  }

  for (let i = 0; i < programs.length; i++) {
    const p = programs[i];
    if (nowMs >= p.start && nowMs < p.stop) {
      const total = Math.max(1, p.stop - p.start);
      const progress = Math.min(100, Math.max(0, ((nowMs - p.start) / total) * 100));
      return {
        current: p,
        next: programs[i + 1] || null,
        progress,
      };
    }
    if (p.start > nowMs) {
      return {
        current: null,
        next: p,
        progress: 0,
      };
    }
  }

  return { current: null, next: null, progress: 0 };
}

export function formatClock(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}
