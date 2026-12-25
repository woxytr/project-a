/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { CreateRoomConfig, ScreenView, TabType } from './types';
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
import { attachGlobalButtonSfx, playSfx } from './lib/soundEffects';

function clearInviteQueryParams() {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (url.searchParams.has('room') || url.searchParams.has('pin')) {
    url.searchParams.delete('room');
    url.searchParams.delete('pin');
    const nextUrl = `${url.pathname}${url.searchParams.toString() ? `?${url.searchParams.toString()}` : ''}${url.hash}`;
    window.history.replaceState({}, '', nextUrl);
  }
}

export default function App() {
  const { createRoomInFirestore, liveRooms, featuredHeroRoom, deletedRoomIds } = useFirebase();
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
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    return attachGlobalButtonSfx();
  }, []);

  // Match ?pin= invite code against active rooms
  useEffect(() => {
    if (!pendingInvitePin) return;
    const allRooms = [featuredHeroRoom, ...liveRooms].filter(
      (r) => !deletedRoomIds.includes(r.id)
    );
    const matched = allRooms.find((r) => r.pin?.toUpperCase() === pendingInvitePin);
    if (matched) {
      setCurrentScreen({ type: 'live-room', roomId: matched.id });
      setPendingInvitePin(null);
      return;
    }

    // Wait briefly for Firestore rooms snapshot before reporting invalid PIN
    const fallbackTimer = window.setTimeout(() => {
      showToast(`"${pendingInvitePin}" davet koduyla eşleşen aktif oda bulunamadı.`);
      setPendingInvitePin(null);
      clearInviteQueryParams();
    }, 2500);

    return () => window.clearTimeout(fallbackTimer);
  }, [pendingInvitePin, liveRooms, featuredHeroRoom, deletedRoomIds, showToast]);

  // Clear ?room= and ?pin= query params when returning to tab screens
  useEffect(() => {
    if (currentScreen.type === 'tabs' && !pendingInvitePin) {
      clearInviteQueryParams();
    }
  }, [currentScreen, pendingInvitePin]);

  const handleNavigate = (screen: ScreenView) => {
    if (screen.type === 'tabs') {
      clearInviteQueryParams();
    }
    setCurrentScreen(screen);
  };

  const handleSelectTab = (tab: TabType) => {
    if (currentScreen.type === 'tabs' && currentScreen.tab !== tab) {
      playSfx('tab');
    }
    clearInviteQueryParams();
    setCurrentScreen({ type: 'tabs', tab });
  };

  const handleJoinRoom = (roomId: string, initialSeekSec?: number) => {
    playSfx('join');
    setCurrentScreen({ type: 'live-room', roomId, initialSeekSec });
  };

  const handleOpenSessionDetails = (sessionId: string) => {
    setCurrentScreen({ type: 'session-details', sessionId });
  };

  const handleStartPartyFromModal = async (roomConfig: CreateRoomConfig) => {
    const partyTitle = roomConfig.title || 'Watch Party Odası';
    const roomId = await createRoomInFirestore({
      title: partyTitle,
      subtitle: `${roomConfig.platform || 'YouTube / Vimeo / Dailymotion Embed'} • Senkron Yayın`,
      tag: roomConfig.platform || 'YouTube Embed',
      category: roomConfig.category || 'Animasyon',
      coverImage: roomConfig.coverImage,
      isPrivate: roomConfig.isPrivate,
      isVoiceEnabled: roomConfig.isVoiceEnabled,
      isHostOnlyControl: roomConfig.isHostOnlyControl,
      pin: roomConfig.pin || '7X9A24',
      mediaUrl: roomConfig.mediaUrl
    });
    playSfx('success');
    showToast(`"${partyTitle}" odası oluşturuldu ve video senkronize edildi! 🚀`);
    setCurrentScreen({ type: 'live-room', roomId });
  };

  return (
    <div className="min-h-screen bg-[#121317] text-[#e3e2e8] flex flex-col relative overflow-x-hidden">
      {/* Top Header */}
      <Header
        currentScreen={currentScreen}
        onNavigate={handleNavigate}
        onShowToast={showToast}
      />

      {/* Main Content Viewport */}
      <main className="flex-1 flex flex-col w-full relative">
        {currentScreen.type === 'tabs' && (
          <>
            {currentScreen.tab === 'ana-sayfa' && (
              <div className="pt-[calc(4rem+env(safe-area-inset-top))]">
                <HomeScreen
                  onJoinRoom={(id) => handleJoinRoom(id)}
                  onOpenCreateModal={() => setIsCreateModalOpen(true)}
                  onViewAllRooms={() => handleSelectTab('odalarim')}
                  onShowToast={showToast}
                />
              </div>
            )}

            {currentScreen.tab === 'ara' && (
              <div className="pt-[calc(4rem+env(safe-area-inset-top))]">
                <SearchScreen
                  onJoinRoom={(id) => handleJoinRoom(id)}
                  onOpenCreateModal={() => setIsCreateModalOpen(true)}
                  onShowToast={showToast}
                />
              </div>
            )}

            {currentScreen.tab === 'odalarim' && (
              <div className="pt-[calc(4rem+env(safe-area-inset-top))]">
                <MyRoomsScreen
                  onOpenLiveRoom={(id) => handleJoinRoom(id)}
                  onOpenSessionDetails={handleOpenSessionDetails}
                  onOpenCreateModal={() => setIsCreateModalOpen(true)}
                  onShowToast={showToast}
                />
              </div>
            )}

            {currentScreen.tab === 'profil' && (
              <div className="pt-[calc(4rem+env(safe-area-inset-top))]">
                <ProfileScreen
                  onOpenCreateModal={() => setIsCreateModalOpen(true)}
                  onJoinRoom={(id) => handleJoinRoom(id)}
                  onOpenSessionDetails={handleOpenSessionDetails}
                  onShowToast={showToast}
                />
              </div>
            )}
          </>
        )}

        {currentScreen.type === 'live-room' && (
          <LiveRoomScreen
            roomId={currentScreen.roomId}
            initialSeekSec={currentScreen.initialSeekSec}
            onBack={() => handleSelectTab('ana-sayfa')}
            onOpenSessionArchive={handleOpenSessionDetails}
            onShowToast={showToast}
          />
        )}

        {currentScreen.type === 'session-details' && (
          <SessionDetailsScreen
            sessionId={currentScreen.sessionId}
            onClose={() => handleSelectTab('odalarim')}
            onRestartSession={(roomId, seekSec) => handleJoinRoom(roomId, seekSec)}
            onShowToast={showToast}
          />
        )}
      </main>

      {/* Bottom Navigation on Tab Views */}
      {currentScreen.type === 'tabs' && (
        <BottomNav currentTab={currentScreen.tab} onSelectTab={handleSelectTab} />
      )}

      {/* Create Room Modal */}
      <CreateRoomModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onStartParty={handleStartPartyFromModal}
        onShowToast={showToast}
      />

      {/* Auth Modal (Sign In / Sign Up / Password Reset) */}
      <AuthModal onShowToast={showToast} />

      {/* Global Floating Pill Toast Notification */}
      {toastMessage && (
        <div className="fixed top-[calc(5rem+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-[110] pointer-events-none transition-opacity duration-200 max-w-[92vw]">
          <div className="bg-[#1f1f24]/95 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-[0_8px_24px_rgba(0,0,0,0.8)] border border-[#62f9ee]/40 flex items-center gap-2 backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-[#62f9ee] shrink-0"></span>
            <span className="truncate">{toastMessage}</span>
          </div>
        </div>
      )}
    </div>
  );
}
