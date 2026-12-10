import React from 'react';
import { Tv, Film, Clapperboard, Heart, History, FolderPlus, Play } from 'lucide-react';
import { ChannelItem, HistoryEntry, PlaylistSource } from '../types';
import { NavSection } from './LeftNav';

interface DashboardViewProps {
  activeSource: PlaylistSource | null;
  liveCount: number;
  movieCount: number;
  seriesCount: number;
  favorites: ChannelItem[];
  history: HistoryEntry[];
  onNavigate: (section: NavSection) => void;
  onSelectChannel: (ch: ChannelItem) => void;
  onOpenPlaylists: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  activeSource,
  liveCount,
  movieCount,
  seriesCount,
  favorites,
  history,
  onNavigate,
  onSelectChannel,
  onOpenPlaylists,
}) => {
  return (
    <div className="dashboard-view">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: -0.3 }}>
            Hoş Geldiniz — Demir Player
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>
            Aktif Kaynak: <strong style={{ color: 'var(--text-primary)' }}>{activeSource?.name || 'Henüz kaynak seçilmedi'}</strong>
            {activeSource?.accountInfo?.expDate ? ` · Bitiş: ${activeSource.accountInfo.expDate}` : ''}
          </p>
        </div>
        <button className="btn btn-primary" onClick={onOpenPlaylists}>
          <FolderPlus size={15} />
          Kaynak Ekle / Değiştir
        </button>
      </div>

      {/* Stat Cards */}
      <div className="dash-stats-grid">
        <div className="dash-stat-card" onClick={() => onNavigate('live')}>
          <div>
            <div style={{ fontSize: 12, color: '#9ca3af', fontWeight: 600 }}>Canlı TV</div>
            <div className="dash-stat-val">{liveCount.toLocaleString('tr-TR')}</div>
          </div>
          <Tv size={26} color="#e11d48" />
        </div>

        <div className="dash-stat-card" onClick={() => onNavigate('movie')}>
          <div>
            <div style={{ fontSize: 12, color: '#9ca3af', fontWeight: 600 }}>Filmler</div>
            <div className="dash-stat-val">{movieCount.toLocaleString('tr-TR')}</div>
          </div>
          <Film size={26} color="#3b82f6" />
        </div>

        <div className="dash-stat-card" onClick={() => onNavigate('series')}>
          <div>
            <div style={{ fontSize: 12, color: '#9ca3af', fontWeight: 600 }}>Diziler</div>
            <div className="dash-stat-val">{seriesCount.toLocaleString('tr-TR')}</div>
          </div>
          <Clapperboard size={26} color="#a855f7" />
        </div>

        <div className="dash-stat-card" onClick={() => onNavigate('favorites')}>
          <div>
            <div style={{ fontSize: 12, color: '#9ca3af', fontWeight: 600 }}>Favoriler</div>
            <div className="dash-stat-val">{favorites.length.toLocaleString('tr-TR')}</div>
          </div>
          <Heart size={26} color="#f59e0b" />
        </div>
      </div>

      {/* Continue Watching / History */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <History size={16} color="#e11d48" />
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Kaldığın Yerden Devam Et</h2>
        </div>

        {history.length === 0 ? (
          <div style={{ color: '#71717a', fontSize: 12.5 }}>
            Henüz izleme geçmişi yok. Canlı TV sekmesinden bir kanal seçerek başlayabilirsiniz.
          </div>
        ) : (
          <div className="dash-quick-grid">
            {history.slice(0, 8).map((h) => (
              <div
                key={h.channelId}
                className="dash-channel-tile"
                onClick={() =>
                  onSelectChannel({
                    id: h.channelId,
                    sourceId: h.sourceId,
                    name: h.name,
                    url: h.url,
                    logo: h.logo,
                    group: h.group,
                    tvgId: h.tvgId,
                    type: h.type,
                  })
                }
              >
                <div className="ch-card-logo" style={{ width: 40, height: 40 }}>
                  {h.logo ? <img src={h.logo} alt="" /> : <Play size={16} />}
                </div>
                <div className="ch-card-meta">
                  <div className="ch-card-title">{h.name}</div>
                  <div className="ch-card-epg">{h.group}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Favorites Row */}
      {favorites.length > 0 && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Heart size={16} color="#f59e0b" />
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>Favori Kanalların</h2>
          </div>
          <div className="dash-quick-grid">
            {favorites.slice(0, 8).map((ch) => (
              <div
                key={ch.id}
                className="dash-channel-tile"
                onClick={() => onSelectChannel(ch)}
              >
                <div className="ch-card-logo" style={{ width: 40, height: 40 }}>
                  {ch.logo ? <img src={ch.logo} alt="" /> : <Tv size={16} />}
                </div>
                <div className="ch-card-meta">
                  <div className="ch-card-title">{ch.name}</div>
                  <div className="ch-card-epg">{ch.group}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
