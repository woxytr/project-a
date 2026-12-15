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
  logoutUser,
  testConnection,
  handleFirestoreError,
  OperationType
} from '../lib/firebase';
import { CURRENT_USER, FEATURED_HERO_ROOM, LIVE_ROOMS } from '../data/mockData';
import { WatchRoom, QueueItem } from '../types';
import {
  DEFAULT_YOUTUBE_THUMBNAIL,
  DEFAULT_YOUTUBE_TITLE,
  DEFAULT_YOUTUBE_URL,
  parseMediaEmbedUrl,
  resolveRoomCoverImage
} from '../lib/youtube';

const CUSTOM_ROOMS_STORAGE_KEY = 'watchwith_custom_rooms_v1';
const ROOM_OVERRIDES_STORAGE_KEY = 'watchwith_room_overrides_v1';
const DELETED_ROOMS_STORAGE_KEY = 'watchwith_deleted_rooms_v1';
const GUEST_CLIENT_ID_STORAGE_KEY = 'watchwith_guest_client_id_v1';
const HOSTED_ROOMS_STORAGE_KEY = 'watchwith_hosted_room_ids_v1';
const ROOM_QUEUE_STORAGE_KEY = 'watchwith_room_queue_v1';
const DEFAULT_ANIM_MIGRATION_KEY = 'watchwith_anim_default_v1';

let pendingOneTimeAnimReset = false;

function runOneTimeDefaultAnimationMigration() {
  try {
    if (localStorage.getItem(DEFAULT_ANIM_MIGRATION_KEY) === '1') return;
    localStorage.setItem(DEFAULT_ANIM_MIGRATION_KEY, '1');
    pendingOneTimeAnimReset = true;

    // Reset any stale room overrides so rooms start with Animasyon Kısa Film (DEFAULT_YOUTUBE_URL)
    localStorage.removeItem(ROOM_OVERRIDES_STORAGE_KEY);

    const rawCustom = localStorage.getItem(CUSTOM_ROOMS_STORAGE_KEY);
    if (rawCustom) {
      const parsed = JSON.parse(rawCustom);
      if (Array.isArray(parsed)) {
        const updated = parsed.map((room: WatchRoom) => ({
          ...room,
          videoUrl: DEFAULT_YOUTUBE_URL,
          mediaUrl: DEFAULT_YOUTUBE_URL,
          coverImage: DEFAULT_YOUTUBE_THUMBNAIL,
          tag: 'YouTube Embed',
          currentTime: 0,
          currentTimeSec: 0,
          timecode: '00:00:00',
          progressPercent: 0
        }));
        localStorage.setItem(CUSTOM_ROOMS_STORAGE_KEY, JSON.stringify(updated));
      }
    }
  } catch {
    // Ignore storage access errors
  }
}

runOneTimeDefaultAnimationMigration();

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

function readHostedRoomIdsFromStorage(): string[] {
  try {
    const raw = localStorage.getItem(HOSTED_ROOMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function writeHostedRoomIdsToStorage(ids: string[]) {
  try {
    localStorage.setItem(HOSTED_ROOMS_STORAGE_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Ignore storage quota errors
  }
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

function readDeletedRoomIdsFromStorage(): string[] {
  try {
    const raw = localStorage.getItem(DELETED_ROOMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function writeDeletedRoomIdsToStorage(ids: string[]) {
  try {
    localStorage.setItem(DELETED_ROOMS_STORAGE_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Ignore storage quota errors
  }
}

function sanitizeRoomMediaAndCover(room: WatchRoom): WatchRoom {
  const resolvedMediaUrl = room.mediaUrl || DEFAULT_YOUTUBE_URL;
  return {
    ...room,
    mediaUrl: resolvedMediaUrl,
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

  // Hero room (bbb-live)
  const fsHero = firestoreRooms.find((r) => r.id === FEATURED_HERO_ROOM.id);
  const hero = applyForRoom(fsHero || FEATURED_HERO_ROOM);

  // Merge Firestore rooms (excluding hero), localStorage custom rooms, and built-in LIVE_ROOMS
  const roomMap = new Map<string, WatchRoom>();

  // 1. Custom rooms from localStorage (newest first)
  for (const cr of customRooms) {
    if (cr.id !== FEATURED_HERO_ROOM.id && !deletedSet.has(cr.id)) {
      roomMap.set(cr.id, applyForRoom(cr));
    }
  }

  // 2. Firestore rooms (fresher remote data overrides local copy unless local override is newer)
  for (const fr of firestoreRooms) {
    if (fr.id !== FEATURED_HERO_ROOM.id && !deletedSet.has(fr.id)) {
      roomMap.set(fr.id, applyForRoom(fr));
    }
  }

  // 3. Built-in LIVE_ROOMS if not already present
  for (const lr of LIVE_ROOMS) {
    if (!roomMap.has(lr.id) && !deletedSet.has(lr.id)) {
      roomMap.set(lr.id, applyForRoom(lr));
    }
  }

  return { hero, rooms: Array.from(roomMap.values()) };
}

interface FirebaseContextType {
  user: User | null;
  currentUserId: string;
  isAuthReady: boolean;
  login: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  registerWithEmail: (email: string, pass: string, displayName: string, username?: string) => Promise<void>;
  logout: () => Promise<void>;
  userProfile: typeof CURRENT_USER;
  updateBio: (newBio: string) => Promise<void>;
  isUserRoomHost: (room?: Partial<WatchRoom> | null) => boolean;
  createRoomInFirestore: (roomData: Partial<WatchRoom>) => Promise<string>;
  updateRoomPlaybackInFirestore: (
    roomId: string,
    updates: {
      isPlaying?: boolean;
      currentTime?: number;
      currentTimeSec?: number;
      timecode?: string;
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
  sendChatMessageInFirestore: (
    roomId: string,
    message: { text: string; timecode: string; userRole?: string }
  ) => Promise<void>;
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
  deletedRoomIds: string[];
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
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<typeof CURRENT_USER>(CURRENT_USER);
  const [deletedRoomIds, setDeletedRoomIds] = useState<string[]>(() =>
    readDeletedRoomIdsFromStorage()
  );
  const [liveRooms, setLiveRooms] = useState<WatchRoom[]>(initialMerged.rooms);
  const [featuredHeroRoom, setFeaturedHeroRoom] = useState<WatchRoom>(initialMerged.hero);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');

  const currentUserId = user ? user.uid : guestClientId;

  const isUserRoomHost = useCallback(
    (room?: Partial<WatchRoom> | null) => {
      if (!room) return false;
      if (room.id && hostedRoomIds.includes(room.id)) return true;
      if (room.hostId) return room.hostId === currentUserId;
      return !room.id?.startsWith('room-');
    },
    [currentUserId, hostedRoomIds]
  );

  // Connection validation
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
            setUserProfile((prev) => ({
              ...prev,
              name: data.displayName || firebaseUser.displayName || prev.name,
              avatar: data.photoURL || firebaseUser.photoURL || prev.avatar,
              bio: data.bio || prev.bio,
              username: data.username || prev.username
            }));
          } else {
            await setDoc(userRef, {
              id: firebaseUser.uid,
              displayName: firebaseUser.displayName || CURRENT_USER.name,
              email: firebaseUser.email || '',
              photoURL: firebaseUser.photoURL || CURRENT_USER.avatar,
              username: `@${(firebaseUser.displayName || 'cinephile').toLowerCase().replace(/\s+/g, '')}`,
              bio: CURRENT_USER.bio,
              isPro: true,
              roleBadge: 'VIP Sinefil',
              location: 'İstanbul, TR',
              totalHoursWatched: '342s',
              roomsManaged: 48,
              friendsCount: 124,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            });
            setUserProfile((prev) => ({
              ...prev,
              name: firebaseUser.displayName || prev.name,
              avatar: firebaseUser.photoURL || prev.avatar
            }));
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } else {
        setUserProfile(CURRENT_USER);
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
              progressPercent: data.progressPercent || 0,
              category: data.category || 'Animasyon',
              pin: data.pin || '7X9A2',
              videoUrl: mediaUrl,
              mediaUrl,
              isLive: data.isLive ?? true,
              hasVoice: data.isVoiceEnabled ?? true,
              isPrivate: data.isPrivate,
              isVoiceEnabled: data.isVoiceEnabled,
              isHostOnlyControl: data.isHostOnlyControl,
              isPlaying: data.isPlaying,
              currentTime,
              currentTimeSec: currentTime,
              updatedAtMs,
              updatedBy: data.updatedBy || undefined,
              syncLatency: data.syncLatency || '<40ms',
              _updatedAtMs: updatedAtMs
            };
          }
        );

        const merged = buildMergedRooms(firestoreRooms);
        setFeaturedHeroRoom(merged.hero);
        setLiveRooms(merged.rooms);

        // One-time sync for pre-existing Firestore rooms owned by this host so they default to Animasyon Kısa Film
        if (pendingOneTimeAnimReset && auth.currentUser) {
          pendingOneTimeAnimReset = false;
          const uid = auth.currentUser.uid;
          const localHosted = readHostedRoomIdsFromStorage();
          firestoreRooms.forEach((fr) => {
            const isOwned = fr.hostId === uid || localHosted.includes(fr.id);
            const currentUrl = fr.videoUrl || fr.mediaUrl || '';
            if (isOwned && currentUrl !== DEFAULT_YOUTUBE_URL) {
              setDoc(
                doc(db, 'rooms', fr.id),
                {
                  videoUrl: DEFAULT_YOUTUBE_URL,
                  mediaUrl: DEFAULT_YOUTUBE_URL,
                  coverImage: DEFAULT_YOUTUBE_THUMBNAIL,
                  title:
                    fr.id === FEATURED_HERO_ROOM.id ? DEFAULT_YOUTUBE_TITLE : fr.title,
                  tag: 'YouTube Embed',
                  currentTime: 0,
                  currentTimeSec: 0,
                  timecode: '00:00:00',
                  progressPercent: 0,
                  isPlaying: true,
                  updatedBy: uid,
                  updatedAt: serverTimestamp()
                },
                { merge: true }
              ).catch(() => undefined);
            }
          });
        }
      },
      (error) => {
        console.warn('Firestore rooms listener fallback to local persistence:', error);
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
        photoURL: newUser.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${newUser.uid}`,
        username: handle,
        bio: '🍿 WatchWith ile senkronize video izliyor',
        isPro: false,
        roleBadge: 'Sinefil',
        location: 'İstanbul, TR',
        totalHoursWatched: '0s',
        roomsManaged: 0,
        friendsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      try {
        await setDoc(userRef, initialProfile);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${newUser.uid}`);
      }
      setUserProfile((prev) => ({
        ...prev,
        name: displayName || 'Yeni Sinefil',
        avatar: initialProfile.photoURL,
        username: handle,
        bio: initialProfile.bio
      }));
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

  const updateBio = async (newBio: string) => {
    setUserProfile((prev) => ({ ...prev, bio: newBio }));
    if (user) {
      const userRef = doc(db, 'users', user.uid);
      try {
        await setDoc(userRef, { bio: newBio, updatedAt: serverTimestamp() }, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    }
  };

  const createRoomInFirestore = useCallback(
    async (roomData: Partial<WatchRoom>): Promise<string> => {
      const roomId = `room-${Date.now()}`;
      const rawMediaUrl = roomData.mediaUrl || DEFAULT_YOUTUBE_URL;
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
          .slice(0, 2),
        isVerified: true,
        coverImage: resolvedCoverImage,
        viewersCount: 1,
        timecode: '00:00:00',
        currentTime: 0,
        currentTimeSec: 0,
        duration: '00:10:34',
        totalDurationSec: 634,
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
        isLive: true
      };

      const localRoom = { ...roomPayload, updatedAtMs: Date.now() } as unknown as WatchRoom;

      // Record host ownership locally
      const nextHosted = Array.from(new Set([...readHostedRoomIdsFromStorage(), roomId]));
      writeHostedRoomIdsToStorage(nextHosted);
      setHostedRoomIds(nextHosted);

      // Persist in localStorage immediately so page reloads never lose custom rooms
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
          console.warn('Could not persist created room to Firestore:', err);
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
              duration: baseRoom?.duration || '00:10:34',
              progressPercent: updates.progressPercent ?? 0,
              category: baseRoom?.category || 'Animasyon',
              pin: baseRoom?.pin || '7X9A2',
              isPrivate: false,
              isVoiceEnabled: true,
              isHostOnlyControl: true,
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
          console.warn('Could not sync playback updates to Firestore:', err);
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

      // 1. Persist override in localStorage keyed by roomId
      const existingOverrides = readRoomOverridesFromStorage();
      existingOverrides[roomId] = {
        ...(existingOverrides[roomId] || {}),
        ...patch
      };
      writeRoomOverridesToStorage(existingOverrides);

      // 2. Also update custom rooms list if this room was user-created
      const existingCustom = readCustomRoomsFromStorage();
      const customIdx = existingCustom.findIndex((r) => r.id === roomId);
      if (customIdx !== -1) {
        existingCustom[customIdx] = applyRoomOverride(existingCustom[customIdx], patch);
        writeCustomRoomsToStorage(existingCustom);
      }

      // 3. Immediately update React state for HomeScreen & LiveRoomScreen
      if (roomId === FEATURED_HERO_ROOM.id) {
        setFeaturedHeroRoom((prev) => applyRoomOverride(prev, patch));
      }
      setLiveRooms((prev) =>
        prev.map((r) => (r.id === roomId ? applyRoomOverride(r, patch) : r))
      );

      // 4. Sync to Firestore if signed in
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
            // Seed preset room into Firestore with valid hostId so create rule succeeds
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
              pin: baseRoom?.pin || '7X9A2',
              isPrivate: false,
              isVoiceEnabled: true,
              isHostOnlyControl: true,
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
          console.warn('Could not sync media URL update to Firestore:', err);
        }
      }
    },
    [currentUserId, user, userProfile.name]
  );

  const sendChatMessageInFirestore = async (
    roomId: string,
    message: { text: string; timecode: string; userRole?: string }
  ) => {
    if (!user) return;
    try {
      const messagesCol = collection(db, 'rooms', roomId, 'messages');
      await addDoc(messagesCol, {
        roomId,
        userId: user.uid,
        userName: userProfile.name,
        userRole: message.userRole || 'Üye',
        timecode: message.timecode,
        text: message.text,
        isSystem: false,
        isPinned: false,
        createdAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `rooms/${roomId}/messages`);
    }
  };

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
        console.warn('Could not update room presence:', err);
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
          console.warn('Could not persist queue item to Firestore:', err);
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
          console.warn('Could not delete queue item from Firestore:', err);
        }
      }
    },
    [user]
  );

  const deleteRoomFromFirestore = useCallback(
    async (roomId: string) => {
      // 1. Record roomId as deleted locally so preset & custom rooms stay deleted across reloads
      const nextDeleted = Array.from(new Set([...readDeletedRoomIdsFromStorage(), roomId]));
      writeDeletedRoomIdsToStorage(nextDeleted);
      setDeletedRoomIds(nextDeleted);

      // 2. Remove from custom rooms and overrides in localStorage
      const nextCustom = readCustomRoomsFromStorage().filter((r) => r.id !== roomId);
      writeCustomRoomsToStorage(nextCustom);

      const nextOverrides = readRoomOverridesFromStorage();
      if (nextOverrides[roomId]) {
        delete nextOverrides[roomId];
        writeRoomOverridesToStorage(nextOverrides);
      }

      // 3. Remove immediately from React state
      setLiveRooms((prev) => prev.filter((r) => r.id !== roomId));

      // 4. Delete from Firestore if signed in
      if (user) {
        for (const subCol of ['messages', 'participants', 'queue']) {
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
          console.warn('Could not delete room from Firestore:', err);
        }

        try {
          await setDoc(
            doc(db, 'users', user.uid),
            {
              deletedRoomIds: arrayUnion(roomId),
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
        logout,
        userProfile,
        updateBio,
        isUserRoomHost,
        createRoomInFirestore,
        updateRoomPlaybackInFirestore,
        updateRoomMediaUrlInFirestore,
        sendChatMessageInFirestore,
        joinRoomPresenceInFirestore,
        leaveRoomPresenceInFirestore,
        addToRoomQueueInFirestore,
        removeFromRoomQueueInFirestore,
        deleteRoomFromFirestore,
        deletedRoomIds,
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
