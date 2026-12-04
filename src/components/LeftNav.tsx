import React from 'react';
import {
  Home,
  Tv,
  Film,
  Clapperboard,
  Trophy,
  FolderPlus,
  History,
  Search,
  Heart,
  CalendarClock,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { PlaylistSource } from '../types';

export type NavSection =
  | 'dashboard'
  | 'live'
  | 'movie'
  | 'series'
  | 'sports'
  | 'resume'
  | 'search'
  | 'favorites'
  | 'epg';

interface LeftNavProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeSource: PlaylistSource | null;
  favoritesCount: number;
  historyCount: number;
  onOpenPlaylists: () => void;
  onOpenSettings: () => void;
}

export const LeftNav: React.FC<LeftNavProps> = ({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  activeSource,
  favoritesCount,
  historyCount,
  onOpenPlaylists,
  onOpenSettings,
}) => {
  const profileName = activeSource?.username || activeSource?.name || 'Demir';
  const profileInitial = profileName.trim().charAt(0).toUpperCase() || 'D';

  return (
    <aside className={`left-nav ${collapsed ? 'collapsed' : ''}`}>
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
        {/* Brand Header */}
        <div className="nav-brand-row">
          <div className="nav-brand-left">
            <svg width="26" height="26" viewBox="0 0 512 512" style={{ flexShrink: 0 }}>
              <defs>
                <linearGradient id="demir-red" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#f43f5e" />
                  <stop offset="100%" stopColor="#be123c" />
                </linearGradient>
              </defs>
              <path
                d="M256 32 C164 98 92 174 92 280 C92 384 166 468 256 480 C346 468 420 384 420 280 C420 174 348 98 256 32 Z"
                fill="url(#demir-red)"
              />
              <path d="M212 198 L334 268 L212 338 Z" fill="#ffffff" />
            </svg>
            {!collapsed && (
              <span className="nav-brand-text">
                <span className="white">Demir</span>
                <span className="red">Player</span>
              </span>
            )}
          </div>

          <button
            className="nav-collapse-btn"
            onClick={onToggleCollapse}
            title={collapsed ? 'Menüyü Genişlet' : 'Menüyü Daralt'}
          >
            {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          </button>
        </div>

        <div className="nav-scroll">
          {/* MENU Section */}
          <div className="nav-section">
            {!collapsed && <div className="nav-section-label">MENÜ</div>}

            <button
              className={`nav-item ${activeSection === 'dashboard' ? 'active-red' : ''}`}
              onClick={() => onSelectSection('dashboard')}
              title="Ana Sayfa"
            >
              <Home size={16} />
              {!collapsed && <span>Ana Sayfa</span>}
            </button>

            <button
              className={`nav-item ${activeSection === 'live' ? 'active-red' : ''}`}
              onClick={() => onSelectSection('live')}
              title="Canlı TV"
            >
              <Tv size={16} />
              {!collapsed && <span>Canlı TV</span>}
            </button>

            <button
              className={`nav-item ${activeSection === 'movie' ? 'active-red' : ''}`}
              onClick={() => onSelectSection('movie')}
              title="Filmler"
            >
              <Film size={16} />
              {!collapsed && <span>Filmler</span>}
            </button>

            <button
              className={`nav-item ${activeSection === 'series' ? 'active-red' : ''}`}
              onClick={() => onSelectSection('series')}
              title="Diziler"
            >
              <Clapperboard size={16} />
              {!collapsed && <span>Diziler</span>}
            </button>

            <button
              className={`nav-item ${activeSection === 'sports' ? 'active-red' : ''}`}
              onClick={() => onSelectSection('sports')}
              title="Spor & Futbol"
            >
              <Trophy size={16} />
              {!collapsed && <span>Spor</span>}
            </button>
          </div>

          {/* TOOLS Section */}
          <div className="nav-section">
            {!collapsed && <div className="nav-section-label">ARAÇLAR</div>}

            <button
              className="nav-item"
              onClick={onOpenPlaylists}
              title="Kaynaklar / Liste Ekle"
            >
              <FolderPlus size={16} />
              {!collapsed && <span>Kaynaklar</span>}
            </button>

            <button
              className={`nav-item ${activeSection === 'resume' ? 'active-card' : ''}`}
              onClick={() => onSelectSection('resume')}
              title="Kaldığın Yerden (Son İzlenenler)"
            >
              <History size={16} />
              {!collapsed && (
                <>
                  <span>Son İzlenen</span>
                  {historyCount > 0 && <span className="nav-count-pill">{historyCount}</span>}
                </>
              )}
            </button>

            <button
              className={`nav-item subtle-card ${activeSection === 'search' ? 'active-card' : ''}`}
              onClick={() => onSelectSection('search')}
              title="Genel Arama (Ctrl+F)"
            >
              <Search size={16} />
              {!collapsed && <span>Arama</span>}
            </button>

            <button
              className={`nav-item subtle-card ${activeSection === 'favorites' ? 'active-card' : ''}`}
              onClick={() => onSelectSection('favorites')}
              title="Favoriler"
            >
              <Heart size={16} />
              {!collapsed && (
                <>
                  <span>Favoriler</span>
                  {favoritesCount > 0 && <span className="nav-count-pill">{favoritesCount}</span>}
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="nav-footer">
        <button
          className={`nav-item amber-link ${activeSection === 'epg' ? 'active-card' : ''}`}
          onClick={() => onSelectSection('epg')}
          title="EPG Yayın Akışı Rehberi"
        >
          <CalendarClock size={16} />
          {!collapsed && <span>TV Rehberi (EPG)</span>}
        </button>

        <button className="nav-item" onClick={onOpenSettings} title="Ayarlar">
          <Settings size={16} />
          {!collapsed && <span>Ayarlar</span>}
        </button>

        <button
          className="nav-profile-btn"
          onClick={onOpenPlaylists}
          title="Aktif Profili / Kaynağı Yönet"
        >
          <div className="profile-avatar">{profileInitial}</div>
          {!collapsed && (
            <span
              style={{
                fontSize: 12.5,
                fontWeight: 600,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {profileName}
            </span>
          )}
        </button>
      </div>
    </aside>
  );
};
