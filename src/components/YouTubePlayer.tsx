import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        config: {
          videoId: string;
          width?: string | number;
          height?: string | number;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (event: { target: YTPlayerInstance }) => void;
            onStateChange?: (event: { target: YTPlayerInstance; data: number }) => void;
            onError?: (event: { target: YTPlayerInstance; data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState: {
        UNSTARTED: number;
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  loadVideoById: (videoId: string, startSeconds?: number) => void;
  cueVideoById: (videoId: string, startSeconds?: number) => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  setPlaybackRate?: (rate: number) => void;
  getPlaybackRate?: () => number;
  destroy: () => void;
}

export interface YouTubePlayerHandle {
  play: () => void;
  pause: () => void;
  seekTo: (seconds: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  unMuteAndPlay: () => void;
}

interface YouTubePlayerProps {
  videoId: string;
  shouldPlay: boolean;
  initialTime?: number;
  isFullscreen?: boolean;
  onReady?: (player: YouTubePlayerHandle) => void;
  onStateChange?: (playerState: number, currentTime: number, duration: number) => void;
  onTimeTick?: (currentTime: number, duration: number) => void;
  onEnded?: () => void;
  onUserUnlock?: () => void;
  onError?: (code: number, message: string) => void;
}

const YT_ERROR_MESSAGES: Record<number, string> = {
  2: 'Geçersiz YouTube video kimliği. Lütfen video bağlantısını kontrol edin.',
  5: 'Tarayıcı HTML5 oynatıcısında bu video oynatılamadı.',
  100: 'Video bulunamadı, silinmiş veya gizli olarak işaretlenmiş.',
  101: 'Bu video sahibi tarafından harici sitelere gömülmeye kapatılmış.',
  150: 'Bu video sahibi tarafından harici sitelere gömülmeye kapatılmış.'
};

let ytApiPromise: Promise<void> | null = null;

function loadYouTubeIframeAPI(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      resolve();
    };

    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
  });

  return ytApiPromise;
}

export const YouTubePlayer = React.forwardRef<YouTubePlayerHandle, YouTubePlayerProps>(
  (
    {
      videoId,
      shouldPlay,
      initialTime = 0,
      isFullscreen = false,
      onReady,
      onStateChange,
      onTimeTick,
      onEnded,
      onUserUnlock,
      onError
    },
    ref
  ) => {
    const mountRef = useRef<HTMLDivElement>(null);
    const playerRef = useRef<YTPlayerInstance | null>(null);
    const isReadyRef = useRef(false);
    const currentVideoIdRef = useRef(videoId);
    const [needsInteraction, setNeedsInteraction] = useState(false);
    const [isMutedOverlay, setIsMutedOverlay] = useState(false);
    const [playerError, setPlayerError] = useState<{ code: number; message: string } | null>(null);

    const onReadyRef = useRef(onReady);
    const onStateChangeRef = useRef(onStateChange);
    const onTimeTickRef = useRef(onTimeTick);
    const onEndedRef = useRef(onEnded);
    const onUserUnlockRef = useRef(onUserUnlock);
    const onErrorRef = useRef(onError);
    const shouldPlayRef = useRef(shouldPlay);
    const initialTimeRef = useRef(initialTime);

    useEffect(() => {
      onReadyRef.current = onReady;
    }, [onReady]);
    useEffect(() => {
      onStateChangeRef.current = onStateChange;
    }, [onStateChange]);
    useEffect(() => {
      onTimeTickRef.current = onTimeTick;
    }, [onTimeTick]);
    useEffect(() => {
      onEndedRef.current = onEnded;
    }, [onEnded]);
    useEffect(() => {
      onUserUnlockRef.current = onUserUnlock;
    }, [onUserUnlock]);
    useEffect(() => {
      onErrorRef.current = onError;
    }, [onError]);
    useEffect(() => {
      shouldPlayRef.current = shouldPlay;
    }, [shouldPlay]);
    useEffect(() => {
      initialTimeRef.current = initialTime;
    }, [initialTime]);

    const handleApi: YouTubePlayerHandle = {
      play: () => {
        const p = playerRef.current;
        if (!p || !isReadyRef.current) return;
        try {
          p.playVideo();
        } catch {
          // Ignore player API errors
        }
      },
      pause: () => {
        const p = playerRef.current;
        if (!p || !isReadyRef.current) return;
        try {
          p.pauseVideo();
        } catch {
          // Ignore
        }
      },
      seekTo: (seconds: number) => {
        const p = playerRef.current;
        if (!p || !isReadyRef.current) return;
        try {
          p.seekTo(Math.max(0, seconds), true);
        } catch {
          // Ignore
        }
      },
      getCurrentTime: () => {
        const p = playerRef.current;
        if (!p || !isReadyRef.current) return 0;
        try {
          return p.getCurrentTime() || 0;
        } catch {
          return 0;
        }
      },
      getDuration: () => {
        const p = playerRef.current;
        if (!p || !isReadyRef.current) return 0;
        try {
          return p.getDuration() || 0;
        } catch {
          return 0;
        }
      },
      unMuteAndPlay: () => {
        const p = playerRef.current;
        if (!p || !isReadyRef.current) return;
        try {
          p.unMute();
          p.playVideo();
          setNeedsInteraction(false);
          setIsMutedOverlay(false);
          onUserUnlockRef.current?.();
        } catch {
          // Ignore
        }
      }
    };

    useImperativeHandle(ref, () => handleApi);

    // Mount YouTube YT.Player once
    useEffect(() => {
      let cancelled = false;
      let autoplayCheckTimer: number | null = null;

      loadYouTubeIframeAPI().then(() => {
        if (cancelled || !mountRef.current || !window.YT?.Player) return;

        const hostEl = document.createElement('div');
        hostEl.className = 'w-full h-full';
        mountRef.current.innerHTML = '';
        mountRef.current.appendChild(hostEl);

        currentVideoIdRef.current = videoId;

        const player = new window.YT.Player(hostEl, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: shouldPlayRef.current ? 1 : 0,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            enablejsapi: 1,
            origin: window.location.origin
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              isReadyRef.current = true;
              setPlayerError(null);
              const target = event.target;

              if (initialTimeRef.current > 1.5) {
                target.seekTo(initialTimeRef.current, true);
              }

              if (shouldPlayRef.current) {
                target.playVideo();
                // Check if browser blocked unmuted autoplay
                autoplayCheckTimer = window.setTimeout(() => {
                  if (cancelled) return;
                  try {
                    const st = target.getPlayerState();
                    if (shouldPlayRef.current && st !== 1 && st !== 3) {
                      setNeedsInteraction(true);
                    } else if (target.isMuted()) {
                      setIsMutedOverlay(true);
                    }
                  } catch {
                    // Ignore
                  }
                }, 900);
              } else {
                target.pauseVideo();
              }

              onReadyRef.current?.(handleApi);
            },
            onStateChange: (event) => {
              if (cancelled) return;
              const st = event.data;
              const curTime = event.target.getCurrentTime?.() || 0;
              const dur = event.target.getDuration?.() || 0;

              if (st === 1) {
                setPlayerError(null);
                setNeedsInteraction(false);
                try {
                  setIsMutedOverlay(Boolean(event.target.isMuted()));
                } catch {
                  // Ignore
                }
              }

              onStateChangeRef.current?.(st, curTime, dur);

              if (st === 0) {
                onEndedRef.current?.();
              }
            },
            onError: (event) => {
              if (cancelled) return;
              const code = event.data;
              const message =
                YT_ERROR_MESSAGES[code] ||
                `YouTube oynatıcı hatası oluştu (Kod: ${code}). Başka bir video seçmeyi deneyin.`;
              setNeedsInteraction(false);
              setIsMutedOverlay(false);
              setPlayerError({ code, message });
              onErrorRef.current?.(code, message);
            }
          }
        });

        playerRef.current = player;
      });

      return () => {
        cancelled = true;
        if (autoplayCheckTimer !== null) {
          window.clearTimeout(autoplayCheckTimer);
        }
        isReadyRef.current = false;
        try {
          playerRef.current?.destroy();
        } catch {
          // Ignore destroy errors
        }
        playerRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Switch video cleanly without destroying the player
    useEffect(() => {
      const p = playerRef.current;
      if (!p || !isReadyRef.current) return;
      if (currentVideoIdRef.current === videoId) return;
      currentVideoIdRef.current = videoId;
      setPlayerError(null);
      const startSec = Math.max(0, initialTimeRef.current || 0);
      try {
        if (shouldPlayRef.current) {
          p.loadVideoById(videoId, startSec);
        } else {
          p.cueVideoById(videoId, startSec);
        }
      } catch {
        // Ignore
      }
    }, [videoId]);

    // Periodic time tick (500ms) for smooth progress & accurate sync detection
    useEffect(() => {
      const interval = window.setInterval(() => {
        const p = playerRef.current;
        if (!p || !isReadyRef.current) return;
        try {
          const st = p.getPlayerState();
          if (st === 1 || st === 2) {
            const cur = p.getCurrentTime() || 0;
            const dur = p.getDuration() || 0;
            onTimeTickRef.current?.(cur, dur);
          }
        } catch {
          // Ignore
        }
      }, 500);

      return () => window.clearInterval(interval);
    }, []);

    return (
      <div
        className={
          isFullscreen
            ? 'relative w-[100vw] h-[100vh] bg-black flex items-center justify-center'
            : 'relative w-full h-full bg-black flex items-center justify-center'
        }
      >
        <div ref={mountRef} className="w-full h-full" />

        {/* Embed / Playback Error Overlay */}
        {playerError && (
          <div className="absolute inset-0 z-25 bg-[#0d0e12]/92 backdrop-blur-md flex flex-col items-center justify-center gap-3 p-5 text-center">
            <div className="w-12 h-12 rounded-full bg-red-500/15 border border-red-500/35 flex items-center justify-center text-[#ffb4ab]">
              <span className="material-symbols-outlined text-[24px]">error_outline</span>
            </div>
            <div className="max-w-sm">
              <h4 className="text-sm font-bold text-white">Video Gömülü Oynatılamadı</h4>
              <p className="text-xs text-[#bacac7] mt-1 leading-relaxed">{playerError.message}</p>
            </div>
            <a
              href={`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-full bg-[#292a2e] hover:bg-[#343439] text-[#62f9ee] text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <span className="material-symbols-outlined text-[15px]">open_in_new</span>
              <span>YouTube&apos;da Aç</span>
            </a>
          </div>
        )}

        {/* Browser Autoplay Blocked Overlay */}
        {!playerError && needsInteraction && (
          <div className="absolute inset-0 z-20 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center gap-3 p-4 text-center">
            <button
              type="button"
              onClick={() => handleApi.unMuteAndPlay()}
              className="px-5 py-3 rounded-full bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] text-[#00201e] font-bold text-sm shadow-[0_0_24px_rgba(98,249,238,0.45)] hover:brightness-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
            >
              <span
                className="material-symbols-outlined text-[22px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                play_arrow
              </span>
              <span>İzlemeye Katıl &amp; Sesi Aç</span>
            </button>
            <p className="text-[11px] text-[#bacac7] max-w-xs">
              Tarayıcı otomatik oynatmayı engelledi. Host ile senkronize başlamak için dokunun.
            </p>
          </div>
        )}

        {/* Muted Indicator Pill */}
        {!playerError && !needsInteraction && isMutedOverlay && (
          <button
            type="button"
            onClick={() => handleApi.unMuteAndPlay()}
            className="absolute bottom-14 left-3 z-20 px-3 py-1.5 rounded-full bg-black/80 border border-[#62f9ee]/50 text-[#62f9ee] text-xs font-bold flex items-center gap-1.5 backdrop-blur-md hover:bg-black cursor-pointer shadow-lg"
          >
            <span className="material-symbols-outlined text-[16px]">volume_off</span>
            <span>Sesi Aç</span>
          </button>
        )}
      </div>
    );
  }
);

YouTubePlayer.displayName = 'YouTubePlayer';
