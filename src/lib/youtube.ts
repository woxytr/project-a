export type EmbedProvider = 'youtube' | 'vimeo' | 'dailymotion';

export interface ParsedMediaEmbed {
  provider: EmbedProvider;
  providerLabel: string;
  id: string;
  canonicalUrl: string;
  embedUrl: string;
  thumbnailUrl: string | null;
}

export const DEFAULT_YOUTUBE_URL = 'https://www.youtube.com/watch?v=aqz-KE-bpKQ';
export const DEFAULT_YOUTUBE_ID = 'aqz-KE-bpKQ';
export const DEFAULT_YOUTUBE_TITLE = 'Big Buck Bunny • Açık Animasyon (4K)';
export const DEFAULT_YOUTUBE_THUMBNAIL = `https://img.youtube.com/vi/${DEFAULT_YOUTUBE_ID}/hqdefault.jpg`;

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for sandboxed iframes
  }
  try {
    if (typeof document !== 'undefined') {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    }
  } catch {
    // Ignore copy failures
  }
  return false;
}

export const QUICK_TEST_PRESETS = [
  {
    id: 'quick-anim',
    chipLabel: 'Animasyon Kısa Film',
    title: 'Big Buck Bunny • Açık Animasyon (4K)',
    url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    icon: 'movie'
  },
  {
    id: 'quick-space',
    chipLabel: 'Doğa & Uzay 4K',
    title: 'NASA 4K Dünya & Uzay Manzaraları',
    url: 'https://www.youtube.com/watch?v=oFDeNcu3mnc',
    icon: 'public'
  },
  {
    id: 'quick-lofi',
    chipLabel: 'Lo-Fi Çalışma Müziği',
    title: 'Lo-Fi Çalışma Müziği (24/7)',
    url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    icon: 'headphones'
  }
];

export const OPEN_YOUTUBE_PRESETS = [
  {
    id: 'yt-bbb',
    title: 'Big Buck Bunny • Blender Açık Film (4K)',
    url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    videoId: 'aqz-KE-bpKQ',
    duration: '10:34',
    addedBy: 'Blender Foundation',
    source: 'YouTube'
  },
  {
    id: 'yt-nasa',
    title: 'NASA 4K Dünya & Uzay Manzaraları',
    url: 'https://www.youtube.com/watch?v=oFDeNcu3mnc',
    videoId: 'oFDeNcu3mnc',
    duration: '04:01',
    addedBy: 'NASA Public Domain',
    source: 'YouTube'
  },
  {
    id: 'yt-lofi',
    title: 'Lo-Fi Çalışma Müziği (24/7)',
    url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    videoId: 'jfKfPfyJRdk',
    duration: 'CANLI',
    addedBy: 'Açık Radyo',
    source: 'YouTube'
  },
  {
    id: 'yt-spring',
    title: 'Spring • Blender Açık Kısa Film',
    url: 'https://www.youtube.com/watch?v=WhWc3b3KhnY',
    videoId: 'WhWc3b3KhnY',
    duration: '07:44',
    addedBy: 'Blender Studio',
    source: 'YouTube'
  },
  {
    id: 'yt-tos',
    title: 'Tears of Steel • Açık Bilim Kurgu Kısa Film',
    url: 'https://www.youtube.com/watch?v=R6MlUcmOul8',
    videoId: 'R6MlUcmOul8',
    duration: '12:14',
    addedBy: 'Blender Foundation',
    source: 'YouTube'
  },
  {
    id: 'yt-elephants-dream',
    title: 'Elephants Dream (2006) • Açık Bilim Kurgu',
    url: 'https://www.youtube.com/watch?v=TLkA0RELQ1g',
    videoId: 'TLkA0RELQ1g',
    duration: '10:53',
    addedBy: 'Blender Foundation',
    source: 'YouTube'
  },
  {
    id: 'yt-charge',
    title: 'Charge (2022) • 4K Açık Aksiyon Film',
    url: 'https://www.youtube.com/watch?v=UXqq0ZvbOnk',
    videoId: 'UXqq0ZvbOnk',
    duration: '03:39',
    addedBy: 'Blender Studio',
    source: 'YouTube'
  },
  {
    id: 'yt-sprite-fright',
    title: 'Sprite Fright (2021) • Korku Komedi Animasyon',
    url: 'https://www.youtube.com/watch?v=v0_edwYRzOY',
    videoId: 'v0_edwYRzOY',
    duration: '10:30',
    addedBy: 'Blender Studio',
    source: 'YouTube'
  },
  {
    id: 'yt-wing-it',
    title: 'Wing It! (2023) • 4K Macera Kısa Film',
    url: 'https://www.youtube.com/watch?v=u9lj-c29dxI',
    videoId: 'u9lj-c29dxI',
    duration: '04:05',
    addedBy: 'Blender Studio',
    source: 'YouTube'
  },
  {
    id: 'yt-coffee-run',
    title: 'Coffee Run (2020) • Açık Kısa Film',
    url: 'https://www.youtube.com/watch?v=PVGeM40dABA',
    videoId: 'PVGeM40dABA',
    duration: '02:55',
    addedBy: 'Blender Studio',
    source: 'YouTube'
  },
  {
    id: 'yt-hero',
    title: 'Hero (2018) • Grease Pencil Kısa Film',
    url: 'https://www.youtube.com/watch?v=pKmSdY56VtY',
    videoId: 'pKmSdY56VtY',
    duration: '04:07',
    addedBy: 'Blender Studio',
    source: 'YouTube'
  },
  {
    id: 'yt-glass-half',
    title: 'Glass Half (2015) • Açık Animasyon',
    url: 'https://www.youtube.com/watch?v=lqiN98z6Dak',
    videoId: 'lqiN98z6Dak',
    duration: '03:04',
    addedBy: 'Blender Institute',
    source: 'YouTube'
  },
  {
    id: 'yt-caminandes-3',
    title: 'Caminandes 3: Llamigos',
    url: 'https://www.youtube.com/watch?v=SkVqJ1SGeL0',
    videoId: 'SkVqJ1SGeL0',
    duration: '02:30',
    addedBy: 'Blender Studio',
    source: 'YouTube'
  },
  {
    id: 'yt-caminandes-2',
    title: 'Caminandes 2: Gran Dillama',
    url: 'https://www.youtube.com/watch?v=Z4C82eyhwgU',
    videoId: 'Z4C82eyhwgU',
    duration: '02:26',
    addedBy: 'Blender Studio',
    source: 'YouTube'
  },
  {
    id: 'yt-caminandes-1',
    title: 'Caminandes 1: Llama Drama',
    url: 'https://www.youtube.com/watch?v=Zy6vBxqlapw',
    videoId: 'Zy6vBxqlapw',
    duration: '01:30',
    addedBy: 'Blender Studio',
    source: 'YouTube'
  }
];

export function extractYouTubeVideoId(input: string): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const normalized =
      trimmed.startsWith('http://') || trimmed.startsWith('https://')
        ? trimmed
        : `https://${trimmed}`;
    const parsed = new URL(normalized);
    const hostname = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (hostname === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      if (id && /^[a-zA-Z0-9_-]{11}$/.test(id)) return id;
    }

    if (
      hostname === 'youtube.com' ||
      hostname === 'm.youtube.com' ||
      hostname === 'music.youtube.com' ||
      hostname === 'youtube-nocookie.com'
    ) {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }

      const pathParts = parsed.pathname.split('/').filter(Boolean);
      if (
        pathParts.length >= 2 &&
        ['embed', 'shorts', 'live', 'v'].includes(pathParts[0]) &&
        /^[a-zA-Z0-9_-]{11}$/.test(pathParts[1])
      ) {
        return pathParts[1];
      }
    }
  } catch {
    // Fallback regex parsing
  }

  const regex =
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  const match = trimmed.match(regex);
  return match ? match[1] : null;
}

export function getYouTubeEmbedUrl(videoId: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';
  const originParam = origin ? `&origin=${encodeURIComponent(origin)}` : '';
  return `https://www.youtube.com/embed/${videoId}?enablejsapi=1&autoplay=1&rel=0&modestbranding=1&playsinline=1${originParam}`;
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export async function fetchMediaTitle(url: string): Promise<string | null> {
  const parsed = parseMediaEmbedUrl(url);
  if (!parsed) return null;
  if (parsed.provider === 'youtube') {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1800);
      const res = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(parsed.canonicalUrl)}&format=json`,
        { signal: controller.signal }
      );
      clearTimeout(timer);
      if (res.ok) {
        const json = await res.json();
        if (typeof json?.title === 'string' && json.title.trim()) {
          return json.title.trim();
        }
      }
    } catch {
      // Fallback gracefully
    }
  }
  return null;
}

export function getAutoThumbnailForMediaUrl(input: string): string | null {
  return parseMediaEmbedUrl(input)?.thumbnailUrl ?? null;
}

export function isLegacyOrInvalidCoverImage(coverImage?: string | null): boolean {
  if (!coverImage) return true;
  const trimmed = coverImage.trim();
  if (!trimmed) return true;
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return true;
  const lower = trimmed.toLowerCase();
  return (
    lower.includes('lh3.googleusercontent.com') ||
    lower.includes('unsplash.com') ||
    lower.includes('interstellar') ||
    lower.includes('galaxy') ||
    lower.includes('placeholder')
  );
}

export function resolveRoomCoverImage(
  mediaUrl?: string | null,
  _existingCoverImage?: string | null
): string {
  const ytId = mediaUrl ? extractYouTubeVideoId(mediaUrl) : null;
  if (ytId) {
    return getYouTubeThumbnailUrl(ytId);
  }

  const parsed = mediaUrl ? parseMediaEmbedUrl(mediaUrl) : null;
  if (parsed?.thumbnailUrl) {
    return parsed.thumbnailUrl;
  }

  return DEFAULT_YOUTUBE_THUMBNAIL;
}

export function parseMediaEmbedUrl(input: string): ParsedMediaEmbed | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  // 1. Check YouTube
  const ytId = extractYouTubeVideoId(trimmed);
  if (ytId) {
    return {
      provider: 'youtube',
      providerLabel: 'YouTube Embed',
      id: ytId,
      canonicalUrl: `https://www.youtube.com/watch?v=${ytId}`,
      embedUrl: getYouTubeEmbedUrl(ytId),
      thumbnailUrl: getYouTubeThumbnailUrl(ytId)
    };
  }

  // 2. Parse URL for Vimeo and Dailymotion
  try {
    const normalized =
      trimmed.startsWith('http://') || trimmed.startsWith('https://')
        ? trimmed
        : `https://${trimmed}`;
    const parsed = new URL(normalized);
    const hostname = parsed.hostname.replace(/^www\./, '').toLowerCase();
    const pathParts = parsed.pathname.split('/').filter(Boolean);

    // Vimeo: vimeo.com/<id>, vimeo.com/<id>/<hash>, vimeo.com/channels/<ch>/<id>, player.vimeo.com/video/<id>
    if (hostname === 'vimeo.com' || hostname === 'player.vimeo.com') {
      let vimeoId: string | null = null;
      let vimeoHash: string | null = parsed.searchParams.get('h');

      if (hostname === 'player.vimeo.com' && pathParts[0] === 'video' && /^\d+$/.test(pathParts[1] || '')) {
        vimeoId = pathParts[1];
      } else {
        const numericIndex = pathParts.findIndex((seg) => /^\d+$/.test(seg));
        if (numericIndex !== -1) {
          vimeoId = pathParts[numericIndex];
          const maybeHash = pathParts[numericIndex + 1];
          if (maybeHash && /^[a-zA-Z0-9]+$/.test(maybeHash)) {
            vimeoHash = maybeHash;
          }
        }
      }

      if (vimeoId) {
        const hQuery = vimeoHash ? `h=${encodeURIComponent(vimeoHash)}&` : '';
        return {
          provider: 'vimeo',
          providerLabel: 'Vimeo Embed',
          id: vimeoId,
          canonicalUrl: vimeoHash ? `https://vimeo.com/${vimeoId}/${vimeoHash}` : `https://vimeo.com/${vimeoId}`,
          embedUrl: `https://player.vimeo.com/video/${vimeoId}?${hQuery}autoplay=1&title=0&byline=0&portrait=0`,
          thumbnailUrl: null
        };
      }
    }

    // Dailymotion: dailymotion.com/video/<id>, dailymotion.com/embed/video/<id>, dai.ly/<id>, geo.dailymotion.com/...?video=<id>
    if (
      hostname === 'dailymotion.com' ||
      hostname === 'dai.ly' ||
      hostname === 'geo.dailymotion.com'
    ) {
      let dmId: string | null = null;

      if (hostname === 'dai.ly' && pathParts[0]) {
        dmId = pathParts[0].split('_')[0];
      } else if (hostname === 'geo.dailymotion.com') {
        const vidParam = parsed.searchParams.get('video');
        if (vidParam) dmId = vidParam.split('_')[0];
      } else {
        const videoIdx = pathParts.indexOf('video');
        if (videoIdx !== -1 && pathParts[videoIdx + 1]) {
          dmId = pathParts[videoIdx + 1].split('_')[0];
        }
      }

      if (dmId && /^[a-zA-Z0-9]+$/.test(dmId)) {
        return {
          provider: 'dailymotion',
          providerLabel: 'Dailymotion Embed',
          id: dmId,
          canonicalUrl: `https://www.dailymotion.com/video/${dmId}`,
          embedUrl: `https://www.dailymotion.com/embed/video/${dmId}?autoplay=1`,
          thumbnailUrl: `https://www.dailymotion.com/thumbnail/video/${dmId}`
        };
      }
    }
  } catch {
    // Fallback regex parsing for Vimeo / Dailymotion
  }

  const vimeoMatch = trimmed.match(/(?:player\.)?vimeo\.com\/(?:video\/|channels\/[^/]+\/|groups\/[^/]+\/videos\/)?(\d+)/i);
  if (vimeoMatch) {
    const vimeoId = vimeoMatch[1];
    return {
      provider: 'vimeo',
      providerLabel: 'Vimeo Embed',
      id: vimeoId,
      canonicalUrl: `https://vimeo.com/${vimeoId}`,
      embedUrl: `https://player.vimeo.com/video/${vimeoId}?autoplay=1&title=0&byline=0&portrait=0`,
      thumbnailUrl: null
    };
  }

  const dmMatch = trimmed.match(/(?:dailymotion\.com\/(?:embed\/)?video\/|dai\.ly\/)([a-zA-Z0-9]+)/i);
  if (dmMatch) {
    const dmId = dmMatch[1];
    return {
      provider: 'dailymotion',
      providerLabel: 'Dailymotion Embed',
      id: dmId,
      canonicalUrl: `https://www.dailymotion.com/video/${dmId}`,
      embedUrl: `https://www.dailymotion.com/embed/video/${dmId}?autoplay=1`,
      thumbnailUrl: `https://www.dailymotion.com/thumbnail/video/${dmId}`
    };
  }

  return null;
}
