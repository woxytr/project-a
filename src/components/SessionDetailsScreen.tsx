import React, { useState } from 'react';
import { OPEN_SESSION_ARCHIVE } from '../data/mockData';
import { useFirebase } from '../context/FirebaseContext';
import {
  copyTextToClipboard,
  formatSeconds,
  parseTimecodeToSeconds
} from '../lib/youtube';
import { Avatar } from './Avatar';

interface SessionDetailsScreenProps {
  sessionId?: string;
  onClose: () => void;
  onRestartSession: (roomId: string, initialSeekSec?: number) => void;
  onShowToast: (message: string) => void;
}

export const SessionDetailsScreen: React.FC<SessionDetailsScreenProps> = ({
  sessionId,
  onClose,
  onRestartSession,
  onShowToast
}) => {
  const { sessionArchives } = useFirebase();
  const archive =
    sessionArchives.find((s) => s.id === sessionId) ||
    sessionArchives[0] ||
    OPEN_SESSION_ARCHIVE;

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'emoji' | 'pinned'>('all');
  const [previewScene, setPreviewScene] = useState<string | null>(null);

  const targetRoomId = archive.roomId || 'tears-of-steel';
  const totalDurationSec = Math.max(60, (archive.stats.durationMinutes || 10) * 60);
  const peakSec = parseTimecodeToSeconds(archive.stats.peakTimecode);
  const heatmapLabels = [
    formatSeconds(0),
    formatSeconds(Math.round(totalDurationSec * 0.25)),
    archive.stats.peakTimecode || formatSeconds(Math.round(totalDurationSec * 0.5)),
    formatSeconds(Math.round(totalDurationSec * 0.75)),
    formatSeconds(totalDurationSec)
  ];

  const filteredMessages = archive.messages.filter((msg) => {
    if (msg.isSystem) {
      // Hide system messages when emoji or pinned filter is active
      if (activeFilter !== 'all') return false;
      if (searchQuery.trim()) {
        return msg.text.toLowerCase().includes(searchQuery.toLowerCase());
      }
      return true;
    }

    if (
      activeFilter === 'emoji' &&
      !msg.text.match(/[\u{1F300}-\u{1FAFF}]/u) &&
      (!msg.reactions || msg.reactions.length === 0)
    ) {
      return false;
    }
    if (activeFilter === 'pinned' && !msg.isPinned && !msg.peakMoment) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        msg.text.toLowerCase().includes(q) ||
        msg.userName.toLowerCase().includes(q) ||
        msg.timecode.includes(q)
      );
    }
    return true;
  });

  const handleDownloadChat = () => {
    const chatLog = archive.messages
      .map((m) => `[${m.timecode}] ${m.userName}: ${m.text}`)
      .join('\n');
    const blob = new Blob(
      [`WatchWith Oturum Arşivi: ${archive.title}\nTarih: ${archive.dateText}\n\n${chatLog}`],
      { type: 'text/plain;charset=utf-8' }
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `watchwith_${archive.title.toLowerCase().replace(/\s+/g, '_')}_chat.txt`;
    link.click();
    URL.revokeObjectURL(url);
    onShowToast('Sohbet dökümü TXT olarak indirildi! 📥');
  };

  const handleShareSummary = async () => {
    const summaryText = `${archive.title} izleme partimiz %${archive.stats.syncScorePercent} senkronla tamamlandı! Süre: ${archive.stats.durationMinutes} dk, Katılımcı: ${archive.stats.participantsCount} kişi.`;
    if (navigator.share) {
      navigator
        .share({
          title: `WatchWith - ${archive.title} Oturum Özeti`,
          text: summaryText,
          url: window.location.href
        })
        .catch(() => {});
    } else {
      await copyTextToClipboard(`WatchWith - ${summaryText}`);
      onShowToast('Oturum özeti panoya kopyalandı! 📋');
    }
  };

  const handleJumpToScene = (timecode: string) => {
    setPreviewScene(timecode);
    onShowToast(`Sahne seçildi: ${timecode} — Oynatıcıda açabilirsiniz.`);
  };

  const handleOpenAtPreviewScene = () => {
    const seekSec = previewScene ? parseTimecodeToSeconds(previewScene) : peakSec;
    onRestartSession(targetRoomId, seekSec);
  };

  return (
    <div className="flex flex-col relative w-full min-h-screen px-4 pt-[calc(4rem+env(safe-area-inset-top))] pb-[calc(2.5rem+env(safe-area-inset-bottom))] bg-[#121317] max-w-2xl mx-auto selection:bg-[#62f9ee] selection:text-[#00716b]">
      <div className="relative w-full rounded-3xl bg-[#1a1b20] shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden border border-[#343439]/50">
        {/* Ambient Backdrop Glows */}
        <div className="absolute -top-24 -left-20 w-64 h-64 bg-[#7701d0]/20 rounded-full blur-[80px] pointer-events-none"></div>
        <div className="absolute top-1/3 -right-20 w-72 h-72 bg-[#62f9ee]/10 rounded-full blur-[90px] pointer-events-none"></div>

        {/* Sheet Grab Handle & Top Bar */}
        <div className="pt-3 px-4 flex flex-col items-center">
          <div className="w-12 h-1.5 rounded-full bg-[#343439]"></div>
          <div className="w-full flex items-center justify-between gap-2 mt-3 pb-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#292a2e] min-w-0">
                <span
                  className="material-symbols-outlined text-[#3cdcd1] text-[15px] shrink-0"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  history
                </span>
                <span className="font-label-sm text-[11px] text-[#e3e2e8] uppercase tracking-wider truncate">
                  {archive.dateText}
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#7701d0]/30 text-[#dcb8ff] font-label-sm text-[10px] font-semibold shrink-0">
                Kayıtlı
              </span>
            </div>
            <button
              aria-label="Pencereyi Kapat"
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] w-10 h-10 shrink-0 rounded-full bg-[#1f1f24] flex items-center justify-center text-[#e3e2e8] hover:text-[#3cdcd1] hover:bg-[#343439] active:scale-95 transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        <div className="px-4 flex flex-col gap-5 mt-2 pb-6">
          {/* Film Banner Card */}
          <div className="relative w-full rounded-2xl bg-[#1f1f24] p-3.5 flex gap-3.5 overflow-hidden shadow-lg border border-[#343439]/40">
            <div className="relative w-20 h-28 flex-shrink-0 rounded-xl overflow-hidden bg-[#343439] shadow-md">
              <img
                alt={archive.title}
                className="w-full h-full object-cover"
                src={archive.coverImage}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
              <div className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/60 backdrop-blur-md">
                <span className="font-timecode text-[9px] text-[#3cdcd1] font-bold">
                  {archive.badgeFormat}
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-between min-w-0 flex-1 py-0.5">
              <div>
                <div className="flex items-center gap-1.5 flex-wrap mb-1">
                  {archive.isHostManaged && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#7701d0] text-[#dcb7ff] font-label-sm text-[10px] font-bold">
                      <span
                        className="material-symbols-outlined text-[12px]"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        crown
                      </span>
                      Sen Yönettin
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#343439] text-[#bacac7] font-label-sm text-[10px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#3cdcd1]"></span>
                    {archive.syncSource}
                  </span>
                </div>
                <h2 className="font-headline-sm text-lg font-bold text-white truncate">
                  {archive.title}
                </h2>
                <p className="font-body-sm text-xs text-[#bacac7] truncate">
                  {archive.directorAndGenre}
                </p>
              </div>

              <div className="flex flex-col gap-1.5 pt-2">
                <div className="flex items-center justify-between">
                  <span className="font-label-sm text-xs text-[#bacac7]">
                    {archive.durationText}
                  </span>
                  <span className="font-timecode text-xs text-[#3cdcd1] font-bold">
                    %{archive.completionPercent}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[#343439] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#7701d0] via-[#3cdcd1] to-[#62f9ee] shadow-[0_0_8px_rgba(60,220,209,0.7)]"
                    style={{ width: `${Math.min(100, Math.max(5, archive.completionPercent))}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          {/* 1. Oturum İstatistikleri Kartı */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between px-0.5 pt-1 pb-0.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[#3cdcd1] text-[20px] flex-shrink-0">
                  equalizer
                </span>
                <h3 className="font-headline-sm text-base text-white tracking-tight whitespace-nowrap">
                  Oturum İstatistikleri
                </h3>
              </div>
              <span className="font-label-sm text-xs text-[#bacac7] flex-shrink-0 ml-2">
                Kusursuz Senkron
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-[#1f1f24] p-3.5 flex flex-col justify-between border border-[#343439]/30">
                <div className="flex items-center justify-between text-[#bacac7]">
                  <span className="font-label-sm text-[11px] uppercase tracking-wide">
                    Birlikte Süre
                  </span>
                  <div className="w-7 h-7 rounded-full bg-[#292a2e] flex items-center justify-center text-[#3cdcd1]">
                    <span className="material-symbols-outlined text-[16px]">schedule</span>
                  </div>
                </div>
                <div className="mt-2">
                  <div className="font-display-hero text-2xl text-white font-bold tracking-tight">
                    {archive.stats.durationMinutes}{' '}
                    <span className="font-headline-sm text-sm text-[#3cdcd1]">dk</span>
                  </div>
                  <p className="font-body-sm text-[11px] text-[#bacac7] mt-0.5">
                    Kesintisiz ortak izleme
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-[#1f1f24] p-3.5 flex flex-col justify-between border border-[#343439]/30">
                <div className="flex items-center justify-between text-[#bacac7]">
                  <span className="font-label-sm text-[11px] uppercase tracking-wide">
                    Katılımcı
                  </span>
                  <div className="w-7 h-7 rounded-full bg-[#292a2e] flex items-center justify-center text-[#dcb8ff]">
                    <span className="material-symbols-outlined text-[16px]">group</span>
                  </div>
                </div>
                <div className="mt-2">
                  <div className="font-display-hero text-2xl text-white font-bold tracking-tight">
                    {archive.stats.participantsCount}{' '}
                    <span className="font-headline-sm text-sm text-[#dcb8ff]">Kişi</span>
                  </div>
                  <div className="flex items-center -space-x-1.5 mt-1.5">
                    {archive.stats.participantAvatars.map((av, idx) => (
                      <div
                        key={idx}
                        className={`w-5 h-5 rounded-full ${av.bg} ${av.text} text-[10px] font-bold flex items-center justify-center ring-1 ring-[#1f1f24]`}
                      >
                        {av.initial}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#1f1f24] p-3.5 flex flex-col justify-between border border-[#343439]/30">
                <div className="flex items-center justify-between text-[#bacac7]">
                  <span className="font-label-sm text-[11px] uppercase tracking-wide">
                    Senkron Skoru
                  </span>
                  <div className="w-7 h-7 rounded-full bg-[#292a2e] flex items-center justify-center text-[#3cdcd1]">
                    <span className="material-symbols-outlined text-[16px]">sync</span>
                  </div>
                </div>
                <div className="mt-2">
                  <div className="font-display-hero text-2xl text-[#3cdcd1] font-bold tracking-tight">
                    %{archive.stats.syncScorePercent}
                  </div>
                  <p className="font-timecode text-[11px] text-[#bacac7] mt-0.5">
                    Ort. gecikme {archive.stats.avgLatency}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-[#1f1f24] p-3.5 flex flex-col justify-between border border-[#343439]/30">
                <div className="flex items-center justify-between text-[#bacac7]">
                  <span className="font-label-sm text-[11px] uppercase tracking-wide">
                    Tepki &amp; Chat
                  </span>
                  <div className="w-7 h-7 rounded-full bg-[#292a2e] flex items-center justify-center text-[#fce363]">
                    <span className="material-symbols-outlined text-[16px]">mode_comment</span>
                  </div>
                </div>
                <div className="mt-2">
                  <div className="font-display-hero text-2xl text-white font-bold tracking-tight">
                    {archive.stats.totalInteractions}{' '}
                    <span className="font-headline-sm text-sm text-[#dec74a]">top</span>
                  </div>
                  <p className="font-body-sm text-[11px] text-[#bacac7] mt-0.5">
                    {archive.stats.messagesCount} Mesaj • {archive.stats.reactionsCount} Tepki
                  </p>
                </div>
              </div>
            </div>

            {/* Reaksiyon Yoğunluk Eğrisi (Dynamic Time Labels) */}
            <div className="rounded-2xl bg-[#1f1f24] p-3.5 flex flex-col gap-2.5 border border-[#343439]/30">
              <div className="flex items-center justify-between flex-wrap gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[#dec74a] text-[16px]">
                    local_fire_department
                  </span>
                  <span className="font-label-md text-xs font-semibold text-white">
                    Reaksiyon Yoğunluk Eğrisi
                  </span>
                </div>
                <div
                  onClick={() => handleJumpToScene(archive.stats.peakTimecode)}
                  className="px-2 py-0.5 rounded-full bg-[#292a2e] text-[#3cdcd1] font-timecode text-[11px] cursor-pointer hover:bg-[#343439] transition-colors"
                >
                  {archive.stats.peakTimecode} • Tepe Noktası
                </div>
              </div>

              <div className="w-full bg-[#0d0e12] rounded-xl p-3 flex flex-col gap-2">
                <div className="relative w-full h-14 flex items-end justify-between gap-1 pt-2">
                  <div className="w-full bg-[#343439]/40 rounded-t h-[18%]"></div>
                  <div className="w-full bg-[#343439]/40 rounded-t h-[25%]"></div>
                  <div className="w-full bg-[#343439]/60 rounded-t h-[38%]"></div>
                  <div className="w-full bg-[#343439]/70 rounded-t h-[30%]"></div>
                  <div className="w-full bg-[#7701d0]/60 rounded-t h-[52%]"></div>
                  <div className="w-full bg-[#7701d0]/80 rounded-t h-[65%]"></div>
                  <div className="w-full bg-[#7701d0] rounded-t h-[48%]"></div>
                  <div className="w-full bg-[#3cdcd1]/70 rounded-t h-[75%]"></div>

                  <div
                    onClick={() => handleJumpToScene(archive.stats.peakTimecode)}
                    className="relative w-full bg-[#62f9ee] rounded-t h-[100%] shadow-[0_0_12px_rgba(98,249,238,0.8)] cursor-pointer hover:scale-105 transition-transform"
                    title={`${archive.stats.peakTimecode} sahnesine zıpla`}
                  >
                    <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-timecode font-bold text-[#3cdcd1] whitespace-nowrap">
                      🔥 {archive.stats.peakReactions}
                    </span>
                  </div>

                  <div className="w-full bg-[#3cdcd1]/70 rounded-t h-[60%]"></div>
                  <div className="w-full bg-[#343439]/80 rounded-t h-[44%]"></div>
                  <div className="w-full bg-[#343439]/50 rounded-t h-[35%]"></div>
                  <div className="w-full bg-[#343439]/40 rounded-t h-[28%]"></div>
                  <div className="w-full bg-[#7701d0]/50 rounded-t h-[50%]"></div>
                  <div className="w-full bg-[#343439]/40 rounded-t h-[22%]"></div>
                </div>

                <div className="flex items-center justify-between font-timecode text-[10px] text-[#bacac7] px-1 border-t border-[#343439]/30 pt-1.5">
                  <span>{heatmapLabels[0]}</span>
                  <span>{heatmapLabels[1]}</span>
                  <span
                    onClick={() => handleJumpToScene(archive.stats.peakTimecode)}
                    className="text-[#3cdcd1] font-bold cursor-pointer hover:underline"
                  >
                    {heatmapLabels[2]} (Tepe)
                  </span>
                  <span>{heatmapLabels[3]}</span>
                  <span>{heatmapLabels[4]}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Oda Liderleri */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between px-0.5">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#dcb8ff] text-[20px]">
                  military_tech
                </span>
                <h3 className="font-headline-sm text-base font-bold text-white">Oda Liderleri</h3>
              </div>
              <span className="font-label-sm text-xs text-[#bacac7]">
                {archive.leaders.length} Öne Çıkan
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {archive.leaders.map((leader, idx) => {
                const isHexColor = Boolean(leader.borderTopColor?.startsWith('#'));
                return (
                  <div
                    key={idx}
                    className="rounded-2xl bg-[#1f1f24] p-3 flex flex-col items-center text-center relative overflow-hidden border border-[#343439]/30"
                  >
                    <div
                      className={`absolute top-0 inset-x-0 h-1 ${
                        isHexColor ? '' : leader.borderTopColor || 'bg-[#62f9ee]'
                      }`}
                      style={isHexColor ? { backgroundColor: leader.borderTopColor } : undefined}
                    ></div>
                  <div className="relative w-11 h-11 rounded-full p-0.5 bg-gradient-to-tr from-[#3cdcd1] to-[#7701d0] mb-2 mt-1">
                    <Avatar src={leader.avatar} name={leader.name} size="full" />
                    <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#292a2e] text-[11px] flex items-center justify-center">
                      {leader.badgeEmoji}
                    </span>
                  </div>
                  <span className="font-label-md text-xs font-semibold text-white truncate w-full">
                    {leader.name}
                  </span>
                  <span className="font-label-sm text-[10px] text-[#3cdcd1] font-semibold mt-0.5">
                    {leader.title}
                  </span>
                  <span className="font-timecode text-[10px] text-[#bacac7] mt-1">
                    {leader.stat}
                  </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Sohbet ve Olay Kaydı Akışı */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between px-0.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[#3cdcd1] text-[20px]">forum</span>
                <h3 className="font-headline-sm text-base font-bold text-white truncate">
                  Sohbet Kaydı &amp; Senkronize Anlar
                </h3>
              </div>
              <span className="font-label-sm text-xs text-[#bacac7]">
                {filteredMessages.length} / {archive.messages.length} Kayıt
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <div className="relative w-full">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#bacac7] text-[18px]">
                  search
                </span>
                <input
                  className="w-full h-11 pl-10 pr-4 rounded-full bg-[#1f1f24] text-white placeholder:text-[#bacac7] font-body-sm text-base sm:text-sm focus:outline-none focus:ring-1 focus:ring-[#3cdcd1] transition-all border border-[#343439]/40"
                  placeholder="Sohbet veya zaman damgası ara..."
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                <button
                  onClick={() => setActiveFilter('all')}
                  className={`px-3 py-1 rounded-full font-label-sm text-xs whitespace-nowrap transition-all cursor-pointer ${
                    activeFilter === 'all'
                      ? 'bg-[#62f9ee] text-[#003734] font-bold shadow-[0_0_10px_rgba(98,249,238,0.3)]'
                      : 'bg-[#1f1f24] text-[#bacac7] hover:text-white'
                  }`}
                >
                  Tümü ({archive.messages.length})
                </button>
                <button
                  onClick={() => setActiveFilter('emoji')}
                  className={`px-3 py-1 rounded-full font-label-sm text-xs whitespace-nowrap transition-all flex items-center gap-1 cursor-pointer ${
                    activeFilter === 'emoji'
                      ? 'bg-[#62f9ee] text-[#003734] font-bold'
                      : 'bg-[#1f1f24] text-[#bacac7] hover:text-white'
                  }`}
                >
                  <span>🍿</span>
                  <span>Yalnızca Emojiler</span>
                </button>
                <button
                  onClick={() => setActiveFilter('pinned')}
                  className={`px-3 py-1 rounded-full font-label-sm text-xs whitespace-nowrap transition-all flex items-center gap-1 cursor-pointer ${
                    activeFilter === 'pinned'
                      ? 'bg-[#62f9ee] text-[#003734] font-bold'
                      : 'bg-[#1f1f24] text-[#bacac7] hover:text-white'
                  }`}
                >
                  <span className="material-symbols-outlined text-[13px] text-[#fce363]">
                    push_pin
                  </span>
                  <span>Önemli Anlar</span>
                </button>
              </div>

              <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#292a2e]/60 border border-[#343439]/30 text-[#bacac7] text-[11px]">
                <div className="flex items-center gap-1.5 text-[#3cdcd1]">
                  <span
                    className="material-symbols-outlined text-[15px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    play_circle
                  </span>
                  <span className="font-medium">Zaman damgasına dokun &amp; sahneye atla</span>
                </div>
                <span className="text-[10px] text-[#bacac7]/70 uppercase tracking-wider">
                  Senkronize
                </span>
              </div>
            </div>

            {/* Chat Feed */}
            <div className="flex flex-col gap-2 rounded-2xl bg-[#1f1f24] p-3 max-h-72 overflow-y-auto border border-[#343439]/30">
              {filteredMessages.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#859491]">
                  Seçili filtreye uyan sohbet mesajı bulunamadı.
                </div>
              ) : (
                filteredMessages.map((msg) => {
                  if (msg.isSystem) {
                    return (
                      <div
                        key={msg.id}
                        className="my-1 py-1.5 px-3 rounded-xl bg-[#343439]/60 flex items-center gap-2 text-center justify-center"
                      >
                        <span className="material-symbols-outlined text-[#3cdcd1] text-[15px]">
                          verified
                        </span>
                        <span className="font-body-sm text-[11px] text-[#bacac7]">{msg.text}</span>
                      </div>
                    );
                  }

                  if (msg.peakMoment || msg.isPinned) {
                    return (
                      <div
                        key={msg.id}
                        className="flex flex-col gap-2 rounded-xl p-3 bg-[#7701d0]/20 border border-[#7701d0]/40 shadow-[0_0_15px_rgba(119,1,208,0.25)]"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="material-symbols-outlined text-[#fce363] text-[15px]"
                              style={{ fontVariationSettings: "'FILL' 1" }}
                            >
                              push_pin
                            </span>
                            <span className="font-label-md text-xs font-bold text-[#fce363]">
                              {msg.userName}
                            </span>
                            {msg.userRole && (
                              <span className="px-1.5 py-0.5 rounded bg-[#fce363] text-[#393000] font-label-sm text-[9px] font-bold">
                                {msg.userRole}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            {msg.peakMoment && (
                              <span className="px-1.5 py-0.5 rounded bg-[#62f9ee]/20 text-[#3cdcd1] font-timecode text-[10px] font-bold">
                                Tepe Anı
                              </span>
                            )}
                            <button
                              onClick={() => handleJumpToScene(msg.timecode)}
                              className="group inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#292a2e] hover:bg-[#62f9ee]/20 text-[#bacac7] hover:text-[#3cdcd1] transition-all cursor-pointer"
                            >
                              <span
                                className="material-symbols-outlined text-[13px] text-[#3cdcd1]"
                                style={{ fontVariationSettings: "'FILL' 1" }}
                              >
                                play_arrow
                              </span>
                              <span className="font-timecode text-[11px] font-bold text-[#3cdcd1]">
                                {msg.timecode}
                              </span>
                            </button>
                          </div>
                        </div>
                        <p className="font-body-md text-xs text-white font-medium">{msg.text}</p>
                        {msg.reactions && (
                          <div className="flex items-center gap-2 pt-1">
                            {msg.reactions.map((r, i) => (
                              <div
                                key={i}
                                className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#292a2e] text-white text-xs"
                              >
                                <span>{r.emoji}</span>
                                <span className="font-bold text-[#3cdcd1]">{r.count}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        <button
                          onClick={() =>
                            onRestartSession(targetRoomId, parseTimecodeToSeconds(msg.timecode))
                          }
                          className="w-full mt-1 py-1.5 px-3 rounded-lg bg-[#292a2e]/80 hover:bg-[#62f9ee]/20 border border-[#343439]/30 flex items-center justify-center gap-1.5 text-[#3cdcd1] hover:text-white text-xs font-semibold transition-all cursor-pointer"
                        >
                          <span
                            className="material-symbols-outlined text-[15px]"
                            style={{ fontVariationSettings: "'FILL' 1" }}
                          >
                            play_circle
                          </span>
                          <span>Bu Sahneyi Oynatıcıda Aç ({msg.timecode})</span>
                          <span className="material-symbols-outlined text-[13px]">
                            arrow_forward
                          </span>
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      className="flex flex-col gap-1 rounded-xl p-2.5 bg-[#1a1b20] border border-[#343439]/20"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="font-label-md text-xs font-semibold text-[#3cdcd1]">
                            {msg.userName}
                          </span>
                          {msg.userRole && (
                            <span className="px-1.5 py-0.5 rounded bg-[#343439] text-[#bacac7] font-label-sm text-[9px]">
                              {msg.userRole}
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => handleJumpToScene(msg.timecode)}
                          className="group inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#343439]/60 hover:bg-[#62f9ee]/20 text-[#bacac7] hover:text-[#3cdcd1] transition-all cursor-pointer"
                        >
                          <span
                            className="material-symbols-outlined text-[13px] text-[#3cdcd1]"
                            style={{ fontVariationSettings: "'FILL' 1" }}
                          >
                            play_arrow
                          </span>
                          <span className="font-timecode text-[11px] font-medium">
                            {msg.timecode}
                          </span>
                        </button>
                      </div>
                      <p className="font-body-md text-xs text-[#e3e2e8]">{msg.text}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Jump Preview Notification if active */}
          {previewScene && (
            <div className="p-3 rounded-xl bg-[#62f9ee]/15 border border-[#62f9ee]/40 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[#62f9ee] text-[18px] animate-pulse shrink-0">
                  smart_display
                </span>
                <span className="text-xs text-white truncate">
                  <strong>{previewScene}</strong> sahnesi seçildi
                </span>
              </div>
              <button
                onClick={handleOpenAtPreviewScene}
                className="px-3 py-1 rounded-full bg-[#62f9ee] text-[#003734] text-xs font-bold shadow-sm shrink-0 cursor-pointer"
              >
                Oynatıcıda Aç
              </button>
            </div>
          )}

          {/* 4. Alt Aksiyon Çubuğu */}
          <div className="pt-2 flex flex-col gap-2.5">
            <button
              onClick={() => onRestartSession(targetRoomId)}
              className="w-full h-12 py-3 px-6 rounded-full bg-gradient-to-r from-[#62f9ee] via-[#3cdcd1] to-[#7701d0] text-[#00201e] flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(60,220,209,0.35)] active:scale-[0.98] transition-transform font-bold text-sm hover:brightness-105 cursor-pointer"
            >
              <span
                className="material-symbols-outlined text-[20px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                play_arrow
              </span>
              <span className="font-headline-sm text-sm font-bold tracking-tight">
                Oturumu Yeniden Başlat
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={handleShareSummary}
                className="h-10 px-4 rounded-full bg-[#1f1f24] hover:bg-[#292a2e] text-white flex items-center justify-center gap-2 transition-colors active:scale-[0.98] border border-[#343439]/40 text-xs font-semibold cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px] text-[#3cdcd1]">share</span>
                <span>Özeti Paylaş</span>
              </button>
              <button
                onClick={handleDownloadChat}
                className="h-10 px-4 rounded-full bg-[#1f1f24] hover:bg-[#292a2e] text-white flex items-center justify-center gap-2 transition-colors active:scale-[0.98] border border-[#343439]/40 text-xs font-semibold cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px] text-[#dcb8ff]">
                  download
                </span>
                <span>Sohbeti İndir</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
