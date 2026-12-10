import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import {
  ChannelItem,
  EpgIndex,
  PersistedStore,
  PlayerSettings,
  PlaylistSource,
  WindowState,
} from './types';
import {
  DEFAULT_STORE,
  fetchTextSafe,
  getProxyBaseUrl,
  loadPersistedStore,
  normalizeTurkish,
  savePersistedStore,
} from './utils/bridge';
import { parseM3U } from './utils/m3uParser';
import { loadXtreamPlaylist } from './utils/xtreamClient';
import { parseXmltv } from './utils/epgParser';
import { buildDemoChannels, buildDemoEpg, DEMO_SOURCE_ID } from './utils/demoPlaylist';
import { getDict } from './utils/i18n';
import { LeftNav, NavSection } from './components/LeftNav';
import { WindowTitleBar, TopStatusBar } from './components/TopHeader';
import { ChannelColumns } from './components/ChannelColumns';
import { VideoPlayer } from './components/VideoPlayer';
import { VodSeriesBrowser } from './components/VodSeriesBrowser';
import { EpgGuideView } from './components/EpgGuideView';
import { DashboardView } from './components/DashboardView';
import { PlaylistManagerModal } from './components/PlaylistManagerModal';
import { SettingsModal } from './components/SettingsModal';

const SPORTS_KEYWORDS = [
  'spor',
  'sport',
  'futbol',
  'football',
  'soccer',
  'bein',
  's sport',
  'tivibu',
  'exxen',
  'nba',
  'euro',
  'f1',
  'formula',
  'ufc',
  'match',
  'lig',
];

export default function App() {
  const [store, setStore] = useState<PersistedStore>(DEFAULT_STORE);
  const [hydrated, setHydrated] = useState(false);
  const [proxyBaseUrl, setProxyBaseUrl] = useState('');
  const [windowState, setWindowState] = useState<WindowState>({
    isMaximized: false,
    isFullScreen: false,
    isAlwaysOnTop: false,
  });

  const [activeSection, setActiveSection] = useState<NavSection>('live');
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [selectedCategoryBySection, setSelectedCategoryBySection] = useState<Record<string, string>>({
    live: '__ALL__',
    sports: '__ALL__',
    search: '__ALL__',
    movie: '__ALL__',
    series: '__ALL__',
  });

  const setSectionCategory = useCallback((section: string, category: string) => {
    setSelectedCategoryBySection((prev) =>
      prev[section] === category ? prev : { ...prev, [section]: category }
    );
  }, []);

  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [activeChannel, setActiveChannel] = useState<ChannelItem | null>(null);
  const [expandedWatch, setExpandedWatch] = useState(false);

  const [epg, setEpg] = useState<EpgIndex | null>(null);
  const [currentEpgUrl, setCurrentEpgUrl] = useState('');
  const [isLoadingEpg, setIsLoadingEpg] = useState(false);
  const [epgError, setEpgError] = useState<string | null>(null);

  const [isLoadingSource, setIsLoadingSource] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [sourceError, setSourceError] = useState<string | null>(null);

  const [showPlaylistsModal, setShowPlaylistsModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  // Init Electron bridge & persisted store
  useEffect(() => {
    let unsubWin: (() => void) | undefined;

    (async () => {
      const [proxyUrl, saved] = await Promise.all([
        getProxyBaseUrl(),
        loadPersistedStore(),
      ]);
      setProxyBaseUrl(proxyUrl);

      if (window.demirAPI) {
        const isMax = await window.demirAPI.isMaximized();
        setWindowState((prev) => ({ ...prev, isMaximized: isMax }));
        unsubWin = window.demirAPI.onWindowStateChange((st) => {
          setWindowState(st);
        });
      }

      if (saved.playlists.length === 0) {
        const demoSource: PlaylistSource = {
          id: DEMO_SOURCE_ID,
          name: 'Ücretsiz Demo',
          type: 'demo',
          addedAt: Date.now(),
        };
        const initial: PersistedStore = {
          ...saved,
          playlists: [demoSource],
          activePlaylistId: demoSource.id,
        };
        setStore(initial);
        await savePersistedStore(initial);
      } else {
        setStore(saved);
      }

      setHydrated(true);
    })();

    return () => {
      unsubWin?.();
    };
  }, []);

  // Persist store changes
  useEffect(() => {
    if (!hydrated) return;
    savePersistedStore(store);
  }, [store, hydrated]);

  // Apply active theme attribute to root document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', store.settings.theme || 'dark');
  }, [store.settings.theme]);

  // Ctrl+F global search focus
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setExpandedWatch(false);
        if (
          activeSection !== 'live' &&
          activeSection !== 'sports' &&
          activeSection !== 'favorites' &&
          activeSection !== 'resume' &&
          activeSection !== 'search'
        ) {
          setActiveSection('search');
        }
        setTimeout(() => searchInputRef.current?.focus(), 40);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSection]);

  const loadEpgFromUrl = useCallback(
    async (url: string, silent = false) => {
      if (!url) return;
      setIsLoadingEpg(true);
      setEpgError(null);
      setCurrentEpgUrl(url);
      try {
        const xml = await fetchTextSafe(url, store.settings.userAgent);
        const parsed = parseXmltv(xml);
        setEpg(parsed);
        if (!silent) {
          showToast(`EPG yüklendi: ${parsed.channelCount} kanal, ${parsed.programCount} program.`);
        }
      } catch (err: any) {
        if (!silent) {
          setEpgError(err?.message || 'EPG verisi indirilemedi.');
        }
      } finally {
        setIsLoadingEpg(false);
      }
    },
    [store.settings.userAgent, showToast]
  );

  const loadEpgFromFile = useCallback(async () => {
    if (!window.demirAPI) return;
    const res = await window.demirAPI.openEPGFile();
    if (res.canceled) return;
    if (res.error || !res.content) {
      setEpgError(res.error || 'EPG dosyası okunamadı.');
      return;
    }
    setIsLoadingEpg(true);
    setEpgError(null);
    try {
      const parsed = parseXmltv(res.content);
      setEpg(parsed);
      showToast(`EPG yüklendi: ${parsed.channelCount} kanal, ${parsed.programCount} program.`);
    } catch (err: any) {
      setEpgError(err?.message || 'XMLTV dosyası ayrıştırılamadı.');
    } finally {
      setIsLoadingEpg(false);
    }
  }, [showToast]);

  const loadSourceChannels = useCallback(
    async (source: PlaylistSource, autoResumeLast = false) => {
      setIsLoadingSource(true);
      setSourceError(null);
      setLoadingMessage(`"${source.name}" yükleniyor...`);

      try {
        let loadedChannels: ChannelItem[] = [];
        let detectedEpgUrl = source.epgUrl || '';

        if (source.type === 'demo') {
          loadedChannels = buildDemoChannels();
          setEpg(buildDemoEpg());
          setCurrentEpgUrl('');
        } else if (source.type === 'm3u_file') {
          const parsed = parseM3U(source.rawContent || '', source.id);
          loadedChannels = parsed.channels;
          if (!detectedEpgUrl && parsed.epgUrl) detectedEpgUrl = parsed.epgUrl;
        } else if (source.type === 'm3u_url') {
          if (!source.url) throw new Error('M3U URL eksik.');
          setLoadingMessage('M3U listesi indiriliyor...');
          const text = await fetchTextSafe(source.url, store.settings.userAgent);
          setLoadingMessage('Kanallar ayrıştırılıyor...');
          const parsed = parseM3U(text, source.id);
          loadedChannels = parsed.channels;
          if (!detectedEpgUrl && parsed.epgUrl) detectedEpgUrl = parsed.epgUrl;
        } else if (source.type === 'xtream') {
          const result = await loadXtreamPlaylist(
            source,
            store.settings.userAgent,
            (msg) => setLoadingMessage(msg)
          );
          loadedChannels = result.channels;
          detectedEpgUrl = result.epgUrl;
          setStore((prev) => ({
            ...prev,
            playlists: prev.playlists.map((p) =>
              p.id === source.id
                ? { ...p, accountInfo: result.accountInfo, lastUpdated: Date.now() }
                : p
            ),
          }));
        }

        if (loadedChannels.length === 0) {
          throw new Error('Bu listede oynatılabilir kanal bulunamadı.');
        }

        setChannels(loadedChannels);
        showToast(`${source.name}: ${loadedChannels.length.toLocaleString('tr-TR')} içerik yüklendi.`);

        // Auto-select first live channel (or last watched) so the white card & preview stage match the reference immediately
        const firstLive = loadedChannels.find((c) => c.type === 'live') || loadedChannels[0];
        if (autoResumeLast && store.settings.autoPlayLastChannel && store.lastChannelId) {
          const last = loadedChannels.find((c) => c.id === store.lastChannelId);
          setActiveChannel(last || firstLive || null);
        } else {
          setActiveChannel(firstLive || null);
        }

        if (detectedEpgUrl) {
          setCurrentEpgUrl(detectedEpgUrl);
          loadEpgFromUrl(detectedEpgUrl, true);
        } else if (source.type !== 'demo') {
          setEpg(null);
        }
      } catch (err: any) {
        setSourceError(err?.message || 'Kaynak yüklenirken hata oluştu.');
        throw err;
      } finally {
        setIsLoadingSource(false);
        setLoadingMessage('');
      }
    },
    [
      store.settings.userAgent,
      store.settings.autoPlayLastChannel,
      store.lastChannelId,
      showToast,
      loadEpgFromUrl,
    ]
  );

  // Initial playlist load after hydration
  const initialLoadedRef = useRef(false);
  useEffect(() => {
    if (!hydrated || initialLoadedRef.current) return;
    initialLoadedRef.current = true;
    const active = store.playlists.find((p) => p.id === store.activePlaylistId);
    if (active) {
      loadSourceChannels(active, true).catch(() => {});
    }
  }, [hydrated, store.playlists, store.activePlaylistId, loadSourceChannels]);

  const activeSource = useMemo(
    () => store.playlists.find((p) => p.id === store.activePlaylistId) || null,
    [store.playlists, store.activePlaylistId]
  );

  const liveChannels = useMemo(
    () => channels.filter((c) => c.type === 'live'),
    [channels]
  );
  const movieItems = useMemo(
    () => channels.filter((c) => c.type === 'movie'),
    [channels]
  );
  const seriesItems = useMemo(
    () => channels.filter((c) => c.type === 'series'),
    [channels]
  );

  const sportsChannels = useMemo(() => {
    return liveChannels.filter((c) => {
      const hay = normalizeTurkish(`${c.name} ${c.group}`);
      return SPORTS_KEYWORDS.some((kw) => hay.includes(kw));
    });
  }, [liveChannels]);

  const favoritesSet = useMemo(() => new Set(store.favorites), [store.favorites]);

  const favoriteChannels = useMemo(
    () => channels.filter((c) => favoritesSet.has(c.id)),
    [channels, favoritesSet]
  );

  const historyChannels = useMemo(() => {
    const byId = new Map<string, ChannelItem>();
    for (const c of channels) byId.set(c.id, c);
    return store.history.map(
      (h) =>
        byId.get(h.channelId) || {
          id: h.channelId,
          sourceId: h.sourceId,
          name: h.name,
          url: h.url,
          logo: h.logo,
          group: h.group,
          tvgId: h.tvgId,
          type: h.type,
        }
    );
  }, [channels, store.history]);

  const handleSelectChannel = useCallback((ch: ChannelItem, openExpanded = false) => {
    setActiveChannel(ch);
    if (openExpanded) {
      setExpandedWatch(true);
    }
    setStore((prev) => {
      const nextHistory = [
        {
          channelId: ch.id,
          sourceId: ch.sourceId,
          name: ch.name,
          url: ch.url,
          logo: ch.logo,
          group: ch.group,
          tvgId: ch.tvgId,
          type: ch.type,
          watchedAt: Date.now(),
        },
        ...prev.history.filter((h) => h.channelId !== ch.id),
      ].slice(0, 60);
      return {
        ...prev,
        history: nextHistory,
        lastChannelId: ch.id,
      };
    });
  }, []);

  const handleToggleFavorite = useCallback((channelId: string) => {
    setStore((prev) => {
      const exists = prev.favorites.includes(channelId);
      return {
        ...prev,
        favorites: exists
          ? prev.favorites.filter((id) => id !== channelId)
          : [channelId, ...prev.favorites],
      };
    });
  }, []);

  // Active list for Prev/Next channel switching
  const currentSplitList = useMemo(() => {
    if (activeSection === 'sports') return sportsChannels;
    if (activeSection === 'favorites') return favoriteChannels;
    if (activeSection === 'resume') return historyChannels;
    if (activeSection === 'search') return channels.filter((c) => Boolean(c.url));
    return liveChannels;
  }, [activeSection, sportsChannels, favoriteChannels, historyChannels, channels, liveChannels]);

  const handlePrevNextChannel = useCallback(
    (delta: number) => {
      if (!currentSplitList.length) return;
      if (!activeChannel) {
        handleSelectChannel(currentSplitList[0]);
        return;
      }
      const idx = currentSplitList.findIndex((c) => c.id === activeChannel.id);
      if (idx === -1) {
        handleSelectChannel(currentSplitList[0]);
        return;
      }
      const nextIdx = (idx + delta + currentSplitList.length) % currentSplitList.length;
      handleSelectChannel(currentSplitList[nextIdx]);
    },
    [currentSplitList, activeChannel, handleSelectChannel]
  );

  // Source CRUD
  const handleAddM3UUrl = async (name: string, url: string, epgUrl?: string) => {
    const newSource: PlaylistSource = {
      id: `m3u_${Date.now()}`,
      name,
      type: 'm3u_url',
      url,
      epgUrl,
      addedAt: Date.now(),
      lastUpdated: Date.now(),
    };
    try {
      await loadSourceChannels(newSource);
      setStore((prev) => ({
        ...prev,
        playlists: [newSource, ...prev.playlists],
        activePlaylistId: newSource.id,
      }));
      setShowPlaylistsModal(false);
    } catch {}
  };

  const handleAddM3UContent = async (
    name: string,
    content: string,
    fileName?: string,
    epgUrl?: string
  ) => {
    const newSource: PlaylistSource = {
      id: `file_${Date.now()}`,
      name,
      type: 'm3u_file',
      rawContent: content,
      fileName,
      epgUrl,
      addedAt: Date.now(),
      lastUpdated: Date.now(),
    };
    try {
      await loadSourceChannels(newSource);
      setStore((prev) => ({
        ...prev,
        playlists: [newSource, ...prev.playlists],
        activePlaylistId: newSource.id,
      }));
      setShowPlaylistsModal(false);
    } catch {}
  };

  const handleAddXtream = async (
    name: string,
    serverUrl: string,
    username: string,
    password: string,
    epgUrl?: string
  ) => {
    const newSource: PlaylistSource = {
      id: `xt_${Date.now()}`,
      name,
      type: 'xtream',
      serverUrl,
      username,
      password,
      epgUrl,
      addedAt: Date.now(),
      lastUpdated: Date.now(),
    };
    try {
      await loadSourceChannels(newSource);
      setStore((prev) => ({
        ...prev,
        playlists: [newSource, ...prev.playlists],
        activePlaylistId: newSource.id,
      }));
      setShowPlaylistsModal(false);
    } catch {}
  };

  const handleAddDemo = async () => {
    const existing = store.playlists.find((p) => p.id === DEMO_SOURCE_ID);
    const demoSource: PlaylistSource = existing || {
      id: DEMO_SOURCE_ID,
      name: 'Ücretsiz Demo',
      type: 'demo',
      addedAt: Date.now(),
    };
    await loadSourceChannels(demoSource);
    setStore((prev) => ({
      ...prev,
      playlists: existing ? prev.playlists : [demoSource, ...prev.playlists],
      activePlaylistId: demoSource.id,
    }));
    setShowPlaylistsModal(false);
  };

  const handleSelectPlaylist = async (id: string) => {
    const found = store.playlists.find((p) => p.id === id);
    if (!found) return;
    setStore((prev) => ({ ...prev, activePlaylistId: id }));
    await loadSourceChannels(found).catch(() => {});
  };

  const handleRefreshPlaylist = async (id: string) => {
    const found = store.playlists.find((p) => p.id === id);
    if (!found) return;
    await loadSourceChannels(found).catch(() => {});
  };

  const handleDeletePlaylist = (id: string) => {
    setStore((prev) => {
      const nextLists = prev.playlists.filter((p) => p.id !== id);
      const nextActive =
        prev.activePlaylistId === id ? nextLists[0]?.id || null : prev.activePlaylistId;
      if (prev.activePlaylistId === id) {
        if (nextLists[0]) {
          loadSourceChannels(nextLists[0]).catch(() => {});
        } else {
          setChannels([]);
          setActiveChannel(null);
          setEpg(null);
        }
      }
      return {
        ...prev,
        playlists: nextLists,
        activePlaylistId: nextActive,
      };
    });
    showToast('Kaynak silindi.');
  };

  const handleUpdateSettings = useCallback((nextSettings: PlayerSettings) => {
    setStore((prev) => ({ ...prev, settings: nextSettings }));
  }, []);

  const handleClearHistory = () => {
    setStore((prev) => ({ ...prev, history: [] }));
    showToast('İzleme geçmişi temizlendi.');
  };

  const isSplitChannelView =
    activeSection === 'live' ||
    activeSection === 'sports' ||
    activeSection === 'favorites' ||
    activeSection === 'resume' ||
    activeSection === 'search';

  const t = getDict(store.settings.uiLanguage);

  const splitHeadingOverride =
    activeSection === 'sports'
      ? t.sportsTitle
      : activeSection === 'favorites'
      ? t.favorites
      : activeSection === 'resume'
      ? t.resume
      : activeSection === 'search'
      ? t.globalSearchTitle
      : undefined;

  return (
    <div className="app-root" data-theme={store.settings.theme || 'dark'}>
      <WindowTitleBar windowState={windowState} />

      <div className="app-body">
        <LeftNav
          activeSection={activeSection}
          onSelectSection={(sec) => {
            setActiveSection(sec);
            setExpandedWatch(false);
            if (sec === 'search') {
              setTimeout(() => searchInputRef.current?.focus(), 60);
            }
          }}
          collapsed={navCollapsed}
          onToggleCollapse={() => setNavCollapsed((v) => !v)}
          activeSource={activeSource}
          favoritesCount={favoriteChannels.length}
          historyCount={store.history.length}
          uiLanguage={store.settings.uiLanguage || 'tr'}
          onOpenPlaylists={() => {
            setSourceError(null);
            setShowPlaylistsModal(true);
          }}
          onOpenSettings={() => setShowSettingsModal(true)}
        />

        <div className="right-shell">
          <TopStatusBar
            playlists={store.playlists}
            activeSource={activeSource}
            totalChannelsCount={channels.length}
            epgLoaded={Boolean(epg && epg.programCount > 0)}
            isLoading={isLoadingSource}
            uiLanguage={store.settings.uiLanguage || 'tr'}
            theme={store.settings.theme || 'dark'}
            onToggleTheme={() =>
              handleUpdateSettings({
                ...store.settings,
                theme: (store.settings.theme || 'dark') === 'dark' ? 'light' : 'dark',
              })
            }
            onChangeUiLanguage={(lang) =>
              handleUpdateSettings({ ...store.settings, uiLanguage: lang })
            }
            onSelectPlaylist={handleSelectPlaylist}
            onRefreshActive={() => {
              if (store.activePlaylistId) handleRefreshPlaylist(store.activePlaylistId);
            }}
            onOpenPlaylists={() => {
              setSourceError(null);
              setShowPlaylistsModal(true);
            }}
            onOpenEpg={() => setActiveSection('epg')}
          />

          <main className="workspace-content">
            {isSplitChannelView && (
              <ChannelColumns
                headingOverride={splitHeadingOverride}
                channels={currentSplitList}
                activeChannel={activeChannel}
                epg={epg}
                showEpgInList={store.settings.showEpgInList}
                isLoadingSource={isLoadingSource}
                hideCategories={activeSection === 'favorites' || activeSection === 'resume'}
                selectedCategory={selectedCategoryBySection[activeSection] || '__ALL__'}
                onSelectCategory={(cat) => setSectionCategory(activeSection, cat)}
                uiLanguage={store.settings.uiLanguage || 'tr'}
                onSelectChannel={(ch) => handleSelectChannel(ch, false)}
                onRefreshSource={() => {
                  if (store.activePlaylistId) handleRefreshPlaylist(store.activePlaylistId);
                }}
                onOpenEpg={() => setActiveSection('epg')}
                searchInputRef={searchInputRef}
              />
            )}

            {activeSection === 'dashboard' && (
              <DashboardView
                activeSource={activeSource}
                liveCount={liveChannels.length}
                movieCount={movieItems.length}
                seriesCount={seriesItems.length}
                favorites={favoriteChannels}
                history={store.history}
                onNavigate={(sec) => setActiveSection(sec)}
                onSelectChannel={(ch) => {
                  handleSelectChannel(ch, true);
                }}
                onOpenPlaylists={() => setShowPlaylistsModal(true)}
              />
            )}

            {(activeSection === 'movie' || activeSection === 'series') && (
              <VodSeriesBrowser
                mode={activeSection}
                items={activeSection === 'movie' ? movieItems : seriesItems}
                activeSource={activeSource}
                favoritesSet={favoritesSet}
                userAgent={store.settings.userAgent}
                selectedCategory={selectedCategoryBySection[activeSection] || '__ALL__'}
                onSelectCategory={(cat) => setSectionCategory(activeSection, cat)}
                onPlayItem={(item) => {
                  handleSelectChannel(item, true);
                }}
                onToggleFavorite={handleToggleFavorite}
              />
            )}

            {activeSection === 'epg' && (
              <EpgGuideView
                channels={liveChannels}
                epg={epg}
                epgUrl={currentEpgUrl}
                isLoadingEpg={isLoadingEpg}
                epgError={epgError}
                onLoadEpgUrl={(url) => loadEpgFromUrl(url, false)}
                onLoadEpgFile={loadEpgFromFile}
                onSelectChannel={(ch) => {
                  handleSelectChannel(ch, true);
                }}
              />
            )}

            {(isSplitChannelView || expandedWatch) && (
              <VideoPlayer
                channel={activeChannel}
                proxyBaseUrl={proxyBaseUrl}
                settings={store.settings}
                epg={epg}
                isFavorite={activeChannel ? favoritesSet.has(activeChannel.id) : false}
                expandedWatch={expandedWatch}
                onSetExpandedWatch={setExpandedWatch}
                onToggleFavorite={handleToggleFavorite}
                onPrevChannel={() => handlePrevNextChannel(-1)}
                onNextChannel={() => handlePrevNextChannel(1)}
                onOpenEpg={() => {
                  setExpandedWatch(false);
                  setActiveSection('epg');
                }}
                onUpdateSettings={handleUpdateSettings}
                onShowToast={showToast}
              />
            )}
          </main>
        </div>
      </div>

      {showPlaylistsModal && (
        <PlaylistManagerModal
          playlists={store.playlists}
          activePlaylistId={store.activePlaylistId}
          isLoading={isLoadingSource}
          loadingMessage={loadingMessage}
          error={sourceError}
          onClose={() => setShowPlaylistsModal(false)}
          onAddM3UUrl={handleAddM3UUrl}
          onAddM3UContent={handleAddM3UContent}
          onAddXtream={handleAddXtream}
          onAddDemo={handleAddDemo}
          onSelectPlaylist={(id) => {
            handleSelectPlaylist(id);
            setShowPlaylistsModal(false);
          }}
          onRefreshPlaylist={handleRefreshPlaylist}
          onDeletePlaylist={handleDeletePlaylist}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          settings={store.settings}
          proxyBaseUrl={proxyBaseUrl}
          onChange={handleUpdateSettings}
          onClearHistory={handleClearHistory}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {toast && <div className="toast-banner">{toast}</div>}
    </div>
  );
}
