export type TabType = 'ana-sayfa' | 'ara' | 'odalarim' | 'profil';

export type ScreenView =
  | { type: 'tabs'; tab: TabType }
  | { type: 'live-room'; roomId: string; initialSeekSec?: number }
  | { type: 'session-details'; sessionId: string };

export interface CreateRoomConfig {
  title: string;
  mediaUrl: string;
  coverImage?: string;
  platform: string;
  category: string;
  isPrivate: boolean;
  isVoiceEnabled: boolean;
  isHostOnlyControl: boolean;
  pin: string;
}

export interface RoomReaction {
  id: string;
  userId: string;
  userName: string;
  emoji: string;
  createdAtMs: number;
}

export interface NotificationItem {
  id: string;
  type: 'friend_request' | 'room_invite' | 'system';
  title: string;
  subtitle: string;
  senderName?: string;
  senderAvatar?: string;
  roomId?: string;
  read: boolean;
  accepted?: boolean;
  createdAtLabel: string;
}

export interface Participant {
  id: string;
  name: string;
  avatar: string;
  isHost?: boolean;
  isSpeaking?: boolean;
  roleBadge?: string;
  badgeEmoji?: string;
  lastSeenAtMs?: number;
}

export interface QueueItem {
  id: string;
  title: string;
  videoUrl: string;
  thumbnailUrl: string;
  providerLabel: string;
  duration?: string;
  addedBy: string;
  addedByUserId: string;
  createdAtMs: number;
}

export interface ChatMessage {
  id: string;
  clientId?: string;
  createdAtMs?: number;
  pending?: boolean;
  userId: string;
  userName: string;
  userRole?: 'HOST' | 'Üye' | 'Top Speaker';
  timecode: string;
  createdAtLabel?: string;
  text: string;
  isSystem?: boolean;
  reactions?: { emoji: string; count: number }[];
  isPinned?: boolean;
  peakMoment?: boolean;
}

export interface WatchRoom {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  hostName: string;
  hostId?: string;
  hostAvatar?: string;
  hostInitials?: string;
  isVerified?: boolean;
  coverImage: string;
  viewersCount: number;
  timecode: string;
  duration: string;
  progressPercent: number;
  category: string;
  pin: string;
  videoUrl?: string;
  mediaUrl?: string;
  isLive?: boolean;
  hasVoice?: boolean;
  isVoiceEnabled?: boolean;
  isPrivate?: boolean;
  isHostOnlyControl?: boolean;
  isPlaying?: boolean;
  currentTime?: number;
  currentTimeSec?: number;
  totalDurationSec?: number;
  updatedAtMs?: number;
  updatedBy?: string;
  syncLatency?: string;
  imdbRating?: number;
  imdbId?: string;
}

export interface CuratedYouTubeMovie {
  id: string;
  title: string;
  originalTitle: string;
  year: number;
  director: string;
  genre: string;
  category: string;
  duration: string;
  durationMinutes: number;
  youtubeId: string;
  youtubeUrl: string;
  thumbnailUrl: string;
  imdbId: string;
  imdbUrl: string;
  imdbRating: number;
  imdbVotes: string;
  monthlyViews: number;
  monthlyViewsLabel: string;
  description: string;
  isFeatureLength?: boolean;
}

export interface SessionArchive {
  id: string;
  roomId?: string;
  createdAtMs?: number;
  title: string;
  directorAndGenre: string;
  durationText: string;
  dateText: string;
  completionPercent: number;
  coverImage: string;
  isHostManaged: boolean;
  syncSource: string;
  badgeFormat: string;
  stats: {
    durationMinutes: number;
    participantsCount: number;
    participantAvatars: { initial: string; bg: string; text: string }[];
    syncScorePercent: number;
    avgLatency: string;
    totalInteractions: number;
    messagesCount: number;
    reactionsCount: number;
    peakTimecode: string;
    peakReactions: number;
  };
  leaders: {
    name: string;
    avatar: string;
    title: string;
    stat: string;
    borderTopColor: string;
    badgeEmoji: string;
    badgeBg: string;
  }[];
  messages: ChatMessage[];
}

export interface FriendUser {
  id: string;
  name: string;
  avatar: string;
  status: 'online' | 'idle' | 'watching' | 'offline';
  statusText: string;
  lastWatched?: string;
  watchSyncType?: string;
  loyaltyBadge?: boolean;
  roomId?: string;
  groupName?: string;
}

export interface CuratedCollection {
  id: string;
  title: string;
  timeText: string;
  countText: string;
  icon: string;
  iconBg: string;
  iconColor: string;
  badgeColor: string;
  actionText: string;
  actionColor: string;
  categoryFilter?: string;
}
