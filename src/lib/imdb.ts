import { CuratedYouTubeMovie } from '../types';
import { extractYouTubeVideoId, getYouTubeThumbnailUrl } from './youtube';

export interface ImdbMediaMeta {
  imdbId: string;
  imdbUrl: string;
  imdbRating: number;
  imdbVotes?: string;
}

export function getImdbUrl(imdbId: string): string {
  return `https://www.imdb.com/title/${imdbId}/`;
}

function buildCuratedMovie(
  movie: Omit<CuratedYouTubeMovie, 'youtubeUrl' | 'thumbnailUrl' | 'imdbUrl'>
): CuratedYouTubeMovie {
  return {
    ...movie,
    youtubeUrl: `https://www.youtube.com/watch?v=${movie.youtubeId}`,
    thumbnailUrl: getYouTubeThumbnailUrl(movie.youtubeId),
    imdbUrl: getImdbUrl(movie.imdbId)
  };
}

export const CURATED_IMDB_YOUTUBE_MOVIES: CuratedYouTubeMovie[] = [
  buildCuratedMovie({
    id: 'movie-the-kid-1921',
    title: 'Yumurcak',
    originalTitle: 'The Kid',
    year: 1921,
    director: 'Charles Chaplin',
    genre: 'Komedi • Dram',
    category: 'Klasik Sinema',
    duration: '53 dk',
    durationMinutes: 53,
    youtubeId: 'Hc2wlIbXQWo',
    imdbId: 'tt0012349',
    imdbRating: 8.2,
    imdbVotes: '138K',
    monthlyViews: 2450000,
    monthlyViewsLabel: '2.4M / ay',
    description:
      'Chaplin’in sinema tarihine damga vuran, terk edilmiş küçük bir çocuğu büyüten Serseri’nin dokunaklı hikayesi.',
    isFeatureLength: true
  }),
  buildCuratedMovie({
    id: 'movie-the-general-1926',
    title: 'General',
    originalTitle: 'The General',
    year: 1926,
    director: 'Buster Keaton',
    genre: 'Aksiyon • Macera • Komedi',
    category: 'Klasik Sinema',
    duration: '78 dk',
    durationMinutes: 78,
    youtubeId: 'DzspLWK9FEc',
    imdbId: 'tt0017925',
    imdbRating: 8.1,
    imdbVotes: '101K',
    monthlyViews: 1620000,
    monthlyViewsLabel: '1.6M / ay',
    description:
      'Buster Keaton’ın lokomotifi ve sevdiği kadını geri almak için çıktığı, tüm zamanların en iyi aksiyon komedilerinden biri.',
    isFeatureLength: true
  }),
  buildCuratedMovie({
    id: 'movie-charade-1963',
    title: 'Öldüren Şüphe',
    originalTitle: 'Charade',
    year: 1963,
    director: 'Stanley Donen',
    genre: 'Gizem • Romantik • Gerilim',
    category: 'Klasik Sinema',
    duration: '113 dk',
    durationMinutes: 113,
    youtubeId: 'VhGNhwOtbVs',
    imdbId: 'tt0056923',
    imdbRating: 7.8,
    imdbVotes: '84K',
    monthlyViews: 2890000,
    monthlyViewsLabel: '2.9M / ay',
    description:
      'Cary Grant ve Audrey Hepburn’ü Paris’te kayıp bir servetin peşindeki zekice bir entrikanın içine çeken kült klasik.',
    isFeatureLength: true
  }),
  buildCuratedMovie({
    id: 'movie-night-of-the-living-dead-1968',
    title: 'Yaşayan Ölülerin Gecesi',
    originalTitle: 'Night of the Living Dead',
    year: 1968,
    director: 'George A. Romero',
    genre: 'Korku • Gerilim',
    category: 'Klasik Sinema',
    duration: '96 dk',
    durationMinutes: 96,
    youtubeId: 'IpDosODDwK8',
    imdbId: 'tt0063350',
    imdbRating: 7.8,
    imdbVotes: '142K',
    monthlyViews: 3420000,
    monthlyViewsLabel: '3.4M / ay',
    description:
      'Modern zombi sinemasını başlatan, bir çiftlik evinde hayatta kalmaya çalışan bir grubun gerilim dolu gecesi.',
    isFeatureLength: true
  }),
  buildCuratedMovie({
    id: 'movie-his-girl-friday-1940',
    title: 'Cuma Kızı',
    originalTitle: 'His Girl Friday',
    year: 1940,
    director: 'Howard Hawks',
    genre: 'Komedi • Romantik • Dram',
    category: 'Klasik Sinema',
    duration: '92 dk',
    durationMinutes: 92,
    youtubeId: '-OV7hoosUEE',
    imdbId: 'tt0032599',
    imdbRating: 7.8,
    imdbVotes: '64K',
    monthlyViews: 1180000,
    monthlyViewsLabel: '1.2M / ay',
    description:
      'Hızlı diyaloglarıyla efsaneleşen, eski eşini yeniden gazeteye döndürmeye çalışan zeki bir editörün hikayesi.',
    isFeatureLength: true
  }),
  buildCuratedMovie({
    id: 'movie-nosferatu-1922',
    title: 'Nosferatu: Bir Dehşet Senfonisi',
    originalTitle: 'Nosferatu',
    year: 1922,
    director: 'F.W. Murnau',
    genre: 'Korku • Fantastik',
    category: 'Klasik Sinema',
    duration: '94 dk',
    durationMinutes: 94,
    youtubeId: 'dCT1YUtNOA8',
    imdbId: 'tt0013442',
    imdbRating: 7.8,
    imdbVotes: '112K',
    monthlyViews: 2150000,
    monthlyViewsLabel: '2.1M / ay',
    description:
      'Alman dışavurumculuğunun başyapıtı; Kont Orlok’un gölgesinde ilerleyen unutulmaz gotik korku klasiği.',
    isFeatureLength: true
  }),
  buildCuratedMovie({
    id: 'movie-spring-2019',
    title: 'Spring • Blender 4K',
    originalTitle: 'Spring',
    year: 2019,
    director: 'Andy Goralczyk',
    genre: 'Animasyon • Fantastik',
    category: 'Animasyon',
    duration: '8 dk',
    durationMinutes: 8,
    youtubeId: 'WhWc3b3KhnY',
    imdbId: 'tt10153498',
    imdbRating: 7.5,
    imdbVotes: '2.6K',
    monthlyViews: 1980000,
    monthlyViewsLabel: '2.0M / ay',
    description:
      'Genç bir çoban kız ve köpeğinin baharı geri getirmek için kadim doğa ruhlarıyla yüzleştiği şiirsel 4K açık film.',
    isFeatureLength: false
  }),
  buildCuratedMovie({
    id: 'movie-sintel-2010',
    title: 'Sintel • Fantastik Kısa Film',
    originalTitle: 'Sintel',
    year: 2010,
    director: 'Colin Levy',
    genre: 'Animasyon • Fantastik • Macera',
    category: 'Kısa Film',
    duration: '15 dk',
    durationMinutes: 15,
    youtubeId: 'eRsGyueVLvQ',
    imdbId: 'tt1727587',
    imdbRating: 7.4,
    imdbVotes: '6.8K',
    monthlyViews: 1740000,
    monthlyViewsLabel: '1.7M / ay',
    description:
      'Yavru ejderhası Scales’ı arayan Sintel’in duygu yüklü ve epik yolculuğunu anlatan ödüllü Blender açık filmi.',
    isFeatureLength: false
  }),
  buildCuratedMovie({
    id: 'movie-agent-327-2017',
    title: 'Agent 327: Operation Barbershop',
    originalTitle: 'Agent 327: Operation Barbershop',
    year: 2017,
    director: 'Hjalti Hjálmarsson & Colin Levy',
    genre: 'Animasyon • Aksiyon • Komedi',
    category: 'Kısa Film',
    duration: '4 dk',
    durationMinutes: 4,
    youtubeId: 'mN0zPOpADL4',
    imdbId: 'tt7589524',
    imdbRating: 7.4,
    imdbVotes: '1.9K',
    monthlyViews: 1460000,
    monthlyViewsLabel: '1.5M / ay',
    description:
      'Amsterdam’da sıradan görünen bir berber dükkanında aksiyon dolu bir tuzağa düşen gizli ajan Hendrik IJzerbroot.',
    isFeatureLength: false
  }),
  buildCuratedMovie({
    id: 'movie-charge-2022',
    title: 'Charge • 4K Bilim Kurgu',
    originalTitle: 'Charge',
    year: 2022,
    director: 'Hjalti Hjálmarsson',
    genre: 'Bilim Kurgu • Aksiyon • 4K',
    category: 'Bilim Kurgu',
    duration: '4 dk',
    durationMinutes: 4,
    youtubeId: 'UXqq0ZvbOnk',
    imdbId: 'tt26450636',
    imdbRating: 7.3,
    imdbVotes: '1.1K',
    monthlyViews: 2680000,
    monthlyViewsLabel: '2.7M / ay',
    description:
      'Enerji krizindeki distopik bir tesise sızan yaşlı bir adamın yüksek tempolu ve gerçekçi görsellere sahip 4K bilim kurgu filmi.',
    isFeatureLength: false
  }),
  buildCuratedMovie({
    id: 'movie-sprite-fright-2021',
    title: 'Sprite Fright • Korku Komedi',
    originalTitle: 'Sprite Fright',
    year: 2021,
    director: 'Matthew Luhn',
    genre: 'Animasyon • Korku • Komedi',
    category: '4K Açık Film',
    duration: '10 dk',
    durationMinutes: 10,
    youtubeId: '_cMxraX_5RE',
    imdbId: 'tt15486178',
    imdbRating: 7.1,
    imdbVotes: '1.8K',
    monthlyViews: 2310000,
    monthlyViewsLabel: '2.3M / ay',
    description:
      '80’ler korku komedisi esintileri taşıyan; ormana kamp yapmaya giden gençlerin sevimli ama tehlikeli yaratıklarla karşılaşması.',
    isFeatureLength: false
  }),
  buildCuratedMovie({
    id: 'movie-cosmos-laundromat-2015',
    title: 'Cosmos Laundromat',
    originalTitle: 'Cosmos Laundromat',
    year: 2015,
    director: 'Mathieu Auvray',
    genre: 'Bilim Kurgu • Animasyon • Komedi',
    category: 'Bilim Kurgu',
    duration: '12 dk',
    durationMinutes: 12,
    youtubeId: 'Y-rmzh0PI3c',
    imdbId: 'tt4207112',
    imdbRating: 6.8,
    imdbVotes: '2.9K',
    monthlyViews: 940000,
    monthlyViewsLabel: '940K / ay',
    description:
      'Issız bir adada yaşayan koyun Franck’in gizemli bir satıcıyla tanışıp sınırsız alternatif yaşamların kapısını aralaması.',
    isFeatureLength: false
  })
];

// Additional verified short films used across the app
const EXTRA_YOUTUBE_IMDB_MAP: Record<string, ImdbMediaMeta> = {
  'aqz-KE-bpKQ': {
    imdbId: 'tt1254207',
    imdbUrl: getImdbUrl('tt1254207'),
    imdbRating: 6.4,
    imdbVotes: '11K'
  },
  R6MlUcmOul8: {
    imdbId: 'tt2285752',
    imdbUrl: getImdbUrl('tt2285752'),
    imdbRating: 5.8,
    imdbVotes: '2.4K'
  },
  TLkA0RELQ1g: {
    imdbId: 'tt0807840',
    imdbUrl: getImdbUrl('tt0807840'),
    imdbRating: 6.2,
    imdbVotes: '4.1K'
  }
};

export function getImdbMetaForMediaUrl(mediaUrl?: string | null): ImdbMediaMeta | null {
  if (!mediaUrl) return null;
  const youtubeId = extractYouTubeVideoId(mediaUrl);
  if (!youtubeId) return null;

  const curated = CURATED_IMDB_YOUTUBE_MOVIES.find((m) => m.youtubeId === youtubeId);
  if (curated) {
    return {
      imdbId: curated.imdbId,
      imdbUrl: curated.imdbUrl,
      imdbRating: curated.imdbRating,
      imdbVotes: curated.imdbVotes
    };
  }

  return EXTRA_YOUTUBE_IMDB_MAP[youtubeId] || null;
}

const OMDB_CACHE_KEY = 'watchwith_omdb_imdb_cache_v1';
const OMDB_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

interface OmdbCacheEntry {
  imdbRating: number;
  imdbVotes?: string;
  updatedAt: number;
}

function readOmdbCache(): Record<string, OmdbCacheEntry> {
  try {
    const raw = localStorage.getItem(OMDB_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeOmdbCache(cache: Record<string, OmdbCacheEntry>) {
  try {
    localStorage.setItem(OMDB_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota errors
  }
}

function formatVotesCompact(rawVotes: string): string {
  const num = Number.parseInt(rawVotes.replace(/[^0-9]/g, ''), 10);
  if (!Number.isFinite(num) || num <= 0) return rawVotes;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(num >= 10_000 ? 0 : 1)}K`;
  return String(num);
}

/**
 * Fetches live IMDb ratings & vote counts via OMDb API when VITE_OMDB_API_KEY is configured,
 * caching responses in localStorage for 24 hours. Falls back gracefully to built-in verified data.
 */
export async function fetchLiveImdbRatings(
  movies: CuratedYouTubeMovie[]
): Promise<CuratedYouTubeMovie[]> {
  const apiKey =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_OMDB_API_KEY as string | undefined)?.trim()
      : undefined;

  if (!apiKey) {
    return movies;
  }

  const now = Date.now();
  const cache = readOmdbCache();
  let cacheDirty = false;

  const updated = await Promise.all(
    movies.map(async (movie) => {
      const cached = cache[movie.imdbId];
      if (cached && now - cached.updatedAt < OMDB_CACHE_TTL_MS) {
        return {
          ...movie,
          imdbRating: cached.imdbRating,
          imdbVotes: cached.imdbVotes || movie.imdbVotes
        };
      }

      try {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 3500);
        const res = await fetch(
          `https://www.omdbapi.com/?i=${encodeURIComponent(movie.imdbId)}&apikey=${encodeURIComponent(apiKey)}`,
          { signal: controller.signal }
        );
        window.clearTimeout(timer);

        if (!res.ok) return movie;
        const data = await res.json();
        if (data?.Response === 'False') return movie;

        const parsedRating = Number.parseFloat(data?.imdbRating);
        const rawVotes =
          typeof data?.imdbVotes === 'string' && data.imdbVotes !== 'N/A'
            ? formatVotesCompact(data.imdbVotes)
            : undefined;

        if (Number.isFinite(parsedRating) && parsedRating > 0 && parsedRating <= 10) {
          cache[movie.imdbId] = {
            imdbRating: Math.round(parsedRating * 10) / 10,
            imdbVotes: rawVotes,
            updatedAt: now
          };
          cacheDirty = true;
          return {
            ...movie,
            imdbRating: cache[movie.imdbId].imdbRating,
            imdbVotes: rawVotes || movie.imdbVotes
          };
        }
      } catch {
        // Fallback to verified built-in rating
      }

      return movie;
    })
  );

  if (cacheDirty) {
    writeOmdbCache(cache);
  }

  return updated;
}
