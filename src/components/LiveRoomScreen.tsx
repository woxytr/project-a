import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChatMessage, Participant, QueueItem, SessionArchive, WatchRoom } from '../types';
import {
  useFirebase,
  readRoomMessagesFromStorage,
  writeRoomMessagesToStorage,
  readRoomQueueFromStorage,
  writeRoomQueueToStorage
} from '../context/FirebaseContext';
import { collection, doc, limit, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db, logFirestoreWarning, OperationType } from '../lib/firebase';
import { CATEGORIES } from '../data/mockData';
import { Avatar } from './Avatar';
import {
  DEFAULT_YOUTUBE_ID,
  DEFAULT_YOUTUBE_THUMBNAIL,
  DEFAULT_YOUTUBE_TITLE,
  DEFAULT_YOUTUBE_URL,
  OPEN_YOUTUBE_PRESETS,
  QUICK_TEST_PRESETS,
  copyTextToClipboard,
  fetchMediaMetadata,
  formatSeconds,
  getYouTubeEmbedUrl,
  parseMediaEmbedUrl,
  parseTimecodeToSeconds
} from '../lib/youtube';
import { getImdbMetaForMediaUrl, getImdbUrl } from '../lib/imdb';
import { playSfx } from '../lib/soundEffects';

interface LiveRoomScreenProps {
  roomId: string;
  initialSeekSec?: number;
  onBack: () => void;
  onOpenSessionArchive: (sessionId: string) => void;
  onShowToast: (message: string) => void;
}

interface FloatingEmoji {
  id: number;
  emoji: string;
  xOffset: number;
}

type FullscreenChatMode = 'floating' | 'drawer' | 'hidden';

const FULLSCREEN_QUICK_EMOJIS = ['🍿', '🔥', '❤️'];

const CHAT_PICKER_EMOJIS = [
  '😀',
  '😂',
  '😍',
  '🤩',
  '😮',
  '😭',
  '🤯',
  '👏',
  '🔥',
  '❤️',
  '🍿',
  '🎬',
  '🚀',
  '🎉',
  '👀',
  '💯',
  '🙌',
  '✨'
];

const QUICK_REACTION_EMOJIS = ['🍿', '🔥', '❤️', '🚀', '😮'];

const PARTICIPANT_BADGE_STYLES = [
  { bg: 'bg-[#62f9ee]', text: 'text-[#003734]' },
  { bg: 'bg-[#7701d0]', text: 'text-[#dcb8ff]' },
  { bg: 'bg-[#fce363]', text: 'text-[#211b00]' },
  { bg: 'bg-[#3cdcd1]', text: 'text-[#00201e]' }
];

const ROOM_CATEGORY_OPTIONS = CATEGORIES.filter((c) => c !== 'Tümü');

const generateClientMessageId = () =>
  `c-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const mergeAndSortMessages = (
  primaryMsgs: ChatMessage[],
  fallbackMsgs: ChatMessage[]
): ChatMessage[] => {
  const byId = new Map<string, ChatMessage>();
  const byClientId = new Map<string, ChatMessage>();

  const upsert = (msg: ChatMessage, preferIncoming: boolean) => {
    const existingByClient = msg.clientId ? byClientId.get(msg.clientId) : undefined;
    const existingById = byId.get(msg.id);
    const existing = existingByClient || existingById;

    if (existing) {
      const shouldReplace =
        preferIncoming ||
        (existing.pending && !msg.pending) ||
        (existing.id.startsWith('msg-') && !msg.id.startsWith('msg-'));
      if (!shouldReplace) return;
      byId.delete(existing.id);
      if (existing.clientId) byClientId.delete(existing.clientId);
    }

    byId.set(msg.id, msg);
    if (msg.clientId) {
      byClientId.set(msg.clientId, msg);
    }
  };

  for (const m of fallbackMsgs) upsert(m, false);
  for (const m of primaryMsgs) upsert(m, true);

  return Array.from(byId.values()).sort((a, b) => {
    const timeA =
      typeof a.createdAtMs === 'number' && Number.isFinite(a.createdAtMs) ? a.createdAtMs : 0;
    const timeB =
      typeof b.createdAtMs === 'number' && Number.isFinite(b.createdAtMs) ? b.createdAtMs : 0;
    return timeA - timeB;
  });
};

export const LiveRoomScreen: React.FC<LiveRoomScreenProps> = ({
  roomId,
  initialSeekSec,
  onBack,
  onOpenSessionArchive,
  onShowToast
}) => {
  const {
    user,
    currentUserId,
    userProfile,
    liveRooms,
    featuredHeroRoom,
    isUserRoomHost,
    openAuthModal,
    updateRoomPlaybackInFirestore,
    updateRoomMediaUrlInFirestore,
    updateRoomSettingsInFirestore,
    sendChatMessageInFirestore,
    togglePinChatMessageInFirestore,
    deleteChatMessageInFirestore,
    sendRoomReactionInFirestore,
    joinRoomPresenceInFirestore,
    leaveRoomPresenceInFirestore,
    addToRoomQueueInFirestore,
    removeFromRoomQueueInFirestore,
    deleteRoomFromFirestore,
    saveSessionArchive
  } = useFirebase();

  const initialRoom = [featuredHeroRoom, ...liveRooms].find((r) => r.id === roomId);
  const initialParsed = parseMediaEmbedUrl(
    initialRoom?.videoUrl || initialRoom?.mediaUrl || ''
  );

  const [roomData, setRoomData] = useState<WatchRoom>(
    initialRoom ||
      ({
        id: roomId,
        title: DEFAULT_YOUTUBE_TITLE,
        subtitle: 'YouTube / Vimeo / Dailymotion Embed',
        tag: 'YouTube Embed',
        hostName: userProfile.name,
        coverImage: DEFAULT_YOUTUBE_THUMBNAIL,
        viewersCount: 1,
        timecode: '00:00',
        duration: '10:34',
        totalDurationSec: 634,
        progressPercent: 0,
        category: 'Animasyon',
        pin: '7X9A24',
        videoUrl: DEFAULT_YOUTUBE_URL,
        mediaUrl: DEFAULT_YOUTUBE_URL,
        isLive: true,
        hasVoice: true,
        isVoiceEnabled: true,
        isPrivate: false,
        isHostOnlyControl: true,
        isPlaying: true,
        currentTime: 0,
        syncLatency: '<30ms'
      } as WatchRoom)
  );

  const [mediaUrl, setMediaUrl] = useState<string>(
    initialParsed ? initialParsed.canonicalUrl : DEFAULT_YOUTUBE_URL
  );
  const [quickUrlInput, setQuickUrlInput] = useState('');
  const [showQuickUrlBar, setShowQuickUrlBar] = useState(false);
  const [showMobileRoomMenu, setShowMobileRoomMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPortraitViewport, setIsPortraitViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );
  const [fullscreenChatMode, setFullscreenChatMode] = useState<FullscreenChatMode>('floating');
  const [showFullscreenComposer, setShowFullscreenComposer] = useState(true);
  const [showFullscreenControls, setShowFullscreenControls] = useState(true);
  const [isFullscreenInputFocused, setIsFullscreenInputFocused] = useState(false);
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const [floatingNow, setFloatingNow] = useState(() => Date.now());
  const [isMicOn, setIsMicOn] = useState(true);
  const [activeTab, setActiveTab] = useState<'chat' | 'participants' | 'queue'>('chat');
  const [showUrlModal, setShowUrlModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isDeletingRoom, setIsDeletingRoom] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isSavingArchive, setIsSavingArchive] = useState(false);
  const [autoPlayQueue, setAutoPlayQueue] = useState(true);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [customTitleInput, setCustomTitleInput] = useState('');

  // Settings Modal Draft State
  const [settingsTitle, setSettingsTitle] = useState(roomData.title || '');
  const [settingsCategory, setSettingsCategory] = useState(roomData.category || 'Animasyon');
  const [settingsIsPrivate, setSettingsIsPrivate] = useState(Boolean(roomData.isPrivate));
  const [settingsIsVoiceEnabled, setSettingsIsVoiceEnabled] = useState(
    roomData.isVoiceEnabled ?? roomData.hasVoice ?? true
  );
  const [settingsIsHostOnlyControl, setSettingsIsHostOnlyControl] = useState(
    roomData.isHostOnlyControl !== false
  );
  const [settingsAutoPlayQueue, setSettingsAutoPlayQueue] = useState(true);

  // Real-time Playback Sync State
  const [isPlaying, setIsPlaying] = useState<boolean>(initialRoom?.isPlaying ?? true);
  const [currentTime, setCurrentTime] = useState<number>(() =>
    typeof initialSeekSec === 'number' && initialSeekSec > 0
      ? initialSeekSec
      : initialRoom?.currentTime ?? initialRoom?.currentTimeSec ?? 0
  );
  const [durationSec, setDurationSec] = useState<number>(initialRoom?.totalDurationSec || 634);
  const [isScrubbing, setIsScrubbing] = useState(false);

  // Real-time Participants, Chat, Reactions, and Queue
  const [participants, setParticipants] = useState<Participant[]>([
    {
      id: currentUserId,
      name: userProfile.name,
      avatar: userProfile.avatar,
      isHost: isUserRoomHost(initialRoom),
      isSpeaking: true
    }
  ]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() =>
    readRoomMessagesFromStorage(roomId)
  );
  const [inputText, setInputText] = useState('');
  const [floatingEmojis, setFloatingEmojis] = useState<FloatingEmoji[]>([]);

  const [queueItems, setQueueItems] = useState<QueueItem[]>(() =>
    readRoomQueueFromStorage(roomId)
  );
  const [queueUrlInput, setQueueUrlInput] = useState('');
  const [isAddingToQueue, setIsAddingToQueue] = useState(false);

  const chatScrollRef = useRef<HTMLDivElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const fullscreenChatBottomRef = useRef<HTMLDivElement>(null);
  const videoContainerRef = useRef<HTMLElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const mediaUrlRef = useRef<string>(mediaUrl);
  const hasLocalMediaEditRef = useRef<boolean>(false);
  const pendingInitialSeekRef = useRef<number | null>(
    typeof initialSeekSec === 'number' && initialSeekSec > 0 ? initialSeekSec : null
  );
  const joinedAtRef = useRef<number>(Date.now());
  const reactionsCountRef = useRef<number>(0);
  const seenReactionIdsRef = useRef<Set<string>>(new Set());
  const emojiTimersRef = useRef<number[]>([]);
  const roomExistedInFirestoreRef = useRef<boolean>(false);
  const isDeletingRoomRef = useRef<boolean>(false);
  const hasMountedPresenceRef = useRef<boolean>(false);
  const autoAdvancingRef = useRef<boolean>(false);
  const nativeFullscreenActiveRef = useRef<boolean>(false);
  const isFullscreenRef = useRef<boolean>(isFullscreen);
  const autoLandscapeFullscreenRef = useRef<boolean>(false);
  const lastIsLandscapeRef = useRef<boolean | null>(null);
  const controlsHideTimerRef = useRef<number | null>(null);
  const messageSeenAtRef = useRef<Map<string, number>>(new Map());
  const hasSeededMessagesRef = useRef<boolean>(false);

  const isHost = isUserRoomHost(roomData);
  const canControlPlayback = isHost || roomData.isHostOnlyControl === false;

  const isHostRef = useRef<boolean>(isHost);
  const canControlPlaybackRef = useRef<boolean>(canControlPlayback);
  const isMicOnRef = useRef<boolean>(isMicOn);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const currentTimeRef = useRef<number>(currentTime);
  const durationSecRef = useRef<number>(durationSec);
  const autoPlayQueueRef = useRef<boolean>(autoPlayQueue);
  const queueItemsRef = useRef<QueueItem[]>(queueItems);
  const lastSyncedTimeRef = useRef<number>(currentTime);
  const lastControlWriteAtRef = useRef<number>(0);
  const ignoreIframeUntilRef = useRef<number>(0);

  useEffect(() => {
    mediaUrlRef.current = mediaUrl;
  }, [mediaUrl]);

  useEffect(() => {
    isFullscreenRef.current = isFullscreen;
  }, [isFullscreen]);

  useEffect(() => {
    isHostRef.current = isHost;
  }, [isHost]);

  useEffect(() => {
    canControlPlaybackRef.current = canControlPlayback;
  }, [canControlPlayback]);

  useEffect(() => {
    isMicOnRef.current = isMicOn;
  }, [isMicOn]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  useEffect(() => {
    durationSecRef.current = durationSec;
  }, [durationSec]);

  useEffect(() => {
    autoPlayQueueRef.current = autoPlayQueue;
  }, [autoPlayQueue]);

  useEffect(() => {
    queueItemsRef.current = queueItems;
  }, [queueItems]);

  useEffect(() => {
    hasLocalMediaEditRef.current = false;
    roomExistedInFirestoreRef.current = false;
    isDeletingRoomRef.current = false;
    joinedAtRef.current = Date.now();
    reactionsCountRef.current = 0;
    seenReactionIdsRef.current = new Set();
    pendingInitialSeekRef.current =
      typeof initialSeekSec === 'number' && initialSeekSec > 0 ? initialSeekSec : null;
    if (typeof initialSeekSec === 'number' && initialSeekSec > 0) {
      setCurrentTime(initialSeekSec);
    }
    setQueueItems(readRoomQueueFromStorage(roomId));
    if (!user) {
      setChatMessages(readRoomMessagesFromStorage(roomId));
    }
  }, [roomId, initialSeekSec, user]);

  // Cleanup floating emoji timeouts on unmount
  useEffect(() => {
    return () => {
      emojiTimersRef.current.forEach((t) => window.clearTimeout(t));
      emojiTimersRef.current = [];
    };
  }, []);

  // Close open modals/popovers or CSS fullscreen on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showEmojiPicker) setShowEmojiPicker(false);
      if (showUrlModal) setShowUrlModal(false);
      if (showSettingsModal) setShowSettingsModal(false);
      if (showDeleteConfirmModal && !isDeletingRoom) setShowDeleteConfirmModal(false);
      if (isFullscreen) {
        setIsFullscreen(false);
        try {
          const orientation = screen.orientation as ScreenOrientation & { unlock?: () => void };
          orientation?.unlock?.();
        } catch {
          // Ignore unsupported orientation unlock
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    showEmojiPicker,
    showUrlModal,
    showSettingsModal,
    showDeleteConfirmModal,
    isDeletingRoom,
    isFullscreen
  ]);

  useEffect(() => {
    const contextRoom = [featuredHeroRoom, ...liveRooms].find((r) => r.id === roomId);
    if (!contextRoom) return;
    setRoomData((prev) => ({ ...prev, ...contextRoom }));
    const nextRoomUrl = contextRoom.videoUrl || contextRoom.mediaUrl;
    if (nextRoomUrl && !hasLocalMediaEditRef.current) {
      const parsed = parseMediaEmbedUrl(nextRoomUrl);
      const nextUrl = parsed?.canonicalUrl || nextRoomUrl;
      if (nextUrl && nextUrl !== mediaUrlRef.current) {
        setMediaUrl(nextUrl);
      }
    }
  }, [roomId, liveRooms, featuredHeroRoom]);

  const activeEmbed = parseMediaEmbedUrl(mediaUrl) || {
    provider: 'youtube' as const,
    providerLabel: 'YouTube Embed',
    id: DEFAULT_YOUTUBE_ID,
    canonicalUrl: DEFAULT_YOUTUBE_URL,
    embedUrl: getYouTubeEmbedUrl(DEFAULT_YOUTUBE_ID),
    thumbnailUrl: DEFAULT_YOUTUBE_THUMBNAIL
  };
  const modalParsedEmbed = parseMediaEmbedUrl(customUrlInput);
  const queueParsedEmbed = parseMediaEmbedUrl(queueUrlInput);

  const sendYouTubeCommand = useCallback((func: string, args: unknown[] = []) => {
    if (!iframeRef.current?.contentWindow) return;
    try {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        '*'
      );
    } catch {
      // Ignore cross-origin frame post errors
    }
  }, []);

  const sendVimeoCommand = useCallback((method: string, value?: unknown) => {
    if (!iframeRef.current?.contentWindow) return;
    try {
      const payload = value !== undefined ? { method, value } : { method };
      iframeRef.current.contentWindow.postMessage(JSON.stringify(payload), '*');
    } catch {
      // Ignore cross-origin frame post errors
    }
  }, []);

  const registerYouTubeListening = useCallback(() => {
    if (!iframeRef.current?.contentWindow) return;
    try {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'listening', id: 1 }),
        '*'
      );
    } catch {
      // Ignore
    }
  }, []);

  const registerVimeoListeners = useCallback(() => {
    sendVimeoCommand('addEventListener', 'ready');
    sendVimeoCommand('addEventListener', 'play');
    sendVimeoCommand('addEventListener', 'pause');
    sendVimeoCommand('addEventListener', 'timeupdate');
    sendVimeoCommand('addEventListener', 'ended');
    sendVimeoCommand('getDuration');
  }, [sendVimeoCommand]);

  const registerActivePlayerListeners = useCallback(() => {
    const provider = parseMediaEmbedUrl(mediaUrlRef.current)?.provider;
    if (provider === 'vimeo') {
      registerVimeoListeners();
    } else if (provider === 'youtube') {
      registerYouTubeListening();
    }
  }, [registerVimeoListeners, registerYouTubeListening]);

  const commandActivePlayerPlayPause = useCallback(
    (play: boolean) => {
      const provider = parseMediaEmbedUrl(mediaUrlRef.current)?.provider;
      if (provider === 'youtube') {
        sendYouTubeCommand(play ? 'playVideo' : 'pauseVideo');
      } else if (provider === 'vimeo') {
        sendVimeoCommand(play ? 'play' : 'pause');
      }
    },
    [sendYouTubeCommand, sendVimeoCommand]
  );

  const commandActivePlayerSeek = useCallback(
    (targetSec: number) => {
      const safe = Math.max(0, targetSec);
      const provider = parseMediaEmbedUrl(mediaUrlRef.current)?.provider;
      if (provider === 'youtube') {
        sendYouTubeCommand('seekTo', [safe, true]);
      } else if (provider === 'vimeo') {
        sendVimeoCommand('setCurrentTime', safe);
      }
    },
    [sendYouTubeCommand, sendVimeoCommand]
  );

  const pushPlaybackSync = useCallback(
    async (
      nextPlaying: boolean,
      nextTimeSec: number,
      overrideVideoUrl?: string,
      overrideDurationSec?: number
    ) => {
      if (!canControlPlaybackRef.current) return;
      const safeTime = Math.max(0, Math.round(nextTimeSec * 10) / 10);
      const dur =
        overrideDurationSec && overrideDurationSec > 0
          ? overrideDurationSec
          : durationSecRef.current > 0
          ? durationSecRef.current
          : 634;
      const pct = Math.min(100, Math.max(0, Math.round((safeTime / dur) * 100)));
      lastSyncedTimeRef.current = safeTime;
      lastControlWriteAtRef.current = Date.now();
      await updateRoomPlaybackInFirestore(roomId, {
        isPlaying: nextPlaying,
        currentTime: safeTime,
        currentTimeSec: safeTime,
        timecode: formatSeconds(safeTime),
        duration: formatSeconds(dur),
        totalDurationSec: Math.round(dur),
        progressPercent: pct,
        ...(overrideVideoUrl ? { videoUrl: overrideVideoUrl } : {})
      });
    },
    [roomId, updateRoomPlaybackInFirestore]
  );

  const spawnFloatingEmoji = useCallback((emoji: string) => {
    const newId = Date.now() + Math.random();
    const xOffset = Math.floor(Math.random() * 32) - 16;
    setFloatingEmojis((prev) => [...prev.slice(-18), { id: newId, emoji, xOffset }]);
    const timerId = window.setTimeout(() => {
      setFloatingEmojis((prev) => prev.filter((item) => item.id !== newId));
      emojiTimersRef.current = emojiTimersRef.current.filter((id) => id !== timerId);
    }, 1800);
    emojiTimersRef.current.push(timerId);
  }, []);

  const handleTriggerReaction = useCallback(
    async (emoji: string) => {
      playSfx('reaction');
      spawnFloatingEmoji(emoji);
      if (user) {
        await sendRoomReactionInFirestore(roomId, emoji);
      } else {
        reactionsCountRef.current += 1;
      }
    },
    [roomId, sendRoomReactionInFirestore, spawnFloatingEmoji, user]
  );

  const switchToMediaUrl = useCallback(
    async (rawUrl: string, newTitle?: string, newCoverOverride?: string) => {
      if (!isHostRef.current) {
        onShowToast('Yalnızca oda sahibi (Host) videoyu değiştirebilir.');
        return false;
      }
      const parsed = parseMediaEmbedUrl(rawUrl);
      if (!parsed) {
        onShowToast('Lütfen geçerli bir YouTube, Vimeo veya Dailymotion video linki girin.');
        return false;
      }

      hasLocalMediaEditRef.current = true;
      mediaUrlRef.current = parsed.canonicalUrl;
      lastSyncedTimeRef.current = 0;
      lastControlWriteAtRef.current = Date.now();
      pendingInitialSeekRef.current = null;
      setMediaUrl(parsed.canonicalUrl);
      setCurrentTime(0);
      setIsPlaying(true);

      let resolvedTitle = newTitle?.trim() || undefined;
      let resolvedCover = newCoverOverride || parsed.thumbnailUrl || undefined;

      if (!resolvedTitle || !resolvedCover) {
        const meta = await fetchMediaMetadata(parsed.canonicalUrl);
        if (meta) {
          if (!resolvedTitle && meta.title) {
            resolvedTitle = meta.title;
          }
          if (!resolvedCover && meta.thumbnailUrl) {
            resolvedCover = meta.thumbnailUrl;
          }
          if (meta.durationSec && meta.durationSec > 0) {
            setDurationSec(meta.durationSec);
          }
        }
      }

      setRoomData((prev) => ({
        ...prev,
        ...(resolvedTitle ? { title: resolvedTitle } : {}),
        videoUrl: parsed.canonicalUrl,
        mediaUrl: parsed.canonicalUrl,
        currentTime: 0,
        currentTimeSec: 0,
        isPlaying: true,
        ...(resolvedCover ? { coverImage: resolvedCover } : {}),
        tag: parsed.providerLabel
      }));

      await updateRoomMediaUrlInFirestore(
        roomId,
        parsed.canonicalUrl,
        resolvedTitle,
        resolvedCover
      );
      onShowToast(
        `${resolvedTitle ? `"${resolvedTitle}"` : parsed.providerLabel} yüklendi ve herkese senkronize edildi!`
      );
      return true;
    },
    [onShowToast, roomId, updateRoomMediaUrlInFirestore]
  );

  const handleAutoAdvanceQueue = useCallback(async () => {
    if (
      !isHostRef.current ||
      !autoPlayQueueRef.current ||
      queueItemsRef.current.length === 0 ||
      autoAdvancingRef.current
    ) {
      return;
    }
    autoAdvancingRef.current = true;
    const nextItem = queueItemsRef.current[0];
    try {
      onShowToast(`Sıradaki video otomatik başlatılıyor: ${nextItem.title}`);
      const ok = await switchToMediaUrl(
        nextItem.videoUrl,
        nextItem.title,
        nextItem.thumbnailUrl
      );
      if (ok) {
        await removeFromRoomQueueInFirestore(roomId, nextItem.id);
        if (!user) {
          setQueueItems((prev) => prev.filter((item) => item.id !== nextItem.id));
        }
      }
    } finally {
      window.setTimeout(() => {
        autoAdvancingRef.current = false;
      }, 3000);
    }
  }, [onShowToast, removeFromRoomQueueInFirestore, roomId, switchToMediaUrl, user]);

  // Local smooth playback clock when playing (especially for Dailymotion or between iframe ticks)
  useEffect(() => {
    if (!isPlaying || isScrubbing) return;
    const timer = setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 1;
        return durationSecRef.current > 0 ? Math.min(durationSecRef.current, next) : next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isPlaying, isScrubbing]);

  // Listen to YouTube & Vimeo Iframe Player postMessage events
  useEffect(() => {
    const handleWindowMessage = (event: MessageEvent) => {
      const origin = typeof event.origin === 'string' ? event.origin : '';
      const isYouTubeOrigin =
        origin.includes('youtube.com') || origin.includes('youtube-nocookie.com');
      const isVimeoOrigin = origin.includes('player.vimeo.com');

      if (!isYouTubeOrigin && !isVimeoOrigin) return;

      let payload: Record<string, any> | null = null;
      if (typeof event.data === 'string') {
        try {
          payload = JSON.parse(event.data);
        } catch {
          return;
        }
      } else if (event.data && typeof event.data === 'object') {
        payload = event.data as Record<string, any>;
      }
      if (!payload) return;

      // === YOUTUBE EVENTS ===
      if (isYouTubeOrigin) {
        if (payload.event === 'onReady') {
          registerYouTubeListening();
          if (pendingInitialSeekRef.current !== null) {
            const seekTarget = pendingInitialSeekRef.current;
            pendingInitialSeekRef.current = null;
            ignoreIframeUntilRef.current = Date.now() + 1400;
            setCurrentTime(seekTarget);
            sendYouTubeCommand('seekTo', [seekTarget, true]);
            sendYouTubeCommand('playVideo');
            if (canControlPlaybackRef.current) {
              pushPlaybackSync(true, seekTarget);
            }
            return;
          }
          if (!isHostRef.current) {
            ignoreIframeUntilRef.current = Date.now() + 1200;
            const target = currentTimeRef.current;
            if (target > 1.5) {
              sendYouTubeCommand('seekTo', [target, true]);
            }
            sendYouTubeCommand(isPlayingRef.current ? 'playVideo' : 'pauseVideo');
          }
          return;
        }

        if (payload.event === 'infoDelivery' && payload.info) {
          const info = payload.info;
          if (typeof info.duration === 'number' && info.duration > 0) {
            setDurationSec(info.duration);
          }

          const timeChanged = typeof info.currentTime === 'number';
          const stateChanged =
            info.playerState === 1 || info.playerState === 2 || info.playerState === 0;

          if (timeChanged && !isScrubbing) {
            setCurrentTime(info.currentTime);
          }

          if (info.playerState === 0) {
            setIsPlaying(false);
            handleAutoAdvanceQueue();
            return;
          }

          if (Date.now() < ignoreIframeUntilRef.current) {
            return;
          }

          if (canControlPlaybackRef.current && Date.now() - lastControlWriteAtRef.current > 700) {
            let shouldSync = false;
            let nextPlaying = isPlayingRef.current;
            let nextTime = timeChanged ? info.currentTime : currentTimeRef.current;

            if (stateChanged) {
              const derivedPlaying = info.playerState === 1;
              if (derivedPlaying !== isPlayingRef.current) {
                nextPlaying = derivedPlaying;
                setIsPlaying(derivedPlaying);
                shouldSync = true;
              }
            }

            if (timeChanged && Math.abs(info.currentTime - lastSyncedTimeRef.current) > 2.5) {
              nextTime = info.currentTime;
              shouldSync = true;
            }

            if (shouldSync) {
              pushPlaybackSync(nextPlaying, nextTime);
            }
          }
        }
        return;
      }

      // === VIMEO EVENTS ===
      if (isVimeoOrigin) {
        if (payload.event === 'ready') {
          registerVimeoListeners();
          if (pendingInitialSeekRef.current !== null) {
            const seekTarget = pendingInitialSeekRef.current;
            pendingInitialSeekRef.current = null;
            ignoreIframeUntilRef.current = Date.now() + 1400;
            setCurrentTime(seekTarget);
            sendVimeoCommand('setCurrentTime', seekTarget);
            sendVimeoCommand('play');
            if (canControlPlaybackRef.current) {
              pushPlaybackSync(true, seekTarget);
            }
            return;
          }
          if (!isHostRef.current) {
            ignoreIframeUntilRef.current = Date.now() + 1200;
            const target = currentTimeRef.current;
            if (target > 1.5) {
              sendVimeoCommand('setCurrentTime', target);
            }
            sendVimeoCommand(isPlayingRef.current ? 'play' : 'pause');
          }
          return;
        }

        if (payload.method === 'getDuration' && typeof payload.value === 'number' && payload.value > 0) {
          setDurationSec(payload.value);
          return;
        }

        if (payload.event === 'timeupdate' && payload.data) {
          const sec = typeof payload.data.seconds === 'number' ? payload.data.seconds : undefined;
          const dur = typeof payload.data.duration === 'number' ? payload.data.duration : undefined;
          if (dur && dur > 0) {
            setDurationSec(dur);
          }
          if (typeof sec === 'number' && !isScrubbing) {
            setCurrentTime(sec);
            if (
              Date.now() >= ignoreIframeUntilRef.current &&
              canControlPlaybackRef.current &&
              Date.now() - lastControlWriteAtRef.current > 900 &&
              Math.abs(sec - lastSyncedTimeRef.current) > 2.5
            ) {
              pushPlaybackSync(isPlayingRef.current, sec, undefined, dur);
            }
          }
          return;
        }

        if (payload.event === 'play' || payload.event === 'pause') {
          const derivedPlaying = payload.event === 'play';
          if (Date.now() < ignoreIframeUntilRef.current) return;
          if (derivedPlaying !== isPlayingRef.current) {
            setIsPlaying(derivedPlaying);
            if (
              canControlPlaybackRef.current &&
              Date.now() - lastControlWriteAtRef.current > 700
            ) {
              pushPlaybackSync(derivedPlaying, currentTimeRef.current);
            }
          }
          return;
        }

        if (payload.event === 'ended') {
          setIsPlaying(false);
          handleAutoAdvanceQueue();
        }
      }
    };

    window.addEventListener('message', handleWindowMessage);
    return () => window.removeEventListener('message', handleWindowMessage);
  }, [
    handleAutoAdvanceQueue,
    isScrubbing,
    pushPlaybackSync,
    registerVimeoListeners,
    registerYouTubeListening,
    sendVimeoCommand,
    sendYouTubeCommand
  ]);

  // Sync native browser fullscreen exits (e.g. ESC / Android gesture) without breaking CSS-only fullscreen on iOS Safari
  useEffect(() => {
    const handleFullscreenChange = () => {
      const docEl = document as Document & { webkitFullscreenElement?: Element | null };
      const isNativeFs = Boolean(docEl.fullscreenElement || docEl.webkitFullscreenElement);
      if (isNativeFs) {
        nativeFullscreenActiveRef.current = true;
        setIsFullscreen(true);
      } else if (nativeFullscreenActiveRef.current) {
        nativeFullscreenActiveRef.current = false;
        setIsFullscreen(false);
        try {
          const orientation = screen.orientation as ScreenOrientation & { unlock?: () => void };
          orientation?.unlock?.();
        } catch {
          // Ignore unsupported orientation unlock
        }
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Track mobile virtual keyboard height via window.visualViewport in fullscreen mode
  useEffect(() => {
    if (!isFullscreen) {
      setKeyboardOffset(0);
      return;
    }
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv) return;

    const updateKeyboardOffset = () => {
      const offset = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      setKeyboardOffset(offset);
    };

    updateKeyboardOffset();
    vv.addEventListener('resize', updateKeyboardOffset);
    vv.addEventListener('scroll', updateKeyboardOffset);
    return () => {
      vv.removeEventListener('resize', updateKeyboardOffset);
      vv.removeEventListener('scroll', updateKeyboardOffset);
    };
  }, [isFullscreen]);

  // Track portrait vs landscape viewport so fullscreen switches cleanly between 3-layer portrait cinema and 100% landscape overlays
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateViewportOrientation = () => {
      setIsPortraitViewport(window.innerHeight > window.innerWidth);
    };
    updateViewportOrientation();
    window.addEventListener('resize', updateViewportOrientation);
    window.addEventListener('orientationchange', updateViewportOrientation);
    return () => {
      window.removeEventListener('resize', updateViewportOrientation);
      window.removeEventListener('orientationchange', updateViewportOrientation);
    };
  }, []);

  const wakeFullscreenControls = useCallback(() => {
    setShowFullscreenControls(true);
    if (controlsHideTimerRef.current !== null) {
      window.clearTimeout(controlsHideTimerRef.current);
      controlsHideTimerRef.current = null;
    }

    if (
      isFullscreen &&
      !isPortraitViewport &&
      isPlaying &&
      fullscreenChatMode !== 'drawer' &&
      !isFullscreenInputFocused
    ) {
      controlsHideTimerRef.current = window.setTimeout(() => {
        setShowFullscreenControls(false);
        controlsHideTimerRef.current = null;
      }, 3500);
    }
  }, [
    isFullscreen,
    isPortraitViewport,
    isPlaying,
    fullscreenChatMode,
    isFullscreenInputFocused
  ]);

  useEffect(() => {
    if (!isFullscreen || isPortraitViewport) {
      if (controlsHideTimerRef.current !== null) {
        window.clearTimeout(controlsHideTimerRef.current);
        controlsHideTimerRef.current = null;
      }
      setShowFullscreenControls(true);
      if (!isFullscreen) {
        setIsFullscreenInputFocused(false);
      }
      return;
    }

    wakeFullscreenControls();

    return () => {
      if (controlsHideTimerRef.current !== null) {
        window.clearTimeout(controlsHideTimerRef.current);
        controlsHideTimerRef.current = null;
      }
    };
  }, [
    isFullscreen,
    isPortraitViewport,
    isPlaying,
    fullscreenChatMode,
    isFullscreenInputFocused,
    wakeFullscreenControls
  ]);

  // Auto-enter fullscreen + floating chat when rotating phone to landscape; return to portrait split when rotated back
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const landscapeQuery = window.matchMedia('(orientation: landscape)');
    const coarsePointerQuery = window.matchMedia('(pointer: coarse)');

    const isMobileViewport = () => {
      const shortSide = Math.min(window.innerWidth, window.innerHeight);
      return coarsePointerQuery.matches || shortSide <= 560;
    };

    const syncOrientationCinema = (isInitial = false) => {
      const isLandscape = landscapeQuery.matches;
      const prevLandscape = lastIsLandscapeRef.current;
      lastIsLandscapeRef.current = isLandscape;

      if (!isMobileViewport()) return;
      if (!isInitial && prevLandscape === isLandscape) return;

      if (isLandscape) {
        if (!isFullscreenRef.current) {
          autoLandscapeFullscreenRef.current = true;
          setIsFullscreen(true);
          setFullscreenChatMode('floating');
        }
      } else if (autoLandscapeFullscreenRef.current) {
        autoLandscapeFullscreenRef.current = false;
        setIsFullscreen(false);
        const docEl = document as Document & {
          webkitFullscreenElement?: Element | null;
          webkitExitFullscreen?: () => Promise<void> | void;
        };
        if (nativeFullscreenActiveRef.current) {
          nativeFullscreenActiveRef.current = false;
          try {
            if (docEl.fullscreenElement && docEl.exitFullscreen) {
              void docEl.exitFullscreen();
            } else if (docEl.webkitFullscreenElement && docEl.webkitExitFullscreen) {
              void docEl.webkitExitFullscreen();
            }
          } catch {
            // Ignore exit errors
          }
        }
      }
    };

    syncOrientationCinema(true);

    const handleMediaChange = () => syncOrientationCinema(false);
    const handleOrientationEvent = () => {
      window.setTimeout(() => syncOrientationCinema(false), 120);
    };

    if (typeof landscapeQuery.addEventListener === 'function') {
      landscapeQuery.addEventListener('change', handleMediaChange);
    } else if (typeof landscapeQuery.addListener === 'function') {
      landscapeQuery.addListener(handleMediaChange);
    }
    window.addEventListener('orientationchange', handleOrientationEvent);

    return () => {
      if (typeof landscapeQuery.removeEventListener === 'function') {
        landscapeQuery.removeEventListener('change', handleMediaChange);
      } else if (typeof landscapeQuery.removeListener === 'function') {
        landscapeQuery.removeListener(handleMediaChange);
      }
      window.removeEventListener('orientationchange', handleOrientationEvent);
    };
  }, []);

  // Track arrival times of messages so floating fullscreen bubbles gently fade after a few seconds
  useEffect(() => {
    const now = Date.now();
    for (const msg of chatMessages) {
      const msgKey = msg.clientId || msg.id;
      if (!messageSeenAtRef.current.has(msgKey)) {
        messageSeenAtRef.current.set(msgKey, hasSeededMessagesRef.current ? now : now - 8000);
      }
    }
    if (chatMessages.length > 0 && !hasSeededMessagesRef.current) {
      hasSeededMessagesRef.current = true;
    }
    setFloatingNow(now);
  }, [chatMessages]);

  useEffect(() => {
    if (!isFullscreen || fullscreenChatMode !== 'floating') return;
    const timer = window.setInterval(() => {
      setFloatingNow(Date.now());
    }, 1500);
    return () => window.clearInterval(timer);
  }, [isFullscreen, fullscreenChatMode]);

  // Subscribe to real-time room state (videoUrl, isPlaying, currentTime, settings, deletion)
  useEffect(() => {
    if (!roomId) return;
    try {
      const roomDocRef = doc(db, 'rooms', roomId);
      const unsub = onSnapshot(roomDocRef, (snap) => {
        if (!snap.exists()) {
          if (roomExistedInFirestoreRef.current && !isDeletingRoomRef.current) {
            roomExistedInFirestoreRef.current = false;
            onShowToast('Oda sahibi bu odayı sonlandırdı.');
            onBack();
          }
          return;
        }

        roomExistedInFirestoreRef.current = true;
        const data = snap.data() as Record<string, any>;
        const rawRemoteUrl: string | undefined = data.videoUrl || data.mediaUrl;
        const updatedAtMs =
          typeof data.updatedAt?.toMillis === 'function' ? data.updatedAt.toMillis() : Date.now();
        const rawTime =
          typeof data.currentTime === 'number'
            ? data.currentTime
            : typeof data.currentTimeSec === 'number'
            ? data.currentTimeSec
            : undefined;

        if (typeof data.totalDurationSec === 'number' && data.totalDurationSec > 0) {
          setDurationSec(data.totalDurationSec);
        }

        setRoomData((prev) => ({
          ...prev,
          ...data,
          ...(rawRemoteUrl ? { videoUrl: rawRemoteUrl, mediaUrl: rawRemoteUrl } : {}),
          ...(typeof rawTime === 'number' ? { currentTime: rawTime, currentTimeSec: rawTime } : {}),
          updatedAtMs
        }));

        if (rawRemoteUrl) {
          const remoteParsed = parseMediaEmbedUrl(rawRemoteUrl);
          const currentParsed = parseMediaEmbedUrl(mediaUrlRef.current);
          if (
            remoteParsed &&
            (!currentParsed ||
              remoteParsed.provider !== currentParsed.provider ||
              remoteParsed.id !== currentParsed.id)
          ) {
            setMediaUrl(remoteParsed.canonicalUrl);
          }
        }

        // Skip clobbering if an archive initialSeekSec is still waiting to be applied
        if (pendingInitialSeekRef.current !== null) return;

        // Apply playback state written by another participant (or host -> guest)
        const updatedByOther = Boolean(data.updatedBy) && data.updatedBy !== currentUserId;
        if (!canControlPlaybackRef.current || updatedByOther) {
          const remotePlaying =
            typeof data.isPlaying === 'boolean' ? data.isPlaying : isPlayingRef.current;
          const elapsedDrift =
            remotePlaying && updatedAtMs
              ? Math.min(30, Math.max(0, (Date.now() - updatedAtMs) / 1000))
              : 0;
          const targetTime =
            typeof rawTime === 'number' ? rawTime + elapsedDrift : currentTimeRef.current;

          ignoreIframeUntilRef.current = Date.now() + 1200;

          if (typeof data.isPlaying === 'boolean') {
            setIsPlaying(remotePlaying);
            commandActivePlayerPlayPause(remotePlaying);
          }

          if (
            typeof rawTime === 'number' &&
            Math.abs(currentTimeRef.current - targetTime) > 2.2
          ) {
            setCurrentTime(targetTime);
            lastSyncedTimeRef.current = targetTime;
            commandActivePlayerSeek(targetTime);
          }
        }
      },
      (err) => {
        logFirestoreWarning(err, OperationType.GET, `rooms/${roomId}`);
      });
      return () => unsub();
    } catch {
      // Offline fallback
    }
  }, [
    commandActivePlayerPlayPause,
    commandActivePlayerSeek,
    currentUserId,
    onBack,
    onShowToast,
    roomId
  ]);

  // Real-time Participant Presence (Effect 1: Join, heartbeat, and leave ONLY on room/user change)
  useEffect(() => {
    if (!roomId) return;
    hasMountedPresenceRef.current = false;
    joinRoomPresenceInFirestore(roomId, isHostRef.current, isMicOnRef.current);
    const heartbeat = setInterval(() => {
      joinRoomPresenceInFirestore(roomId, isHostRef.current, isMicOnRef.current);
    }, 25000);

    const handleBeforeUnload = () => {
      leaveRoomPresenceInFirestore(roomId);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearInterval(heartbeat);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      leaveRoomPresenceInFirestore(roomId);
    };
  }, [roomId, currentUserId, joinRoomPresenceInFirestore, leaveRoomPresenceInFirestore]);

  // Real-time Participant Presence (Effect 2: Update mic / host flag without leaving room!)
  useEffect(() => {
    if (!roomId) return;
    if (!hasMountedPresenceRef.current) {
      hasMountedPresenceRef.current = true;
      return;
    }
    joinRoomPresenceInFirestore(roomId, isHost, isMicOn);
  }, [roomId, isHost, isMicOn, joinRoomPresenceInFirestore]);

  // Subscribe to active participants subcollection
  useEffect(() => {
    if (!roomId) return;
    const participantsRef = collection(db, 'rooms', roomId, 'participants');
    const unsub = onSnapshot(
      participantsRef,
      (snapshot) => {
        const now = Date.now();
        const remoteList: Participant[] = snapshot.docs
          .map((docSnap) => {
            const data = docSnap.data();
            const lastSeenAtMs =
              typeof data.lastSeenAt?.toMillis === 'function'
                ? data.lastSeenAt.toMillis()
                : now;
            return {
              id: docSnap.id,
              name: data.name || 'İzleyici',
              avatar: data.avatar || '',
              isHost: Boolean(data.isHost) || data.id === roomData.hostId,
              isSpeaking: Boolean(data.isSpeaking),
              lastSeenAtMs
            };
          })
          .filter((p) => now - (p.lastSeenAtMs || now) < 120000);

        const hasSelf = remoteList.some((p) => p.id === currentUserId);
        const merged = hasSelf
          ? remoteList
          : [
              {
                id: currentUserId,
                name: userProfile.name,
                avatar: userProfile.avatar,
                isHost,
                isSpeaking: isMicOn,
                lastSeenAtMs: now
              },
              ...remoteList
            ];

        merged.sort((a, b) => Number(Boolean(b.isHost)) - Number(Boolean(a.isHost)));
        setParticipants(merged);
      },
      () => {
        setParticipants([
          {
            id: currentUserId,
            name: userProfile.name,
            avatar: userProfile.avatar,
            isHost,
            isSpeaking: isMicOn
          }
        ]);
      }
    );
    return () => unsub();
  }, [
    roomId,
    currentUserId,
    userProfile.name,
    userProfile.avatar,
    isHost,
    isMicOn,
    roomData.hostId
  ]);

  // Subscribe to real-time room reactions subcollection
  useEffect(() => {
    if (!roomId) return;
    try {
      const reactionsRef = collection(db, 'rooms', roomId, 'reactions');
      const q = query(reactionsRef, orderBy('createdAt', 'asc'));
      const unsub = onSnapshot(
        q,
        (snapshot) => {
          snapshot.docs.forEach((docSnap) => {
            if (seenReactionIdsRef.current.has(docSnap.id)) return;
            seenReactionIdsRef.current.add(docSnap.id);
            reactionsCountRef.current += 1;

            const data = docSnap.data();
            const createdAtMs =
              typeof data.createdAtMs === 'number'
                ? data.createdAtMs
                : typeof data.createdAt?.toMillis === 'function'
                ? data.createdAt.toMillis()
                : Date.now();

            // Animate reactions sent after joining (skip self because we already spawned locally)
            if (
              createdAtMs >= joinedAtRef.current - 2500 &&
              data.userId !== currentUserId &&
              typeof data.emoji === 'string' &&
              data.emoji
            ) {
              spawnFloatingEmoji(data.emoji);
            }
          });
        },
        () => {
          // Offline / permission fallback
        }
      );
      return () => unsub();
    } catch {
      // Ignore
    }
  }, [roomId, currentUserId, spawnFloatingEmoji]);

  // Auto scroll chat whenever new messages arrive or chat tab / fullscreen chat is opened
  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      if (
        isFullscreen &&
        (fullscreenChatMode === 'drawer' ||
          (isPortraitViewport && fullscreenChatMode === 'floating')) &&
        fullscreenChatBottomRef.current
      ) {
        fullscreenChatBottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }
      if (activeTab === 'chat') {
        if (chatBottomRef.current) {
          chatBottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
        } else if (chatScrollRef.current) {
          chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
        }
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [chatMessages, activeTab, isFullscreen, fullscreenChatMode, isPortraitViewport]);

  // Reset room messages from localStorage when switching rooms
  useEffect(() => {
    hasSeededMessagesRef.current = false;
    setChatMessages(readRoomMessagesFromStorage(roomId));
  }, [roomId]);

  // Firestore real-time messages listener (safe clientId/createdAtMs merge without dropping optimistic or local messages)
  useEffect(() => {
    if (!roomId) return;
    try {
      const messagesRef = collection(db, 'rooms', roomId, 'messages');
      const q = query(messagesRef, limit(300));
      const unsub = onSnapshot(
        q,
        (snapshot) => {
          const remoteMsgs: ChatMessage[] = snapshot.docs.map((docSnap) => {
            const data = docSnap.data();
            const createdAtMs =
              typeof data.createdAtMs === 'number' && Number.isFinite(data.createdAtMs)
                ? data.createdAtMs
                : typeof data.createdAt?.toMillis === 'function'
                ? data.createdAt.toMillis()
                : Date.now();
            let createdAtLabel = '';
            if (typeof data.createdAt?.toDate === 'function') {
              const d: Date = data.createdAt.toDate();
              createdAtLabel = d.toLocaleTimeString('tr-TR', {
                hour: '2-digit',
                minute: '2-digit'
              });
            } else if (createdAtMs) {
              createdAtLabel = new Date(createdAtMs).toLocaleTimeString('tr-TR', {
                hour: '2-digit',
                minute: '2-digit'
              });
            }
            return {
              id: docSnap.id,
              ...(typeof data.clientId === 'string' && data.clientId
                ? { clientId: data.clientId }
                : {}),
              createdAtMs,
              pending: false,
              userId: data.userId || 'anon',
              userName: data.userName || 'İzleyici',
              userRole: data.userRole || 'Üye',
              timecode: data.timecode || '00:00',
              createdAtLabel: createdAtLabel || data.timecode || 'Şimdi',
              text: data.text || '',
              isPinned: Boolean(data.isPinned),
              isSystem: Boolean(data.isSystem)
            };
          });

          const remoteIds = new Set(remoteMsgs.map((m) => m.id));
          const remoteClientIds = new Set(
            remoteMsgs.map((m) => m.clientId).filter((cid): cid is string => Boolean(cid))
          );

          // Prune already-synced optimistic messages from localStorage while keeping unconfirmed/local/guest ones
          const storedLocal = readRoomMessagesFromStorage(roomId);
          const remainingLocal = storedLocal.filter(
            (m) => !remoteIds.has(m.id) && (!m.clientId || !remoteClientIds.has(m.clientId))
          );
          if (remainingLocal.length !== storedLocal.length) {
            writeRoomMessagesToStorage(roomId, remainingLocal);
          }

          setChatMessages((prev) => {
            const localOrPendingPrev = prev.filter(
              (m) => m.pending || m.id.startsWith('msg-')
            );
            return mergeAndSortMessages(remoteMsgs, [...remainingLocal, ...localOrPendingPrev]);
          });
        },
        (err) => {
          logFirestoreWarning(err, OperationType.LIST, `rooms/${roomId}/messages`);
          setChatMessages((prev) =>
            mergeAndSortMessages(prev, readRoomMessagesFromStorage(roomId))
          );
        }
      );
      return () => unsub();
    } catch (err) {
      logFirestoreWarning(err, OperationType.LIST, `rooms/${roomId}/messages`);
      setChatMessages((prev) =>
        mergeAndSortMessages(prev, readRoomMessagesFromStorage(roomId))
      );
    }
  }, [roomId, user]);

  // Firestore real-time playlist queue listener
  useEffect(() => {
    if (!roomId) return;
    try {
      const queueRef = collection(db, 'rooms', roomId, 'queue');
      const q = query(queueRef, orderBy('createdAt', 'asc'));
      const unsub = onSnapshot(
        q,
        (snapshot) => {
          if (!snapshot.empty) {
            const remoteQueue: QueueItem[] = snapshot.docs.map((docSnap) => {
              const data = docSnap.data();
              const createdAtMs =
                typeof data.createdAt?.toMillis === 'function'
                  ? data.createdAt.toMillis()
                  : Date.now();
              return {
                id: docSnap.id,
                title: data.title || 'Sıradaki Video',
                videoUrl: data.videoUrl || DEFAULT_YOUTUBE_URL,
                thumbnailUrl: data.thumbnailUrl || DEFAULT_YOUTUBE_THUMBNAIL,
                providerLabel: data.providerLabel || 'YouTube Embed',
                duration: data.duration || '',
                addedBy: data.addedBy || 'Katılımcı',
                addedByUserId: data.addedByUserId || 'anon',
                createdAtMs
              };
            });
            writeRoomQueueToStorage(roomId, remoteQueue);
            setQueueItems(remoteQueue);
          } else {
            const localQueue = readRoomQueueFromStorage(roomId);
            setQueueItems(user ? [] : localQueue);
          }
        },
        () => {
          setQueueItems(readRoomQueueFromStorage(roomId));
        }
      );
      return () => unsub();
    } catch {
      // Offline fallback
    }
  }, [roomId, user]);

  const handleTogglePlay = async () => {
    if (!canControlPlayback) {
      onShowToast('Oynatma kontrolü yalnızca oda sahibindedir.');
      return;
    }
    const nextPlaying = !isPlaying;
    playSfx(nextPlaying ? 'toggleOn' : 'toggleOff');
    ignoreIframeUntilRef.current = Date.now() + 900;
    setIsPlaying(nextPlaying);
    commandActivePlayerPlayPause(nextPlaying);
    await pushPlaybackSync(nextPlaying, currentTimeRef.current);
  };

  const handleSeekTo = async (targetSec: number) => {
    if (!canControlPlayback) return;
    const clamped = Math.max(0, Math.min(durationSecRef.current || 600, targetSec));
    ignoreIframeUntilRef.current = Date.now() + 1000;
    setCurrentTime(clamped);
    commandActivePlayerSeek(clamped);
    await pushPlaybackSync(isPlayingRef.current, clamped);
  };

  const handleJumpToTimecode = async (timecode: string) => {
    const sec = parseTimecodeToSeconds(timecode);
    const clamped = Math.max(0, Math.min(durationSecRef.current || Math.max(600, sec), sec));
    ignoreIframeUntilRef.current = Date.now() + 1000;
    setCurrentTime(clamped);
    commandActivePlayerSeek(clamped);
    if (canControlPlayback) {
      await pushPlaybackSync(isPlayingRef.current, clamped);
      onShowToast(`Oynatma ${formatSeconds(clamped)} anına senkronize edildi.`);
    } else {
      onShowToast(`${formatSeconds(clamped)} sahnesine atlandı.`);
    }
  };

  const handleGuestResync = () => {
    const remoteTime = roomData.currentTime ?? roomData.currentTimeSec ?? currentTime;
    const remotePlaying = roomData.isPlaying ?? true;
    const drift =
      remotePlaying && roomData.updatedAtMs
        ? Math.min(30, Math.max(0, (Date.now() - roomData.updatedAtMs) / 1000))
        : 0;
    const target = remoteTime + drift;
    ignoreIframeUntilRef.current = Date.now() + 1200;
    setCurrentTime(target);
    setIsPlaying(remotePlaying);
    commandActivePlayerSeek(target);
    commandActivePlayerPlayPause(remotePlaying);
    onShowToast(`Host zamanıyla (${formatSeconds(target)}) senkronize edildi!`);
  };

  const handleQuickUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await switchToMediaUrl(quickUrlInput);
    if (ok) {
      setQuickUrlInput('');
    }
  };

  const handleApplyNewMediaUrl = async () => {
    const titleArg = customTitleInput.trim() || undefined;
    const ok = await switchToMediaUrl(customUrlInput, titleArg);
    if (ok) {
      setShowUrlModal(false);
    }
  };

  const handleOpenSettingsModal = () => {
    if (!isHost) {
      onShowToast('Oda ayarlarını yalnızca oda sahibi düzenleyebilir.');
      return;
    }
    setSettingsTitle(roomData.title || '');
    setSettingsCategory(
      ROOM_CATEGORY_OPTIONS.includes(roomData.category) ? roomData.category : 'Animasyon'
    );
    setSettingsIsPrivate(Boolean(roomData.isPrivate));
    setSettingsIsVoiceEnabled(roomData.isVoiceEnabled ?? roomData.hasVoice ?? true);
    setSettingsIsHostOnlyControl(roomData.isHostOnlyControl !== false);
    setSettingsAutoPlayQueue(autoPlayQueue);
    setShowSettingsModal(true);
  };

  const handleSaveRoomSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isHost || isSavingSettings) return;
    const trimmedTitle = settingsTitle.trim() || roomData.title || 'WatchWith Odası';
    setIsSavingSettings(true);
    try {
      await updateRoomSettingsInFirestore(roomId, {
        title: trimmedTitle,
        category: settingsCategory,
        isPrivate: settingsIsPrivate,
        isVoiceEnabled: settingsIsVoiceEnabled,
        isHostOnlyControl: settingsIsHostOnlyControl
      });
      setRoomData((prev) => ({
        ...prev,
        title: trimmedTitle,
        category: settingsCategory,
        isPrivate: settingsIsPrivate,
        isVoiceEnabled: settingsIsVoiceEnabled,
        hasVoice: settingsIsVoiceEnabled,
        isHostOnlyControl: settingsIsHostOnlyControl
      }));
      setAutoPlayQueue(settingsAutoPlayQueue);
      setShowSettingsModal(false);
      onShowToast('Oda ayarları güncellendi ve katılımcılara yansıtıldı!');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleCreateSessionArchive = async () => {
    if (isSavingArchive) return;
    setIsSavingArchive(true);
    try {
      const archiveId = `session-${roomId}-${Date.now()}`;
      const nonSystemMessages = chatMessages.filter((m) => !m.isSystem);
      const durMin = Math.max(1, Math.round(Math.max(currentTime, durationSec, 60) / 60));
      const hours = Math.floor(durMin / 60);
      const mins = durMin % 60;
      const durationText =
        hours > 0 ? `${hours}s ${mins}dk Oturum` : `${durMin}dk İzlenen Oturum`;
      const completionPercent =
        durationSec > 0
          ? Math.min(100, Math.max(5, Math.round((currentTime / durationSec) * 100)))
          : 50;

      const dateLabel = new Date().toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'long'
      });

      // Compute peak timecode from chat density or current playback
      const timecodeCounts = new Map<string, number>();
      nonSystemMessages.forEach((m) => {
        if (m.timecode) {
          timecodeCounts.set(m.timecode, (timecodeCounts.get(m.timecode) || 0) + 1);
        }
      });
      let peakTimecode = formatSeconds(currentTime);
      let peakCount = 0;
      timecodeCounts.forEach((count, tc) => {
        if (count > peakCount) {
          peakCount = count;
          peakTimecode = tc;
        }
      });

      // Compute top speaker from messages
      const speakerCounts = new Map<string, { name: string; count: number; avatar: string }>();
      nonSystemMessages.forEach((m) => {
        const existing = speakerCounts.get(m.userId);
        const participantAvatar =
          participants.find((p) => p.id === m.userId)?.avatar || '';
        if (existing) {
          existing.count += 1;
        } else {
          speakerCounts.set(m.userId, {
            name: m.userName,
            count: 1,
            avatar: participantAvatar
          });
        }
      });
      const sortedSpeakers = Array.from(speakerCounts.values()).sort(
        (a, b) => b.count - a.count
      );
      const topSpeaker = sortedSpeakers[0];
      const hostParticipant = participants.find((p) => p.isHost) || participants[0];

      const leaders: SessionArchive['leaders'] = [
        {
          name: topSpeaker ? topSpeaker.name : userProfile.name,
          avatar: topSpeaker ? topSpeaker.avatar : userProfile.avatar,
          title: 'En Çok Konuşan',
          stat: `${topSpeaker ? topSpeaker.count : nonSystemMessages.length} Mesaj`,
          borderTopColor: 'bg-[#62f9ee]',
          badgeEmoji: '💬',
          badgeBg: 'bg-[#62f9ee]'
        },
        {
          name: hostParticipant?.name || roomData.hostName || userProfile.name,
          avatar: hostParticipant?.avatar || roomData.hostAvatar || '',
          title: 'Oda Yöneticisi',
          stat: `${participants.length} Katılımcı`,
          borderTopColor: 'bg-[#7701d0]',
          badgeEmoji: '👑',
          badgeBg: 'bg-[#7701d0]'
        }
      ];

      const reactionsTotal = reactionsCountRef.current;
      const participantAvatars = participants.slice(0, 4).map((p, idx) => {
        const style = PARTICIPANT_BADGE_STYLES[idx % PARTICIPANT_BADGE_STYLES.length];
        return {
          initial: (p.name || 'W').trim().charAt(0).toUpperCase(),
          bg: style.bg,
          text: style.text
        };
      });

      const archive: SessionArchive = {
        id: archiveId,
        roomId,
        createdAtMs: Date.now(),
        title: roomData.title || 'WatchWith Oturumu',
        directorAndGenre: `${roomData.category || 'Sinema'} • ${activeEmbed.providerLabel}`,
        durationText,
        dateText: `Oturum Arşivi • ${dateLabel}`,
        completionPercent,
        coverImage:
          roomData.coverImage || activeEmbed.thumbnailUrl || DEFAULT_YOUTUBE_THUMBNAIL,
        isHostManaged: isHost,
        syncSource: roomData.tag || activeEmbed.providerLabel,
        badgeFormat: 'Canlı Senkron',
        stats: {
          durationMinutes: durMin,
          participantsCount: Math.max(1, participants.length),
          participantAvatars:
            participantAvatars.length > 0
              ? participantAvatars
              : [{ initial: 'E', bg: 'bg-[#62f9ee]', text: 'text-[#003734]' }],
          syncScorePercent: 99,
          avgLatency: roomData.syncLatency || '<30ms',
          totalInteractions: nonSystemMessages.length + reactionsTotal,
          messagesCount: nonSystemMessages.length,
          reactionsCount: reactionsTotal,
          peakTimecode,
          peakReactions: Math.max(1, reactionsTotal, peakCount)
        },
        leaders,
        messages: chatMessages
      };

      await saveSessionArchive(archive);
      onShowToast('Oturum özeti oluşturuldu ve arşive kaydedildi!');
      onOpenSessionArchive(archive.id);
    } finally {
      setIsSavingArchive(false);
    }
  };

  const handleCopyInvite = async () => {
    const roomPin = roomData.pin || '7X9A24';
    const inviteUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/?room=${encodeURIComponent(roomId)}`
        : `https://watchwith.app/?room=${encodeURIComponent(roomId)}`;
    const shareText = `Oda Kodu: ${roomPin} | ${inviteUrl}`;
    await copyTextToClipboard(shareText);
    onShowToast(`Oda kodu (${roomPin}) ve davet bağlantısı kopyalandı!`);
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const textVal = inputText.trim();
    if (!textVal) return;

    playSfx('send');
    const createdAtMs = Date.now();
    const clientId = generateClientMessageId();
    const timeStr = formatSeconds(currentTime);
    const nowLabel = new Date(createdAtMs).toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit'
    });
    const roleLabel: 'HOST' | 'Üye' = isHost ? 'HOST' : 'Üye';

    const optimisticMsg: ChatMessage = {
      id: `msg-${clientId}`,
      clientId,
      createdAtMs,
      pending: Boolean(user),
      userId: currentUserId,
      userName: userProfile.name,
      userRole: roleLabel,
      timecode: timeStr,
      createdAtLabel: nowLabel,
      text: textVal,
      isPinned: false,
      isSystem: false
    };

    // Ensure fresh visibility in floating bubbles & clear input immediately
    hasSeededMessagesRef.current = true;
    messageSeenAtRef.current.set(clientId, createdAtMs);
    setFloatingNow(createdAtMs);
    setInputText('');
    setShowEmojiPicker(false);

    // Immediately append optimistically to shared chatMessages state & localStorage
    setChatMessages((prev) => mergeAndSortMessages([optimisticMsg], prev));
    const existingLocal = readRoomMessagesFromStorage(roomId);
    writeRoomMessagesToStorage(roomId, mergeAndSortMessages([optimisticMsg], existingLocal));

    if (!user) {
      return;
    }

    try {
      const remoteDocId = await sendChatMessageInFirestore(roomId, {
        text: textVal,
        timecode: timeStr,
        userRole: roleLabel,
        clientId,
        createdAtMs
      });

      if (remoteDocId) {
        const confirmedMsg: ChatMessage = {
          ...optimisticMsg,
          id: remoteDocId,
          pending: false
        };
        setChatMessages((prev) => mergeAndSortMessages([confirmedMsg], prev));
        const prunedLocal = readRoomMessagesFromStorage(roomId).filter(
          (m) => m.clientId !== clientId && m.id !== optimisticMsg.id
        );
        writeRoomMessagesToStorage(roomId, prunedLocal);
      }
    } catch (err) {
      // Keep the message in state and localStorage so it never disappears on network/Firestore failure
      console.warn('Could not sync message to Firestore, preserved locally:', err);
      const preservedLocalMsg: ChatMessage = { ...optimisticMsg, pending: false };
      setChatMessages((prev) => mergeAndSortMessages([preservedLocalMsg], prev));
      const stored = readRoomMessagesFromStorage(roomId);
      writeRoomMessagesToStorage(roomId, mergeAndSortMessages([preservedLocalMsg], stored));
    }
  };

  const handleTogglePinMessage = async (msg: ChatMessage) => {
    if (!isHost) {
      onShowToast('Yalnızca oda sahibi mesaj sabitleyebilir.');
      return;
    }
    const nextPinned = !msg.isPinned;
    if (!user || msg.id.startsWith('msg-')) {
      setChatMessages((prev) => {
        const updated = prev.map((m) =>
          m.id === msg.id ? { ...m, isPinned: nextPinned } : m
        );
        writeRoomMessagesToStorage(
          roomId,
          updated.filter((m) => m.id.startsWith('msg-'))
        );
        return updated;
      });
      onShowToast(nextPinned ? 'Mesaj sohbete sabitlendi.' : 'Sabitleme kaldırıldı.');
      return;
    }

    await togglePinChatMessageInFirestore(roomId, msg.id, nextPinned);
    onShowToast(nextPinned ? 'Mesaj sohbete sabitlendi.' : 'Sabitleme kaldırıldı.');
  };

  const handleDeleteMessage = async (msg: ChatMessage) => {
    const canDelete = isHost || msg.userId === currentUserId;
    if (!canDelete) return;

    const isSameMessage = (m: ChatMessage) =>
      m.id === msg.id || (Boolean(msg.clientId) && m.clientId === msg.clientId);

    if (!user || msg.id.startsWith('msg-')) {
      setChatMessages((prev) => prev.filter((m) => !isSameMessage(m)));
      writeRoomMessagesToStorage(
        roomId,
        readRoomMessagesFromStorage(roomId).filter((m) => !isSameMessage(m))
      );
      onShowToast('Mesaj silindi.');
      return;
    }

    setChatMessages((prev) => prev.filter((m) => !isSameMessage(m)));
    writeRoomMessagesToStorage(
      roomId,
      readRoomMessagesFromStorage(roomId).filter((m) => !isSameMessage(m))
    );
    await deleteChatMessageInFirestore(roomId, msg.id);
    onShowToast('Mesaj silindi.');
  };

  const handleAddToQueue = async (
    rawUrl: string,
    presetTitle?: string,
    presetDuration?: string
  ) => {
    const parsed = parseMediaEmbedUrl(rawUrl);
    if (!parsed) {
      onShowToast('Lütfen geçerli bir YouTube, Vimeo veya Dailymotion linki girin.');
      return;
    }
    setIsAddingToQueue(true);
    try {
      const meta = !presetTitle || !parsed.thumbnailUrl
        ? await fetchMediaMetadata(parsed.canonicalUrl)
        : null;
      const finalTitle =
        presetTitle || meta?.title || `${parsed.providerLabel} (${parsed.id})`;
      const finalThumb =
        meta?.thumbnailUrl || parsed.thumbnailUrl || DEFAULT_YOUTUBE_THUMBNAIL;
      const added = await addToRoomQueueInFirestore(roomId, {
        title: finalTitle,
        videoUrl: parsed.canonicalUrl,
        thumbnailUrl: finalThumb,
        providerLabel: parsed.providerLabel,
        duration:
          presetDuration ||
          (meta?.durationSec ? formatSeconds(meta.durationSec) : undefined)
      });
      if (!user) {
        setQueueItems((prev) => [...prev, added]);
      }
      setQueueUrlInput('');
      onShowToast(`"${finalTitle}" sıraya eklendi!`);
    } finally {
      setIsAddingToQueue(false);
    }
  };

  const handleQueueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!queueUrlInput.trim() || isAddingToQueue) return;
    await handleAddToQueue(queueUrlInput);
  };

  const handlePlayNextFromQueue = async () => {
    if (!isHost) {
      onShowToast('Yalnızca oda sahibi (Host) sıradaki videoya geçebilir.');
      return;
    }
    if (queueItems.length === 0) return;
    const nextItem = queueItems[0];
    const ok = await switchToMediaUrl(
      nextItem.videoUrl,
      nextItem.title,
      nextItem.thumbnailUrl
    );
    if (ok) {
      await removeFromRoomQueueInFirestore(roomId, nextItem.id);
      if (!user) {
        setQueueItems((prev) => prev.filter((item) => item.id !== nextItem.id));
      }
    }
  };

  const handlePlaySpecificQueueItem = async (item: QueueItem) => {
    if (!isHost) {
      onShowToast('Yalnızca oda sahibi (Host) videoyu başlatabilir.');
      return;
    }
    const ok = await switchToMediaUrl(item.videoUrl, item.title, item.thumbnailUrl);
    if (ok) {
      await removeFromRoomQueueInFirestore(roomId, item.id);
      if (!user) {
        setQueueItems((prev) => prev.filter((q) => q.id !== item.id));
      }
    }
  };

  const handleRemoveQueueItem = async (item: QueueItem) => {
    if (!isHost && item.addedByUserId !== currentUserId) {
      onShowToast('Yalnızca kendi eklediğiniz videoları veya Host sırayı düzenleyebilir.');
      return;
    }
    await removeFromRoomQueueInFirestore(roomId, item.id);
    if (!user) {
      setQueueItems((prev) => prev.filter((q) => q.id !== item.id));
    }
    onShowToast('Video izleme sırasından kaldırıldı.');
  };

  const toggleFullscreen = async () => {
    const el = videoContainerRef.current as
      | (HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void })
      | null;
    const docEl = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const orientation =
      typeof screen !== 'undefined'
        ? (screen.orientation as ScreenOrientation & {
            lock?: (orientation: string) => Promise<void>;
            unlock?: () => void;
          })
        : undefined;

    if (!isFullscreen) {
      playSfx('toggleOn');
      // Manual fullscreen toggle clears auto-landscape flag
      autoLandscapeFullscreenRef.current = false;
      // Immediately activate CSS fullscreen (works reliably on iOS Safari & embedded mobile webviews)
      setIsFullscreen(true);

      // Best-effort native Fullscreen API + landscape lock when supported
      try {
        if (el?.requestFullscreen) {
          await el.requestFullscreen();
        } else if (el?.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
        }
        nativeFullscreenActiveRef.current = Boolean(
          docEl.fullscreenElement || docEl.webkitFullscreenElement
        );
      } catch {
        nativeFullscreenActiveRef.current = false;
        // Fallback silently to CSS cinema fullscreen mode
      }

      try {
        if (typeof window !== 'undefined' && window.innerWidth < 1024 && orientation?.lock) {
          await orientation.lock('landscape');
        }
      } catch {
        // Orientation lock is optional and unsupported on many browsers
      }

      onShowToast('Tam ekran modu açıldı');
    } else {
      playSfx('toggleOff');
      autoLandscapeFullscreenRef.current = false;
      setIsFullscreen(false);
      nativeFullscreenActiveRef.current = false;

      try {
        if (docEl.fullscreenElement && docEl.exitFullscreen) {
          await docEl.exitFullscreen();
        } else if (docEl.webkitFullscreenElement && docEl.webkitExitFullscreen) {
          await docEl.webkitExitFullscreen();
        }
      } catch {
        // Ignore exit errors
      }

      try {
        orientation?.unlock?.();
      } catch {
        // Ignore unlock errors
      }

      onShowToast('Tam ekrandan çıkıldı');
    }
  };

  const handleCycleFullscreenChatMode = () => {
    setFullscreenChatMode((prev) =>
      prev === 'floating' ? 'drawer' : prev === 'drawer' ? 'hidden' : 'floating'
    );
  };

  const handleBackClick = async () => {
    const docEl = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    setIsFullscreen(false);
    nativeFullscreenActiveRef.current = false;
    try {
      if (docEl.fullscreenElement && docEl.exitFullscreen) {
        await docEl.exitFullscreen();
      } else if (docEl.webkitFullscreenElement && docEl.webkitExitFullscreen) {
        await docEl.webkitExitFullscreen();
      }
    } catch {
      // Ignore
    }
    try {
      const orientation = screen.orientation as ScreenOrientation & { unlock?: () => void };
      orientation?.unlock?.();
    } catch {
      // Ignore
    }
    await leaveRoomPresenceInFirestore(roomId);
    onBack();
  };

  const handleConfirmDeleteRoom = async () => {
    if (!isHost || isDeletingRoom) return;
    playSfx('delete');
    setIsDeletingRoom(true);
    isDeletingRoomRef.current = true;
    try {
      await leaveRoomPresenceInFirestore(roomId);
      await deleteRoomFromFirestore(roomId);
      setShowDeleteConfirmModal(false);
      onShowToast('Oda kalıcı olarak silindi.');
      onBack();
    } finally {
      setIsDeletingRoom(false);
    }
  };

  const pinnedMessage = [...chatMessages].reverse().find((m) => m.isPinned && !m.isSystem);
  const voiceEnabled = roomData.isVoiceEnabled ?? roomData.hasVoice ?? true;
  const detectedImdb = getImdbMetaForMediaUrl(mediaUrl);
  const activeImdb =
    detectedImdb ||
    (typeof roomData.imdbRating === 'number' && roomData.imdbId
      ? {
          imdbId: roomData.imdbId,
          imdbRating: roomData.imdbRating,
          imdbUrl: getImdbUrl(roomData.imdbId)
        }
      : null);

  return (
    <div className="flex flex-col w-full pt-[calc(4rem+env(safe-area-inset-top))] h-[100dvh] overflow-hidden max-w-7xl mx-auto bg-[#0d0e12] selection:bg-[#62f9ee] selection:text-[#00716b]">
      {/* SLIM SINGLE-LINE ROOM INFO BAR */}
      {!isFullscreen && (
        <div className="relative z-30 shrink-0 px-1.5 sm:px-3 py-1 bg-[#14151a] border-b border-[#343439]/50 flex items-center justify-between gap-1 sm:gap-2">
          {/* Left: Back, CANLI (count), IMDb X.X, Title, PIN */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 overflow-hidden">
            <button
              onClick={handleBackClick}
              aria-label="Odadan Çık"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center active:scale-95 transition-transform cursor-pointer shrink-0 -ml-1"
              type="button"
            >
              <span className="w-8 h-8 rounded-full bg-[#292a2e] flex items-center justify-center text-white hover:text-[#62f9ee] hover:bg-[#343439] transition-colors">
                <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              </span>
            </button>

            <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full bg-[#62f9ee]/20 text-[#62f9ee] text-[10px] font-bold shadow-[0_0_8px_rgba(98,249,238,0.2)] shrink-0 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-[#62f9ee] animate-ping"></span>
              <span>CANLI ({participants.length})</span>
            </span>

            {activeImdb && (
              <a
                href={activeImdb.imdbUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#f5c518] hover:bg-[#ffd53d] text-[#121317] font-timecode text-[10px] font-extrabold shrink-0 whitespace-nowrap transition-transform active:scale-95 shadow-sm"
                title="IMDb sayfasında görüntüle"
              >
                <span>IMDb</span>
                <span>{activeImdb.imdbRating.toFixed(1)}</span>
              </a>
            )}

            <h2 className="font-headline-sm text-xs sm:text-sm font-bold text-white truncate min-w-0 flex-1">
              {roomData.title || 'YouTube Watch Party'}
            </h2>

            {roomData.isPrivate && (
              <span
                className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#7701d0]/30 text-[#dcb8ff] text-[9px] font-bold shrink-0"
                title="Gizli Oda"
              >
                <span className="material-symbols-outlined text-[11px]">lock</span>
                <span className="hidden lg:inline">Gizli</span>
              </span>
            )}

            <span
              className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#292a2e] border border-[#343439]/70 font-timecode text-[10px] text-[#3cdcd1] shrink-0"
              title="Oda PIN Kodu"
            >
              PIN: {roomData.pin || '7X9A24'}
            </span>
          </div>

          {/* Right Controls: Mobile shows Invite + Overflow Menu + Fullscreen (always visible); sm+ shows full toolbar */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={handleCopyInvite}
              className="min-w-[40px] min-h-[40px] sm:w-auto sm:px-2.5 rounded-full sm:bg-[#7701d0]/30 sm:border sm:border-[#dcb8ff]/35 text-[#dcb8ff] sm:hover:bg-[#7701d0]/50 hover:text-white active:scale-95 transition-all text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer shrink-0"
              title={`Oda kodunu (${roomData.pin || '7X9A24'}) ve davet bağlantısını kopyala`}
              aria-label="Davet Kopyala"
            >
              <span className="w-8 h-8 sm:w-auto sm:h-auto rounded-full bg-[#7701d0]/30 border border-[#dcb8ff]/35 sm:bg-transparent sm:border-0 flex items-center justify-center">
                <span className="material-symbols-outlined text-[15px]">person_add</span>
              </span>
              <span className="hidden md:inline">Davet</span>
            </button>

            {/* Desktop / Tablet inline action buttons */}
            <button
              type="button"
              disabled={isSavingArchive}
              onClick={handleCreateSessionArchive}
              className="hidden sm:flex min-w-[40px] min-h-[40px] sm:w-auto sm:px-2.5 rounded-full sm:bg-[#62f9ee]/15 sm:border sm:border-[#62f9ee]/35 text-[#62f9ee] sm:hover:bg-[#62f9ee]/25 active:scale-95 transition-all text-[11px] font-bold items-center justify-center gap-1 cursor-pointer shrink-0 disabled:opacity-50"
              title="Oturum özetini oluştur ve arşive kaydet"
              aria-label="Oturum Özeti"
            >
              <span className="material-symbols-outlined text-[15px]">analytics</span>
              <span className="hidden xl:inline">Oturum Özeti</span>
            </button>

            {isHost && (
              <>
                <button
                  type="button"
                  onClick={() => setShowQuickUrlBar((prev) => !prev)}
                  className={`hidden sm:flex min-w-[40px] min-h-[40px] sm:w-auto sm:px-2.5 rounded-full items-center justify-center gap-1 active:scale-95 transition-all text-[11px] font-bold cursor-pointer shrink-0 border ${
                    showQuickUrlBar
                      ? 'bg-[#62f9ee] text-[#003734] border-[#62f9ee]'
                      : 'bg-[#292a2e] text-[#62f9ee] border-[#343439]/70 hover:bg-[#343439]'
                  }`}
                  title="Hızlı video linki değiştirme çubuğunu aç/kapa"
                  aria-label="Video"
                >
                  <span className="material-symbols-outlined text-[16px]">smart_display</span>
                  <span>Video</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenSettingsModal}
                  className="hidden sm:flex min-w-[40px] min-h-[40px] rounded-full items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0"
                  title="Oda Ayarları"
                  aria-label="Oda Ayarları"
                >
                  <span className="w-8 h-8 rounded-full flex items-center justify-center bg-[#292a2e] text-[#e3e2e8] hover:text-[#dcb8ff] hover:bg-[#343439]">
                    <span className="material-symbols-outlined text-[16px]">tune</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowDeleteConfirmModal(true)}
                  className="hidden sm:flex min-w-[40px] min-h-[40px] rounded-full items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0"
                  title="Odayı Sil"
                  aria-label="Odayı Sil"
                >
                  <span className="w-8 h-8 rounded-full flex items-center justify-center bg-red-500/15 border border-red-500/35 text-[#ffb4ab] hover:bg-red-500/25 hover:text-white">
                    <span className="material-symbols-outlined text-[16px]">delete</span>
                  </span>
                </button>
              </>
            )}

            {/* Mobile-only Room / Host Overflow Menu Button (⋯) */}
            <div className="relative sm:hidden">
              <button
                type="button"
                aria-label="Oda Menüsü"
                aria-expanded={showMobileRoomMenu}
                onClick={() => setShowMobileRoomMenu((prev) => !prev)}
                className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0"
                title="Oda Seçenekleri"
              >
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center border transition-colors ${
                    showMobileRoomMenu
                      ? 'bg-[#62f9ee]/20 text-[#62f9ee] border-[#62f9ee]/50'
                      : 'bg-[#292a2e] text-[#e3e2e8] border-[#343439]/60'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">more_horiz</span>
                </span>
              </button>

              {showMobileRoomMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowMobileRoomMenu(false)}
                  />
                  <div className="absolute right-0 top-full mt-1.5 z-50 w-56 rounded-2xl bg-[#1a1b20]/98 backdrop-blur-xl border border-[#343439] shadow-2xl p-1.5 flex flex-col gap-1">
                    {isHost && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowMobileRoomMenu(false);
                          setShowQuickUrlBar((prev) => !prev);
                        }}
                        className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-2.5 text-left text-xs font-semibold text-[#62f9ee] hover:bg-[#292a2e] active:scale-95 transition-all cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[18px]">smart_display</span>
                        <span>{showQuickUrlBar ? 'Video Çubuğunu Gizle' : 'Video Değiştir'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isSavingArchive}
                      onClick={() => {
                        setShowMobileRoomMenu(false);
                        handleCreateSessionArchive();
                      }}
                      className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-2.5 text-left text-xs font-semibold text-[#e3e2e8] hover:bg-[#292a2e] active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <span className="material-symbols-outlined text-[18px] text-[#62f9ee]">
                        analytics
                      </span>
                      <span>Oturum Özeti</span>
                    </button>

                    {isHost && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setShowMobileRoomMenu(false);
                            handleOpenSettingsModal();
                          }}
                          className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-2.5 text-left text-xs font-semibold text-[#e3e2e8] hover:bg-[#292a2e] active:scale-95 transition-all cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[18px] text-[#dcb8ff]">
                            tune
                          </span>
                          <span>Oda Ayarları</span>
                        </button>

                        <div className="h-px bg-[#343439]/60 my-0.5" />

                        <button
                          type="button"
                          onClick={() => {
                            setShowMobileRoomMenu(false);
                            setShowDeleteConfirmModal(true);
                          }}
                          className="w-full min-h-[40px] px-3 rounded-xl flex items-center gap-2.5 text-left text-xs font-semibold text-[#ffb4ab] hover:bg-red-500/15 active:scale-95 transition-all cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                          <span>Odayı Sil</span>
                        </button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              aria-label="Tam Ekran"
              onClick={toggleFullscreen}
              className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0"
              title="Tam Ekran"
            >
              <span className="w-8 h-8 rounded-full flex items-center justify-center bg-[#292a2e] text-[#e3e2e8] hover:text-[#62f9ee] hover:bg-[#343439]">
                <span className="material-symbols-outlined text-[18px]">fullscreen</span>
              </span>
            </button>
          </div>
        </div>
      )}

      {/* COLLAPSIBLE HOST-ONLY QUICK VIDEO URL BAR (Default hidden so chat is never pushed down) */}
      {!isFullscreen && isHost && showQuickUrlBar && (
        <div className="shrink-0 px-3 py-2 bg-[#14151a] border-b border-[#343439]/60 flex flex-col gap-2">
          <form onSubmit={handleQuickUrlSubmit} className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 bg-[#0d0e12] rounded-xl px-2.5 py-2 border border-[#343439]/60 focus-within:border-[#62f9ee]/60 min-w-0">
              <span className="material-symbols-outlined text-[17px] text-[#62f9ee] shrink-0">
                link
              </span>
              <input
                type="text"
                value={quickUrlInput}
                onChange={(e) => setQuickUrlInput(e.target.value)}
                placeholder="YouTube, Vimeo veya Dailymotion linki yapıştırın..."
                className="w-full bg-transparent text-base sm:text-sm text-white placeholder:text-[#859491] focus:outline-none min-w-0"
              />
            </div>
            <button
              type="submit"
              className="shrink-0 min-h-[40px] px-3.5 rounded-xl bg-[#62f9ee] text-[#003734] font-label-md text-xs font-bold hover:bg-[#3cdcd1] active:scale-95 transition-all cursor-pointer"
            >
              Yükle
            </button>
            <button
              type="button"
              onClick={() => {
                setCustomUrlInput(mediaUrl);
                setCustomTitleInput(roomData.title || '');
                setShowUrlModal(true);
              }}
              className="shrink-0 min-h-[40px] px-3 rounded-xl bg-[#292a2e] hover:bg-[#343439] text-[#dcb8ff] text-xs font-semibold active:scale-95 transition-all cursor-pointer hidden sm:inline-flex items-center gap-1"
              title="Gelişmiş video seçiciyi aç"
            >
              <span className="material-symbols-outlined text-[15px]">video_library</span>
              <span>Seçenekler</span>
            </button>
            <button
              type="button"
              onClick={() => setShowQuickUrlBar(false)}
              aria-label="Hızlı video çubuğunu kapat"
              className="shrink-0 min-w-[40px] min-h-[40px] rounded-full bg-[#292a2e] text-[#bacac7] hover:text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </form>

          {/* One-Click Copyright-Free Quick Select Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_TEST_PRESETS.map((preset) => {
              const isSelected = activeEmbed.canonicalUrl === preset.url;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => switchToMediaUrl(preset.url, preset.title)}
                  className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer active:scale-95 border ${
                    isSelected
                      ? 'bg-[#62f9ee]/20 text-[#62f9ee] border-[#62f9ee]/50 shadow-[0_0_8px_rgba(98,249,238,0.2)]'
                      : 'bg-[#292a2e] text-[#e3e2e8] border-[#343439]/60 hover:border-[#62f9ee]/40 hover:text-white'
                  }`}
                >
                  <span className="material-symbols-outlined text-[13px] text-[#62f9ee]">
                    {preset.icon}
                  </span>
                  <span>{preset.chipLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* MAIN CONTENT AREA: Desktop Split (Cinema Left + Full-Height Chat Right) / Mobile Sticky Video Top + Chat Bottom */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* LEFT (Desktop) / TOP (Mobile): Cinema Video + Sync Playback Bar */}
        <div className="flex flex-col shrink-0 lg:shrink lg:flex-1 lg:min-w-0 lg:min-h-0 bg-black">
          {/* Video Player Container (WatchWith Cinema / Portrait 3-Layer & Landscape 100% Fullscreen Container) */}
          {(() => {
            const isPortraitFullscreen = isFullscreen && isPortraitViewport;
            const isLandscapeFullscreen = isFullscreen && !isPortraitViewport;

            return (
              <section
                ref={videoContainerRef}
                className={
                  isPortraitFullscreen
                    ? 'fixed inset-0 z-[100] w-[100dvw] h-[100dvh] bg-black flex flex-col overflow-hidden select-none pt-[env(safe-area-inset-top)]'
                    : isLandscapeFullscreen
                    ? 'fixed inset-0 z-[100] w-[100dvw] h-[100dvh] bg-black overflow-hidden select-none'
                    : 'relative w-full aspect-video shrink-0 max-h-[36dvh] sm:max-h-[42dvh] lg:max-h-none lg:aspect-auto lg:flex-1 lg:min-h-0 overflow-hidden bg-black select-none'
                }
              >
                {/* PORTRAIT FULLSCREEN LAYER 1: Separate Top Cinema Bar (Never overlaps YouTube title or CC/Settings icons) */}
                {isPortraitFullscreen && (
                  <div className="shrink-0 w-full px-3 py-2 bg-[#0b0c10] border-b border-white/10 flex items-center justify-between gap-2 z-30">
                    <div className="min-w-0 flex-1 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#62f9ee] animate-pulse shrink-0"></span>
                      <span className="text-xs font-bold text-white truncate">
                        {roomData.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleCycleFullscreenChatMode}
                        aria-label="Sohbet görünüm modunu değiştir"
                        className={`shrink-0 whitespace-nowrap min-h-[36px] px-2.5 rounded-full flex items-center justify-center gap-1 border active:scale-95 transition-all cursor-pointer text-xs font-bold ${
                          fullscreenChatMode === 'hidden'
                            ? 'bg-white/10 text-white/80 hover:text-[#62f9ee] border-white/15'
                            : 'bg-[#62f9ee]/15 text-[#62f9ee] border-[#62f9ee]/45'
                        }`}
                        title="Sohbet Modu: Yüzen / Panel / Gizli"
                      >
                        <span className="material-symbols-outlined text-[15px]">
                          {fullscreenChatMode === 'floating'
                            ? 'subtitles'
                            : fullscreenChatMode === 'drawer'
                            ? 'view_sidebar'
                            : 'speaker_notes_off'}
                        </span>
                        <span>
                          {fullscreenChatMode === 'floating'
                            ? 'Yüzen'
                            : fullscreenChatMode === 'drawer'
                            ? 'Panel'
                            : 'Gizli'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowFullscreenComposer((prev) => !prev)}
                        aria-label={
                          showFullscreenComposer ? 'Yazma kutusunu gizle' : 'Yazma kutusunu göster'
                        }
                        className={`shrink-0 min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center border active:scale-95 transition-all cursor-pointer text-sm ${
                          showFullscreenComposer
                            ? 'bg-[#62f9ee]/20 text-[#62f9ee] border-[#62f9ee]/50'
                            : 'bg-white/10 text-white/80 hover:text-[#62f9ee] border-white/15'
                        }`}
                        title={
                          showFullscreenComposer
                            ? 'Mesaj çubuğunu gizle'
                            : 'Mesaj çubuğunu göster'
                        }
                      >
                        <span aria-hidden="true">💬</span>
                      </button>

                      {canControlPlayback && (
                        <button
                          type="button"
                          onClick={handleTogglePlay}
                          aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
                          className="shrink-0 min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center bg-white/10 text-[#62f9ee] hover:bg-white/20 border border-white/15 active:scale-95 transition-all cursor-pointer"
                          title={isPlaying ? 'Duraklat ve Senkronize Et' : 'Oynat ve Senkronize Et'}
                        >
                          <span
                            className="material-symbols-outlined text-[19px]"
                            style={{ fontVariationSettings: "'FILL' 1" }}
                          >
                            {isPlaying ? 'pause' : 'play_arrow'}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        aria-label="Tam Ekrandan Çık"
                        onClick={toggleFullscreen}
                        className="shrink-0 min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center bg-white/10 text-white hover:text-[#62f9ee] border border-white/15 active:scale-95 transition-all cursor-pointer"
                        title="Tam Ekrandan Çık"
                      >
                        <span className="material-symbols-outlined text-[19px]">
                          fullscreen_exit
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {/* VIDEO LAYER (Single persistent iframe container across normal / portrait fullscreen / landscape fullscreen) */}
                <div
                  className={
                    isPortraitFullscreen
                      ? `relative w-full aspect-video shrink-0 bg-black flex items-center justify-center ${
                          fullscreenChatMode === 'hidden' && !showFullscreenComposer
                            ? 'my-auto'
                            : ''
                        }`
                      : isLandscapeFullscreen
                      ? 'absolute inset-0 w-full h-full bg-black flex items-center justify-center'
                      : 'relative w-full h-full bg-black flex items-center justify-center'
                  }
                >
                  <iframe
                    ref={iframeRef}
                    onLoad={registerActivePlayerListeners}
                    key={`${activeEmbed.provider}-${activeEmbed.id}`}
                    src={activeEmbed.embedUrl}
                    title={roomData.title || 'Watch Party Embed Player'}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    className="w-full h-full border-0"
                  />

                  {/* Transparent single-tap wake overlay over cross-origin YouTube iframe when landscape fullscreen controls are hidden */}
                  {isLandscapeFullscreen && !showFullscreenControls && (
                    <div
                      aria-label="Tam ekran kontrollerini göster"
                      onClick={wakeFullscreenControls}
                      onTouchStart={wakeFullscreenControls}
                      className="absolute inset-0 z-30 bg-transparent cursor-pointer"
                    />
                  )}

                  {/* Ambient Floating Emoji Reactions directly anchored to bottom-right of video */}
                  <div
                    className={`absolute w-16 h-44 pointer-events-none flex flex-col justify-end items-center overflow-hidden z-20 transition-all ${
                      isLandscapeFullscreen && fullscreenChatMode === 'drawer'
                        ? 'right-3 sm:right-[296px]'
                        : 'right-3'
                    }`}
                    style={{
                      bottom: isLandscapeFullscreen
                        ? showFullscreenComposer
                          ? keyboardOffset > 0
                            ? keyboardOffset + 64
                            : 'calc(env(safe-area-inset-bottom, 0px) + 64px)'
                          : 'calc(env(safe-area-inset-bottom, 0px) + 16px)'
                        : 12
                    }}
                  >
                    {floatingEmojis.map((item) => (
                      <div
                        key={item.id}
                        className="text-3xl my-1 pointer-events-none transition-all duration-1000 transform animate-bounce"
                        style={{
                          transform: `translateX(${item.xOffset}px) translateY(-28px)`,
                          filter: 'drop-shadow(0 0 10px rgba(98, 249, 238, 0.85))'
                        }}
                      >
                        {item.emoji}
                      </div>
                    ))}
                  </div>
                </div>

                {/* PORTRAIT FULLSCREEN LAYER 3: Full-Width Below-Video Chat & Separate Composer Row (Zero video overlap) */}
                {isPortraitFullscreen &&
                  (fullscreenChatMode !== 'hidden' || showFullscreenComposer) && (
                    <div className="flex-1 min-h-0 flex flex-col bg-[#0b0c10] border-t border-white/10 overflow-hidden select-text">
                      {fullscreenChatMode === 'drawer' && (
                        <>
                          <div className="shrink-0 px-3 py-2 border-b border-white/10 flex items-center justify-between gap-2 bg-[#111218]">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="w-2 h-2 rounded-full bg-[#62f9ee] animate-pulse shrink-0"></span>
                              <span className="text-xs font-bold text-white truncate">
                                Sohbet Geçmişi
                              </span>
                              <span className="text-[10px] text-[#62f9ee] font-semibold shrink-0">
                                ({participants.length})
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setFullscreenChatMode('floating')}
                              aria-label="Yüzen moda dön"
                              className="shrink-0 min-h-[34px] px-2.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-[#e3e2e8] active:scale-95 transition-transform cursor-pointer"
                            >
                              Yüzen
                            </button>
                          </div>

                          <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-2">
                            {chatMessages.length === 0 ? (
                              <div className="flex-1 flex flex-col items-center justify-center text-center py-6 gap-1.5 text-[#bacac7]">
                                <span className="material-symbols-outlined text-2xl text-[#62f9ee]/70">
                                  forum
                                </span>
                                <p className="text-xs">Henüz mesaj yok. İlk mesajı gönder!</p>
                              </div>
                            ) : (
                              chatMessages.map((msg) => {
                                const msgKey = msg.clientId || msg.id;
                                if (msg.isSystem) {
                                  return (
                                    <div key={msgKey} className="flex justify-center">
                                      <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[#e3e2e8] text-[10px]">
                                        {msg.text}
                                      </span>
                                    </div>
                                  );
                                }
                                const isCurrentUser = msg.userId === currentUserId;
                                return (
                                  <div
                                    key={msgKey}
                                    className={`px-3 py-2 rounded-2xl max-w-[88%] text-xs ${
                                      isCurrentUser
                                        ? 'ml-auto bg-[#62f9ee]/20 border border-[#62f9ee]/35 text-white'
                                        : 'mr-auto bg-[#1a1b20] border border-white/10 text-[#e3e2e8]'
                                    }`}
                                  >
                                    <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                                      <span className="text-[11px] font-bold text-[#62f9ee]">
                                        {isCurrentUser ? `${msg.userName} (Sen)` : msg.userName}
                                      </span>
                                      {msg.timecode && (
                                        <button
                                          type="button"
                                          onClick={() => handleJumpToTimecode(msg.timecode)}
                                          className="font-timecode text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-[#62f9ee] hover:bg-[#62f9ee]/25 active:scale-95 cursor-pointer"
                                        >
                                          @{msg.timecode}
                                        </button>
                                      )}
                                      {msg.createdAtLabel && (
                                        <span className="font-timecode text-[10px] text-[#859491]">
                                          {msg.createdAtLabel}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs leading-snug break-words">{msg.text}</p>
                                  </div>
                                );
                              })
                            )}
                            <div ref={fullscreenChatBottomRef} />
                          </div>
                        </>
                      )}

                      {fullscreenChatMode === 'floating' && (
                        <div className="flex-1 min-h-0 overflow-y-auto px-3 py-2.5 flex flex-col justify-end gap-1.5">
                          {chatMessages.length === 0 ? (
                            <div className="my-auto flex flex-col items-center justify-center text-center gap-1 text-[#859491]">
                              <span className="material-symbols-outlined text-xl text-[#62f9ee]/60">
                                subtitles
                              </span>
                              <p className="text-[11px]">
                                Canlı mesajlar burada sinema modunda akacak.
                              </p>
                            </div>
                          ) : (
                            chatMessages.slice(-6).map((msg) => {
                              const msgKey = msg.clientId || msg.id;
                              const seenAt = messageSeenAtRef.current.get(msgKey) ?? floatingNow;
                              const isAged = floatingNow - seenAt > 6500;
                              const isCurrentUser = msg.userId === currentUserId;
                              return (
                                <div
                                  key={msgKey}
                                  className={`bg-white/[0.06] border border-white/10 rounded-xl px-3 py-1.5 shadow-sm transition-opacity duration-700 ${
                                    isAged ? 'opacity-70' : 'opacity-100'
                                  }`}
                                >
                                  {msg.isSystem ? (
                                    <p className="text-[11px] text-[#bacac7] leading-snug">
                                      {msg.text}
                                    </p>
                                  ) : (
                                    <p className="text-xs text-white leading-snug break-words">
                                      <span
                                        className={`font-bold mr-1.5 ${
                                          isCurrentUser ? 'text-[#62f9ee]' : 'text-[#dcb8ff]'
                                        }`}
                                      >
                                        {isCurrentUser ? `${msg.userName} (Sen)` : msg.userName}:
                                      </span>
                                      <span className="text-white/95">{msg.text}</span>
                                    </p>
                                  )}
                                </div>
                              );
                            })
                          )}
                          <div ref={fullscreenChatBottomRef} />
                        </div>
                      )}

                      {fullscreenChatMode === 'hidden' && <div className="flex-1 min-h-0" />}

                      {showFullscreenComposer && (
                        <div
                          className="shrink-0 px-2.5 pt-2 bg-[#0b0c10] border-t border-white/10"
                          style={{
                            paddingBottom:
                              keyboardOffset > 0
                                ? keyboardOffset + 8
                                : 'calc(env(safe-area-inset-bottom, 0px) + 10px)'
                          }}
                        >
                          <form
                            onSubmit={handleSendMessage}
                            onMouseDown={(e) => e.stopPropagation()}
                            onTouchStart={(e) => e.stopPropagation()}
                            className="w-full bg-[#16171d] border border-white/15 rounded-full px-2 py-1 flex items-center gap-1 shadow-lg"
                          >
                            <input
                              type="text"
                              value={inputText}
                              onChange={(e) => setInputText(e.target.value)}
                              onMouseDown={(e) => e.stopPropagation()}
                              placeholder="Filmden kopmadan yaz..."
                              className="flex-1 min-w-0 bg-transparent text-white placeholder:text-white/60 text-base sm:text-sm px-2.5 focus:outline-none"
                            />

                            <div className="flex items-center gap-0.5 shrink-0">
                              {FULLSCREEN_QUICK_EMOJIS.map((emoji, idx) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onMouseDown={(e) => e.stopPropagation()}
                                  onClick={() => handleTriggerReaction(emoji)}
                                  aria-label={`${emoji} tepkisi gönder`}
                                  className={`${
                                    idx >= 2 ? 'hidden sm:flex' : 'flex'
                                  } w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 items-center justify-center text-sm active:scale-95 transition-transform cursor-pointer`}
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>

                            <button
                              type="submit"
                              data-sfx="none"
                              onMouseDown={(e) => e.stopPropagation()}
                              aria-label="Mesaj Gönder"
                              className="min-w-[40px] min-h-[40px] rounded-full bg-gradient-to-tr from-[#62f9ee] to-[#dcb8ff] text-[#003734] flex items-center justify-center shrink-0 shadow-[0_0_10px_rgba(98,249,238,0.4)] active:scale-95 transition-transform cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[18px]">send</span>
                            </button>
                          </form>
                        </div>
                      )}
                    </div>
                  )}

                {/* LANDSCAPE / DESKTOP FULLSCREEN: Top-Right Mini Control Bar (Below YouTube Settings icons, auto-hides after 3.5s) */}
                {isLandscapeFullscreen && (
                  <div
                    className={`absolute top-[calc(env(safe-area-inset-top,0px)+3.5rem)] right-[calc(env(safe-area-inset-right,0px)+1.25rem)] max-w-[calc(100vw-2.5rem)] z-40 flex items-center justify-end gap-1.5 transition-all duration-300 ${
                      showFullscreenControls
                        ? 'opacity-100 translate-y-0 pointer-events-auto'
                        : 'opacity-0 -translate-y-2 pointer-events-none'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        handleCycleFullscreenChatMode();
                        wakeFullscreenControls();
                      }}
                      aria-label="Sohbet görünüm modunu değiştir"
                      className={`shrink-0 whitespace-nowrap min-h-[40px] min-w-[40px] px-3 rounded-full flex items-center justify-center gap-1 backdrop-blur-md border active:scale-95 transition-all cursor-pointer shadow-lg text-xs font-bold ${
                        fullscreenChatMode === 'hidden'
                          ? 'bg-black/60 text-white/80 hover:text-[#62f9ee] border-white/15'
                          : 'bg-black/60 text-[#62f9ee] border-[#62f9ee]/45'
                      }`}
                      title="Sohbet Modu: Yüzen / Panel / Gizli"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        {fullscreenChatMode === 'floating'
                          ? 'subtitles'
                          : fullscreenChatMode === 'drawer'
                          ? 'view_sidebar'
                          : 'speaker_notes_off'}
                      </span>
                      <span>
                        {fullscreenChatMode === 'floating'
                          ? 'Yüzen'
                          : fullscreenChatMode === 'drawer'
                          ? 'Panel'
                          : 'Gizli'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowFullscreenComposer((prev) => !prev);
                        wakeFullscreenControls();
                      }}
                      aria-label={
                        showFullscreenComposer ? 'Yazma kutusunu gizle' : 'Yazma kutusunu göster'
                      }
                      className={`shrink-0 min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center backdrop-blur-md border active:scale-95 transition-all cursor-pointer shadow-lg text-sm ${
                        showFullscreenComposer
                          ? 'bg-[#62f9ee]/25 text-[#62f9ee] border-[#62f9ee]/50'
                          : 'bg-black/60 text-white/80 hover:text-[#62f9ee] border-white/15'
                      }`}
                      title={
                        showFullscreenComposer ? 'Mesaj çubuğunu gizle' : 'Mesaj çubuğunu göster'
                      }
                    >
                      <span aria-hidden="true">💬</span>
                    </button>

                    {canControlPlayback && (
                      <button
                        type="button"
                        onClick={() => {
                          wakeFullscreenControls();
                          void handleTogglePlay();
                        }}
                        aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
                        className="shrink-0 min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center bg-black/60 backdrop-blur-md text-[#62f9ee] hover:bg-black/80 border border-white/15 active:scale-95 transition-all cursor-pointer shadow-lg"
                        title={isPlaying ? 'Duraklat ve Senkronize Et' : 'Oynat ve Senkronize Et'}
                      >
                        <span
                          className="material-symbols-outlined text-[20px]"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                        >
                          {isPlaying ? 'pause' : 'play_arrow'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      aria-label="Tam Ekrandan Çık"
                      onClick={() => {
                        wakeFullscreenControls();
                        void toggleFullscreen();
                      }}
                      className="shrink-0 min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center bg-black/60 backdrop-blur-md text-white hover:text-[#62f9ee] border border-white/15 active:scale-95 transition-all cursor-pointer shadow-lg"
                      title="Tam Ekrandan Çık"
                    >
                      <span className="material-symbols-outlined text-[20px]">fullscreen_exit</span>
                    </button>
                  </div>
                )}

                {/* LANDSCAPE / DESKTOP FULLSCREEN Mode 1: Floating Live Messages (Bottom-Left Overlay) */}
                {isLandscapeFullscreen &&
                  fullscreenChatMode === 'floating' &&
                  chatMessages.length > 0 && (
                    <div
                      className="absolute left-[calc(env(safe-area-inset-left)+0.75rem)] bottom-16 max-w-[78vw] sm:max-w-sm pointer-events-none z-20 flex flex-col gap-1.5"
                      style={{
                        bottom: showFullscreenComposer
                          ? keyboardOffset > 0
                            ? keyboardOffset + 66
                            : 'calc(env(safe-area-inset-bottom, 0px) + 66px)'
                          : 'calc(env(safe-area-inset-bottom, 0px) + 16px)'
                      }}
                    >
                      {chatMessages.slice(-5).map((msg) => {
                        const msgKey = msg.clientId || msg.id;
                        const seenAt = messageSeenAtRef.current.get(msgKey) ?? floatingNow;
                        const isAged = floatingNow - seenAt > 6500;
                        const isCurrentUser = msg.userId === currentUserId;
                        return (
                          <div
                            key={msgKey}
                            className={`bg-black/45 backdrop-blur-sm border border-white/10 rounded-xl px-2.5 py-1.5 shadow-sm transition-opacity duration-700 ${
                              isAged ? 'opacity-60' : 'opacity-100'
                            }`}
                          >
                            {msg.isSystem ? (
                              <p className="text-[11px] text-[#bacac7] leading-snug">{msg.text}</p>
                            ) : (
                              <p className="text-[11px] sm:text-xs text-white leading-snug break-words">
                                <span
                                  className={`font-bold mr-1.5 ${
                                    isCurrentUser ? 'text-[#62f9ee]' : 'text-[#dcb8ff]'
                                  }`}
                                >
                                  {isCurrentUser ? `${msg.userName} (Sen)` : msg.userName}:
                                </span>
                                <span className="text-white/95">{msg.text}</span>
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                {/* LANDSCAPE / DESKTOP FULLSCREEN Mode 2: Right-Side History Drawer (Only on landscape/wide viewports) */}
                {isLandscapeFullscreen && fullscreenChatMode === 'drawer' && (
                  <aside
                    className={`absolute top-0 right-0 w-72 max-w-[42vw] bg-[#0d0e12]/78 backdrop-blur-md border-l border-white/10 z-30 flex flex-col select-text pr-[env(safe-area-inset-right)] ${
                      showFullscreenComposer
                        ? 'border-b rounded-bl-2xl'
                        : 'pb-[env(safe-area-inset-bottom)]'
                    }`}
                    style={{
                      bottom: showFullscreenComposer
                        ? keyboardOffset > 0
                          ? keyboardOffset + 64
                          : 'calc(env(safe-area-inset-bottom, 0px) + 64px)'
                        : 0
                    }}
                  >
                    {/* Drawer Header (spaced cleanly below top-right mini control bar) */}
                    <div className="shrink-0 pt-[calc(env(safe-area-inset-top,0px)+6.75rem)] px-3 pb-2 border-b border-white/10 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-[#62f9ee] animate-pulse shrink-0"></span>
                        <span className="text-xs font-bold text-white truncate">
                          Sohbet Geçmişi
                        </span>
                        <span className="text-[10px] text-[#62f9ee] font-semibold shrink-0">
                          ({participants.length})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFullscreenChatMode('floating')}
                        aria-label="Yüzen moda dön"
                        className="min-h-[36px] px-2.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-[#e3e2e8] active:scale-95 transition-transform cursor-pointer"
                      >
                        Yüzen
                      </button>
                    </div>

                    {/* Scrollable History Messages */}
                    <div className="flex-1 min-h-0 overflow-y-auto p-2.5 flex flex-col gap-2">
                      {chatMessages.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-center py-6 gap-1.5 text-[#bacac7]">
                          <span className="material-symbols-outlined text-2xl text-[#62f9ee]/70">
                            forum
                          </span>
                          <p className="text-[11px]">Henüz mesaj yok. İlk mesajı gönder!</p>
                        </div>
                      ) : (
                        chatMessages.map((msg) => {
                          const msgKey = msg.clientId || msg.id;
                          if (msg.isSystem) {
                            return (
                              <div key={msgKey} className="flex justify-center">
                                <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[#e3e2e8] text-[10px]">
                                  {msg.text}
                                </span>
                              </div>
                            );
                          }
                          const isCurrentUser = msg.userId === currentUserId;
                          return (
                            <div
                              key={msgKey}
                              className={`px-2.5 py-1.5 rounded-xl max-w-[92%] text-xs ${
                                isCurrentUser
                                  ? 'ml-auto bg-[#62f9ee]/20 border border-[#62f9ee]/35 text-white'
                                  : 'mr-auto bg-[#1a1b20]/85 border border-white/10 text-[#e3e2e8]'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                                <span className="text-[10px] font-bold text-[#62f9ee]">
                                  {isCurrentUser ? `${msg.userName} (Sen)` : msg.userName}
                                </span>
                                {msg.timecode && (
                                  <button
                                    type="button"
                                    onClick={() => handleJumpToTimecode(msg.timecode)}
                                    className="font-timecode text-[9px] px-1 py-0.5 rounded bg-white/10 text-[#62f9ee] hover:bg-[#62f9ee]/25 active:scale-95 cursor-pointer"
                                  >
                                    @{msg.timecode}
                                  </button>
                                )}
                              </div>
                              <p className="text-[11px] leading-snug break-words">{msg.text}</p>
                            </div>
                          );
                        })
                      )}
                      <div ref={fullscreenChatBottomRef} />
                    </div>
                  </aside>
                )}

                {/* LANDSCAPE / DESKTOP FULLSCREEN: Bottom Quick Composer Bar Overlay */}
                {isLandscapeFullscreen && showFullscreenComposer && (
                  <form
                    onSubmit={handleSendMessage}
                    onMouseDown={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    style={{
                      bottom:
                        keyboardOffset > 0
                          ? keyboardOffset + 8
                          : 'calc(env(safe-area-inset-bottom, 0px) + 8px)'
                    }}
                    className="absolute left-[calc(env(safe-area-inset-left)+0.5rem)] right-[calc(env(safe-area-inset-right)+0.5rem)] z-40 bg-black/55 backdrop-blur-md border border-white/15 rounded-full px-2 py-1 flex items-center gap-1 shadow-xl select-text max-w-2xl mx-auto"
                  >
                    <input
                      type="text"
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onMouseDown={(e) => e.stopPropagation()}
                      onFocus={() => {
                        setIsFullscreenInputFocused(true);
                        wakeFullscreenControls();
                      }}
                      onBlur={() => setIsFullscreenInputFocused(false)}
                      placeholder="Filmden kopmadan yaz..."
                      className="flex-1 min-w-0 bg-transparent text-white placeholder:text-white/65 text-base sm:text-sm px-2.5 focus:outline-none"
                    />

                    <div className="flex items-center gap-0.5 shrink-0">
                      {FULLSCREEN_QUICK_EMOJIS.map((emoji, idx) => (
                        <button
                          key={emoji}
                          type="button"
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={() => {
                            wakeFullscreenControls();
                            void handleTriggerReaction(emoji);
                          }}
                          aria-label={`${emoji} tepkisi gönder`}
                          className={`${
                            idx >= 2 ? 'hidden sm:flex' : 'flex'
                          } w-8 h-8 sm:min-w-[40px] sm:min-h-[40px] rounded-full bg-white/10 hover:bg-white/20 items-center justify-center text-sm sm:text-base active:scale-95 transition-transform cursor-pointer`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>

                    <button
                      type="submit"
                      data-sfx="none"
                      onMouseDown={(e) => e.stopPropagation()}
                      aria-label="Mesaj Gönder"
                      className="min-w-[40px] min-h-[40px] rounded-full bg-gradient-to-tr from-[#62f9ee] to-[#dcb8ff] text-[#003734] flex items-center justify-center shrink-0 shadow-[0_0_10px_rgba(98,249,238,0.4)] active:scale-95 transition-transform cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">send</span>
                    </button>
                  </form>
                )}
              </section>
            );
          })()}

          {/* REAL-TIME PLAYBACK SYNC CONTROL BAR (Directly below video) */}
          {!isFullscreen && (
            <div className="shrink-0 px-2 sm:px-3 py-1 bg-[#14151a] border-y lg:border-b-0 lg:border-t border-[#343439]/50 flex items-center justify-between gap-1.5 sm:gap-2">
              {canControlPlayback ? (
                <>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
                      title={isPlaying ? 'Duraklat ve Senkronize Et' : 'Oynat ve Senkronize Et'}
                    >
                      <span className="w-8 h-8 rounded-full bg-[#62f9ee] text-[#003734] flex items-center justify-center shadow-[0_0_10px_rgba(98,249,238,0.35)] hover:brightness-105">
                        <span
                          className="material-symbols-outlined text-[18px]"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                        >
                          {isPlaying ? 'pause' : 'play_arrow'}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSeekTo(currentTime - 10)}
                      className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
                      title="10 saniye geri sar"
                    >
                      <span className="w-8 h-8 rounded-full bg-[#292a2e] text-[#e3e2e8] hover:text-[#62f9ee] flex items-center justify-center transition-colors">
                        <span className="material-symbols-outlined text-[18px]">replay_10</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSeekTo(currentTime + 10)}
                      className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
                      title="10 saniye ileri sar"
                    >
                      <span className="w-8 h-8 rounded-full bg-[#292a2e] text-[#e3e2e8] hover:text-[#62f9ee] flex items-center justify-center transition-colors">
                        <span className="material-symbols-outlined text-[18px]">forward_10</span>
                      </span>
                    </button>
                  </div>

                  <div className="flex-1 flex items-center gap-2 min-w-0">
                    <span className="font-timecode text-[10px] text-[#62f9ee] shrink-0">
                      {formatSeconds(currentTime)}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(10, Math.floor(durationSec))}
                      value={Math.min(Math.floor(durationSec), Math.floor(currentTime))}
                      onMouseDown={() => setIsScrubbing(true)}
                      onTouchStart={() => setIsScrubbing(true)}
                      onChange={(e) => setCurrentTime(Number(e.target.value))}
                      onMouseUp={(e) => {
                        setIsScrubbing(false);
                        handleSeekTo(Number((e.target as HTMLInputElement).value));
                      }}
                      onTouchEnd={(e) => {
                        setIsScrubbing(false);
                        handleSeekTo(Number((e.target as HTMLInputElement).value));
                      }}
                      className="w-full h-1.5 accent-[#62f9ee] bg-[#292a2e] rounded-full cursor-pointer"
                      aria-label="Video zaman çubuğu"
                    />
                    <span className="font-timecode text-[10px] text-[#bacac7] shrink-0">
                      {formatSeconds(durationSec)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      pushPlaybackSync(isPlaying, currentTime);
                      onShowToast('Oynatma durumu tüm katılımcılara senkronize edildi!');
                    }}
                    className="shrink-0 min-w-[40px] min-h-[40px] sm:px-3 rounded-full bg-[#292a2e] hover:bg-[#343439] text-[#3cdcd1] text-[11px] font-bold flex items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer"
                    title={
                      isHost
                        ? 'Zamanı herkese zorla eşitle'
                        : 'Ortak kontrol aktif — zamanı odadakilerle eşitle'
                    }
                  >
                    <span className="material-symbols-outlined text-[16px]">sync</span>
                    <span className="hidden sm:inline">
                      {isHost ? 'Senkronla' : 'Ortak Senkron'}
                    </span>
                  </button>
                </>
              ) : (
                <div className="w-full flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        isPlaying ? 'bg-[#62f9ee] animate-pulse' : 'bg-[#fce363]'
                      }`}
                    ></span>
                    <span className="text-[11px] text-[#e3e2e8] font-medium truncate">
                      {isPlaying ? 'Host ile senkronize oynatılıyor' : 'Host videoyu duraklattı'} •{' '}
                      <span className="font-timecode text-[#62f9ee]">
                        {formatSeconds(currentTime)}
                      </span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleGuestResync}
                    className="shrink-0 min-h-[40px] px-3 rounded-full bg-[#62f9ee]/15 border border-[#62f9ee]/40 text-[#62f9ee] hover:bg-[#62f9ee]/25 text-[11px] font-bold flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]">sync</span>
                    <span>Host ile Eşitle</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT (Desktop) / BOTTOM (Mobile): Full-Height Chat / Participants / Queue Panel */}
        {!isFullscreen && (
          <div className="flex flex-col flex-1 min-h-0 lg:flex-none lg:w-[370px] xl:w-[410px] lg:border-l border-[#343439]/50 bg-[#0d0e12] overflow-hidden">
            {/* Segmented Navigation Header */}
            <div className="shrink-0 flex items-center justify-around px-2 bg-[#1a1b20]/70 backdrop-blur-md border-b border-[#343439]/40">
              <button
                type="button"
                onClick={() => setActiveTab('chat')}
                className={`relative min-h-[40px] px-3 flex items-center gap-1.5 font-label-lg text-xs font-semibold active:scale-95 transition-all cursor-pointer ${
                  activeTab === 'chat' ? 'text-[#62f9ee]' : 'text-[#bacac7] hover:text-white'
                }`}
              >
                <span className="material-symbols-outlined text-[17px]">chat_bubble</span>
                <span>Sohbet</span>
                {activeTab === 'chat' && (
                  <div className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-[#62f9ee] shadow-[0_0_8px_rgba(98,249,238,0.8)]"></div>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('participants')}
                className={`relative min-h-[40px] px-3 flex items-center gap-1.5 font-label-lg text-xs font-semibold active:scale-95 transition-all cursor-pointer ${
                  activeTab === 'participants' ? 'text-[#62f9ee]' : 'text-[#bacac7] hover:text-white'
                }`}
              >
                <span className="material-symbols-outlined text-[17px]">group</span>
                <span>Kişiler ({participants.length})</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#dcb8ff]"></span>
                {activeTab === 'participants' && (
                  <div className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-[#62f9ee] shadow-[0_0_8px_rgba(98,249,238,0.8)]"></div>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('queue')}
                className={`relative min-h-[40px] px-3 flex items-center gap-1.5 font-label-lg text-xs font-semibold active:scale-95 transition-all cursor-pointer ${
                  activeTab === 'queue' ? 'text-[#62f9ee]' : 'text-[#bacac7] hover:text-white'
                }`}
              >
                <span className="material-symbols-outlined text-[17px]">playlist_play</span>
                <span>Sıra ({queueItems.length})</span>
                {activeTab === 'queue' && (
                  <div className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-[#62f9ee] shadow-[0_0_8px_rgba(98,249,238,0.8)]"></div>
                )}
              </button>
            </div>

            {/* Active Real-Time Participant Avatar Quick-Strip (Desktop only to maximize mobile chat area) */}
            <div className="hidden lg:flex shrink-0 items-center gap-2.5 px-3 py-1.5 bg-[#1a1b20]/40 overflow-x-auto no-scrollbar border-b border-[#343439]/30">
              {participants.map((participant) => {
                const isSelf = participant.id === currentUserId;
                return (
                  <div
                    key={participant.id}
                    className="relative shrink-0 flex flex-col items-center gap-0.5"
                  >
                    <div
                      className={`relative w-8 h-8 rounded-full p-0.5 ${
                        participant.isHost
                          ? 'bg-gradient-to-tr from-[#62f9ee] to-[#7701d0] shadow-[0_0_10px_rgba(119,1,208,0.4)]'
                          : participant.isSpeaking
                          ? 'bg-[#62f9ee] shadow-[0_0_8px_rgba(98,249,238,0.5)] animate-pulse'
                          : 'bg-[#292a2e]'
                      }`}
                    >
                      <Avatar
                        src={participant.avatar}
                        name={participant.name}
                        size="full"
                        className="text-[10px]"
                      />
                      {participant.isHost && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#0d0e12] flex items-center justify-center text-[9px]">
                          👑
                        </span>
                      )}
                      {!participant.isHost && participant.isSpeaking && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#62f9ee] text-[#003734] flex items-center justify-center">
                          <span className="material-symbols-outlined text-[9px]">mic</span>
                        </span>
                      )}
                    </div>
                    <span
                      className={`font-label-sm text-[10px] truncate max-w-[48px] ${
                        participant.isHost ? 'text-[#dcb8ff] font-bold' : 'text-[#e3e2e8]'
                      }`}
                    >
                      {isSelf ? `${participant.name.split(' ')[0]} (Sen)` : participant.name}
                    </span>
                  </div>
                );
              })}

              {/* Invite Plus Button */}
              <button
                type="button"
                aria-label="Yeni Arkadaş Davet Et"
                onClick={handleCopyInvite}
                className="relative shrink-0 flex flex-col items-center gap-0.5 cursor-pointer group"
              >
                <div className="w-8 h-8 rounded-full bg-[#292a2e]/80 group-hover:bg-[#343439] flex items-center justify-center text-[#62f9ee] transition-colors border border-dashed border-[#62f9ee]/40">
                  <span className="material-symbols-outlined text-[16px]">person_add</span>
                </div>
                <span className="font-label-sm text-[10px] text-[#bacac7]">Davet</span>
              </button>
            </div>

            {/* Tab 1: Live Chat Stream */}
            {activeTab === 'chat' && (
              <div className="relative flex flex-col flex-1 min-h-0 overflow-hidden">
                {/* Guest 1-Click Sign-in Banner */}
                {!user && (
                  <div className="shrink-0 px-3 py-1.5 bg-[#7701d0]/20 border-b border-[#dcb8ff]/25 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="material-symbols-outlined text-[15px] text-[#dcb8ff] shrink-0">
                        cloud_off
                      </span>
                      <span className="text-[11px] text-[#e3e2e8] truncate">
                        Misafir modu • Mesajlar yalnızca bu cihazda
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openAuthModal('signin')}
                      className="shrink-0 px-2.5 py-0.5 rounded-full bg-[#62f9ee] text-[#003734] text-[10px] font-bold hover:bg-[#3cdcd1] cursor-pointer"
                    >
                      Giriş Yap
                    </button>
                  </div>
                )}

                {/* Pinned Message Banner */}
                {pinnedMessage && (
                  <div className="shrink-0 px-3 py-1.5 bg-[#1a1b20] border-b border-[#62f9ee]/30 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="material-symbols-outlined text-[14px] text-[#62f9ee] shrink-0">
                        push_pin
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-[#62f9ee] truncate">
                            Sabitlenen • {pinnedMessage.userName}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleJumpToTimecode(pinnedMessage.timecode)}
                            className="font-timecode text-[10px] px-1.5 py-0.5 rounded bg-[#62f9ee]/15 text-[#62f9ee] hover:bg-[#62f9ee]/25 cursor-pointer shrink-0"
                          >
                            {pinnedMessage.timecode}
                          </button>
                        </div>
                        <p className="text-[11px] text-[#e3e2e8] truncate">{pinnedMessage.text}</p>
                      </div>
                    </div>
                    {isHost && (
                      <button
                        type="button"
                        onClick={() => handleTogglePinMessage(pinnedMessage)}
                        className="shrink-0 w-6 h-6 rounded-full bg-[#292a2e] text-[#bacac7] hover:text-white flex items-center justify-center cursor-pointer"
                        title="Sabitlemeyi kaldır"
                      >
                        <span className="material-symbols-outlined text-[14px]">close</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Chat Messages List (Scrolls ONLY inside itself) */}
                <div
                  ref={chatScrollRef}
                  className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-2.5"
                >
                  {chatMessages.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center py-8 gap-2 text-[#859491]">
                      <span className="material-symbols-outlined text-3xl text-[#62f9ee]/60">
                        forum
                      </span>
                      <p className="text-xs text-[#bacac7] font-medium">
                        Henüz mesaj yok. İlk mesajı göndererek sohbeti başlatın!
                      </p>
                    </div>
                  ) : (
                    chatMessages.map((msg) => {
                      if (msg.isSystem) {
                        return (
                          <div key={msg.id} className="flex items-center justify-center my-1">
                            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#292a2e]/60 backdrop-blur-sm text-[#bacac7] text-xs">
                              <span>{msg.text}</span>
                            </div>
                          </div>
                        );
                      }

                      const isCurrentUser = msg.userId === currentUserId;
                      const isMsgHost =
                        msg.userRole === 'HOST' ||
                        (Boolean(roomData.hostId) && msg.userId === roomData.hostId);
                      const canDeleteMsg = isHost || isCurrentUser;

                      return (
                        <div
                          key={msg.clientId || msg.id}
                          className={`group flex items-start gap-1 max-w-[92%] ${
                            isCurrentUser ? 'ml-auto justify-end' : 'mr-auto justify-start'
                          }`}
                        >
                          <div
                            className={`flex flex-col px-3 py-2 rounded-2xl shadow-sm ${
                              msg.isPinned
                                ? 'bg-[#1a1b20] border border-[#62f9ee]/50 shadow-[0_0_12px_rgba(98,249,238,0.12)]'
                                : isCurrentUser
                                ? 'bg-gradient-to-r from-[#62f9ee]/20 to-[#7701d0]/30 border border-[#62f9ee]/30 rounded-tr-sm'
                                : isMsgHost
                                ? 'bg-[#1a1b20] border border-[#7701d0]/40 rounded-tl-sm'
                                : 'bg-[#1a1b20] border border-[#343439]/30 rounded-tl-sm'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={`font-label-md text-xs font-semibold ${
                                    isCurrentUser
                                      ? 'text-[#62f9ee]'
                                      : isMsgHost
                                      ? 'text-[#dcb8ff]'
                                      : 'text-[#3cdcd1]'
                                  }`}
                                >
                                  {isCurrentUser ? `${msg.userName} (Sen)` : msg.userName}
                                </span>
                                {isMsgHost && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#7701d0] text-[#dcb8ff] text-[9px] font-bold tracking-wider">
                                    HOST
                                  </span>
                                )}
                                {msg.timecode && (
                                  <button
                                    type="button"
                                    onClick={() => handleJumpToTimecode(msg.timecode)}
                                    className="font-timecode text-[10px] px-1.5 py-0.5 rounded bg-[#292a2e] text-[#62f9ee] hover:bg-[#62f9ee]/20 transition-colors cursor-pointer"
                                    title="Videoda bu ana atla"
                                  >
                                    @{msg.timecode}
                                  </button>
                                )}
                                <span className="font-timecode text-[10px] text-[#859491]">
                                  {msg.createdAtLabel || ''}
                                </span>
                              </div>

                              {(isHost || canDeleteMsg) && (
                                <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity shrink-0">
                                  {isHost && (
                                    <button
                                      type="button"
                                      onClick={() => handleTogglePinMessage(msg)}
                                      className={`w-5 h-5 rounded flex items-center justify-center cursor-pointer transition-colors ${
                                        msg.isPinned
                                          ? 'text-[#62f9ee] bg-[#62f9ee]/15'
                                          : 'text-[#859491] hover:text-[#62f9ee]'
                                      }`}
                                      title={msg.isPinned ? 'Sabitlemeyi kaldır' : 'Mesajı sabitle'}
                                    >
                                      <span className="material-symbols-outlined text-[13px]">
                                        push_pin
                                      </span>
                                    </button>
                                  )}
                                  {canDeleteMsg && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteMessage(msg)}
                                      className="w-5 h-5 rounded flex items-center justify-center text-[#859491] hover:text-[#ffb4ab] cursor-pointer transition-colors"
                                      title="Mesajı sil"
                                    >
                                      <span className="material-symbols-outlined text-[13px]">
                                        delete
                                      </span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                            <p className="font-body-md text-xs text-[#e3e2e8] leading-snug break-words">
                              {msg.text}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={chatBottomRef} />
                </div>

                {/* Quick Reaction Bar (Fixed at bottom of chat panel) */}
                <div className="shrink-0 flex items-center justify-between px-2.5 py-1 bg-[#1a1b20]/85 backdrop-blur-md border-t border-[#343439]/30">
                  <button
                    type="button"
                    disabled={!voiceEnabled}
                    onClick={() => {
                      if (!voiceEnabled) return;
                      const next = !isMicOn;
                      setIsMicOn(next);
                      onShowToast(next ? 'Mikrofon açıldı 🎙️' : 'Mikrofon sessize alındı');
                    }}
                    className={`min-h-[40px] flex items-center gap-1 px-3 rounded-full font-label-sm text-xs font-medium transition-transform active:scale-95 ${
                      !voiceEnabled
                        ? 'bg-[#1f1f24] text-[#859491] opacity-50 cursor-not-allowed'
                        : isMicOn
                        ? 'bg-[#62f9ee]/20 text-[#62f9ee] shadow-[0_0_8px_rgba(98,249,238,0.25)] cursor-pointer'
                        : 'bg-[#292a2e] text-[#bacac7] cursor-pointer'
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[16px] ${
                        voiceEnabled && isMicOn ? 'animate-pulse' : ''
                      }`}
                    >
                      {voiceEnabled && isMicOn ? 'mic' : 'mic_off'}
                    </span>
                    <span>
                      {!voiceEnabled
                        ? 'Ses Kapalı'
                        : isMicOn
                        ? 'Mikrofon'
                        : 'Sessiz'}
                    </span>
                  </button>

                  <div className="flex items-center gap-0.5">
                    {QUICK_REACTION_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => handleTriggerReaction(emoji)}
                        className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-base hover:scale-110 active:scale-95 transition-transform cursor-pointer"
                        aria-label={`${emoji} reaksiyonu gönder`}
                      >
                        <span className="w-8 h-8 rounded-full bg-[#292a2e]/80 hover:bg-[#343439] flex items-center justify-center">
                          {emoji}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Bottom Input & Send Dock + Emoji Picker Popover (Fixed at bottom with safe-area bottom inset) */}
                <form
                  onSubmit={handleSendMessage}
                  className="shrink-0 relative px-2.5 pt-1.5 pb-[env(safe-area-inset-bottom)] bg-[#0d0e12] border-t border-[#343439]/30"
                >
                  {showEmojiPicker && (
                    <div className="absolute left-3 bottom-16 z-40 w-72 max-w-[calc(100vw-1.5rem)] p-2.5 rounded-2xl bg-[#1a1b20] border border-[#343439] shadow-2xl">
                      <div className="flex items-center justify-between mb-2 px-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#bacac7]">
                          Emoji Ekle
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowEmojiPicker(false)}
                          aria-label="Emoji seçiciyi kapat"
                          className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-[#859491] hover:text-white active:scale-95 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[18px]">close</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-6 gap-1">
                        {CHAT_PICKER_EMOJIS.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => setInputText((prev) => `${prev}${emoji}`)}
                            className="w-full h-10 rounded-lg hover:bg-[#292a2e] flex items-center justify-center text-lg transition-transform active:scale-95 cursor-pointer"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mb-1.5 flex items-center gap-1.5 bg-[#292a2e]/70 backdrop-blur-xl px-1.5 py-1 rounded-full border border-[#343439] focus-within:border-[#62f9ee]/50">
                    <button
                      type="button"
                      onClick={() => setShowEmojiPicker((prev) => !prev)}
                      aria-label="Emoji Seçici"
                      className={`min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer ${
                        showEmojiPicker
                          ? 'text-[#62f9ee] bg-[#62f9ee]/15'
                          : 'text-[#bacac7] hover:text-white'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[21px]">
                        sentiment_satisfied
                      </span>
                    </button>
                    <input
                      className="flex-1 min-w-0 bg-transparent text-white placeholder:text-[#bacac7] font-body-md text-base sm:text-sm focus:outline-none"
                      id="room-chat-input"
                      placeholder="Bir şeyler yaz..."
                      type="text"
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                    />
                    <button
                      aria-label="Mesaj Gönder"
                      type="submit"
                      data-sfx="none"
                      className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center bg-gradient-to-tr from-[#62f9ee] to-[#dcb8ff] text-[#003734] shadow-[0_0_12px_rgba(98,249,238,0.4)] transition-transform hover:scale-105 active:scale-95 cursor-pointer shrink-0"
                    >
                      <span className="material-symbols-outlined text-[19px]">send</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Tab 2: Dynamic Real-Time Participants List */}
            {activeTab === 'participants' && (
              <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-xs text-[#bacac7]">
                  <span>Odadaki Aktif Kullanıcılar ({participants.length})</span>
                  <span className="text-[#62f9ee] flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#62f9ee] animate-pulse"></span>
                    {roomData.isHostOnlyControl === false ? 'Ortak Kontrol' : 'Host Kontrolü'}
                  </span>
                </div>

                {participants.map((participant) => {
                  const isSelf = participant.id === currentUserId;
                  return (
                    <div
                      key={participant.id}
                      className={`p-2.5 rounded-xl bg-[#1a1b20] flex items-center justify-between gap-3 border ${
                        participant.isHost ? 'border-[#62f9ee]/35' : 'border-[#343439]/40'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <Avatar
                            src={participant.avatar}
                            name={participant.name}
                            size="lg"
                            className={participant.isHost ? 'ring-2 ring-[#62f9ee]' : ''}
                          />
                          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#62f9ee] ring-2 ring-[#1a1b20]"></span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-semibold text-white truncate">
                              {isSelf ? `${participant.name} (Sen)` : participant.name}
                            </span>
                            {participant.isHost && (
                              <span className="px-1.5 py-0.5 rounded bg-[#7701d0] text-[#dcb8ff] text-[10px] font-bold shrink-0">
                                HOST
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-[#bacac7]">
                            {participant.isHost
                              ? 'Oda Yöneticisi • Kontrol Sahibi'
                              : participant.isSpeaking
                              ? 'Bağlı • Ses Açık'
                              : 'Bağlı • İzliyor'}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`material-symbols-outlined text-xs ${
                            participant.isSpeaking ? 'text-[#62f9ee]' : 'text-[#859491]'
                          }`}
                        >
                          {participant.isSpeaking ? 'graphic_eq' : 'mic_off'}
                        </span>
                      </div>
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="mt-1 w-full py-2.5 px-4 rounded-xl bg-[#1a1b20] hover:bg-[#292a2e] border border-dashed border-[#62f9ee]/40 text-[#62f9ee] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">person_add</span>
                  <span>Arkadaşını Davet Et (Kod: {roomData.pin || '7X9A24'})</span>
                </button>
              </div>
            )}

            {/* Tab 3: Shared Interactive Playlist Queue */}
            {activeTab === 'queue' && (
              <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 flex flex-col gap-3">
                {/* Add to Queue Form */}
                <form onSubmit={handleQueueSubmit} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs text-[#bacac7]">
                    <div className="flex items-center gap-2">
                      <span>İzleme Sırası ({queueItems.length} Video)</span>
                      {autoPlayQueue && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#62f9ee]/15 text-[#62f9ee] text-[9px] font-bold">
                          Oto-Geçiş Açık
                        </span>
                      )}
                    </div>
                    {queueUrlInput.trim() && (
                      <span
                        className={`text-[10px] font-semibold ${
                          queueParsedEmbed ? 'text-[#62f9ee]' : 'text-[#ffb4ab]'
                        }`}
                      >
                        {queueParsedEmbed ? queueParsedEmbed.providerLabel : 'Geçersiz Link'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex-1 flex items-center gap-2 bg-[#1a1b20] rounded-xl px-3 py-2 border border-[#343439]/60 focus-within:border-[#62f9ee]/60 min-w-0">
                      <span className="material-symbols-outlined text-[17px] text-[#dcb8ff] shrink-0">
                        playlist_add
                      </span>
                      <input
                        type="text"
                        value={queueUrlInput}
                        onChange={(e) => setQueueUrlInput(e.target.value)}
                        placeholder="YouTube, Vimeo veya Dailymotion linki..."
                        className="w-full bg-transparent text-base sm:text-sm text-white placeholder:text-[#859491] focus:outline-none min-w-0"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isAddingToQueue || !queueUrlInput.trim()}
                      className="shrink-0 min-h-[40px] px-3.5 rounded-xl bg-[#62f9ee] text-[#003734] font-label-md text-xs font-bold hover:bg-[#3cdcd1] active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {isAddingToQueue ? 'Ekleniyor...' : 'Ekle'}
                    </button>
                  </div>
                </form>

                {/* Host One-Click Next Video Button */}
                {queueItems.length > 0 && isHost && (
                  <button
                    type="button"
                    onClick={handlePlayNextFromQueue}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] text-[#0d0e12] text-xs font-bold shadow-[0_0_16px_rgba(98,249,238,0.35)] hover:brightness-105 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">skip_next</span>
                    <span className="truncate">Sıradakine Geç: {queueItems[0].title}</span>
                  </button>
                )}

                {/* Current Queue Items */}
                {queueItems.length === 0 ? (
                  <div className="p-5 rounded-2xl bg-[#1a1b20] border border-[#343439]/40 text-center flex flex-col items-center gap-2">
                    <span className="material-symbols-outlined text-3xl text-[#dcb8ff]/70">
                      queue_music
                    </span>
                    <p className="text-xs text-white font-semibold">İzleme sırası şu an boş</p>
                    <p className="text-[11px] text-[#bacac7]">
                      Yukarıya bir video linki yapıştırın veya aşağıdaki önerilerden sıraya ekleyin.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {queueItems.map((item, idx) => {
                      const canRemove = isHost || item.addedByUserId === currentUserId;
                      return (
                        <div
                          key={item.id}
                          className="p-2.5 rounded-xl bg-[#1a1b20] flex items-center justify-between gap-2.5 border border-[#343439]/40 hover:border-[#62f9ee]/35 transition-colors"
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span className="font-timecode text-xs font-bold text-[#62f9ee] w-5 shrink-0 text-center">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <div
                              className="w-14 h-9 rounded-lg bg-cover bg-center shrink-0 border border-[#343439]/50 bg-[#292a2e]"
                              style={{ backgroundImage: `url('${item.thumbnailUrl}')` }}
                            />
                            <div className="min-w-0 flex-1">
                              <h4 className="text-xs font-semibold text-white truncate">
                                {item.title}
                              </h4>
                              <p className="text-[10px] text-[#bacac7] mt-0.5 truncate">
                                {item.addedBy} • {item.providerLabel}
                                {item.duration ? ` • ${item.duration}` : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {isHost && (
                              <button
                                type="button"
                                onClick={() => handlePlaySpecificQueueItem(item)}
                                className="px-2 py-1 rounded-lg bg-[#62f9ee]/15 text-[#62f9ee] hover:bg-[#62f9ee]/25 text-[10px] font-bold flex items-center gap-0.5 cursor-pointer"
                                title="Şimdi Oynat"
                              >
                                <span className="material-symbols-outlined text-[14px]">
                                  play_arrow
                                </span>
                                <span>Oynat</span>
                              </button>
                            )}
                            {canRemove && (
                              <button
                                type="button"
                                onClick={() => handleRemoveQueueItem(item)}
                                aria-label="Sıradan Kaldır"
                                className="w-7 h-7 rounded-lg bg-[#292a2e] text-[#bacac7] hover:text-[#ffb4ab] flex items-center justify-center cursor-pointer"
                                title="Sıradan Kaldır"
                              >
                                <span className="material-symbols-outlined text-[15px]">close</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Quick Suggestions to Add to Queue */}
                <div className="pt-2 border-t border-[#343439]/40 flex flex-col gap-2">
                  <span className="text-[10px] text-[#859491] uppercase tracking-wider font-semibold">
                    Hızlı Sıraya Ekle (Telifsiz Açık Videolar)
                  </span>
                  {OPEN_YOUTUBE_PRESETS.map((preset) => (
                    <div
                      key={preset.id}
                      className="p-2.5 rounded-xl bg-[#14151a] flex items-center justify-between gap-2.5 border border-[#343439]/30"
                    >
                      <div className="min-w-0">
                        <h4 className="text-xs font-semibold text-[#e3e2e8] truncate">
                          {preset.title}
                        </h4>
                        <p className="text-[10px] text-[#859491] mt-0.5">
                          {preset.addedBy} • {preset.duration}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleAddToQueue(preset.url, preset.title, preset.duration)
                        }
                        className="shrink-0 px-2.5 py-1 rounded-lg bg-[#292a2e] hover:bg-[#343439] text-[#62f9ee] text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[14px]">add</span>
                        <span>Ekle</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* In-Room Settings Modal (Host only) */}
      {showSettingsModal && !isFullscreen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          onClick={() => !isSavingSettings && setShowSettingsModal(false)}
        >
          <form
            onSubmit={handleSaveRoomSettings}
            className="w-full max-w-md bg-[#1a1b20] border border-[#343439] rounded-2xl p-5 shadow-2xl flex flex-col gap-4 text-white max-h-[90vh] overflow-y-auto no-scrollbar"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#343439]/50">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#dcb8ff]">tune</span>
                <div>
                  <h3 className="font-headline-sm text-sm font-bold">Oda Ayarları</h3>
                  <p className="text-[10px] text-[#bacac7]">
                    Değişiklikler tüm katılımcılara anında uygulanır
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => setShowSettingsModal(false)}
                className="min-w-[40px] min-h-[40px] rounded-full bg-[#292a2e] flex items-center justify-center text-[#bacac7] hover:text-white active:scale-95 transition-transform cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] text-[#bacac7] font-semibold">Oda Başlığı</label>
              <input
                type="text"
                value={settingsTitle}
                onChange={(e) => setSettingsTitle(e.target.value)}
                placeholder="Örn: Akşam Sinema Gecesi"
                className="w-full bg-[#0d0e12] border border-[#343439] focus:border-[#62f9ee]/60 rounded-xl px-3 py-2 text-base sm:text-sm text-white focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] text-[#bacac7] font-semibold">Kategori</label>
              <div className="flex flex-wrap gap-1.5">
                {ROOM_CATEGORY_OPTIONS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSettingsCategory(cat)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                      settingsCategory === cat
                        ? 'bg-[#62f9ee]/20 text-[#62f9ee] border-[#62f9ee]/50'
                        : 'bg-[#292a2e] text-[#bacac7] border-[#343439]/60 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#0d0e12] border border-[#343439]/60 cursor-pointer">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white">Sadece Oda Sahibi Kontrolü</p>
                  <p className="text-[10px] text-[#bacac7] mt-0.5">
                    {settingsIsHostOnlyControl
                      ? 'Sadece sen videoyu duraklatıp sarabilirsin.'
                      : 'Odadaki tüm katılımcılar videoyu duraklatıp sarabilir.'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settingsIsHostOnlyControl}
                  onChange={(e) => setSettingsIsHostOnlyControl(e.target.checked)}
                  className="w-4 h-4 accent-[#62f9ee] shrink-0 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#0d0e12] border border-[#343439]/60 cursor-pointer">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white">Gizli Oda (PIN / Davet)</p>
                  <p className="text-[10px] text-[#bacac7] mt-0.5">
                    {settingsIsPrivate
                      ? 'Oda keşfette gizlenir; yalnızca PIN kodu veya davet linkiyle girilir.'
                      : 'Oda herkese açık olarak Ana Sayfa ve Arama ekranında listelenir.'}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settingsIsPrivate}
                  onChange={(e) => setSettingsIsPrivate(e.target.checked)}
                  className="w-4 h-4 accent-[#dcb8ff] shrink-0 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#0d0e12] border border-[#343439]/60 cursor-pointer">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white">Sesli Sohbet</p>
                  <p className="text-[10px] text-[#bacac7] mt-0.5">
                    Katılımcılar mikrofonlarını açıp sesli etkileşime katılabilir.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settingsIsVoiceEnabled}
                  onChange={(e) => setSettingsIsVoiceEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[#62f9ee] shrink-0 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#0d0e12] border border-[#343439]/60 cursor-pointer">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white">
                    Sıradaki Videoyu Otomatik Oynat
                  </p>
                  <p className="text-[10px] text-[#bacac7] mt-0.5">
                    Mevcut video bittiğinde izleme sırasındaki ilk video otomatik başlar.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settingsAutoPlayQueue}
                  onChange={(e) => setSettingsAutoPlayQueue(e.target.checked)}
                  className="w-4 h-4 accent-[#62f9ee] shrink-0 cursor-pointer"
                />
              </label>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={isSavingSettings}
                onClick={() => setShowSettingsModal(false)}
                className="flex-1 py-2 rounded-xl bg-[#292a2e] text-[#bacac7] hover:text-white text-xs font-semibold cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={isSavingSettings}
                className="flex-1 py-2 rounded-xl bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] text-[#00201e] text-xs font-bold shadow-md cursor-pointer hover:brightness-105 disabled:opacity-60"
              >
                {isSavingSettings ? 'Kaydediliyor...' : 'Ayarları Kaydet'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Room Confirmation Modal */}
      {showDeleteConfirmModal && !isFullscreen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          onClick={() => !isDeletingRoom && setShowDeleteConfirmModal(false)}
        >
          <div
            className="w-full max-w-sm bg-[#1a1b20] border border-red-500/30 rounded-2xl p-5 shadow-2xl flex flex-col gap-4 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-red-500/15 border border-red-500/30 flex items-center justify-center text-[#ffb4ab] shrink-0">
                <span className="material-symbols-outlined text-[20px]">delete_forever</span>
              </div>
              <div className="min-w-0">
                <h3 className="font-headline-sm text-sm font-bold text-white">
                  Odayı Silmek İstediğinize Emin Misiniz?
                </h3>
                <p className="font-body-sm text-xs text-[#bacac7] mt-1 leading-relaxed">
                  <span className="text-white font-semibold">"{roomData.title || 'Bu oda'}"</span>{' '}
                  hem Firebase veritabanından hem de Ana Sayfa ve Odalarım listelerinden kalıcı
                  olarak silinecektir.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isDeletingRoom}
                onClick={() => setShowDeleteConfirmModal(false)}
                className="px-4 py-2 rounded-xl bg-[#292a2e] text-[#e3e2e8] hover:bg-[#343439] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={isDeletingRoom}
                onClick={handleConfirmDeleteRoom}
                className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-400 text-white text-xs font-bold shadow-[0_0_14px_rgba(239,68,68,0.35)] transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[15px]">delete</span>
                <span>{isDeletingRoom ? 'Siliniyor...' : 'Evet, Odayı Sil'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Provider Video URL Switcher Modal (Host only) */}
      {showUrlModal && !isFullscreen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          onClick={() => setShowUrlModal(false)}
        >
          <div
            className="w-full max-w-md bg-[#1a1b20] border border-[#343439] rounded-2xl p-5 shadow-2xl flex flex-col gap-3 text-white max-h-[90vh] overflow-y-auto no-scrollbar"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#343439]/50">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[#62f9ee]">smart_display</span>
                <div className="min-w-0">
                  <h3 className="font-headline-sm text-sm font-bold truncate">Videoyu Değiştir</h3>
                  <span className="text-[10px] text-[#dcb8ff] font-semibold">
                    YouTube / Vimeo / Dailymotion Embed
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => setShowUrlModal(false)}
                className="min-w-[40px] min-h-[40px] rounded-full bg-[#292a2e] flex items-center justify-center text-[#bacac7] hover:text-white active:scale-95 transition-transform cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] text-[#bacac7] font-semibold">
                  YouTube / Vimeo / Dailymotion Video Linki
                </label>
                {customUrlInput.trim() && (
                  <span
                    className={`text-[10px] font-semibold ${
                      modalParsedEmbed ? 'text-[#62f9ee]' : 'text-[#ffb4ab]'
                    }`}
                  >
                    {modalParsedEmbed ? modalParsedEmbed.providerLabel : 'Geçersiz Link'}
                  </span>
                )}
              </div>
              <div className="relative flex items-center bg-[#0d0e12] rounded-xl px-3 py-2 border border-[#343439] focus-within:border-[#62f9ee]/60">
                <input
                  type="text"
                  value={customUrlInput}
                  onChange={(e) => setCustomUrlInput(e.target.value)}
                  placeholder="https://youtube.com/..., https://vimeo.com/..., https://dai.ly/..."
                  className="w-full bg-transparent text-base sm:text-sm text-white focus:outline-none placeholder:text-[#859491]"
                />
              </div>

              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                {QUICK_TEST_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setCustomUrlInput(preset.url);
                      setCustomTitleInput(preset.title);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer active:scale-95 border ${
                      customUrlInput.trim() === preset.url
                        ? 'bg-[#62f9ee]/20 text-[#62f9ee] border-[#62f9ee]/50'
                        : 'bg-[#292a2e] text-[#e3e2e8] border-[#343439]/60 hover:border-[#62f9ee]/40 hover:text-white'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[13px] text-[#62f9ee]">
                      {preset.icon}
                    </span>
                    <span>{preset.chipLabel}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-[#bacac7] font-semibold">
                Oda Başlığı (Boş bırakılırsa otomatik alınır)
              </label>
              <div className="relative flex items-center bg-[#0d0e12] rounded-xl px-3 py-2 border border-[#343439] focus-within:border-[#62f9ee]/60">
                <input
                  type="text"
                  value={customTitleInput}
                  onChange={(e) => setCustomTitleInput(e.target.value)}
                  placeholder="Örn: Akşam Watch Party"
                  className="w-full bg-transparent text-base sm:text-sm text-white focus:outline-none placeholder:text-[#859491]"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5 pt-1">
              <span className="text-[10px] text-[#859491] uppercase tracking-wider font-semibold">
                Telifsiz Açık Videolar
              </span>
              <div className="flex flex-col gap-1.5">
                {OPEN_YOUTUBE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setCustomUrlInput(preset.url);
                      setCustomTitleInput(preset.title);
                    }}
                    className="px-3 py-2 rounded-lg bg-[#292a2e] hover:bg-[#343439] text-left text-[11px] text-[#bacac7] hover:text-white flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span className="material-symbols-outlined text-[15px] text-[#62f9ee] shrink-0">
                        smart_display
                      </span>
                      <span className="truncate">{preset.title}</span>
                    </span>
                    <span className="font-timecode text-[10px] text-[#62f9ee] shrink-0">
                      {preset.duration}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowUrlModal(false)}
                className="flex-1 py-2 rounded-xl bg-[#292a2e] text-[#bacac7] hover:text-white text-xs font-semibold cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleApplyNewMediaUrl}
                className="flex-1 py-2 rounded-xl bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] text-[#00201e] text-xs font-bold shadow-md cursor-pointer hover:brightness-105"
              >
                Uygula &amp; Senkronize Et
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals remain cleanly mounted above */}
    </div>
  );
};
