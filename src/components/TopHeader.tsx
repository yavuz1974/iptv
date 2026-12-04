import React, { useState, useRef, useEffect } from 'react';
import {
  Minus,
  Square,
  Copy,
  X,
  Bell,
  ChevronDown,
  ShieldCheck,
  FolderPlus,
  RefreshCw,
  Check,
  Pin,
} from 'lucide-react';
import { PlaylistSource, WindowState } from '../types';

interface WindowTitleBarProps {
  windowState: WindowState;
}

export const WindowTitleBar: React.FC<WindowTitleBarProps> = ({ windowState }) => {
  const isElectron = Boolean(window.demirAPI);

  return (
    <div className="win-titlebar">
      <span className="win-titlebar-name">Demir Player</span>

      {isElectron && (
        <div className="win-controls no-drag">
          <button
            className="win-btn"
            style={{ color: windowState.isAlwaysOnTop ? '#f43f5e' : undefined }}
            onClick={() => window.demirAPI?.setAlwaysOnTop(!windowState.isAlwaysOnTop)}
            title="Her Zaman Üstte Tut"
          >
            <Pin size={12} />
          </button>
          <button
            className="win-btn"
            onClick={() => window.demirAPI?.minimize()}
            title="Küçült"
          >
            <Minus size={13} />
          </button>
          <button
            className="win-btn"
            onClick={() => window.demirAPI?.toggleMaximize()}
            title={windowState.isMaximized ? 'Önceki Boyut' : 'Ekranı Kapla'}
          >
            {windowState.isMaximized ? <Copy size={11} /> : <Square size={11} />}
          </button>
          <button
            className="win-btn close"
            onClick={() => window.demirAPI?.close()}
            title="Kapat"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
};

interface TopStatusBarProps {
  playlists: PlaylistSource[];
  activeSource: PlaylistSource | null;
  totalChannelsCount: number;
  epgLoaded: boolean;
  isLoading: boolean;
  onSelectPlaylist: (id: string) => void;
  onRefreshActive: () => void;
  onOpenPlaylists: () => void;
  onOpenEpg: () => void;
}

export const TopStatusBar: React.FC<TopStatusBarProps> = ({
  playlists,
  activeSource,
  totalChannelsCount,
  epgLoaded,
  isLoading,
  onSelectPlaylist,
  onRefreshActive,
  onOpenPlaylists,
  onOpenEpg,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const sourceTag =
    activeSource?.type === 'xtream'
      ? 'XTREAM'
      : activeSource?.type === 'demo'
      ? 'DEMO'
      : 'M3U';

  const statusDetail =
    activeSource?.type === 'xtream' && activeSource.accountInfo?.expDate
      ? `Bitiş: ${activeSource.accountInfo.expDate}`
      : `${totalChannelsCount.toLocaleString('tr-TR')} içerik`;

  return (
    <header className="top-status-bar">
      <button
        className="status-gold-pill"
        onClick={onOpenPlaylists}
        title="Kaynak ve hesap detayları"
      >
        <ShieldCheck size={14} />
        <span style={{ fontWeight: 800, letterSpacing: 0.4 }}>DEMİR PRO</span>
        <span className="status-gold-sep" />
        <span style={{ color: '#fef08a', fontWeight: 500 }}>{statusDetail}</span>
      </button>

      <div className="top-bar-right">
        <button
          className="notif-btn"
          onClick={onOpenEpg}
          title={epgLoaded ? 'EPG Rehberi Aktif' : 'EPG Yayın Akışı Rehberi'}
        >
          <Bell size={15} />
          {epgLoaded && <span className="notif-dot" />}
        </button>

        <div className="connected-pill-wrap" ref={dropRef}>
          <button
            className="connected-pill"
            onClick={() => setDropdownOpen((v) => !v)}
          >
            <span className={`connected-dot ${!activeSource ? 'offline' : ''}`} />
            <span style={{ color: '#9ca3af', fontWeight: 500 }}>BAĞLI</span>
            <span style={{ color: '#ffffff', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {activeSource?.name || 'Kaynak Yok'}
            </span>
            {activeSource && <span className="source-type-chip">{sourceTag}</span>}
            <ChevronDown size={13} color="#9ca3af" />
          </button>

          {dropdownOpen && (
            <div className="source-dropdown">
              <div className="popup-menu-title">Kayıtlı Kaynaklar</div>
              {playlists.map((pl) => (
                <button
                  key={pl.id}
                  className={`popup-menu-item ${pl.id === activeSource?.id ? 'selected' : ''}`}
                  onClick={() => {
                    onSelectPlaylist(pl.id);
                    setDropdownOpen(false);
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {pl.name}
                  </span>
                  {pl.id === activeSource?.id && <Check size={13} />}
                </button>
              ))}
              <div style={{ height: 1, background: 'var(--border-hairline)', margin: '6px 0' }} />
              {activeSource && (
                <button
                  className="popup-menu-item"
                  onClick={() => {
                    onRefreshActive();
                    setDropdownOpen(false);
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <RefreshCw size={13} className={isLoading ? 'spin-icon' : ''} />
                    Aktif Listeyi Yenile
                  </span>
                </button>
              )}
              <button
                className="popup-menu-item"
                onClick={() => {
                  onOpenPlaylists();
                  setDropdownOpen(false);
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#fda4af' }}>
                  <FolderPlus size={13} />
                  Yeni M3U / Xtream Ekle
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
