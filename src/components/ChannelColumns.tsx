import React, { useMemo, useRef, useState, useEffect, useCallback } from 'react';
import {
  Search,
  X,
  CalendarClock,
  RefreshCw,
  Tv,
} from 'lucide-react';
import { ChannelItem, EpgIndex } from '../types';
import { getCurrentAndNextProgram, getProgramsForChannel } from '../utils/epgParser';
import { normalizeTurkish } from '../utils/bridge';
import { getDict, UILanguage } from '../utils/i18n';

interface ChannelColumnsProps {
  headingOverride?: string;
  channels: ChannelItem[];
  activeChannel: ChannelItem | null;
  epg: EpgIndex | null;
  showEpgInList: boolean;
  isLoadingSource: boolean;
  hideCategories?: boolean;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  uiLanguage: UILanguage;
  onSelectChannel: (channel: ChannelItem) => void;
  onRefreshSource: () => void;
  onOpenEpg: () => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

const CARD_HEIGHT = 76;
const CARD_GAP = 10;
const ROW_STRIDE = CARD_HEIGHT + CARD_GAP;
const OVERSCAN = 8;

function getInitials(name: string): string {
  const words = name.replace(/[^a-zA-Z0-9ÇĞİÖŞÜçğıöşü\s]/g, '').trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'TV';
}

function extractShortTag(channel: ChannelItem): string {
  // Check prefix like "TR: ..." or "TR | ..." or "[TR]"
  const prefixMatch = channel.name.match(/^\[?([A-Z]{2,3})\]?\s*[:|\-]/);
  if (prefixMatch) return prefixMatch[1];

  const upper = `${channel.name} ${channel.group}`.toUpperCase();
  if (upper.includes('4K') || upper.includes('UHD')) return '4K';
  if (upper.includes('FHD')) return 'FHD';
  if (upper.includes('TRT') || upper.includes('ULUSAL') || upper.includes('TURK') || upper.includes('TÜRK')) return 'TR';
  if (upper.includes('HD')) return 'HD';
  if (channel.type === 'movie') return 'VOD';
  if (channel.type === 'series') return 'DİZİ';
  return 'TR';
}

export const ChannelColumns: React.FC<ChannelColumnsProps> = ({
  headingOverride,
  channels,
  activeChannel,
  epg,
  showEpgInList,
  isLoadingSource,
  hideCategories = false,
  selectedCategory,
  onSelectCategory,
  uiLanguage,
  onSelectChannel,
  onRefreshSource,
  onOpenEpg,
  searchInputRef,
}) => {
  const t = getDict(uiLanguage);
  const [catSearch, setCatSearch] = useState('');
  const [chanSearch, setChanSearch] = useState('');
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(640);
  const [nowMs, setNowMs] = useState(Date.now());

  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setViewportHeight(entry.contentRect.height);
      }
    });
    ro.observe(el);
    setViewportHeight(el.clientHeight);
    return () => ro.disconnect();
  }, []);

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const ch of channels) {
      const grp = ch.group || 'Genel';
      map.set(grp, (map.get(grp) || 0) + 1);
    }
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [channels]);

  const filteredCategories = useMemo(() => {
    const q = normalizeTurkish(catSearch);
    if (!q) return categories;
    return categories.filter((c) => normalizeTurkish(c.name).includes(q));
  }, [categories, catSearch]);

  useEffect(() => {
    if (
      selectedCategory !== '__ALL__' &&
      categories.length > 0 &&
      !categories.some((c) => c.name === selectedCategory)
    ) {
      onSelectCategory('__ALL__');
    }
  }, [categories, selectedCategory, onSelectCategory]);

  const filteredChannels = useMemo(() => {
    const base =
      hideCategories || selectedCategory === '__ALL__'
        ? channels
        : channels.filter((c) => (c.group || 'Genel') === selectedCategory);

    const q = normalizeTurkish(chanSearch);
    if (!q) return base;
    return base.filter(
      (c) =>
        normalizeTurkish(c.name).includes(q) ||
        normalizeTurkish(c.group).includes(q)
    );
  }, [channels, hideCategories, selectedCategory, chanSearch]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = 0;
      setScrollTop(0);
    }
  }, [selectedCategory, chanSearch, hideCategories, headingOverride]);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  const totalHeight = filteredChannels.length * ROW_STRIDE + 16;
  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_STRIDE) - OVERSCAN);
  const endIndex = Math.min(
    filteredChannels.length,
    Math.ceil((scrollTop + viewportHeight) / ROW_STRIDE) + OVERSCAN
  );
  const visibleSlice = filteredChannels.slice(startIndex, endIndex);

  const currentHeading =
    headingOverride ||
    (selectedCategory === '__ALL__' ? t.allCategories : selectedCategory);

  return (
    <>
      {/* COLUMN 2: Categories Column */}
      {!hideCategories && (
        <section className="categories-col">
          <div className="categories-col-header">
            <button
              className="icon-btn"
              onClick={onOpenEpg}
              title={t.tvGuideEpg}
            >
              <CalendarClock size={16} />
            </button>
            <button
              className="icon-btn"
              onClick={onRefreshSource}
              disabled={isLoadingSource}
            >
              <RefreshCw size={15} className={isLoadingSource ? 'spin-icon' : ''} />
            </button>
          </div>

          <div className="cat-search-wrap">
            <div className="pill-search-box">
              <input
                className="pill-search-input compact"
                type="text"
                placeholder={t.searchCategory}
                value={catSearch}
                onChange={(e) => setCatSearch(e.target.value)}
              />
              {catSearch && (
                <button
                  className="pill-search-clear"
                  onClick={() => setCatSearch('')}
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          <div className="cat-list-scroll" role="listbox" aria-label="Categories">
            <button
              className={`cat-row-btn ${selectedCategory === '__ALL__' ? 'active' : ''}`}
              onClick={() => onSelectCategory('__ALL__')}
            >
              <span className="cat-row-name">{t.all}</span>
              <span className="cat-row-count">{channels.length}</span>
            </button>

            {filteredCategories.map((cat) => (
              <button
                key={cat.name}
                className={`cat-row-btn ${selectedCategory === cat.name ? 'active' : ''}`}
                onClick={() => onSelectCategory(cat.name)}
                title={cat.name}
              >
                <span className="cat-row-name">{cat.name}</span>
                <span className="cat-row-count">{cat.count}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* COLUMN 3: Rounded Channel Cards Column */}
      <section className="channels-col">
        <h1 className="channels-heading" title={currentHeading}>
          {currentHeading}
        </h1>

        <div className="pill-search-box">
          <Search size={15} />
          <input
            ref={searchInputRef}
            className="pill-search-input"
            type="text"
            placeholder={t.searchChannel}
            value={chanSearch}
            onChange={(e) => setChanSearch(e.target.value)}
          />
          {chanSearch && (
            <button
              className="pill-search-clear"
              onClick={() => setChanSearch('')}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="channels-subcount">
          {currentHeading} · {filteredChannels.length.toLocaleString()} {t.channelsUnit}
        </div>

        <div
          ref={listRef}
          className="channel-cards-viewport"
          onScroll={handleScroll}
        >
          {filteredChannels.length === 0 ? (
            <div
              style={{
                padding: '48px 16px',
                textAlign: 'center',
                color: '#71717a',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Tv size={32} opacity={0.35} />
              <div style={{ fontSize: 13.5, fontWeight: 600, color: '#a1a1aa' }}>
                {t.noChannelFound}
              </div>
              <div style={{ fontSize: 12 }}>
                {t.noChannelHint}
              </div>
            </div>
          ) : (
            <div style={{ height: totalHeight, position: 'relative' }}>
              {visibleSlice.map((ch, idx) => {
                const realIdx = startIndex + idx;
                const isSelected = activeChannel?.id === ch.id;

                let epgSubtitle = t.noProgramInfo;
                if (showEpgInList && epg) {
                  const progs = getProgramsForChannel(ch, epg);
                  if (progs.length) {
                    const { current } = getCurrentAndNextProgram(progs, nowMs);
                    if (current) {
                      epgSubtitle = current.title;
                    }
                  }
                } else if (ch.type !== 'live') {
                  epgSubtitle = ch.group;
                }

                const tag = extractShortTag(ch);

                return (
                  <div
                    key={ch.id}
                    className={`channel-card ${isSelected ? 'selected' : ''}`}
                    style={{
                      top: realIdx * ROW_STRIDE + 2,
                      height: CARD_HEIGHT,
                    }}
                    onClick={() => onSelectChannel(ch)}
                    title={ch.name}
                  >
                    <span className="ch-card-num">{realIdx + 1}</span>

                    <div className="ch-card-logo">
                      {ch.logo ? (
                        <img
                          src={ch.logo}
                          alt=""
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            const parent = e.currentTarget.parentElement;
                            if (parent && !parent.querySelector('.ch-card-initials')) {
                              const span = document.createElement('span');
                              span.className = 'ch-card-initials';
                              span.textContent = getInitials(ch.name);
                              parent.appendChild(span);
                            }
                          }}
                        />
                      ) : (
                        <span className="ch-card-initials">{getInitials(ch.name)}</span>
                      )}
                    </div>

                    <div className="ch-card-meta">
                      <div className="ch-card-title">{ch.name}</div>
                      <div className="ch-card-epg">{epgSubtitle}</div>
                    </div>

                    <span className="ch-card-tag">{tag}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
};
