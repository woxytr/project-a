import {
  WatchRoom,
  SessionArchive,
  FriendUser,
  CuratedCollection,
  Participant,
  ChatMessage,
  NotificationItem
} from '../types';
import { DEFAULT_YOUTUBE_URL } from '../lib/youtube';

export const CURRENT_USER = {
  id: 'eren-kara',
  name: 'Eren Kara',
  username: '@erenk',
  location: 'İstanbul, TR',
  roleBadge: 'VIP Sinefil',
  isPro: true,
  avatar: '',
  bio: '🎬 Hafta sonu YouTube Watch Party & Açık Sinema maratonu 🍿 • 4K HDR',
  stats: {
    totalHoursWatched: '342s',
    roomsManaged: 48,
    friendsCount: 4,
    syncedMoviesCount: 52,
    favoriteGenre: 'Bilim Kurgu'
  }
};

export const FEATURED_HERO_ROOM: WatchRoom = {
  id: 'bbb-live',
  title: 'Big Buck Bunny (4K)',
  subtitle: 'YouTube Embed • Canlı İzleme Odası',
  tag: 'YouTube 4K',
  hostName: 'AçıkSinemaKulübü',
  hostInitials: 'AS',
  isVerified: true,
  coverImage: 'https://img.youtube.com/vi/aqz-KE-bpKQ/hqdefault.jpg',
  viewersCount: 16,
  timecode: '00:05:40',
  duration: '00:10:34',
  totalDurationSec: 634,
  progressPercent: 54,
  category: 'Animasyon',
  pin: '7X9A24',
  mediaUrl: DEFAULT_YOUTUBE_URL,
  videoUrl: DEFAULT_YOUTUBE_URL,
  isLive: true,
  hasVoice: true,
  isVoiceEnabled: true,
  isPrivate: false,
  isHostOnlyControl: true,
  syncLatency: '<32ms'
};

export const LIVE_ROOMS: WatchRoom[] = [
  {
    id: 'tears-of-steel',
    title: 'Tears of Steel (Açık Bilim Kurgu)',
    subtitle: 'Blender Vakfı • Bilim Kurgu / Kısa Film',
    tag: 'YouTube Embed',
    hostName: 'Eren K.',
    hostInitials: 'EK',
    isVerified: true,
    coverImage: 'https://img.youtube.com/vi/R6MlUcmOul8/hqdefault.jpg',
    viewersCount: 14,
    timecode: '00:07:10',
    duration: '00:12:14',
    totalDurationSec: 734,
    progressPercent: 58,
    category: 'Bilim Kurgu',
    pin: 'TOS4K1',
    mediaUrl: 'https://www.youtube.com/watch?v=R6MlUcmOul8',
    videoUrl: 'https://www.youtube.com/watch?v=R6MlUcmOul8',
    isLive: true,
    hasVoice: true,
    isVoiceEnabled: true,
    isPrivate: false,
    isHostOnlyControl: true,
    syncLatency: '28ms'
  },
  {
    id: 'sprite-fright-open',
    title: 'Sprite Fright • Açık Animasyon (4K)',
    subtitle: 'Blender Studio • Komedi / Korku Animasyon',
    tag: 'YouTube 4K',
    hostName: 'Deniz A.',
    hostInitials: 'DA',
    isVerified: true,
    coverImage: 'https://img.youtube.com/vi/_cMxraX_5RE/hqdefault.jpg',
    viewersCount: 11,
    timecode: '00:04:15',
    duration: '00:10:29',
    totalDurationSec: 629,
    progressPercent: 40,
    category: '4K Açık Film',
    pin: 'SPR4K9',
    mediaUrl: 'https://www.youtube.com/watch?v=_cMxraX_5RE',
    videoUrl: 'https://www.youtube.com/watch?v=_cMxraX_5RE',
    isLive: true,
    hasVoice: true,
    isVoiceEnabled: true,
    isPrivate: false,
    isHostOnlyControl: false,
    syncLatency: '22ms'
  },
  {
    id: 'spring-open-film',
    title: 'Spring • Blender Açık Kısa Film',
    subtitle: 'Blender Studio • Animasyon / Doğa',
    tag: 'YouTube Sync',
    hostName: 'Selin D.',
    hostInitials: 'SD',
    isVerified: true,
    coverImage: 'https://img.youtube.com/vi/WhWc3b3KhnY/hqdefault.jpg',
    viewersCount: 8,
    timecode: '00:02:30',
    duration: '00:07:44',
    totalDurationSec: 464,
    progressPercent: 32,
    category: 'Animasyon',
    pin: 'SPR789',
    mediaUrl: 'https://www.youtube.com/watch?v=WhWc3b3KhnY',
    videoUrl: 'https://www.youtube.com/watch?v=WhWc3b3KhnY',
    isLive: true,
    hasVoice: false,
    isVoiceEnabled: false,
    isPrivate: false,
    isHostOnlyControl: true,
    syncLatency: '24ms'
  },
  {
    id: 'sintel-open-film',
    title: 'Sintel • Açık Fantastik Kısa Film',
    subtitle: 'Blender Vakfı • Fantastik / Macera',
    tag: 'YouTube Embed',
    hostName: 'Cem T.',
    hostInitials: 'CT',
    isVerified: true,
    coverImage: 'https://img.youtube.com/vi/eRsGyueVLvQ/hqdefault.jpg',
    viewersCount: 22,
    timecode: '00:06:12',
    duration: '00:14:48',
    totalDurationSec: 888,
    progressPercent: 42,
    category: 'Kısa Film',
    pin: 'SIN4K2',
    mediaUrl: 'https://www.youtube.com/watch?v=eRsGyueVLvQ',
    videoUrl: 'https://www.youtube.com/watch?v=eRsGyueVLvQ',
    isLive: true,
    hasVoice: true,
    isVoiceEnabled: true,
    isPrivate: false,
    isHostOnlyControl: true,
    syncLatency: '18ms'
  },
  {
    id: 'cosmos-laundromat',
    title: 'Cosmos Laundromat (4K)',
    subtitle: 'Zeynep M. • Açık Bilim Kurgu Animasyon',
    tag: 'YouTube Sync',
    hostName: 'Zeynep M.',
    hostInitials: 'ZM',
    isVerified: true,
    coverImage: 'https://img.youtube.com/vi/Y-rmzh0PI3c/hqdefault.jpg',
    viewersCount: 5,
    timecode: '00:05:20',
    duration: '00:12:10',
    totalDurationSec: 730,
    progressPercent: 45,
    category: 'Bilim Kurgu',
    pin: 'COSM4K',
    mediaUrl: 'https://www.youtube.com/watch?v=Y-rmzh0PI3c',
    videoUrl: 'https://www.youtube.com/watch?v=Y-rmzh0PI3c',
    isLive: true,
    hasVoice: true,
    isVoiceEnabled: true,
    isPrivate: false,
    isHostOnlyControl: true,
    syncLatency: '31ms'
  },
  {
    id: 'agent-327-open',
    title: 'Agent 327: Operation Barbershop',
    subtitle: 'Mert B. • Bireysel Gece Seansı',
    tag: 'Ses Açık',
    hostName: 'Mert B.',
    hostInitials: 'MB',
    isVerified: false,
    coverImage: 'https://img.youtube.com/vi/mN0zPOpADL4/hqdefault.jpg',
    viewersCount: 3,
    timecode: '00:03:15',
    duration: '00:03:50',
    totalDurationSec: 230,
    progressPercent: 82,
    category: 'Kısa Film',
    pin: 'AG327Y',
    mediaUrl: 'https://www.youtube.com/watch?v=mN0zPOpADL4',
    videoUrl: 'https://www.youtube.com/watch?v=mN0zPOpADL4',
    isLive: true,
    hasVoice: true,
    isVoiceEnabled: true,
    isPrivate: false,
    isHostOnlyControl: false,
    syncLatency: '20ms'
  }
];

export const CATEGORIES = [
  'Tümü',
  'Klasik Sinema',
  'Animasyon',
  'Bilim Kurgu',
  'Kısa Film',
  '4K Açık Film'
];

export const ROOM_PARTICIPANTS: Participant[] = [
  {
    id: 'eren',
    name: 'Eren',
    isHost: true,
    badgeEmoji: '👑',
    avatar: ''
  },
  {
    id: 'zeynep',
    name: 'Zeynep',
    isSpeaking: true,
    roleBadge: 'Top Speaker',
    avatar: ''
  },
  {
    id: 'mert',
    name: 'Mert',
    roleBadge: 'Üye',
    avatar: ''
  },
  {
    id: 'selin',
    name: 'Selin',
    avatar: ''
  },
  {
    id: 'kaan',
    name: 'Kaan',
    avatar: ''
  }
];

export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-1',
    userId: 'eren',
    userName: 'Eren (Host 👑)',
    userRole: 'HOST',
    timecode: '00:02:15',
    text: 'Buradaki sahne müzikleri ve görseller efsane, hazır olun!',
    isPinned: true
  },
  {
    id: 'msg-2',
    userId: 'zeynep',
    userName: 'Zeynep M.',
    userRole: 'Top Speaker',
    timecode: '00:02:22',
    text: '4K açık sinema kalitesi gerçekten harika görünüyor 😭🔥'
  },
  {
    id: 'msg-3',
    userId: 'mert',
    userName: 'Mert B.',
    userRole: 'Üye',
    timecode: '00:02:35',
    text: 'Arkadaşların sesi de gayet net geliyor bu arada, gecikme sıfır.'
  },
  {
    id: 'msg-sys-1',
    userId: 'system',
    userName: 'Sistem',
    timecode: '00:02:40',
    text: '🎉 Selin D. odaya katıldı',
    isSystem: true
  }
];

export const FRIENDS_LIST: FriendUser[] = [
  {
    id: 'selin',
    name: 'Selin D.',
    avatar: '',
    status: 'online',
    statusText: 'Çevrim İçi',
    lastWatched: 'Big Buck Bunny (4K)',
    loyaltyBadge: true,
    roomId: 'spring-open-film',
    groupName: 'Açık Sinema Kulübü'
  },
  {
    id: 'kaan',
    name: 'Kaan V.',
    avatar: '',
    status: 'idle',
    statusText: 'Boşta (15 dk)',
    lastWatched: 'Tears of Steel',
    groupName: 'Bilim Kurgu Gecesi'
  },
  {
    id: 'ayse',
    name: 'Ayşe K.',
    avatar: '',
    status: 'watching',
    statusText: 'Açık Sinema Canlı Yayını',
    watchSyncType: 'YT Sync',
    lastWatched: 'Sprite Fright (4K)',
    roomId: 'bbb-live',
    groupName: 'Açık Sinema Kulübü'
  },
  {
    id: 'can',
    name: 'Can P.',
    avatar: '',
    status: 'offline',
    statusText: 'Çevrim Dışı (2s önce)',
    groupName: 'Blender 4K Seçkisi'
  }
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-cemre-req',
    type: 'friend_request',
    title: 'Cemre G.',
    subtitle: 'Seninle birlikte izlemek için arkadaşlık isteği gönderdi',
    senderName: 'Cemre G.',
    senderAvatar: '',
    read: false,
    accepted: false,
    createdAtLabel: '5 dk önce'
  },
  {
    id: 'notif-bbb-live',
    type: 'room_invite',
    title: 'Big Buck Bunny (4K) Başlıyor!',
    subtitle: 'Canlı YouTube odasına 16 kişi katıldı',
    roomId: 'bbb-live',
    read: false,
    createdAtLabel: '18 dk önce'
  }
];

export const OPEN_SESSION_ARCHIVE: SessionArchive = {
  id: 'tears-of-steel-archive-1',
  roomId: 'tears-of-steel',
  createdAtMs: Date.now() - 2 * 24 * 60 * 60 * 1000,
  title: 'Tears of Steel',
  directorAndGenre: 'Blender Vakfı • Açık Bilim Kurgu Kısa Film',
  durationText: '12dk Tamamlandı',
  dateText: 'Oturum Arşivi • 2 Gün Önce',
  completionPercent: 100,
  coverImage: 'https://img.youtube.com/vi/R6MlUcmOul8/hqdefault.jpg',
  isHostManaged: true,
  syncSource: 'YouTube Embed',
  badgeFormat: '4K HDR',
  stats: {
    durationMinutes: 12,
    participantsCount: 4,
    participantAvatars: [
      { initial: 'E', bg: 'bg-[#3cdcd1]/20', text: 'text-[#3cdcd1]' },
      { initial: 'Z', bg: 'bg-[#7701d0]/40', text: 'text-[#dcb8ff]' },
      { initial: 'M', bg: 'bg-[#38393e]', text: 'text-[#e3e2e8]' },
      { initial: 'S', bg: 'bg-[#fce363]/30', text: 'text-[#fce363]' }
    ],
    syncScorePercent: 99.8,
    avgLatency: '28ms',
    totalInteractions: 210,
    messagesCount: 142,
    reactionsCount: 68,
    peakTimecode: '00:08:10',
    peakReactions: 34
  },
  leaders: [
    {
      name: 'Zeynep M.',
      avatar: '',
      title: 'En Çok Konuşan',
      stat: '54 Mesaj',
      borderTopColor: 'bg-[#3cdcd1]',
      badgeEmoji: '💬',
      badgeBg: 'bg-[#62f9ee]'
    },
    {
      name: 'Mert B.',
      avatar: '',
      title: 'Emoji Kralı',
      stat: '28 Reaksiyon',
      borderTopColor: 'bg-[#fce363]',
      badgeEmoji: '👑',
      badgeBg: 'bg-[#fce363]'
    },
    {
      name: 'Selin D.',
      avatar: '',
      title: 'Sohbet Sesi',
      stat: '12 dk Aktif',
      borderTopColor: 'bg-[#dcb8ff]',
      badgeEmoji: '🎙️',
      badgeBg: 'bg-[#7701d0]'
    }
  ],
  messages: [
    {
      id: 'm-1',
      userId: 'mert',
      userName: 'Mert B.',
      userRole: 'Üye',
      timecode: '00:02:20',
      text: 'Giriş sahnesinin görsel efektleri ve renk paleti muazzam...'
    },
    {
      id: 'm-2',
      userId: 'zeynep',
      userName: 'Zeynep M.',
      userRole: 'Top Speaker',
      timecode: '00:05:15',
      text: 'Ses efektleri kulaklıkta harika hissettiriyor 🔥🍿'
    },
    {
      id: 'm-3',
      userId: 'eren',
      userName: 'Eren',
      userRole: 'HOST',
      timecode: '00:08:10',
      text: 'Buradaki aksiyon sahnesi için herkes hazır olsun!',
      isPinned: true,
      peakMoment: true,
      reactions: [
        { emoji: '🍿', count: 12 },
        { emoji: '❤️', count: 8 },
        { emoji: '🤯', count: 14 }
      ]
    },
    {
      id: 'm-4',
      userId: 'selin',
      userName: 'Selin D.',
      timecode: '00:08:18',
      text: 'YouTube senkronu milisaniyesi milisaniyesine tutuyor...'
    },
    {
      id: 'm-sys',
      userId: 'system',
      userName: 'Sistem',
      timecode: '00:12:14',
      text: 'Video sona erdi, oturum kusursuz senkronla tamamlandı ✨',
      isSystem: true
    }
  ]
};

export const INITIAL_SESSION_ARCHIVES: SessionArchive[] = [
  OPEN_SESSION_ARCHIVE,
  {
    id: 'sintel-archive-1',
    roomId: 'sintel-open-film',
    createdAtMs: Date.now() - 4 * 24 * 60 * 60 * 1000,
    title: 'Sintel • Açık Kısa Film',
    directorAndGenre: 'Blender Vakfı • Fantastik / Macera',
    durationText: '15dk Tamamlandı',
    dateText: 'Oturum Arşivi • 4 Gün Önce',
    completionPercent: 100,
    coverImage: 'https://img.youtube.com/vi/eRsGyueVLvQ/hqdefault.jpg',
    isHostManaged: false,
    syncSource: 'YouTube Sync',
    badgeFormat: '4K',
    stats: {
      durationMinutes: 15,
      participantsCount: 5,
      participantAvatars: [
        { initial: 'C', bg: 'bg-[#7701d0]/40', text: 'text-[#dcb8ff]' },
        { initial: 'E', bg: 'bg-[#3cdcd1]/20', text: 'text-[#3cdcd1]' },
        { initial: 'S', bg: 'bg-[#fce363]/30', text: 'text-[#fce363]' }
      ],
      syncScorePercent: 99.4,
      avgLatency: '22ms',
      totalInteractions: 185,
      messagesCount: 128,
      reactionsCount: 57,
      peakTimecode: '00:11:30',
      peakReactions: 29
    },
    leaders: [
      {
        name: 'Cem T.',
        avatar: '',
        title: 'Oda Sahibi',
        stat: '48 Mesaj',
        borderTopColor: 'bg-[#dcb8ff]',
        badgeEmoji: '👑',
        badgeBg: 'bg-[#7701d0]'
      },
      {
        name: 'Eren K.',
        avatar: '',
        title: 'Emoji Kralı',
        stat: '24 Reaksiyon',
        borderTopColor: 'bg-[#fce363]',
        badgeEmoji: '🔥',
        badgeBg: 'bg-[#fce363]'
      },
      {
        name: 'Selin D.',
        avatar: '',
        title: 'Sohbet Sesi',
        stat: '15 dk Aktif',
        borderTopColor: 'bg-[#3cdcd1]',
        badgeEmoji: '🎙️',
        badgeBg: 'bg-[#62f9ee]'
      }
    ],
    messages: [
      {
        id: 's-1',
        userId: 'cem',
        userName: 'Cem T.',
        userRole: 'HOST',
        timecode: '00:03:40',
        text: 'Müzik geçişi ve ejderha sahnesine dikkat edin 🐉',
        isPinned: true
      },
      {
        id: 's-2',
        userId: 'eren',
        userName: 'Eren K.',
        userRole: 'Üye',
        timecode: '00:11:30',
        text: 'Final sahnesi her seferinde tüyleri diken diken ediyor 🤯🔥',
        peakMoment: true,
        reactions: [
          { emoji: '🔥', count: 15 },
          { emoji: '🤯', count: 14 }
        ]
      }
    ]
  },
  {
    id: 'cosmos-archive-1',
    roomId: 'cosmos-laundromat',
    createdAtMs: Date.now() - 10 * 24 * 60 * 60 * 1000,
    title: 'Cosmos Laundromat (4K)',
    directorAndGenre: 'Blender Studio • Bilim Kurgu Animasyon',
    durationText: '9dk Yarım Kaldı',
    dateText: 'Oturum Arşivi • 10 Gün Önce',
    completionPercent: 72,
    coverImage: 'https://img.youtube.com/vi/Y-rmzh0PI3c/hqdefault.jpg',
    isHostManaged: false,
    syncSource: 'YouTube Sync',
    badgeFormat: '4K HDR',
    stats: {
      durationMinutes: 9,
      participantsCount: 3,
      participantAvatars: [
        { initial: 'Z', bg: 'bg-[#7701d0]/40', text: 'text-[#dcb8ff]' },
        { initial: 'E', bg: 'bg-[#3cdcd1]/20', text: 'text-[#3cdcd1]' },
        { initial: 'K', bg: 'bg-[#38393e]', text: 'text-[#e3e2e8]' }
      ],
      syncScorePercent: 99.1,
      avgLatency: '31ms',
      totalInteractions: 92,
      messagesCount: 61,
      reactionsCount: 31,
      peakTimecode: '00:06:45',
      peakReactions: 19
    },
    leaders: [
      {
        name: 'Zeynep M.',
        avatar: '',
        title: 'Oda Sahibi',
        stat: '29 Mesaj',
        borderTopColor: 'bg-[#3cdcd1]',
        badgeEmoji: '👑',
        badgeBg: 'bg-[#62f9ee]'
      },
      {
        name: 'Kaan V.',
        avatar: '',
        title: 'Emoji Kralı',
        stat: '16 Reaksiyon',
        borderTopColor: 'bg-[#fce363]',
        badgeEmoji: '🍿',
        badgeBg: 'bg-[#fce363]'
      },
      {
        name: 'Eren K.',
        avatar: '',
        title: 'Katılımcı',
        stat: '9 dk Aktif',
        borderTopColor: 'bg-[#dcb8ff]',
        badgeEmoji: '🎬',
        badgeBg: 'bg-[#7701d0]'
      }
    ],
    messages: [
      {
        id: 'c-1',
        userId: 'zeynep',
        userName: 'Zeynep M.',
        userRole: 'HOST',
        timecode: '00:06:45',
        text: 'Kaldığımız yerden hafta sonu devam edelim 🍿',
        isPinned: true,
        peakMoment: true
      }
    ]
  }
];

export const CURATED_COLLECTIONS: CuratedCollection[] = [
  {
    id: 'col-kisa',
    title: 'Açık Kısa Filmler',
    timeText: 'Bu Cuma • 21:00',
    countText: '6 Video',
    icon: 'theater_comedy',
    iconBg: 'bg-[#93000a]/40',
    iconColor: 'text-[#ffb4ab]',
    badgeColor: 'bg-[#343439]',
    actionText: 'Ortak Liste',
    actionColor: 'text-[#62f9ee]',
    categoryFilter: 'Kısa Film'
  },
  {
    id: 'col-blender',
    title: 'Blender Stüdyo Seçkisi',
    timeText: 'Senin Listen',
    countText: '8 Video',
    icon: 'movie_filter',
    iconBg: 'bg-[#7701d0]/40',
    iconColor: 'text-[#dcb8ff]',
    badgeColor: 'bg-[#343439]',
    actionText: 'Paylaşıldı',
    actionColor: 'text-[#dcb8ff]',
    categoryFilter: 'Animasyon'
  },
  {
    id: 'col-scifi',
    title: 'Bilim Kurgu & 4K',
    timeText: 'Topluluk Odası',
    countText: '11 Video',
    icon: 'smart_toy',
    iconBg: 'bg-[#62f9ee]/20',
    iconColor: 'text-[#62f9ee]',
    badgeColor: 'bg-[#343439]',
    actionText: 'Canlı Senkron',
    actionColor: 'text-[#62f9ee]',
    categoryFilter: 'Bilim Kurgu'
  }
];

export const WATCH_QUEUE_ITEMS = [
  {
    id: 'q-1',
    title: 'Sprite Fright • Blender Açık Kısa Film (4K)',
    duration: '10:29',
    addedBy: 'Deniz A.',
    source: 'YouTube'
  },
  {
    id: 'q-2',
    title: 'Spring • Blender Açık Kısa Film',
    duration: '07:44',
    addedBy: 'Zeynep M.',
    source: 'YouTube'
  },
  {
    id: 'q-3',
    title: 'Sintel • Açık Fantastik Kısa Film',
    duration: '14:48',
    addedBy: 'Eren (Host)',
    source: 'YouTube'
  }
];
