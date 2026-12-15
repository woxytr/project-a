import React, { useState } from 'react';
import { FRIENDS_LIST } from '../data/mockData';
import { useFirebase } from '../context/FirebaseContext';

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
  const { user, userProfile, openAuthModal, logout, updateBio } = useFirebase();
  const [profileTab, setProfileTab] = useState<'friends' | 'history' | 'lists'>('friends');
  const [friendFilter, setFriendFilter] = useState('all');
  const [searchFriend, setSearchFriend] = useState('');
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [bioText, setBioText] = useState(userProfile.bio);

  const filteredFriends = FRIENDS_LIST.filter((f) => {
    if (friendFilter === 'online' && f.status !== 'online') return false;
    if (searchFriend.trim()) {
      return f.name.toLowerCase().includes(searchFriend.toLowerCase());
    }
    return true;
  });

  return (
    <div className="flex flex-col w-full pb-32 pt-2 gap-4 max-w-2xl mx-auto selection:bg-[#62f9ee] selection:text-[#00716b]">
      {/* Top Utility Bar */}
      <div className="px-4 pt-1 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-headline-md text-xl text-white font-bold tracking-tight">
            Profilim
          </span>
          <span className="px-2 py-0.5 rounded-full bg-[#292a2e] text-[#62f9ee] text-[11px] font-semibold flex items-center gap-1 shadow-sm border border-[#343439]/50">
            <span className="w-1.5 h-1.5 rounded-full bg-[#62f9ee] animate-pulse"></span>
            VIP Sinefil
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            aria-label="QR Kod ve Paylaş"
            onClick={() => {
              navigator.clipboard?.writeText('https://watchwith.app/u/erenk');
              onShowToast('Profil bağlantısı kopyalandı! 📲');
            }}
            className="w-9 h-9 rounded-full bg-[#1f1f24] flex items-center justify-center text-[#e3e2e8] hover:text-white transition-all active:scale-95 border border-[#343439]/40 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[19px]">qr_code_2</span>
          </button>
          <button
            aria-label="Ayarlar"
            onClick={() => onShowToast('Hesap ve gizlilik ayarları açıldı')}
            className="w-9 h-9 rounded-full bg-[#1f1f24] flex items-center justify-center text-[#e3e2e8] hover:text-white transition-all active:scale-95 border border-[#343439]/40 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[19px]">settings</span>
          </button>
        </div>
      </div>

      {/* Profile Showcase Card */}
      <div className="px-4">
        <div className="relative overflow-hidden rounded-2xl bg-[#1a1b20] p-4 shadow-xl border border-[#343439]/50">
          {/* Glow Gradients */}
          <div className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-[#7701d0]/20 blur-3xl pointer-events-none"></div>
          <div className="absolute -bottom-16 -left-16 w-40 h-40 rounded-full bg-[#62f9ee]/15 blur-3xl pointer-events-none"></div>

          {/* Avatar & Identity Strip */}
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
                <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#7701d0]/40 text-[#dcb8ff] text-[10px] font-bold">
                  <span
                    className="material-symbols-outlined text-[13px] text-[#fce363]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    stars
                  </span>
                  PRO
                </span>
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
                      setIsEditingBio(false);
                      await updateBio(bioText);
                      onShowToast('Profil durumu Firestore\'a kaydedildi! ✨');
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

          {/* Quick Stats Trio (Bento Micro-Grid) */}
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
                {userProfile.stats.roomsManaged}
              </span>
              <span className="font-label-sm text-[#bacac7] uppercase tracking-wider text-[9px]">
                Yönetilen Oda
              </span>
            </div>
            <div className="flex flex-col items-center justify-center py-1">
              <span className="font-headline-sm text-base font-bold text-white tracking-tight">
                {userProfile.stats.friendsCount}
              </span>
              <span className="font-label-sm text-[#bacac7] uppercase tracking-wider text-[9px]">
                Arkadaş
              </span>
            </div>
          </div>

          {/* Action Buttons Pair */}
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
            {!user ? (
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
                  await logout();
                  onShowToast('Oturum kapatıldı.');
                }}
                className="h-10 px-4 rounded-full bg-[#292a2e] hover:bg-[#343439] text-[#ffb4ab] font-label-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors active:scale-98 border border-[#343439]/50 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">logout</span>
                <span>Çıkış</span>
              </button>
            )}
            <button
              onClick={() => setIsEditingBio(true)}
              className="h-10 px-4 rounded-full bg-[#292a2e] hover:bg-[#343439] text-white font-label-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors active:scale-98 border border-[#343439]/50 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">edit</span>
              <span>Düzenle</span>
            </button>
          </div>
        </div>
      </div>

      {/* Notification Banner: Pending Friend Requests */}
      <div className="px-4">
        <div className="flex items-center justify-between p-3 rounded-2xl bg-[#1a1b20] shadow-sm border border-[#343439]/40">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-9 h-9 rounded-full bg-[#7701d0]/60 flex items-center justify-center text-[#dcb8ff] flex-shrink-0">
              <span className="material-symbols-outlined text-[19px]">group_add</span>
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#62f9ee] shadow-[0_0_6px_rgba(98,249,238,0.8)]"></span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-label-md text-xs text-white font-semibold truncate">
                2 Yeni Arkadaşlık İsteği
              </p>
              <p className="font-body-sm text-[11px] text-[#bacac7] truncate">
                Cemre G. ve 1 diğer kişi seninle izlemek istiyor
              </p>
            </div>
          </div>
          <button
            onClick={() => onShowToast('Cemre G. arkadaş olarak eklendi!')}
            className="h-8 px-3 rounded-full bg-[#292a2e] hover:bg-[#343439] text-[#62f9ee] font-label-sm text-xs font-bold flex items-center gap-1 flex-shrink-0 transition-colors"
          >
            <span>Gör</span>
            <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
          </button>
        </div>
      </div>

      {/* Live Watch Parties / Şu An Canlı İzlendi (Horizontal Carousel) */}
      <div className="flex flex-col">
        <div className="px-4 flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ffb4ab] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#ffb4ab]"></span>
            </span>
            <h2 className="font-headline-sm text-sm font-bold text-white">Şu An Canlı İzlendi</h2>
          </div>
          <span className="font-label-sm text-xs text-[#62f9ee] font-semibold">2 Oda Aktif</span>
        </div>

        {/* Scrollable Cards */}
        <div className="flex gap-3 overflow-x-auto px-4 pb-2 no-scrollbar">
          {/* Card 1: Cosmos Laundromat */}
          <div className="flex-shrink-0 w-[260px] rounded-2xl bg-[#1a1b20] overflow-hidden shadow-lg flex flex-col border border-[#343439]/40">
            <div className="relative h-28 w-full bg-[#343439]">
              <img
                className="w-full h-full object-cover"
                alt="Cosmos Laundromat (4K)"
                src="https://i.ytimg.com/vi/Y-rmzh0PI3c/maxresdefault.jpg"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1a1b20] via-[#1a1b20]/30 to-transparent"></div>
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#ffb4ab]/80 backdrop-blur-md text-[#0d0e12] font-label-sm text-[10px] font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0d0e12] animate-pulse"></span>
                CANLI SYNC
              </span>
              <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#0d0e12]/80 backdrop-blur-md text-white font-timecode text-[10px]">
                00:05:20
              </span>
              {/* Participant avatars stacked */}
              <div className="absolute bottom-2 left-2 flex items-center -space-x-1.5">
                <img
                  alt="Avatar 1"
                  className="w-6 h-6 rounded-full object-cover ring-1 ring-[#1a1b20]"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuCgEwZXOJWVs4BiATc3rH6t1Eo1eyijHRhyjIaKKkDguYXpkNW23aWHZIET9H2oJEqQCSiAwD9h7o03oVLOpPtQr-6yxbngH022Ki59C2EUyS7yoPfQ2EHEW10OxBC7L9t8QACK9LPgGJy63K2EA1P5YWZPKm8DnuD_0c_a-jvutCzjDcBFYgAwQbv6Ec2uNbg6jfoKvvbfP0TLPC0NpDrL6UDUAza8Tjyk6Rsv6YLnrandhSPznjlWNA"
                />
                <img
                  alt="Avatar 2"
                  className="w-6 h-6 rounded-full object-cover ring-1 ring-[#1a1b20]"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuAkDWHIU-SfM4zR206zyFq-LLAa9NAcoIKr8FLpA5lilmRVZSToQXFgLQ4t0_Rv08dFswmJEMfWi2yGcb47qqYTF6LkvRn3eM2NVKjsXhzWxCywUum7_QcLqyUhDIpQqNbyNI8ofFjskPGgpBfI3Ud5tdwZkTO3-e1lEZpe25K3gZLGEYFh35Q6S9CHJsBYdW6zvyoxJIGeYG95GRph66sEYcFXsIYB-bOo51bs4K5FYYPCvbtXnH0u3w"
                />
                <div className="w-6 h-6 rounded-full bg-[#7701d0] text-[#dcb8ff] text-[9px] font-bold flex items-center justify-center ring-1 ring-[#1a1b20]">
                  +2
                </div>
              </div>
            </div>
            <div className="p-3 flex flex-col flex-1 justify-between gap-2">
              <div>
                <h3 className="font-headline-sm text-sm font-bold text-white truncate">
                  Cosmos Laundromat (4K)
                </h3>
                <p className="font-body-sm text-[11px] text-[#bacac7] truncate">
                  Zeynep M. • Açık Bilim Kurgu Animasyon
                </p>
              </div>
              <button
                onClick={() => onJoinRoom('cosmos-laundromat')}
                className="w-full h-8 rounded-full bg-gradient-to-r from-[#3cdcd1] to-[#62f9ee] text-[#00201e] font-label-sm text-xs font-bold flex items-center justify-center gap-1 shadow-[0_0_10px_rgba(98,249,238,0.25)] active:scale-95 transition-transform cursor-pointer hover:brightness-105"
              >
                <span className="material-symbols-outlined text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  play_arrow
                </span>
                <span>Odaya Katıl</span>
              </button>
            </div>
          </div>

          {/* Card 2: Agent 327 */}
          <div className="flex-shrink-0 w-[260px] rounded-2xl bg-[#1a1b20] overflow-hidden shadow-lg flex flex-col border border-[#343439]/40">
            <div className="relative h-28 w-full bg-[#343439]">
              <img
                className="w-full h-full object-cover"
                alt="Agent 327: Operation Barbershop"
                src="https://i.ytimg.com/vi/mN0zPOpADL4/maxresdefault.jpg"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1a1b20] via-[#1a1b20]/30 to-transparent"></div>
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#7701d0]/90 backdrop-blur-md text-[#dcb8ff] font-label-sm text-[10px] font-bold flex items-center gap-1">
                <span className="material-symbols-outlined text-[12px]">headphones</span>
                SES AÇIK
              </span>
              <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#0d0e12]/80 backdrop-blur-md text-white font-timecode text-[10px]">
                03:50
              </span>
              <div className="absolute bottom-2 left-2 flex items-center -space-x-1.5">
                <img
                  alt="Mert"
                  className="w-6 h-6 rounded-full object-cover ring-1 ring-[#1a1b20]"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuADUoqJ96Lrw-HqP1oc3E8xPaupA1Kt8pjUnvf2Dy2g-PkMNujh1kRDC_WlnVd2t6606KSUNm_vRYRS9CEVxghaofKulFxpK5ykfGRTy3o1w6q3o6kJDKJicZjdyc1WcGh1UV_ERsgGffqVAqPvZq703iyJaAEsY0yqb2yfu6wl2jYF2XawyD9DVgyuIaNVTZsIMAMgd9_dlmj8Du5rgUMPCD91ypPgPENbEmOX_FKKsBdWXsvH0XiVQQ"
                />
                <div className="w-6 h-6 rounded-full bg-[#292a2e] text-[#62f9ee] text-[9px] font-bold flex items-center justify-center ring-1 ring-[#1a1b20]">
                  Tek
                </div>
              </div>
            </div>
            <div className="p-3 flex flex-col flex-1 justify-between gap-2">
              <div>
                <h3 className="font-headline-sm text-sm font-bold text-white truncate">
                  Agent 327: Operation Barbershop
                </h3>
                <p className="font-body-sm text-[11px] text-[#bacac7] truncate">
                  Mert B. • Bireysel Gece Seansı
                </p>
              </div>
              <button
                onClick={() => onJoinRoom('agent-327-open')}
                className="w-full h-8 rounded-full bg-[#292a2e] hover:bg-[#343439] text-[#dcb8ff] font-label-sm text-xs font-bold flex items-center justify-center gap-1 active:scale-95 transition-transform cursor-pointer"
              >
                <span className="material-symbols-outlined text-[15px]">person_add</span>
                <span>İsteğe Katıl</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Segmented Navigation Tabs */}
      <div className="px-4">
        <div className="flex items-center bg-[#0d0e12] p-1 rounded-full border border-[#343439]/40">
          <button
            onClick={() => setProfileTab('friends')}
            className={`flex-1 py-2 rounded-full font-label-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              profileTab === 'friends'
                ? 'bg-[#292a2e] text-white shadow-sm'
                : 'text-[#bacac7] hover:text-white'
            }`}
          >
            <span>Arkadaşlar</span>
            <span className="px-1.5 py-0.2 rounded-full bg-[#62f9ee] text-[#003734] text-[10px] font-bold">
              8
            </span>
          </button>
          <button
            onClick={() => setProfileTab('history')}
            className={`flex-1 py-2 rounded-full font-label-md text-xs font-medium flex items-center justify-center gap-1 transition-all ${
              profileTab === 'history'
                ? 'bg-[#292a2e] text-white shadow-sm'
                : 'text-[#bacac7] hover:text-white'
            }`}
          >
            <span>Geçmiş</span>
          </button>
          <button
            onClick={() => setProfileTab('lists')}
            className={`flex-1 py-2 rounded-full font-label-md text-xs font-medium flex items-center justify-center gap-1 transition-all ${
              profileTab === 'lists'
                ? 'bg-[#292a2e] text-white shadow-sm'
                : 'text-[#bacac7] hover:text-white'
            }`}
          >
            <span>Listeler</span>
          </button>
        </div>
      </div>

      {/* Search & Friends Filter Strip */}
      <div className="px-4 flex flex-col gap-2">
        <div className="relative flex items-center">
          <span className="material-symbols-outlined absolute left-3.5 text-[#bacac7] text-[18px]">
            search
          </span>
          <input
            className="w-full h-10 pl-10 pr-9 rounded-full bg-[#1a1b20] text-white font-body-md text-xs placeholder:text-[#859491] focus:outline-none focus:ring-1 focus:ring-[#62f9ee] transition-all border border-[#343439]/40"
            placeholder="Arkadaşlarında veya odalarda ara..."
            type="text"
            value={searchFriend}
            onChange={(e) => setSearchFriend(e.target.value)}
          />
          <button
            aria-label="Filtrele"
            className="absolute right-3 text-[#bacac7] hover:text-white transition-colors"
          >
            <span className="material-symbols-outlined text-[17px]">tune</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          <button
            onClick={() => setFriendFilter('all')}
            className={`px-3 py-1.5 rounded-full font-label-sm text-xs font-bold flex-shrink-0 flex items-center gap-1 transition-all ${
              friendFilter === 'all'
                ? 'bg-[#62f9ee]/20 text-[#62f9ee] border border-[#62f9ee]/30'
                : 'bg-[#1f1f24] text-[#bacac7] hover:text-white'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#62f9ee]"></span>
            Tümü (124)
          </button>
          <button
            onClick={() => setFriendFilter('online')}
            className={`px-3 py-1.5 rounded-full font-label-sm text-xs font-semibold flex-shrink-0 flex items-center gap-1 transition-all ${
              friendFilter === 'online'
                ? 'bg-[#62f9ee]/20 text-[#62f9ee] border border-[#62f9ee]/30'
                : 'bg-[#1f1f24] text-[#bacac7] hover:text-white'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#62f9ee] shadow-[0_0_6px_rgba(98,249,238,0.8)]"></span>
            Çevrim İçi (8)
          </button>
          <button
            onClick={() => onShowToast('Ortak film izleme geçmişi filtrelendi')}
            className="px-3 py-1.5 rounded-full bg-[#1f1f24] text-[#bacac7] hover:text-white font-label-sm text-xs font-semibold flex-shrink-0"
          >
            Birlikte İzlediklerim
          </button>
          <button
            onClick={() => onShowToast('Ortak sinema kulüpleri listelendi')}
            className="px-3 py-1.5 rounded-full bg-[#1f1f24] text-[#bacac7] hover:text-white font-label-sm text-xs font-semibold flex-shrink-0"
          >
            Ortak Gruplar
          </button>
        </div>
      </div>

      {/* Friends List Stack */}
      <div className="px-4 flex flex-col gap-2.5">
        {filteredFriends.map((friend) => (
          <div
            key={friend.id}
            className="p-3 rounded-2xl bg-[#1a1b20] flex items-center justify-between gap-3 shadow-md hover:bg-[#1f1f24] transition-colors border border-[#343439]/30"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="relative flex-shrink-0">
                <div className="w-12 h-12 rounded-full overflow-hidden ring-1 ring-[#343439]">
                  <img
                    alt={friend.name}
                    className="w-full h-full object-cover"
                    src={friend.avatar}
                  />
                </div>
                <span
                  className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-[#1a1b20] ${
                    friend.status === 'online'
                      ? 'bg-[#62f9ee] shadow-[0_0_8px_rgba(98,249,238,0.9)]'
                      : friend.status === 'idle'
                      ? 'bg-[#fce363] shadow-[0_0_6px_rgba(252,227,99,0.8)]'
                      : friend.status === 'watching'
                      ? 'bg-[#62f9ee] shadow-[0_0_8px_rgba(98,249,238,0.9)]'
                      : 'bg-[#343439]'
                  }`}
                ></span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h4 className="font-headline-sm text-sm font-bold text-white truncate">
                    {friend.name}
                  </h4>
                  {friend.loyaltyBadge && (
                    <span
                      className="material-symbols-outlined text-[14px] text-[#62f9ee]"
                      title="Birlikte 12 Film İzlediniz"
                    >
                      loyalty
                    </span>
                  )}
                  {friend.watchSyncType && (
                    <span className="px-1.5 py-0.2 rounded bg-red-500/20 text-[#ffb4ab] font-label-sm text-[9px] font-bold">
                      {friend.watchSyncType}
                    </span>
                  )}
                </div>
                <p className="font-body-sm text-xs text-[#bacac7] flex items-center gap-1 truncate mt-0.5">
                  <span
                    className={
                      friend.status === 'online'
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
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {friend.id === 'selin' && (
                <>
                  <button
                    onClick={() => onShowToast('Selin D. izleme partisine davet edildi! 🎬')}
                    className="h-8 px-3 rounded-full bg-[#7701d0]/30 hover:bg-[#7701d0]/50 text-[#dcb8ff] font-label-sm text-xs font-bold flex items-center gap-1 transition-colors active:scale-95"
                    title="Partiye Davet Et"
                  >
                    <span className="material-symbols-outlined text-[15px]">movie_filter</span>
                    <span>Davet</span>
                  </button>
                  <button
                    onClick={() => onShowToast('Selin D. ile özel sohbet açıldı')}
                    className="w-8 h-8 rounded-full bg-[#292a2e] flex items-center justify-center text-[#e3e2e8] hover:text-white transition-colors active:scale-95"
                  >
                    <span className="material-symbols-outlined text-[16px]">chat_bubble</span>
                  </button>
                </>
              )}

              {friend.id === 'kaan' && (
                <button
                  onClick={() => onShowToast('Kaan V. odaya davet edildi! 📩')}
                  className="h-8 px-3 rounded-full bg-[#292a2e] hover:bg-[#343439] text-white font-label-sm text-xs font-semibold flex items-center gap-1 transition-colors active:scale-95"
                >
                  <span className="material-symbols-outlined text-[15px]">send</span>
                  <span>Davet Et</span>
                </button>
              )}

              {friend.id === 'ayse' && (
                <button
                  onClick={() => onJoinRoom('bbb-live')}
                  className="h-8 px-3 rounded-full bg-gradient-to-r from-[#3cdcd1] to-[#62f9ee] text-[#00201e] font-label-sm text-xs font-bold flex items-center gap-1 shadow-sm active:scale-95 transition-transform"
                >
                  <span className="material-symbols-outlined text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                    play_arrow
                  </span>
                  <span>Katıl</span>
                </button>
              )}

              {friend.id === 'can' && (
                <button
                  onClick={() => onShowToast('Can P. profili inceleniyor')}
                  className="h-8 px-3 rounded-full bg-[#292a2e] hover:bg-[#343439] text-[#bacac7] font-label-sm text-xs font-medium flex items-center gap-1 transition-colors"
                >
                  <span>Profil</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Micro Interaction Toast / Party Fast Access Pill */}
      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-sm pointer-events-none">
        <div className="bg-[#292a2e]/95 backdrop-blur-xl p-2 rounded-full shadow-[0_8px_30px_rgba(0,0,0,0.7)] border border-[#343439] flex items-center justify-between pointer-events-auto">
          <div className="flex items-center gap-2 pl-2 min-w-0">
            <div className="w-7 h-7 rounded-full bg-[#62f9ee] text-[#003734] flex items-center justify-center font-bold text-xs">
              <span className="material-symbols-outlined text-[17px]">bolt</span>
            </div>
            <span className="font-label-sm text-xs text-white truncate">
              Arkadaşlarınla senkronize olmaya hazır mısın?
            </span>
          </div>
          <button
            onClick={onOpenCreateModal}
            className="h-8 px-3.5 rounded-full bg-[#62f9ee] text-[#003734] font-label-sm text-xs font-bold flex-shrink-0 shadow-sm active:scale-95 transition-transform hover:brightness-105 cursor-pointer"
          >
            Oda Aç
          </button>
        </div>
      </div>
    </div>
  );
};
