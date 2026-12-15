import { WatchRoom, SessionArchive, FriendUser, CuratedCollection, Participant, ChatMessage } from '../types';
import { DEFAULT_YOUTUBE_URL } from '../lib/youtube';

export const CURRENT_USER = {
  id: 'eren-kara',
  name: 'Eren Kara',
  username: '@erenk',
  location: 'İstanbul, TR',
  roleBadge: 'VIP Sinefil',
  isPro: true,
  avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBiUK5bEHvu_8Nkz8XRYGBf3_aCQmu-cvIGGtLBdBNRQ9WOfCl8VQLrhASMmKuSXI6USkzH5SjF1QJp3KoMNuALeSzxqU7TFaR0KvzHm5_CIcM2Eo6hYqz3P4-wDu7CTIzLZTcjh1SPPxHX4ZSvlAUGSFCrWOUDrmhU-Dj189Aj4yk582YmizUTHrxUxdhVCJmO6I503rq3KiAlSr3b0HV_v3G1SHxvHItG8U4tEYc_U6jbh2N3a3pWgg',
  bio: '🎬 Hafta sonu YouTube Watch Party & Açık Sinema maratonu 🍿 • 4K HDR',
  stats: {
    totalHoursWatched: '342s',
    roomsManaged: 48,
    friendsCount: 124,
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
  progressPercent: 54,
  category: 'Animasyon',
  pin: '7X9A24',
  mediaUrl: DEFAULT_YOUTUBE_URL,
  isLive: true,
  hasVoice: true,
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
    progressPercent: 58,
    category: 'Bilim Kurgu',
    pin: 'TOS4K1',
    mediaUrl: 'https://www.youtube.com/watch?v=R6MlUcmOul8',
    isLive: true,
    hasVoice: true,
    syncLatency: '28ms'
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
    progressPercent: 32,
    category: 'Animasyon',
    pin: 'SPR789',
    mediaUrl: 'https://www.youtube.com/watch?v=WhWc3b3KhnY',
    isLive: true,
    hasVoice: false,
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
    progressPercent: 42,
    category: 'Kısa Film',
    pin: 'SIN4K2',
    mediaUrl: 'https://www.youtube.com/watch?v=eRsGyueVLvQ',
    isLive: true,
    hasVoice: true,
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
    progressPercent: 45,
    category: 'Bilim Kurgu',
    pin: 'COSM4K',
    mediaUrl: 'https://www.youtube.com/watch?v=Y-rmzh0PI3c',
    isLive: true,
    hasVoice: true,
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
    progressPercent: 82,
    category: 'Kısa Film',
    pin: 'AG327Y',
    mediaUrl: 'https://www.youtube.com/watch?v=mN0zPOpADL4',
    isLive: true,
    hasVoice: true,
    syncLatency: '20ms'
  },
  {
    id: 'elephants-dream-open',
    title: 'Elephants Dream (2006)',
    subtitle: 'Blender Foundation • Bilim Kurgu / Açık Film',
    tag: 'YouTube Embed',
    hostName: 'AçıkSinemaKulübü',
    hostInitials: 'AS',
    isVerified: true,
    coverImage: 'https://img.youtube.com/vi/TLkA0RELQ1g/hqdefault.jpg',
    viewersCount: 19,
    timecode: '00:04:10',
    duration: '00:10:53',
    progressPercent: 38,
    category: 'Bilim Kurgu',
    pin: 'ELD006',
    mediaUrl: 'https://www.youtube.com/watch?v=TLkA0RELQ1g',
    isLive: true,
    hasVoice: true,
    syncLatency: '22ms'
  },
  {
    id: 'charge-blender-open',
    title: 'Charge (2022) • 4K Açık Film',
    subtitle: 'Blender Studio • Aksiyon / Bilim Kurgu',
    tag: 'YouTube 4K',
    hostName: 'Eren K.',
    hostInitials: 'EK',
    isVerified: true,
    coverImage: 'https://img.youtube.com/vi/UXqq0ZvbOnk/hqdefault.jpg',
    viewersCount: 27,
    timecode: '00:01:45',
    duration: '00:03:39',
    progressPercent: 48,
    category: '4K Açık Film',
    pin: 'CHG4K9',
    mediaUrl: 'https://www.youtube.com/watch?v=UXqq0ZvbOnk',
    isLive: true,
    hasVoice: true,
    syncLatency: '19ms'
  },
  {
    id: 'sprite-fright-open',
    title: 'Sprite Fright (2021)',
    subtitle: 'Blender Studio • Komedi / Korku Animasyon',
    tag: 'YouTube 4K',
    hostName: 'Selin D.',
    hostInitials: 'SD',
    isVerified: true,
    coverImage: 'https://img.youtube.com/vi/v0_edwYRzOY/hqdefault.jpg',
    viewersCount: 31,
    timecode: '00:05:12',
    duration: '00:10:30',
    progressPercent: 50,
    category: 'Animasyon',
    pin: 'SPRF21',
    mediaUrl: 'https://www.youtube.com/watch?v=v0_edwYRzOY',
    isLive: true,
    hasVoice: true,
    syncLatency: '21ms'
  },
  {
    id: 'wing-it-open',
    title: 'Wing It! (2023)',
    subtitle: 'Blender Studio • Macera / Kısa Film',
    tag: 'YouTube 4K',
    hostName: 'Cem T.',
    hostInitials: 'CT',
    isVerified: true,
    coverImage: 'https://img.youtube.com/vi/u9lj-c29dxI/hqdefault.jpg',
    viewersCount: 18,
    timecode: '00:02:18',
    duration: '00:04:05',
    progressPercent: 56,
    category: '4K Açık Film',
    pin: 'WNG23A',
    mediaUrl: 'https://www.youtube.com/watch?v=u9lj-c29dxI',
    isLive: true,
    hasVoice: true,
    syncLatency: '23ms'
  },
  {
    id: 'coffee-run-open',
    title: 'Coffee Run (2020)',
    subtitle: 'Blender Studio • Dram / Kısa Film',
    tag: 'YouTube Sync',
    hostName: 'Zeynep M.',
    hostInitials: 'ZM',
    isVerified: true,
    coverImage: 'https://img.youtube.com/vi/PVGeM40dABA/hqdefault.jpg',
    viewersCount: 12,
    timecode: '00:01:20',
    duration: '00:02:55',
    progressPercent: 46,
    category: 'Kısa Film',
    pin: 'COF20R',
    mediaUrl: 'https://www.youtube.com/watch?v=PVGeM40dABA',
    isLive: true,
    hasVoice: false,
    syncLatency: '25ms'
  },
  {
    id: 'hero-grease-pencil-open',
    title: 'Hero (2018) • 2D/3D Kısa Film',
    subtitle: 'Blender Studio • Fantastik / Kısa Film',
    tag: 'YouTube Embed',
    hostName: 'Arda Y.',
    hostInitials: 'AY',
    isVerified: true,
    coverImage: 'https://img.youtube.com/vi/pKmSdY56VtY/hqdefault.jpg',
    viewersCount: 15,
    timecode: '00:02:00',
    duration: '00:04:07',
    progressPercent: 49,
    category: 'Kısa Film',
    pin: 'HER018',
    mediaUrl: 'https://www.youtube.com/watch?v=pKmSdY56VtY',
    isLive: true,
    hasVoice: true,
    syncLatency: '26ms'
  },
  {
    id: 'glass-half-open',
    title: 'Glass Half (2015)',
    subtitle: 'Blender Institute • Sanat / Komedi',
    tag: 'YouTube Embed',
    hostName: 'Deniz K.',
    hostInitials: 'DK',
    isVerified: false,
    coverImage: 'https://img.youtube.com/vi/lqiN98z6Dak/hqdefault.jpg',
    viewersCount: 9,
    timecode: '00:01:15',
    duration: '00:03:04',
    progressPercent: 41,
    category: 'Animasyon',
    pin: 'GLS15H',
    mediaUrl: 'https://www.youtube.com/watch?v=lqiN98z6Dak',
    isLive: true,
    hasVoice: true,
    syncLatency: '29ms'
  },
  {
    id: 'caminandes-3-open',
    title: 'Caminandes 3: Llamigos',
    subtitle: 'Blender Studio • Komedi Animasyon',
    tag: 'YouTube Sync',
    hostName: 'Eren K.',
    hostInitials: 'EK',
    isVerified: true,
    coverImage: 'https://img.youtube.com/vi/SkVqJ1SGeL0/hqdefault.jpg',
    viewersCount: 21,
    timecode: '00:01:10',
    duration: '00:02:30',
    progressPercent: 47,
    category: 'Animasyon',
    pin: 'CAM3LL',
    mediaUrl: 'https://www.youtube.com/watch?v=SkVqJ1SGeL0',
    isLive: true,
    hasVoice: true,
    syncLatency: '19ms'
  },
  {
    id: 'caminandes-2-open',
    title: 'Caminandes 2: Gran Dillama',
    subtitle: 'Blender Studio • Aile / Animasyon',
    tag: 'YouTube Embed',
    hostName: 'Selin D.',
    hostInitials: 'SD',
    isVerified: true,
    coverImage: 'https://img.youtube.com/vi/Z4C82eyhwgU/hqdefault.jpg',
    viewersCount: 11,
    timecode: '00:01:05',
    duration: '00:02:26',
    progressPercent: 45,
    category: 'Animasyon',
    pin: 'CAM2GD',
    mediaUrl: 'https://www.youtube.com/watch?v=Z4C82eyhwgU',
    isLive: true,
    hasVoice: false,
    syncLatency: '24ms'
  },
  {
    id: 'caminandes-1-open',
    title: 'Caminandes 1: Llama Drama',
    subtitle: 'Blender Studio • Kısa Animasyon',
    tag: 'YouTube Embed',
    hostName: 'Cem T.',
    hostInitials: 'CT',
    isVerified: true,
    coverImage: 'https://img.youtube.com/vi/Zy6vBxqlapw/hqdefault.jpg',
    viewersCount: 7,
    timecode: '00:00:48',
    duration: '00:01:30',
    progressPercent: 53,
    category: 'Kısa Film',
    pin: 'CAM1LD',
    mediaUrl: 'https://www.youtube.com/watch?v=Zy6vBxqlapw',
    isLive: true,
    hasVoice: true,
    syncLatency: '27ms'
  }
];

export const CATEGORIES = [
  'Tümü',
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
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCpZnbCI-AEIe1v_-BjpXtFDvAmPv7NeSg507Vx525DtYBLmrxNiLCGS3FqObluNvhmNnn40aiHn2lG9db0sRGwS_tSwfwUa1sxV2wXSPXsJfW59S0gRckN_lG_mUWd4Is9SRmIccZBhRq00-M5i8jsN6ZfapxwUj2tTNr9TKJA74Q0x0b6fLX7iIHefq0sziMSWp793jwdrQKsCM2x4AHpn2DmeRsWwPIP1ocVxTxrxGw6nlWyoEbYfQ'
  },
  {
    id: 'zeynep',
    name: 'Zeynep',
    isSpeaking: true,
    roleBadge: 'Top Speaker',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBSpUhN0_yZXKArBBwMA4ckbXhGFNIOzen1uzL7FgNsuN_5kt89PGqppt5q2NCccCtIXJ8bOZs8Hr8lYkVxq5-KdiKUJj3YZuDHcucfWRw9q6eQDV0nYnU5B4wHQ3Fv8u7TPz9dFRY2FbBLRMn5JhvhO56cVHhUt3HTk7h4yl1-zrV0ndkkmXccpVd81X-S6mfekMOMSk34GSa94YPlp6dSPMusVxaKJwqOeNk0kcT3Itowmv2oWjWiVQ'
  },
  {
    id: 'mert',
    name: 'Mert',
    roleBadge: 'Üye',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDRlgkLZln3n53Y9jC7BxdIRfT409YbTeiTIfAe5SIhBylPRqxVT08SsC6EwrN0evRTPJuscE8xGQeJkWLjZfyrr7YT67Z1yWMFYPno0jbXU-xBbJjGeU6XXmdO4p_mPv__5QGOJcKyvCX8if9sRzoiQ4-vcMrqtLguzfNzeSs_hat1nVoOkzq322iCF_mW9o9-ud5xOG0UntxrzMl6NK9mYvCtOSHd048Y51m-O7jm-C5RYjRhZyn2eA'
  },
  {
    id: 'selin',
    name: 'Selin',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCxfuNYvqE0FdsWsIkebGdxY0C5TfsDxTqjRPFrJqVbyn0d0Zf39rjFW0bVwg-2aW5jes3Aqpls-G0BhAMdYcI__LiTYN78ZPvoChm6oEkEXxjuAf_yGIUe_iemoDXuHoQ2m-TB054F3_d8J0Zk_JDDKts9y9Ckxwg9zwUerqUkDCT1ifMC3tFYanLpMiO6anbXm7sSCfX9SUTobU2tKOqyKz7-9IUEaBU5ke3BqNL1zAbjnfp_oYtvew'
  },
  {
    id: 'kaan',
    name: 'Kaan',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCHVckd8NUX0b-49Z6bujVjzYHwXrEXYivYwggedS74C8rgNFxQBv7YdPvQGijwTiiQUZcnTKDTVsRYjWpegTKY-oJtFVT7eIv3bMmNFFY_dYm8-ZnERBMWjvx9DZwbCf6y67L0ruZh2RrI4Y6KBa4vlidXMagAe_L3GKS9-dK-YtcQ57qOgOaYeQVAwsRj32n1MkNtrLrLJ-MSArJ7vdWnB8F3wVqVIexBkREYY0piyBDL4F-NJTx7_Q'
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
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAlCKvc9M8CNj7aaFfrHkrICWFfbJ8M9yMzk6wOOaFWcoDmehC3tZii2ignmha6ldyLpLlz9OM5HWMk4i8dedxdaYkgaJjX9g9_vojeE2xuWzNWnT4UIwtUEO3292UJG3VvTf13NZAtlhkSldGbIXoVR9hMekOQpIyNA6jBB8pkOWNQxX3TK43jqiWxuzHlvztmgRAO9gpJFd4bRnBt4hL_LFeAKMLk9_SkVkYxmtULzvnPTMuAYp3kwQ',
    status: 'online',
    statusText: 'Çevrim İçi',
    lastWatched: 'Big Buck Bunny (4K)',
    loyaltyBadge: true
  },
  {
    id: 'kaan',
    name: 'Kaan V.',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuABv3HsfH9TrjuCgNlWBGdrZwyVc5yM2Kh9sIfID3s9g_gTYhv0nxVR-IB0IdW_wwYgK_R6xkbJz9kZyVE00ed68G5iQ5FnLJMPwrab86zTZJBqZWYsBx6htRDWDUkthm7pRDixQibGC9u-1hNYwxybVF4BsgrFqCtywNuwIgQnnZI5zdMXQwSCC2KEBYbGYYtYEqjDPvA3DyYWcYaQEZCw0WoGXV9JwhZAkUecPOAHOYH3DnUlxXpfVw',
    status: 'idle',
    statusText: 'Boşta (15 dk)',
    lastWatched: 'Tears of Steel'
  },
  {
    id: 'ayse',
    name: 'Ayşe K.',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB_szWWGAzmM2MAsoMOjud4J5Q_jb-wzmKwzFNZHv4u8TOHi4wT6Tr928jc3L2W_5RPpQEhNeW0ZMSTznuaUt4DONVc571fQ4Q84dhhmULgC-N_iQyn5RMKl2SuxTLJyEuiO5JYL5YTZopuwFMho5gTyGRBBtn3vxktb4JoDAqrX3Te8Z7k94CmRdXdg95DTbTSVv5ozszCWO-pdcw3neCWbt1FG2W-ny-s-z7YuKla2s-ABho0hHOvVg',
    status: 'watching',
    statusText: 'Açık Sinema Canlı Yayını',
    watchSyncType: 'YT Sync'
  },
  {
    id: 'can',
    name: 'Can P.',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBz65osH7sl92wYaoHrNDPKyCKXtwnN7WbOQqHnlDMEYjbn7vwYycKcyrPrmu8QUNR-1Pbri2jgt07_OgSl3rLf6x0N0n24nMaKtjYaBSfADse8hwTbJFZnwZv6Kuc-U8eKjT_ZVZtF5UZp34NnbKatV2-zt0HpVxWoZpHIX02Dhy87CqR912oS_BL54LeuCTPk5TLYcNgsDrUu7YljLOuUWwMcsSKWgN-XFU__EcaAMeOL9Su_Kwxb4Q',
    status: 'offline',
    statusText: 'Çevrim Dışı (2s önce)'
  }
];

export const OPEN_SESSION_ARCHIVE: SessionArchive = {
  id: 'tears-of-steel-archive-1',
  title: 'Tears of Steel',
  directorAndGenre: 'Blender Vakfı • Açık Bilim Kurgu Kısa Film',
  durationText: '12dk Tamamlandı',
  dateText: 'Oturum Arşivi • 14 Ekim',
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
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDsdqC3L7aL0JYoeeJVg-Ok0zg8IvVDCmaKy23PRw0yH0GTm_a_TIBALb52Ieb0iBjqZQ7Jp6kXTi7ttIvVi5bryEEfs3d2VvIxlyP0IKnVqAC_jhf7faRSDUtALcK_1t4oARlSWl7VTvZtQ_4OqIkCucuinolpKqsSsMcFPXzQrnWHF6oPqt-1jSVro8YH0e1qg6QuiwTY8gDWaFCjN42ql5xbGNT7mcgtPeJlELN8shqPdLkzP7ce5w',
      title: 'En Çok Konuşan',
      stat: '54 Mesaj',
      borderTopColor: 'bg-[#3cdcd1]',
      badgeEmoji: '💬',
      badgeBg: 'bg-[#62f9ee]'
    },
    {
      name: 'Mert B.',
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA9cGcXCF84GVOjzVFgtjiAKrLmPThz60DzTnio9mD0i9FbkAq-CfYx8YVtnc1pPEXSipqA2UklSGD8NNaMCKYwNvPeC-bSNnOH8EUYbfj4lzyJhEMSKYsVkNysMxC9NOqELIW0qWQnJsU8RH9DVx7CbesvJNV63rKiZduZET5eXuW0PP494wEnfdN7juF0e-_cxPzhpHrrzzHT0yRxWdjF6w62g3FcB8E4vKNE4oB9Bxu54HmbojHPfA',
      title: 'Emoji Kralı',
      stat: '28 Reaksiyon',
      borderTopColor: 'bg-[#fce363]',
      badgeEmoji: '👑',
      badgeBg: 'bg-[#fce363]'
    },
    {
      name: 'Selin D.',
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD5G3mXl_6voYNkU_LT7rVfH0osMqUnrtEgQ51dCXv8zPxsO8DteRq5hraFM7xZi0BgGkcbDM-G1IsLYyQaxo1hsSp4IhSPZthKv-rM4HBim532N6ugs9N9RJQHqzqYMZdbaIlCIxH9v1jPnyHos5WHrBXEDtSdKR3NpPGvN79C2Xf65WSY9h1oMVNZKEjjWIv292mtp8E1_Olakrd4ig8g7SPmc3d_7_Q0f5EXmrUnGEG-7kEjLKRPPQ',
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
    actionColor: 'text-[#62f9ee]'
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
    actionColor: 'text-[#dcb8ff]'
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
    actionColor: 'text-[#62f9ee]'
  }
];

export const WATCH_QUEUE_ITEMS = [
  {
    id: 'q-1',
    title: 'Spring • Blender Açık Kısa Film',
    duration: '07:44',
    addedBy: 'Zeynep M.',
    source: 'YouTube'
  },
  {
    id: 'q-2',
    title: 'Sintel • Açık Fantastik Kısa Film',
    duration: '14:48',
    addedBy: 'Eren (Host)',
    source: 'YouTube'
  },
  {
    id: 'q-3',
    title: 'Tears of Steel • Açık Bilim Kurgu Kısa Film',
    duration: '12:14',
    addedBy: 'Mert B.',
    source: 'YouTube'
  }
];
