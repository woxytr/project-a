import React, { useEffect, useState } from 'react';
import { ScreenView } from '../types';
import { useFirebase } from '../context/FirebaseContext';
import { Avatar } from './Avatar';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  currentScreen: ScreenView;
  onNavigate: (screen: ScreenView) => void;
  onShowToast?: (message: string) => void;
}

const WatchWithLogoMark: React.FC<{ size?: 'sm' | 'md'; onClick?: () => void }> = ({
  size = 'md',
  onClick
}) => {
  const dim = size === 'sm' ? 'w-7 h-7 rounded-lg' : 'w-8 h-8 rounded-xl';
  const iconDim = size === 'sm' ? 'w-4 h-4' : 'w-[18px] h-[18px]';
  return (
    <div
      onClick={onClick}
      className={`${dim} bg-gradient-to-tr from-[#62f9ee] via-[#3cdcd1] to-[#7701d0] p-[1.5px] shadow-[0_0_12px_rgba(98,249,238,0.35)] flex-shrink-0 cursor-pointer`}
    >
      <div className="w-full h-full rounded-[inherit] bg-[#121317] flex items-center justify-center">
        <svg viewBox="0 0 24 24" fill="none" className={iconDim} aria-hidden="true">
          <rect
            x="2.5"
            y="4.5"
            width="19"
            height="14"
            rx="3.5"
            stroke="#62f9ee"
            strokeWidth="2"
          />
          <path d="M10 8.5L15.5 11.5L10 14.5V8.5Z" fill="#dcb8ff" />
          <path d="M8.5 21H15.5" stroke="#3cdcd1" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
};

export const Header: React.FC<HeaderProps> = ({ currentScreen, onNavigate, onShowToast }) => {
  const [showNotificationMenu, setShowNotificationMenu] = useState(false);
  const {
    user,
    openAuthModal,
    userProfile,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    acceptFriendRequest
  } = useFirebase();

  useEffect(() => {
    if (!showNotificationMenu) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowNotificationMenu(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showNotificationMenu]);

  // When inside Live Watch Room
  if (currentScreen.type === 'live-room') {
    return (
      <header className="fixed top-0 inset-x-0 z-50 bg-[#121317]/90 backdrop-blur-xl pt-[env(safe-area-inset-top)] shadow-[0_1px_8px_rgba(0,0,0,0.4)]">
        <div className="h-16 px-3 flex items-center justify-between max-w-7xl mx-auto w-full">
          <div className="flex items-center gap-1 min-w-0">
            <button
              aria-label="Geri Dön"
              onClick={() => onNavigate({ type: 'tabs', tab: 'ana-sayfa' })}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#e3e2e8] hover:text-white transition-all active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[24px]">arrow_back_ios_new</span>
            </button>
            <WatchWithLogoMark
              size="sm"
              onClick={() => onNavigate({ type: 'tabs', tab: 'ana-sayfa' })}
            />
            <h1 className="font-headline-sm text-[18px] font-semibold tracking-tight text-[#e3e2e8] line-clamp-1 ml-1.5">
              Canlı İzleme Odası
            </h1>
          </div>
          <div className="flex items-center">
            <button
              aria-label="Profil"
              onClick={() => onNavigate({ type: 'tabs', tab: 'profil' })}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <Avatar
                src={userProfile.avatar}
                name={userProfile.name}
                size="md"
                className="ring-1 ring-[#62f9ee]/40"
              />
            </button>
          </div>
        </div>
      </header>
    );
  }

  // When inside Session Details & Chat Archive
  if (currentScreen.type === 'session-details') {
    return (
      <header className="fixed top-0 w-full z-50 pt-[env(safe-area-inset-top)] bg-[#0d0e12]/85 backdrop-blur-xl shadow-[0_1px_16px_rgba(0,0,0,0.45)]">
        <div className="h-16 px-3 flex items-center justify-between max-w-2xl mx-auto w-full">
          <div className="flex items-center gap-2 min-w-0">
            <button
              aria-label="Kapat veya Geri Git"
              onClick={() => onNavigate({ type: 'tabs', tab: 'odalarim' })}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[#e3e2e8] hover:text-[#3cdcd1] hover:bg-[#343439]/40 transition-all active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[24px]">close</span>
            </button>
            <h1 className="font-headline-sm text-[17px] font-semibold text-[#e3e2e8] truncate tracking-tight">
              Oturum Detayları &amp; Sohbet
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#292a2e]/70 backdrop-blur-md border border-[#dcb8ff]/30">
              <span className="material-symbols-outlined text-[13px] text-[#dcb8ff]">inventory_2</span>
              <span className="font-timecode text-[11px] text-[#dcb8ff] font-semibold uppercase">
                Arşiv
              </span>
            </div>
            <button
              aria-label="Profil"
              onClick={() => onNavigate({ type: 'tabs', tab: 'profil' })}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <Avatar
                src={userProfile.avatar}
                name={userProfile.name}
                size="md"
                className="ring-1 ring-[#62f9ee]/40"
              />
            </button>
          </div>
        </div>
      </header>
    );
  }

  // Default App Header (Ana Sayfa, Odalarım, Profil, Ara)
  return (
    <>
      <header className="fixed top-0 inset-x-0 z-50 bg-[#121317]/85 backdrop-blur-xl pt-[env(safe-area-inset-top)] shadow-[0_1px_8px_rgba(0,0,0,0.4)]">
        <div className="h-16 px-4 flex items-center justify-between max-w-2xl mx-auto w-full">
          <div
            className="flex items-center gap-2.5 cursor-pointer select-none active:scale-95 transition-transform"
            onClick={() => onNavigate({ type: 'tabs', tab: 'ana-sayfa' })}
          >
            <WatchWithLogoMark size="md" />
            <span className="font-headline-sm text-[20px] font-bold tracking-tight text-white">
              WatchWith
            </span>
          </div>
          <div className="flex items-center gap-1">
            <PWAInstallButton
              onInstalled={() => onShowToast?.('WatchWith ana ekrana eklendi!')}
            />
            <button
              aria-label="Bildirimler"
              onClick={() => setShowNotificationMenu((prev) => !prev)}
              className="relative min-w-[44px] min-h-[44px] flex items-center justify-center text-[#bacac7] hover:text-white transition-all active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[24px]">notifications</span>
              {unreadNotificationCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#62f9ee] text-[#003734] text-[10px] font-bold flex items-center justify-center shadow-[0_0_8px_rgba(98,249,238,0.8)]">
                  {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                </span>
              )}
            </button>
            {!user ? (
              <button
                onClick={() => openAuthModal('signin')}
                className="min-h-[40px] px-3.5 rounded-full bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] text-[#003734] font-label-md text-xs font-bold transition-all flex items-center gap-1 active:scale-95 shadow-[0_0_12px_rgba(98,249,238,0.3)] hover:brightness-105 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">login</span>
                <span>Giriş Yap</span>
              </button>
            ) : (
              <button
                aria-label="Profil"
                onClick={() => onNavigate({ type: 'tabs', tab: 'profil' })}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center active:scale-95 transition-transform relative cursor-pointer"
              >
                <Avatar
                  src={userProfile.avatar}
                  name={userProfile.name}
                  size="md"
                  className="ring-1 ring-[#62f9ee]/40"
                />
                <span className="absolute bottom-1.5 right-1.5 w-2 h-2 rounded-full bg-[#62f9ee]"></span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Notifications Dropdown Modal */}
      {showNotificationMenu && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-20 px-4"
          onClick={() => setShowNotificationMenu(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#1f1f24] border border-[#343439] p-4 shadow-2xl flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#343439]">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#62f9ee] text-[20px]">
                  notifications
                </span>
                <span className="font-headline-sm text-sm font-bold text-white">
                  Bildirimler &amp; İstekler
                </span>
                {unreadNotificationCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#62f9ee]/20 text-[#62f9ee] text-[10px] font-bold">
                    {unreadNotificationCount}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {unreadNotificationCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      markAllNotificationsRead();
                      onShowToast?.('Tüm bildirimler okundu olarak işaretlendi.');
                    }}
                    className="px-2 py-1 rounded-lg bg-[#292a2e] hover:bg-[#343439] text-[#62f9ee] text-[10px] font-semibold cursor-pointer"
                  >
                    Tümünü Oku
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Kapat"
                  onClick={() => setShowNotificationMenu(false)}
                  className="min-w-[40px] min-h-[40px] rounded-full bg-[#292a2e] flex items-center justify-center text-[#bacac7] hover:text-white active:scale-95 transition-transform cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 max-h-80 overflow-y-auto no-scrollbar">
              {notifications.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#859491]">
                  Henüz bir bildiriminiz bulunmuyor.
                </div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-3 rounded-xl flex items-center justify-between gap-2 border transition-colors ${
                      notif.read
                        ? 'bg-[#1a1b20]/70 border-[#343439]/30'
                        : 'bg-[#1a1b20] border-[#62f9ee]/30'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {notif.type === 'friend_request' ? (
                        <Avatar
                          src={notif.senderAvatar}
                          name={notif.senderName || notif.title}
                          size="md"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-[#62f9ee]/20 text-[#62f9ee] flex items-center justify-center text-xs font-bold shrink-0">
                          🎬
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-semibold text-white truncate">{notif.title}</p>
                          {!notif.read && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#62f9ee] shrink-0"></span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#bacac7] truncate">{notif.subtitle}</p>
                        <span className="text-[10px] text-[#859491]">{notif.createdAtLabel}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {notif.type === 'friend_request' ? (
                        notif.accepted ? (
                          <span className="px-2 py-1 rounded-full bg-[#292a2e] text-[#62f9ee] text-[10px] font-semibold">
                            Eklendi ✓
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={async () => {
                              await acceptFriendRequest(notif.id);
                              onShowToast?.(`${notif.senderName || notif.title} arkadaş listene eklendi! 🎉`);
                            }}
                            className="px-2.5 py-1 rounded-full bg-[#62f9ee] text-[#003734] text-xs font-bold shadow-sm hover:brightness-105 cursor-pointer"
                          >
                            Kabul Et
                          </button>
                        )
                      ) : notif.roomId ? (
                        <button
                          type="button"
                          onClick={() => {
                            markNotificationRead(notif.id);
                            setShowNotificationMenu(false);
                            onNavigate({ type: 'live-room', roomId: notif.roomId! });
                          }}
                          className="px-2.5 py-1 rounded-full bg-[#292a2e] text-[#62f9ee] hover:bg-[#343439] text-xs font-semibold cursor-pointer"
                        >
                          Gir
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
