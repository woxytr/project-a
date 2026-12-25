import React, { useEffect, useState } from 'react';
import { CURATED_COLLECTIONS } from '../data/mockData';
import { useFirebase } from '../context/FirebaseContext';
import { copyTextToClipboard, resolveRoomCoverImage } from '../lib/youtube';
import { Avatar } from './Avatar';
import { HorizontalScroller } from './HorizontalScroller';
import {
  isSoundEffectsEnabled,
  playSfx,
  setSoundEffectsEnabled,
  subscribeSoundEffectsSetting
} from '../lib/soundEffects';

interface ProfileScreenProps {
  onOpenCreateModal: () => void;
  onJoinRoom: (roomId: string) => void;
  onOpenSessionDetails?: (sessionId: string) => void;
  onShowToast: (message: string) => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  onOpenCreateModal,
  onJoinRoom,
  onOpenSessionDetails,
  onShowToast
}) => {
  const {
    user,
    userProfile,
    openAuthModal,
    logout,
    resetPassword,
    updateUserProfile,
    liveRooms,
    featuredHeroRoom,
    deletedRoomIds,
    isUserRoomHost,
    bookmarkedRoomIds,
    toggleBookmarkRoom,
    sessionArchives,
    friends,
    notifications,
    acceptFriendRequest
  } = useFirebase();

  const [profileTab, setProfileTab] = useState<'friends' | 'history' | 'lists'>('friends');
  const [friendFilter, setFriendFilter] = useState<'all' | 'online' | 'watched' | 'groups'>('all');
  const [searchFriend, setSearchFriend] = useState('');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => isSoundEffectsEnabled());

  const [editName, setEditName] = useState(userProfile.name);
  const [editUsername, setEditUsername] = useState(userProfile.username);
  const [editLocation, setEditLocation] = useState(userProfile.location);
  const [editBio, setEditBio] = useState(userProfile.bio);

  useEffect(() => {
    return subscribeSoundEffectsSetting(setSfxEnabled);
  }, []);

  // Keep form fields synced whenever userProfile updates (e.g. after Firestore load or sign-in)
  useEffect(() => {
    setEditName(userProfile.name);
    setEditUsername(userProfile.username);
    setEditLocation(userProfile.location);
    setEditBio(userProfile.bio);
  }, [userProfile.name, userProfile.username, userProfile.location, userProfile.bio]);

  useEffect(() => {
    if (!showSettingsModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowSettingsModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showSettingsModal]);

  const activeLiveRooms = [
    ...(deletedRoomIds.includes(featuredHeroRoom.id) ? [] : [featuredHeroRoom]),
    ...liveRooms
  ].filter((r) => !deletedRoomIds.includes(r.id) && (!r.isPrivate || isUserRoomHost(r)));

  const bookmarkedRooms = activeLiveRooms.filter((r) => bookmarkedRoomIds.includes(r.id));

  const pendingFriendRequests = notifications.filter(
    (n) => n.type === 'friend_request' && !n.accepted
  );

  const onlineFriendsCount = friends.filter(
    (f) => f.status === 'online' || f.status === 'watching'
  ).length;
  const watchedTogetherCount = friends.filter(
    (f) => Boolean(f.lastWatched) || Boolean(f.loyaltyBadge)
  ).length;
  const sharedGroupsCount = friends.filter((f) => Boolean(f.groupName)).length;

  const filteredFriends = friends.filter((f) => {
    if (friendFilter === 'online' && f.status !== 'online' && f.status !== 'watching') {
      return false;
    }
    if (friendFilter === 'watched' && !f.lastWatched && !f.loyaltyBadge) {
      return false;
    }
    if (friendFilter === 'groups' && !f.groupName) {
      return false;
    }
    if (searchFriend.trim()) {
      const q = searchFriend.toLowerCase();
      return (
        f.name.toLowerCase().includes(q) ||
        (f.lastWatched || '').toLowerCase().includes(q) ||
        (f.groupName || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    await updateUserProfile({
      name: editName.trim() || userProfile.name,
      username: editUsername.trim() || userProfile.username,
      location: editLocation.trim(),
      bio: editBio.trim()
    });
    setIsEditingProfile(false);
    setShowSettingsModal(false);
    onShowToast('Profil bilgilerin güncellendi ve kaydedildi! ✨');
  };

  const handleShareProfile = async () => {
    const cleanHandle = (userProfile.username || 'erenk').replace(/^@/, '');
    const shareUrl = `https://watchwith.app/u/${encodeURIComponent(cleanHandle)}`;
    await copyTextToClipboard(shareUrl);
    onShowToast(`Profil bağlantısı kopyalandı: ${shareUrl}`);
  };

  return (
    <div className="flex flex-col w-full pb-28 pt-2 gap-4 max-w-2xl mx-auto selection:bg-[#62f9ee] selection:text-[#00716b]">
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
            aria-label="Profil Linkini Paylaş"
            onClick={handleShareProfile}
            className="min-w-[40px] min-h-[40px] w-10 h-10 rounded-full bg-[#1f1f24] flex items-center justify-center text-[#e3e2e8] hover:text-white transition-all active:scale-95 border border-[#343439]/40 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[19px]">qr_code_2</span>
          </button>
          <button
            aria-label="Hesap Ayarları"
            onClick={() => setShowSettingsModal(true)}
            className="min-w-[40px] min-h-[40px] w-10 h-10 rounded-full bg-[#1f1f24] flex items-center justify-center text-[#e3e2e8] hover:text-white transition-all active:scale-95 border border-[#343439]/40 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[19px]">settings</span>
          </button>
        </div>
      </div>

      {/* Profile Showcase Card */}
      <div className="px-4">
        <div className="relative overflow-hidden rounded-2xl bg-[#1a1b20] p-4 shadow-xl border border-[#343439]/50">
          <div className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-[#7701d0]/20 blur-3xl pointer-events-none"></div>
          <div className="absolute -bottom-16 -left-16 w-40 h-40 rounded-full bg-[#62f9ee]/15 blur-3xl pointer-events-none"></div>

          {/* Avatar & Identity Strip */}
          <div className="relative flex items-start gap-4">
            <div className="relative flex-shrink-0">
              <div className="w-20 h-20 rounded-full p-[2.5px] bg-gradient-to-tr from-[#62f9ee] via-[#dcb8ff] to-[#62f9ee] shadow-[0_0_18px_rgba(98,249,238,0.35)]">
                <Avatar src={userProfile.avatar} name={userProfile.name} size="full" />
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
                {userProfile.isPro && (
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

              {!isEditingProfile ? (
                <div
                  onClick={() => setIsEditingProfile(true)}
                  className="mt-2 flex items-center gap-1.5 text-[#e3e2e8] font-body-sm text-xs leading-tight cursor-pointer hover:text-white"
                  title="Profili düzenlemek için dokunun"
                >
                  <span className="line-clamp-2">{userProfile.bio}</span>
                  <span className="material-symbols-outlined text-[13px] text-[#bacac7] shrink-0">
                    edit
                  </span>
                </div>
              ) : (
                <form onSubmit={handleSaveProfile} className="mt-2 flex flex-col gap-2">
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Ad Soyad"
                      className="bg-[#0d0e12] text-base sm:text-sm text-white px-2.5 py-1.5 rounded-lg border border-[#343439] focus:border-[#62f9ee] focus:outline-none min-w-0"
                    />
                    <input
                      type="text"
                      value={editUsername}
                      onChange={(e) => setEditUsername(e.target.value)}
                      placeholder="@kullaniciadi"
                      className="bg-[#0d0e12] text-base sm:text-sm text-white px-2.5 py-1.5 rounded-lg border border-[#343439] focus:border-[#62f9ee] focus:outline-none min-w-0"
                    />
                  </div>
                  <input
                    type="text"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    placeholder="Konum (Örn: İstanbul, TR)"
                    className="bg-[#0d0e12] text-base sm:text-sm text-white px-2.5 py-1.5 rounded-lg border border-[#343439] focus:border-[#62f9ee] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    placeholder="Biyografi / İzleme durumu"
                    className="bg-[#0d0e12] text-base sm:text-sm text-white px-2.5 py-1.5 rounded-lg border border-[#343439] focus:border-[#62f9ee] focus:outline-none"
                  />
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditName(userProfile.name);
                        setEditUsername(userProfile.username);
                        setEditLocation(userProfile.location);
                        setEditBio(userProfile.bio);
                        setIsEditingProfile(false);
                      }}
                      className="px-3 py-1 rounded-lg bg-[#292a2e] text-[#bacac7] text-[11px] font-semibold cursor-pointer"
                    >
                      Vazgeç
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 rounded-lg bg-[#62f9ee] text-[#003734] text-[11px] font-bold cursor-pointer"
                    >
                      Kaydet
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Quick Stats Trio */}
          <div className="mt-4 grid grid-cols-3 gap-1 bg-[#1f1f24]/80 rounded-xl p-2 backdrop-blur-md border border-[#343439]/40">
            <div className="flex flex-col items-center justify-center py-1">
              <span className="font-headline-sm text-base font-bold text-[#62f9ee] tracking-tight">
                {userProfile.stats.totalHoursWatched}
              </span>
              <span className="font-label-sm text-[#bacac7] uppercase tracking-wider text-[9px]">
                Birlikte İzleme
              </span>
            </div>
            <div className="flex flex-col items-center justify-center py-1 bg-[#292a2e]/50 rounded-lg">
              <span className="font-headline-sm text-base font-bold text-[#dcb8ff] tracking-tight">
                {sessionArchives.length}
              </span>
              <span className="font-label-sm text-[#bacac7] uppercase tracking-wider text-[9px]">
                Oturum Arşivi
              </span>
            </div>
            <div className="flex flex-col items-center justify-center py-1">
              <span className="font-headline-sm text-base font-bold text-white tracking-tight">
                {friends.length}
              </span>
              <span className="font-label-sm text-[#bacac7] uppercase tracking-wider text-[9px]">
                Arkadaş
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-2">
            <button
              onClick={onOpenCreateModal}
              className="w-full sm:flex-1 min-h-[40px] h-10 px-4 rounded-full bg-gradient-to-r from-[#3cdcd1] via-[#62f9ee] to-[#dcb8ff] text-[#00201e] font-label-lg text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shadow-[0_0_16px_rgba(98,249,238,0.3)] active:scale-95 transition-transform cursor-pointer hover:brightness-105"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                add_circle
              </span>
              <span>Oda Başlat</span>
            </button>
            <div className="grid grid-cols-2 sm:flex items-center gap-2">
              {!user ? (
                <button
                  onClick={() => openAuthModal('signin')}
                  className="min-h-[40px] h-10 px-4 rounded-full bg-[#62f9ee]/20 hover:bg-[#62f9ee] hover:text-[#003734] text-[#62f9ee] font-label-lg text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all active:scale-95 border border-[#62f9ee]/40 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">login</span>
                  <span>Giriş Yap</span>
                </button>
              ) : (
                <button
                  onClick={async () => {
                    await logout();
                    onShowToast('Oturum kapatıldı.');
                  }}
                  className="min-h-[40px] h-10 px-4 rounded-full bg-[#292a2e] hover:bg-[#343439] text-[#ffb4ab] font-label-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors active:scale-95 border border-[#343439]/50 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">logout</span>
                  <span>Çıkış</span>
                </button>
              )}
              <button
                onClick={() => setIsEditingProfile((prev) => !prev)}
                className="min-h-[40px] h-10 px-4 rounded-full bg-[#292a2e] hover:bg-[#343439] text-white font-label-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors active:scale-95 border border-[#343439]/50 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">edit</span>
                <span>Düzenle</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Pending Friend Request Banner (connected to real notifications) */}
      {pendingFriendRequests.length > 0 && (
        <div className="px-4">
          <div className="flex items-center justify-between p-3 rounded-2xl bg-[#1a1b20] shadow-sm border border-[#62f9ee]/30">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-9 h-9 rounded-full bg-[#7701d0]/60 flex items-center justify-center text-[#dcb8ff] flex-shrink-0">
                <span className="material-symbols-outlined text-[19px]">group_add</span>
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#62f9ee] shadow-[0_0_6px_rgba(98,249,238,0.8)]"></span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-label-md text-xs text-white font-semibold truncate">
                  {pendingFriendRequests.length} Yeni Arkadaşlık İsteği
                </p>
                <p className="font-body-sm text-[11px] text-[#bacac7] truncate">
                  {pendingFriendRequests[0].senderName || pendingFriendRequests[0].title}{' '}
                  seninle izlemek istiyor
                </p>
              </div>
            </div>
            <button
              onClick={async () => {
                const req = pendingFriendRequests[0];
                await acceptFriendRequest(req.id);
                onShowToast(`${req.senderName || req.title} arkadaş listene eklendi! 🎉`);
              }}
              className="h-8 px-3 rounded-full bg-[#62f9ee] text-[#003734] font-label-sm text-xs font-bold flex items-center gap-1 flex-shrink-0 transition-transform active:scale-95 cursor-pointer"
            >
              <span>Kabul Et</span>
              <span className="material-symbols-outlined text-[14px]">check</span>
            </button>
          </div>
        </div>
      )}

      {/* Dynamic Live Watch Parties Carousel */}
      {activeLiveRooms.length > 0 && (
        <div className="flex flex-col">
          <div className="px-4 flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ffb4ab] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#ffb4ab]"></span>
              </span>
              <h2 className="font-headline-sm text-sm font-bold text-white">
                Şu An Canlı İzleniyor
              </h2>
            </div>
            <span className="font-label-sm text-xs text-[#62f9ee] font-semibold">
              {activeLiveRooms.length} Oda Aktif
            </span>
          </div>

          <HorizontalScroller
            scrollStep={262}
            ariaLabel="Şu an canlı izlenen odalar"
            className="flex gap-3 px-4 pb-2"
          >
            {activeLiveRooms.slice(0, 6).map((room) => (
              <div
                key={room.id}
                className="flex-shrink-0 w-[250px] rounded-2xl bg-[#1a1b20] overflow-hidden shadow-lg flex flex-col border border-[#343439]/40"
              >
                <div
                  className="relative h-28 w-full bg-[#343439] bg-cover bg-center cursor-pointer"
                  style={{
                    backgroundImage: `url('${resolveRoomCoverImage(
                      room.mediaUrl,
                      room.coverImage
                    )}')`
                  }}
                  onClick={() => onJoinRoom(room.id)}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1a1b20] via-[#1a1b20]/30 to-transparent"></div>
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#0d0e12]/80 backdrop-blur-md text-[#62f9ee] font-label-sm text-[10px] font-bold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#62f9ee] animate-pulse"></span>
                    {room.viewersCount} İzleyici
                  </span>
                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#0d0e12]/80 backdrop-blur-md text-white font-timecode text-[10px]">
                    {room.timecode}
                  </span>
                  <div className="absolute bottom-2 left-2 flex items-center gap-1.5">
                    <Avatar
                      src={room.hostAvatar}
                      name={room.hostName}
                      size="xs"
                      className="ring-1 ring-[#1a1b20]"
                    />
                    <span className="text-[10px] text-white/90 font-semibold truncate max-w-[160px]">
                      {room.hostName}
                    </span>
                  </div>
                </div>
                <div className="p-3 flex flex-col flex-1 justify-between gap-2">
                  <div>
                    <h3 className="font-headline-sm text-sm font-bold text-white truncate">
                      {room.title}
                    </h3>
                    <p className="font-body-sm text-[11px] text-[#bacac7] truncate">
                      {room.subtitle || room.tag}
                    </p>
                  </div>
                  <button
                    onClick={() => onJoinRoom(room.id)}
                    className="w-full h-8 rounded-full bg-gradient-to-r from-[#3cdcd1] to-[#62f9ee] text-[#00201e] font-label-sm text-xs font-bold flex items-center justify-center gap-1 shadow-[0_0_10px_rgba(98,249,238,0.25)] active:scale-95 transition-transform cursor-pointer hover:brightness-105"
                  >
                    <span
                      className="material-symbols-outlined text-[15px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      play_arrow
                    </span>
                    <span>Odaya Katıl</span>
                  </button>
                </div>
              </div>
            ))}
          </HorizontalScroller>
        </div>
      )}

      {/* Segmented Navigation Tabs */}
      <div className="px-4">
        <div className="flex items-center bg-[#0d0e12] p-1 rounded-full border border-[#343439]/40">
          <button
            onClick={() => setProfileTab('friends')}
            className={`flex-1 py-2 rounded-full font-label-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              profileTab === 'friends'
                ? 'bg-[#292a2e] text-white shadow-sm'
                : 'text-[#bacac7] hover:text-white'
            }`}
          >
            <span>Arkadaşlar</span>
            <span className="px-1.5 py-0.5 rounded-full bg-[#62f9ee] text-[#003734] text-[10px] font-bold">
              {friends.length}
            </span>
          </button>
          <button
            onClick={() => setProfileTab('history')}
            className={`flex-1 py-2 rounded-full font-label-md text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              profileTab === 'history'
                ? 'bg-[#292a2e] text-white shadow-sm font-semibold'
                : 'text-[#bacac7] hover:text-white'
            }`}
          >
            <span>Geçmiş</span>
            <span className="px-1.5 py-0.5 rounded-full bg-[#1f1f24] text-[#bacac7] text-[10px]">
              {sessionArchives.length}
            </span>
          </button>
          <button
            onClick={() => setProfileTab('lists')}
            className={`flex-1 py-2 rounded-full font-label-md text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              profileTab === 'lists'
                ? 'bg-[#292a2e] text-white shadow-sm font-semibold'
                : 'text-[#bacac7] hover:text-white'
            }`}
          >
            <span>Listeler</span>
            <span className="px-1.5 py-0.5 rounded-full bg-[#1f1f24] text-[#bacac7] text-[10px]">
              {bookmarkedRooms.length + CURATED_COLLECTIONS.length}
            </span>
          </button>
        </div>
      </div>

      {/* TAB 1: FRIENDS */}
      {profileTab === 'friends' && (
        <>
          <div className="px-4 flex flex-col gap-2">
            <div className="relative flex items-center">
              <span className="material-symbols-outlined absolute left-3.5 text-[#bacac7] text-[18px]">
                search
              </span>
              <input
                className="w-full h-11 pl-10 pr-11 rounded-full bg-[#1a1b20] text-white font-body-md text-base sm:text-sm placeholder:text-[#859491] focus:outline-none focus:ring-1 focus:ring-[#62f9ee] transition-all border border-[#343439]/40"
                placeholder="Arkadaşlarında, izlenenlerde veya gruplarda ara..."
                type="text"
                value={searchFriend}
                onChange={(e) => setSearchFriend(e.target.value)}
              />
              {searchFriend && (
                <button
                  type="button"
                  aria-label="Temizle"
                  onClick={() => setSearchFriend('')}
                  className="absolute right-1 min-w-[40px] min-h-[40px] flex items-center justify-center text-[#bacac7] hover:text-white active:scale-95 transition-transform cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              )}
            </div>

            <HorizontalScroller
              scrollStep={200}
              ariaLabel="Arkadaş filtreleri"
              className="flex items-center gap-1.5 py-0.5"
            >
              {[
                { id: 'all' as const, label: `Tümü (${friends.length})`, dot: true },
                { id: 'online' as const, label: `Çevrim İçi (${onlineFriendsCount})`, dot: true },
                {
                  id: 'watched' as const,
                  label: `Birlikte İzlediklerim (${watchedTogetherCount})`,
                  dot: false
                },
                {
                  id: 'groups' as const,
                  label: `Ortak Gruplar (${sharedGroupsCount})`,
                  dot: false
                }
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setFriendFilter(item.id)}
                  className={`px-3 py-1.5 rounded-full font-label-sm text-xs font-semibold flex-shrink-0 flex items-center gap-1 transition-all cursor-pointer ${
                    friendFilter === item.id
                      ? 'bg-[#62f9ee]/20 text-[#62f9ee] border border-[#62f9ee]/30 font-bold'
                      : 'bg-[#1f1f24] text-[#bacac7] hover:text-white'
                  }`}
                >
                  {item.dot && <span className="w-1.5 h-1.5 rounded-full bg-[#62f9ee]"></span>}
                  {item.label}
                </button>
              ))}
            </HorizontalScroller>
          </div>

          <div className="px-4 flex flex-col gap-2.5">
            {filteredFriends.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#1a1b20] border border-[#343439]/40 text-center text-xs text-[#bacac7]">
                Bu filtreye uygun arkadaş bulunamadı.
              </div>
            ) : (
              filteredFriends.map((friend) => (
                <div
                  key={friend.id}
                  className="p-3 rounded-2xl bg-[#1a1b20] flex items-center justify-between gap-3 shadow-md hover:bg-[#1f1f24] transition-colors border border-[#343439]/30"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="relative flex-shrink-0">
                      <Avatar
                        src={friend.avatar}
                        name={friend.name}
                        size="xl"
                        className="ring-1 ring-[#343439]"
                      />
                      <span
                        className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-[#1a1b20] ${
                          friend.status === 'online' || friend.status === 'watching'
                            ? 'bg-[#62f9ee] shadow-[0_0_8px_rgba(98,249,238,0.9)]'
                            : friend.status === 'idle'
                            ? 'bg-[#fce363] shadow-[0_0_6px_rgba(252,227,99,0.8)]'
                            : 'bg-[#343439]'
                        }`}
                      ></span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="font-headline-sm text-sm font-bold text-white truncate">
                          {friend.name}
                        </h4>
                        {friend.loyaltyBadge && (
                          <span
                            className="material-symbols-outlined text-[14px] text-[#62f9ee]"
                            title="Birlikte İzleme Rozeti"
                          >
                            loyalty
                          </span>
                        )}
                        {friend.watchSyncType && (
                          <span className="px-1.5 py-0.5 rounded bg-red-500/20 text-[#ffb4ab] font-label-sm text-[9px] font-bold">
                            {friend.watchSyncType}
                          </span>
                        )}
                      </div>
                      <p className="font-body-sm text-xs text-[#bacac7] flex items-center gap-1 truncate mt-0.5">
                        <span
                          className={
                            friend.status === 'online' || friend.status === 'watching'
                              ? 'text-[#62f9ee] font-medium'
                              : friend.status === 'idle'
                              ? 'text-[#fce363] font-medium'
                              : 'text-[#bacac7]'
                          }
                        >
                          {friend.statusText}
                        </span>
                        {friend.lastWatched && (
                          <>
                            <span>•</span>
                            <span className="truncate">Son: "{friend.lastWatched}"</span>
                          </>
                        )}
                      </p>
                      {friend.groupName && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-[#292a2e] text-[10px] text-[#dcb8ff]">
                          {friend.groupName}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {friend.status === 'watching' && friend.roomId ? (
                      <button
                        onClick={() => onJoinRoom(friend.roomId!)}
                        className="h-8 px-3 rounded-full bg-gradient-to-r from-[#3cdcd1] to-[#62f9ee] text-[#00201e] font-label-sm text-xs font-bold flex items-center gap-1 shadow-sm active:scale-95 transition-transform cursor-pointer"
                      >
                        <span
                          className="material-symbols-outlined text-[15px]"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                        >
                          play_arrow
                        </span>
                        <span>Katıl</span>
                      </button>
                    ) : (
                      <button
                        onClick={() =>
                          onShowToast(`${friend.name} izleme partisine davet edildi! 🎬`)
                        }
                        className="h-8 px-3 rounded-full bg-[#7701d0]/30 hover:bg-[#7701d0]/50 text-[#dcb8ff] font-label-sm text-xs font-bold flex items-center gap-1 transition-colors active:scale-95 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[15px]">send</span>
                        <span>Davet Et</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* TAB 2: HISTORY */}
      {profileTab === 'history' && (
        <div className="px-4 flex flex-col gap-2.5">
          {sessionArchives.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#1a1b20] border border-[#343439]/40 text-center text-xs text-[#bacac7]">
              Henüz kayıtlı oturum geçmişin bulunmuyor.
            </div>
          ) : (
            sessionArchives.map((arch) => (
              <div
                key={arch.id}
                className="p-3 rounded-2xl bg-[#1a1b20] border border-[#343439]/35 flex items-center justify-between gap-3"
              >
                <div
                  className="w-16 h-12 rounded-xl bg-cover bg-center shrink-0 cursor-pointer"
                  style={{ backgroundImage: `url('${arch.coverImage}')` }}
                  onClick={() =>
                    onOpenSessionDetails
                      ? onOpenSessionDetails(arch.id)
                      : onJoinRoom(arch.roomId || 'tears-of-steel')
                  }
                />
                <div className="min-w-0 flex-1">
                  <h4
                    onClick={() =>
                      onOpenSessionDetails
                        ? onOpenSessionDetails(arch.id)
                        : onJoinRoom(arch.roomId || 'tears-of-steel')
                    }
                    className="font-headline-sm text-xs font-bold text-white truncate cursor-pointer hover:text-[#62f9ee]"
                  >
                    {arch.title}
                  </h4>
                  <p className="text-[11px] text-[#bacac7] truncate">
                    {arch.dateText} • {arch.stats.durationMinutes} dk • %{arch.completionPercent}
                  </p>
                </div>
                <button
                  onClick={() =>
                    onOpenSessionDetails
                      ? onOpenSessionDetails(arch.id)
                      : onJoinRoom(arch.roomId || 'tears-of-steel')
                  }
                  className="px-3 py-1.5 rounded-full bg-[#292a2e] hover:bg-[#343439] text-[#62f9ee] text-xs font-semibold shrink-0 cursor-pointer"
                >
                  Detay
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: LISTS & BOOKMARKS */}
      {profileTab === 'lists' && (
        <div className="px-4 flex flex-col gap-3">
          {bookmarkedRooms.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="font-headline-sm text-xs font-bold text-[#bacac7] uppercase tracking-wider">
                Favori Odaların ({bookmarkedRooms.length})
              </h3>
              {bookmarkedRooms.map((room) => (
                <div
                  key={room.id}
                  className="p-3 rounded-2xl bg-[#1a1b20] border border-[#343439]/40 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <h4 className="font-headline-sm text-xs font-bold text-white truncate">
                      {room.title}
                    </h4>
                    <p className="text-[11px] text-[#bacac7] truncate">
                      {room.category} • Host: {room.hostName}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={async () => {
                        await toggleBookmarkRoom(room.id);
                        onShowToast(`"${room.title}" favorilerden çıkarıldı`);
                      }}
                      className="w-8 h-8 rounded-full bg-[#292a2e] text-[#dcb8ff] flex items-center justify-center cursor-pointer"
                      aria-label="Kaldır"
                    >
                      <span
                        className="material-symbols-outlined text-[16px]"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        bookmark
                      </span>
                    </button>
                    <button
                      onClick={() => onJoinRoom(room.id)}
                      className="px-3 py-1.5 rounded-full bg-[#62f9ee] text-[#003734] text-xs font-bold cursor-pointer"
                    >
                      Gir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <h3 className="font-headline-sm text-xs font-bold text-[#bacac7] uppercase tracking-wider">
              Seçki Listeleri
            </h3>
            {CURATED_COLLECTIONS.map((col) => {
              const target =
                activeLiveRooms.find((r) => r.category === col.categoryFilter) ||
                activeLiveRooms[0];
              return (
                <div
                  key={col.id}
                  onClick={() => (target ? onJoinRoom(target.id) : onOpenCreateModal())}
                  className="p-3 rounded-2xl bg-[#1a1b20] border border-[#343439]/40 hover:border-[#62f9ee]/40 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl ${col.iconBg} ${col.iconColor} flex items-center justify-center shrink-0`}
                    >
                      <span className="material-symbols-outlined text-[20px]">{col.icon}</span>
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-headline-sm text-xs font-bold text-white truncate">
                        {col.title}
                      </h4>
                      <p className="text-[11px] text-[#bacac7] truncate">
                        {col.countText} • {col.timeText}
                      </p>
                    </div>
                  </div>
                  <span className={`text-xs font-semibold shrink-0 ${col.actionColor}`}>
                    {col.actionText}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* In-Flow Quick Create Party Card (replaces overlapping fixed bottom bar) */}
      <div className="px-4 pt-2">
        <div className="bg-[#292a2e]/95 p-3 rounded-2xl shadow-lg border border-[#343439] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#62f9ee] text-[#003734] flex items-center justify-center font-bold text-xs shrink-0">
              <span className="material-symbols-outlined text-[18px]">bolt</span>
            </div>
            <span className="font-label-sm text-xs text-white truncate">
              Arkadaşlarınla senkronize olmaya hazır mısın?
            </span>
          </div>
          <button
            onClick={onOpenCreateModal}
            className="h-9 px-4 rounded-full bg-[#62f9ee] text-[#003734] font-label-sm text-xs font-bold flex-shrink-0 shadow-sm active:scale-95 transition-transform hover:brightness-105 cursor-pointer"
          >
            Oda Aç
          </button>
        </div>
      </div>

      {/* Account Settings Modal */}
      {showSettingsModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto py-4"
          onClick={() => setShowSettingsModal(false)}
        >
          <div
            className="my-auto w-full max-w-md max-h-[90dvh] overflow-y-auto no-scrollbar rounded-3xl bg-[#1a1b20] border border-[#343439] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#343439]/60">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#62f9ee]">settings</span>
                <h2 className="font-headline-sm text-base font-bold text-white">Hesap Ayarları</h2>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => setShowSettingsModal(false)}
                className="min-w-[40px] min-h-[40px] w-10 h-10 rounded-full bg-[#292a2e] text-[#bacac7] hover:text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-[#bacac7]">Ad Soyad</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="bg-[#0d0e12] text-base sm:text-sm text-white px-3 py-2.5 rounded-xl border border-[#343439] focus:border-[#62f9ee] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-[#bacac7]">Kullanıcı Adı</label>
                  <input
                    type="text"
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    className="bg-[#0d0e12] text-base sm:text-sm text-white px-3 py-2.5 rounded-xl border border-[#343439] focus:border-[#62f9ee] focus:outline-none min-w-0"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-[#bacac7]">Konum</label>
                  <input
                    type="text"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="bg-[#0d0e12] text-base sm:text-sm text-white px-3 py-2.5 rounded-xl border border-[#343439] focus:border-[#62f9ee] focus:outline-none min-w-0"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-[#bacac7]">Biyografi</label>
                <textarea
                  rows={2}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="bg-[#0d0e12] text-base sm:text-sm text-white px-3 py-2 rounded-xl border border-[#343439] focus:border-[#62f9ee] focus:outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] text-[#00201e] text-xs font-bold cursor-pointer hover:brightness-105"
              >
                Değişiklikleri Kaydet
              </button>
            </form>

            {/* UI Sound Effects Toggle */}
            <div className="pt-2 border-t border-[#343439]/50 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#292a2e] text-[#62f9ee] flex items-center justify-center shrink-0 border border-[#343439]/50">
                  <span className="material-symbols-outlined text-[19px]">
                    {sfxEnabled ? 'volume_up' : 'volume_off'}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    Arayüz Ses Efektleri
                  </p>
                  <p className="text-[10px] text-[#859491] leading-snug">
                    Buton, sohbet ve tepki dokunuşlarında yumuşak sesler
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={sfxEnabled}
                aria-label="Arayüz Ses Efektleri"
                data-sfx="none"
                onClick={() => {
                  const next = !sfxEnabled;
                  setSoundEffectsEnabled(next);
                  setSfxEnabled(next);
                  if (next) {
                    playSfx('toggleOn');
                    onShowToast('Arayüz ses efektleri açıldı.');
                  } else {
                    onShowToast('Arayüz ses efektleri kapatıldı.');
                  }
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#62f9ee] ${
                  sfxEnabled ? 'bg-[#62f9ee]' : 'bg-[#292a2e] border border-[#343439]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full transition-transform shadow-sm ${
                    sfxEnabled
                      ? 'translate-x-6 bg-[#00201e]'
                      : 'translate-x-1 bg-[#bacac7]'
                  }`}
                />
              </button>
            </div>

            {user?.email && (
              <div className="pt-2 border-t border-[#343439]/50 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{user.email}</p>
                  <p className="text-[10px] text-[#859491]">Firebase Hesabı Bağlı</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!user.email) return;
                    try {
                      await resetPassword(user.email);
                      onShowToast('Şifre sıfırlama bağlantısı e-postana gönderildi!');
                    } catch {
                      onShowToast('Şifre sıfırlama e-postası gönderilemedi.');
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#292a2e] hover:bg-[#343439] text-[#62f9ee] text-[11px] font-semibold shrink-0 cursor-pointer"
                >
                  Şifre Sıfırla
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
