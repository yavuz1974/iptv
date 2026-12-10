export type UILanguage = 'tr' | 'en' | 'de' | 'fr';

export const UI_LANGUAGE_OPTIONS: { code: UILanguage; short: string; label: string }[] = [
  { code: 'tr', short: 'TR', label: 'Türkçe' },
  { code: 'en', short: 'EN', label: 'English' },
  { code: 'de', short: 'DE', label: 'Deutsch' },
  { code: 'fr', short: 'FR', label: 'Français' },
];

export interface Dictionary {
  menu: string;
  tools: string;
  dashboard: string;
  liveTv: string;
  movies: string;
  series: string;
  sports: string;
  sources: string;
  resume: string;
  search: string;
  favorites: string;
  tvGuideEpg: string;
  settings: string;
  connected: string;
  noSource: string;
  itemsCount: string;
  allCategories: string;
  all: string;
  searchCategory: string;
  searchChannel: string;
  channelsUnit: string;
  noChannelFound: string;
  noChannelHint: string;
  noProgramInfo: string;
  liveBadge: string;
  movieBadge: string;
  seriesBadge: string;
  watch: string;
  addToFavourites: string;
  inFavourites: string;
  previewHint: string;
  noChannelSelected: string;
  nextUp: string;
  subtitles: string;
  subtitlesOff: string;
  loadSubtitleFile: string;
  subtitleSize: string;
  subtitleDelay: string;
  sizeSmall: string;
  sizeMedium: string;
  sizeLarge: string;
  audioLanguage: string;
  defaultAudioSingle: string;
  quality: string;
  autoQuality: string;
  aspectRatio: string;
  backToList: string;
  welcomeTitle: string;
  activeSource: string;
  addOrChangeSource: string;
  continueWatching: string;
  favoriteChannels: string;
  noHistoryYet: string;
  sportsTitle: string;
  globalSearchTitle: string;
  settingsTitle: string;
  uiLanguageLabel: string;
  preferredAudioLangLabel: string;
  preferredSubLangLabel: string;
  done: string;
  clearHistory: string;
  subtitleLoadedToast: string;
  urlCopiedToast: string;
  themeLabel: string;
  darkMode: string;
  lightMode: string;
}

const TR: Dictionary = {
  menu: 'MENÜ',
  tools: 'ARAÇLAR',
  dashboard: 'Ana Sayfa',
  liveTv: 'Canlı TV',
  movies: 'Filmler',
  series: 'Diziler',
  sports: 'Spor',
  sources: 'Kaynaklar',
  resume: 'Son İzlenen',
  search: 'Arama',
  favorites: 'Favoriler',
  tvGuideEpg: 'TV Rehberi (EPG)',
  settings: 'Ayarlar',
  connected: 'BAĞLI',
  noSource: 'Kaynak Yok',
  itemsCount: 'içerik',
  allCategories: 'Tüm Kategoriler',
  all: 'Tümü',
  searchCategory: 'Kategori ara...',
  searchChannel: 'Kanal ara...',
  channelsUnit: 'kanal',
  noChannelFound: 'Kanal bulunamadı',
  noChannelHint: 'Arama filtresini değiştirin veya sol menüden kaynak ekleyin.',
  noProgramInfo: 'Program bilgisi mevcut değil',
  liveBadge: 'CANLI',
  movieBadge: 'FİLM',
  seriesBadge: 'DİZİ',
  watch: 'İzle',
  addToFavourites: 'Favorilere Ekle',
  inFavourites: 'Favorilerde',
  previewHint: 'Önizlemeyi başlatmak için bir kanala tıklayın. İzle veya büyütme düğmesi tam ekran açar.',
  noChannelSelected: 'Kanal Seçilmedi',
  nextUp: 'Sıradaki',
  subtitles: 'Altyazı',
  subtitlesOff: 'Kapalı',
  loadSubtitleFile: 'Dosyadan Yükle (.srt / .vtt)',
  subtitleSize: 'Boyut',
  subtitleDelay: 'Senkron',
  sizeSmall: 'Küçük',
  sizeMedium: 'Orta',
  sizeLarge: 'Büyük',
  audioLanguage: 'Ses Dili',
  defaultAudioSingle: 'Varsayılan Ses (Tek Kanal)',
  quality: 'Kalite',
  autoQuality: 'Otomatik',
  aspectRatio: 'Görüntü Oranı',
  backToList: 'Geri',
  welcomeTitle: 'Hoş Geldiniz — Demir Player',
  activeSource: 'Aktif Kaynak',
  addOrChangeSource: 'Kaynak Ekle / Değiştir',
  continueWatching: 'Kaldığın Yerden Devam Et',
  favoriteChannels: 'Favori Kanalların',
  noHistoryYet: 'Henüz izleme geçmişi yok. Canlı TV sekmesinden bir kanal seçerek başlayabilirsiniz.',
  sportsTitle: 'Spor & Futbol',
  globalSearchTitle: 'Genel Arama',
  settingsTitle: 'Demir Player Ayarları',
  uiLanguageLabel: 'Uygulama Arayüz Dili',
  preferredAudioLangLabel: 'Tercih Edilen Yayın Ses Dili',
  preferredSubLangLabel: 'Tercih Edilen Altyazı Dili',
  done: 'Tamam',
  clearHistory: 'İzleme Geçmişini Temizle',
  subtitleLoadedToast: 'Altyazı yüklendi',
  urlCopiedToast: 'Yayın bağlantısı kopyalandı.',
  themeLabel: 'Görünüm Teması',
  darkMode: 'Koyu Mod',
  lightMode: 'Açık Mod',
};

const EN: Dictionary = {
  menu: 'MENU',
  tools: 'TOOLS',
  dashboard: 'Dashboard',
  liveTv: 'Live TV',
  movies: 'Movies',
  series: 'Series',
  sports: 'Football',
  sources: 'Sources',
  resume: 'Resume',
  search: 'Search',
  favorites: 'Favorites',
  tvGuideEpg: 'TV Guide (EPG)',
  settings: 'Settings',
  connected: 'CONNECTED',
  noSource: 'No Source',
  itemsCount: 'items',
  allCategories: 'All categories',
  all: 'All',
  searchCategory: 'Search category...',
  searchChannel: 'Search for a channel...',
  channelsUnit: 'channels',
  noChannelFound: 'No channels found',
  noChannelHint: 'Change your search filter or add a playlist from Sources.',
  noProgramInfo: 'No program information available',
  liveBadge: 'LIVE',
  movieBadge: 'MOVIE',
  seriesBadge: 'SERIES',
  watch: 'Watch',
  addToFavourites: 'Add to favourites',
  inFavourites: 'Favourited',
  previewHint: 'Click a channel to start the preview. Watch or the expand button opens full screen.',
  noChannelSelected: 'No Channel Selected',
  nextUp: 'Next',
  subtitles: 'Subtitles',
  subtitlesOff: 'Off',
  loadSubtitleFile: 'Load File (.srt / .vtt)',
  subtitleSize: 'Size',
  subtitleDelay: 'Sync',
  sizeSmall: 'Small',
  sizeMedium: 'Medium',
  sizeLarge: 'Large',
  audioLanguage: 'Audio Language',
  defaultAudioSingle: 'Default Audio (Single Track)',
  quality: 'Quality',
  autoQuality: 'Auto',
  aspectRatio: 'Aspect Ratio',
  backToList: 'Back',
  welcomeTitle: 'Welcome — Demir Player',
  activeSource: 'Active Source',
  addOrChangeSource: 'Add / Switch Source',
  continueWatching: 'Continue Watching',
  favoriteChannels: 'Favorite Channels',
  noHistoryYet: 'No watch history yet. Pick a channel from Live TV to get started.',
  sportsTitle: 'Sports & Football',
  globalSearchTitle: 'Global Search',
  settingsTitle: 'Demir Player Settings',
  uiLanguageLabel: 'App Interface Language',
  preferredAudioLangLabel: 'Preferred Stream Audio Language',
  preferredSubLangLabel: 'Preferred Subtitle Language',
  done: 'Done',
  clearHistory: 'Clear Watch History',
  subtitleLoadedToast: 'Subtitle loaded',
  urlCopiedToast: 'Stream URL copied to clipboard.',
  themeLabel: 'Appearance Theme',
  darkMode: 'Dark Mode',
  lightMode: 'Light Mode',
};

const DE: Dictionary = {
  menu: 'MENÜ',
  tools: 'WERKZEUGE',
  dashboard: 'Übersicht',
  liveTv: 'Live TV',
  movies: 'Filme',
  series: 'Serien',
  sports: 'Fußball',
  sources: 'Quellen',
  resume: 'Fortsetzen',
  search: 'Suche',
  favorites: 'Favoriten',
  tvGuideEpg: 'TV-Guide (EPG)',
  settings: 'Einstellungen',
  connected: 'VERBUNDEN',
  noSource: 'Keine Quelle',
  itemsCount: 'Einträge',
  allCategories: 'Alle Kategorien',
  all: 'Alle',
  searchCategory: 'Kategorie suchen...',
  searchChannel: 'Sender suchen...',
  channelsUnit: 'Sender',
  noChannelFound: 'Keine Sender gefunden',
  noChannelHint: 'Suchfilter ändern oder eine neue Liste unter Quellen hinzufügen.',
  noProgramInfo: 'Keine Programminformationen verfügbar',
  liveBadge: 'LIVE',
  movieBadge: 'FILM',
  seriesBadge: 'SERIE',
  watch: 'Ansehen',
  addToFavourites: 'Zu Favoriten',
  inFavourites: 'Favorit',
  previewHint: 'Klicken Sie auf einen Sender für die Vorschau. Ansehen öffnet Vollbild.',
  noChannelSelected: 'Kein Sender gewählt',
  nextUp: 'Danach',
  subtitles: 'Untertitel',
  subtitlesOff: 'Aus',
  loadSubtitleFile: 'Datei laden (.srt / .vtt)',
  subtitleSize: 'Größe',
  subtitleDelay: 'Sync',
  sizeSmall: 'Klein',
  sizeMedium: 'Mittel',
  sizeLarge: 'Groß',
  audioLanguage: 'Audiosprache',
  defaultAudioSingle: 'Standard-Audio (Einzelspur)',
  quality: 'Qualität',
  autoQuality: 'Auto',
  aspectRatio: 'Bildformat',
  backToList: 'Zurück',
  welcomeTitle: 'Willkommen — Demir Player',
  activeSource: 'Aktive Quelle',
  addOrChangeSource: 'Quelle hinzufügen',
  continueWatching: 'Weiterschauen',
  favoriteChannels: 'Lieblingssender',
  noHistoryYet: 'Noch kein Verlauf vorhanden.',
  sportsTitle: 'Sport & Fußball',
  globalSearchTitle: 'Globale Suche',
  settingsTitle: 'Demir Player Einstellungen',
  uiLanguageLabel: 'App-Sprache',
  preferredAudioLangLabel: 'Bevorzugte Audiosprache',
  preferredSubLangLabel: 'Bevorzugte Untertitelsprache',
  done: 'Fertig',
  clearHistory: 'Verlauf löschen',
  subtitleLoadedToast: 'Untertitel geladen',
  urlCopiedToast: 'Stream-URL kopiert.',
  themeLabel: 'Farbschema',
  darkMode: 'Dunkelmodus',
  lightMode: 'Hellmodus',
};

const FR: Dictionary = {
  menu: 'MENU',
  tools: 'OUTILS',
  dashboard: 'Tableau de bord',
  liveTv: 'Live TV',
  movies: 'Films',
  series: 'Séries',
  sports: 'Football',
  sources: 'Sources',
  resume: 'Reprendre',
  search: 'Recherche',
  favorites: 'Favoris',
  tvGuideEpg: 'Guide TV (EPG)',
  settings: 'Paramètres',
  connected: 'CONNECTÉ',
  noSource: 'Aucune source',
  itemsCount: 'éléments',
  allCategories: 'Toutes les catégories',
  all: 'Tout',
  searchCategory: 'Chercher catégorie...',
  searchChannel: 'Rechercher une chaîne...',
  channelsUnit: 'chaînes',
  noChannelFound: 'Aucune chaîne trouvée',
  noChannelHint: 'Modifiez le filtre ou ajoutez une liste dans Sources.',
  noProgramInfo: 'Aucune information de programme',
  liveBadge: 'LIVE',
  movieBadge: 'FILM',
  seriesBadge: 'SÉRIE',
  watch: 'Regarder',
  addToFavourites: 'Ajouter aux favoris',
  inFavourites: 'Dans les favoris',
  previewHint: 'Cliquez sur une chaîne pour l’aperçu. Regarder ouvre le plein écran.',
  noChannelSelected: 'Aucune chaîne sélectionnée',
  nextUp: 'Suivant',
  subtitles: 'Sous-titres',
  subtitlesOff: 'Désactivé',
  loadSubtitleFile: 'Charger fichier (.srt / .vtt)',
  subtitleSize: 'Taille',
  subtitleDelay: 'Synchro',
  sizeSmall: 'Petit',
  sizeMedium: 'Moyen',
  sizeLarge: 'Grand',
  audioLanguage: 'Langue audio',
  defaultAudioSingle: 'Audio par défaut (Piste unique)',
  quality: 'Qualité',
  autoQuality: 'Auto',
  aspectRatio: 'Format',
  backToList: 'Retour',
  welcomeTitle: 'Bienvenue — Demir Player',
  activeSource: 'Source active',
  addOrChangeSource: 'Ajouter / Changer source',
  continueWatching: 'Reprendre la lecture',
  favoriteChannels: 'Chaînes favorites',
  noHistoryYet: 'Aucun historique de lecture.',
  sportsTitle: 'Sport & Football',
  globalSearchTitle: 'Recherche globale',
  settingsTitle: 'Paramètres Demir Player',
  uiLanguageLabel: 'Langue de l’interface',
  preferredAudioLangLabel: 'Langue audio préférée',
  preferredSubLangLabel: 'Langue de sous-titres préférée',
  done: 'Terminer',
  clearHistory: 'Effacer l’historique',
  subtitleLoadedToast: 'Sous-titres chargés',
  urlCopiedToast: 'URL du flux copiée.',
  themeLabel: 'Thème d’apparence',
  darkMode: 'Mode sombre',
  lightMode: 'Mode clair',
};

const DICTIONARIES: Record<UILanguage, Dictionary> = {
  tr: TR,
  en: EN,
  de: DE,
  fr: FR,
};

export function getDict(lang?: UILanguage): Dictionary {
  return DICTIONARIES[lang || 'tr'] || TR;
}
