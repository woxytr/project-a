import React, { useState } from 'react';
import { CURATED_COLLECTIONS } from '../data/mockData';
import { useFirebase } from '../context/FirebaseContext';
import { copyTextToClipboard, resolveRoomCoverImage } from '../lib/youtube';
import { Avatar } from './Avatar';
import { HorizontalScroller } from './HorizontalScroller';

interface MyRoomsScreenProps {
  onOpenLiveRoom: (roomId: string) => void;
  onOpenSessionDetails: (sessionId: string) => void;
  onOpenCreateModal: () => void;
  onShowToast: (message: string) => void;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const MyRoomsScreen: React.FC<MyRoomsScreenProps> = ({
  onOpenLiveRoom,
  onOpenSessionDetails,
  onOpenCreateModal,
  onShowToast
}) => {
  const {
    liveRooms,
    featuredHeroRoom,
    deletedRoomIds,
    bookmarkedRoomIds,
    toggleBookmarkRoom,
    sessionArchives,
    isUserRoomHost,
    deleteRoomFromFirestore,
    userProfile
  } = useFirebase();

  const [activeTab, setActiveTab] = useState<'history' | 'favorites'>('history');
  const [filterChip, setFilterChip] = useState('Tümü');
  const [searchQuery, setSearchQuery] = useState('');
  const [dismissUnfinished, setDismissUnfinished] = useState(false);
  const [confirmDeleteRoomId, setConfirmDeleteRoomId] = useState<string | null>(null);

  const allActiveRooms = [
    ...(deletedRoomIds.includes(featuredHeroRoom.id) ? [] : [featuredHeroRoom]),
    ...liveRooms.filter((r) => !deletedRoomIds.includes(r.id))
  ];

  const myHostedRooms = allActiveRooms.filter(
    (r) => r.id.startsWith('room-') && isUserRoomHost(r)
  );

  const bookmarkedRooms = allActiveRooms.filter((r) => bookmarkedRoomIds.includes(r.id));

  const queryLower = searchQuery.trim().toLowerCase();
  const now = Date.now();

  const filteredHostedRooms = myHostedRooms.filter((room) => {
    if (queryLower) {
      const hit =
        room.title.toLowerCase().includes(queryLower) ||
        room.subtitle.toLowerCase().includes(queryLower) ||
        room.pin.toLowerCase().includes(queryLower) ||
        room.category.toLowerCase().includes(queryLower);
      if (!hit) return false;
    }
    if (filterChip === 'Yarım Kalanlar' && room.progressPercent >= 95) return false;
    if (filterChip === 'Arkadaşlarla' && room.viewersCount < 2) return false;
    return true;
  });

  const filteredArchives = sessionArchives.filter((arch) => {
    if (queryLower) {
      const hit =
        arch.title.toLowerCase().includes(queryLower) ||
        arch.directorAndGenre.toLowerCase().includes(queryLower) ||
        arch.syncSource.toLowerCase().includes(queryLower);
      if (!hit) return false;
    }
    if (filterChip === 'Son 7 Gün') {
      const ts = arch.createdAtMs || 0;
      if (now - ts > SEVEN_DAYS_MS) return false;
    }
    if (filterChip === 'Arkadaşlarla' && arch.stats.participantsCount < 2) {
      return false;
    }
    if (filterChip === 'Yarım Kalanlar' && arch.completionPercent >= 100) {
      return false;
    }
    return true;
  });

  const filteredBookmarkedRooms = bookmarkedRooms.filter((room) => {
    if (!queryLower) return true;
    return (
      room.title.toLowerCase().includes(queryLower) ||
      room.subtitle.toLowerCase().includes(queryLower) ||
      room.category.toLowerCase().includes(queryLower) ||
      room.hostName.toLowerCase().includes(queryLower)
    );
  });

  const unfinishedArchive =
    sessionArchives.find((a) => a.completionPercent < 100) || null;
  const continueRoom = !deletedRoomIds.includes(featuredHeroRoom.id)
    ? featuredHeroRoom
    : allActiveRooms[0] || null;

  const historyTotalCount = myHostedRooms.length + sessionArchives.length;
  const favoritesTotalCount = bookmarkedRooms.length + CURATED_COLLECTIONS.length;

  const handleCopyPin = async (pin: string, title: string) => {
    await copyTextToClipboard(pin);
    onShowToast(`"${title}" oda kodu (${pin}) kopyalandı!`);
  };

  const handleDeleteHostedRoom = async (roomId: string, title: string) => {
    await deleteRoomFromFirestore(roomId);
    setConfirmDeleteRoomId(null);
    onShowToast(`"${title}" odası silindi.`);
  };

  const handleToggleBookmark = async (roomId: string, title: string) => {
    const added = await toggleBookmarkRoom(roomId);
    onShowToast(
      added ? `"${title}" favorilere eklendi ⭐` : `"${title}" favorilerden kaldırıldı`
    );
  };

  return (
    <div className="flex flex-col w-full pb-28 pt-2 gap-4 max-w-2xl mx-auto selection:bg-[#62f9ee] selection:text-[#00716b]">
      {/* Segmented Tab Switcher */}
      <div className="px-4 pt-1">
        <div className="flex items-center p-1 bg-[#1a1b20] rounded-full shadow-inner border border-[#343439]/40">
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-full transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'bg-[#343439] text-white shadow-[0_0_12px_rgba(98,249,238,0.2)] font-semibold'
                : 'text-[#bacac7] hover:text-white'
            }`}
          >
            <span className="font-label-md text-xs">Odalar &amp; Geçmiş</span>
            <span className="px-1.5 py-0.5 rounded-full bg-[#62f9ee] text-[#003734] font-label-sm text-[10px] font-bold shadow-[0_0_8px_rgba(98,249,238,0.5)]">
              {historyTotalCount}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('favorites')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-full transition-all cursor-pointer ${
              activeTab === 'favorites'
                ? 'bg-[#343439] text-white shadow-[0_0_12px_rgba(220,184,255,0.3)] font-semibold'
                : 'text-[#bacac7] hover:text-white'
            }`}
          >
            <span className="font-label-md text-xs">Favoriler &amp; Listem</span>
            <span className="px-1.5 py-0.5 rounded-full bg-[#292a2e] text-[#dcb8ff] font-label-sm text-[10px] font-bold">
              {favoritesTotalCount}
            </span>
          </button>
        </div>
      </div>

      {/* Shared Stats Glass Banner */}
      <div className="px-4">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1f1f24] via-[#292a2e] to-[#1a1b20] p-4 shadow-lg border border-[#343439]/40">
          <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-[#7701d0]/15 blur-2xl pointer-events-none"></div>
          <div className="absolute -left-6 -bottom-6 w-28 h-28 rounded-full bg-[#62f9ee]/15 blur-2xl pointer-events-none"></div>

          <div className="flex items-center justify-between pb-3">
            <div className="flex items-center gap-1.5">
              <span
                className="material-symbols-outlined text-[#62f9ee] text-[20px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                electric_bolt
              </span>
              <span className="font-label-sm text-[11px] uppercase tracking-wider text-[#62f9ee] font-bold">
                Senkron İstatistiklerin
              </span>
            </div>
            <span className="font-timecode text-[10px] text-[#bacac7] bg-[#0d0e12] px-2 py-0.5 rounded-full">
              {myHostedRooms.length} Aktif Odan
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-[#0d0e12]/60 backdrop-blur-sm border border-[#343439]/20">
              <span className="font-headline-sm text-lg text-white font-bold tracking-tight">
                {userProfile.stats.totalHoursWatched}
              </span>
              <span className="font-label-sm text-[10px] text-[#bacac7] mt-0.5">
                Birlikte İzleme
              </span>
            </div>
            <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-[#0d0e12]/60 backdrop-blur-sm border border-[#343439]/20">
              <span className="font-headline-sm text-lg text-[#dcb8ff] font-bold tracking-tight">
                {sessionArchives.length}
              </span>
              <span className="font-label-sm text-[10px] text-[#bacac7] mt-0.5">
                Kayıtlı Oturum
              </span>
            </div>
            <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-[#0d0e12]/60 backdrop-blur-sm border border-[#343439]/20">
              <span className="font-headline-sm text-lg text-[#fce363] font-bold tracking-tight">
                {bookmarkedRooms.length}
              </span>
              <span className="font-label-sm text-[10px] text-[#bacac7] mt-0.5 truncate max-w-full">
                Favori Oda
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Dynamic Filter Chips */}
      <div className="px-4 flex flex-col gap-2">
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3.5 text-[#bacac7] text-[18px]">
            search
          </span>
          <input
            className="w-full bg-[#1a1b20] text-white placeholder:text-[#bacac7] text-base sm:text-sm font-body-sm pl-10 pr-11 py-2.5 rounded-full focus:outline-none focus:ring-1 focus:ring-[#62f9ee] transition-all border border-[#343439]/40"
            placeholder={
              activeTab === 'history'
                ? 'Oda, geçmiş oturum veya PIN ara...'
                : 'Favori odalarda veya listelerde ara...'
            }
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Temizle"
              onClick={() => setSearchQuery('')}
              className="absolute right-1 text-[#bacac7] hover:text-white transition-all flex items-center justify-center min-w-[40px] min-h-[40px] active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          )}
        </div>

        {/* Filter Rail (History tab) */}
        {activeTab === 'history' && (
          <HorizontalScroller
            scrollStep={200}
            ariaLabel="Geçmiş filtreleri"
            className="flex items-center gap-2 py-0.5"
          >
            {['Tümü', 'Son 7 Gün', 'Arkadaşlarla', 'Yarım Kalanlar'].map((chip) => {
              const isSel = filterChip === chip;
              return (
                <button
                  key={chip}
                  onClick={() => setFilterChip(chip)}
                  className={`flex-shrink-0 px-3 py-1.5 rounded-full font-label-md text-xs transition-colors cursor-pointer flex items-center gap-1.5 ${
                    isSel
                      ? 'bg-[#62f9ee] text-[#003734] font-bold shadow-[0_0_10px_rgba(98,249,238,0.35)]'
                      : 'bg-[#1f1f24] text-[#bacac7] hover:text-white'
                  }`}
                >
                  {chip === 'Arkadaşlarla' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#dcb8ff]"></span>
                  )}
                  {chip === 'Yarım Kalanlar' && (
                    <span className="material-symbols-outlined text-[13px] text-[#fce363]">
                      timelapse
                    </span>
                  )}
                  <span>{chip}</span>
                </button>
              );
            })}
          </HorizontalScroller>
        )}
      </div>

      {/* TAB 1: ODALAR & GEÇMİŞ */}
      {activeTab === 'history' && (
        <>
          {/* Unfinished / Continue Watching Hero Card */}
          {!dismissUnfinished &&
            !searchQuery.trim() &&
            (filterChip === 'Tümü' || filterChip === 'Yarım Kalanlar') &&
            continueRoom && (
              <div className="px-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#62f9ee] opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-[#62f9ee]"></span>
                    </span>
                    <h2 className="font-headline-sm text-sm font-bold text-white">
                      Kaldığın Yerden Devam Et
                    </h2>
                  </div>
                  <span className="font-label-sm text-xs text-[#bacac7]">
                    %{unfinishedArchive ? unfinishedArchive.completionPercent : continueRoom.progressPercent} İzlendi
                  </span>
                </div>

                <div className="relative overflow-hidden rounded-2xl bg-[#292a2e] shadow-xl border border-[#343439]/40">
                  <div
                    className="relative w-full h-44 bg-cover bg-center cursor-pointer"
                    style={{
                      backgroundImage: `url('${resolveRoomCoverImage(
                        continueRoom.mediaUrl,
                        continueRoom.coverImage
                      )}')`
                    }}
                    onClick={() => onOpenLiveRoom(continueRoom.id)}
                  >
                    <div className="absolute inset-0 bg-gradient-to-t from-[#292a2e] via-[#292a2e]/60 to-transparent"></div>
                    <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0d0e12]/80 backdrop-blur-md">
                      <span className="w-2 h-2 rounded-full bg-[#62f9ee] animate-pulse shadow-[0_0_6px_#62f9ee]"></span>
                      <span className="font-label-sm text-[10px] text-[#62f9ee] uppercase font-bold tracking-wider">
                        Oda Hazır
                      </span>
                    </div>
                    <button
                      aria-label="Kaldır"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDismissUnfinished(true);
                        onShowToast('Kart gizlendi');
                      }}
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#0d0e12]/80 backdrop-blur-md text-[#bacac7] hover:text-[#ffb4ab] transition-colors flex items-center justify-center cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[17px]">close</span>
                    </button>
                    <div className="absolute bottom-3 left-3 right-3 flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#7701d0] text-[#dcb8ff] font-label-sm text-[10px] font-semibold">
                          {continueRoom.tag}
                        </span>
                        <span className="font-timecode text-xs text-[#bacac7]">
                          {continueRoom.timecode} / {continueRoom.duration}
                        </span>
                      </div>
                      <h3 className="font-headline-md text-xl text-white font-bold drop-shadow-md truncate">
                        {continueRoom.title}
                      </h3>
                    </div>
                  </div>

                  <div className="w-full bg-[#343439] h-1.5 relative overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#7701d0] via-[#62f9ee] to-[#62f9ee] shadow-[0_0_8px_#62f9ee]"
                      style={{ width: `${Math.max(12, continueRoom.progressPercent)}%` }}
                    ></div>
                  </div>

                  <div className="p-3.5 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex -space-x-2">
                          <Avatar name="Zeynep M." size="sm" className="ring-2 ring-[#292a2e]" />
                          <Avatar name="Selin D." size="sm" className="ring-2 ring-[#292a2e]" />
                          <div className="w-7 h-7 rounded-full bg-[#343439] flex items-center justify-center text-[#e3e2e8] font-label-sm text-[10px] ring-2 ring-[#292a2e] font-bold">
                            +{Math.max(1, continueRoom.viewersCount - 2)}
                          </div>
                        </div>
                        <p className="font-body-sm text-xs text-[#bacac7] truncate max-w-[190px]">
                          <span className="text-white font-medium">{continueRoom.hostName}</span> ile canlı
                        </p>
                      </div>
                      <span className="font-timecode text-[11px] text-[#859491]">
                        PIN: {continueRoom.pin}
                      </span>
                    </div>
                    <button
                      onClick={() => onOpenLiveRoom(continueRoom.id)}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] font-label-lg text-xs text-[#0d0e12] font-bold shadow-[0_0_16px_rgba(98,249,238,0.45)] hover:brightness-105 active:scale-[0.99] transition-transform cursor-pointer"
                    >
                      <span
                        className="material-symbols-outlined text-[18px]"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        play_arrow
                      </span>
                      <span>Odayı Yeniden Aç &amp; Senkronize Et</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

          {/* User-Created Active Rooms */}
          {filteredHostedRooms.length > 0 && (
            <div className="px-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-headline-sm text-base font-bold text-white">
                  Oluşturduğun Odalar ({filteredHostedRooms.length})
                </h2>
                <button
                  onClick={onOpenCreateModal}
                  className="font-label-md text-xs text-[#62f9ee] hover:underline cursor-pointer font-semibold"
                >
                  + Yeni Oda
                </button>
              </div>

              {filteredHostedRooms.map((room) => (
                <div
                  key={room.id}
                  className="flex flex-col bg-[#1f1f24] rounded-2xl p-3 shadow-md gap-2.5 border border-[#343439]/30"
                >
                  <div className="flex gap-3">
                    <div
                      className="w-20 h-28 rounded-xl bg-cover bg-center flex-shrink-0 relative overflow-hidden cursor-pointer"
                      style={{
                        backgroundImage: `url('${resolveRoomCoverImage(
                          room.mediaUrl,
                          room.coverImage
                        )}')`
                      }}
                      onClick={() => onOpenLiveRoom(room.id)}
                    >
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/80 text-[#62f9ee] font-timecode text-[10px] font-bold">
                        CANLI
                      </span>
                    </div>
                    <div className="flex-1 flex flex-col justify-between min-w-0">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3
                            onClick={() => onOpenLiveRoom(room.id)}
                            className="font-headline-sm text-sm text-white font-bold truncate cursor-pointer hover:text-[#62f9ee]"
                          >
                            {room.title}
                          </h3>
                          {room.isPrivate && (
                            <span className="px-1.5 py-0.5 rounded bg-[#7701d0]/40 text-[#dcb8ff] text-[9px] font-bold shrink-0">
                              Gizli
                            </span>
                          )}
                        </div>
                        <p className="font-body-sm text-[11px] text-[#bacac7] mt-0.5 truncate">
                          {room.subtitle}
                        </p>
                        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleCopyPin(room.pin, room.title)}
                            className="px-2 py-0.5 rounded-full bg-[#343439] hover:bg-[#38393e] text-[#62f9ee] font-timecode text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                            title="PIN Kodunu Kopyala"
                          >
                            <span>PIN: {room.pin}</span>
                            <span className="material-symbols-outlined text-[11px]">
                              content_copy
                            </span>
                          </button>
                          <span className="px-2 py-0.5 rounded-full bg-[#292a2e] text-[#bacac7] font-label-sm text-[10px]">
                            {room.category}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-1.5 gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#62f9ee]/15 text-[#62f9ee] font-label-sm text-[10px] font-semibold truncate">
                          {room.tag}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          {confirmDeleteRoomId === room.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDeleteHostedRoom(room.id, room.title)}
                                className="px-2 py-1 rounded-lg bg-red-500 text-white text-[10px] font-bold cursor-pointer"
                              >
                                Sil
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteRoomId(null)}
                                className="px-2 py-1 rounded-lg bg-[#292a2e] text-[#bacac7] text-[10px] cursor-pointer"
                              >
                                İptal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteRoomId(room.id)}
                              aria-label="Odayı Sil"
                              className="w-7 h-7 rounded-lg bg-red-500/15 text-[#ffb4ab] hover:bg-red-500/25 flex items-center justify-center cursor-pointer"
                              title="Odayı Sil"
                            >
                              <span className="material-symbols-outlined text-[15px]">delete</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenLiveRoom(room.id)}
                            className="font-label-md text-xs text-[#62f9ee] hover:underline flex items-center gap-0.5 font-bold cursor-pointer"
                          >
                            <span>Odayı Aç</span>
                            <span className="material-symbols-outlined text-[15px]">play_arrow</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Dynamic Session Archives */}
          <div className="px-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-headline-sm text-base font-bold text-white">
                Geçmiş Oturumlar ({filteredArchives.length})
              </h2>
              {(filterChip !== 'Tümü' || searchQuery) && (
                <button
                  onClick={() => {
                    setFilterChip('Tümü');
                    setSearchQuery('');
                  }}
                  className="font-label-md text-xs text-[#62f9ee] hover:underline cursor-pointer"
                >
                  Filtreyi Sıfırla
                </button>
              )}
            </div>

            {filteredArchives.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#1a1b20] border border-[#343439]/40 text-center flex flex-col items-center gap-2">
                <span className="material-symbols-outlined text-3xl text-[#bacac7]">history</span>
                <p className="text-xs text-white font-semibold">
                  Bu filtreye uygun geçmiş oturum bulunamadı
                </p>
                <p className="text-[11px] text-[#bacac7]">
                  Bir izleme odasında "Oturum Özeti" kaydederek buraya arşiv ekleyebilirsiniz.
                </p>
              </div>
            ) : (
              filteredArchives.map((archive) => {
                const targetRoomId = archive.roomId || 'tears-of-steel';
                const isBookmarked = bookmarkedRoomIds.includes(targetRoomId);
                return (
                  <div
                    key={archive.id}
                    className="flex flex-col bg-[#1f1f24] rounded-2xl p-3 shadow-md gap-2.5 border border-[#343439]/30"
                  >
                    <div className="flex gap-3">
                      <div
                        className="w-20 h-28 rounded-xl bg-cover bg-center flex-shrink-0 relative overflow-hidden cursor-pointer"
                        style={{
                          backgroundImage: `url('${archive.coverImage}')`
                        }}
                        onClick={() => onOpenSessionDetails(archive.id)}
                      >
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
                        <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/80 text-[#62f9ee] font-timecode text-[10px] font-bold">
                          %{archive.completionPercent}
                        </span>
                      </div>
                      <div className="flex-1 flex flex-col justify-between min-w-0">
                        <div>
                          <div className="flex items-start justify-between gap-1">
                            <h3
                              onClick={() => onOpenSessionDetails(archive.id)}
                              className="font-headline-sm text-sm text-white font-bold truncate cursor-pointer hover:text-[#62f9ee]"
                            >
                              {archive.title}
                            </h3>
                            <button
                              aria-label="Favorilere Ekle"
                              onClick={() => handleToggleBookmark(targetRoomId, archive.title)}
                              className={`transition-colors cursor-pointer ${
                                isBookmarked ? 'text-[#dcb8ff]' : 'text-[#bacac7] hover:text-[#dcb8ff]'
                              }`}
                            >
                              <span
                                className="material-symbols-outlined text-[18px]"
                                style={{
                                  fontVariationSettings: isBookmarked ? "'FILL' 1" : "'FILL' 0"
                                }}
                              >
                                bookmark
                              </span>
                            </button>
                          </div>
                          <p className="font-body-sm text-[11px] text-[#bacac7] mt-0.5 truncate">
                            {archive.dateText} • {archive.stats.durationMinutes} dk
                          </p>
                          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                            {archive.isHostManaged && (
                              <span className="px-2 py-0.5 rounded-full bg-[#7701d0]/30 text-[#dcb8ff] font-label-sm text-[10px]">
                                Sen yönettin
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded-full bg-[#343439] text-[#bacac7] font-label-sm text-[10px]">
                              {archive.stats.participantsCount} katılımcı
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <span className="px-2 py-0.5 rounded bg-[#292a2e] text-[#62f9ee] font-label-sm text-[10px] font-semibold">
                            {archive.syncSource}
                          </span>
                          <div className="flex items-center gap-2 font-timecode text-[11px] text-[#bacac7]">
                            <span>💬 {archive.stats.messagesCount}</span>
                            <span>🔥 {archive.stats.reactionsCount}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 bg-[#1a1b20] px-2.5 py-1.5 rounded-xl border border-[#343439]/30">
                      <span className="font-body-sm text-[11px] text-[#bacac7] flex items-center gap-1">
                        <span className="material-symbols-outlined text-[15px] text-[#62f9ee]">
                          check_circle
                        </span>
                        %{archive.stats.syncScorePercent} Senkron
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => onOpenSessionDetails(archive.id)}
                          className="font-label-md text-xs text-[#bacac7] hover:text-white cursor-pointer"
                        >
                          Analiz &amp; Sohbet
                        </button>
                        <button
                          onClick={() => onOpenLiveRoom(targetRoomId)}
                          className="font-label-md text-xs text-[#62f9ee] hover:underline flex items-center gap-0.5 font-bold cursor-pointer"
                        >
                          <span>Tekrar Başlat</span>
                          <span className="material-symbols-outlined text-[15px]">replay</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      {/* TAB 2: FAVORİLER & LİSTEM */}
      {activeTab === 'favorites' && (
        <div className="px-4 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline-sm text-base font-bold text-white">
              Kaydettiğin Odalar ({filteredBookmarkedRooms.length})
            </h2>
            <button
              onClick={onOpenCreateModal}
              className="font-label-md text-xs text-[#62f9ee] hover:underline font-semibold cursor-pointer"
            >
              + Yeni Oda Kur
            </button>
          </div>

          {filteredBookmarkedRooms.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#1a1b20] border border-[#343439]/40 text-center flex flex-col items-center gap-2.5">
              <span className="material-symbols-outlined text-3xl text-[#dcb8ff]">bookmark_border</span>
              <p className="text-sm text-white font-semibold">Henüz favori odan yok</p>
              <p className="text-xs text-[#bacac7]">
                Ana Sayfa'daki oda kartlarının sağ üstündeki yer imi simgesine dokunarak odaları buraya kaydedebilirsin.
              </p>
            </div>
          ) : (
            filteredBookmarkedRooms.map((room) => (
              <div
                key={room.id}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#1f1f24] border border-[#343439]/40 hover:border-[#dcb8ff]/40 transition-all"
              >
                <div
                  className="w-20 h-16 rounded-xl bg-cover bg-center shrink-0 cursor-pointer"
                  style={{
                    backgroundImage: `url('${resolveRoomCoverImage(
                      room.mediaUrl,
                      room.coverImage
                    )}')`
                  }}
                  onClick={() => onOpenLiveRoom(room.id)}
                />
                <div className="min-w-0 flex-1">
                  <h3
                    onClick={() => onOpenLiveRoom(room.id)}
                    className="font-headline-sm text-xs font-bold text-white truncate cursor-pointer hover:text-[#62f9ee]"
                  >
                    {room.title}
                  </h3>
                  <p className="text-[11px] text-[#bacac7] truncate mt-0.5">{room.subtitle}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="text-[10px] text-[#62f9ee] font-semibold">{room.category}</span>
                    <span className="text-[10px] text-[#859491]">• PIN: {room.pin}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label="Favorilerden çıkar"
                    onClick={() => handleToggleBookmark(room.id, room.title)}
                    className="w-8 h-8 rounded-full bg-[#292a2e] text-[#dcb8ff] hover:text-[#ffb4ab] flex items-center justify-center cursor-pointer"
                  >
                    <span
                      className="material-symbols-outlined text-[17px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      bookmark
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLiveRoom(room.id)}
                    className="px-3 py-1.5 rounded-xl bg-[#62f9ee] text-[#003734] text-xs font-bold cursor-pointer"
                  >
                    Aç
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Hızlı Favori Koleksiyonlarım */}
      <div className="pt-2">
        <div className="px-4 flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <span
              className="material-symbols-outlined text-[#dcb8ff] text-[20px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              folder_special
            </span>
            <h2 className="font-headline-sm text-base font-bold text-white">
              Hızlı Favori Koleksiyonlarım
            </h2>
          </div>
          <span className="font-label-md text-xs text-[#bacac7]">
            {CURATED_COLLECTIONS.length} Liste
          </span>
        </div>

        <HorizontalScroller
          scrollStep={260}
          ariaLabel="Hızlı favori koleksiyonlarım"
          className="flex items-stretch gap-3 px-4 py-1"
        >
          {CURATED_COLLECTIONS.map((col) => {
            const matchingRoom =
              allActiveRooms.find((r) => r.category === col.categoryFilter) || allActiveRooms[0];
            return (
              <div
                key={col.id}
                onClick={() => {
                  if (matchingRoom) {
                    onShowToast(`"${col.title}" koleksiyonundan oda açılıyor...`);
                    onOpenLiveRoom(matchingRoom.id);
                  } else {
                    onOpenCreateModal();
                  }
                }}
                className="flex-shrink-0 w-44 rounded-2xl bg-[#1f1f24] p-3 flex flex-col justify-between shadow-md relative overflow-hidden group active:scale-[0.98] transition-transform border border-[#343439]/30 cursor-pointer"
              >
                <div className="flex items-center justify-between mb-2">
                  <div
                    className={`w-9 h-9 rounded-xl ${col.iconBg} flex items-center justify-center ${col.iconColor}`}
                  >
                    <span
                      className="material-symbols-outlined text-[20px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      {col.icon}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#343439] text-[#bacac7] font-label-sm text-[10px]">
                    {col.countText}
                  </span>
                </div>
                <div>
                  <h3 className="font-headline-sm text-sm text-white font-bold line-clamp-1">
                    {col.title}
                  </h3>
                  <p className="font-body-sm text-[11px] text-[#bacac7] mt-0.5">{col.timeText}</p>
                </div>
                <div className="mt-3 pt-2 flex items-center justify-between border-t border-[#343439]/30">
                  <span className={`font-label-sm text-xs font-semibold ${col.actionColor}`}>
                    {col.actionText}
                  </span>
                  <span className={`material-symbols-outlined text-[17px] ${col.actionColor}`}>
                    arrow_forward
                  </span>
                </div>
              </div>
            );
          })}

          {/* Action Card: + Yeni Liste Oluştur */}
          <button
            onClick={onOpenCreateModal}
            className="flex-shrink-0 w-36 rounded-2xl bg-[#1a1b20] hover:bg-[#1f1f24] p-3 flex flex-col items-center justify-center text-center shadow-md transition-colors gap-2 border border-dashed border-[#62f9ee]/40 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-[#343439] flex items-center justify-center text-[#62f9ee] shadow-[0_0_10px_rgba(98,249,238,0.25)]">
              <span className="material-symbols-outlined text-[22px]">add</span>
            </div>
            <span className="font-label-md text-xs text-white font-semibold leading-snug">
              Yeni Liste
              <br />
              Oluştur
            </span>
          </button>
        </HorizontalScroller>
      </div>
    </div>
  );
};
