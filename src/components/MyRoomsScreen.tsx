import React, { useMemo, useState } from 'react';
import { useFirebase } from '../context/FirebaseContext';
import { resolveRoomCoverImage } from '../lib/youtube';
import { WatchRoom } from '../types';

interface MyRoomsScreenProps {
  onOpenLiveRoom: (roomId: string) => void;
  onOpenSessionDetails: (sessionId: string) => void;
  onOpenCreateModal: () => void;
  onShowToast: (message: string) => void;
}

export const MyRoomsScreen: React.FC<MyRoomsScreenProps> = ({
  onOpenLiveRoom,
  onOpenCreateModal,
  onShowToast
}) => {
  const {
    liveRooms,
    featuredHeroRoom,
    deletedRoomIds,
    isUserRoomHost,
    favoriteRoomIds,
    toggleFavoriteRoom,
    recentRoomIds
  } = useFirebase();

  const [activeTab, setActiveTab] = useState<'history' | 'favorites'>('history');
  const [filterChip, setFilterChip] = useState<'Tümü' | 'Yönettiğim' | 'Son İzlenenler'>('Tümü');
  const [searchQuery, setSearchQuery] = useState('');

  const allActiveRooms = useMemo(() => {
    const combined = [featuredHeroRoom, ...liveRooms].filter(
      (r) => !deletedRoomIds.includes(r.id)
    );
    const seen = new Set<string>();
    return combined.filter((r) => {
      if (seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    });
  }, [featuredHeroRoom, liveRooms, deletedRoomIds]);

  const myHostedRooms = useMemo(
    () => allActiveRooms.filter((r) => isUserRoomHost(r)),
    [allActiveRooms, isUserRoomHost]
  );

  const recentRooms = useMemo(() => {
    const map = new Map(allActiveRooms.map((r) => [r.id, r]));
    return recentRoomIds
      .map((id) => map.get(id))
      .filter((r): r is WatchRoom => Boolean(r));
  }, [allActiveRooms, recentRoomIds]);

  const favoriteRooms = useMemo(() => {
    const map = new Map(allActiveRooms.map((r) => [r.id, r]));
    return favoriteRoomIds
      .map((id) => map.get(id))
      .filter((r): r is WatchRoom => Boolean(r));
  }, [allActiveRooms, favoriteRoomIds]);

  const combinedHistoryRooms = useMemo(() => {
    let source: WatchRoom[];
    if (filterChip === 'Yönettiğim') {
      source = myHostedRooms;
    } else if (filterChip === 'Son İzlenenler') {
      source = recentRooms;
    } else {
      const merged = [...myHostedRooms, ...recentRooms];
      const seen = new Set<string>();
      source = merged.filter((r) => {
        if (seen.has(r.id)) return false;
        seen.add(r.id);
        return true;
      });
    }

    const q = searchQuery.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.subtitle.toLowerCase().includes(q) ||
        r.hostName.toLowerCase().includes(q) ||
        r.pin.toLowerCase().includes(q)
    );
  }, [filterChip, myHostedRooms, recentRooms, searchQuery]);

  const filteredFavorites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return favoriteRooms;
    return favoriteRooms.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.subtitle.toLowerCase().includes(q) ||
        r.hostName.toLowerCase().includes(q)
    );
  }, [favoriteRooms, searchQuery]);

  const continueRoom = recentRooms[0] || myHostedRooms[0] || null;

  const handleToggleFavorite = async (room: WatchRoom) => {
    const added = await toggleFavoriteRoom(room.id);
    onShowToast(
      added ? `"${room.title}" favorilere eklendi ⭐` : `"${room.title}" favorilerden çıkarıldı`
    );
  };

  return (
    <div className="flex flex-col w-full pb-28 pt-2 gap-4 max-w-5xl mx-auto selection:bg-[#62f9ee] selection:text-[#00716b]">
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
            <span className="font-label-md text-xs">Odalarım &amp; Geçmiş</span>
            <span className="px-1.5 py-0.5 rounded-full bg-[#62f9ee] text-[#003734] font-label-sm text-[10px] font-bold">
              {combinedHistoryRooms.length}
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
            <span className="px-1.5 py-0.5 rounded-full bg-[#292a2e] text-[#bacac7] font-label-sm text-[10px]">
              {favoriteRooms.length}
            </span>
          </button>
        </div>
      </div>

      {/* Real-Time Stats Banner */}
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
                Gerçek Zamanlı Özetin
              </span>
            </div>
            <span className="font-timecode text-[10px] text-[#bacac7] bg-[#0d0e12] px-2 py-0.5 rounded-full">
              Canlı Veri
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-[#0d0e12]/60 backdrop-blur-sm border border-[#343439]/20">
              <span className="font-headline-sm text-lg text-white font-bold tracking-tight">
                {myHostedRooms.length}
              </span>
              <span className="font-label-sm text-[10px] text-[#bacac7] mt-0.5">Yönetilen Oda</span>
            </div>
            <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-[#0d0e12]/60 backdrop-blur-sm border border-[#343439]/20">
              <span className="font-headline-sm text-lg text-[#62f9ee] font-bold tracking-tight">
                {recentRooms.length}
              </span>
              <span className="font-label-sm text-[10px] text-[#bacac7] mt-0.5">Son İzlenen</span>
            </div>
            <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-[#0d0e12]/60 backdrop-blur-sm border border-[#343439]/20">
              <span className="font-headline-sm text-lg text-[#dcb8ff] font-bold tracking-tight">
                {favoriteRooms.length}
              </span>
              <span className="font-label-sm text-[10px] text-[#bacac7] mt-0.5">Favori Oda</span>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Chips */}
      <div className="px-4 flex flex-col gap-2">
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3.5 text-[#bacac7] text-[18px]">
            search
          </span>
          <input
            className="w-full bg-[#1a1b20] text-white placeholder:text-[#bacac7] text-xs font-body-sm pl-10 pr-4 py-2.5 rounded-full focus:outline-none focus:ring-1 focus:ring-[#62f9ee] transition-all border border-[#343439]/40"
            placeholder="Oda adı, host veya PIN ara..."
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {activeTab === 'history' && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            {(['Tümü', 'Yönettiğim', 'Son İzlenenler'] as const).map((chip) => {
              const isSel = filterChip === chip;
              return (
                <button
                  key={chip}
                  onClick={() => setFilterChip(chip)}
                  className={`flex-shrink-0 px-3 py-1.5 rounded-full font-label-md text-xs transition-colors cursor-pointer ${
                    isSel
                      ? 'bg-[#62f9ee] text-[#003734] font-bold shadow-[0_0_10px_rgba(98,249,238,0.35)]'
                      : 'bg-[#1f1f24] text-[#bacac7] hover:text-white'
                  }`}
                >
                  {chip}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Continue Watching Card (Real Most Recent Room) */}
      {activeTab === 'history' && continueRoom && !searchQuery.trim() && (
        <div className="px-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#62f9ee] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#62f9ee]"></span>
              </span>
              <h2 className="font-headline-sm text-sm font-bold text-white">Kaldığın Yerden Devam Et</h2>
            </div>
            <span className="font-label-sm text-xs text-[#bacac7]">
              %{continueRoom.progressPercent || 0}
            </span>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-[#292a2e] shadow-xl border border-[#343439]/40">
            <div
              className="relative w-full h-40 bg-cover bg-center cursor-pointer"
              style={{
                backgroundImage: `url('${resolveRoomCoverImage(
                  continueRoom.mediaUrl,
                  continueRoom.coverImage
                )}')`
              }}
              onClick={() => onOpenLiveRoom(continueRoom.id)}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-[#292a2e] via-[#292a2e]/50 to-transparent"></div>
              <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0d0e12]/80 backdrop-blur-md">
                <span className="w-2 h-2 rounded-full bg-[#62f9ee] animate-pulse"></span>
                <span className="font-label-sm text-[10px] text-[#62f9ee] uppercase font-bold tracking-wider">
                  {isUserRoomHost(continueRoom) ? 'Senin Odan' : 'Son Ziyaret'}
                </span>
              </div>
              <div className="absolute bottom-3 left-3 right-3 flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#7701d0] text-[#dcb8ff] font-label-sm text-[10px] font-semibold">
                    {continueRoom.tag}
                  </span>
                  <span className="font-timecode text-xs text-[#bacac7]">
                    {continueRoom.timecode} / {continueRoom.duration}
                  </span>
                </div>
                <h3 className="font-headline-md text-lg text-white font-bold drop-shadow-md truncate">
                  {continueRoom.title}
                </h3>
              </div>
            </div>

            <div className="w-full bg-[#343439] h-1.5 relative overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#7701d0] via-[#62f9ee] to-[#62f9ee]"
                style={{ width: `${Math.min(100, Math.max(4, continueRoom.progressPercent || 4))}%` }}
              ></div>
            </div>

            <div className="p-3 flex items-center justify-between gap-2">
              <span className="font-timecode text-[11px] text-[#bacac7]">
                Host: {continueRoom.hostName} {isUserRoomHost(continueRoom) ? `• PIN: ${continueRoom.pin}` : ''}
              </span>
              <button
                onClick={() => onOpenLiveRoom(continueRoom.id)}
                className="flex items-center gap-1.5 py-2 px-4 rounded-full bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] font-label-lg text-xs text-[#0d0e12] font-bold hover:brightness-105 active:scale-95 transition-transform cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  play_arrow
                </span>
                <span>Odaya Dön</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main List (History or Favorites) */}
      <div className="px-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-headline-sm text-base font-bold text-white">
            {activeTab === 'history' ? 'Odalarım ve Son İzlenenler' : 'Favori Odalarım'}
          </h2>
          <button
            onClick={onOpenCreateModal}
            className="font-label-md text-xs text-[#62f9ee] hover:underline flex items-center gap-1 cursor-pointer font-semibold"
          >
            <span className="material-symbols-outlined text-[15px]">add_circle</span>
            <span>Yeni Oda</span>
          </button>
        </div>

        {(activeTab === 'history' ? combinedHistoryRooms : filteredFavorites).length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#1a1b20] border border-[#343439]/40 text-center flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-4xl text-[#62f9ee]/60">
              {activeTab === 'history' ? 'movie_filter' : 'bookmark_border'}
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">
                {activeTab === 'history' ? 'Henüz oda geçmişin yok' : 'Henüz favori odan yok'}
              </h3>
              <p className="text-xs text-[#bacac7] mt-1 max-w-xs mx-auto">
                {activeTab === 'history'
                  ? 'Yeni bir Watch Party odası oluştur veya Ana Sayfadan bir odaya katıl; burada otomatik listelensin.'
                  : 'Ana Sayfadaki odaların yer imi simgesine dokunarak favori listeni oluşturabilirsin.'}
              </p>
            </div>
            <button
              onClick={onOpenCreateModal}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] text-[#0d0e12] text-xs font-bold cursor-pointer hover:brightness-105"
            >
              + İlk Odanı Oluştur
            </button>
          </div>
        ) : (
          (activeTab === 'history' ? combinedHistoryRooms : filteredFavorites).map((room) => {
            const isHost = isUserRoomHost(room);
            const isFav = favoriteRoomIds.includes(room.id);
            return (
              <div
                key={room.id}
                className="flex flex-col bg-[#1f1f24] rounded-2xl p-3 shadow-md gap-2.5 border border-[#343439]/30"
              >
                <div className="flex gap-3">
                  <div
                    className="w-24 h-20 rounded-xl bg-cover bg-center flex-shrink-0 relative overflow-hidden cursor-pointer"
                    style={{
                      backgroundImage: `url('${resolveRoomCoverImage(room.mediaUrl, room.coverImage)}')`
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
                        <button
                          aria-label={isFav ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                          onClick={() => handleToggleFavorite(room)}
                          className="text-[#bacac7] hover:text-[#dcb8ff] transition-colors cursor-pointer shrink-0"
                        >
                          <span
                            className={`material-symbols-outlined text-[18px] ${
                              isFav ? 'text-[#dcb8ff]' : ''
                            }`}
                            style={{ fontVariationSettings: isFav ? "'FILL' 1" : "'FILL' 0" }}
                          >
                            bookmark
                          </span>
                        </button>
                      </div>
                      <p className="font-body-sm text-[11px] text-[#bacac7] mt-0.5 truncate">
                        {room.subtitle}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-full bg-[#7701d0]/30 text-[#dcb8ff] font-label-sm text-[10px]">
                          {isHost ? 'HOST (Sen)' : room.hostName}
                        </span>
                        {isHost && (
                          <span className="px-2 py-0.5 rounded-full bg-[#343439] text-[#bacac7] font-label-sm text-[10px]">
                            PIN: {room.pin}
                          </span>
                        )}
                        {room.isPrivate && (
                          <span className="px-2 py-0.5 rounded-full bg-[#0d0e12] text-[#fce363] font-label-sm text-[10px]">
                            Gizli
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2">
                      <span className="px-2 py-0.5 rounded bg-red-500/20 text-[#ffb4ab] font-label-sm text-[10px] font-semibold">
                        {room.tag}
                      </span>
                      <button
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
            );
          })
        )}
      </div>
    </div>
  );
};
