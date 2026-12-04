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
import { getDict, UILanguage } from '../utils/i18n';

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
  uiLanguage: UILanguage;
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
  uiLanguage,
  onOpenPlaylists,
  onOpenSettings,
}) => {
  const t = getDict(uiLanguage);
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
            {!collapsed && <div className="nav-section-label">{t.menu}</div>}

            <button
              className={`nav-item ${activeSection === 'dashboard' ? 'active-red' : ''}`}
              onClick={() => onSelectSection('dashboard')}
              title={t.dashboard}
            >
              <Home size={16} />
              {!collapsed && <span>{t.dashboard}</span>}
            </button>

            <button
              className={`nav-item ${activeSection === 'live' ? 'active-red' : ''}`}
              onClick={() => onSelectSection('live')}
              title={t.liveTv}
            >
              <Tv size={16} />
              {!collapsed && <span>{t.liveTv}</span>}
            </button>

            <button
              className={`nav-item ${activeSection === 'movie' ? 'active-red' : ''}`}
              onClick={() => onSelectSection('movie')}
              title={t.movies}
            >
              <Film size={16} />
              {!collapsed && <span>{t.movies}</span>}
            </button>

            <button
              className={`nav-item ${activeSection === 'series' ? 'active-red' : ''}`}
              onClick={() => onSelectSection('series')}
              title={t.series}
            >
              <Clapperboard size={16} />
              {!collapsed && <span>{t.series}</span>}
            </button>

            <button
              className={`nav-item ${activeSection === 'sports' ? 'active-red' : ''}`}
              onClick={() => onSelectSection('sports')}
              title={t.sports}
            >
              <Trophy size={16} />
              {!collapsed && <span>{t.sports}</span>}
            </button>
          </div>

          {/* TOOLS Section */}
          <div className="nav-section">
            {!collapsed && <div className="nav-section-label">{t.tools}</div>}

            <button
              className="nav-item"
              onClick={onOpenPlaylists}
              title={t.sources}
            >
              <FolderPlus size={16} />
              {!collapsed && <span>{t.sources}</span>}
            </button>

            <button
              className={`nav-item ${activeSection === 'resume' ? 'active-card' : ''}`}
              onClick={() => onSelectSection('resume')}
              title={t.resume}
            >
              <History size={16} />
              {!collapsed && (
                <>
                  <span>{t.resume}</span>
                  {historyCount > 0 && <span className="nav-count-pill">{historyCount}</span>}
                </>
              )}
            </button>

            <button
              className={`nav-item subtle-card ${activeSection === 'search' ? 'active-card' : ''}`}
              onClick={() => onSelectSection('search')}
              title={`${t.search} (Ctrl+F)`}
            >
              <Search size={16} />
              {!collapsed && <span>{t.search}</span>}
            </button>

            <button
              className={`nav-item subtle-card ${activeSection === 'favorites' ? 'active-card' : ''}`}
              onClick={() => onSelectSection('favorites')}
              title={t.favorites}
            >
              <Heart size={16} />
              {!collapsed && (
                <>
                  <span>{t.favorites}</span>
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
          title={t.tvGuideEpg}
        >
          <CalendarClock size={16} />
          {!collapsed && <span>{t.tvGuideEpg}</span>}
        </button>

        <button className="nav-item" onClick={onOpenSettings} title={t.settings}>
          <Settings size={16} />
          {!collapsed && <span>{t.settings}</span>}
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
