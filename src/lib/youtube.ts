export type EmbedProvider = 'youtube' | 'vimeo' | 'dailymotion';

export interface ParsedMediaEmbed {
  provider: EmbedProvider;
  providerLabel: string;
  id: string;
  canonicalUrl: string;
  embedUrl: string;
  thumbnailUrl: string | null;
}

export interface MediaMetadata {
  title?: string;
  thumbnailUrl?: string;
  durationSec?: number;
}

export const DEFAULT_YOUTUBE_URL = 'https://www.youtube.com/watch?v=aqz-KE-bpKQ';
export const DEFAULT_YOUTUBE_ID = 'aqz-KE-bpKQ';
export const DEFAULT_YOUTUBE_TITLE = 'Big Buck Bunny • Açık Animasyon (4K)';
export const DEFAULT_YOUTUBE_THUMBNAIL = `https://img.youtube.com/vi/${DEFAULT_YOUTUBE_ID}/hqdefault.jpg`;

// Map known broken/404 open film IDs to their working official IDs
const BROKEN_YOUTUBE_ID_REMAP: Record<string, string> = {
  v0_edwYRzOY: '_cMxraX_5RE'
};

function normalizeYouTubeId(id: string): string {
  return BROKEN_YOUTUBE_ID_REMAP[id] || id;
}

export function formatSeconds(totalSec: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSec) ? totalSec : 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}

export function parseTimecodeToSeconds(timecode: string): number {
  if (!timecode) return 0;
  const cleaned = timecode.trim();
  const parts = cleaned
    .split(':')
    .map((p) => Number.parseInt(p, 10))
    .filter((n) => !Number.isNaN(n) && n >= 0);

  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 1) {
    return parts[0];
  }
  return 0;
}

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
    id: 'quick-sprite',
    chipLabel: 'Sprite Fright 4K',
    title: 'Sprite Fright • Blender Açık Kısa Film',
    url: 'https://www.youtube.com/watch?v=_cMxraX_5RE',
    icon: 'auto_awesome'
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
    id: 'yt-sprite',
    title: 'Sprite Fright • Blender Açık Kısa Film (4K)',
    url: 'https://www.youtube.com/watch?v=_cMxraX_5RE',
    videoId: '_cMxraX_5RE',
    duration: '10:29',
    addedBy: 'Blender Studio',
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
  }
];

export function extractYouTubeVideoId(input: string): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return normalizeYouTubeId(trimmed);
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
      if (id && /^[a-zA-Z0-9_-]{11}$/.test(id)) return normalizeYouTubeId(id);
    }

    if (
      hostname === 'youtube.com' ||
      hostname === 'm.youtube.com' ||
      hostname === 'music.youtube.com' ||
      hostname === 'youtube-nocookie.com'
    ) {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return normalizeYouTubeId(vParam);
      }

      const pathParts = parsed.pathname.split('/').filter(Boolean);
      if (
        pathParts.length >= 2 &&
        ['embed', 'shorts', 'live', 'v'].includes(pathParts[0]) &&
        /^[a-zA-Z0-9_-]{11}$/.test(pathParts[1])
      ) {
        return normalizeYouTubeId(pathParts[1]);
      }
    }
  } catch {
    // Fallback regex parsing
  }

  const regex =
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  const match = trimmed.match(regex);
  return match ? normalizeYouTubeId(match[1]) : null;
}

export function getYouTubeEmbedUrl(videoId: string): string {
  const safeId = normalizeYouTubeId(videoId);
  const origin =
    typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';
  const originParam = origin ? `&origin=${encodeURIComponent(origin)}` : '';
  return `https://www.youtube.com/embed/${safeId}?enablejsapi=1&autoplay=1&fs=0&playsinline=1&rel=0&modestbranding=1${originParam}`;
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  const safeId = normalizeYouTubeId(videoId);
  return `https://img.youtube.com/vi/${safeId}/hqdefault.jpg`;
}

export async function fetchMediaMetadata(url: string): Promise<MediaMetadata | null> {
  const parsed = parseMediaEmbedUrl(url);
  if (!parsed) return null;

  let endpoint = '';
  if (parsed.provider === 'youtube') {
    endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(parsed.canonicalUrl)}&format=json`;
  } else if (parsed.provider === 'vimeo') {
    endpoint = `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(parsed.canonicalUrl)}`;
  } else if (parsed.provider === 'dailymotion') {
    endpoint = `https://www.dailymotion.com/services/oembed?url=${encodeURIComponent(parsed.canonicalUrl)}&format=json`;
  }

  if (!endpoint) return null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(endpoint, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;

    const json = await res.json();
    const title = typeof json?.title === 'string' && json.title.trim() ? json.title.trim() : undefined;
    const thumbnailUrl =
      typeof json?.thumbnail_url === 'string' && json.thumbnail_url.trim()
        ? json.thumbnail_url.trim()
        : parsed.thumbnailUrl || undefined;
    const durationSec =
      typeof json?.duration === 'number' && json.duration > 0 ? json.duration : undefined;

    if (!title && !thumbnailUrl && !durationSec) return null;
    return { title, thumbnailUrl, durationSec };
  } catch {
    return null;
  }
}

export async function fetchMediaTitle(url: string): Promise<string | null> {
  const meta = await fetchMediaMetadata(url);
  return meta?.title ?? null;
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
    lower.includes('placeholder') ||
    lower.includes('v0_edwyrzoy')
  );
}

export function resolveRoomCoverImage(
  mediaUrl?: string | null,
  existingCoverImage?: string | null
): string {
  const parsed = mediaUrl ? parseMediaEmbedUrl(mediaUrl) : null;

  if (parsed?.provider === 'youtube') {
    return getYouTubeThumbnailUrl(parsed.id);
  }

  // Preserve valid custom cover images (e.g. Vimeo oEmbed thumbnails)
  if (existingCoverImage && !isLegacyOrInvalidCoverImage(existingCoverImage)) {
    return existingCoverImage.trim();
  }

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

      if (
        hostname === 'player.vimeo.com' &&
        pathParts[0] === 'video' &&
        /^\d+$/.test(pathParts[1] || '')
      ) {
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
          canonicalUrl: vimeoHash
            ? `https://vimeo.com/${vimeoId}/${vimeoHash}`
            : `https://vimeo.com/${vimeoId}`,
          embedUrl: `https://player.vimeo.com/video/${vimeoId}?${hQuery}api=1&autoplay=1&title=0&byline=0&portrait=0`,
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

  const vimeoMatch = trimmed.match(
    /(?:player\.)?vimeo\.com\/(?:video\/|channels\/[^/]+\/|groups\/[^/]+\/videos\/)?(\d+)/i
  );
  if (vimeoMatch) {
    const vimeoId = vimeoMatch[1];
    return {
      provider: 'vimeo',
      providerLabel: 'Vimeo Embed',
      id: vimeoId,
      canonicalUrl: `https://vimeo.com/${vimeoId}`,
      embedUrl: `https://player.vimeo.com/video/${vimeoId}?api=1&autoplay=1&title=0&byline=0&portrait=0`,
      thumbnailUrl: null
    };
  }

  const dmMatch = trimmed.match(
    /(?:dailymotion\.com\/(?:embed\/)?video\/|dai\.ly\/)([a-zA-Z0-9]+)/i
  );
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
