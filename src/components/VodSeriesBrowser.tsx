import React, { useMemo, useState, useEffect } from 'react';
import {
  Search,
  X,
  Play,
  Star,
  ArrowLeft,
  Film,
  Clapperboard,
  Layers,
  Loader2,
} from 'lucide-react';
import { ChannelItem, PlaylistSource, SeriesDetail, SeriesEpisode } from '../types';
import { fetchXtreamSeriesInfo } from '../utils/xtreamClient';
import { normalizeTurkish } from '../utils/bridge';

interface VodSeriesBrowserProps {
  mode: 'movie' | 'series';
  items: ChannelItem[];
  activeSource: PlaylistSource | null;
  favoritesSet: Set<string>;
  userAgent: string;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  onPlayItem: (item: ChannelItem) => void;
  onToggleFavorite: (channelId: string) => void;
}

export const VodSeriesBrowser: React.FC<VodSeriesBrowserProps> = ({
  mode,
  items,
  activeSource,
  favoritesSet,
  userAgent,
  selectedCategory,
  onSelectCategory,
  onPlayItem,
  onToggleFavorite,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(120);

  // Xtream Series detail drawer state
  const [selectedSeries, setSelectedSeries] = useState<ChannelItem | null>(null);
  const [seriesDetail, setSeriesDetail] = useState<SeriesDetail | null>(null);
  const [loadingSeries, setLoadingSeries] = useState(false);
  const [seriesError, setSeriesError] = useState<string | null>(null);
  const [activeSeason, setActiveSeason] = useState<number>(1);

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      const grp = item.group || (mode === 'movie' ? 'Filmler' : 'Diziler');
      map.set(grp, (map.get(grp) || 0) + 1);
    }
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [items, mode]);

  useEffect(() => {
    setSearchQuery('');
    setSelectedSeries(null);
    setSeriesDetail(null);
    setVisibleLimit(120);
  }, [mode, activeSource?.id]);

  useEffect(() => {
    if (
      selectedCategory !== '__ALL__' &&
      selectedCategory !== '__FAV__' &&
      categories.length > 0 &&
      !categories.some((c) => c.name === selectedCategory)
    ) {
      onSelectCategory('__ALL__');
    }
  }, [categories, selectedCategory, onSelectCategory]);

  const filteredItems = useMemo(() => {
    let base =
      selectedCategory === '__ALL__'
        ? items
        : selectedCategory === '__FAV__'
        ? items.filter((i) => favoritesSet.has(i.id))
        : items.filter((i) => (i.group || '') === selectedCategory);

    const q = normalizeTurkish(searchQuery);
    if (!q) return base;
    return base.filter(
      (i) =>
        normalizeTurkish(i.name).includes(q) || normalizeTurkish(i.group).includes(q)
    );
  }, [items, selectedCategory, searchQuery, favoritesSet]);

  const handleCardClick = async (item: ChannelItem) => {
    // Direct playable movie OR M3U series episode with URL
    if (mode === 'movie' || (item.url && !item.seriesId)) {
      onPlayItem(item);
      return;
    }

    // Xtream Series -> load seasons & episodes
    if (item.seriesId && activeSource?.type === 'xtream') {
      setSelectedSeries(item);
      setSeriesDetail(null);
      setSeriesError(null);
      setLoadingSeries(true);
      try {
        const detail = await fetchXtreamSeriesInfo(activeSource, item.seriesId, userAgent);
        setSeriesDetail(detail);
        const seasonNums = Object.keys(detail.seasons)
          .map(Number)
          .sort((a, b) => a - b);
        if (seasonNums.length > 0) {
          setActiveSeason(seasonNums[0]);
        }
      } catch (err: any) {
        setSeriesError(err?.message || 'Dizi bölümleri yüklenemedi.');
      } finally {
        setLoadingSeries(false);
      }
    }
  };

  const handlePlayEpisode = (ep: SeriesEpisode) => {
    if (!selectedSeries) return;
    const playable: ChannelItem = {
      id: `${selectedSeries.id}_s${ep.seasonNum}_e${ep.episodeNum}_${ep.id}`,
      sourceId: selectedSeries.sourceId,
      name: `${selectedSeries.name} — S${String(ep.seasonNum).padStart(2, '0')}E${String(
        ep.episodeNum
      ).padStart(2, '0')} • ${ep.title}`,
      url: ep.url,
      logo: ep.cover || selectedSeries.logo,
      group: selectedSeries.group,
      type: 'series',
      containerExtension: ep.containerExtension,
      plot: ep.plot || selectedSeries.plot,
    };
    onPlayItem(playable);
  };

  const shownItems = filteredItems.slice(0, visibleLimit);

  return (
    <div className="vod-browser">
      {/* Left Category Rail */}
      <aside className="categories-col" style={{ width: 225, minWidth: 205 }}>
        <div style={{ padding: '12px 10px 10px' }}>
          <div className="pill-search-box">
            <Search size={14} />
            <input
              className="pill-search-input"
              type="text"
              placeholder={mode === 'movie' ? 'Film ara...' : 'Dizi ara...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button className="pill-search-clear" onClick={() => setSearchQuery('')}>
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="cat-list-scroll">
          <button
            className={`cat-row-btn ${selectedCategory === '__ALL__' ? 'active' : ''}`}
            onClick={() => {
              onSelectCategory('__ALL__');
              setSelectedSeries(null);
            }}
          >
            <span className="cat-row-name" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Layers size={13} />
              Tümü
            </span>
            <span className="cat-row-count">{items.length}</span>
          </button>

          <button
            className={`cat-row-btn ${selectedCategory === '__FAV__' ? 'active' : ''}`}
            onClick={() => {
              onSelectCategory('__FAV__');
              setSelectedSeries(null);
            }}
          >
            <span className="cat-row-name" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Star size={13} />
              Favoriler
            </span>
            <span className="cat-row-count">
              {items.filter((i) => favoritesSet.has(i.id)).length}
            </span>
          </button>

          {categories.map((cat) => (
            <button
              key={cat.name}
              className={`cat-row-btn ${selectedCategory === cat.name ? 'active' : ''}`}
              onClick={() => {
                onSelectCategory(cat.name);
                setSelectedSeries(null);
              }}
              title={cat.name}
            >
              <span className="cat-row-name">{cat.name}</span>
              <span className="cat-row-count">{cat.count}</span>
            </button>
          ))}
        </div>
      </aside>

      {/* Right Content Grid or Series Episodes Drawer */}
      <div className="vod-content-area">
        {selectedSeries ? (
          <div className="series-detail-panel">
            <div>
              <button className="btn" onClick={() => setSelectedSeries(null)}>
                <ArrowLeft size={14} />
                Dizilere Dön
              </button>
            </div>

            <div className="series-hero">
              <div className="series-hero-poster">
                {selectedSeries.logo ? (
                  <img src={selectedSeries.logo} alt={selectedSeries.name} />
                ) : (
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <Clapperboard size={36} />
                  </div>
                )}
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h2 style={{ fontSize: 20, fontWeight: 700 }}>{selectedSeries.name}</h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
                  {selectedSeries.year && <span className="badge badge-tech">{selectedSeries.year}</span>}
                  {selectedSeries.rating && (
                    <span className="badge badge-tech" style={{ color: 'var(--amber)' }}>
                      ★ {selectedSeries.rating}
                    </span>
                  )}
                  {(seriesDetail?.genre || selectedSeries.genre) && (
                    <span className="badge badge-tech">{seriesDetail?.genre || selectedSeries.genre}</span>
                  )}
                </div>
                {(seriesDetail?.plot || selectedSeries.plot) && (
                  <p style={{ color: 'var(--text-secondary)', fontSize: 13, maxWidth: 740 }}>
                    {seriesDetail?.plot || selectedSeries.plot}
                  </p>
                )}
                {(seriesDetail?.cast || selectedSeries.cast) && (
                  <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                    <strong>Oyuncular:</strong> {seriesDetail?.cast || selectedSeries.cast}
                  </p>
                )}
              </div>
            </div>

            {loadingSeries && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 20, color: 'var(--text-secondary)' }}>
                <Loader2 size={18} className="spin-icon" />
                Sezon ve bölümler yükleniyor...
              </div>
            )}

            {seriesError && <div className="alert-box alert-error">{seriesError}</div>}

            {seriesDetail && (
              <>
                <div className="season-tabs">
                  {Object.keys(seriesDetail.seasons)
                    .map(Number)
                    .sort((a, b) => a - b)
                    .map((sNum) => (
                      <button
                        key={sNum}
                        className={`btn ${activeSeason === sNum ? 'btn-primary' : ''}`}
                        onClick={() => setActiveSeason(sNum)}
                      >
                        {sNum}. Sezon ({seriesDetail.seasons[sNum]?.length || 0})
                      </button>
                    ))}
                </div>

                <div className="episode-list">
                  {(seriesDetail.seasons[activeSeason] || []).map((ep) => (
                    <div
                      key={ep.id}
                      className="episode-row"
                      onClick={() => handlePlayEpisode(ep)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                        <div
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 8,
                            background: 'var(--bg-active)',
                            color: 'var(--accent)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            flexShrink: 0,
                          }}
                        >
                          {ep.episodeNum}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: 13.5 }}>{ep.title}</div>
                          {ep.plot && (
                            <div
                              style={{
                                fontSize: 12,
                                color: 'var(--text-secondary)',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                maxWidth: 640,
                              }}
                            >
                              {ep.plot}
                            </div>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                        {ep.duration && (
                          <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {ep.duration}
                          </span>
                        )}
                        <span className="btn btn-primary" style={{ padding: '6px 12px' }}>
                          <Play size={13} fill="currentColor" />
                          İzle
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <>
            <div className="vod-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {mode === 'movie' ? (
                  <Film size={17} color="var(--accent)" />
                ) : (
                  <Clapperboard size={17} color="var(--accent)" />
                )}
                <h2 style={{ fontSize: 15, fontWeight: 700 }}>
                  {selectedCategory === '__ALL__'
                    ? mode === 'movie'
                      ? 'Tüm Filmler'
                      : 'Tüm Diziler'
                    : selectedCategory === '__FAV__'
                    ? 'Favoriler'
                    : selectedCategory}
                </h2>
                <span className="badge badge-tech">{filteredItems.length} içerik</span>
              </div>
            </div>

            <div className="vod-grid-scroll">
              {filteredItems.length === 0 ? (
                <div
                  style={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    color: 'var(--text-muted)',
                  }}
                >
                  {mode === 'movie' ? <Film size={40} opacity={0.3} /> : <Clapperboard size={40} opacity={0.3} />}
                  <div style={{ fontSize: 14, fontWeight: 600 }}>
                    Bu kaynakta {mode === 'movie' ? 'film' : 'dizi'} bulunamadı
                  </div>
                  <div style={{ fontSize: 12 }}>
                    Xtream Codes hesabınızı veya VOD içeren M3U listenizi ekleyerek filmleri ve dizileri izleyebilirsiniz.
                  </div>
                </div>
              ) : (
                <>
                  <div className="vod-grid">
                    {shownItems.map((item) => {
                      const isFav = favoritesSet.has(item.id);
                      return (
                        <div
                          key={item.id}
                          className="vod-card"
                          onClick={() => handleCardClick(item)}
                        >
                          <div className="vod-poster">
                            {item.logo ? (
                              <img
                                src={item.logo}
                                alt={item.name}
                                loading="lazy"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            ) : mode === 'movie' ? (
                              <Film size={32} color="var(--text-muted)" />
                            ) : (
                              <Clapperboard size={32} color="var(--text-muted)" />
                            )}
                            {item.rating && Number(item.rating) > 0 && (
                              <span className="vod-rating-tag">★ {item.rating}</span>
                            )}
                            <button
                              className={`fav-star-btn ${isFav ? 'is-fav' : ''}`}
                              style={{
                                position: 'absolute',
                                top: 6,
                                left: 6,
                                background: 'rgba(10,13,19,0.75)',
                                opacity: 1,
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleFavorite(item.id);
                              }}
                              title="Favorilere Ekle/Çıkar"
                            >
                              <Star size={13} fill={isFav ? 'currentColor' : 'none'} />
                            </button>
                          </div>
                          <div className="vod-card-body">
                            <div className="vod-card-title" title={item.name}>
                              {item.name}
                            </div>
                            <div className="vod-card-meta">
                              {item.group} {item.year ? `• ${item.year}` : ''}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {visibleLimit < filteredItems.length && (
                    <div style={{ display: 'flex', justifyContent: 'center', marginTop: 20 }}>
                      <button
                        className="btn btn-primary"
                        onClick={() => setVisibleLimit((v) => v + 120)}
                      >
                        Daha Fazla Göster ({filteredItems.length - visibleLimit} kaldı)
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
