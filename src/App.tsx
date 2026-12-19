/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { ScreenView, TabType } from './types';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { HomeScreen } from './components/HomeScreen';
import { LiveRoomScreen } from './components/LiveRoomScreen';
import { SessionDetailsScreen } from './components/SessionDetailsScreen';
import { MyRoomsScreen } from './components/MyRoomsScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { SearchScreen } from './components/SearchScreen';
import { CreateRoomModal } from './components/CreateRoomModal';
import { AuthModal } from './components/AuthModal';
import { useFirebase } from './context/FirebaseContext';

export default function App() {
  const { createRoomInFirestore, liveRooms, featuredHeroRoom, recordRoomVisit } = useFirebase();
  const [currentScreen, setCurrentScreen] = useState<ScreenView>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const invitedRoomId = params.get('room')?.trim();
      if (invitedRoomId) {
        return { type: 'live-room', roomId: invitedRoomId };
      }
    }
    return { type: 'tabs', tab: 'ana-sayfa' };
  });
  const [pendingInvitePin, setPendingInvitePin] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('pin')?.trim().toUpperCase() || null;
    }
    return null;
  });
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => {
      setIsOffline(false);
      showToast('İnternet bağlantısı geri geldi, senkronizasyon devam ediyor.');
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  useEffect(() => {
    if (!pendingInvitePin) return;
    const allRooms = [featuredHeroRoom, ...liveRooms];
    const matched = allRooms.find((r) => r.pin?.toUpperCase() === pendingInvitePin);
    if (matched) {
      setCurrentScreen({ type: 'live-room', roomId: matched.id });
      setPendingInvitePin(null);
    }
  }, [pendingInvitePin, liveRooms, featuredHeroRoom]);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage((curr) => (curr === message ? null : curr));
    }, 2800);
  };

  const handleSelectTab = (tab: TabType) => {
    setCurrentScreen({ type: 'tabs', tab });
  };

  const handleJoinRoom = (roomId: string) => {
    void recordRoomVisit(roomId);
    setCurrentScreen({ type: 'live-room', roomId });
  };

  const handleOpenSessionDetails = (sessionId: string) => {
    setCurrentScreen({ type: 'session-details', sessionId });
  };

  const handleStartPartyFromModal = async (roomConfig: any) => {
    const partyTitle = roomConfig.title || 'Watch Party Odası';
    const roomId = await createRoomInFirestore({
      title: partyTitle,
      subtitle: `${roomConfig.platform || 'YouTube / Vimeo / Dailymotion Embed'} • Senkron Yayın`,
      tag: roomConfig.platform || 'YouTube Embed',
      coverImage: roomConfig.coverImage,
      isPrivate: roomConfig.isPrivate,
      isVoiceEnabled: roomConfig.isVoiceEnabled,
      isHostOnlyControl: roomConfig.isHostOnlyControl,
      pin: roomConfig.pin || '7X9A2',
      mediaUrl: roomConfig.mediaUrl
    });
    showToast(`"${partyTitle}" odası oluşturuldu ve video senkronize edildi! 🚀`);
    void recordRoomVisit(roomId);
    setCurrentScreen({ type: 'live-room', roomId });
  };

  return (
    <div className="min-h-screen bg-[#121317] text-[#e3e2e8] flex flex-col relative overflow-x-hidden">
      {/* Top Header */}
      <Header
        currentScreen={currentScreen}
        onNavigate={setCurrentScreen}
        onOpenNotifications={() => showToast('Şu an yeni bildiriminiz yok.')}
      />

      {/* Offline Network Warning Banner */}
      {isOffline && (
        <div className="fixed top-16 inset-x-0 z-50 bg-amber-500/95 text-[#121317] text-xs font-bold py-1.5 px-4 text-center flex items-center justify-center gap-2 shadow-md">
          <span className="material-symbols-outlined text-[16px]">wifi_off</span>
          <span>İnternet bağlantısı kesildi — canlı senkronizasyon geçici olarak durakladı.</span>
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="flex-1 flex flex-col w-full relative">
        {currentScreen.type === 'tabs' && (
          <>
            {currentScreen.tab === 'ana-sayfa' && (
              <div className="pt-16">
                <HomeScreen
                  onJoinRoom={handleJoinRoom}
                  onOpenCreateModal={() => setIsCreateModalOpen(true)}
                  onViewAllRooms={() => handleSelectTab('odalarim')}
                  onShowToast={showToast}
                />
              </div>
            )}

            {currentScreen.tab === 'ara' && (
              <div className="pt-16">
                <SearchScreen
                  onJoinRoom={handleJoinRoom}
                  onOpenCreateModal={() => setIsCreateModalOpen(true)}
                  onShowToast={showToast}
                />
              </div>
            )}

            {currentScreen.tab === 'odalarim' && (
              <div className="pt-16">
                <MyRoomsScreen
                  onOpenLiveRoom={handleJoinRoom}
                  onOpenSessionDetails={handleOpenSessionDetails}
                  onOpenCreateModal={() => setIsCreateModalOpen(true)}
                  onShowToast={showToast}
                />
              </div>
            )}

            {currentScreen.tab === 'profil' && (
              <div className="pt-16">
                <ProfileScreen
                  onOpenCreateModal={() => setIsCreateModalOpen(true)}
                  onJoinRoom={handleJoinRoom}
                  onShowToast={showToast}
                />
              </div>
            )}
          </>
        )}

        {currentScreen.type === 'live-room' && (
          <LiveRoomScreen
            roomId={currentScreen.roomId}
            onBack={() => setCurrentScreen({ type: 'tabs', tab: 'ana-sayfa' })}
            onOpenSessionArchive={handleOpenSessionDetails}
            onShowToast={showToast}
          />
        )}

        {currentScreen.type === 'session-details' && (
          <SessionDetailsScreen
            sessionId={currentScreen.sessionId}
            onClose={() => setCurrentScreen({ type: 'tabs', tab: 'odalarim' })}
            onRestartSession={handleJoinRoom}
            onShowToast={showToast}
          />
        )}
      </main>

      {/* Bottom Navigation on Tab Views */}
      {currentScreen.type === 'tabs' && (
        <BottomNav
          currentTab={currentScreen.tab}
          onSelectTab={handleSelectTab}
        />
      )}

      {/* Create Room Modal */}
      <CreateRoomModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onStartParty={handleStartPartyFromModal}
        onShowToast={showToast}
      />

      {/* Auth Modal (Sign In / Sign Up with Email/Password & Google) */}
      <AuthModal onShowToast={showToast} />

      {/* Global Floating Pill Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-none transition-all duration-300 transform animate-bounce">
          <div className="bg-[#1f1f24]/95 text-white text-xs font-semibold px-4 py-2 rounded-full shadow-[0_8px_24px_rgba(0,0,0,0.8)] border border-[#62f9ee]/40 flex items-center gap-2 backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-[#62f9ee] animate-ping"></span>
            <span>{toastMessage}</span>
          </div>
        </div>
      )}
    </div>
  );
}
