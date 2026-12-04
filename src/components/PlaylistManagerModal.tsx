import React, { useState } from 'react';
import {
  X,
  Link2,
  Upload,
  Server,
  Sparkles,
  Trash2,
  RefreshCw,
  CheckCircle2,
  FolderPlus,
} from 'lucide-react';
import { PlaylistSource } from '../types';

interface PlaylistManagerModalProps {
  playlists: PlaylistSource[];
  activePlaylistId: string | null;
  isLoading: boolean;
  loadingMessage: string;
  error: string | null;
  onClose: () => void;
  onAddM3UUrl: (name: string, url: string, epgUrl?: string) => Promise<void>;
  onAddM3UContent: (name: string, content: string, fileName?: string, epgUrl?: string) => Promise<void>;
  onAddXtream: (
    name: string,
    serverUrl: string,
    username: string,
    password: string,
    epgUrl?: string
  ) => Promise<void>;
  onAddDemo: () => Promise<void>;
  onSelectPlaylist: (id: string) => void;
  onRefreshPlaylist: (id: string) => void;
  onDeletePlaylist: (id: string) => void;
}

type AddMode = 'm3u_url' | 'm3u_file' | 'xtream' | 'demo';

export const PlaylistManagerModal: React.FC<PlaylistManagerModalProps> = ({
  playlists,
  activePlaylistId,
  isLoading,
  loadingMessage,
  error,
  onClose,
  onAddM3UUrl,
  onAddM3UContent,
  onAddXtream,
  onAddDemo,
  onSelectPlaylist,
  onRefreshPlaylist,
  onDeletePlaylist,
}) => {
  const [addMode, setAddMode] = useState<AddMode>('m3u_url');

  // M3U URL fields
  const [m3uName, setM3uName] = useState('');
  const [m3uUrl, setM3uUrl] = useState('');
  const [m3uEpg, setM3uEpg] = useState('');

  // Local M3U File / Paste fields
  const [fileName, setFileName] = useState('');
  const [fileListName, setFileListName] = useState('');
  const [rawM3uText, setRawM3uText] = useState('');
  const [fileEpg, setFileEpg] = useState('');

  // Xtream fields
  const [xtName, setXtName] = useState('');
  const [xtServer, setXtServer] = useState('');
  const [xtUser, setXtUser] = useState('');
  const [xtPass, setXtPass] = useState('');
  const [xtEpg, setXtEpg] = useState('');

  const [localErr, setLocalErr] = useState<string | null>(null);

  const handlePickFile = async () => {
    setLocalErr(null);
    if (window.demirAPI) {
      const res = await window.demirAPI.openM3UFile();
      if (res.canceled) return;
      if (res.error || !res.content) {
        setLocalErr(res.error || 'Dosya okunamadı.');
        return;
      }
      setFileName(res.fileName || 'liste.m3u');
      if (!fileListName) {
        setFileListName((res.fileName || 'M3U Listem').replace(/\.(m3u8?|txt)$/i, ''));
      }
      setRawM3uText(res.content);
    }
  };

  const handleFileInputFallback = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    if (!fileListName) {
      setFileListName(file.name.replace(/\.(m3u8?|txt)$/i, ''));
    }
    const reader = new FileReader();
    reader.onload = () => {
      setRawM3uText(String(reader.result || ''));
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleSubmitM3UUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalErr(null);
    if (!m3uUrl.trim()) {
      setLocalErr('Lütfen geçerli bir M3U / M3U8 bağlantısı girin.');
      return;
    }
    await onAddM3UUrl(
      m3uName.trim() || 'M3U Listesi',
      m3uUrl.trim(),
      m3uEpg.trim() || undefined
    );
  };

  const handleSubmitM3UFile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalErr(null);
    if (!rawM3uText.trim()) {
      setLocalErr('Lütfen bir M3U dosyası seçin veya M3U içeriğini yapıştırın.');
      return;
    }
    await onAddM3UContent(
      fileListName.trim() || fileName || 'Yerel M3U Listesi',
      rawM3uText,
      fileName || undefined,
      fileEpg.trim() || undefined
    );
  };

  const handleSubmitXtream = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalErr(null);
    if (!xtServer.trim() || !xtUser.trim() || !xtPass.trim()) {
      setLocalErr('Sunucu URL, kullanıcı adı ve şifre alanları zorunludur.');
      return;
    }
    await onAddXtream(
      xtName.trim() || 'Xtream IPTV',
      xtServer.trim(),
      xtUser.trim(),
      xtPass.trim(),
      xtEpg.trim() || undefined
    );
  };

  const displayError = localErr || error;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <FolderPlus size={18} color="var(--accent)" />
            Kaynak ve Oynatma Listesi Yöneticisi
          </h2>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Add Source Mode Tabs */}
          <div className="nav-tabs" style={{ alignSelf: 'flex-start' }}>
            <button
              className={`nav-tab ${addMode === 'm3u_url' ? 'active' : ''}`}
              onClick={() => {
                setAddMode('m3u_url');
                setLocalErr(null);
              }}
            >
              <Link2 size={14} />
              M3U / M3U8 URL
            </button>
            <button
              className={`nav-tab ${addMode === 'm3u_file' ? 'active' : ''}`}
              onClick={() => {
                setAddMode('m3u_file');
                setLocalErr(null);
              }}
            >
              <Upload size={14} />
              Yerel M3U Dosyası
            </button>
            <button
              className={`nav-tab ${addMode === 'xtream' ? 'active' : ''}`}
              onClick={() => {
                setAddMode('xtream');
                setLocalErr(null);
              }}
            >
              <Server size={14} />
              Xtream Codes API
            </button>
            <button
              className={`nav-tab ${addMode === 'demo' ? 'active' : ''}`}
              onClick={() => {
                setAddMode('demo');
                setLocalErr(null);
              }}
            >
              <Sparkles size={14} />
              Ücretsiz Demo
            </button>
          </div>

          {displayError && <div className="alert-box alert-error">{displayError}</div>}

          {isLoading && (
            <div className="alert-box alert-info">
              <RefreshCw size={15} className="spin-icon" />
              {loadingMessage || 'Liste yükleniyor...'}
            </div>
          )}

          {/* Mode Forms */}
          {addMode === 'm3u_url' && (
            <form onSubmit={handleSubmitM3UUrl} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Liste Adı</label>
                  <input
                    className="form-input"
                    placeholder="Örn: Ev IPTV Listem"
                    value={m3uName}
                    onChange={(e) => setM3uName(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Özel EPG URL (İsteğe bağlı)</label>
                  <input
                    className="form-input"
                    placeholder="http://.../epg.xml.gz"
                    value={m3uEpg}
                    onChange={(e) => setM3uEpg(e.target.value)}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">M3U / M3U8 Bağlantı Adresi *</label>
                <input
                  className="form-input"
                  placeholder="http://sunucu:port/get.php?username=...&type=m3u_plus"
                  value={m3uUrl}
                  onChange={(e) => setM3uUrl(e.target.value)}
                  required
                />
              </div>
              <div>
                <button type="submit" className="btn btn-primary" disabled={isLoading}>
                  <Link2 size={14} />
                  M3U Listesini Ekle ve Yükle
                </button>
              </div>
            </form>
          )}

          {addMode === 'm3u_file' && (
            <form onSubmit={handleSubmitM3UFile} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Liste Adı</label>
                  <input
                    className="form-input"
                    placeholder="Örn: Bilgisayarımdaki Liste"
                    value={fileListName}
                    onChange={(e) => setFileListName(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Özel EPG URL (İsteğe bağlı)</label>
                  <input
                    className="form-input"
                    placeholder="http://.../epg.xml"
                    value={fileEpg}
                    onChange={(e) => setFileEpg(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {window.demirAPI ? (
                  <button type="button" className="btn" onClick={handlePickFile}>
                    <Upload size={14} />
                    .m3u / .m3u8 Dosyası Seç
                  </button>
                ) : (
                  <input type="file" accept=".m3u,.m3u8,.txt" onChange={handleFileInputFallback} />
                )}
                {fileName && (
                  <span style={{ fontSize: 12, color: 'var(--accent)' }}>Seçilen: {fileName}</span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Veya M3U İçeriğini Buraya Yapıştırın</label>
                <textarea
                  className="form-textarea"
                  rows={4}
                  placeholder="#EXTM3U&#10;#EXTINF:-1 group-title=&quot;Ulusal&quot;,Kanal Adı&#10;https://..."
                  value={rawM3uText}
                  onChange={(e) => setRawM3uText(e.target.value)}
                />
              </div>

              <div>
                <button type="submit" className="btn btn-primary" disabled={isLoading}>
                  <Upload size={14} />
                  Dosyadan Listeyi Yükle
                </button>
              </div>
            </form>
          )}

          {addMode === 'xtream' && (
            <form onSubmit={handleSubmitXtream} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Profil Adı</label>
                  <input
                    className="form-input"
                    placeholder="Örn: Ana Xtream Hesabım"
                    value={xtName}
                    onChange={(e) => setXtName(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Sunucu Adresi (URL) *</label>
                  <input
                    className="form-input"
                    placeholder="http://panel.ornek.com:8080"
                    value={xtServer}
                    onChange={(e) => setXtServer(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">Kullanıcı Adı *</label>
                  <input
                    className="form-input"
                    placeholder="kullanici_adi"
                    value={xtUser}
                    onChange={(e) => setXtUser(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Şifre *</label>
                  <input
                    className="form-input"
                    type="password"
                    placeholder="••••••••"
                    value={xtPass}
                    onChange={(e) => setXtPass(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Özel EPG URL (Boş bırakılırsa sunucunun xmltv.php adresi otomatik kullanılır)</label>
                <input
                  className="form-input"
                  placeholder="İsteğe bağlı özel XMLTV linki"
                  value={xtEpg}
                  onChange={(e) => setXtEpg(e.target.value)}
                />
              </div>
              <div>
                <button type="submit" className="btn btn-primary" disabled={isLoading}>
                  <Server size={14} />
                  Xtream Hesabına Bağlan (Canlı TV + Film + Dizi)
                </button>
              </div>
            </form>
          )}

          {addMode === 'demo' && (
            <div
              style={{
                background: 'var(--bg-base)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 10,
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 14 }}>
                Demir Player Hızlı Test Listesi (Ücretsiz & Yasal Açık Yayınlar)
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                Kendi IPTV listenizi eklemeden önce Demir Player'ın HLS oynatıcısını, CORS-free proxy
                motorunu, favorileri, kategori geçişlerini ve EPG yayın akışı çubuğunu resmi açık
                yayınlar (TRT kanalları + açık kaynak test filmleri) ile anında test edebilirsiniz.
              </p>
              <div>
                <button className="btn btn-primary" onClick={onAddDemo} disabled={isLoading}>
                  <Sparkles size={14} />
                  Ücretsiz Demo Listesini Yükle
                </button>
              </div>
            </div>
          )}

          {/* Saved Playlists List */}
          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
            <h3 style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 10, color: 'var(--text-secondary)' }}>
              Kayıtlı Kaynaklar ({playlists.length})
            </h3>

            {playlists.length === 0 ? (
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                Henüz kayıtlı kaynak eklenmedi. Yukarıdan M3U, Xtream veya Demo listesi ekleyebilirsiniz.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {playlists.map((pl) => {
                  const isActive = pl.id === activePlaylistId;
                  return (
                    <div key={pl.id} className={`playlist-card ${isActive ? 'active' : ''}`}>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontWeight: 700, fontSize: 13.5 }}>{pl.name}</span>
                          <span className="badge badge-tech">
                            {pl.type === 'xtream'
                              ? 'Xtream API'
                              : pl.type === 'm3u_url'
                              ? 'M3U URL'
                              : pl.type === 'm3u_file'
                              ? 'Yerel M3U'
                              : 'Demo'}
                          </span>
                          {isActive && (
                            <span className="badge badge-vod">
                              <CheckCircle2 size={11} />
                              Aktif
                            </span>
                          )}
                        </div>
                        <div
                          style={{
                            fontSize: 11.5,
                            color: 'var(--text-muted)',
                            marginTop: 3,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {pl.type === 'xtream'
                            ? `${pl.serverUrl} • Kullanıcı: ${pl.username}${
                                pl.accountInfo
                                  ? ` • Bitiş: ${pl.accountInfo.expDate} • Bağlantı: ${pl.accountInfo.activeCons}/${pl.accountInfo.maxConnections}`
                                  : ''
                              }`
                            : pl.url || pl.fileName || 'Yerleşik Test Listesi'}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        {!isActive && (
                          <button
                            className="btn btn-primary"
                            style={{ padding: '6px 10px' }}
                            disabled={isLoading}
                            onClick={() => onSelectPlaylist(pl.id)}
                          >
                            Seç
                          </button>
                        )}
                        <button
                          className="btn"
                          style={{ padding: '6px 9px' }}
                          disabled={isLoading}
                          onClick={() => onRefreshPlaylist(pl.id)}
                          title="Listeyi Yenile"
                        >
                          <RefreshCw size={13} />
                        </button>
                        <button
                          className="btn btn-danger"
                          style={{ padding: '6px 9px' }}
                          disabled={isLoading}
                          onClick={() => onDeletePlaylist(pl.id)}
                          title="Sil"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
