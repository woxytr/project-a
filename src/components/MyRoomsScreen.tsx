import React, { useState } from 'react';
import { CURATED_COLLECTIONS } from '../data/mockData';
import { useFirebase } from '../context/FirebaseContext';
import { resolveRoomCoverImage } from '../lib/youtube';

interface MyRoomsScreenProps {
  onOpenLiveRoom: (roomId: string) => void;
  onOpenSessionDetails: (sessionId: string) => void;
  onOpenCreateModal: () => void;
  onShowToast: (message: string) => void;
}

export const MyRoomsScreen: React.FC<MyRoomsScreenProps> = ({
  onOpenLiveRoom,
  onOpenSessionDetails,
  onOpenCreateModal,
  onShowToast
}) => {
  const { liveRooms, deletedRoomIds } = useFirebase();
  const [activeTab, setActiveTab] = useState<'history' | 'favorites'>('history');
  const [filterChip, setFilterChip] = useState('Tümü');
  const [searchQuery, setSearchQuery] = useState('');
  const [favoritedCosmos, setFavoritedCosmos] = useState(true);
  const [dismissUnfinished, setDismissUnfinished] = useState(false);

  const customRooms = liveRooms.filter(
    (r) => r.id.startsWith('room-') && !deletedRoomIds.includes(r.id)
  );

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
            <span className="font-label-md text-xs">Geçmiş</span>
            <span className="px-1.5 py-0.5 rounded-full bg-[#62f9ee] text-[#003734] font-label-sm text-[10px] font-bold shadow-[0_0_8px_rgba(98,249,238,0.5)]">
              28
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
              14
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
              <span className="material-symbols-outlined text-[#62f9ee] text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                electric_bolt
              </span>
              <span className="font-label-sm text-[11px] uppercase tracking-wider text-[#62f9ee] font-bold">
                Senkron İstatistiklerin
              </span>
            </div>
            <span className="font-timecode text-[10px] text-[#bacac7] bg-[#0d0e12] px-2 py-0.5 rounded-full">
              Canlı Veri
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-[#0d0e12]/60 backdrop-blur-sm border border-[#343439]/20">
              <span className="font-headline-sm text-lg text-white font-bold tracking-tight">342s</span>
              <span className="font-label-sm text-[10px] text-[#bacac7] mt-0.5">Birlikte İzleme</span>
            </div>
            <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-[#0d0e12]/60 backdrop-blur-sm border border-[#343439]/20">
              <span className="font-headline-sm text-lg text-[#dcb8ff] font-bold tracking-tight">52</span>
              <span className="font-label-sm text-[10px] text-[#bacac7] mt-0.5">Senkron Film</span>
            </div>
            <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-[#0d0e12]/60 backdrop-blur-sm border border-[#343439]/20">
              <span className="material-symbols-outlined text-[#fce363] text-[18px]">rocket_launch</span>
              <span className="font-label-sm text-[10px] text-[#bacac7] mt-0.5 truncate max-w-full">
                Bilim Kurgu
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
            className="w-full bg-[#1a1b20] text-white placeholder:text-[#bacac7] text-xs font-body-sm pl-10 pr-9 py-2.5 rounded-full focus:outline-none focus:ring-1 focus:ring-[#62f9ee] transition-all border border-[#343439]/40"
            placeholder="Film, dizi veya oda ara..."
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button
            aria-label="Filtre"
            onClick={() => onShowToast('Detaylı filtre seçenekleri güncellendi')}
            className="absolute right-3 text-[#bacac7] hover:text-white transition-colors flex items-center justify-center w-6 h-6"
          >
            <span className="material-symbols-outlined text-[18px]">tune</span>
          </button>
        </div>

        {/* Filter Rail */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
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
                {chip === 'Arkadaşlarla' && <span className="w-1.5 h-1.5 rounded-full bg-[#dcb8ff]"></span>}
                {chip === 'Yarım Kalanlar' && (
                  <span className="material-symbols-outlined text-[13px] text-[#fce363]">timelapse</span>
                )}
                <span>{chip}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Unfinished Party Hero Card: Kaldığın Yerden Devam Et */}
      {!dismissUnfinished && !deletedRoomIds.includes('bbb-live') && (
        <div className="px-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#62f9ee] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#62f9ee]"></span>
              </span>
              <h2 className="font-headline-sm text-sm font-bold text-white">Kaldığın Yerden Devam Et</h2>
            </div>
            <span className="font-label-sm text-xs text-[#bacac7]">%68 İzlendi</span>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-[#292a2e] shadow-xl border border-[#343439]/40">
            {/* Media Backdrop Banner */}
            <div
              className="relative w-full h-44 bg-cover bg-center cursor-pointer"
              style={{
                backgroundImage: `url('https://i.ytimg.com/vi/aqz-KE-bpKQ/maxresdefault.jpg')`
              }}
              onClick={() => onOpenLiveRoom('bbb-live')}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-[#292a2e] via-[#292a2e]/60 to-transparent"></div>
              {/* Live Sync Pill */}
              <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0d0e12]/80 backdrop-blur-md">
                <span className="w-2 h-2 rounded-full bg-[#62f9ee] animate-pulse shadow-[0_0_6px_#62f9ee]"></span>
                <span className="font-label-sm text-[10px] text-[#62f9ee] uppercase font-bold tracking-wider">
                  Oda Hazır
                </span>
              </div>
              {/* Dismiss Button */}
              <button
                aria-label="Kaldır"
                onClick={(e) => {
                  e.stopPropagation();
                  setDismissUnfinished(true);
                  onShowToast('Öğe listeden gizlendi');
                }}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#0d0e12]/80 backdrop-blur-md text-[#bacac7] hover:text-[#ffb4ab] transition-colors flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">close</span>
              </button>
              {/* Media Info Vignette */}
              <div className="absolute bottom-3 left-3 right-3 flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#7701d0] text-[#dcb8ff] font-label-sm text-[10px] font-semibold">
                    YouTube 4K
                  </span>
                  <span className="font-timecode text-xs text-[#bacac7]">
                    00:07:10 / 00:10:34
                  </span>
                </div>
                <h3 className="font-headline-md text-xl text-white font-bold drop-shadow-md truncate">
                  Big Buck Bunny (4K)
                </h3>
              </div>
            </div>

            {/* Scrubber Track */}
            <div className="w-full bg-[#343439] h-1.5 relative overflow-hidden">
              <div className="h-full bg-gradient-to-r from-[#7701d0] via-[#62f9ee] to-[#62f9ee] w-[68%] shadow-[0_0_8px_#62f9ee]"></div>
            </div>

            {/* Party Footer */}
            <div className="p-3.5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-2">
                    <div
                      className="w-7 h-7 rounded-full bg-cover bg-center ring-2 ring-[#292a2e]"
                      style={{
                        backgroundImage: `url('https://lh3.googleusercontent.com/aida-public/AB6AXuDHCVlYxW2MSoWN0TyhGMVEeie1jW5Imvmzx8TAx5Y_hY9s57KzE0P10wRpCXlk3vEUfXGlVZC4OtdDzuO2XQRAjPU_iAGHIEQ-2N6ZtNXxofKouDhiQiwx0Sj_6p_36rCtCl8MaSxdeCCc8Q_G05bH1pppCPty_5CXhIQNlf_5ZJMUo_XB9B71-8sy25fUH4YRfJD6IvsP0_dkroA3iqI_PiZ12kdkIskFTo8upYbl_pdTayGZkKak7Q')`
                      }}
                    ></div>
                    <div
                      className="w-7 h-7 rounded-full bg-cover bg-center ring-2 ring-[#292a2e]"
                      style={{
                        backgroundImage: `url('https://lh3.googleusercontent.com/aida-public/AB6AXuDTnXz7L-Yhu5Z_5t0xXnbFw30vVxsuOHhHqC1awmJ8fHA-uVgDNMNijy5n-I3JYEXuBSge9oG9tf0IVeypKyEFQZdyQxVP2iOw2fgiXrvmBuKY03VnkvQnhBLnw8A3bxJkOUqFnX0pYdcJ2yIsNjA0tYvwInwRoiMHB4O3rHoemCdWRqMCxCTRsVEN-YenWb5R0-XVHQgK10P-mPUWM_HctM4_OzeNRV5dTYImRPeq7NL2vbPI1PLfQQ')`
                      }}
                    ></div>
                    <div className="w-7 h-7 rounded-full bg-[#343439] flex items-center justify-center text-[#e3e2e8] font-label-sm text-[10px] ring-2 ring-[#292a2e] font-bold">
                      +3
                    </div>
                  </div>
                  <p className="font-body-sm text-xs text-[#bacac7] truncate max-w-[190px]">
                    <span className="text-white font-medium">Zeynep, Selin</span> ve 3 kişi ile
                  </p>
                </div>
                <span className="font-timecode text-[11px] text-[#859491]">Dün 23:40</span>
              </div>
              <button
                onClick={() => onOpenLiveRoom('bbb-live')}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] font-label-lg text-xs text-[#0d0e12] font-bold shadow-[0_0_16px_rgba(98,249,238,0.45)] hover:brightness-105 active:scale-[0.99] transition-transform cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  play_arrow
                </span>
                <span>Odayı Yeniden Aç &amp; Senkronize Et</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Past Watch Parties List (Geçmiş Oturumlar) */}
      <div className="px-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-headline-sm text-base font-bold text-white">Geçmiş Oturumlar</h2>
          <button
            onClick={() => onShowToast('Tüm geçmiş oturumlar listelendi (28 oturum)')}
            className="font-label-md text-xs text-[#62f9ee] hover:underline cursor-pointer"
          >
            Tümünü Gör
          </button>
        </div>

        {/* User Created Rooms */}
        {customRooms.map((room) => (
          <div key={room.id} className="flex flex-col bg-[#1f1f24] rounded-2xl p-3 shadow-md gap-2.5 border border-[#343439]/30">
            <div className="flex gap-3">
              <div
                className="w-20 h-28 rounded-xl bg-cover bg-center flex-shrink-0 relative overflow-hidden cursor-pointer"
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
                  <h3
                    onClick={() => onOpenLiveRoom(room.id)}
                    className="font-headline-sm text-sm text-white font-bold truncate cursor-pointer hover:text-[#62f9ee]"
                  >
                    {room.title}
                  </h3>
                  <p className="font-body-sm text-[11px] text-[#bacac7] mt-0.5 truncate">{room.subtitle}</p>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-[#7701d0]/30 text-[#dcb8ff] font-label-sm text-[10px]">
                      {room.hostName}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#343439] text-[#bacac7] font-label-sm text-[10px]">
                      PIN: {room.pin}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="px-2 py-0.5 rounded bg-red-500/20 text-[#ffb4ab] font-label-sm text-[10px] font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#ffb4ab]"></span> {room.tag}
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
        ))}

        {/* History Card 1: Tears of Steel */}
        {!deletedRoomIds.includes('tears-of-steel') && (
        <div className="flex flex-col bg-[#1f1f24] rounded-2xl p-3 shadow-md gap-2.5 border border-[#343439]/30">
          <div className="flex gap-3">
            <div
              className="w-20 h-28 rounded-xl bg-cover bg-center flex-shrink-0 relative overflow-hidden cursor-pointer"
              style={{
                backgroundImage: `url('https://i.ytimg.com/vi/R6MlUcmOul8/maxresdefault.jpg')`
              }}
              onClick={() => onOpenSessionDetails('tears-of-steel-archive-1')}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
              <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/80 text-[#62f9ee] font-timecode text-[10px] font-bold">
                100%
              </span>
            </div>
            <div className="flex-1 flex flex-col justify-between min-w-0">
              <div>
                <div className="flex items-start justify-between gap-1">
                  <h3
                    onClick={() => onOpenSessionDetails('tears-of-steel-archive-1')}
                    className="font-headline-sm text-sm text-white font-bold truncate cursor-pointer hover:text-[#62f9ee]"
                  >
                    Tears of Steel
                  </h3>
                  <button
                    aria-label="Kaydet"
                    onClick={() => onShowToast('Favorilere eklendi ⭐')}
                    className="text-[#bacac7] hover:text-[#dcb8ff] transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">bookmark</span>
                  </button>
                </div>
                <p className="font-body-sm text-[11px] text-[#bacac7] mt-0.5">Dün akşam • 12dk</p>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-[#7701d0]/30 text-[#dcb8ff] font-label-sm text-[10px]">
                    Sen yönettin
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#343439] text-[#bacac7] font-label-sm text-[10px]">
                    4 katılımcı
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="px-2 py-0.5 rounded bg-red-500/20 text-[#ffb4ab] font-label-sm text-[10px] font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#ffb4ab]"></span> YouTube Embed
                </span>
                <div className="flex items-center gap-1.5 font-timecode text-[11px] text-[#bacac7]">
                  <span>❤️ 18</span>
                  <span>🍿 24</span>
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between pt-2 bg-[#1a1b20] px-2.5 py-1.5 rounded-xl border border-[#343439]/30">
            <span className="font-body-sm text-[11px] text-[#bacac7] flex items-center gap-1">
              <span className="material-symbols-outlined text-[15px] text-[#62f9ee]">check_circle</span>
              Kusursuz Senkron
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onOpenSessionDetails('tears-of-steel-archive-1')}
                className="font-label-md text-xs text-[#bacac7] hover:text-white"
              >
                Analiz &amp; Sohbet
              </button>
              <button
                onClick={() => onOpenLiveRoom('tears-of-steel')}
                className="font-label-md text-xs text-[#62f9ee] hover:underline flex items-center gap-0.5 font-bold"
              >
                <span>Tekrar Başlat</span>
                <span className="material-symbols-outlined text-[15px]">replay</span>
              </button>
            </div>
          </div>
        </div>
        )}

        {/* History Card 2: Sintel */}
        {!deletedRoomIds.includes('sintel-open-film') && (
        <div className="flex flex-col bg-[#1f1f24] rounded-2xl p-3 shadow-md gap-2.5 border border-[#343439]/30">
          <div className="flex gap-3">
            <div
              className="w-20 h-28 rounded-xl bg-cover bg-center flex-shrink-0 relative overflow-hidden cursor-pointer"
              style={{
                backgroundImage: `url('https://i.ytimg.com/vi/eRsGyueVLvQ/maxresdefault.jpg')`
              }}
              onClick={() => onOpenLiveRoom('sintel-open-film')}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
              <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/80 text-[#62f9ee] font-timecode text-[10px] font-bold">
                100%
              </span>
            </div>
            <div className="flex-1 flex flex-col justify-between min-w-0">
              <div>
                <div className="flex items-start justify-between gap-1">
                  <h3
                    onClick={() => onOpenLiveRoom('sintel-open-film')}
                    className="font-headline-sm text-sm text-white font-bold truncate cursor-pointer hover:text-[#62f9ee]"
                  >
                    Sintel • Açık Kısa Film
                  </h3>
                  <button
                    aria-label="Kaydet"
                    onClick={() => onShowToast('Favorilere eklendi ⭐')}
                    className="text-[#bacac7] hover:text-[#dcb8ff] transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">bookmark</span>
                  </button>
                </div>
                <p className="font-body-sm text-[11px] text-[#bacac7] mt-0.5">3 gün önce • 14dk</p>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-[#343439] text-[#bacac7] font-label-sm text-[10px]">
                    Cem T.'nin odası
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#62f9ee]/20 text-[#62f9ee] font-label-sm text-[10px] flex items-center gap-0.5">
                    <span className="material-symbols-outlined text-[11px]">mic</span> 5 sesli
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="px-2 py-0.5 rounded bg-red-500/20 text-[#ffb4ab] font-label-sm text-[10px] font-semibold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[11px]">play_circle</span> YouTube Sync
                </span>
                <div className="flex items-center gap-1.5 font-timecode text-[11px] text-[#bacac7]">
                  <span>🔥 42</span>
                  <span>🤯 15</span>
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between pt-2 bg-[#1a1b20] px-2.5 py-1.5 rounded-xl border border-[#343439]/30">
            <span className="font-body-sm text-[11px] text-[#bacac7] flex items-center gap-1">
              <span className="material-symbols-outlined text-[15px] text-[#dcb8ff]">forum</span>
              128 mesaj paylaşıldı
            </span>
            <button
              onClick={() => onOpenLiveRoom('sintel-open-film')}
              className="font-label-md text-xs text-[#dcb8ff] hover:text-white flex items-center gap-1 font-bold"
            >
              <span>Tekrar İzle</span>
              <span className="material-symbols-outlined text-[15px]">sync</span>
            </button>
          </div>
        </div>
        )}

        {/* History Card 3: Cosmos Laundromat */}
        {!deletedRoomIds.includes('cosmos-laundromat') && (
        <div className="flex flex-col bg-[#1f1f24] rounded-2xl p-3 shadow-md gap-2.5 border border-[#343439]/30">
          <div className="flex gap-3">
            <div
              className="w-20 h-28 rounded-xl bg-cover bg-center flex-shrink-0 relative overflow-hidden cursor-pointer"
              style={{
                backgroundImage: `url('https://i.ytimg.com/vi/Y-rmzh0PI3c/maxresdefault.jpg')`
              }}
              onClick={() => onOpenLiveRoom('cosmos-laundromat')}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
              <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/80 text-[#62f9ee] font-timecode text-[10px] font-bold">
                100%
              </span>
            </div>
            <div className="flex-1 flex flex-col justify-between min-w-0">
              <div>
                <div className="flex items-start justify-between gap-1">
                  <h3
                    onClick={() => onOpenLiveRoom('cosmos-laundromat')}
                    className="font-headline-sm text-sm text-white font-bold truncate cursor-pointer hover:text-[#62f9ee]"
                  >
                    Cosmos Laundromat (4K)
                  </h3>
                  <button
                    aria-label="Favorilerden çıkar"
                    onClick={() => {
                      setFavoritedCosmos(!favoritedCosmos);
                      onShowToast(favoritedCosmos ? 'Favorilerden çıkarıldı' : 'Favorilere eklendi ❤️');
                    }}
                    className="text-[#dcb8ff] hover:scale-110 transition-transform cursor-pointer"
                  >
                    <span
                      className="material-symbols-outlined text-[18px] text-[#dcb8ff] drop-shadow-[0_0_8px_rgba(220,184,255,0.7)]"
                      style={{ fontVariationSettings: favoritedCosmos ? "'FILL' 1" : "'FILL' 0" }}
                    >
                      favorite
                    </span>
                  </button>
                </div>
                <p className="font-body-sm text-[11px] text-[#bacac7] mt-0.5">Geçen hafta • 12dk</p>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-[#343439] text-[#bacac7] font-label-sm text-[10px]">
                    Zeynep M. (Ev Sahibi)
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#fce363]/20 text-[#fce363] font-label-sm text-[10px] font-semibold flex items-center gap-0.5">
                    <span className="material-symbols-outlined text-[11px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      star
                    </span>{' '}
                    9.4
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="px-2 py-0.5 rounded bg-[#343439] text-[#bacac7] font-label-sm text-[10px] font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#62f9ee]"></span> YouTube Sync
                </span>
                <span className="font-timecode text-[11px] text-[#bacac7]">⚡ Tam Eşleşme</span>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between pt-2 bg-[#1a1b20] px-2.5 py-1.5 rounded-xl border border-[#343439]/30">
            <span className="font-body-sm text-[11px] text-[#bacac7] flex items-center gap-1">
              <span className="material-symbols-outlined text-[15px] text-[#62f9ee]">groups</span>
              Ortak Liste Favorisi
            </span>
            <button
              onClick={onOpenCreateModal}
              className="font-label-md text-xs text-[#62f9ee] hover:underline flex items-center gap-1 font-bold cursor-pointer"
            >
              <span>Oda Kur</span>
              <span className="material-symbols-outlined text-[15px]">add_circle</span>
            </button>
          </div>
        </div>
        )}
      </div>

      {/* Hızlı Favori Koleksiyonlarım */}
      <div className="pt-2">
        <div className="px-4 flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[#dcb8ff] text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              folder_special
            </span>
            <h2 className="font-headline-sm text-base font-bold text-white">
              Hızlı Favori Koleksiyonlarım
            </h2>
          </div>
          <button
            onClick={() => onShowToast('Tüm koleksiyonlar açıldı')}
            className="font-label-md text-xs text-[#bacac7] hover:text-white"
          >
            Tümü
          </button>
        </div>

        <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar px-4 py-1">
          {CURATED_COLLECTIONS.map((col) => (
            <div
              key={col.id}
              onClick={() => onShowToast(`"${col.title}" koleksiyonu açıldı`)}
              className="flex-shrink-0 w-44 rounded-2xl bg-[#1f1f24] p-3 flex flex-col justify-between shadow-md relative overflow-hidden group active:scale-[0.98] transition-transform border border-[#343439]/30 cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <div className={`w-9 h-9 rounded-xl ${col.iconBg} flex items-center justify-center ${col.iconColor}`}>
                  <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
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
          ))}

          {/* Action Card: + Yeni Liste Oluştur */}
          <button
            onClick={onOpenCreateModal}
            className="flex-shrink-0 w-36 rounded-2xl bg-[#1a1b20] hover:bg-[#1f1f24] p-3 flex flex-col items-center justify-center text-center shadow-md transition-colors gap-2 border border-dashed border-[#62f9ee]/40 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-full bg-[#343439] flex items-center justify-center text-[#62f9ee] shadow-[0_0_10px_rgba(98,249,238,0.25)]">
              <span className="material-symbols-outlined text-[22px]">add</span>
            </div>
            <span className="font-label-md text-xs text-white font-semibold leading-snug">
              Yeni Liste<br />Oluştur
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
