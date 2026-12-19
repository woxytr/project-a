import React, { useState } from 'react';
import { ScreenView } from '../types';
import { useFirebase } from '../context/FirebaseContext';

interface HeaderProps {
  currentScreen: ScreenView;
  onNavigate: (screen: ScreenView) => void;
  onOpenNotifications?: () => void;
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
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={iconDim}
          aria-hidden="true"
        >
          <rect
            x="2.5"
            y="4.5"
            width="19"
            height="14"
            rx="3.5"
            stroke="#62f9ee"
            strokeWidth="2"
          />
          <path
            d="M10 8.5L15.5 11.5L10 14.5V8.5Z"
            fill="#dcb8ff"
          />
          <path
            d="M8.5 21H15.5"
            stroke="#3cdcd1"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
};

export const Header: React.FC<HeaderProps> = ({ currentScreen, onNavigate, onOpenNotifications }) => {
  const [showNotificationMenu, setShowNotificationMenu] = useState(false);
  const { isGuest, openAuthModal, userProfile } = useFirebase();

  // When inside Live Watch Room
  if (currentScreen.type === 'live-room') {
    return (
      <header className="fixed top-0 inset-x-0 z-50 bg-[#121317]/90 backdrop-blur-xl pt-safe shadow-[0_1px_8px_rgba(0,0,0,0.4)]">
        <div className="h-16 px-3 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              aria-label="Geri Dön"
              onClick={() => onNavigate({ type: 'tabs', tab: 'ana-sayfa' })}
              className="w-11 h-11 flex items-center justify-center text-[#e3e2e8] hover:text-white transition-colors active:scale-90"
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
              className="w-11 h-11 flex items-center justify-center active:scale-95"
            >
              <img
                alt="Profile"
                className="w-8 h-8 rounded-full object-cover ring-1 ring-[#62f9ee]/40"
                src={userProfile.avatar}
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
      <header className="fixed top-0 w-full z-50 pt-safe bg-[#0d0e12]/85 backdrop-blur-xl shadow-[0_1px_16px_rgba(0,0,0,0.45)]">
        <div className="h-16 px-3 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <button
              aria-label="Kapat veya Geri Git"
              onClick={() => onNavigate({ type: 'tabs', tab: 'odalarim' })}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[#e3e2e8] hover:text-[#3cdcd1] hover:bg-[#343439]/40 transition-colors active:scale-90"
            >
              <span className="material-symbols-outlined text-[24px]">close</span>
            </button>
            <h1 className="font-headline-sm text-[17px] font-semibold text-[#e3e2e8] truncate tracking-tight">
              Oturum Detayları &amp; Sohbet
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#292a2e]/60 backdrop-blur-md shadow-[0_0_12px_rgba(60,220,209,0.15)]">
              <span className="w-2 h-2 rounded-full bg-[#3cdcd1] animate-pulse shadow-[0_0_6px_#3cdcd1]"></span>
              <span className="font-timecode text-[11px] text-[#3cdcd1] font-medium uppercase">Canlı</span>
            </div>
            <button
              onClick={() => onNavigate({ type: 'tabs', tab: 'profil' })}
              className="w-8 h-8 rounded-full bg-white flex items-center justify-center flex-shrink-0 shadow-[0_0_10px_rgba(255,255,255,0.2)] active:scale-95"
            >
              <span className="material-symbols-outlined text-[#003734] text-[18px]">person</span>
            </button>
          </div>
        </div>
      </header>
    );
  }

  // Default App Header (Ana Sayfa, Odalarım, Profil, Ara)
  return (
    <>
      <header className="fixed top-0 inset-x-0 z-50 bg-[#121317]/85 backdrop-blur-xl pt-safe shadow-[0_1px_8px_rgba(0,0,0,0.4)]">
        <div className="h-16 px-4 flex items-center justify-between max-w-5xl mx-auto w-full">
          <div
            className="flex items-center gap-2.5 cursor-pointer select-none"
            onClick={() => onNavigate({ type: 'tabs', tab: 'ana-sayfa' })}
          >
            <WatchWithLogoMark size="md" />
            <span className="font-headline-sm text-[20px] font-bold tracking-tight text-white">
              WatchWith
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              aria-label="Bildirimler"
              onClick={() => {
                if (onOpenNotifications) onOpenNotifications();
                else setShowNotificationMenu(!showNotificationMenu);
              }}
              className="relative w-11 h-11 flex items-center justify-center text-[#bacac7] hover:text-white transition-colors active:scale-95"
            >
              <span className="material-symbols-outlined text-[24px]">notifications</span>
              <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#62f9ee] shadow-[0_0_8px_rgba(98,249,238,0.9)] animate-pulse"></span>
            </button>
            {isGuest ? (
              <button
                onClick={() => openAuthModal('signin')}
                className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] text-[#003734] font-label-md text-xs font-bold transition-all flex items-center gap-1 active:scale-95 shadow-[0_0_12px_rgba(98,249,238,0.3)] hover:brightness-105 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">login</span>
                <span>Giriş Yap</span>
              </button>
            ) : (
              <button
                aria-label="Profil"
                onClick={() => onNavigate({ type: 'tabs', tab: 'profil' })}
                className="w-11 h-11 flex items-center justify-center active:scale-95 relative"
              >
                <img
                  alt="Profile"
                  className="w-8 h-8 rounded-full object-cover ring-1 ring-[#62f9ee]/40"
                  src={userProfile.avatar}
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
                <span className="material-symbols-outlined text-[#62f9ee] text-[20px]">notifications</span>
                <span className="font-headline-sm text-sm font-bold text-white">Bildirimler &amp; İstekler</span>
              </div>
              <button
                onClick={() => setShowNotificationMenu(false)}
                className="w-7 h-7 rounded-full bg-[#292a2e] flex items-center justify-center text-[#bacac7] hover:text-white"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
            
            <div className="flex flex-col gap-2.5">
              <div className="p-3 rounded-xl bg-[#1a1b20] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#7701d0]/50 text-[#dcb8ff] flex items-center justify-center text-xs font-bold shrink-0">
                    CG
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">Cemre G.</p>
                    <p className="text-[11px] text-[#bacac7] truncate">Seninle izlemek istiyor</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => setShowNotificationMenu(false)}
                    className="px-2.5 py-1 rounded-full bg-[#62f9ee] text-[#003734] text-xs font-bold shadow-sm"
                  >
                    Kabul Et
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#1a1b20] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#62f9ee]/20 text-[#62f9ee] flex items-center justify-center text-xs font-bold shrink-0">
                    🎬
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">Big Buck Bunny (4K) Başlıyor!</p>
                    <p className="text-[11px] text-[#bacac7] truncate">Canlı YouTube odasına 16 kişi katıldı</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowNotificationMenu(false);
                    onNavigate({ type: 'live-room', roomId: 'bbb-live' });
                  }}
                  className="px-2.5 py-1 rounded-full bg-[#292a2e] text-[#62f9ee] hover:bg-[#343439] text-xs font-semibold"
                >
                  Gir
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
