import React, { useState } from 'react';
import { CATEGORIES } from '../data/mockData';
import { useFirebase } from '../context/FirebaseContext';
import { formatSeconds, resolveRoomCoverImage } from '../lib/youtube';
import { getImdbMetaForMediaUrl, getImdbUrl } from '../lib/imdb';
import { CuratedYouTubeMovie, WatchRoom } from '../types';
import { Avatar } from './Avatar';
import { ImdbMoviesShowcase } from './ImdbMoviesShowcase';
import { HorizontalScroller } from './HorizontalScroller';

interface HomeScreenProps {
  onJoinRoom: (roomId: string) => void;
  onOpenCreateModal: () => void;
  onViewAllRooms?: () => void;
  onShowToast: (message: string) => void;
}

function extractPinFromClipboard(text: string): string {
  const trimmed = text.trim();
  const urlMatch = trimmed.match(/[?&]pin=([a-zA-Z0-9]{4,8})/i);
  if (urlMatch) return urlMatch[1].toUpperCase();
  const codeMatch = trimmed.match(/Oda\s+Kodu:\s*([a-zA-Z0-9]{4,8})/i);
  if (codeMatch) return codeMatch[1].toUpperCase();
  return trimmed.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onJoinRoom,
  onOpenCreateModal,
  onViewAllRooms,
  onShowToast
}) => {
  const {
    liveRooms,
    featuredHeroRoom,
    deletedRoomIds,
    userProfile,
    isUserRoomHost,
    bookmarkedRoomIds,
    toggleBookmarkRoom,
    createRoomInFirestore
  } = useFirebase();
  const [selectedCategory, setSelectedCategory] = useState('Tümü');
  const [pinInput, setPinInput] = useState('');
  const [launchingMovieId, setLaunchingMovieId] = useState<string | null>(null);

  const resolveRoomImdb = (room: WatchRoom) => {
    if (typeof room.imdbRating === 'number' && room.imdbId) {
      return {
        imdbRating: room.imdbRating,
        imdbId: room.imdbId,
        imdbUrl: getImdbUrl(room.imdbId)
      };
    }
    return getImdbMetaForMediaUrl(room.mediaUrl || room.videoUrl);
  };

  const heroImdb = resolveRoomImdb(featuredHeroRoom);

  const isHeroVisible =
    !deletedRoomIds.includes(featuredHeroRoom.id) &&
    (!featuredHeroRoom.isPrivate || isUserRoomHost(featuredHeroRoom));

  // All non-deleted rooms (used for exact PIN lookup including private rooms)
  const allActiveRooms = [
    ...(deletedRoomIds.includes(featuredHeroRoom.id) ? [] : [featuredHeroRoom]),
    ...liveRooms.filter((r) => !deletedRoomIds.includes(r.id))
  ];

  // Public discovery list: hide other users' private rooms
  const discoverableRooms = liveRooms.filter(
    (r) => !deletedRoomIds.includes(r.id) && (!r.isPrivate || isUserRoomHost(r))
  );

  const filteredRooms =
    selectedCategory === 'Tümü'
      ? discoverableRooms
      : discoverableRooms.filter((r) => r.category === selectedCategory);

  const handleJoinByPin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanPin = pinInput.trim().toUpperCase();
    if (!cleanPin) {
      onShowToast('Lütfen oda PIN kodunu girin.');
      return;
    }

    const foundRoom = allActiveRooms.find((r) => r.pin?.toUpperCase() === cleanPin);
    if (foundRoom) {
      onShowToast(`"${foundRoom.title}" odasına bağlanılıyor...`);
      setPinInput('');
      onJoinRoom(foundRoom.id);
    } else {
      onShowToast(`"${cleanPin}" koduna sahip aktif bir oda bulunamadı.`);
    }
  };

  const handlePastePin = async () => {
    try {
      if (!navigator.clipboard?.readText) {
        onShowToast('Tarayıcı pano okuma izni desteklemiyor, kodu elle yazabilirsiniz.');
        return;
      }
      const rawText = await navigator.clipboard.readText();
      const extracted = extractPinFromClipboard(rawText || '');
      if (extracted) {
        setPinInput(extracted);
        onShowToast(`PIN panodan yapıştırıldı: ${extracted}`);
      } else {
        onShowToast('Panoda geçerli bir oda PIN kodu bulunamadı.');
      }
    } catch {
      onShowToast('Pano izni reddedildi, lütfen oda kodunu kutucuğa yazın.');
    }
  };

  const handleToggleBookmark = async (roomId: string, title: string) => {
    const added = await toggleBookmarkRoom(roomId);
    onShowToast(
      added ? `"${title}" favorilere kaydedildi! ⭐` : `"${title}" favorilerden kaldırıldı`
    );
  };

  const handleOpenMovieRoom = async (movie: CuratedYouTubeMovie) => {
    if (launchingMovieId) return;
    setLaunchingMovieId(movie.id);
    try {
      const totalDurationSec = Math.max(60, movie.durationMinutes * 60);
      const roomId = await createRoomInFirestore({
        title: `${movie.title} (${movie.year})`,
        subtitle: `${movie.director} • ${movie.genre}`,
        tag: 'YouTube IMDb',
        category: movie.category,
        coverImage: movie.thumbnailUrl,
        mediaUrl: movie.youtubeUrl,
        videoUrl: movie.youtubeUrl,
        duration: formatSeconds(totalDurationSec),
        totalDurationSec,
        imdbRating: movie.imdbRating,
        imdbId: movie.imdbId,
        isPrivate: false,
        isVoiceEnabled: true,
        isHostOnlyControl: true
      });
      onShowToast(`"${movie.title}" izleme odası açıldı ve senkronize edildi! 🎬`);
      onJoinRoom(roomId);
    } finally {
      setLaunchingMovieId(null);
    }
  };

  return (
    <div className="flex flex-col w-full px-4 pb-28 pt-2 gap-6 max-w-2xl mx-auto">
      {/* Header Action Row: Quick Create Party */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#62f9ee] shadow-[0_0_10px_rgba(98,249,238,0.9)] animate-pulse"></span>
          <span className="font-headline-sm text-[18px] font-bold text-[#e3e2e8] tracking-tight">
            Oda Keşfi
          </span>
        </div>
        <button
          onClick={onOpenCreateModal}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] text-[#0d0e12] font-label-md text-xs font-bold shadow-[0_0_16px_rgba(98,249,238,0.4)] active:scale-95 transition-transform cursor-pointer"
          type="button"
        >
          <span className="material-symbols-outlined text-[18px]">add_circle</span>
          <span>+ Oda Oluştur</span>
        </button>
      </div>

      {/* Featured Hero Banner (Cinematic Live Party) */}
      {isHeroVisible && (
        <div className="relative w-full rounded-2xl overflow-hidden bg-[#1f1f24] shadow-[0_12px_32px_rgba(0,0,0,0.6)]">
          <div
            className="w-full h-64 bg-cover bg-center transition-transform duration-700 hover:scale-105"
            style={{
              backgroundImage: `url('${resolveRoomCoverImage(
                featuredHeroRoom.mediaUrl,
                featuredHeroRoom.coverImage
              )}')`
            }}
          >
            <div className="w-full h-full bg-gradient-to-t from-[#121317] via-[#121317]/60 to-transparent flex flex-col justify-between p-4">
              {/* Live Tag & Viewer Presence */}
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0d0e12]/80 backdrop-blur-md text-[#62f9ee] font-label-sm text-[11px] font-bold">
                  <span className="w-2 h-2 rounded-full bg-[#62f9ee] shadow-[0_0_8px_#62f9ee] animate-ping"></span>
                  🔥 TREND İZLEME PARTİSİ
                </span>
                <div className="flex items-center gap-1.5 bg-[#0d0e12]/75 backdrop-blur-md pl-1.5 pr-2.5 py-1 rounded-full border border-[#343439]/60">
                  <Avatar
                    src={userProfile.avatar}
                    name={userProfile.name}
                    size="xs"
                    className="ring-1 ring-[#62f9ee]/40"
                  />
                  <span className="font-label-sm text-[10px] font-bold text-[#dcb8ff]">
                    +{featuredHeroRoom.viewersCount} İzleyici
                  </span>
                </div>
              </div>

              {/* Meta Details & CTA */}
              <div className="flex flex-col gap-2.5">
                <div>
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="px-2 py-0.5 rounded-full bg-[#7701d0]/70 text-[#dcb8ff] font-label-sm text-[10px] font-semibold">
                      {featuredHeroRoom.tag}
                    </span>
                    {heroImdb && (
                      <a
                        href={heroImdb.imdbUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#f5c518] hover:bg-[#ffd53d] text-[#121317] font-timecode text-[10px] font-extrabold transition-transform active:scale-95"
                        title="IMDb sayfasını aç"
                      >
                        <span>IMDb</span>
                        <span>{heroImdb.imdbRating.toFixed(1)}</span>
                      </a>
                    )}
                    <span className="text-[#bacac7] font-label-sm text-xs">
                      Host: {featuredHeroRoom.hostName}
                    </span>
                  </div>
                  <h1 className="font-headline-md text-2xl font-bold text-white tracking-tight leading-tight">
                    {featuredHeroRoom.title}
                  </h1>
                  <p className="font-body-sm text-xs text-[#bacac7] mt-0.5 truncate">
                    {featuredHeroRoom.subtitle || 'YouTube Embed • Canlı İzleme Odası'}
                  </p>
                </div>
                <button
                  onClick={() => onJoinRoom(featuredHeroRoom.id)}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-gradient-to-r from-[#62f9ee] via-[#3cdcd1] to-[#dcb8ff] text-[#0d0e12] font-label-lg text-sm font-bold shadow-[0_0_20px_rgba(98,249,238,0.5)] active:scale-[0.98] transition-all hover:brightness-105 cursor-pointer"
                  type="button"
                >
                  <span
                    className="material-symbols-outlined text-[20px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    play_arrow
                  </span>
                  <span>Watch Party Başlat</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hızlı Katılım Kartı (Quick Room Join Card) */}
      <div className="relative w-full rounded-2xl bg-[#1a1b20] p-4 shadow-lg backdrop-blur-xl border border-[#343439]/40">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#62f9ee] text-[20px]">key</span>
            <span className="font-label-lg text-sm font-semibold text-[#e3e2e8]">
              Hızlı Oda Katılımı
            </span>
          </div>
          <span className="font-label-sm text-xs text-[#bacac7]">Özel Oda PIN</span>
        </div>
        <form className="flex items-center gap-2" onSubmit={handleJoinByPin}>
          <div className="relative flex-1">
            <input
              className="w-full h-11 px-3.5 pr-16 rounded-xl bg-[#0d0e12] text-white font-timecode text-base sm:text-sm uppercase tracking-wider placeholder:text-[#bacac7]/40 focus:outline-none focus:ring-1 focus:ring-[#62f9ee] transition-all"
              id="roomPinInput"
              maxLength={8}
              placeholder="Örn: 7X9A24"
              type="text"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
            />
            <button
              className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] px-2.5 font-label-sm text-xs text-[#62f9ee] hover:text-white active:scale-95 transition-all cursor-pointer"
              onClick={handlePastePin}
              type="button"
            >
              Yapıştır
            </button>
          </div>
          <button
            className="h-11 px-5 rounded-xl bg-[#62f9ee] text-[#003734] font-label-lg text-sm font-bold shadow-[0_0_14px_rgba(98,249,238,0.35)] active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer hover:bg-[#3cdcd1]"
            type="submit"
          >
            <span>Katıl</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </button>
        </form>
      </div>

      {/* YouTube Filmleri + IMDb Puanları Vitrin Bölümü */}
      <ImdbMoviesShowcase
        onOpenMovieRoom={handleOpenMovieRoom}
        launchingMovieId={launchingMovieId}
      />

      {/* Popüler Kategori Filtreleri */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="font-headline-sm text-base font-semibold text-[#e3e2e8]">
            Kategoriler
          </span>
          <span className="font-label-sm text-xs text-[#bacac7]">{CATEGORIES.length} Kategori</span>
        </div>
        <HorizontalScroller
          scrollStep={220}
          ariaLabel="Kategoriler"
          className="flex items-center gap-2 py-1"
        >
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 px-4 py-2 rounded-full font-label-md text-xs whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#62f9ee] text-[#003734] font-bold shadow-[0_0_12px_rgba(98,249,238,0.4)]'
                    : 'bg-[#292a2e] text-[#e3e2e8] hover:text-white hover:bg-[#343439]'
                }`}
                type="button"
              >
                {cat}
              </button>
            );
          })}
        </HorizontalScroller>
      </div>

      {/* Canlı Odalar Akışı (Live Rooms Stream) */}
      <div className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#ffb4ab] shadow-[0_0_8px_#ffb4ab] animate-pulse"></span>
            <h2 className="font-headline-sm text-base font-semibold text-[#e3e2e8]">Canlı Odalar</h2>
          </div>
          <button
            onClick={() => (onViewAllRooms ? onViewAllRooms() : setSelectedCategory('Tümü'))}
            className="font-label-md text-xs text-[#3cdcd1] hover:text-white transition-colors flex items-center gap-0.5 cursor-pointer"
          >
            <span>Tümünü Gör ({discoverableRooms.length})</span>
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </button>
        </div>

        {filteredRooms.length === 0 ? (
          <div className="w-full rounded-2xl bg-[#1a1b20] border border-[#343439]/40 p-6 flex flex-col items-center text-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#292a2e] flex items-center justify-center text-[#62f9ee]">
              <span className="material-symbols-outlined text-[24px]">movie_filter</span>
            </div>
            <div>
              <p className="font-headline-sm text-sm font-bold text-white">
                "{selectedCategory}" kategorisinde aktif oda yok
              </p>
              <p className="text-xs text-[#bacac7] mt-1">
                Bu kategoride ilk Watch Party odasını hemen sen başlatabilirsin!
              </p>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('Tümü')}
                className="px-4 py-2 rounded-full bg-[#292a2e] text-white text-xs font-semibold hover:bg-[#343439] cursor-pointer"
              >
                Tüm Odaları Gör
              </button>
              <button
                type="button"
                onClick={onOpenCreateModal}
                className="px-4 py-2 rounded-full bg-[#62f9ee] text-[#003734] text-xs font-bold hover:brightness-105 cursor-pointer"
              >
                + Oda Oluştur
              </button>
            </div>
          </div>
        ) : (
          filteredRooms.map((room) => {
            const isBookmarked = bookmarkedRoomIds.includes(room.id);
            const isOwnPrivate = Boolean(room.isPrivate) && isUserRoomHost(room);
            const roomImdb = resolveRoomImdb(room);
            return (
              <div
                key={room.id}
                className="w-full rounded-2xl bg-[#1a1b20] overflow-hidden shadow-md flex flex-col border border-[#343439]/30 hover:border-[#62f9ee]/40 transition-all"
              >
                <div
                  className="relative w-full h-40 bg-cover bg-center cursor-pointer"
                  style={{
                    backgroundImage: `url('${resolveRoomCoverImage(
                      room.mediaUrl,
                      room.coverImage
                    )}')`
                  }}
                  onClick={() => onJoinRoom(room.id)}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1a1b20] via-[#1a1b20]/40 to-transparent"></div>
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap pr-10">
                    <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0d0e12]/80 backdrop-blur-md text-[#ffb4ab] font-label-sm text-[11px] font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#ffb4ab] shadow-[0_0_6px_#ffb4ab] animate-pulse"></span>
                      {room.viewersCount} İzliyor
                    </span>
                    <span className="px-2 py-1 rounded-full bg-[#0d0e12]/80 backdrop-blur-md text-[#62f9ee] font-timecode text-[11px] font-medium">
                      {room.timecode}
                    </span>
                    {roomImdb && (
                      <a
                        href={roomImdb.imdbUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#f5c518] hover:bg-[#ffd53d] text-[#121317] font-timecode text-[10px] font-extrabold shadow-md transition-transform active:scale-95"
                        title="IMDb sayfasını aç"
                      >
                        <span>IMDb</span>
                        <span>{roomImdb.imdbRating.toFixed(1)}</span>
                      </a>
                    )}
                    {isOwnPrivate && (
                      <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-[#7701d0]/85 backdrop-blur-md text-[#efdbff] font-label-sm text-[10px] font-bold">
                        <span className="material-symbols-outlined text-[12px]">lock</span>
                        Gizli
                      </span>
                    )}
                  </div>
                  <div className="absolute top-3 right-3">
                    <button
                      aria-label="Kaydet"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleBookmark(room.id, room.title);
                      }}
                      className={`w-8 h-8 rounded-full backdrop-blur-md flex items-center justify-center transition-all cursor-pointer ${
                        isBookmarked
                          ? 'bg-[#dcb8ff] text-[#480081] shadow-[0_0_8px_rgba(220,184,255,0.7)]'
                          : 'bg-[#0d0e12]/70 text-[#e3e2e8] hover:text-white'
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-[18px]"
                        style={{ fontVariationSettings: isBookmarked ? "'FILL' 1" : "'FILL' 0" }}
                      >
                        bookmark
                      </span>
                    </button>
                  </div>
                </div>

                <div className="p-3.5 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col min-w-0">
                      <h3
                        onClick={() => onJoinRoom(room.id)}
                        className="font-headline-sm text-base font-bold text-white truncate cursor-pointer hover:text-[#62f9ee] transition-colors"
                      >
                        {room.title}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-1">
                        <Avatar src={room.hostAvatar} name={room.hostName} size="xs" />
                        <span className="font-body-sm text-xs text-[#bacac7] truncate">
                          {room.hostName}
                        </span>
                        {room.isVerified && (
                          <span className="material-symbols-outlined text-[14px] text-[#dcb8ff]">
                            verified
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => onJoinRoom(room.id)}
                      className="shrink-0 px-4 py-2 rounded-xl bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] text-[#0d0e12] font-label-md text-xs font-bold shadow-[0_0_12px_rgba(98,249,238,0.3)] active:scale-95 transition-all hover:brightness-105 cursor-pointer"
                      type="button"
                    >
                      Odaya Gir
                    </button>
                  </div>

                  {/* Sync Progress Bar */}
                  <div className="w-full flex items-center gap-2 pt-1">
                    <div className="flex-1 h-1.5 rounded-full bg-[#343439] overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#dcb8ff] to-[#62f9ee] rounded-full transition-all duration-500"
                        style={{ width: `${room.progressPercent}%` }}
                      ></div>
                    </div>
                    <span className="font-timecode text-[11px] text-[#bacac7] font-medium">
                      {room.progressPercent}%
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Community Activity Strip */}
      <div
        onClick={() =>
          onShowToast('Ses kanalları aktif: Kulaklık modunda 3D mekansal ses devrede')
        }
        className="w-full p-4 rounded-2xl bg-[#292a2e] flex items-center justify-between border border-[#343439] cursor-pointer hover:bg-[#343439] transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#7701d0] flex items-center justify-center text-[#dcb8ff] shadow-[0_0_12px_rgba(220,184,255,0.4)]">
            <span className="material-symbols-outlined text-[20px]">headset_mic</span>
          </div>
          <div>
            <div className="font-label-md text-xs font-semibold text-white">Sesli Sohbet Açık</div>
            <div className="font-body-sm text-xs text-[#bacac7]">
              Kulaklığınızı takıp arkadaşlarınızla izleyin
            </div>
          </div>
        </div>
        <span className="material-symbols-outlined text-[#62f9ee] text-[20px] animate-pulse">
          volume_up
        </span>
      </div>
    </div>
  );
};
