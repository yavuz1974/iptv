import { PersistedStore, PlayerSettings } from '../types';

export const DEFAULT_SETTINGS: PlayerSettings = {
  userAgent: 'VLC/3.0.20 LibVLC/3.0.20',
  useProxy: true,
  defaultVolume: 0.85,
  autoPlayLastChannel: false,
  aspectRatio: 'contain',
  bufferSize: 'normal',
  showEpgInList: true,
  uiLanguage: 'tr',
  preferredAudioLang: 'tr',
  preferredSubtitleLang: 'off',
  subtitleSize: 'md',
  theme: 'dark',
};

export const DEFAULT_STORE: PersistedStore = {
  playlists: [],
  activePlaylistId: null,
  favorites: [],
  history: [],
  settings: DEFAULT_SETTINGS,
  lastChannelId: null,
};

const LOCAL_STORAGE_KEY = 'demir-player-store-v1';

export async function getProxyBaseUrl(): Promise<string> {
  if (window.demirAPI) {
    return await window.demirAPI.getProxyBaseUrl();
  }
  return '';
}

export function wrapProxyUrl(
  rawUrl: string,
  proxyBaseUrl: string,
  useProxy: boolean,
  userAgent?: string,
  referer?: string
): string {
  if (!rawUrl) return '';
  if (!useProxy || !proxyBaseUrl) return rawUrl;
  // Already proxied or local
  if (rawUrl.startsWith(proxyBaseUrl) || rawUrl.startsWith('blob:') || rawUrl.startsWith('data:')) {
    return rawUrl;
  }
  const params = new URLSearchParams();
  params.set('url', rawUrl);
  if (userAgent) params.set('ua', userAgent);
  if (referer) params.set('ref', referer);
  return `${proxyBaseUrl}/proxy?${params.toString()}`;
}

export async function fetchTextSafe(url: string, userAgent?: string): Promise<string> {
  if (window.demirAPI) {
    const res = await window.demirAPI.fetchText(url, userAgent);
    if (!res.ok || typeof res.text !== 'string') {
      throw new Error(res.error || 'Uzak sunucudan veri alınamadı.');
    }
    return res.text;
  }
  // Browser fallback
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} hatası`);
  }
  return await resp.text();
}

export async function loadPersistedStore(): Promise<PersistedStore> {
  if (window.demirAPI) {
    const data = await window.demirAPI.loadStore();
    if (data) {
      return {
        ...DEFAULT_STORE,
        ...data,
        settings: { ...DEFAULT_SETTINGS, ...(data.settings || {}) },
      };
    }
    return DEFAULT_STORE;
  }
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return DEFAULT_STORE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STORE,
      ...parsed,
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
    };
  } catch {
    return DEFAULT_STORE;
  }
}

export async function savePersistedStore(store: PersistedStore): Promise<void> {
  if (window.demirAPI) {
    await window.demirAPI.saveStore(store);
    return;
  }
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

export function normalizeTurkish(input: string): string {
  return (input || '')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/Ş/g, 's')
    .replace(/ş/g, 's')
    .replace(/Ğ/g, 'g')
    .replace(/ğ/g, 'g')
    .replace(/Ü/g, 'u')
    .replace(/ü/g, 'u')
    .replace(/Ö/g, 'o')
    .replace(/ö/g, 'o')
    .replace(/Ç/g, 'c')
    .replace(/ç/g, 'c')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
