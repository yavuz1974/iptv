import { ChannelItem, EpgIndex, EpgProgram } from '../types';

export const DEMO_SOURCE_ID = 'demir_demo_free_streams';

export function buildDemoChannels(): ChannelItem[] {
  return [
    {
      id: `${DEMO_SOURCE_ID}_trt1`,
      sourceId: DEMO_SOURCE_ID,
      name: 'TRT 1 HD (Resmi Açık Yayın)',
      url: 'https://tv-trt1.medya.trt.com.tr/master.m3u8',
      logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/85/TRT_1_logo_%282021-%29.svg/240px-TRT_1_logo_%282021-%29.svg.png',
      group: 'Ulusal (Demo)',
      tvgId: 'trt1.tr',
      type: 'live',
    },
    {
      id: `${DEMO_SOURCE_ID}_trthaber`,
      sourceId: DEMO_SOURCE_ID,
      name: 'TRT Haber HD (Resmi Açık Yayın)',
      url: 'https://tv-trthaber.medya.trt.com.tr/master.m3u8',
      logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/TRT_Haber_logo_%282020%29.svg/240px-TRT_Haber_logo_%282020%29.svg.png',
      group: 'Haber (Demo)',
      tvgId: 'trthaber.tr',
      type: 'live',
    },
    {
      id: `${DEMO_SOURCE_ID}_trtspor`,
      sourceId: DEMO_SOURCE_ID,
      name: 'TRT Spor HD (Resmi Açık Yayın)',
      url: 'https://tv-trtspor1.medya.trt.com.tr/master.m3u8',
      logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/TRT_Spor_logo_%282021%29.svg/240px-TRT_Spor_logo_%282021%29.svg.png',
      group: 'Spor (Demo)',
      tvgId: 'trtspor.tr',
      type: 'live',
    },
    {
      id: `${DEMO_SOURCE_ID}_trtbelgesel`,
      sourceId: DEMO_SOURCE_ID,
      name: 'TRT Belgesel HD (Resmi Açık Yayın)',
      url: 'https://tv-trtbelgesel.medya.trt.com.tr/master.m3u8',
      logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/10/TRT_Belgesel_logo.svg/240px-TRT_Belgesel_logo.svg.png',
      group: 'Belgesel (Demo)',
      tvgId: 'trtbelgesel.tr',
      type: 'live',
    },
    {
      id: `${DEMO_SOURCE_ID}_trtcocuk`,
      sourceId: DEMO_SOURCE_ID,
      name: 'TRT Çocuk HD (Resmi Açık Yayın)',
      url: 'https://tv-trtcocuk.medya.trt.com.tr/master.m3u8',
      group: 'Çocuk (Demo)',
      tvgId: 'trtcocuk.tr',
      type: 'live',
    },
    {
      id: `${DEMO_SOURCE_ID}_trtmuzik`,
      sourceId: DEMO_SOURCE_ID,
      name: 'TRT Müzik HD (Resmi Açık Yayın)',
      url: 'https://tv-trtmuzik.medya.trt.com.tr/master.m3u8',
      group: 'Müzik (Demo)',
      tvgId: 'trtmuzik.tr',
      type: 'live',
    },
    {
      id: `${DEMO_SOURCE_ID}_mux_test`,
      sourceId: DEMO_SOURCE_ID,
      name: 'Demir 4K HLS Test Yayını (Mux)',
      url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
      group: 'Test Yayınları',
      tvgId: 'demir.test',
      type: 'live',
    },
    {
      id: `${DEMO_SOURCE_ID}_sintel_vod`,
      sourceId: DEMO_SOURCE_ID,
      name: 'Sintel (Açık Kaynak Kısa Film)',
      url: 'https://bitdash-a.akamaihd.net/content/sintel/hls/playlist.m3u8',
      group: 'Açık Kaynak Filmler',
      type: 'movie',
      year: '2010',
      rating: '8.2',
      plot: 'Blender Vakfı tarafından üretilen, ejderhasını arayan genç bir savaşçının hikayesini anlatan açık kaynaklı kısa animasyon filmi.',
    },
    {
      id: `${DEMO_SOURCE_ID}_bbb_vod`,
      sourceId: DEMO_SOURCE_ID,
      name: 'Big Buck Bunny (Açık Kaynak Film)',
      url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
      group: 'Açık Kaynak Filmler',
      type: 'movie',
      year: '2008',
      rating: '7.9',
      plot: 'Ormanın huzurunu bozan üç yaramaz kemirgene karşı dev tavşanın eğlenceli macerası.',
    },
  ];
}

export function buildDemoEpg(): EpgIndex {
  const now = Date.now();
  const hour = 3600 * 1000;
  const startBase = Math.floor(now / hour) * hour;

  const makeSchedule = (cid: string, titles: string[]): EpgProgram[] =>
    titles.map((title, idx) => ({
      channelId: cid,
      title,
      description: `${title} — Demir Player örnek yayın akışı rehberi.`,
      start: startBase + (idx - 1) * hour,
      stop: startBase + idx * hour,
    }));

  const byChannelId: Record<string, EpgProgram[]> = {
    'trt1.tr': makeSchedule('trt1.tr', [
      'Ana Haber Bülteni',
      'Akşam Kuşağı Özel Yayın',
      'Günün Özeti ve Spor',
      'Gece Sineması',
    ]),
    'trthaber.tr': makeSchedule('trthaber.tr', [
      'Gündem Özel',
      'Canlı Haber Bülteni',
      'Ekonomi ve Analiz',
      'Gece Bakışı',
    ]),
    'trtspor.tr': makeSchedule('trtspor.tr', [
      'Spor Akşamı',
      'Süper Lig Analiz',
      'Avrupa Liglerinden Özetler',
      'Gece Sporu',
    ]),
    'trtbelgesel.tr': makeSchedule('trtbelgesel.tr', [
      'Doğanın İzinde',
      'Anadolu Mirası',
      'Vahşi Yaşamın Sırları',
      'Bilim ve Keşif',
    ]),
    'demir.test': makeSchedule('demir.test', [
      'HLS Akış Kalite Testi',
      'Demir Player Canlı Akış Testi',
      'Çoklu Çözünürlük (ABR) Demo',
      '24 Saat Kesintisiz Yayın Testi',
    ]),
  };

  return {
    byChannelId,
    byNormalizedName: {
      'trt 1': byChannelId['trt1.tr'],
      'trt haber': byChannelId['trthaber.tr'],
      'trt spor': byChannelId['trtspor.tr'],
      'trt belgesel': byChannelId['trtbelgesel.tr'],
    },
    channelCount: Object.keys(byChannelId).length,
    programCount: Object.values(byChannelId).reduce((acc, l) => acc + l.length, 0),
    loadedAt: now,
  };
}
