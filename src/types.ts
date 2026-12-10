export type ContentType = 'live' | 'movie' | 'series';

export type SourceType = 'm3u_url' | 'm3u_file' | 'xtream' | 'demo';

export interface PlaylistSource {
  id: string;
  name: string;
  type: SourceType;
  url?: string; // for m3u_url
  rawContent?: string; // cached content for m3u_file or small m3u
  fileName?: string;
  // Xtream Codes fields
  serverUrl?: string;
  username?: string;
  password?: string;
  // Optional custom EPG URL
  epgUrl?: string;
  addedAt: number;
  lastUpdated?: number;
  accountInfo?: XtreamAccountInfo;
}

export interface XtreamAccountInfo {
  status?: string;
  expDate?: string;
  activeCons?: string;
  maxConnections?: string;
  isTrial?: string;
  serverTime?: string;
}

export interface ChannelItem {
  id: string;
  sourceId: string;
  name: string;
  url: string;
  logo?: string;
  group: string;
  tvgId?: string;
  tvgName?: string;
  type: ContentType;
  // Optional metadata for VOD / Series
  streamId?: number;
  seriesId?: number;
  containerExtension?: string;
  rating?: string;
  year?: string;
  plot?: string;
  cast?: string;
  director?: string;
  genre?: string;
  duration?: string;
  backdrop?: string;
  userAgent?: string;
  referer?: string;
}

export interface SeriesEpisode {
  id: string;
  episodeNum: number;
  seasonNum: number;
  title: string;
  url: string;
  containerExtension: string;
  duration?: string;
  plot?: string;
  cover?: string;
  rating?: string;
}

export interface SeriesDetail {
  seriesId: number;
  name: string;
  cover?: string;
  backdrop?: string;
  plot?: string;
  genre?: string;
  cast?: string;
  director?: string;
  rating?: string;
  releaseDate?: string;
  seasons: Record<number, SeriesEpisode[]>;
}

export interface EpgProgram {
  channelId: string;
  title: string;
  description?: string;
  category?: string;
  start: number; // epoch ms
  stop: number; // epoch ms
}

export interface EpgIndex {
  byChannelId: Record<string, EpgProgram[]>;
  byNormalizedName: Record<string, EpgProgram[]>;
  channelCount: number;
  programCount: number;
  loadedAt: number;
}

export interface HistoryEntry {
  channelId: string;
  sourceId: string;
  name: string;
  url: string;
  logo?: string;
  group: string;
  tvgId?: string;
  type: ContentType;
  watchedAt: number;
}

export interface PlayerSettings {
  userAgent: string;
  useProxy: boolean;
  defaultVolume: number;
  autoPlayLastChannel: boolean;
  aspectRatio: 'contain' | 'cover' | 'fill' | '16:9' | '4:3';
  bufferSize: 'low' | 'normal' | 'high';
  showEpgInList: boolean;
  uiLanguage: 'tr' | 'en' | 'de' | 'fr';
  preferredAudioLang: string;
  preferredSubtitleLang: string;
  subtitleSize: 'sm' | 'md' | 'lg';
  theme: 'dark' | 'light';
}

export interface PersistedStore {
  playlists: PlaylistSource[];
  activePlaylistId: string | null;
  favorites: string[]; // channel IDs
  history: HistoryEntry[];
  settings: PlayerSettings;
  lastChannelId?: string | null;
}

export interface WindowState {
  isMaximized: boolean;
  isFullScreen: boolean;
  isAlwaysOnTop: boolean;
}

export interface DemirAPI {
  minimize: () => Promise<void>;
  toggleMaximize: () => Promise<void>;
  close: () => Promise<void>;
  isMaximized: () => Promise<boolean>;
  setAlwaysOnTop: (flag: boolean) => Promise<boolean>;
  toggleFullscreen: () => Promise<boolean>;
  onWindowStateChange: (cb: (state: WindowState) => void) => () => void;
  getProxyBaseUrl: () => Promise<string>;
  fetchText: (url: string, userAgent?: string) => Promise<{ ok: boolean; text?: string; error?: string }>;
  openM3UFile: () => Promise<{ canceled: boolean; filePath?: string; fileName?: string; content?: string; error?: string }>;
  openEPGFile: () => Promise<{ canceled: boolean; filePath?: string; fileName?: string; content?: string; error?: string }>;
  openSubtitleFile: () => Promise<{ canceled: boolean; filePath?: string; fileName?: string; content?: string; error?: string }>;
  loadStore: () => Promise<PersistedStore | null>;
  saveStore: (data: PersistedStore) => Promise<{ ok: boolean; error?: string }>;
}

declare global {
  interface Window {
    demirAPI?: DemirAPI;
  }
}
