import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChatMessage, Participant, QueueItem, WatchRoom } from '../types';
import {
  useFirebase,
  readRoomQueueFromStorage,
  writeRoomQueueToStorage
} from '../context/FirebaseContext';
import { collection, doc, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  DEFAULT_YOUTUBE_ID,
  DEFAULT_YOUTUBE_THUMBNAIL,
  DEFAULT_YOUTUBE_TITLE,
  DEFAULT_YOUTUBE_URL,
  OPEN_YOUTUBE_PRESETS,
  QUICK_TEST_PRESETS,
  copyTextToClipboard,
  fetchMediaTitle,
  getYouTubeEmbedUrl,
  parseMediaEmbedUrl
} from '../lib/youtube';
import { YouTubePlayer, YouTubePlayerHandle } from './YouTubePlayer';

interface LiveRoomScreenProps {
  roomId: string;
  onBack: () => void;
  onOpenSessionArchive: (sessionId: string) => void;
  onShowToast: (message: string) => void;
}

interface FloatingEmoji {
  id: number;
  emoji: string;
  xOffset: number;
}

const formatSeconds = (totalSec: number) => {
  const safe = Math.max(0, Math.floor(totalSec));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
};

export const LiveRoomScreen: React.FC<LiveRoomScreenProps> = ({
  roomId,
  onBack,
  onOpenSessionArchive: _onOpenSessionArchive,
  onShowToast
}) => {
  const {
    user,
    currentUserId,
    isGuest,
    userProfile,
    liveRooms,
    featuredHeroRoom,
    isUserRoomHost,
    updateRoomPlaybackInFirestore,
    updateRoomMediaUrlInFirestore,
    sendChatMessageInFirestore,
    sendReactionInFirestore,
    joinRoomPresenceInFirestore,
    leaveRoomPresenceInFirestore,
    addToRoomQueueInFirestore,
    removeFromRoomQueueInFirestore,
    deleteRoomFromFirestore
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
        timecode: '00:00:00',
        duration: '00:10:34',
        progressPercent: 0,
        category: 'Animasyon',
        pin: '7X9A2',
        videoUrl: DEFAULT_YOUTUBE_URL,
        mediaUrl: DEFAULT_YOUTUBE_URL,
        isLive: true,
        hasVoice: true,
        isPlaying: true,
        currentTime: 0,
        syncLatency: '<30ms'
      } as WatchRoom)
  );

  const [mediaUrl, setMediaUrl] = useState<string>(
    initialParsed ? initialParsed.canonicalUrl : DEFAULT_YOUTUBE_URL
  );
  const [quickUrlInput, setQuickUrlInput] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMicOn] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'participants' | 'queue'>('chat');
  const [showUrlModal, setShowUrlModal] = useState(false);
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [isDeletingRoom, setIsDeletingRoom] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [customTitleInput, setCustomTitleInput] = useState('');

  // Real-time Playback Sync State
  const [isPlaying, setIsPlaying] = useState<boolean>(initialRoom?.isPlaying ?? true);
  const [currentTime, setCurrentTime] = useState<number>(
    initialRoom?.currentTime ?? initialRoom?.currentTimeSec ?? 0
  );
  const [durationSec, setDurationSec] = useState<number>(initialRoom?.totalDurationSec || 634);
  const [isScrubbing, setIsScrubbing] = useState(false);

  // Real-time Participants, Chat, and Queue
  const [participants, setParticipants] = useState<Participant[]>([
    {
      id: currentUserId,
      name: userProfile.name,
      avatar: userProfile.avatar,
      roleBadge: userProfile.roleBadge,
      isHost: isUserRoomHost(initialRoom),
      isSpeaking: false
    }
  ]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [floatingEmojis, setFloatingEmojis] = useState<FloatingEmoji[]>([]);

  const [queueItems, setQueueItems] = useState<QueueItem[]>(() =>
    readRoomQueueFromStorage(roomId)
  );
  const [queueUrlInput, setQueueUrlInput] = useState('');
  const [isAddingToQueue, setIsAddingToQueue] = useState(false);

  const chatScrollRef = useRef<HTMLDivElement>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const videoContainerRef = useRef<HTMLElement>(null);
  const ytPlayerRef = useRef<YouTubePlayerHandle>(null);
  const mediaUrlRef = useRef<string>(mediaUrl);
  const hasLocalMediaEditRef = useRef<boolean>(false);

  const isHost = isUserRoomHost(roomData);
  const canControlPlayback = isHost || roomData.isHostOnlyControl === false;
  const isHostRef = useRef<boolean>(isHost);
  const canControlRef = useRef<boolean>(canControlPlayback);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const currentTimeRef = useRef<number>(currentTime);
  const durationSecRef = useRef<number>(durationSec);
  const lastSyncedTimeRef = useRef<number>(currentTime);
  const lastSyncWallClockRef = useRef<number>(Date.now());
  const lastHostWriteAtRef = useRef<number>(0);
  const ignoreIframeUntilRef = useRef<number>(0);
  const queueItemsRef = useRef<QueueItem[]>(queueItems);

  useEffect(() => {
    mediaUrlRef.current = mediaUrl;
  }, [mediaUrl]);

  useEffect(() => {
    isHostRef.current = isHost;
  }, [isHost]);

  useEffect(() => {
    canControlRef.current = canControlPlayback;
  }, [canControlPlayback]);

  useEffect(() => {
    queueItemsRef.current = queueItems;
  }, [queueItems]);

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
    hasLocalMediaEditRef.current = false;
    setQueueItems(readRoomQueueFromStorage(roomId));
  }, [roomId]);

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

  const pushPlaybackSync = useCallback(
    async (nextPlaying: boolean, nextTimeSec: number, overrideVideoUrl?: string) => {
      if (!canControlRef.current) return;
      const safeTime = Math.max(0, Math.round(nextTimeSec * 10) / 10);
      const dur = durationSecRef.current > 0 ? durationSecRef.current : 634;
      const pct = Math.min(100, Math.max(0, Math.round((safeTime / dur) * 100)));
      lastSyncedTimeRef.current = safeTime;
      lastSyncWallClockRef.current = Date.now();
      lastHostWriteAtRef.current = Date.now();
      await updateRoomPlaybackInFirestore(roomId, {
        isPlaying: nextPlaying,
        currentTime: safeTime,
        currentTimeSec: safeTime,
        timecode: formatSeconds(safeTime),
        progressPercent: pct,
        ...(overrideVideoUrl ? { videoUrl: overrideVideoUrl } : {})
      });
    },
    [roomId, updateRoomPlaybackInFirestore]
  );

  // Local smooth playback clock when playing (for non-YouTube embeds)
  useEffect(() => {
    if (activeEmbed.provider === 'youtube' || !isPlaying || isScrubbing) return;
    const timer = setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 1;
        return durationSecRef.current > 0 ? Math.min(durationSecRef.current, next) : next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeEmbed.provider, isPlaying, isScrubbing]);

  const handleYouTubeStateChange = useCallback(
    (playerState: number, curTime: number, dur: number) => {
      if (dur > 0) setDurationSec(dur);
      if (!isScrubbing && curTime >= 0) {
        setCurrentTime(curTime);
      }

      if (Date.now() < ignoreIframeUntilRef.current) return;

      if (
        canControlRef.current &&
        Date.now() - lastHostWriteAtRef.current > 700 &&
        (playerState === 1 || playerState === 2)
      ) {
        const derivedPlaying = playerState === 1;
        const expectedTime = isPlayingRef.current
          ? lastSyncedTimeRef.current + Math.max(0, (Date.now() - lastSyncWallClockRef.current) / 1000)
          : lastSyncedTimeRef.current;

        if (
          derivedPlaying !== isPlayingRef.current ||
          Math.abs(curTime - expectedTime) > 2.2
        ) {
          setIsPlaying(derivedPlaying);
          pushPlaybackSync(derivedPlaying, curTime);
        }
      }
    },
    [isScrubbing, pushPlaybackSync]
  );

  const handleYouTubeTimeTick = useCallback(
    (curTime: number, dur: number) => {
      if (dur > 0) setDurationSec(dur);
      if (!isScrubbing) {
        setCurrentTime(curTime);
      }
      if (
        canControlRef.current &&
        Date.now() >= ignoreIframeUntilRef.current &&
        Date.now() - lastHostWriteAtRef.current > 1500
      ) {
        const expectedTime = isPlayingRef.current
          ? lastSyncedTimeRef.current + Math.max(0, (Date.now() - lastSyncWallClockRef.current) / 1000)
          : lastSyncedTimeRef.current;

        // Only write to Firestore when an actual manual scrub/jump occurs (> 2.8s off expected clock)
        if (Math.abs(curTime - expectedTime) > 2.8) {
          pushPlaybackSync(isPlayingRef.current, curTime);
        }
      }
    },
    [isScrubbing, pushPlaybackSync]
  );

  // Keyboard shortcuts for controllers (Space: play/pause, Left/Right: -/+10s)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!canControlRef.current) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || target?.isContentEditable) return;

      if (e.code === 'Space') {
        e.preventDefault();
        const nextPlaying = !isPlayingRef.current;
        ignoreIframeUntilRef.current = Date.now() + 900;
        setIsPlaying(nextPlaying);
        if (parseMediaEmbedUrl(mediaUrlRef.current)?.provider === 'youtube') {
          if (nextPlaying) ytPlayerRef.current?.play();
          else ytPlayerRef.current?.pause();
        }
        void pushPlaybackSync(nextPlaying, currentTimeRef.current);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        const nextTime = Math.max(0, currentTimeRef.current - 10);
        ignoreIframeUntilRef.current = Date.now() + 900;
        setCurrentTime(nextTime);
        if (parseMediaEmbedUrl(mediaUrlRef.current)?.provider === 'youtube') {
          ytPlayerRef.current?.seekTo(nextTime);
        }
        void pushPlaybackSync(isPlayingRef.current, nextTime);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        const nextTime = Math.min(durationSecRef.current || 600, currentTimeRef.current + 10);
        ignoreIframeUntilRef.current = Date.now() + 900;
        setCurrentTime(nextTime);
        if (parseMediaEmbedUrl(mediaUrlRef.current)?.provider === 'youtube') {
          ytPlayerRef.current?.seekTo(nextTime);
        }
        void pushPlaybackSync(isPlayingRef.current, nextTime);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pushPlaybackSync]);

  // Listen to browser fullscreenchange events
  useEffect(() => {
    const handleFullscreenChange = () => {
      const docEl = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(docEl.fullscreenElement || docEl.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Subscribe to real-time room state (videoUrl, isPlaying, currentTime, updatedAt)
  useEffect(() => {
    if (!roomId) return;
    try {
      const roomDocRef = doc(db, 'rooms', roomId);
      const unsub = onSnapshot(roomDocRef, (snap) => {
        if (!snap.exists()) return;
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

        // Apply Host playback state to non-host participants (or if updated by another device)
        const updatedByOther = data.updatedBy && data.updatedBy !== currentUserId;
        if (!isHostRef.current || updatedByOther) {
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
            if (parseMediaEmbedUrl(mediaUrlRef.current)?.provider === 'youtube') {
              if (remotePlaying) {
                ytPlayerRef.current?.play();
              } else {
                ytPlayerRef.current?.pause();
              }
            }
          }

          if (
            typeof rawTime === 'number' &&
            Math.abs(currentTimeRef.current - targetTime) > 2.2
          ) {
            setCurrentTime(targetTime);
            lastSyncedTimeRef.current = targetTime;
            lastSyncWallClockRef.current = Date.now();
            if (parseMediaEmbedUrl(mediaUrlRef.current)?.provider === 'youtube') {
              ytPlayerRef.current?.seekTo(targetTime);
            }
          }
        }
      });
      return () => unsub();
    } catch {
      // Offline fallback
    }
  }, [roomId, currentUserId]);

  // Real-time Participant Presence: register self + heartbeat + subscribe to live participants
  useEffect(() => {
    if (!roomId) return;
    joinRoomPresenceInFirestore(roomId, isHost, isMicOn);
    const heartbeat = setInterval(() => {
      joinRoomPresenceInFirestore(roomId, isHost, isMicOn);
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
  }, [roomId, isHost, isMicOn, joinRoomPresenceInFirestore, leaveRoomPresenceInFirestore]);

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
              avatar:
                data.avatar ||
                `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(docSnap.id)}`,
              roleBadge: typeof data.roleBadge === 'string' ? data.roleBadge : undefined,
              isHost: Boolean(data.isHost) || docSnap.id === roomData.hostId,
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
                roleBadge: userProfile.roleBadge,
                isHost,
                isSpeaking: isMicOn,
                lastSeenAtMs: now
              },
              ...remoteList
            ];

        // Put Host first
        merged.sort((a, b) => Number(Boolean(b.isHost)) - Number(Boolean(a.isHost)));
        setParticipants(merged);
      },
      () => {
        setParticipants([
          {
            id: currentUserId,
            name: userProfile.name,
            avatar: userProfile.avatar,
            roleBadge: userProfile.roleBadge,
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
    userProfile.roleBadge,
    isHost,
    isMicOn,
    roomData.hostId
  ]);

  // Auto scroll chat whenever new messages arrive or chat tab is opened
  useEffect(() => {
    if (activeTab !== 'chat') return;
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    } else if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages, activeTab]);

  // Firestore real-time messages listener (no fake initial messages)
  useEffect(() => {
    if (!roomId) return;
    try {
      const messagesRef = collection(db, 'rooms', roomId, 'messages');
      const q = query(messagesRef, orderBy('createdAt', 'asc'));
      const unsub = onSnapshot(q, (snapshot) => {
        const remoteMsgs: ChatMessage[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          let createdAtLabel = '';
          if (typeof data.createdAt?.toDate === 'function') {
            const d: Date = data.createdAt.toDate();
            createdAtLabel = d.toLocaleTimeString('tr-TR', {
              hour: '2-digit',
              minute: '2-digit'
            });
          }
          return {
            id: docSnap.id,
            userId: data.userId || 'anon',
            userName: data.userName || 'İzleyici',
            userRole: data.userRole || 'Üye',
            timecode: data.timecode || '00:00',
            createdAtLabel: createdAtLabel || data.timecode || 'Şimdi',
            text: data.text || '',
            isPinned: data.isPinned || false,
            isSystem: data.isSystem || false
          };
        });
        setChatMessages(remoteMsgs);
      });
      return () => unsub();
    } catch {
      // Offline fallback
    }
  }, [roomId]);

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

  const spawnFloatingEmoji = useCallback((emoji: string) => {
    const newId = Date.now() + Math.random();
    const xOffset = Math.floor(Math.random() * 32) - 16;
    setFloatingEmojis((prev) => [...prev, { id: newId, emoji, xOffset }]);
    setTimeout(() => {
      setFloatingEmojis((prev) => prev.filter((item) => item.id !== newId));
    }, 1800);
  }, []);

  const triggerFloatingEmoji = (emoji: string) => {
    spawnFloatingEmoji(emoji);
    void sendReactionInFirestore(roomId, emoji);
  };

  // Subscribe to real-time emoji reactions from other participants
  useEffect(() => {
    if (!roomId) return;
    let isInitialBatch = true;
    const reactionsRef = collection(db, 'rooms', roomId, 'reactions');
    const unsub = onSnapshot(
      reactionsRef,
      (snapshot) => {
        if (isInitialBatch) {
          isInitialBatch = false;
          return;
        }
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const data = change.doc.data();
            if (data.userId !== currentUserId && typeof data.emoji === 'string') {
              spawnFloatingEmoji(data.emoji);
            }
          }
        });
      },
      () => {
        // Ignore reaction listener permission/offline errors
      }
    );
    return () => unsub();
  }, [roomId, currentUserId, spawnFloatingEmoji]);

  const switchToMediaUrl = async (rawUrl: string, newTitle?: string) => {
    if (!isHost) {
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
    currentTimeRef.current = 0;
    lastSyncedTimeRef.current = 0;
    lastSyncWallClockRef.current = Date.now();
    lastHostWriteAtRef.current = Date.now();
    ignoreIframeUntilRef.current = Date.now() + 1200;
    setMediaUrl(parsed.canonicalUrl);
    setCurrentTime(0);
    setIsPlaying(true);

    const nextCover = parsed.thumbnailUrl || undefined;
    setRoomData((prev) => ({
      ...prev,
      ...(newTitle ? { title: newTitle } : {}),
      videoUrl: parsed.canonicalUrl,
      mediaUrl: parsed.canonicalUrl,
      currentTime: 0,
      currentTimeSec: 0,
      isPlaying: true,
      ...(nextCover ? { coverImage: nextCover } : {}),
      tag: parsed.providerLabel
    }));
    await updateRoomMediaUrlInFirestore(roomId, parsed.canonicalUrl, newTitle, nextCover);
    onShowToast(`${parsed.providerLabel} yüklendi ve tüm katılımcılara senkronize edildi! 🎬`);
    return true;
  };

  const handleTogglePlay = async () => {
    if (!canControlPlayback) {
      onShowToast('Oynatma kontrolü yalnızca oda sahibindedir.');
      return;
    }
    const nextPlaying = !isPlaying;
    ignoreIframeUntilRef.current = Date.now() + 900;
    setIsPlaying(nextPlaying);
    if (activeEmbed.provider === 'youtube') {
      if (nextPlaying) {
        ytPlayerRef.current?.play();
      } else {
        ytPlayerRef.current?.pause();
      }
    }
    await pushPlaybackSync(nextPlaying, currentTimeRef.current);
  };

  const handleSeekTo = async (targetSec: number) => {
    if (!canControlPlayback) return;
    const clamped = Math.max(0, Math.min(durationSecRef.current || 600, targetSec));
    ignoreIframeUntilRef.current = Date.now() + 900;
    setCurrentTime(clamped);
    if (activeEmbed.provider === 'youtube') {
      ytPlayerRef.current?.seekTo(clamped);
    }
    await pushPlaybackSync(isPlayingRef.current, clamped);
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
    if (activeEmbed.provider === 'youtube') {
      ytPlayerRef.current?.seekTo(target);
      if (remotePlaying) {
        ytPlayerRef.current?.play();
      } else {
        ytPlayerRef.current?.pause();
      }
    }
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

  const handleCopyInvite = async () => {
    const roomPin = roomData.pin || '7X9A2';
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
    if (!inputText.trim()) return;

    const timeStr = formatSeconds(currentTime);
    const nowLabel = new Date().toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit'
    });
    const textVal = inputText.trim();
    const roleLabel: 'HOST' | 'Üye' | 'Misafir' = isHost ? 'HOST' : isGuest ? 'Misafir' : 'Üye';

    setInputText('');

    if (!user) {
      const localMsg: ChatMessage = {
        id: `msg-${Date.now()}`,
        userId: currentUserId,
        userName: userProfile.name,
        userRole: roleLabel,
        timecode: timeStr,
        createdAtLabel: nowLabel,
        text: textVal
      };
      setChatMessages((prev) => [...prev, localMsg]);
      return;
    }

    try {
      await sendChatMessageInFirestore(roomId, {
        text: textVal,
        timecode: timeStr,
        userRole: roleLabel
      });
    } catch (err) {
      console.warn('Could not sync message to Firestore:', err);
      setInputText(textVal);
      onShowToast('Mesaj gönderilemedi, lütfen tekrar deneyin.');
    }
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
      const fetchedTitle = presetTitle || (await fetchMediaTitle(parsed.canonicalUrl));
      const finalTitle = fetchedTitle || `${parsed.providerLabel} (${parsed.id})`;
      const added = await addToRoomQueueInFirestore(roomId, {
        title: finalTitle,
        videoUrl: parsed.canonicalUrl,
        thumbnailUrl: parsed.thumbnailUrl || DEFAULT_YOUTUBE_THUMBNAIL,
        providerLabel: parsed.providerLabel,
        duration: presetDuration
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
    const ok = await switchToMediaUrl(nextItem.videoUrl, nextItem.title);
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
    const ok = await switchToMediaUrl(item.videoUrl, item.title);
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
    if (!el) return;

    const docEl = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const activeFs = docEl.fullscreenElement || docEl.webkitFullscreenElement;

    try {
      if (!activeFs) {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
        }
        onShowToast('Tam ekran modu açıldı');
      } else {
        if (docEl.exitFullscreen) {
          await docEl.exitFullscreen();
        } else if (docEl.webkitExitFullscreen) {
          await docEl.webkitExitFullscreen();
        }
        onShowToast('Tam ekrandan çıkıldı');
      }
    } catch (err) {
      console.warn('Fullscreen API error:', err);
    }
  };

  const handleBackClick = async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
    }
    await leaveRoomPresenceInFirestore(roomId);
    onBack();
  };

  const handleConfirmDeleteRoom = async () => {
    if (!isHost || isDeletingRoom) return;
    setIsDeletingRoom(true);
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

  return (
    <div className="flex flex-col w-full pb-8 lg:pb-0 pt-16 min-h-screen bg-[#0d0e12] max-w-7xl mx-auto selection:bg-[#62f9ee] selection:text-[#00716b]">
      {/* DEDICATED ROOM TOP BAR */}
      {!isFullscreen && (
        <div className="px-3 py-2.5 bg-[#14151a] border-b border-[#343439]/50 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={handleBackClick}
              aria-label="Odadan Çık"
              className="w-8 h-8 rounded-full bg-[#292a2e] flex items-center justify-center text-white hover:text-[#62f9ee] hover:bg-[#343439] active:scale-90 transition-all cursor-pointer shrink-0"
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            </button>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#62f9ee]/20 text-[#62f9ee] text-[10px] font-bold shadow-[0_0_10px_rgba(98,249,238,0.2)] shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#62f9ee] animate-ping"></span>
                  CANLI ({participants.length})
                </span>
                <h2 className="font-headline-sm text-xs sm:text-sm font-bold text-white truncate">
                  {roomData.title || 'YouTube Watch Party'}
                </h2>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="material-symbols-outlined text-[#62f9ee] text-[13px]">smart_display</span>
                <span className="font-timecode text-[10px] text-[#3cdcd1] truncate">
                  Kod: {roomData.pin || '7X9A2'} • {isHost ? 'HOST (Sen)' : `Host: ${roomData.hostName}`}
                </span>
              </div>
            </div>
          </div>

          {/* Right Controls: Invite, Change Video (Host), Delete Room (Host), Fullscreen */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleCopyInvite}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#7701d0]/30 border border-[#dcb8ff]/35 text-[#dcb8ff] hover:bg-[#7701d0]/50 hover:text-white transition-colors text-[10px] font-bold cursor-pointer shrink-0"
              title="Oda kodunu ve davet bağlantısını kopyala"
              aria-label="Davet Et"
            >
              <span className="material-symbols-outlined text-[14px]">person_add</span>
              <span className="hidden sm:inline">Davet Et</span>
            </button>

            <button
              type="button"
              disabled={!isHost}
              onClick={() => {
                if (!isHost) {
                  onShowToast('Yalnızca oda sahibi (Host) videoyu değiştirebilir.');
                  return;
                }
                setCustomUrlInput(mediaUrl);
                setCustomTitleInput(roomData.title || '');
                setShowUrlModal(true);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[10px] font-bold transition-colors shrink-0 ${
                isHost
                  ? 'bg-[#292a2e] text-[#62f9ee] hover:bg-[#343439] cursor-pointer'
                  : 'bg-[#1f1f24] text-[#859491] opacity-45 cursor-not-allowed'
              }`}
              title={
                isHost
                  ? 'YouTube / Vimeo / Dailymotion Linkini Değiştir'
                  : 'Yalnızca oda sahibi (Host) video değiştirebilir'
              }
            >
              <span className="material-symbols-outlined text-[14px]">link</span>
              <span className="hidden sm:inline">Video Değiştir</span>
            </button>

            <button
              type="button"
              disabled={!isHost}
              onClick={() => {
                if (!isHost) {
                  onShowToast('Yalnızca oda sahibi (Host) odayı silebilir.');
                  return;
                }
                setShowDeleteConfirmModal(true);
              }}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full border text-[10px] font-bold transition-colors shrink-0 ${
                isHost
                  ? 'bg-red-500/15 border-red-500/35 text-[#ffb4ab] hover:bg-red-500/25 hover:text-white cursor-pointer'
                  : 'bg-[#1f1f24] border-[#343439]/30 text-[#859491] opacity-45 cursor-not-allowed'
              }`}
              title={isHost ? 'Odayı Sil' : 'Yalnızca oda sahibi (Host) odayı silebilir'}
              aria-label="Odayı Sil"
            >
              <span className="material-symbols-outlined text-[14px]">delete</span>
              <span className="hidden sm:inline">Odayı Sil</span>
            </button>

            <button
              type="button"
              aria-label="Tam Ekran"
              onClick={toggleFullscreen}
              className="w-8 h-8 rounded-full flex items-center justify-center bg-[#292a2e] text-[#e3e2e8] hover:text-[#62f9ee] hover:bg-[#343439] transition-colors cursor-pointer shrink-0"
              title="Tam Ekran"
            >
              <span className="material-symbols-outlined text-[18px]">fullscreen</span>
            </button>
          </div>
        </div>
      )}

      {/* MAIN CONTENT: Responsive Two-Column on Desktop (Video Left, Chat/Queue Right) */}
      <div className="flex flex-col lg:flex-row flex-1 min-h-0">
      <div className="flex flex-col lg:flex-1 min-w-0">
      {/* TOP HALF: Video Player Container (ONLY this element enters Fullscreen) */}
      <section
        ref={videoContainerRef}
        className={
          isFullscreen
            ? 'fixed inset-0 z-50 bg-black flex items-center justify-center overflow-hidden select-none'
            : 'relative w-full aspect-video overflow-hidden bg-black shadow-2xl select-none'
        }
        style={isFullscreen ? { width: '100vw', height: '100vh' } : undefined}
      >
        <div
          className={
            isFullscreen
              ? 'w-[100vw] h-[100vh] bg-black flex items-center justify-center'
              : 'w-full h-full bg-black flex items-center justify-center'
          }
        >
          {activeEmbed.provider === 'youtube' ? (
            <YouTubePlayer
              ref={ytPlayerRef}
              videoId={activeEmbed.id}
              shouldPlay={isPlaying}
              initialTime={currentTime}
              isFullscreen={isFullscreen}
              onStateChange={handleYouTubeStateChange}
              onTimeTick={handleYouTubeTimeTick}
              onUserUnlock={() => {
                if (!isHostRef.current) {
                  handleGuestResync();
                }
              }}
              onError={(_code, message) => {
                onShowToast(message);
              }}
              onEnded={() => {
                if (isHostRef.current && queueItemsRef.current.length > 0) {
                  void handlePlayNextFromQueue();
                }
              }}
            />
          ) : (
            <div className="relative w-full h-full">
              <iframe
                key={`${activeEmbed.provider}-${activeEmbed.id}`}
                src={activeEmbed.embedUrl}
                title={roomData.title || 'Watch Party Embed Player'}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen; web-share"
                allowFullScreen
                className={
                  isFullscreen
                    ? 'w-[100vw] h-[100vh] object-contain border-0'
                    : 'w-full h-full border-0'
                }
                style={
                  isFullscreen
                    ? { width: '100vw', height: '100vh', objectFit: 'contain' }
                    : undefined
                }
              />
              {!isFullscreen && (
                <div className="absolute top-2.5 left-2.5 z-10 px-2.5 py-1 rounded-full bg-black/75 border border-[#fce363]/40 text-[#fce363] text-[10px] font-semibold backdrop-blur-md pointer-events-none">
                  {activeEmbed.providerLabel} • Otomatik zaman senkronu yalnızca YouTube&apos;da desteklenir
                </div>
              )}
            </div>
          )}
        </div>

        {/* Exit Fullscreen Floating Control */}
        {isFullscreen && (
          <button
            type="button"
            aria-label="Tam Ekrandan Çık"
            onClick={toggleFullscreen}
            className="absolute top-4 right-4 z-30 w-10 h-10 rounded-full flex items-center justify-center bg-black/75 backdrop-blur-md text-white hover:text-[#62f9ee] border border-white/15 transition-colors cursor-pointer shadow-lg"
            title="Tam Ekrandan Çık"
          >
            <span className="material-symbols-outlined text-[20px]">fullscreen_exit</span>
          </button>
        )}
      </section>

      {/* REAL-TIME PLAYBACK SYNC CONTROL BAR (Hidden in Fullscreen) */}
      {!isFullscreen && (
        <div className="px-3 py-2 bg-[#14151a] border-b border-[#343439]/50 flex items-center justify-between gap-2.5">
          {canControlPlayback ? (
            <>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="w-7 h-7 rounded-full bg-[#62f9ee] text-[#003734] flex items-center justify-center shadow-[0_0_10px_rgba(98,249,238,0.35)] hover:brightness-105 active:scale-95 transition-all cursor-pointer"
                  title={isPlaying ? 'Duraklat ve Senkronize Et' : 'Oynat ve Senkronize Et'}
                >
                  <span className="material-symbols-outlined text-[17px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                    {isPlaying ? 'pause' : 'play_arrow'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSeekTo(currentTime - 10)}
                  className="w-7 h-7 rounded-full bg-[#292a2e] text-[#e3e2e8] hover:text-[#62f9ee] flex items-center justify-center transition-colors cursor-pointer"
                  title="10 saniye geri sar"
                >
                  <span className="material-symbols-outlined text-[16px]">replay_10</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSeekTo(currentTime + 10)}
                  className="w-7 h-7 rounded-full bg-[#292a2e] text-[#e3e2e8] hover:text-[#62f9ee] flex items-center justify-center transition-colors cursor-pointer"
                  title="10 saniye ileri sar"
                >
                  <span className="material-symbols-outlined text-[16px]">forward_10</span>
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
                className="shrink-0 px-2 py-1 rounded-full bg-[#292a2e] hover:bg-[#343439] text-[#3cdcd1] text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                title="Zamanı herkese zorla eşitle"
              >
                <span className="material-symbols-outlined text-[13px]">sync</span>
                <span className="hidden sm:inline">Senkronla</span>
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
                  <span className="font-timecode text-[#62f9ee]">{formatSeconds(currentTime)}</span>
                </span>
              </div>
              <button
                type="button"
                onClick={handleGuestResync}
                className="shrink-0 px-2.5 py-1 rounded-full bg-[#62f9ee]/15 border border-[#62f9ee]/40 text-[#62f9ee] hover:bg-[#62f9ee]/25 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[13px]">sync</span>
                <span>Host ile Eşitle</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Host-only Quick Multi-Provider URL Switcher + 1-Click Presets Bar */}
      {!isFullscreen && isHost && (
        <div className="px-3 py-2.5 bg-[#14151a] border-b border-[#343439]/50 flex flex-col gap-2">
          <form onSubmit={handleQuickUrlSubmit} className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 bg-[#0d0e12] rounded-xl px-2.5 py-1.5 border border-[#343439]/60 focus-within:border-[#62f9ee]/60 min-w-0">
              <span className="material-symbols-outlined text-[17px] text-[#62f9ee] shrink-0">
                smart_display
              </span>
              <input
                type="text"
                value={quickUrlInput}
                onChange={(e) => setQuickUrlInput(e.target.value)}
                placeholder="YouTube, Vimeo veya Dailymotion linki yapıştırın..."
                className="w-full bg-transparent text-xs text-white placeholder:text-[#859491] focus:outline-none min-w-0"
              />
            </div>
            <button
              type="submit"
              className="shrink-0 px-3 py-1.5 rounded-xl bg-[#62f9ee] text-[#003734] font-label-md text-xs font-bold hover:bg-[#3cdcd1] active:scale-95 transition-all cursor-pointer"
            >
              Yükle
            </button>
          </form>

          {/* 3 One-Click Copyright-Free Quick Select Chips */}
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
                  hem Firebase veritabanından hem de Ana Sayfa ve Odalarım listelerinden kalıcı olarak silinecektir.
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
                onClick={() => setShowUrlModal(false)}
                className="w-7 h-7 rounded-full bg-[#292a2e] flex items-center justify-center text-[#bacac7] hover:text-white cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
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
                  className="w-full bg-transparent text-xs text-white focus:outline-none placeholder:text-[#859491]"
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
                Oda Başlığı (İsteğe bağlı)
              </label>
              <div className="relative flex items-center bg-[#0d0e12] rounded-xl px-3 py-2 border border-[#343439] focus-within:border-[#62f9ee]/60">
                <input
                  type="text"
                  value={customTitleInput}
                  onChange={(e) => setCustomTitleInput(e.target.value)}
                  placeholder="Örn: Akşam Watch Party"
                  className="w-full bg-transparent text-xs text-white focus:outline-none placeholder:text-[#859491]"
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

      {/* BOTTOM HALF / RIGHT COLUMN: Dynamic Hangout Deck */}
      </div>
      {!isFullscreen && (
        <div className="flex flex-col flex-1 lg:flex-none lg:w-[380px] xl:w-[420px] lg:border-l lg:border-[#343439]/50 bg-[#0d0e12] lg:max-h-[calc(100vh-8rem)]">
          {/* Segmented Navigation Header */}
          <div className="flex items-center justify-around px-4 pt-1 bg-[#1a1b20]/60 backdrop-blur-md border-b border-[#343439]/40">
            <button
              onClick={() => setActiveTab('chat')}
              className={`relative flex items-center gap-1.5 pb-2 pt-1 font-label-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'chat' ? 'text-[#62f9ee]' : 'text-[#bacac7] hover:text-white'
              }`}
            >
              <span className="material-symbols-outlined text-[17px]">chat_bubble</span>
              <span>Canlı Sohbet</span>
              {activeTab === 'chat' && (
                <div className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-[#62f9ee] shadow-[0_0_8px_rgba(98,249,238,0.8)]"></div>
              )}
            </button>

            <button
              onClick={() => setActiveTab('participants')}
              className={`relative flex items-center gap-1.5 pb-2 pt-1 font-label-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'participants' ? 'text-[#62f9ee]' : 'text-[#bacac7] hover:text-white'
              }`}
            >
              <span className="material-symbols-outlined text-[17px]">group</span>
              <span>Katılımcılar ({participants.length})</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#dcb8ff]"></span>
              {activeTab === 'participants' && (
                <div className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-[#62f9ee] shadow-[0_0_8px_rgba(98,249,238,0.8)]"></div>
              )}
            </button>

            <button
              onClick={() => setActiveTab('queue')}
              className={`relative flex items-center gap-1.5 pb-2 pt-1 font-label-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'queue' ? 'text-[#62f9ee]' : 'text-[#bacac7] hover:text-white'
              }`}
            >
              <span className="material-symbols-outlined text-[17px]">playlist_play</span>
              <span>Sıradaki ({queueItems.length})</span>
              {activeTab === 'queue' && (
                <div className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-[#62f9ee] shadow-[0_0_8px_rgba(98,249,238,0.8)]"></div>
              )}
            </button>
          </div>

          {/* Active Real-Time Participant Avatar Quick-Strip */}
          <div className="flex items-center gap-3 px-4 py-2 bg-[#1a1b20]/40 overflow-x-auto no-scrollbar border-b border-[#343439]/30">
            {participants.map((participant) => {
              const isSelf = participant.id === currentUserId;
              return (
                <div key={participant.id} className="relative shrink-0 flex flex-col items-center gap-1">
                  <div
                    className={`relative w-10 h-10 rounded-full p-0.5 ${
                      participant.isHost
                        ? 'bg-gradient-to-tr from-[#62f9ee] to-[#7701d0] shadow-[0_0_12px_rgba(119,1,208,0.4)]'
                        : participant.isSpeaking
                        ? 'bg-[#62f9ee] shadow-[0_0_10px_rgba(98,249,238,0.6)] animate-pulse'
                        : 'bg-[#292a2e]'
                    }`}
                  >
                    <img
                      src={participant.avatar}
                      alt={participant.name}
                      className="w-full h-full rounded-full object-cover"
                    />
                    {participant.isHost && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#0d0e12] flex items-center justify-center text-[10px]">
                        👑
                      </span>
                    )}
                    {!participant.isHost && participant.isSpeaking && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#62f9ee] text-[#003734] flex items-center justify-center">
                        <span className="material-symbols-outlined text-[10px]">mic</span>
                      </span>
                    )}
                  </div>
                  <span
                    className={`font-label-sm text-[11px] truncate max-w-[54px] ${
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
              aria-label="Yeni Arkadaş Davet Et"
              onClick={handleCopyInvite}
              className="relative shrink-0 flex flex-col items-center gap-1 cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-full bg-[#292a2e]/80 group-hover:bg-[#343439] flex items-center justify-center text-[#62f9ee] transition-colors border border-dashed border-[#62f9ee]/40">
                <span className="material-symbols-outlined text-[20px]">person_add</span>
              </div>
              <span className="font-label-sm text-[11px] text-[#bacac7]">Davet</span>
            </button>
          </div>

          {/* Tab 1: Live Chat Stream */}
          {activeTab === 'chat' && (
            <div className="relative flex flex-col justify-between flex-1 min-h-[300px]">
              {/* Ambient Floating Emojis */}
              <div className="absolute right-4 bottom-16 top-0 w-16 pointer-events-none flex flex-col justify-end items-center overflow-hidden z-30">
                {floatingEmojis.map((item) => (
                  <div
                    key={item.id}
                    className="text-3xl my-1 pointer-events-none transition-all duration-1000 transform animate-bounce"
                    style={{
                      transform: `translateX(${item.xOffset}px) translateY(-40px)`,
                      filter: 'drop-shadow(0 0 10px rgba(98, 249, 238, 0.8))'
                    }}
                  >
                    {item.emoji}
                  </div>
                ))}
              </div>

              {/* Chat Messages List */}
              <div
                ref={chatScrollRef}
                className="flex-1 p-3 overflow-y-auto max-h-[340px] lg:max-h-none flex flex-col gap-2.5"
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

                    return (
                      <div
                        key={msg.id}
                        className={`flex items-start gap-1 max-w-[88%] ${
                          isCurrentUser ? 'ml-auto justify-end' : 'mr-auto justify-start'
                        }`}
                      >
                        <div
                          className={`flex flex-col px-3.5 py-2 rounded-2xl shadow-sm ${
                            isCurrentUser
                              ? 'bg-gradient-to-r from-[#62f9ee]/20 to-[#7701d0]/30 border border-[#62f9ee]/30 rounded-tr-sm'
                              : isMsgHost
                              ? 'bg-[#1a1b20] border border-[#7701d0]/40 rounded-tl-sm'
                              : 'bg-[#1a1b20] border border-[#343439]/30 rounded-tl-sm'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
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
                            {!isMsgHost && msg.userRole === 'Misafir' && (
                              <span className="px-1.5 py-0.5 rounded bg-[#292a2e] text-[#bacac7] text-[9px] font-semibold tracking-wider">
                                MİSAFİR
                              </span>
                            )}
                            <span className="font-timecode text-[10px] text-[#bacac7]">
                              {msg.createdAtLabel || msg.timecode}
                            </span>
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

              {/* Quick Reaction Bar */}
              <div className="flex items-center justify-between px-3 py-1.5 bg-[#1a1b20]/80 backdrop-blur-md border-t border-[#343439]/30">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#bacac7]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#62f9ee]"></span>
                  Canlı Tepkiler
                </span>

                <div className="flex items-center gap-1.5">
                  {['🍿', '🔥', '❤️', '🚀', '😮'].map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => triggerFloatingEmoji(emoji)}
                      className="w-8 h-8 rounded-full bg-[#292a2e]/80 hover:bg-[#343439] flex items-center justify-center text-sm hover:scale-125 active:scale-90 transition-all cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bottom Input & Send Dock */}
              <form
                onSubmit={handleSendMessage}
                className="p-3 bg-[#0d0e12] border-t border-[#343439]/30"
              >
                <div className="flex items-center gap-2 bg-[#292a2e]/70 backdrop-blur-xl px-3 py-1.5 rounded-full border border-[#343439]">
                  <button
                    type="button"
                    onClick={() => triggerFloatingEmoji('✨')}
                    aria-label="Emoji Seç"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#bacac7] hover:text-white transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      sentiment_satisfied
                    </span>
                  </button>
                  <input
                    className="flex-1 min-w-0 bg-transparent text-white placeholder:text-[#bacac7] font-body-md text-xs focus:outline-none"
                    id="room-chat-input"
                    placeholder="Bir şeyler yaz..."
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                  />
                  <button
                    aria-label="Mesaj Gönder"
                    type="submit"
                    className="w-9 h-9 rounded-full flex items-center justify-center bg-gradient-to-tr from-[#62f9ee] to-[#dcb8ff] text-[#003734] shadow-[0_0_14px_rgba(98,249,238,0.4)] transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">send</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Tab 2: Dynamic Real-Time Participants List */}
          {activeTab === 'participants' && (
            <div className="p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs text-[#bacac7]">
                <span>Odadaki Aktif Kullanıcılar ({participants.length})</span>
                <span className="text-[#62f9ee] flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#62f9ee] animate-pulse"></span>
                  Canlı Senkron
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
                        <img
                          src={participant.avatar}
                          alt={participant.name}
                          className={`w-10 h-10 rounded-full object-cover ${
                            participant.isHost ? 'ring-2 ring-[#62f9ee]' : ''
                          }`}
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
                          {!participant.isHost && participant.roleBadge === 'Misafir' && (
                            <span className="px-1.5 py-0.5 rounded bg-[#292a2e] text-[#bacac7] text-[10px] font-semibold shrink-0">
                              MİSAFİR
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
                <span>Arkadaşını Davet Et (Kod: {roomData.pin || '7X9A2'})</span>
              </button>
            </div>
          )}

          {/* Tab 3: Shared Interactive Playlist Queue */}
          {activeTab === 'queue' && (
            <div className="p-4 flex flex-col gap-3">
              {/* Add to Queue Form */}
              <form onSubmit={handleQueueSubmit} className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs text-[#bacac7]">
                  <span>İzleme Sırası ({queueItems.length} Video)</span>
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
                      placeholder="Sıraya eklenecek YouTube linkini yapıştırın..."
                      className="w-full bg-transparent text-xs text-white placeholder:text-[#859491] focus:outline-none min-w-0"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isAddingToQueue || !queueUrlInput.trim()}
                    className="shrink-0 px-3.5 py-2 rounded-xl bg-[#62f9ee] text-[#003734] font-label-md text-xs font-bold hover:bg-[#3cdcd1] active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isAddingToQueue ? 'Ekleniyor...' : 'Sıraya Ekle'}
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
                  <span>Sıradaki Videoya Geç: {queueItems[0].title}</span>
                </button>
              )}

              {/* Current Queue Items */}
              {queueItems.length === 0 ? (
                <div className="p-6 rounded-2xl bg-[#1a1b20] border border-[#343439]/40 text-center flex flex-col items-center gap-2">
                  <span className="material-symbols-outlined text-3xl text-[#dcb8ff]/70">
                    queue_music
                  </span>
                  <p className="text-xs text-white font-semibold">İzleme sırası şu an boş</p>
                  <p className="text-[11px] text-[#bacac7]">
                    Yukarıya bir YouTube linki yapıştırın veya aşağıdaki önerilerden sıraya ekleyin.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {queueItems.map((item, idx) => {
                    const canRemove = isHost || item.addedByUserId === currentUserId;
                    return (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-xl bg-[#1a1b20] flex items-center justify-between gap-3 border border-[#343439]/40 hover:border-[#62f9ee]/35 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <span className="font-timecode text-xs font-bold text-[#62f9ee] w-5 shrink-0 text-center">
                            0{idx + 1}
                          </span>
                          <div
                            className="w-16 h-10 rounded-lg bg-cover bg-center shrink-0 border border-[#343439]/50"
                            style={{ backgroundImage: `url('${item.thumbnailUrl}')` }}
                          />
                          <div className="min-w-0 flex-1">
                            <h4 className="text-xs font-semibold text-white truncate">
                              {item.title}
                            </h4>
                            <p className="text-[11px] text-[#bacac7] mt-0.5 truncate">
                              Ekleyen: {item.addedBy} • {item.providerLabel}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isHost && (
                            <button
                              type="button"
                              onClick={() => handlePlaySpecificQueueItem(item)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#62f9ee]/15 text-[#62f9ee] hover:bg-[#62f9ee]/25 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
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
                    className="p-2.5 rounded-xl bg-[#14151a] flex items-center justify-between gap-3 border border-[#343439]/30"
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
                      <span>Sıraya Ekle</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      </div>
    </div>
  );
};
