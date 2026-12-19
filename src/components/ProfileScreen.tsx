import React, { useEffect, useMemo, useState } from 'react';
import { useFirebase } from '../context/FirebaseContext';
import { resolveRoomCoverImage } from '../lib/youtube';
import { WatchRoom } from '../types';

interface ProfileScreenProps {
  onOpenCreateModal: () => void;
  onJoinRoom: (roomId: string) => void;
  onShowToast: (message: string) => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  onOpenCreateModal,
  onJoinRoom,
  onShowToast
}) => {
  const {
    isGuest,
    userProfile,
    openAuthModal,
    logout,
    updateBio,
    liveRooms,
    featuredHeroRoom,
    deletedRoomIds,
    isUserRoomHost,
    favoriteRoomIds,
    recentRoomIds
  } = useFirebase();

  const [profileTab, setProfileTab] = useState<'hosted' | 'recent' | 'favorites'>('hosted');
  const [searchRoom, setSearchRoom] = useState('');
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [bioText, setBioText] = useState(userProfile.bio);

  useEffect(() => {
    setBioText(userProfile.bio);
  }, [userProfile.bio]);

  const allVisibleRooms = useMemo(() => {
    const combined = [featuredHeroRoom, ...liveRooms].filter(
      (r) => !deletedRoomIds.includes(r.id) && (!r.isPrivate || isUserRoomHost(r))
    );
    const seen = new Set<string>();
    return combined.filter((r) => {
      if (seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    });
  }, [featuredHeroRoom, liveRooms, deletedRoomIds, isUserRoomHost]);

  const myHostedRooms = useMemo(
    () => allVisibleRooms.filter((r) => isUserRoomHost(r)),
    [allVisibleRooms, isUserRoomHost]
  );

  const recentRooms = useMemo(() => {
    const map = new Map(allVisibleRooms.map((r) => [r.id, r]));
    return recentRoomIds
      .map((id) => map.get(id))
      .filter((r): r is WatchRoom => Boolean(r));
  }, [allVisibleRooms, recentRoomIds]);

  const favoriteRooms = useMemo(() => {
    const map = new Map(allVisibleRooms.map((r) => [r.id, r]));
    return favoriteRoomIds
      .map((id) => map.get(id))
      .filter((r): r is WatchRoom => Boolean(r));
  }, [allVisibleRooms, favoriteRoomIds]);

  const tabRooms = useMemo(() => {
    const base =
      profileTab === 'hosted'
        ? myHostedRooms
        : profileTab === 'recent'
        ? recentRooms
        : favoriteRooms;
    const q = searchRoom.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.hostName.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
    );
  }, [profileTab, myHostedRooms, recentRooms, favoriteRooms, searchRoom]);

  const featuredLiveStrip = useMemo(() => allVisibleRooms.slice(0, 5), [allVisibleRooms]);

  return (
    <div className="flex flex-col w-full pb-32 pt-2 gap-4 max-w-5xl mx-auto selection:bg-[#62f9ee] selection:text-[#00716b]">
      {/* Top Utility Bar */}
      <div className="px-4 pt-1 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-headline-md text-xl text-white font-bold tracking-tight">
            Profilim
          </span>
          <span className="px-2 py-0.5 rounded-full bg-[#292a2e] text-[#62f9ee] text-[11px] font-semibold flex items-center gap-1 shadow-sm border border-[#343439]/50">
            <span className="w-1.5 h-1.5 rounded-full bg-[#62f9ee] animate-pulse"></span>
            {userProfile.roleBadge}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            aria-label="Profili Paylaş"
            onClick={() => {
              const handle = userProfile.username.replace(/^@/, '') || 'misafir';
              navigator.clipboard?.writeText(`${window.location.origin}/?u=${encodeURIComponent(handle)}`);
              onShowToast('Profil bağlantısı kopyalandı! 📲');
            }}
            className="w-9 h-9 rounded-full bg-[#1f1f24] flex items-center justify-center text-[#e3e2e8] hover:text-white transition-all active:scale-95 border border-[#343439]/40 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[19px]">qr_code_2</span>
          </button>
        </div>
      </div>

      {/* Profile Showcase Card */}
      <div className="px-4">
        <div className="relative overflow-hidden rounded-2xl bg-[#1a1b20] p-4 shadow-xl border border-[#343439]/50">
          <div className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-[#7701d0]/20 blur-3xl pointer-events-none"></div>
          <div className="absolute -bottom-16 -left-16 w-40 h-40 rounded-full bg-[#62f9ee]/15 blur-3xl pointer-events-none"></div>

          <div className="relative flex items-start gap-4">
            <div className="relative flex-shrink-0">
              <div className="w-20 h-20 rounded-full p-[2.5px] bg-gradient-to-tr from-[#62f9ee] via-[#dcb8ff] to-[#62f9ee] shadow-[0_0_18px_rgba(98,249,238,0.35)]">
                <img
                  className="w-full h-full object-cover rounded-full bg-[#343439]"
                  alt={userProfile.name}
                  src={userProfile.avatar}
                />
              </div>
              <div className="absolute bottom-0 right-1 w-4 h-4 rounded-full bg-[#1a1b20] flex items-center justify-center">
                <span className="w-2.5 h-2.5 rounded-full bg-[#62f9ee] shadow-[0_0_8px_rgba(98,249,238,0.9)]"></span>
              </div>
            </div>

            <div className="flex-1 min-w-0 pt-0.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="font-headline-sm text-lg text-white font-bold truncate">
                  {userProfile.name}
                </h1>
                {!isGuest && userProfile.isPro && (
                  <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#7701d0]/40 text-[#dcb8ff] text-[10px] font-bold">
                    <span
                      className="material-symbols-outlined text-[13px] text-[#fce363]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      stars
                    </span>
                    PRO
                  </span>
                )}
              </div>
              <p className="font-body-sm text-xs text-[#bacac7] truncate">
                {userProfile.username} • {userProfile.location}
              </p>

              {isEditingBio ? (
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="text"
                    value={bioText}
                    onChange={(e) => setBioText(e.target.value)}
                    className="w-full bg-[#0d0e12] text-xs text-white px-2 py-1 rounded border border-[#62f9ee]/50 focus:outline-none"
                  />
                  <button
                    onClick={async () => {
                      const trimmedBio = bioText.trim();
                      if (!trimmedBio) {
                        onShowToast('Durum metni boş bırakılamaz.');
                        return;
                      }
                      setIsEditingBio(false);
                      try {
                        await updateBio(trimmedBio);
                        onShowToast(
                          isGuest
                            ? 'Durum güncellendi (kalıcı kayıt için giriş yapın) ✨'
                            : "Profil durumu Firestore'a kaydedildi! ✨"
                        );
                      } catch {
                        onShowToast('Durum kaydedilemedi, lütfen tekrar deneyin.');
                      }
                    }}
                    className="px-2 py-1 rounded bg-[#62f9ee] text-[#003734] text-[10px] font-bold cursor-pointer"
                  >
                    Kaydet
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => setIsEditingBio(true)}
                  className="mt-2 flex items-center gap-1.5 text-[#e3e2e8] font-body-sm text-xs leading-tight cursor-pointer hover:text-white"
                  title="Durumu düzenlemek için dokunun"
                >
                  <span className="line-clamp-1">{bioText}</span>
                  <span className="material-symbols-outlined text-[13px] text-[#bacac7]">edit</span>
                </div>
              )}
            </div>
          </div>

          {/* Real Stats Trio */}
          <div className="mt-4 grid grid-cols-3 gap-1 bg-[#1f1f24]/80 rounded-xl p-2 backdrop-blur-md border border-[#343439]/40">
            <div className="flex flex-col items-center justify-center py-1">
              <span className="font-headline-sm text-base font-bold text-[#62f9ee] tracking-tight">
                {myHostedRooms.length}
              </span>
              <span className="font-label-sm text-[#bacac7] uppercase tracking-wider text-[9px]">
                Yönetilen Oda
              </span>
            </div>
            <div className="flex flex-col items-center justify-center py-1 bg-[#292a2e]/50 rounded-lg">
              <span className="font-headline-sm text-base font-bold text-[#dcb8ff] tracking-tight">
                {recentRooms.length}
              </span>
              <span className="font-label-sm text-[#bacac7] uppercase tracking-wider text-[9px]">
                İzlenen Oda
              </span>
            </div>
            <div className="flex flex-col items-center justify-center py-1">
              <span className="font-headline-sm text-base font-bold text-white tracking-tight">
                {favoriteRooms.length}
              </span>
              <span className="font-label-sm text-[#bacac7] uppercase tracking-wider text-[9px]">
                Favori
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={onOpenCreateModal}
              className="flex-1 h-10 rounded-full bg-gradient-to-r from-[#3cdcd1] via-[#62f9ee] to-[#dcb8ff] text-[#00201e] font-label-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow-[0_0_16px_rgba(98,249,238,0.3)] active:scale-98 transition-transform cursor-pointer hover:brightness-105"
            >
              <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                add_circle
              </span>
              <span>Oda Başlat</span>
            </button>
            {isGuest ? (
              <button
                onClick={() => openAuthModal('signin')}
                className="h-10 px-4 rounded-full bg-[#62f9ee]/20 hover:bg-[#62f9ee] hover:text-[#003734] text-[#62f9ee] font-label-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all active:scale-98 border border-[#62f9ee]/40 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">login</span>
                <span>Giriş Yap / Kayıt Ol</span>
              </button>
            ) : (
              <button
                onClick={async () => {
                  try {
                    await logout();
                    onShowToast('Oturum kapatıldı, misafir moduna geçildi.');
                  } catch {
                    onShowToast('Oturum kapatılamadı, lütfen tekrar deneyin.');
                  }
                }}
                className="h-10 px-4 rounded-full bg-[#292a2e] hover:bg-[#343439] text-[#ffb4ab] font-label-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors active:scale-98 border border-[#343439]/50 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">logout</span>
                <span>Çıkış</span>
              </button>
            )}
          </div>

          {/* Guest Mode Notice */}
          {isGuest && (
            <div className="mt-3 p-3 rounded-xl bg-[#0d0e12]/80 border border-[#62f9ee]/25 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white">Misafir oturumundasın</p>
                <p className="text-[11px] text-[#bacac7]">
                  Odalarını, favorilerini ve profilini kalıcı saklamak için hesap oluştur.
                </p>
              </div>
              <button
                onClick={() => openAuthModal('signup')}
                className="shrink-0 px-3 py-1.5 rounded-full bg-[#62f9ee] text-[#003734] text-[11px] font-bold cursor-pointer hover:brightness-105"
              >
                Kayıt Ol
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Active Live Rooms Strip (Real Data) */}
      {featuredLiveStrip.length > 0 && (
        <div className="flex flex-col">
          <div className="px-4 flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#62f9ee] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#62f9ee]"></span>
              </span>
              <h2 className="font-headline-sm text-sm font-bold text-white">Aktif Canlı Odalar</h2>
            </div>
            <span className="font-label-sm text-xs text-[#62f9ee] font-semibold">
              {allVisibleRooms.length} Oda Aktif
            </span>
          </div>

          <div className="flex gap-3 overflow-x-auto px-4 pb-2 no-scrollbar">
            {featuredLiveStrip.map((room) => (
              <div
                key={room.id}
                className="flex-shrink-0 w-[240px] rounded-2xl bg-[#1a1b20] overflow-hidden shadow-lg flex flex-col border border-[#343439]/40"
              >
                <div className="relative h-24 w-full bg-[#343439]">
                  <img
                    className="w-full h-full object-cover"
                    alt={room.title}
                    src={resolveRoomCoverImage(room.mediaUrl, room.coverImage)}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1a1b20] via-[#1a1b20]/30 to-transparent"></div>
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#62f9ee]/90 text-[#00201e] font-label-sm text-[10px] font-bold">
                    CANLI
                  </span>
                </div>
                <div className="p-3 flex flex-col flex-1 justify-between gap-2">
                  <div>
                    <h3 className="font-headline-sm text-xs font-bold text-white truncate">
                      {room.title}
                    </h3>
                    <p className="font-body-sm text-[11px] text-[#bacac7] truncate">
                      {room.hostName} • {room.category}
                    </p>
                  </div>
                  <button
                    onClick={() => onJoinRoom(room.id)}
                    className="w-full h-8 rounded-full bg-gradient-to-r from-[#3cdcd1] to-[#62f9ee] text-[#00201e] font-label-sm text-xs font-bold flex items-center justify-center gap-1 active:scale-95 transition-transform cursor-pointer hover:brightness-105"
                  >
                    <span className="material-symbols-outlined text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      play_arrow
                    </span>
                    <span>Odaya Katıl</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* User Rooms Segmented Tabs */}
      <div className="px-4">
        <div className="flex items-center bg-[#0d0e12] p-1 rounded-full border border-[#343439]/40">
          <button
            onClick={() => setProfileTab('hosted')}
            className={`flex-1 py-2 rounded-full font-label-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              profileTab === 'hosted'
                ? 'bg-[#292a2e] text-white shadow-sm'
                : 'text-[#bacac7] hover:text-white'
            }`}
          >
            <span>Odalarım</span>
            <span className="px-1.5 rounded-full bg-[#62f9ee]/20 text-[#62f9ee] text-[10px] font-bold">
              {myHostedRooms.length}
            </span>
          </button>
          <button
            onClick={() => setProfileTab('recent')}
            className={`flex-1 py-2 rounded-full font-label-md text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              profileTab === 'recent'
                ? 'bg-[#292a2e] text-white shadow-sm'
                : 'text-[#bacac7] hover:text-white'
            }`}
          >
            <span>Son İzlenenler</span>
            <span className="px-1.5 rounded-full bg-[#343439] text-[#bacac7] text-[10px]">
              {recentRooms.length}
            </span>
          </button>
          <button
            onClick={() => setProfileTab('favorites')}
            className={`flex-1 py-2 rounded-full font-label-md text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              profileTab === 'favorites'
                ? 'bg-[#292a2e] text-white shadow-sm'
                : 'text-[#bacac7] hover:text-white'
            }`}
          >
            <span>Favoriler</span>
            <span className="px-1.5 rounded-full bg-[#343439] text-[#bacac7] text-[10px]">
              {favoriteRooms.length}
            </span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="px-4">
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3.5 text-[#bacac7] text-[18px]">
            search
          </span>
          <input
            className="w-full h-10 pl-10 pr-4 rounded-full bg-[#1a1b20] text-white font-body-md text-xs placeholder:text-[#859491] focus:outline-none focus:ring-1 focus:ring-[#62f9ee] transition-all border border-[#343439]/40"
            placeholder="Odalarında ara..."
            type="text"
            value={searchRoom}
            onChange={(e) => setSearchRoom(e.target.value)}
          />
        </div>
      </div>

      {/* Real Room List */}
      <div className="px-4 flex flex-col gap-2.5">
        {tabRooms.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[#1a1b20] border border-[#343439]/40 text-center flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-3xl text-[#62f9ee]/60">smart_display</span>
            <p className="text-xs font-semibold text-white">Bu listede henüz oda yok</p>
            <p className="text-[11px] text-[#bacac7]">
              Yeni bir oda oluşturabilir veya Ana Sayfadan canlı odalara katılabilirsin.
            </p>
          </div>
        ) : (
          tabRooms.map((room) => (
            <div
              key={room.id}
              onClick={() => onJoinRoom(room.id)}
              className="p-3 rounded-2xl bg-[#1a1b20] flex items-center justify-between gap-3 shadow-md hover:bg-[#1f1f24] transition-colors border border-[#343439]/30 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div
                  className="w-16 h-11 rounded-xl bg-cover bg-center flex-shrink-0 border border-[#343439]/40"
                  style={{
                    backgroundImage: `url('${resolveRoomCoverImage(room.mediaUrl, room.coverImage)}')`
                  }}
                />
                <div className="min-w-0 flex-1">
                  <h4 className="font-headline-sm text-xs font-bold text-white truncate">
                    {room.title}
                  </h4>
                  <p className="font-body-sm text-[11px] text-[#bacac7] truncate mt-0.5">
                    {isUserRoomHost(room) ? `HOST (Sen) • PIN: ${room.pin}` : `${room.hostName} • ${room.category}`}
                  </p>
                </div>
              </div>
              <span className="px-3 py-1.5 rounded-full bg-[#292a2e] text-[#62f9ee] text-[11px] font-bold shrink-0">
                Aç
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
