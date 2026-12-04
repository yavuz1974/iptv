import React, { useEffect, useRef, useState, useCallback } from 'react';
import Hls from 'hls.js';
import mpegts from 'mpegts.js';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  RotateCw,
  SkipBack,
  SkipForward,
  Heart,
  Copy,
  Check,
  Monitor,
  Settings2,
  AudioLines,
  CalendarClock,
  Tv,
  AlertTriangle,
  FastForward,
  Rewind,
  ArrowLeft,
  Expand,
} from 'lucide-react';
import { ChannelItem, EpgIndex, PlayerSettings } from '../types';
import { wrapProxyUrl } from '../utils/bridge';
import {
  formatClock,
  getCurrentAndNextProgram,
  getProgramsForChannel,
} from '../utils/epgParser';

interface VideoPlayerProps {
  channel: ChannelItem | null;
  proxyBaseUrl: string;
  settings: PlayerSettings;
  epg: EpgIndex | null;
  isFavorite: boolean;
  expandedWatch: boolean;
  onSetExpandedWatch: (expanded: boolean) => void;
  onToggleFavorite: (channelId: string) => void;
  onPrevChannel: () => void;
  onNextChannel: () => void;
  onOpenEpg: () => void;
  onUpdateSettings: (next: PlayerSettings) => void;
  onShowToast: (msg: string) => void;
}

type EngineType = 'hls' | 'mpegts' | 'native' | null;

const ASPECT_OPTIONS: { value: PlayerSettings['aspectRatio']; label: string }[] = [
  { value: 'contain', label: 'Orijinal' },
  { value: '16:9', label: '16:9' },
  { value: '4:3', label: '4:3' },
  { value: 'cover', label: 'Kırp' },
  { value: 'fill', label: 'Doldur' },
];

function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  channel,
  proxyBaseUrl,
  settings,
  epg,
  isFavorite,
  expandedWatch,
  onSetExpandedWatch,
  onToggleFavorite,
  onPrevChannel,
  onNextChannel,
  onOpenEpg,
  onUpdateSettings,
  onShowToast,
}) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const mpegtsRef = useRef<mpegts.Player | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [engine, setEngine] = useState<EngineType>(null);
  const [resolution, setResolution] = useState<string>('');

  const [volume, setVolume] = useState<number>(settings.defaultVolume ?? 0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  const [reloadNonce, setReloadNonce] = useState(0);
  const [forceTsFallback, setForceTsFallback] = useState(false);

  const [qualityLevels, setQualityLevels] = useState<{ index: number; label: string }[]>([]);
  const [currentQuality, setCurrentQuality] = useState<number>(-1);
  const [audioTracks, setAudioTracks] = useState<{ id: number; name: string }[]>([]);
  const [currentAudioTrack, setCurrentAudioTrack] = useState<number>(0);

  const [openMenu, setOpenMenu] = useState<'quality' | 'audio' | 'aspect' | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    setForceTsFallback(false);
    setOpenMenu(null);
  }, [channel?.id]);

  const destroyEngines = useCallback(() => {
    if (hlsRef.current) {
      try {
        hlsRef.current.destroy();
      } catch {}
      hlsRef.current = null;
    }
    if (mpegtsRef.current) {
      try {
        mpegtsRef.current.pause();
        mpegtsRef.current.unload();
        mpegtsRef.current.detachMediaElement();
        mpegtsRef.current.destroy();
      } catch {}
      mpegtsRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.removeAttribute('src');
      videoRef.current.load();
    }
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !channel || !channel.url) {
      destroyEngines();
      setIsPlaying(false);
      setIsLoading(false);
      setErrorMsg(null);
      setEngine(null);
      setResolution('');
      return;
    }

    destroyEngines();
    setIsLoading(true);
    setErrorMsg(null);
    setResolution('');
    setQualityLevels([]);
    setCurrentQuality(-1);
    setAudioTracks([]);
    setCurrentAudioTrack(0);
    setCurrentTime(0);
    setDuration(0);

    let targetRawUrl = channel.url;
    if (forceTsFallback && targetRawUrl.toLowerCase().endsWith('.m3u8')) {
      targetRawUrl = targetRawUrl.replace(/\.m3u8(\?.*)?$/i, '.ts$1');
    }

    const effectiveUa = channel.userAgent || settings.userAgent;
    const playUrl = wrapProxyUrl(
      targetRawUrl,
      proxyBaseUrl,
      settings.useProxy,
      effectiveUa,
      channel.referer
    );

    const lowerRaw = targetRawUrl.toLowerCase().split('?')[0];
    const isHlsUrl = lowerRaw.endsWith('.m3u8') || lowerRaw.includes('m3u8');
    const isVodFile = /\.(mp4|mkv|webm|mov|m4v|avi)$/i.test(lowerRaw);
    const isTsUrl =
      forceTsFallback ||
      lowerRaw.endsWith('.ts') ||
      (!isHlsUrl && !isVodFile && channel.type === 'live');

    const bufferConfig =
      settings.bufferSize === 'low'
        ? { maxBufferLength: 10, maxMaxBufferLength: 20, liveSyncDurationCount: 2 }
        : settings.bufferSize === 'high'
        ? { maxBufferLength: 45, maxMaxBufferLength: 90, liveSyncDurationCount: 4 }
        : { maxBufferLength: 24, maxMaxBufferLength: 45, liveSyncDurationCount: 3 };

    let cancelled = false;
    let hlsRecoveryCount = 0;

    if (isHlsUrl && Hls.isSupported()) {
      setEngine('hls');
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: settings.bufferSize === 'low',
        backBufferLength: 30,
        fragLoadingTimeOut: 20000,
        manifestLoadingTimeOut: 20000,
        levelLoadingTimeOut: 20000,
        ...bufferConfig,
      });

      hlsRef.current = hls;
      hls.loadSource(playUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        if (cancelled) return;
        const levels = (data.levels || []).map((lvl, idx) => ({
          index: idx,
          label: lvl.height
            ? `${lvl.height}p${lvl.bitrate ? ` (${Math.round(lvl.bitrate / 1000)}k)` : ''}`
            : `Seviye ${idx + 1}`,
        }));
        setQualityLevels(levels);
        setCurrentQuality(-1);
        video.play().catch(() => {});
      });

      hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, (_, data) => {
        if (cancelled) return;
        const tracks = (data.audioTracks || []).map((t, idx) => ({
          id: idx,
          name: t.name || t.lang || `Ses ${idx + 1}`,
        }));
        setAudioTracks(tracks);
        setCurrentAudioTrack(hls.audioTrack);
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (cancelled) return;
        if (!data.fatal) return;

        if (data.type === Hls.ErrorTypes.NETWORK_ERROR && hlsRecoveryCount < 2) {
          hlsRecoveryCount++;
          hls.startLoad();
          return;
        }
        if (data.type === Hls.ErrorTypes.MEDIA_ERROR && hlsRecoveryCount < 2) {
          hlsRecoveryCount++;
          hls.recoverMediaError();
          return;
        }

        if (
          !forceTsFallback &&
          channel.url.includes('/live/') &&
          channel.url.toLowerCase().endsWith('.m3u8')
        ) {
          setForceTsFallback(true);
          return;
        }

        setIsLoading(false);
        setErrorMsg(`Yayın açılamadı (${data.details || 'Bağlantı hatası'}).`);
      });
    } else if (isTsUrl && mpegts.isSupported()) {
      setEngine('mpegts');
      const player = mpegts.createPlayer(
        {
          type: 'mpegts',
          isLive: channel.type === 'live',
          url: playUrl,
          cors: true,
        },
        {
          enableWorker: true,
          liveBufferLatencyChasing: settings.bufferSize === 'low',
          enableStashBuffer: settings.bufferSize !== 'low',
          stashInitialSize: settings.bufferSize === 'high' ? 512 : 256,
          autoCleanupSourceBuffer: true,
        }
      );

      mpegtsRef.current = player;
      player.attachMediaElement(video);
      player.load();
      Promise.resolve(player.play()).catch(() => {});

      player.on(mpegts.Events.ERROR, (errType, errDetail) => {
        if (cancelled) return;
        setIsLoading(false);
        setErrorMsg(`MPEG-TS akışı açılamadı (${String(errDetail || errType)}).`);
      });
    } else {
      setEngine('native');
      video.src = playUrl;
      video.play().catch(() => {});
    }

    return () => {
      cancelled = true;
      destroyEngines();
    };
  }, [
    channel,
    proxyBaseUrl,
    settings.useProxy,
    settings.userAgent,
    settings.bufferSize,
    reloadNonce,
    forceTsFallback,
    destroyEngines,
  ]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = volume;
    video.muted = isMuted;
  }, [volume, isMuted]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onPlay = () => {
      setIsPlaying(true);
      setIsLoading(false);
      setErrorMsg(null);
    };
    const onPause = () => setIsPlaying(false);
    const onWaiting = () => setIsLoading(true);
    const onPlaying = () => {
      setIsLoading(false);
      setIsPlaying(true);
      setErrorMsg(null);
      if (video.videoWidth && video.videoHeight) {
        setResolution(`${video.videoWidth}×${video.videoHeight}`);
      }
    };
    const onLoadedMeta = () => {
      if (video.videoWidth && video.videoHeight) {
        setResolution(`${video.videoWidth}×${video.videoHeight}`);
      }
      if (Number.isFinite(video.duration)) {
        setDuration(video.duration);
      }
    };
    const onTimeUpdate = () => {
      setCurrentTime(video.currentTime);
      if (Number.isFinite(video.duration)) {
        setDuration(video.duration);
      }
    };
    const onError = () => {
      if (engine === 'native') {
        setIsLoading(false);
        setErrorMsg('Video akışı açılamadı. Proxy ayarını veya bağlantıyı kontrol edin.');
      }
    };

    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('waiting', onWaiting);
    video.addEventListener('playing', onPlaying);
    video.addEventListener('loadedmetadata', onLoadedMeta);
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('error', onError);

    return () => {
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('loadedmetadata', onLoadedMeta);
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('error', onError);
    };
  }, [engine]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const pokeControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      if (!openMenu) setControlsVisible(false);
    }, 3000);
  }, [openMenu]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || !channel) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [channel]);

  const toggleFullscreen = useCallback(async () => {
    const el = boxRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
    } else {
      await el.requestFullscreen().catch(() => {});
    }
  }, []);

  const handleOpenWatchMode = useCallback(() => {
    onSetExpandedWatch(true);
    if (videoRef.current && videoRef.current.paused) {
      videoRef.current.play().catch(() => {});
    }
  }, [onSetExpandedWatch]);

  const handleExitWatchMode = useCallback(async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
    }
    onSetExpandedWatch(false);
  }, [onSetExpandedWatch]);

  const handleReload = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.key === 'Escape' && expandedWatch) {
        e.preventDefault();
        handleExitWatchMode();
      } else if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setIsMuted((m) => !m);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReload();
      } else if (e.key === 'ArrowUp' && !e.ctrlKey) {
        e.preventDefault();
        onPrevChannel();
      } else if (e.key === 'ArrowDown' && !e.ctrlKey) {
        e.preventDefault();
        onNextChannel();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    expandedWatch,
    handleExitWatchMode,
    togglePlay,
    toggleFullscreen,
    handleReload,
    onPrevChannel,
    onNextChannel,
  ]);

  const handleCopyUrl = () => {
    if (!channel?.url) return;
    navigator.clipboard?.writeText(channel.url);
    setCopiedUrl(true);
    onShowToast('Yayın bağlantısı kopyalandı.');
    setTimeout(() => setCopiedUrl(false), 1800);
  };

  const aspectClass =
    settings.aspectRatio === '16:9'
      ? 'ratio-16-9'
      : settings.aspectRatio === '4:3'
      ? 'ratio-4-3'
      : `ratio-${settings.aspectRatio}`;

  const programs = getProgramsForChannel(channel, epg);
  const { current: currentProg, next: nextProg, progress: epgProgress } =
    getCurrentAndNextProgram(programs);

  const isVodSeekable =
    channel && channel.type !== 'live' && Number.isFinite(duration) && duration > 0;

  return (
    <section className={`preview-stage ${expandedWatch ? 'expanded-watch' : ''}`}>
      {/* 16:9 Rounded Live Preview Box (expands to full window on Watch!) */}
      <div
        ref={boxRef}
        className="preview-video-box"
        onMouseMove={pokeControls}
        onMouseLeave={() => {
          if (isPlaying && !openMenu) setControlsVisible(false);
        }}
        onDoubleClick={() => {
          if (expandedWatch) {
            toggleFullscreen();
          } else if (channel) {
            handleOpenWatchMode();
          }
        }}
      >
        <video
          ref={videoRef}
          className={`player-video ${aspectClass}`}
          playsInline
          onClick={() => {
            setOpenMenu(null);
            togglePlay();
          }}
        />

        {/* Idle / No Channel Placeholder */}
        {!channel && (
          <div className="player-center-state" style={{ background: '#17181f' }}>
            <div className="preview-placeholder-logo">
              <Tv size={32} color="#6b7280" />
            </div>
            <div style={{ fontSize: 13.5, color: '#9ca3af', fontWeight: 500 }}>
              Demir Player — Kanal seçin
            </div>
          </div>
        )}

        {/* Loading Overlay with Channel Logo (just like screenshot preview state!) */}
        {channel && isLoading && !errorMsg && (
          <div className="player-center-state">
            <div className="preview-placeholder-logo">
              {channel.logo ? (
                <img src={channel.logo} alt={channel.name} />
              ) : (
                <Tv size={32} color="#9ca3af" />
              )}
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: '#d4d4d8' }}>
              {channel.name}
            </div>
            <div className="spinner" style={{ width: 24, height: 24, borderWidth: 2 }} />
          </div>
        )}

        {/* Error Overlay */}
        {channel && errorMsg && (
          <div className="player-center-state">
            <AlertTriangle size={34} color="var(--amber)" />
            <div style={{ fontSize: 14, fontWeight: 700 }}>{channel.name}</div>
            <div style={{ fontSize: 12, color: '#fca5a5', maxWidth: 380 }}>{errorMsg}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
              <button className="btn btn-primary" onClick={handleReload}>
                <RotateCw size={13} />
                Tekrar Dene
              </button>
              <button
                className="btn"
                onClick={() => onUpdateSettings({ ...settings, useProxy: !settings.useProxy })}
              >
                {settings.useProxy ? 'Proxy Kapat' : 'Proxy Aç'}
              </button>
              {channel.type === 'live' && channel.url.toLowerCase().endsWith('.m3u8') && !forceTsFallback && (
                <button className="btn" onClick={() => setForceTsFallback(true)}>
                  TS Dene
                </button>
              )}
            </div>
          </div>
        )}

        {/* Video OSD & Controls */}
        {channel && (
          <div className={`player-overlay ${controlsVisible || !isPlaying || openMenu ? 'visible' : ''}`}>
            <div className="player-osd-top">
              <div className="controls-group">
                {expandedWatch && (
                  <button className="ctrl-btn" onClick={handleExitWatchMode} title="Listeye Dön (Esc)">
                    <ArrowLeft size={15} />
                    Geri
                  </button>
                )}
                {expandedWatch && (
                  <span style={{ fontWeight: 700, fontSize: 14, textShadow: '0 2px 6px #000' }}>
                    {channel.name}
                  </span>
                )}
                {resolution && <span className="badge badge-tech">{resolution}</span>}
                {engine && <span className="badge badge-tech">{engine.toUpperCase()}</span>}
              </div>

              <div className="controls-group">
                {!expandedWatch && (
                  <button
                    className="ctrl-btn"
                    onClick={handleOpenWatchMode}
                    title="Geniş İzleme Modu"
                  >
                    <Expand size={14} />
                  </button>
                )}
                <button className="ctrl-btn" onClick={toggleFullscreen} title="Tam Ekran (F)">
                  {isFullscreen ? <Minimize size={14} /> : <Maximize size={14} />}
                </button>
              </div>
            </div>

            <div className="player-controls-bar" onClick={(e) => e.stopPropagation()}>
              {isVodSeekable && (
                <div className="seek-row">
                  <span>{formatDuration(currentTime)}</span>
                  <input
                    className="seek-slider"
                    type="range"
                    min={0}
                    max={duration}
                    step={1}
                    value={Math.min(currentTime, duration)}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (videoRef.current) videoRef.current.currentTime = val;
                      setCurrentTime(val);
                    }}
                  />
                  <span>{formatDuration(duration)}</span>
                </div>
              )}

              <div className="controls-row">
                <div className="controls-group">
                  <button className="ctrl-btn play-main" onClick={togglePlay} title="Oynat / Duraklat">
                    {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
                  </button>

                  {isVodSeekable ? (
                    <>
                      <button
                        className="ctrl-btn"
                        onClick={() => {
                          if (videoRef.current) {
                            videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
                          }
                        }}
                      >
                        <Rewind size={13} />
                      </button>
                      <button
                        className="ctrl-btn"
                        onClick={() => {
                          if (videoRef.current) {
                            videoRef.current.currentTime = Math.min(duration, videoRef.current.currentTime + 10);
                          }
                        }}
                      >
                        <FastForward size={13} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button className="ctrl-btn" onClick={onPrevChannel} title="Önceki Kanal">
                        <SkipBack size={14} />
                      </button>
                      <button className="ctrl-btn" onClick={onNextChannel} title="Sonraki Kanal">
                        <SkipForward size={14} />
                      </button>
                    </>
                  )}

                  <button className="ctrl-btn" onClick={handleReload} title="Yeniden Bağla (R)">
                    <RotateCw size={13} />
                  </button>

                  <button
                    className="ctrl-btn"
                    onClick={() => setIsMuted((m) => !m)}
                    title="Sessiz (M)"
                  >
                    {isMuted || volume === 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
                  </button>
                  <input
                    className="volume-slider"
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setVolume(v);
                      if (v > 0 && isMuted) setIsMuted(false);
                    }}
                  />
                </div>

                <div className="controls-group">
                  {audioTracks.length > 1 && (
                    <div className="popup-menu-anchor">
                      <button
                        className="ctrl-btn"
                        onClick={() => setOpenMenu((m) => (m === 'audio' ? null : 'audio'))}
                      >
                        <AudioLines size={13} />
                      </button>
                      {openMenu === 'audio' && (
                        <div className="player-popup-menu">
                          <div className="popup-menu-title">Ses Kanalı</div>
                          {audioTracks.map((t) => (
                            <button
                              key={t.id}
                              className={`popup-menu-item ${currentAudioTrack === t.id ? 'selected' : ''}`}
                              onClick={() => {
                                if (hlsRef.current) hlsRef.current.audioTrack = t.id;
                                setCurrentAudioTrack(t.id);
                                setOpenMenu(null);
                              }}
                            >
                              <span>{t.name}</span>
                              {currentAudioTrack === t.id && <Check size={13} />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {qualityLevels.length > 1 && (
                    <div className="popup-menu-anchor">
                      <button
                        className="ctrl-btn"
                        onClick={() => setOpenMenu((m) => (m === 'quality' ? null : 'quality'))}
                      >
                        <Settings2 size={13} />
                      </button>
                      {openMenu === 'quality' && (
                        <div className="player-popup-menu">
                          <div className="popup-menu-title">Çözünürlük</div>
                          <button
                            className={`popup-menu-item ${currentQuality === -1 ? 'selected' : ''}`}
                            onClick={() => {
                              if (hlsRef.current) hlsRef.current.currentLevel = -1;
                              setCurrentQuality(-1);
                              setOpenMenu(null);
                            }}
                          >
                            <span>Otomatik</span>
                            {currentQuality === -1 && <Check size={13} />}
                          </button>
                          {qualityLevels.map((lvl) => (
                            <button
                              key={lvl.index}
                              className={`popup-menu-item ${currentQuality === lvl.index ? 'selected' : ''}`}
                              onClick={() => {
                                if (hlsRef.current) hlsRef.current.currentLevel = lvl.index;
                                setCurrentQuality(lvl.index);
                                setOpenMenu(null);
                              }}
                            >
                              <span>{lvl.label}</span>
                              {currentQuality === lvl.index && <Check size={13} />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="popup-menu-anchor">
                    <button
                      className="ctrl-btn"
                      onClick={() => setOpenMenu((m) => (m === 'aspect' ? null : 'aspect'))}
                      title="Görüntü Oranı"
                    >
                      <Monitor size={13} />
                    </button>
                    {openMenu === 'aspect' && (
                      <div className="player-popup-menu">
                        <div className="popup-menu-title">En-Boy Oranı</div>
                        {ASPECT_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            className={`popup-menu-item ${settings.aspectRatio === opt.value ? 'selected' : ''}`}
                            onClick={() => {
                              onUpdateSettings({ ...settings, aspectRatio: opt.value });
                              setOpenMenu(null);
                            }}
                          >
                            <span>{opt.label}</span>
                            {settings.aspectRatio === opt.value && <Check size={13} />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Preview Details & Actions below the 16:9 Box (hidden in expanded watch mode) */}
      {!expandedWatch && (
        <div className="preview-details">
          <span className={`live-red-badge ${channel && channel.type !== 'live' ? 'vod' : ''}`}>
            {!channel || channel.type === 'live'
              ? 'CANLI'
              : channel.type === 'movie'
              ? 'FİLM'
              : 'DİZİ'}
          </span>

          <h2 className="preview-channel-title">
            {channel ? channel.name : 'Kanal Seçilmedi'}
          </h2>

          {channel && currentProg ? (
            <div className="preview-epg-progress-wrap">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: '#e5e7eb' }}>
                  {currentProg.title}
                </span>
                <span className="epg-time-range">
                  {formatClock(currentProg.start)} – {formatClock(currentProg.stop)}
                </span>
              </div>
              <div className="epg-progress-bar">
                <div className="epg-progress-fill" style={{ width: `${epgProgress}%` }} />
              </div>
              {nextProg && (
                <div className="preview-program-text">
                  Sıradaki ({formatClock(nextProg.start)}): {nextProg.title}
                </div>
              )}
            </div>
          ) : (
            <div className="preview-program-text">
              {channel?.plot || 'Program bilgisi mevcut değil'}
            </div>
          )}

          {/* White Pill Watch + Dark Pill Add to Favourites */}
          <div className="preview-actions-row">
            <button
              className="btn-watch-white"
              disabled={!channel}
              onClick={handleOpenWatchMode}
            >
              <Play size={15} fill="currentColor" />
              İzle
            </button>

            <button
              className={`btn-fav-pill ${isFavorite ? 'is-fav' : ''}`}
              disabled={!channel}
              onClick={() => channel && onToggleFavorite(channel.id)}
            >
              <Heart size={15} fill={isFavorite ? 'currentColor' : 'none'} />
              {isFavorite ? 'Favorilerde' : 'Favorilere Ekle'}
            </button>

            {channel && (
              <button
                className="btn-fav-pill"
                style={{ padding: '10px 13px' }}
                onClick={handleCopyUrl}
                title="Yayın URL'sini Kopyala"
              >
                {copiedUrl ? <Check size={15} color="var(--success)" /> : <Copy size={15} />}
              </button>
            )}
          </div>

          {/* Full-width TV Guide (EPG) Pill Button */}
          <button className="btn-epg-wide" onClick={onOpenEpg}>
            <CalendarClock size={16} />
            TV Rehberi (EPG)
          </button>

          <p className="preview-hint-text">
            Önizlemeyi başlatmak için bir kanala tıklayın. İzle veya büyütme düğmesi tam ekran açar.
          </p>
        </div>
      )}
    </section>
  );
};
