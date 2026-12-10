import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  RefreshCw,
  Upload,
  Play,
  Search,
  Link2,
} from 'lucide-react';
import { ChannelItem, EpgIndex } from '../types';
import {
  formatClock,
  getCurrentAndNextProgram,
  getProgramsForChannel,
} from '../utils/epgParser';
import { normalizeTurkish } from '../utils/bridge';

interface EpgGuideViewProps {
  channels: ChannelItem[];
  epg: EpgIndex | null;
  epgUrl: string;
  isLoadingEpg: boolean;
  epgError: string | null;
  onLoadEpgUrl: (url: string) => void;
  onLoadEpgFile: () => void;
  onSelectChannel: (channel: ChannelItem) => void;
}

export const EpgGuideView: React.FC<EpgGuideViewProps> = ({
  channels,
  epg,
  epgUrl,
  isLoadingEpg,
  epgError,
  onLoadEpgUrl,
  onLoadEpgFile,
  onSelectChannel,
}) => {
  const [urlInput, setUrlInput] = useState(epgUrl);
  const [search, setSearch] = useState('');
  const [onlyMatched, setOnlyMatched] = useState(true);
  const nowMs = Date.now();

  const rows = useMemo(() => {
    const q = normalizeTurkish(search);
    const result: { channel: ChannelItem; programs: ReturnType<typeof getProgramsForChannel> }[] = [];

    for (const ch of channels) {
      if (ch.type !== 'live') continue;
      if (q && !normalizeTurkish(ch.name).includes(q) && !normalizeTurkish(ch.group).includes(q)) {
        continue;
      }
      const progs = getProgramsForChannel(ch, epg);
      if (onlyMatched && progs.length === 0) continue;
      result.push({ channel: ch, programs: progs });
      if (result.length >= 150) break;
    }
    return result;
  }, [channels, epg, search, onlyMatched]);

  return (
    <div className="epg-guide-view">
      <div className="vod-header" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <CalendarClock size={18} color="var(--accent)" />
          <h2 style={{ fontSize: 15, fontWeight: 700 }}>EPG Yayın Akışı Rehberi</h2>
          {epg && (
            <span className="badge badge-tech">
              {epg.channelCount} kanal • {epg.programCount} program
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, maxWidth: 620 }}>
          <div className="pill-search-box" style={{ flex: 1 }}>
            <Link2 size={14} />
            <input
              className="pill-search-input"
              placeholder="XMLTV EPG URL (.xml veya .xml.gz) yapıştırın..."
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
            />
          </div>
          <button
            className="btn btn-primary"
            disabled={isLoadingEpg || !urlInput.trim()}
            onClick={() => onLoadEpgUrl(urlInput.trim())}
          >
            <RefreshCw size={14} className={isLoadingEpg ? 'spin-icon' : ''} />
            Yükle
          </button>
          <button className="btn" disabled={isLoadingEpg} onClick={onLoadEpgFile}>
            <Upload size={14} />
            Dosya Seç
          </button>
        </div>
      </div>

      <div
        style={{
          padding: '10px 18px',
          borderBottom: '1px solid var(--border-hairline)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          background: 'var(--bg-sidebar)',
        }}
      >
        <div className="pill-search-box" style={{ width: 320 }}>
          <Search size={14} />
          <input
            className="pill-search-input"
            placeholder="Rehberde kanal ara..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--text-secondary)', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={onlyMatched}
            onChange={(e) => setOnlyMatched(e.target.checked)}
          />
          Sadece EPG eşleşen kanalları göster
        </label>
      </div>

      {epgError && (
        <div style={{ padding: '12px 18px 0' }}>
          <div className="alert-box alert-error">{epgError}</div>
        </div>
      )}

      <div style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {rows.length === 0 ? (
          <div
            style={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              color: 'var(--text-muted)',
              textAlign: 'center',
            }}
          >
            <CalendarClock size={42} opacity={0.3} />
            <div style={{ fontSize: 14, fontWeight: 600 }}>
              {epg ? 'Eşleşen kanal programı bulunamadı' : 'Henüz EPG verisi yüklenmedi'}
            </div>
            <div style={{ fontSize: 12, maxWidth: 460 }}>
              Yukarıdan bir XMLTV EPG bağlantısı (.xml / .xml.gz) girebilir, bilgisayarınızdan dosya seçebilir
              veya Xtream Codes hesabınızla otomatik EPG çekebilirsiniz.
            </div>
          </div>
        ) : (
          rows.map(({ channel, programs }) => {
            const { current, progress } = getCurrentAndNextProgram(programs, nowMs);
            const upcoming = programs
              .filter((p) => p.stop > nowMs)
              .slice(0, 5);

            return (
              <div key={channel.id} className="epg-channel-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="channel-logo-box">
                      {channel.logo ? (
                        <img src={channel.logo} alt="" loading="lazy" />
                      ) : (
                        <span className="channel-initials">{channel.name.slice(0, 2).toUpperCase()}</span>
                      )}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>{channel.name}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {channel.group} {channel.tvgId ? `• ID: ${channel.tvgId}` : ''}
                      </div>
                    </div>
                  </div>
                  <button
                    className="btn btn-primary"
                    style={{ padding: '6px 12px' }}
                    onClick={() => onSelectChannel(channel)}
                  >
                    <Play size={13} fill="currentColor" />
                    İzle
                  </button>
                </div>

                {upcoming.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {upcoming.map((prog, idx) => {
                      const isNow = current && prog.start === current.start;
                      return (
                        <div
                          key={`${prog.start}_${idx}`}
                          className={`epg-program-pill ${isNow ? 'current' : ''}`}
                        >
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              {isNow && <span className="badge badge-live">ŞİMDİ</span>}
                              <span style={{ fontWeight: 600, fontSize: 12.5 }}>{prog.title}</span>
                            </div>
                            {prog.description && (
                              <div
                                style={{
                                  fontSize: 11.5,
                                  color: 'var(--text-secondary)',
                                  marginTop: 2,
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {prog.description}
                              </div>
                            )}
                            {isNow && (
                              <div className="epg-progress-bar" style={{ marginTop: 5, maxWidth: 260 }}>
                                <div className="epg-progress-fill" style={{ width: `${progress}%` }} />
                              </div>
                            )}
                          </div>
                          <span className="epg-time-range">
                            {formatClock(prog.start)} – {formatClock(prog.stop)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Bu kanal için yayın akışı bilgisi bulunamadı.
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
