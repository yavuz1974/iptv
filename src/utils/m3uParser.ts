import { ChannelItem, ContentType } from '../types';

export interface ParsedM3UResult {
  channels: ChannelItem[];
  epgUrl?: string;
}

function extractAttr(line: string, key: string): string {
  const regex = new RegExp(`${key}=(?:"([^"]*)"|'([^']*)'|([^\\s,]+))`, 'i');
  const match = line.match(regex);
  if (!match) return '';
  return (match[1] ?? match[2] ?? match[3] ?? '').trim();
}

function detectContentType(url: string, group: string, name: string): ContentType {
  const lowerUrl = url.toLowerCase();
  const lowerGroup = group.toLowerCase();
  const lowerName = name.toLowerCase();

  if (
    lowerUrl.includes('/series/') ||
    /s\d{1,2}\s*e\d{1,2}/i.test(name) ||
    /sezon\s*\d+/i.test(lowerName) ||
    lowerGroup.includes('dizi') ||
    lowerGroup.includes('series')
  ) {
    return 'series';
  }

  if (
    lowerUrl.includes('/movie/') ||
    lowerUrl.endsWith('.mp4') ||
    lowerUrl.endsWith('.mkv') ||
    lowerUrl.endsWith('.avi') ||
    lowerUrl.endsWith('.mov') ||
    lowerGroup.includes('vod') ||
    lowerGroup.includes('film') ||
    lowerGroup.includes('movie') ||
    lowerGroup.includes('sinema')
  ) {
    // Only mark as movie if it looks like a VOD file or explicitly VOD/Movie group
    if (
      lowerUrl.includes('/movie/') ||
      /\.(mp4|mkv|avi|mov|webm)(\?|$)/i.test(lowerUrl) ||
      lowerGroup.includes('vod') ||
      lowerGroup.includes('film') ||
      lowerGroup.includes('movie')
    ) {
      return 'movie';
    }
  }

  return 'live';
}

function hashId(sourceId: string, index: number, url: string): string {
  let h = 2166136261;
  const str = `${sourceId}|${url}`;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `${sourceId}_${(h >>> 0).toString(36)}_${index}`;
}

export function parseM3U(content: string, sourceId: string): ParsedM3UResult {
  const lines = content.split(/\r?\n/);
  const channels: ChannelItem[] = [];
  let epgUrl: string | undefined;

  let currentMeta: {
    name: string;
    logo?: string;
    group: string;
    tvgId?: string;
    tvgName?: string;
    userAgent?: string;
    referer?: string;
  } | null = null;

  let pendingUa = '';
  let pendingRef = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.startsWith('#EXTM3U')) {
      const detectedEpg =
        extractAttr(line, 'url-tvg') ||
        extractAttr(line, 'x-tvg-url') ||
        extractAttr(line, 'tvg-url');
      if (detectedEpg) {
        epgUrl = detectedEpg.split(',')[0].trim();
      }
      continue;
    }

    if (line.startsWith('#EXTVLCOPT:')) {
      const opt = line.slice('#EXTVLCOPT:'.length).trim();
      if (opt.toLowerCase().startsWith('http-user-agent=')) {
        pendingUa = opt.slice('http-user-agent='.length).trim();
      } else if (opt.toLowerCase().startsWith('http-referrer=')) {
        pendingRef = opt.slice('http-referrer='.length).trim();
      }
      continue;
    }

    if (line.startsWith('#KODIPROP:')) {
      continue;
    }

    if (line.startsWith('#EXTINF:')) {
      const commaIdx = line.lastIndexOf(',');
      const attrsPart = commaIdx >= 0 ? line.slice(0, commaIdx) : line;
      const displayName = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : '';

      const tvgId = extractAttr(attrsPart, 'tvg-id');
      const tvgName = extractAttr(attrsPart, 'tvg-name');
      const tvgLogo = extractAttr(attrsPart, 'tvg-logo');
      const groupTitle = extractAttr(attrsPart, 'group-title') || 'Genel';
      const attrUa = extractAttr(attrsPart, 'user-agent');
      const attrRef = extractAttr(attrsPart, 'http-referrer');

      currentMeta = {
        name: displayName || tvgName || `Kanal ${channels.length + 1}`,
        logo: tvgLogo || undefined,
        group: groupTitle,
        tvgId: tvgId || undefined,
        tvgName: tvgName || undefined,
        userAgent: attrUa || undefined,
        referer: attrRef || undefined,
      };
      pendingUa = '';
      pendingRef = '';
      continue;
    }

    if (line.startsWith('#EXTGRP:')) {
      const grp = line.slice('#EXTGRP:'.length).trim();
      if (currentMeta && grp) {
        currentMeta.group = grp;
      }
      continue;
    }

    if (line.startsWith('#')) {
      continue;
    }

    // Stream URL line (handle pipe options like url|User-Agent=...&Referer=...)
    let streamUrl = line;
    let inlineUa = '';
    let inlineRef = '';
    const pipeIdx = line.indexOf('|');
    if (pipeIdx > 0) {
      streamUrl = line.slice(0, pipeIdx).trim();
      const pipeParams = line.slice(pipeIdx + 1);
      const sp = new URLSearchParams(pipeParams);
      inlineUa = sp.get('User-Agent') || sp.get('user-agent') || '';
      inlineRef = sp.get('Referer') || sp.get('referer') || '';
    }

    if (!/^https?:\/\//i.test(streamUrl) && !/^rtmp/i.test(streamUrl)) {
      currentMeta = null;
      continue;
    }

    const meta = currentMeta || {
      name: `Kanal ${channels.length + 1}`,
      group: 'Genel',
    };

    const type = detectContentType(streamUrl, meta.group, meta.name);

    channels.push({
      id: hashId(sourceId, channels.length, streamUrl),
      sourceId,
      name: meta.name,
      url: streamUrl,
      logo: meta.logo,
      group: meta.group || 'Genel',
      tvgId: meta.tvgId,
      tvgName: meta.tvgName,
      type,
      userAgent: inlineUa || pendingUa || meta.userAgent || undefined,
      referer: inlineRef || pendingRef || meta.referer || undefined,
    });

    currentMeta = null;
    pendingUa = '';
    pendingRef = '';
  }

  return { channels, epgUrl };
}
