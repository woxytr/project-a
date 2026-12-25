import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  arrayUnion,
  onSnapshot,
  serverTimestamp,
  addDoc
} from 'firebase/firestore';
import {
  auth,
  db,
  signInWithGoogle,
  signInWithEmail,
  signUpWithEmail,
  resetPasswordWithEmail,
  updateAuthProfile,
  logoutUser,
  testConnection,
  logFirestoreWarning,
  OperationType
} from '../lib/firebase';
import {
  CURRENT_USER,
  FEATURED_HERO_ROOM,
  FRIENDS_LIST,
  INITIAL_NOTIFICATIONS,
  INITIAL_SESSION_ARCHIVES,
  LIVE_ROOMS
} from '../data/mockData';
import {
  ChatMessage,
  FriendUser,
  NotificationItem,
  QueueItem,
  SessionArchive,
  WatchRoom
} from '../types';
import {
  DEFAULT_YOUTUBE_THUMBNAIL,
  DEFAULT_YOUTUBE_URL,
  formatSeconds,
  parseMediaEmbedUrl,
  resolveRoomCoverImage
} from '../lib/youtube';
import { getImdbMetaForMediaUrl } from '../lib/imdb';

const CUSTOM_ROOMS_STORAGE_KEY = 'watchwith_custom_rooms_v1';
const ROOM_OVERRIDES_STORAGE_KEY = 'watchwith_room_overrides_v1';
const DELETED_ROOMS_STORAGE_KEY = 'watchwith_deleted_rooms_v1';
const GUEST_CLIENT_ID_STORAGE_KEY = 'watchwith_guest_client_id_v1';
const HOSTED_ROOMS_STORAGE_KEY = 'watchwith_hosted_room_ids_v1';
const ROOM_QUEUE_STORAGE_KEY = 'watchwith_room_queue_v1';
const ROOM_MESSAGES_STORAGE_KEY = 'watchwith_room_messages_v1';
const BOOKMARKS_STORAGE_KEY = 'watchwith_bookmarked_rooms_v1';
const SESSION_ARCHIVES_STORAGE_KEY = 'watchwith_session_archives_v1';
const FRIENDS_STORAGE_KEY = 'watchwith_friends_v1';
const NOTIFICATIONS_STORAGE_KEY = 'watchwith_notifications_v1';
const USER_PROFILE_STORAGE_KEY = 'watchwith_user_profile_v1';

function getOrCreateGuestClientId(): string {
  try {
    const existing = localStorage.getItem(GUEST_CLIENT_ID_STORAGE_KEY);
    if (existing) return existing;
    const created = `guest-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(GUEST_CLIENT_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return `guest-${Date.now()}`;
  }
}

function readStringArrayFromStorage(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function writeStringArrayToStorage(key: string, ids: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Ignore storage quota errors
  }
}

function readHostedRoomIdsFromStorage(): string[] {
  return readStringArrayFromStorage(HOSTED_ROOMS_STORAGE_KEY);
}

function writeHostedRoomIdsToStorage(ids: string[]) {
  writeStringArrayToStorage(HOSTED_ROOMS_STORAGE_KEY, ids);
}

function readDeletedRoomIdsFromStorage(): string[] {
  return readStringArrayFromStorage(DELETED_ROOMS_STORAGE_KEY);
}

function writeDeletedRoomIdsToStorage(ids: string[]) {
  writeStringArrayToStorage(DELETED_ROOMS_STORAGE_KEY, ids);
}

function readBookmarkedRoomIdsFromStorage(): string[] {
  return readStringArrayFromStorage(BOOKMARKS_STORAGE_KEY);
}

function writeBookmarkedRoomIdsToStorage(ids: string[]) {
  writeStringArrayToStorage(BOOKMARKS_STORAGE_KEY, ids);
}

export function readRoomQueueFromStorage(roomId: string): QueueItem[] {
  try {
    const raw = localStorage.getItem(ROOM_QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const list = parsed?.[roomId];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function writeRoomQueueToStorage(roomId: string, items: QueueItem[]) {
  try {
    const raw = localStorage.getItem(ROOM_QUEUE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const map = parsed && typeof parsed === 'object' ? parsed : {};
    map[roomId] = items;
    localStorage.setItem(ROOM_QUEUE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function readRoomMessagesFromStorage(roomId: string): ChatMessage[] {
  try {
    const raw = localStorage.getItem(ROOM_MESSAGES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const list = parsed?.[roomId];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function writeRoomMessagesToStorage(roomId: string, messages: ChatMessage[]) {
  try {
    const raw = localStorage.getItem(ROOM_MESSAGES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const map = parsed && typeof parsed === 'object' ? parsed : {};
    map[roomId] = messages.slice(-200);
    localStorage.setItem(ROOM_MESSAGES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function readSessionArchivesFromStorage(): SessionArchive[] {
  try {
    const raw = localStorage.getItem(SESSION_ARCHIVES_STORAGE_KEY);
    if (!raw) return INITIAL_SESSION_ARCHIVES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_SESSION_ARCHIVES;
    return parsed;
  } catch {
    return INITIAL_SESSION_ARCHIVES;
  }
}

function writeSessionArchivesToStorage(archives: SessionArchive[]) {
  try {
    localStorage.setItem(SESSION_ARCHIVES_STORAGE_KEY, JSON.stringify(archives.slice(0, 50)));
  } catch {
    // Ignore storage quota errors
  }
}

function readFriendsFromStorage(): FriendUser[] {
  try {
    const raw = localStorage.getItem(FRIENDS_STORAGE_KEY);
    if (!raw) return FRIENDS_LIST;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return FRIENDS_LIST;
    return parsed;
  } catch {
    return FRIENDS_LIST;
  }
}

function writeFriendsToStorage(friends: FriendUser[]) {
  try {
    localStorage.setItem(FRIENDS_STORAGE_KEY, JSON.stringify(friends));
  } catch {
    // Ignore storage quota errors
  }
}

function readNotificationsFromStorage(): NotificationItem[] {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (!raw) return INITIAL_NOTIFICATIONS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return INITIAL_NOTIFICATIONS;
    return parsed;
  } catch {
    return INITIAL_NOTIFICATIONS;
  }
}

function writeNotificationsToStorage(notifications: NotificationItem[]) {
  try {
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications));
  } catch {
    // Ignore storage quota errors
  }
}

function readStoredUserProfile(): typeof CURRENT_USER {
  try {
    const raw = localStorage.getItem(USER_PROFILE_STORAGE_KEY);
    if (!raw) return CURRENT_USER;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return {
        ...CURRENT_USER,
        ...parsed,
        stats: {
          ...CURRENT_USER.stats,
          ...(parsed.stats || {})
        }
      };
    }
    return CURRENT_USER;
  } catch {
    return CURRENT_USER;
  }
}

function writeStoredUserProfile(profile: typeof CURRENT_USER) {
  try {
    localStorage.setItem(USER_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

interface RoomOverride extends Partial<WatchRoom> {
  updatedAtMs?: number;
}

function readCustomRoomsFromStorage(): WatchRoom[] {
  try {
    const raw = localStorage.getItem(CUSTOM_ROOMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCustomRoomsToStorage(rooms: WatchRoom[]) {
  try {
    localStorage.setItem(CUSTOM_ROOMS_STORAGE_KEY, JSON.stringify(rooms));
  } catch {
    // Ignore storage quota errors
  }
}

function readRoomOverridesFromStorage(): Record<string, RoomOverride> {
  try {
    const raw = localStorage.getItem(ROOM_OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeRoomOverridesToStorage(overrides: Record<string, RoomOverride>) {
  try {
    localStorage.setItem(ROOM_OVERRIDES_STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    // Ignore storage quota errors
  }
}

function sanitizeRoomMediaAndCover(room: WatchRoom): WatchRoom {
  const rawUrl = room.mediaUrl || room.videoUrl || DEFAULT_YOUTUBE_URL;
  const parsed = parseMediaEmbedUrl(rawUrl);
  const resolvedMediaUrl = parsed?.canonicalUrl || rawUrl;
  return {
    ...room,
    mediaUrl: resolvedMediaUrl,
    videoUrl: resolvedMediaUrl,
    coverImage: resolveRoomCoverImage(resolvedMediaUrl, room.coverImage)
  };
}

function applyRoomOverride(room: WatchRoom, override?: RoomOverride): WatchRoom {
  if (!override) return sanitizeRoomMediaAndCover(room);
  const { updatedAtMs: _ts, ...rest } = override;
  const merged = { ...room, ...rest };
  return sanitizeRoomMediaAndCover(merged);
}

function buildMergedRooms(
  firestoreRooms: Array<WatchRoom & { _updatedAtMs?: number }>,
  extraDeletedIds: string[] = []
): { hero: WatchRoom; rooms: WatchRoom[] } {
  const customRooms = readCustomRoomsFromStorage();
  const overrides = readRoomOverridesFromStorage();
  const deletedSet = new Set([...readDeletedRoomIdsFromStorage(), ...extraDeletedIds]);

  const applyForRoom = (base: WatchRoom & { _updatedAtMs?: number }): WatchRoom => {
    const { _updatedAtMs, ...cleanBase } = base;
    const override = overrides[cleanBase.id];
    if (override && (!_updatedAtMs || (override.updatedAtMs ?? 0) >= _updatedAtMs)) {
      return applyRoomOverride(cleanBase, override);
    }
    return sanitizeRoomMediaAndCover(cleanBase);
  };

  const fsHero = firestoreRooms.find((r) => r.id === FEATURED_HERO_ROOM.id);
  const hero = applyForRoom(fsHero || FEATURED_HERO_ROOM);

  const roomMap = new Map<string, WatchRoom>();

  for (const cr of customRooms) {
    if (cr.id !== FEATURED_HERO_ROOM.id && !deletedSet.has(cr.id)) {
      roomMap.set(cr.id, applyForRoom(cr));
    }
  }

  for (const fr of firestoreRooms) {
    if (fr.id !== FEATURED_HERO_ROOM.id && !deletedSet.has(fr.id)) {
      roomMap.set(fr.id, applyForRoom(fr));
    }
  }

  for (const lr of LIVE_ROOMS) {
    if (!roomMap.has(lr.id) && !deletedSet.has(lr.id)) {
      roomMap.set(lr.id, applyForRoom(lr));
    }
  }

  return { hero, rooms: Array.from(roomMap.values()) };
}

interface ProfileUpdates {
  name?: string;
  username?: string;
  location?: string;
  bio?: string;
}

interface RoomSettingsUpdates {
  title?: string;
  category?: string;
  isPrivate?: boolean;
  isVoiceEnabled?: boolean;
  isHostOnlyControl?: boolean;
}

interface FirebaseContextType {
  user: User | null;
  currentUserId: string;
  isAuthReady: boolean;
  login: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  registerWithEmail: (email: string, pass: string, displayName: string, username?: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  userProfile: typeof CURRENT_USER;
  updateBio: (newBio: string) => Promise<void>;
  updateUserProfile: (updates: ProfileUpdates) => Promise<void>;
  isUserRoomHost: (room?: Partial<WatchRoom> | null) => boolean;
  createRoomInFirestore: (roomData: Partial<WatchRoom>) => Promise<string>;
  updateRoomPlaybackInFirestore: (
    roomId: string,
    updates: {
      isPlaying?: boolean;
      currentTime?: number;
      currentTimeSec?: number;
      timecode?: string;
      duration?: string;
      totalDurationSec?: number;
      progressPercent?: number;
      videoUrl?: string;
    }
  ) => Promise<void>;
  updateRoomMediaUrlInFirestore: (
    roomId: string,
    newMediaUrl: string,
    newTitle?: string,
    newCoverImage?: string
  ) => Promise<void>;
  updateRoomSettingsInFirestore: (roomId: string, updates: RoomSettingsUpdates) => Promise<void>;
  sendChatMessageInFirestore: (
    roomId: string,
    message: {
      text: string;
      timecode: string;
      userRole?: string;
      clientId?: string;
      createdAtMs?: number;
    }
  ) => Promise<string | null>;
  togglePinChatMessageInFirestore: (
    roomId: string,
    messageId: string,
    isPinned: boolean
  ) => Promise<void>;
  deleteChatMessageInFirestore: (roomId: string, messageId: string) => Promise<void>;
  sendRoomReactionInFirestore: (roomId: string, emoji: string) => Promise<void>;
  joinRoomPresenceInFirestore: (
    roomId: string,
    isHost: boolean,
    isSpeaking: boolean
  ) => Promise<void>;
  leaveRoomPresenceInFirestore: (roomId: string) => Promise<void>;
  addToRoomQueueInFirestore: (
    roomId: string,
    item: Omit<QueueItem, 'id' | 'addedBy' | 'addedByUserId' | 'createdAtMs'>
  ) => Promise<QueueItem>;
  removeFromRoomQueueInFirestore: (roomId: string, itemId: string) => Promise<void>;
  deleteRoomFromFirestore: (roomId: string) => Promise<void>;
  bookmarkedRoomIds: string[];
  toggleBookmarkRoom: (roomId: string) => Promise<boolean>;
  sessionArchives: SessionArchive[];
  saveSessionArchive: (archive: SessionArchive) => Promise<void>;
  friends: FriendUser[];
  notifications: NotificationItem[];
  unreadNotificationCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  acceptFriendRequest: (notificationId: string) => Promise<void>;
  deletedRoomIds: string[];
  hostedRoomIds: string[];
  liveRooms: WatchRoom[];
  featuredHeroRoom: WatchRoom;
  isAuthModalOpen: boolean;
  authModalMode: 'signin' | 'signup';
  openAuthModal: (mode?: 'signin' | 'signup') => void;
  closeAuthModal: () => void;
}

const FirebaseContext = createContext<FirebaseContextType | undefined>(undefined);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialMerged = buildMergedRooms([]);

  const [user, setUser] = useState<User | null>(null);
  const [guestClientId] = useState<string>(() => getOrCreateGuestClientId());
  const [hostedRoomIds, setHostedRoomIds] = useState<string[]>(() =>
    readHostedRoomIdsFromStorage()
  );
  const [bookmarkedRoomIds, setBookmarkedRoomIds] = useState<string[]>(() =>
    readBookmarkedRoomIdsFromStorage()
  );
  const [sessionArchives, setSessionArchives] = useState<SessionArchive[]>(() =>
    readSessionArchivesFromStorage()
  );
  const [friends, setFriends] = useState<FriendUser[]>(() => readFriendsFromStorage());
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    readNotificationsFromStorage()
  );
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<typeof CURRENT_USER>(() =>
    readStoredUserProfile()
  );
  const [deletedRoomIds, setDeletedRoomIds] = useState<string[]>(() =>
    readDeletedRoomIdsFromStorage()
  );
  const [liveRooms, setLiveRooms] = useState<WatchRoom[]>(initialMerged.rooms);
  const [featuredHeroRoom, setFeaturedHeroRoom] = useState<WatchRoom>(initialMerged.hero);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');

  const currentUserId = user ? user.uid : guestClientId;
  const unreadNotificationCount = notifications.filter((n) => !n.read).length;

  const isUserRoomHost = useCallback(
    (room?: Partial<WatchRoom> | null) => {
      if (!room) return false;
      if (room.id && hostedRoomIds.includes(room.id)) return true;
      if (room.hostId) return room.hostId === currentUserId;
      return !room.id?.startsWith('room-');
    },
    [currentUserId, hostedRoomIds]
  );

  useEffect(() => {
    testConnection();
  }, []);

  // Listen to Auth State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setIsAuthReady(true);

      if (firebaseUser) {
        const userRef = doc(db, 'users', firebaseUser.uid);
        try {
          const snapshot = await getDoc(userRef);
          if (snapshot.exists()) {
            const data = snapshot.data();
            if (Array.isArray(data.deletedRoomIds) && data.deletedRoomIds.length > 0) {
              const remoteDeleted = data.deletedRoomIds.filter(
                (id: unknown): id is string => typeof id === 'string'
              );
              const combined = Array.from(
                new Set([...readDeletedRoomIdsFromStorage(), ...remoteDeleted])
              );
              writeDeletedRoomIdsToStorage(combined);
              setDeletedRoomIds(combined);
              setLiveRooms((prev) => prev.filter((r) => !combined.includes(r.id)));
            }

            if (Array.isArray(data.bookmarkedRoomIds)) {
              const remoteBookmarks = data.bookmarkedRoomIds.filter(
                (id: unknown): id is string => typeof id === 'string'
              );
              const combinedBookmarks = Array.from(
                new Set([...readBookmarkedRoomIdsFromStorage(), ...remoteBookmarks])
              );
              writeBookmarkedRoomIdsToStorage(combinedBookmarks);
              setBookmarkedRoomIds(combinedBookmarks);
            }

            setUserProfile((prev) => {
              const nextProfile = {
                ...prev,
                id: firebaseUser.uid,
                name: data.displayName || firebaseUser.displayName || prev.name,
                avatar: data.photoURL || firebaseUser.photoURL || '',
                bio: data.bio || prev.bio,
                username: data.username || prev.username,
                location: data.location || prev.location
              };
              writeStoredUserProfile(nextProfile);
              return nextProfile;
            });
          } else {
            const handle = `@${(firebaseUser.displayName || 'cinephile')
              .toLowerCase()
              .replace(/\s+/g, '')}`;
            await setDoc(userRef, {
              id: firebaseUser.uid,
              displayName: firebaseUser.displayName || CURRENT_USER.name,
              email: firebaseUser.email || '',
              photoURL: firebaseUser.photoURL || '',
              username: handle,
              bio: CURRENT_USER.bio,
              isPro: true,
              roleBadge: 'VIP Sinefil',
              location: CURRENT_USER.location,
              totalHoursWatched: CURRENT_USER.stats.totalHoursWatched,
              roomsManaged: CURRENT_USER.stats.roomsManaged,
              friendsCount: friends.length,
              bookmarkedRoomIds: readBookmarkedRoomIdsFromStorage(),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            });
            setUserProfile((prev) => {
              const nextProfile = {
                ...prev,
                id: firebaseUser.uid,
                name: firebaseUser.displayName || prev.name,
                avatar: firebaseUser.photoURL || '',
                username: handle
              };
              writeStoredUserProfile(nextProfile);
              return nextProfile;
            });
          }

          // Load user's saved session archives from Firestore subcollection
          try {
            const sessionsSnap = await getDocs(collection(db, 'users', firebaseUser.uid, 'sessions'));
            if (!sessionsSnap.empty) {
              const remoteArchives: SessionArchive[] = sessionsSnap.docs.map((docSnap) => {
                const d = docSnap.data() as SessionArchive;
                return { ...d, id: docSnap.id };
              });
              setSessionArchives((prev) => {
                const map = new Map<string, SessionArchive>();
                for (const item of [...remoteArchives, ...prev]) {
                  map.set(item.id, item);
                }
                const merged = Array.from(map.values()).sort(
                  (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
                );
                writeSessionArchivesToStorage(merged);
                return merged;
              });
            }
          } catch (sessErr) {
            logFirestoreWarning(sessErr, OperationType.LIST, `users/${firebaseUser.uid}/sessions`);
          }
        } catch (err) {
          logFirestoreWarning(err, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } else {
        setUserProfile(readStoredUserProfile());
      }
    });

    return () => unsubscribe();
  }, []);

  // Listen to live rooms from Firestore and merge with localStorage & defaults
  useEffect(() => {
    const roomsCol = collection(db, 'rooms');
    const unsub = onSnapshot(
      roomsCol,
      (snapshot) => {
        const firestoreRooms: Array<WatchRoom & { _updatedAtMs?: number }> = snapshot.docs.map(
          (docSnap) => {
            const data = docSnap.data();
            const rawMediaUrl: string =
              data.videoUrl || data.mediaUrl || data.url || data.videoId || DEFAULT_YOUTUBE_URL;
            const parsed = parseMediaEmbedUrl(rawMediaUrl);
            const mediaUrl = parsed?.canonicalUrl || rawMediaUrl;
            const updatedAtMs =
              typeof data.updatedAt?.toMillis === 'function' ? data.updatedAt.toMillis() : 0;
            const currentTime =
              typeof data.currentTime === 'number'
                ? data.currentTime
                : typeof data.currentTimeSec === 'number'
                ? data.currentTimeSec
                : 0;

            return {
              id: docSnap.id,
              title: data.title || 'İsimsiz Oda',
              subtitle: data.subtitle || '',
              tag: data.tag || parsed?.providerLabel || 'YouTube Embed',
              hostId: data.hostId || undefined,
              hostName: data.hostName || 'Host',
              hostAvatar: data.hostAvatar || undefined,
              hostInitials: data.hostInitials || 'WW',
              isVerified: Boolean(data.isVerified),
              coverImage: resolveRoomCoverImage(mediaUrl, data.coverImage),
              viewersCount: data.viewersCount || 1,
              timecode: data.timecode || '00:00:00',
              duration: data.duration || '00:10:34',
              totalDurationSec:
                typeof data.totalDurationSec === 'number' ? data.totalDurationSec : undefined,
              progressPercent: data.progressPercent || 0,
              category: data.category || 'Animasyon',
              pin: data.pin || '7X9A24',
              videoUrl: mediaUrl,
              mediaUrl,
              isLive: data.isLive ?? true,
              hasVoice: data.isVoiceEnabled ?? true,
              isPrivate: Boolean(data.isPrivate),
              isVoiceEnabled: data.isVoiceEnabled ?? true,
              isHostOnlyControl: data.isHostOnlyControl ?? true,
              isPlaying: data.isPlaying,
              currentTime,
              currentTimeSec: currentTime,
              updatedAtMs,
              updatedBy: data.updatedBy || undefined,
              syncLatency: data.syncLatency || '<40ms',
              ...(typeof data.imdbRating === 'number' ? { imdbRating: data.imdbRating } : {}),
              ...(typeof data.imdbId === 'string' && data.imdbId ? { imdbId: data.imdbId } : {}),
              _updatedAtMs: updatedAtMs
            };
          }
        );

        const merged = buildMergedRooms(firestoreRooms);
        setFeaturedHeroRoom(merged.hero);
        setLiveRooms(merged.rooms);
      },
      (error) => {
        logFirestoreWarning(error, OperationType.LIST, 'rooms');
        const merged = buildMergedRooms([]);
        setFeaturedHeroRoom(merged.hero);
        setLiveRooms(merged.rooms);
      }
    );

    return () => unsub();
  }, []);

  const login = async () => {
    await signInWithGoogle();
  };

  const loginWithEmail = async (email: string, pass: string) => {
    await signInWithEmail(email, pass);
  };

  const resetPassword = async (email: string) => {
    await resetPasswordWithEmail(email);
  };

  const registerWithEmail = async (
    email: string,
    pass: string,
    displayName: string,
    username?: string
  ) => {
    const newUser = await signUpWithEmail(email, pass, displayName);
    if (newUser) {
      const userRef = doc(db, 'users', newUser.uid);
      const handle = username
        ? `@${username.replace(/^@/, '')}`
        : `@${(displayName || 'cinephile').toLowerCase().replace(/\s+/g, '')}`;
      const initialProfile = {
        id: newUser.uid,
        displayName: displayName || 'Yeni Sinefil',
        email: newUser.email || email,
        photoURL: newUser.photoURL || '',
        username: handle,
        bio: '🍿 WatchWith ile senkronize video izliyor',
        isPro: false,
        roleBadge: 'Sinefil',
        location: 'İstanbul, TR',
        totalHoursWatched: '0s',
        roomsManaged: 0,
        friendsCount: friends.length,
        bookmarkedRoomIds: readBookmarkedRoomIdsFromStorage(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      try {
        await setDoc(userRef, initialProfile);
      } catch (err) {
        logFirestoreWarning(err, OperationType.CREATE, `users/${newUser.uid}`);
      }
      setUserProfile((prev) => {
        const next = {
          ...prev,
          id: newUser.uid,
          name: displayName || 'Yeni Sinefil',
          avatar: initialProfile.photoURL,
          username: handle,
          bio: initialProfile.bio
        };
        writeStoredUserProfile(next);
        return next;
      });
    }
  };

  const logout = async () => {
    await logoutUser();
  };

  const openAuthModal = (mode: 'signin' | 'signup' = 'signin') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const updateUserProfile = useCallback(
    async (updates: ProfileUpdates) => {
      const normalizedUsername =
        updates.username !== undefined
          ? updates.username.trim().startsWith('@')
            ? updates.username.trim()
            : `@${updates.username.trim()}`
          : undefined;

      setUserProfile((prev) => {
        const next = {
          ...prev,
          ...(updates.name !== undefined && updates.name.trim() ? { name: updates.name.trim() } : {}),
          ...(normalizedUsername && normalizedUsername !== '@' ? { username: normalizedUsername } : {}),
          ...(updates.location !== undefined ? { location: updates.location.trim() } : {}),
          ...(updates.bio !== undefined ? { bio: updates.bio } : {})
        };
        writeStoredUserProfile(next);
        return next;
      });

      if (user) {
        if (updates.name !== undefined && updates.name.trim()) {
          await updateAuthProfile(updates.name.trim());
        }
        const userRef = doc(db, 'users', user.uid);
        try {
          await setDoc(
            userRef,
            {
              ...(updates.name !== undefined && updates.name.trim()
                ? { displayName: updates.name.trim() }
                : {}),
              ...(normalizedUsername && normalizedUsername !== '@'
                ? { username: normalizedUsername }
                : {}),
              ...(updates.location !== undefined ? { location: updates.location.trim() } : {}),
              ...(updates.bio !== undefined ? { bio: updates.bio } : {}),
              updatedAt: serverTimestamp()
            },
            { merge: true }
          );
        } catch (err) {
          logFirestoreWarning(err, OperationType.UPDATE, `users/${user.uid}`);
        }
      }
    },
    [user]
  );

  const updateBio = useCallback(
    async (newBio: string) => {
      await updateUserProfile({ bio: newBio });
    },
    [updateUserProfile]
  );

  const toggleBookmarkRoom = useCallback(
    async (roomId: string): Promise<boolean> => {
      let isNowBookmarked = false;
      setBookmarkedRoomIds((prev) => {
        const exists = prev.includes(roomId);
        isNowBookmarked = !exists;
        const next = exists ? prev.filter((id) => id !== roomId) : [...prev, roomId];
        writeBookmarkedRoomIdsToStorage(next);
        if (user) {
          setDoc(
            doc(db, 'users', user.uid),
            { bookmarkedRoomIds: next, updatedAt: serverTimestamp() },
            { merge: true }
          ).catch((err) => logFirestoreWarning(err, OperationType.UPDATE, `users/${user.uid}`));
        }
        return next;
      });
      return isNowBookmarked;
    },
    [user]
  );

  const saveSessionArchive = useCallback(
    async (archive: SessionArchive) => {
      const normalized: SessionArchive = {
        ...archive,
        createdAtMs: archive.createdAtMs || Date.now()
      };
      setSessionArchives((prev) => {
        const next = [normalized, ...prev.filter((s) => s.id !== normalized.id)];
        writeSessionArchivesToStorage(next);
        return next;
      });

      if (user) {
        try {
          await setDoc(doc(db, 'users', user.uid, 'sessions', normalized.id), {
            ...normalized,
            userId: user.uid,
            createdAt: serverTimestamp()
          });
        } catch (err) {
          logFirestoreWarning(
            err,
            OperationType.CREATE,
            `users/${user.uid}/sessions/${normalized.id}`
          );
        }
      }
    },
    [user]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      writeNotificationsToStorage(next);
      return next;
    });
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      writeNotificationsToStorage(next);
      return next;
    });
  }, []);

  const acceptFriendRequest = useCallback(
    async (notificationId: string) => {
      const target = notifications.find((n) => n.id === notificationId);
      setNotifications((prev) => {
        const next = prev.map((n) =>
          n.id === notificationId ? { ...n, read: true, accepted: true } : n
        );
        writeNotificationsToStorage(next);
        return next;
      });

      if (target && target.type === 'friend_request' && target.senderName) {
        const senderId = target.senderName.toLowerCase().replace(/[^a-z0-9]/g, '') || `friend-${Date.now()}`;
        setFriends((prev) => {
          if (prev.some((f) => f.id === senderId || f.name === target.senderName)) {
            return prev;
          }
          const newFriend: FriendUser = {
            id: senderId,
            name: target.senderName!,
            avatar: target.senderAvatar || '',
            status: 'online',
            statusText: 'Çevrim İçi • Yeni Arkadaş',
            groupName: 'Açık Sinema Kulübü'
          };
          const next = [newFriend, ...prev];
          writeFriendsToStorage(next);
          setUserProfile((p) => {
            const updatedProfile = {
              ...p,
              stats: { ...p.stats, friendsCount: next.length }
            };
            writeStoredUserProfile(updatedProfile);
            return updatedProfile;
          });
          if (user) {
            setDoc(
              doc(db, 'users', user.uid),
              { friendsCount: next.length, updatedAt: serverTimestamp() },
              { merge: true }
            ).catch((err) => logFirestoreWarning(err, OperationType.UPDATE, `users/${user.uid}`));
          }
          return next;
        });
      }
    },
    [notifications, user]
  );

  const createRoomInFirestore = useCallback(
    async (roomData: Partial<WatchRoom>): Promise<string> => {
      const roomId = `room-${Date.now()}`;
      const rawMediaUrl = roomData.mediaUrl || roomData.videoUrl || DEFAULT_YOUTUBE_URL;
      const parsed = parseMediaEmbedUrl(rawMediaUrl);
      const resolvedMediaUrl = parsed?.canonicalUrl || rawMediaUrl;
      const resolvedCoverImage = resolveRoomCoverImage(resolvedMediaUrl, roomData.coverImage);
      const resolvedTag = roomData.tag || parsed?.providerLabel || 'YouTube Embed';
      const generatedPin =
        roomData.pin ||
        Math.random()
          .toString(36)
          .substring(2, 8)
          .toUpperCase();

      const resolvedTotalDurationSec =
        typeof roomData.totalDurationSec === 'number' && roomData.totalDurationSec > 0
          ? Math.round(roomData.totalDurationSec)
          : 634;
      const resolvedDuration = roomData.duration?.trim() || formatSeconds(resolvedTotalDurationSec);
      const detectedImdb = getImdbMetaForMediaUrl(resolvedMediaUrl);
      const resolvedImdbRating =
        typeof roomData.imdbRating === 'number' && Number.isFinite(roomData.imdbRating)
          ? roomData.imdbRating
          : detectedImdb?.imdbRating;
      const resolvedImdbId = roomData.imdbId?.trim() || detectedImdb?.imdbId;

      const roomPayload = {
        id: roomId,
        title: roomData.title || 'Özel Watch Party',
        subtitle: roomData.subtitle || `${userProfile.name} ile senkron izleme`,
        tag: resolvedTag,
        hostId: currentUserId,
        hostName: userProfile.name,
        hostAvatar: userProfile.avatar,
        hostInitials: userProfile.name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2)
          .toUpperCase(),
        isVerified: true,
        coverImage: resolvedCoverImage,
        viewersCount: 1,
        timecode: '00:00:00',
        currentTime: 0,
        currentTimeSec: 0,
        duration: resolvedDuration,
        totalDurationSec: resolvedTotalDurationSec,
        progressPercent: 0,
        category: roomData.category || 'Animasyon',
        pin: generatedPin,
        isPrivate: roomData.isPrivate ?? true,
        isVoiceEnabled: roomData.isVoiceEnabled ?? true,
        isHostOnlyControl: roomData.isHostOnlyControl ?? true,
        isPlaying: true,
        videoUrl: resolvedMediaUrl,
        mediaUrl: resolvedMediaUrl,
        updatedBy: currentUserId,
        isLive: true,
        ...(typeof resolvedImdbRating === 'number' ? { imdbRating: resolvedImdbRating } : {}),
        ...(resolvedImdbId ? { imdbId: resolvedImdbId } : {})
      };

      const localRoom = { ...roomPayload, updatedAtMs: Date.now() } as unknown as WatchRoom;

      const nextHosted = Array.from(new Set([...readHostedRoomIdsFromStorage(), roomId]));
      writeHostedRoomIdsToStorage(nextHosted);
      setHostedRoomIds(nextHosted);

      const existingCustom = readCustomRoomsFromStorage();
      writeCustomRoomsToStorage([localRoom, ...existingCustom.filter((r) => r.id !== roomId)]);

      setLiveRooms((prev) => [localRoom, ...prev.filter((r) => r.id !== roomId)]);

      if (user) {
        try {
          await setDoc(doc(db, 'rooms', roomId), {
            ...roomPayload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        } catch (err) {
          logFirestoreWarning(err, OperationType.CREATE, `rooms/${roomId}`);
        }
      }
      return roomId;
    },
    [currentUserId, user, userProfile.avatar, userProfile.name]
  );

  const updateRoomPlaybackInFirestore = useCallback(
    async (
      roomId: string,
      updates: {
        isPlaying?: boolean;
        currentTime?: number;
        currentTimeSec?: number;
        timecode?: string;
        duration?: string;
        totalDurationSec?: number;
        progressPercent?: number;
        videoUrl?: string;
      }
    ) => {
      const syncTime =
        typeof updates.currentTime === 'number'
          ? updates.currentTime
          : typeof updates.currentTimeSec === 'number'
          ? updates.currentTimeSec
          : undefined;
      const normalizedUpdates: Partial<WatchRoom> = {
        ...(typeof updates.isPlaying === 'boolean' ? { isPlaying: updates.isPlaying } : {}),
        ...(typeof syncTime === 'number' ? { currentTime: syncTime, currentTimeSec: syncTime } : {}),
        ...(updates.timecode ? { timecode: updates.timecode } : {}),
        ...(updates.duration ? { duration: updates.duration } : {}),
        ...(typeof updates.totalDurationSec === 'number'
          ? { totalDurationSec: updates.totalDurationSec }
          : {}),
        ...(typeof updates.progressPercent === 'number'
          ? { progressPercent: updates.progressPercent }
          : {}),
        ...(updates.videoUrl ? { videoUrl: updates.videoUrl, mediaUrl: updates.videoUrl } : {}),
        updatedBy: currentUserId,
        updatedAtMs: Date.now()
      };

      setLiveRooms((prev) =>
        prev.map((r) => (r.id === roomId ? { ...r, ...normalizedUpdates } : r))
      );
      if (roomId === FEATURED_HERO_ROOM.id) {
        setFeaturedHeroRoom((prev) => ({ ...prev, ...normalizedUpdates }));
      }
      if (user) {
        try {
          const roomRef = doc(db, 'rooms', roomId);
          const snap = await getDoc(roomRef);
          const firestoreUpdates = {
            ...(typeof updates.isPlaying === 'boolean' ? { isPlaying: updates.isPlaying } : {}),
            ...(typeof syncTime === 'number' ? { currentTime: syncTime, currentTimeSec: syncTime } : {}),
            ...(updates.timecode ? { timecode: updates.timecode } : {}),
            ...(updates.duration ? { duration: updates.duration } : {}),
            ...(typeof updates.totalDurationSec === 'number'
              ? { totalDurationSec: updates.totalDurationSec }
              : {}),
            ...(typeof updates.progressPercent === 'number'
              ? { progressPercent: updates.progressPercent }
              : {}),
            ...(updates.videoUrl ? { videoUrl: updates.videoUrl, mediaUrl: updates.videoUrl } : {}),
            updatedBy: currentUserId,
            updatedAt: serverTimestamp()
          };
          if (snap.exists()) {
            await setDoc(roomRef, firestoreUpdates, { merge: true });
          } else {
            const baseRoom =
              roomId === FEATURED_HERO_ROOM.id
                ? FEATURED_HERO_ROOM
                : LIVE_ROOMS.find((r) => r.id === roomId);
            await setDoc(roomRef, {
              id: roomId,
              title: baseRoom?.title || 'Watch Party Odası',
              subtitle: baseRoom?.subtitle || `${userProfile.name} ile senkron izleme`,
              tag: baseRoom?.tag || 'YouTube Embed',
              hostId: user.uid,
              hostName: baseRoom?.hostName || userProfile.name,
              hostInitials: baseRoom?.hostInitials || 'WW',
              isVerified: baseRoom?.isVerified ?? true,
              coverImage: resolveRoomCoverImage(
                updates.videoUrl || baseRoom?.mediaUrl,
                baseRoom?.coverImage
              ),
              viewersCount: baseRoom?.viewersCount || 1,
              timecode: updates.timecode || baseRoom?.timecode || '00:00:00',
              duration: updates.duration || baseRoom?.duration || '00:10:34',
              totalDurationSec: updates.totalDurationSec || baseRoom?.totalDurationSec || 634,
              progressPercent: updates.progressPercent ?? 0,
              category: baseRoom?.category || 'Animasyon',
              pin: baseRoom?.pin || '7X9A24',
              isPrivate: false,
              isVoiceEnabled: true,
              isHostOnlyControl: baseRoom?.isHostOnlyControl ?? true,
              isPlaying: updates.isPlaying ?? true,
              currentTime: syncTime ?? 0,
              currentTimeSec: syncTime ?? 0,
              videoUrl: updates.videoUrl || baseRoom?.mediaUrl || DEFAULT_YOUTUBE_URL,
              mediaUrl: updates.videoUrl || baseRoom?.mediaUrl || DEFAULT_YOUTUBE_URL,
              updatedBy: user.uid,
              isLive: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            });
          }
        } catch (err) {
          logFirestoreWarning(err, OperationType.UPDATE, `rooms/${roomId}`);
        }
      }
    },
    [currentUserId, user, userProfile.name]
  );

  const updateRoomMediaUrlInFirestore = useCallback(
    async (
      roomId: string,
      newMediaUrl: string,
      newTitle?: string,
      newCoverImage?: string
    ) => {
      const parsed = parseMediaEmbedUrl(newMediaUrl);
      const resolvedMediaUrl = parsed?.canonicalUrl || newMediaUrl;
      const resolvedCoverImage = resolveRoomCoverImage(resolvedMediaUrl, newCoverImage);
      const resolvedTag = parsed?.providerLabel;

      const patch: RoomOverride = {
        videoUrl: resolvedMediaUrl,
        mediaUrl: resolvedMediaUrl,
        currentTime: 0,
        currentTimeSec: 0,
        timecode: '00:00:00',
        progressPercent: 0,
        isPlaying: true,
        updatedBy: currentUserId,
        ...(resolvedCoverImage ? { coverImage: resolvedCoverImage } : {}),
        ...(resolvedTag ? { tag: resolvedTag } : {}),
        ...(newTitle ? { title: newTitle } : {}),
        updatedAtMs: Date.now()
      };

      const existingOverrides = readRoomOverridesFromStorage();
      existingOverrides[roomId] = {
        ...(existingOverrides[roomId] || {}),
        ...patch
      };
      writeRoomOverridesToStorage(existingOverrides);

      const existingCustom = readCustomRoomsFromStorage();
      const customIdx = existingCustom.findIndex((r) => r.id === roomId);
      if (customIdx !== -1) {
        existingCustom[customIdx] = applyRoomOverride(existingCustom[customIdx], patch);
        writeCustomRoomsToStorage(existingCustom);
      }

      if (roomId === FEATURED_HERO_ROOM.id) {
        setFeaturedHeroRoom((prev) => applyRoomOverride(prev, patch));
      }
      setLiveRooms((prev) =>
        prev.map((r) => (r.id === roomId ? applyRoomOverride(r, patch) : r))
      );

      if (user) {
        try {
          const roomRef = doc(db, 'rooms', roomId);
          const snap = await getDoc(roomRef);
          const firestorePatch = {
            videoUrl: resolvedMediaUrl,
            mediaUrl: resolvedMediaUrl,
            currentTime: 0,
            currentTimeSec: 0,
            timecode: '00:00:00',
            progressPercent: 0,
            isPlaying: true,
            updatedBy: currentUserId,
            ...(resolvedCoverImage ? { coverImage: resolvedCoverImage } : {}),
            ...(resolvedTag ? { tag: resolvedTag } : {}),
            ...(newTitle ? { title: newTitle } : {}),
            updatedAt: serverTimestamp()
          };

          if (snap.exists()) {
            await setDoc(roomRef, firestorePatch, { merge: true });
          } else {
            const baseRoom =
              roomId === FEATURED_HERO_ROOM.id
                ? FEATURED_HERO_ROOM
                : LIVE_ROOMS.find((r) => r.id === roomId) ||
                  existingCustom.find((r) => r.id === roomId);

            await setDoc(roomRef, {
              id: roomId,
              title: newTitle || baseRoom?.title || 'Watch Party Odası',
              subtitle: baseRoom?.subtitle || `${userProfile.name} ile senkron izleme`,
              tag: resolvedTag || baseRoom?.tag || 'YouTube Embed',
              hostId: user.uid,
              hostName: baseRoom?.hostName || userProfile.name,
              hostInitials: baseRoom?.hostInitials || 'WW',
              isVerified: baseRoom?.isVerified ?? true,
              coverImage:
                resolvedCoverImage ||
                resolveRoomCoverImage(resolvedMediaUrl, baseRoom?.coverImage) ||
                DEFAULT_YOUTUBE_THUMBNAIL,
              viewersCount: baseRoom?.viewersCount || 1,
              timecode: '00:00:00',
              currentTime: 0,
              currentTimeSec: 0,
              duration: baseRoom?.duration || '00:10:34',
              progressPercent: 0,
              category: baseRoom?.category || 'Animasyon',
              pin: baseRoom?.pin || '7X9A24',
              isPrivate: false,
              isVoiceEnabled: true,
              isHostOnlyControl: baseRoom?.isHostOnlyControl ?? true,
              isPlaying: true,
              videoUrl: resolvedMediaUrl,
              mediaUrl: resolvedMediaUrl,
              updatedBy: user.uid,
              isLive: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            });
          }
        } catch (err) {
          logFirestoreWarning(err, OperationType.UPDATE, `rooms/${roomId}`);
        }
      }
    },
    [currentUserId, user, userProfile.name]
  );

  const updateRoomSettingsInFirestore = useCallback(
    async (roomId: string, updates: RoomSettingsUpdates) => {
      const patch: RoomOverride = {
        ...(updates.title !== undefined && updates.title.trim()
          ? { title: updates.title.trim() }
          : {}),
        ...(updates.category !== undefined ? { category: updates.category } : {}),
        ...(typeof updates.isPrivate === 'boolean' ? { isPrivate: updates.isPrivate } : {}),
        ...(typeof updates.isVoiceEnabled === 'boolean'
          ? { isVoiceEnabled: updates.isVoiceEnabled, hasVoice: updates.isVoiceEnabled }
          : {}),
        ...(typeof updates.isHostOnlyControl === 'boolean'
          ? { isHostOnlyControl: updates.isHostOnlyControl }
          : {}),
        updatedAtMs: Date.now()
      };

      const existingOverrides = readRoomOverridesFromStorage();
      existingOverrides[roomId] = { ...(existingOverrides[roomId] || {}), ...patch };
      writeRoomOverridesToStorage(existingOverrides);

      const existingCustom = readCustomRoomsFromStorage();
      const customIdx = existingCustom.findIndex((r) => r.id === roomId);
      if (customIdx !== -1) {
        existingCustom[customIdx] = applyRoomOverride(existingCustom[customIdx], patch);
        writeCustomRoomsToStorage(existingCustom);
      }

      if (roomId === FEATURED_HERO_ROOM.id) {
        setFeaturedHeroRoom((prev) => applyRoomOverride(prev, patch));
      }
      setLiveRooms((prev) =>
        prev.map((r) => (r.id === roomId ? applyRoomOverride(r, patch) : r))
      );

      if (user) {
        try {
          const { updatedAtMs: _ts, hasVoice: _hv, ...fsPatch } = patch;
          await setDoc(
            doc(db, 'rooms', roomId),
            {
              ...fsPatch,
              updatedBy: user.uid,
              updatedAt: serverTimestamp()
            },
            { merge: true }
          );
        } catch (err) {
          logFirestoreWarning(err, OperationType.UPDATE, `rooms/${roomId}`);
        }
      }
    },
    [user]
  );

  const sendChatMessageInFirestore = async (
    roomId: string,
    message: {
      text: string;
      timecode: string;
      userRole?: string;
      clientId?: string;
      createdAtMs?: number;
    }
  ): Promise<string | null> => {
    if (!user) return null;
    try {
      const messagesCol = collection(db, 'rooms', roomId, 'messages');
      const createdAtMs =
        typeof message.createdAtMs === 'number' && Number.isFinite(message.createdAtMs)
          ? message.createdAtMs
          : Date.now();
      const docRef = await addDoc(messagesCol, {
        roomId,
        ...(message.clientId ? { clientId: message.clientId } : {}),
        createdAtMs,
        userId: user.uid,
        userName: userProfile.name,
        userRole: message.userRole || 'Üye',
        timecode: message.timecode,
        text: message.text,
        isSystem: false,
        isPinned: false,
        createdAt: serverTimestamp()
      });
      return docRef.id;
    } catch (err) {
      logFirestoreWarning(err, OperationType.CREATE, `rooms/${roomId}/messages`);
      throw err;
    }
  };

  const togglePinChatMessageInFirestore = useCallback(
    async (roomId: string, messageId: string, isPinned: boolean) => {
      if (!user) {
        const local = readRoomMessagesFromStorage(roomId);
        writeRoomMessagesToStorage(
          roomId,
          local.map((m) => (m.id === messageId ? { ...m, isPinned } : m))
        );
        return;
      }
      try {
        await setDoc(
          doc(db, 'rooms', roomId, 'messages', messageId),
          { isPinned },
          { merge: true }
        );
      } catch (err) {
        logFirestoreWarning(err, OperationType.UPDATE, `rooms/${roomId}/messages/${messageId}`);
      }
    },
    [user]
  );

  const deleteChatMessageInFirestore = useCallback(
    async (roomId: string, messageId: string) => {
      if (!user) {
        const local = readRoomMessagesFromStorage(roomId);
        writeRoomMessagesToStorage(
          roomId,
          local.filter((m) => m.id !== messageId)
        );
        return;
      }
      try {
        await deleteDoc(doc(db, 'rooms', roomId, 'messages', messageId));
      } catch (err) {
        logFirestoreWarning(err, OperationType.DELETE, `rooms/${roomId}/messages/${messageId}`);
      }
    },
    [user]
  );

  const sendRoomReactionInFirestore = useCallback(
    async (roomId: string, emoji: string) => {
      if (!user || !roomId) return;
      try {
        await addDoc(collection(db, 'rooms', roomId, 'reactions'), {
          roomId,
          userId: user.uid,
          userName: userProfile.name,
          emoji,
          createdAt: serverTimestamp()
        });
      } catch (err) {
        logFirestoreWarning(err, OperationType.CREATE, `rooms/${roomId}/reactions`);
      }
    },
    [user, userProfile.name]
  );

  const joinRoomPresenceInFirestore = useCallback(
    async (roomId: string, isHost: boolean, isSpeaking: boolean) => {
      if (!user || !roomId) return;
      try {
        await setDoc(
          doc(db, 'rooms', roomId, 'participants', user.uid),
          {
            id: user.uid,
            name: userProfile.name,
            avatar: userProfile.avatar,
            isHost,
            isSpeaking,
            joinedAt: serverTimestamp(),
            lastSeenAt: serverTimestamp()
          },
          { merge: true }
        );
      } catch (err) {
        logFirestoreWarning(err, OperationType.UPDATE, `rooms/${roomId}/participants/${user.uid}`);
      }
    },
    [user, userProfile.avatar, userProfile.name]
  );

  const leaveRoomPresenceInFirestore = useCallback(
    async (roomId: string) => {
      if (!user || !roomId) return;
      try {
        await deleteDoc(doc(db, 'rooms', roomId, 'participants', user.uid));
      } catch {
        // Ignore cleanup errors when leaving
      }
    },
    [user]
  );

  const addToRoomQueueInFirestore = useCallback(
    async (
      roomId: string,
      item: Omit<QueueItem, 'id' | 'addedBy' | 'addedByUserId' | 'createdAtMs'>
    ): Promise<QueueItem> => {
      const itemId = `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const fullItem: QueueItem = {
        ...item,
        id: itemId,
        addedBy: userProfile.name,
        addedByUserId: currentUserId,
        createdAtMs: Date.now()
      };

      const existingLocal = readRoomQueueFromStorage(roomId);
      writeRoomQueueToStorage(roomId, [...existingLocal, fullItem]);

      if (user) {
        try {
          await setDoc(doc(db, 'rooms', roomId, 'queue', itemId), {
            id: itemId,
            roomId,
            title: fullItem.title,
            videoUrl: fullItem.videoUrl,
            thumbnailUrl: fullItem.thumbnailUrl,
            providerLabel: fullItem.providerLabel,
            duration: fullItem.duration || '',
            addedBy: userProfile.name,
            addedByUserId: user.uid,
            createdAt: serverTimestamp()
          });
        } catch (err) {
          logFirestoreWarning(err, OperationType.CREATE, `rooms/${roomId}/queue/${itemId}`);
        }
      }
      return fullItem;
    },
    [currentUserId, user, userProfile.name]
  );

  const removeFromRoomQueueInFirestore = useCallback(
    async (roomId: string, itemId: string) => {
      const existingLocal = readRoomQueueFromStorage(roomId);
      writeRoomQueueToStorage(
        roomId,
        existingLocal.filter((q) => q.id !== itemId)
      );

      if (user) {
        try {
          await deleteDoc(doc(db, 'rooms', roomId, 'queue', itemId));
        } catch (err) {
          logFirestoreWarning(err, OperationType.DELETE, `rooms/${roomId}/queue/${itemId}`);
        }
      }
    },
    [user]
  );

  const deleteRoomFromFirestore = useCallback(
    async (roomId: string) => {
      const nextDeleted = Array.from(new Set([...readDeletedRoomIdsFromStorage(), roomId]));
      writeDeletedRoomIdsToStorage(nextDeleted);
      setDeletedRoomIds(nextDeleted);

      const nextCustom = readCustomRoomsFromStorage().filter((r) => r.id !== roomId);
      writeCustomRoomsToStorage(nextCustom);

      const nextHosted = readHostedRoomIdsFromStorage().filter((id) => id !== roomId);
      writeHostedRoomIdsToStorage(nextHosted);
      setHostedRoomIds(nextHosted);

      const nextBookmarks = readBookmarkedRoomIdsFromStorage().filter((id) => id !== roomId);
      writeBookmarkedRoomIdsToStorage(nextBookmarks);
      setBookmarkedRoomIds(nextBookmarks);

      const nextOverrides = readRoomOverridesFromStorage();
      if (nextOverrides[roomId]) {
        delete nextOverrides[roomId];
        writeRoomOverridesToStorage(nextOverrides);
      }

      setLiveRooms((prev) => prev.filter((r) => r.id !== roomId));

      if (user) {
        for (const subCol of ['messages', 'participants', 'queue', 'reactions']) {
          try {
            const subRef = collection(db, 'rooms', roomId, subCol);
            const subSnap = await getDocs(subRef);
            await Promise.all(
              subSnap.docs.map((subDoc) => deleteDoc(subDoc.ref).catch(() => undefined))
            );
          } catch {
            // Best-effort cleanup for subcollections
          }
        }

        try {
          const roomRef = doc(db, 'rooms', roomId);
          const roomSnap = await getDoc(roomRef);
          if (roomSnap.exists()) {
            await deleteDoc(roomRef);
          }
        } catch (err) {
          logFirestoreWarning(err, OperationType.DELETE, `rooms/${roomId}`);
        }

        try {
          await setDoc(
            doc(db, 'users', user.uid),
            {
              deletedRoomIds: arrayUnion(roomId),
              bookmarkedRoomIds: nextBookmarks,
              updatedAt: serverTimestamp()
            },
            { merge: true }
          );
        } catch {
          // Non-critical user metadata sync
        }
      }
    },
    [user]
  );

  return (
    <FirebaseContext.Provider
      value={{
        user,
        currentUserId,
        isAuthReady,
        login,
        loginWithEmail,
        registerWithEmail,
        resetPassword,
        logout,
        userProfile,
        updateBio,
        updateUserProfile,
        isUserRoomHost,
        createRoomInFirestore,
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
        bookmarkedRoomIds,
        toggleBookmarkRoom,
        sessionArchives,
        saveSessionArchive,
        friends,
        notifications,
        unreadNotificationCount,
        markNotificationRead,
        markAllNotificationsRead,
        acceptFriendRequest,
        deletedRoomIds,
        hostedRoomIds,
        liveRooms,
        featuredHeroRoom,
        isAuthModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export const useFirebase = () => {
  const context = useContext(FirebaseContext);
  if (!context) {
    throw new Error('useFirebase must be used within a FirebaseProvider');
  }
  return context;
};
