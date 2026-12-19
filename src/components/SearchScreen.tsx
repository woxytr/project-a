import React, { useState } from 'react';
import { useFirebase } from '../context/FirebaseContext';
import { resolveRoomCoverImage } from '../lib/youtube';

interface SearchScreenProps {
  onJoinRoom: (roomId: string) => void;
  onOpenCreateModal: () => void;
  onShowToast: (message: string) => void;
}

export const SearchScreen: React.FC<SearchScreenProps> = ({
  onJoinRoom,
  onOpenCreateModal,
  onShowToast
}) => {
  const { liveRooms, featuredHeroRoom, deletedRoomIds, isUserRoomHost } = useFirebase();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState('Tümü');

  const platforms = ['Tümü', 'YouTube 4K', 'YouTube Embed', 'YouTube Sync'];

  const allRooms = [
    ...(deletedRoomIds.includes(featuredHeroRoom.id) ? [] : [featuredHeroRoom]),
    ...liveRooms
  ].filter((r) => !deletedRoomIds.includes(r.id) && (!r.isPrivate || isUserRoomHost(r)));

  const filtered = allRooms.filter((room) => {
    const matchesSearch =
      room.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      room.subtitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      room.hostName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      room.category.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesPlatform =
      selectedPlatform === 'Tümü' ||
      room.tag.toLowerCase().includes(selectedPlatform.toLowerCase());

    return matchesSearch && matchesPlatform;
  });

  return (
    <div className="flex flex-col w-full px-4 pb-28 pt-2 gap-5 max-w-5xl mx-auto selection:bg-[#62f9ee] selection:text-[#00716b]">
      {/* Search Bar */}
      <div className="relative flex items-center pt-1">
        <span className="material-symbols-outlined absolute left-3.5 text-[#bacac7] text-[20px]">
          search
        </span>
        <input
          className="w-full bg-[#1a1b20] text-white placeholder:text-[#859491] text-xs font-body-md pl-10 pr-9 py-3 rounded-2xl focus:outline-none focus:ring-1 focus:ring-[#62f9ee] transition-all border border-[#343439]/50 shadow-inner"
          placeholder="Film, dizi, anime, host veya oda PIN ara..."
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          autoFocus
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm('')}
            className="absolute right-3 w-6 h-6 rounded-full bg-[#292a2e] flex items-center justify-center text-[#bacac7] hover:text-white"
          >
            <span className="material-symbols-outlined text-[15px]">close</span>
          </button>
        )}
      </div>

      {/* Platform Chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {platforms.map((p) => {
          const isSelected = selectedPlatform === p;
          return (
            <button
              key={p}
              onClick={() => setSelectedPlatform(p)}
              className={`px-3.5 py-1.5 rounded-full font-label-md text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                isSelected
                  ? 'bg-[#62f9ee] text-[#003734] font-bold shadow-[0_0_10px_rgba(98,249,238,0.35)]'
                  : 'bg-[#1f1f24] text-[#bacac7] hover:text-white border border-[#343439]/40'
              }`}
            >
              {p}
            </button>
          );
        })}
      </div>

      {/* Quick Search Tag Clouds */}
      {!searchTerm && (
        <div className="flex flex-col gap-2">
          <span className="text-xs text-[#bacac7] font-semibold">Popüler Aramalar</span>
          <div className="flex flex-wrap gap-2">
            {['Big Buck Bunny', 'Tears of Steel', 'Spring', 'Sintel', 'Blender Studio', '4K Açık Film'].map((tag) => (
              <button
                key={tag}
                onClick={() => setSearchTerm(tag)}
                className="px-3 py-1 rounded-lg bg-[#292a2e]/70 hover:bg-[#343439] text-xs text-[#e3e2e8] transition-colors"
              >
                #{tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results Stream */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-headline-sm text-sm font-bold text-white">
            {searchTerm ? `Arama Sonuçları (${filtered.length})` : `Öne Çıkan Odalar (${filtered.length})`}
          </h2>
          <button
            onClick={onOpenCreateModal}
            className="text-xs text-[#62f9ee] hover:underline flex items-center gap-1 font-semibold"
          >
            <span className="material-symbols-outlined text-[14px]">add</span>
            <span>Yeni Oda Aç</span>
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#1a1b20] text-center flex flex-col items-center justify-center gap-3 border border-[#343439]/40">
            <span className="material-symbols-outlined text-4xl text-[#bacac7]">search_off</span>
            <p className="text-sm text-white font-semibold">Aradığınız kriterde aktif oda bulunamadı</p>
            <p className="text-xs text-[#bacac7]">Bu içerikle ilk odayı siz başlatabilirsiniz!</p>
            <button
              onClick={onOpenCreateModal}
              className="mt-2 px-4 py-2 rounded-full bg-[#62f9ee] text-[#003734] font-bold text-xs shadow-md"
            >
              Bu İçerikle Oda Başlat
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((room) => (
            <div
              key={room.id}
              className="flex items-center justify-between p-3 rounded-2xl bg-[#1a1b20] border border-[#343439]/40 hover:border-[#62f9ee]/40 transition-all gap-3"
            >
              <div
                className="w-16 h-16 rounded-xl bg-cover bg-center shrink-0 relative overflow-hidden cursor-pointer"
                style={{
                  backgroundImage: `url('${resolveRoomCoverImage(room.mediaUrl, room.coverImage)}')`
                }}
                onClick={() => onJoinRoom(room.id)}
              >
                <div className="absolute inset-0 bg-black/40"></div>
                <span className="absolute bottom-1 right-1 text-[9px] font-timecode text-[#62f9ee] font-bold bg-black/70 px-1 rounded">
                  {room.viewersCount}p
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h3
                    onClick={() => onJoinRoom(room.id)}
                    className="font-headline-sm text-xs font-bold text-white truncate cursor-pointer hover:text-[#62f9ee]"
                  >
                    {room.title}
                  </h3>
                  <span className="px-1.5 py-0.2 rounded bg-[#7701d0]/40 text-[#dcb8ff] text-[9px] font-semibold shrink-0">
                    {room.tag}
                  </span>
                </div>
                <p className="text-[11px] text-[#bacac7] truncate mt-0.5">{room.subtitle}</p>
                <p className="text-[10px] text-[#859491] mt-0.5">Host: {room.hostName} • PIN: {room.pin}</p>
              </div>

              <button
                onClick={() => {
                  onShowToast(`"${room.title}" odasına bağlanılıyor...`);
                  onJoinRoom(room.id);
                }}
                className="shrink-0 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] text-[#0d0e12] font-label-md text-xs font-bold shadow-sm active:scale-95 transition-transform"
              >
                Katıl
              </button>
            </div>
          ))}
          </div>
        )}
      </div>
    </div>
  );
};
