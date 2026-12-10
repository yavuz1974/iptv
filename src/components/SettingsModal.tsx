import React from 'react';
import { X, Settings, ShieldCheck, Trash2, Globe, Sun, Moon } from 'lucide-react';
import { PlayerSettings } from '../types';
import { getDict, UI_LANGUAGE_OPTIONS, UILanguage } from '../utils/i18n';

interface SettingsModalProps {
  settings: PlayerSettings;
  proxyBaseUrl: string;
  onChange: (next: PlayerSettings) => void;
  onClearHistory: () => void;
  onClose: () => void;
}

const UA_PRESETS = [
  { label: 'VLC Media Player (Önerilen)', value: 'VLC/3.0.20 LibVLC/3.0.20' },
  { label: 'IPTV Smarters Pro', value: 'IPTVSmartersPlayer' },
  { label: 'TiviMate', value: 'TiviMate/4.7.0 (Linux; Android 12)' },
  { label: 'Lavf / FFmpeg', value: 'Lavf/60.3.100' },
  {
    label: 'Chrome Windows',
    value:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  proxyBaseUrl,
  onChange,
  onClearHistory,
  onClose,
}) => {
  const update = <K extends keyof PlayerSettings>(key: K, value: PlayerSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };
  const t = getDict(settings.uiLanguage);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <Settings size={18} color="var(--crimson)" />
            {t.settingsTitle}
          </h2>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Theme Selector (Dark / Light Mode) */}
          <div className="playlist-card">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700 }}>
                {settings.theme === 'light' ? (
                  <Sun size={16} color="#d97706" />
                ) : (
                  <Moon size={16} color="var(--crimson-bright)" />
                )}
                {t.themeLabel}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                {settings.theme === 'light' ? t.lightMode : t.darkMode}
              </div>
            </div>
            <div className="nav-tabs">
              <button
                type="button"
                className={`nav-tab ${(settings.theme || 'dark') === 'dark' ? 'active' : ''}`}
                onClick={() => update('theme', 'dark')}
              >
                <Moon size={13} />
                {t.darkMode}
              </button>
              <button
                type="button"
                className={`nav-tab ${settings.theme === 'light' ? 'active' : ''}`}
                onClick={() => update('theme', 'light')}
              >
                <Sun size={13} />
                {t.lightMode}
              </button>
            </div>
          </div>

          {/* Language & Subtitle Preferences */}
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <Globe size={13} />
                {t.uiLanguageLabel}
              </label>
              <select
                className="form-select"
                value={settings.uiLanguage || 'tr'}
                onChange={(e) => update('uiLanguage', e.target.value as UILanguage)}
              >
                {UI_LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label} ({opt.short})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">{t.subtitleSize}</label>
              <select
                className="form-select"
                value={settings.subtitleSize || 'md'}
                onChange={(e) =>
                  update('subtitleSize', e.target.value as PlayerSettings['subtitleSize'])
                }
              >
                <option value="sm">{t.sizeSmall}</option>
                <option value="md">{t.sizeMedium}</option>
                <option value="lg">{t.sizeLarge}</option>
              </select>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">{t.preferredAudioLangLabel}</label>
              <select
                className="form-select"
                value={settings.preferredAudioLang || 'tr'}
                onChange={(e) => update('preferredAudioLang', e.target.value)}
              >
                <option value="auto">Otomatik / Varsayılan</option>
                <option value="tr">Türkçe (TR)</option>
                <option value="en">English (EN)</option>
                <option value="de">Deutsch (DE)</option>
                <option value="fr">Français (FR)</option>
                <option value="ar">العربية (AR)</option>
                <option value="ru">Русский (RU)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">{t.preferredSubLangLabel}</label>
              <select
                className="form-select"
                value={settings.preferredSubtitleLang || 'off'}
                onChange={(e) => update('preferredSubtitleLang', e.target.value)}
              >
                <option value="off">{t.subtitlesOff}</option>
                <option value="tr">Türkçe (TR)</option>
                <option value="en">English (EN)</option>
                <option value="de">Deutsch (DE)</option>
                <option value="fr">Français (FR)</option>
                <option value="ar">العربية (AR)</option>
              </select>
            </div>
          </div>
          {/* CORS-Free Local Proxy */}
          <div className="playlist-card">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700 }}>
                <ShieldCheck size={16} color="var(--success)" />
                Yerel CORS-Free Yayın Proxy'si
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                IPTV sunucularındaki CORS engellerini, HTTPS sertifika hatalarını ve User-Agent
                kısıtlamalarını aşar.{' '}
                {proxyBaseUrl ? (
                  <span style={{ color: 'var(--accent)' }}>({proxyBaseUrl})</span>
                ) : (
                  <span style={{ color: 'var(--amber)' }}>(Electron masaüstü modunda aktiftir)</span>
                )}
              </div>
            </div>
            <button
              className={`toggle-switch ${settings.useProxy ? 'on' : ''}`}
              onClick={() => update('useProxy', !settings.useProxy)}
              aria-label="Proxy Kullan"
            />
          </div>

          {/* User-Agent */}
          <div className="form-group">
            <label className="form-label">User-Agent (Yayın Kimliği)</label>
            <select
              className="form-select"
              value={
                UA_PRESETS.some((p) => p.value === settings.userAgent)
                  ? settings.userAgent
                  : '__CUSTOM__'
              }
              onChange={(e) => {
                if (e.target.value !== '__CUSTOM__') {
                  update('userAgent', e.target.value);
                }
              }}
            >
              {UA_PRESETS.map((p) => (
                <option key={p.label} value={p.value}>
                  {p.label}
                </option>
              ))}
              <option value="__CUSTOM__">Özel User-Agent</option>
            </select>
            <input
              className="form-input"
              value={settings.userAgent}
              onChange={(e) => update('userAgent', e.target.value)}
              placeholder="Özel User-Agent dizesi"
            />
          </div>

          {/* Buffer & Aspect Ratio */}
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Önbellek (Buffer) Modu</label>
              <select
                className="form-select"
                value={settings.bufferSize}
                onChange={(e) => update('bufferSize', e.target.value as PlayerSettings['bufferSize'])}
              >
                <option value="low">Düşük Gecikme (Hızlı Kanal Geçişi)</option>
                <option value="normal">Dengeli (Önerilen)</option>
                <option value="high">Yüksek Kararlılık (Donmaya Karşı)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Varsayılan En-Boy Oranı</label>
              <select
                className="form-select"
                value={settings.aspectRatio}
                onChange={(e) => update('aspectRatio', e.target.value as PlayerSettings['aspectRatio'])}
              >
                <option value="contain">Orijinal (Sığdır)</option>
                <option value="cover">Ekrana Kırp (Cover)</option>
                <option value="fill">Tam Doldur (Uzat)</option>
                <option value="16:9">16:9 Geniş Ekran</option>
                <option value="4:3">4:3 Klasik</option>
              </select>
            </div>
          </div>

          {/* Toggles */}
          <div className="playlist-card">
            <div>
              <div style={{ fontWeight: 600 }}>Kanal Listesinde EPG Programını Göster</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Her kanal satırının altında anlık yayın adını ve ilerleme çubuğunu gösterir.
              </div>
            </div>
            <button
              className={`toggle-switch ${settings.showEpgInList ? 'on' : ''}`}
              onClick={() => update('showEpgInList', !settings.showEpgInList)}
            />
          </div>

          <div className="playlist-card">
            <div>
              <div style={{ fontWeight: 600 }}>Açılışta Son İzlenen Kanalı Başlat</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Demir Player açıldığında kaldığınız kanalı otomatik oynatır.
              </div>
            </div>
            <button
              className={`toggle-switch ${settings.autoPlayLastChannel ? 'on' : ''}`}
              onClick={() => update('autoPlayLastChannel', !settings.autoPlayLastChannel)}
            />
          </div>

          {/* Shortcuts summary */}
          <div
            style={{
              background: 'var(--bg-base)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 10,
              padding: 12,
              fontSize: 12,
              color: 'var(--text-secondary)',
            }}
          >
            <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
              Klavye Kısayolları
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 12px' }}>
              <span><strong>Boşluk (Space):</strong> Oynat / Duraklat</span>
              <span><strong>F / Çift Tık:</strong> Tam Ekran</span>
              <span><strong>M:</strong> Sesi Kapat / Aç</span>
              <span><strong>R:</strong> Yayını Yeniden Bağla</span>
              <span><strong>Ctrl + F:</strong> Kanal Arama</span>
              <span><strong>↑ / ↓:</strong> Önceki / Sonraki Kanal</span>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button className="btn btn-danger" onClick={onClearHistory}>
              <Trash2 size={14} />
              İzleme Geçmişini Temizle
            </button>
            <button className="btn btn-primary" onClick={onClose}>
              Tamam
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
