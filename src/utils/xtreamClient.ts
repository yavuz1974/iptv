import {
  ChannelItem,
  PlaylistSource,
  SeriesDetail,
  SeriesEpisode,
  XtreamAccountInfo,
} from '../types';
import { fetchTextSafe } from './bridge';

function cleanBaseUrl(raw: string): string {
  let u = raw.trim();
  if (!/^https?:\/\//i.test(u)) {
    u = `http://${u}`;
  }
  return u.replace(/\/+$/, '');
}

async function xtreamApiCall<T>(
  serverUrl: string,
  username: string,
  password: string,
  action?: string,
  extraParams?: Record<string, string>,
  userAgent?: string
): Promise<T> {
  const base = cleanBaseUrl(serverUrl);
  const params = new URLSearchParams({
    username: username.trim(),
    password: password.trim(),
  });
  if (action) params.set('action', action);
  if (extraParams) {
    for (const [k, v] of Object.entries(extraParams)) {
      params.set(k, v);
    }
  }
  const url = `${base}/player_api.php?${params.toString()}`;
  const text = await fetchTextSafe(url, userAgent);
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error('Xtream sunucusu geçerli JSON döndürmedi. Bilgileri kontrol edin.');
  }
}

export function getXtreamEpgUrl(source: PlaylistSource): string {
  if (!source.serverUrl || !source.username || !source.password) return '';
  const base = cleanBaseUrl(source.serverUrl);
  const params = new URLSearchParams({
    username: source.username.trim(),
    password: source.password.trim(),
  });
  return `${base}/xmltv.php?${params.toString()}`;
}

export interface XtreamLoadResult {
  channels: ChannelItem[];
  accountInfo: XtreamAccountInfo;
  epgUrl: string;
}

export async function loadXtreamPlaylist(
  source: PlaylistSource,
  userAgent?: string,
  onProgress?: (msg: string) => void
): Promise<XtreamLoadResult> {
  if (!source.serverUrl || !source.username || !source.password) {
    throw new Error('Xtream sunucu adresi, kullanıcı adı ve şifre gereklidir.');
  }

  const base = cleanBaseUrl(source.serverUrl);
  const user = source.username.trim();
  const pass = source.password.trim();

  onProgress?.('Xtream hesabı doğrulanıyor...');
  const authData: any = await xtreamApiCall(base, user, pass, undefined, undefined, userAgent);

  if (!authData || !authData.user_info || String(authData.user_info.auth) === '0') {
    throw new Error('Xtream giriş bilgileri hatalı veya hesap pasif.');
  }

  const uInfo = authData.user_info;
  const sInfo = authData.server_info || {};
  const expTimestamp = Number(uInfo.exp_date);
  const expDateStr =
    expTimestamp && !Number.isNaN(expTimestamp)
      ? new Date(expTimestamp * 1000).toLocaleDateString('tr-TR')
      : 'Sınırsız';

  const accountInfo: XtreamAccountInfo = {
    status: uInfo.status || 'Active',
    expDate: expDateStr,
    activeCons: String(uInfo.active_cons ?? '0'),
    maxConnections: String(uInfo.max_connections ?? '1'),
    isTrial: String(uInfo.is_trial ?? '0'),
    serverTime: sInfo.time_now || '',
  };

  onProgress?.('Canlı TV, Film ve Dizi kategorileri alınıyor...');

  const [liveCats, vodCats, seriesCats] = await Promise.all([
    xtreamApiCall<any[]>(base, user, pass, 'get_live_categories', undefined, userAgent).catch(() => []),
    xtreamApiCall<any[]>(base, user, pass, 'get_vod_categories', undefined, userAgent).catch(() => []),
    xtreamApiCall<any[]>(base, user, pass, 'get_series_categories', undefined, userAgent).catch(() => []),
  ]);

  const liveCatMap = new Map<string, string>();
  if (Array.isArray(liveCats)) {
    for (const c of liveCats) {
      liveCatMap.set(String(c.category_id), c.category_name || 'Canlı TV');
    }
  }

  const vodCatMap = new Map<string, string>();
  if (Array.isArray(vodCats)) {
    for (const c of vodCats) {
      vodCatMap.set(String(c.category_id), c.category_name || 'Filmler');
    }
  }

  const seriesCatMap = new Map<string, string>();
  if (Array.isArray(seriesCats)) {
    for (const c of seriesCats) {
      seriesCatMap.set(String(c.category_id), c.category_name || 'Diziler');
    }
  }

  onProgress?.('Kanal, Film ve Dizi listeleri indiriliyor...');

  const [liveStreams, vodStreams, seriesList] = await Promise.all([
    xtreamApiCall<any[]>(base, user, pass, 'get_live_streams', undefined, userAgent).catch(() => []),
    xtreamApiCall<any[]>(base, user, pass, 'get_vod_streams', undefined, userAgent).catch(() => []),
    xtreamApiCall<any[]>(base, user, pass, 'get_series', undefined, userAgent).catch(() => []),
  ]);

  const channels: ChannelItem[] = [];

  // Live channels (prefer .m3u8 for HLS smoothness; player also supports .ts fallback!)
  if (Array.isArray(liveStreams)) {
    for (const item of liveStreams) {
      const sid = Number(item.stream_id);
      if (!sid) continue;
      channels.push({
        id: `${source.id}_live_${sid}`,
        sourceId: source.id,
        name: String(item.name || `Kanal ${sid}`).trim(),
        url: `${base}/live/${encodeURIComponent(user)}/${encodeURIComponent(pass)}/${sid}.m3u8`,
        logo: item.stream_icon || undefined,
        group: liveCatMap.get(String(item.category_id)) || 'Canlı TV',
        tvgId: item.epg_channel_id || undefined,
        tvgName: item.name || undefined,
        type: 'live',
        streamId: sid,
      });
    }
  }

  // Movies / VOD
  if (Array.isArray(vodStreams)) {
    for (const item of vodStreams) {
      const sid = Number(item.stream_id);
      if (!sid) continue;
      const ext = item.container_extension || 'mp4';
      channels.push({
        id: `${source.id}_vod_${sid}`,
        sourceId: source.id,
        name: String(item.name || `Film ${sid}`).trim(),
        url: `${base}/movie/${encodeURIComponent(user)}/${encodeURIComponent(pass)}/${sid}.${ext}`,
        logo: item.stream_icon || undefined,
        group: vodCatMap.get(String(item.category_id)) || 'Filmler',
        type: 'movie',
        streamId: sid,
        containerExtension: ext,
        rating: item.rating ? String(item.rating) : undefined,
      });
    }
  }

  // Series
  if (Array.isArray(seriesList)) {
    for (const item of seriesList) {
      const sid = Number(item.series_id);
      if (!sid) continue;
      channels.push({
        id: `${source.id}_series_${sid}`,
        sourceId: source.id,
        name: String(item.name || `Dizi ${sid}`).trim(),
        url: '', // loaded per episode via get_series_info
        logo: item.cover || undefined,
        backdrop:
          Array.isArray(item.backdrop_path) && item.backdrop_path.length
            ? item.backdrop_path[0]
            : undefined,
        group: seriesCatMap.get(String(item.category_id)) || 'Diziler',
        type: 'series',
        seriesId: sid,
        rating: item.rating ? String(item.rating) : undefined,
        plot: item.plot || undefined,
        cast: item.cast || undefined,
        director: item.director || undefined,
        genre: item.genre || undefined,
        year: item.releaseDate || undefined,
      });
    }
  }

  return {
    channels,
    accountInfo,
    epgUrl: source.epgUrl || getXtreamEpgUrl(source),
  };
}

export async function fetchXtreamSeriesInfo(
  source: PlaylistSource,
  seriesId: number,
  userAgent?: string
): Promise<SeriesDetail> {
  if (!source.serverUrl || !source.username || !source.password) {
    throw new Error('Xtream hesap bilgisi eksik.');
  }
  const base = cleanBaseUrl(source.serverUrl);
  const user = source.username.trim();
  const pass = source.password.trim();

  const data: any = await xtreamApiCall(
    base,
    user,
    pass,
    'get_series_info',
    { series_id: String(seriesId) },
    userAgent
  );

  const info = data?.info || {};
  const episodesObj = data?.episodes || {};
  const seasons: Record<number, SeriesEpisode[]> = {};

  for (const [seasonKey, epList] of Object.entries(episodesObj)) {
    const sNum = Number(seasonKey) || 1;
    if (!Array.isArray(epList)) continue;
    seasons[sNum] = epList.map((ep: any, idx: number) => {
      const ext = ep.container_extension || 'mp4';
      const epId = String(ep.id);
      return {
        id: epId,
        episodeNum: Number(ep.episode_num) || idx + 1,
        seasonNum: sNum,
        title: ep.title || `Bölüm ${ep.episode_num || idx + 1}`,
        containerExtension: ext,
        url: `${base}/series/${encodeURIComponent(user)}/${encodeURIComponent(pass)}/${epId}.${ext}`,
        duration: ep.info?.duration || undefined,
        plot: ep.info?.plot || undefined,
        cover: ep.info?.movie_image || info.cover || undefined,
        rating: ep.info?.rating ? String(ep.info.rating) : undefined,
      };
    });
  }

  return {
    seriesId,
    name: info.name || 'Dizi',
    cover: info.cover || undefined,
    backdrop:
      Array.isArray(info.backdrop_path) && info.backdrop_path.length
        ? info.backdrop_path[0]
        : undefined,
    plot: info.plot || undefined,
    genre: info.genre || undefined,
    cast: info.cast || undefined,
    director: info.director || undefined,
    rating: info.rating ? String(info.rating) : undefined,
    releaseDate: info.releaseDate || undefined,
    seasons,
  };
}
