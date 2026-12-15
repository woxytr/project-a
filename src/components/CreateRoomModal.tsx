import React, { useState } from 'react';
import {
  DEFAULT_YOUTUBE_URL,
  QUICK_TEST_PRESETS,
  copyTextToClipboard,
  parseMediaEmbedUrl
} from '../lib/youtube';

interface CreateRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartParty: (roomConfig: any) => void;
  onShowToast: (message: string) => void;
}

const generateRoomPin = () =>
  Math.random()
    .toString(36)
    .substring(2, 8)
    .toUpperCase();

export const CreateRoomModal: React.FC<CreateRoomModalProps> = ({
  isOpen,
  onClose,
  onStartParty,
  onShowToast
}) => {
  const [mediaUrl, setMediaUrl] = useState(DEFAULT_YOUTUBE_URL);
  const [roomTitle, setRoomTitle] = useState('');
  const [isPrivate, setIsPrivate] = useState(true);
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(true);
  const [isHostOnlyControl, setIsHostOnlyControl] = useState(true);
  const [roomPin, setRoomPin] = useState<string>(() => generateRoomPin());
  const [isCopied, setIsCopied] = useState(false);

  if (!isOpen) return null;

  const detectedEmbed = parseMediaEmbedUrl(mediaUrl);
  const invitePreviewUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?pin=${roomPin}`
      : `https://watchwith.app/?pin=${roomPin}`;

  const handleCopyLink = async () => {
    await copyTextToClipboard(`Oda Kodu: ${roomPin} | ${invitePreviewUrl}`);
    setIsCopied(true);
    onShowToast(`Oda kodu (${roomPin}) ve davet bağlantısı kopyalandı! 🔗`);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleShareSocial = async (platformName: string) => {
    const url = invitePreviewUrl;
    if (navigator.share) {
      navigator.share({
        title: 'WatchWith İzleme Partisi',
        text: `Oda Kodu: ${roomPin} — Benimle birlikte senkronize video izlemeye gel!`,
        url
      }).catch(() => {});
    } else {
      await copyTextToClipboard(`Oda Kodu: ${roomPin} | ${url}`);
      onShowToast(`${platformName} için davet bağlantısı kopyalandı!`);
    }
  };

  const handleStart = () => {
    const trimmed = mediaUrl.trim();
    const finalUrl = trimmed || DEFAULT_YOUTUBE_URL;
    const parsed = parseMediaEmbedUrl(finalUrl);

    if (!parsed) {
      onShowToast('Lütfen geçerli bir YouTube, Vimeo veya Dailymotion linki girin.');
      return;
    }

    const finalTitle = roomTitle.trim() || 'Watch Party Odası';
    const currentPin = roomPin;
    setRoomPin(generateRoomPin());
    onStartParty({
      title: finalTitle,
      mediaUrl: parsed.canonicalUrl,
      coverImage: parsed.thumbnailUrl || undefined,
      platform: parsed.providerLabel,
      isPrivate,
      isVoiceEnabled,
      isHostOnlyControl,
      pin: currentPin
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-md p-0 sm:p-4">
      {/* Dimmed Faux Background Elements */}
      <div className="absolute inset-0 pointer-events-none opacity-25 filter blur-xl overflow-hidden -z-10">
        <div className="absolute top-10 -left-12 w-64 h-64 rounded-full bg-[#62f9ee]/20"></div>
        <div className="absolute top-72 -right-16 w-72 h-72 rounded-full bg-[#7701d0]/25"></div>
        <div className="absolute bottom-16 left-8 w-80 h-80 rounded-full bg-[#3cdcd1]/15"></div>
      </div>

      {/* Modal Container Card with Cyber-Glassmorphism & Depth */}
      <div
        className="relative w-full max-w-lg bg-[#1a1b20]/95 backdrop-blur-2xl rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl flex flex-col gap-4 border border-[#343439]/60 max-h-[92vh] overflow-y-auto no-scrollbar selection:bg-[#62f9ee] selection:text-[#00716b]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Drag Handle & Top Navigation Bar */}
        <div className="flex flex-col items-center gap-2">
          <div className="w-12 h-1.5 rounded-full bg-[#343439]"></div>
          <div className="w-full flex items-center justify-between pt-1">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#62f9ee]/15 flex items-center justify-center text-[#3cdcd1]">
                <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  movie
                </span>
              </div>
              <div className="flex flex-col">
                <h2 className="font-headline-md text-lg text-white font-bold tracking-tight">
                  Watch Party Oluştur
                </h2>
                <span className="font-body-sm text-xs text-[#bacac7]">
                  Senkronize dijital sinema odası
                </span>
              </div>
            </div>
            <button
              aria-label="Kapat"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-[#292a2e] flex items-center justify-center text-[#bacac7] hover:text-white active:scale-95 transition-all cursor-pointer"
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        </div>

        {/* Optional Room Title */}
        <div className="flex flex-col gap-1.5">
          <label className="font-label-md text-xs uppercase tracking-wider text-[#bacac7] font-semibold" htmlFor="room-title-input">
            Oda Başlığı (İsteğe bağlı)
          </label>
          <div className="relative flex items-center bg-[#0d0e12] rounded-xl p-1.5 border border-[#343439]/50">
            <div className="pl-2.5 pr-1.5 text-[#bacac7] flex items-center justify-center">
              <span className="material-symbols-outlined text-[19px]">title</span>
            </div>
            <input
              className="w-full bg-transparent font-body-md text-xs text-white placeholder:text-[#859491] focus:outline-none pr-2 min-w-0"
              id="room-title-input"
              placeholder="Örn: Akşam Watch Party Odası"
              type="text"
              value={roomTitle}
              onChange={(e) => setRoomTitle(e.target.value)}
            />
          </div>
        </div>

        {/* Media Source Setup Section (YouTube / Vimeo / Dailymotion Embed) */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label
              className="font-label-md text-xs uppercase tracking-wider text-[#bacac7] flex items-center gap-1.5 font-semibold"
              htmlFor="media-input"
            >
              <span className="material-symbols-outlined text-[15px] text-[#3cdcd1]">smart_display</span>
              Video URL
            </label>
            <span className="font-label-sm text-[10px] text-[#dcb8ff] px-2.5 py-0.5 rounded-full bg-[#7701d0]/30 font-semibold">
              YouTube / Vimeo / Dailymotion Embed
            </span>
          </div>

          {/* URL Input Box with Inline Action */}
          <div className="relative flex items-center bg-[#0d0e12] rounded-xl p-1.5 border border-[#343439]/50 focus-within:border-[#62f9ee]/60 transition-colors">
            <div className="pl-2.5 pr-1.5 text-[#bacac7] flex items-center justify-center">
              <span className="material-symbols-outlined text-[19px]">link</span>
            </div>
            <input
              className="w-full bg-transparent font-body-md text-xs text-white placeholder:text-[#859491] focus:outline-none pr-2 min-w-0"
              id="media-input"
              placeholder="YouTube, Vimeo veya Dailymotion linki yapıştırın..."
              type="text"
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
            />
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={async () => {
                  try {
                    const text = await navigator.clipboard?.readText();
                    if (text && text.trim()) {
                      setMediaUrl(text.trim());
                      onShowToast('Panodaki video linki yapıştırıldı! 📋');
                    } else {
                      onShowToast('Panoda geçerli bir link bulunamadı.');
                    }
                  } catch {
                    onShowToast('Lütfen video linkini doğrudan kutucuğa yapıştırın.');
                  }
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#292a2e] text-[#bacac7] hover:text-white font-label-md text-xs flex items-center gap-1 active:scale-95 transition-transform hover:bg-[#343439] cursor-pointer"
                type="button"
                title="Panodan Yapıştır"
              >
                <span className="material-symbols-outlined text-[15px]">content_paste</span>
                <span>Yapıştır</span>
              </button>
              <button
                onClick={() => {
                  setMediaUrl(DEFAULT_YOUTUBE_URL);
                  onShowToast('Varsayılan telifsiz video yüklendi 🎬');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#62f9ee]/15 text-[#62f9ee] font-label-md text-xs flex items-center gap-1 active:scale-95 transition-transform hover:bg-[#62f9ee]/25 cursor-pointer font-semibold"
                type="button"
              >
                <span className="material-symbols-outlined text-[15px]">restart_alt</span>
                <span>Varsayılan</span>
              </button>
            </div>
          </div>

          {/* 3 One-Click Quick Copyright-Free Presets */}
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            {QUICK_TEST_PRESETS.map((preset) => {
              const isSelected = mediaUrl.trim() === preset.url;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setMediaUrl(preset.url);
                    setRoomTitle(preset.title);
                    onShowToast(`"${preset.chipLabel}" seçildi`);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer active:scale-95 border ${
                    isSelected
                      ? 'bg-[#62f9ee]/20 text-[#62f9ee] border-[#62f9ee]/50 shadow-[0_0_8px_rgba(98,249,238,0.2)]'
                      : 'bg-[#292a2e] text-[#e3e2e8] border-[#343439]/60 hover:border-[#62f9ee]/40 hover:text-white'
                  }`}
                >
                  <span className="material-symbols-outlined text-[13px] text-[#62f9ee]">{preset.icon}</span>
                  <span>{preset.chipLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Detected Multi-Provider Link Status */}
          {mediaUrl.trim() && (
            <div className="flex items-center gap-1.5 px-2 text-[11px]">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  detectedEmbed ? 'bg-[#62f9ee] animate-pulse' : 'bg-[#ffb4ab]'
                }`}
              ></span>
              <span className={detectedEmbed ? 'text-[#3cdcd1] font-medium' : 'text-[#ffb4ab] font-medium'}>
                {detectedEmbed
                  ? `${detectedEmbed.providerLabel} Hazır (ID: ${detectedEmbed.id})`
                  : "Geçersiz bağlantı — lütfen geçerli bir YouTube, Vimeo veya Dailymotion URL'si girin"}
              </span>
            </div>
          )}
        </div>

        {/* Room Privacy Selector (Interactive Segmented Cards) */}
        <div className="flex flex-col gap-2">
          <span className="font-label-md text-xs uppercase tracking-wider text-[#bacac7] font-semibold">
            Oda Gizlilik Seçimi
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            {/* Private Room Card */}
            <button
              onClick={() => setIsPrivate(true)}
              className={`group relative flex flex-col p-3 rounded-2xl text-left active:scale-[0.98] transition-all cursor-pointer border ${
                isPrivate
                  ? 'bg-[#292a2e] border-[#62f9ee]/40 shadow-[0_0_16px_rgba(98,249,238,0.18)]'
                  : 'bg-[#1f1f24] border-transparent hover:bg-[#292a2e]'
              }`}
              type="button"
            >
              <div className="flex items-center justify-between w-full mb-1">
                <span className="font-label-lg text-xs font-bold text-white flex items-center gap-1">
                  Gizli Oda
                  <span className="material-symbols-outlined text-[13px] text-[#3cdcd1]" style={{ fontVariationSettings: "'FILL' 1" }}>
                    lock
                  </span>
                </span>
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center ${
                    isPrivate
                      ? 'bg-[#62f9ee] text-[#003734]'
                      : 'bg-[#343439] text-transparent'
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">check</span>
                </div>
              </div>
              <p className="font-body-sm text-[11px] text-[#bacac7] line-clamp-2">
                Sadece davet bağlantısına sahip arkadaşlar katılabilir.
              </p>
            </button>

            {/* Public Room Card */}
            <button
              onClick={() => setIsPrivate(false)}
              className={`group relative flex flex-col p-3 rounded-2xl text-left active:scale-[0.98] transition-all cursor-pointer border ${
                !isPrivate
                  ? 'bg-[#292a2e] border-[#dcb8ff]/40 shadow-[0_0_16px_rgba(220,184,255,0.18)]'
                  : 'bg-[#1f1f24] border-transparent hover:bg-[#292a2e]'
              }`}
              type="button"
            >
              <div className="flex items-center justify-between w-full mb-1">
                <span className="font-label-lg text-xs font-bold text-white flex items-center gap-1">
                  Genel Oda
                  <span className="material-symbols-outlined text-[13px] text-[#dcb8ff]">public</span>
                </span>
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center ${
                    !isPrivate
                      ? 'bg-[#62f9ee] text-[#003734]'
                      : 'bg-[#343439] text-transparent'
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">check</span>
                </div>
              </div>
              <p className="font-body-sm text-[11px] text-[#bacac7] line-clamp-2">
                Keşfet vitrininde herkese açık olarak canlı listelenir.
              </p>
            </button>
          </div>
        </div>

        {/* Voice Chat & Playback Control Toggles */}
        <div className="flex flex-col gap-2 rounded-2xl bg-[#1f1f24] p-3 border border-[#343439]/40">
          {/* Voice Toggle */}
          <div className="flex items-center justify-between gap-3 py-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#62f9ee]/15 flex items-center justify-center text-[#3cdcd1] shrink-0">
                <span className="material-symbols-outlined text-[18px]">mic</span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-label-lg text-xs font-semibold text-white truncate">
                  Sesli Sohbeti Etkinleştir
                </span>
                <span className="font-body-sm text-[11px] text-[#bacac7] truncate">
                  Mikrofon odası açık başlar
                </span>
              </div>
            </div>
            <button
              aria-checked={isVoiceEnabled}
              onClick={() => setIsVoiceEnabled(!isVoiceEnabled)}
              className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-all cursor-pointer ${
                isVoiceEnabled
                  ? 'bg-[#62f9ee] justify-end shadow-[0_0_10px_rgba(98,249,238,0.35)]'
                  : 'bg-[#343439] justify-start'
              }`}
              role="switch"
              type="button"
            >
              <span
                className={`w-5 h-5 rounded-full transition-transform ${
                  isVoiceEnabled ? 'bg-[#003734]' : 'bg-[#859491]'
                }`}
              ></span>
            </button>
          </div>

          {/* Playback Permission Toggle */}
          <div className="flex items-center justify-between gap-3 py-1 border-t border-[#343439]/30 pt-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#292a2e] flex items-center justify-center text-[#bacac7] shrink-0">
                <span className="material-symbols-outlined text-[18px]">tune</span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-label-lg text-xs font-semibold text-white truncate">
                  Katılımcı Oynatma Kontrolü
                </span>
                <span className="font-body-sm text-[11px] text-[#bacac7] truncate">
                  Yalnızca oda sahibi duraklatabilir
                </span>
              </div>
            </div>
            <button
              aria-checked={isHostOnlyControl}
              onClick={() => setIsHostOnlyControl(!isHostOnlyControl)}
              className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-all cursor-pointer ${
                isHostOnlyControl
                  ? 'bg-[#62f9ee] justify-end shadow-[0_0_10px_rgba(98,249,238,0.35)]'
                  : 'bg-[#343439] justify-start'
              }`}
              role="switch"
              type="button"
            >
              <span
                className={`w-5 h-5 rounded-full transition-transform ${
                  isHostOnlyControl ? 'bg-[#003734]' : 'bg-[#859491]'
                }`}
              ></span>
            </button>
          </div>
        </div>

        {/* Room Invitation Link & Room Code Box */}
        <div className="flex flex-col gap-2 rounded-2xl bg-[#292a2e] p-3 border border-[#343439]/50">
          <div className="flex items-center justify-between">
            <span className="font-label-md text-xs uppercase tracking-wider text-[#bacac7] font-semibold">
              Oda Davet Bağlantısı
            </span>
            <span className="font-timecode text-xs font-bold tracking-widest text-[#3cdcd1] px-2 py-0.5 rounded-md bg-[#62f9ee]/15">
              ODA KODU: {roomPin}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 bg-[#0d0e12] rounded-xl p-2 pl-3 border border-[#343439]/40">
            <span className="font-body-md text-xs text-white truncate">
              {invitePreviewUrl}
            </span>
            <button
              onClick={handleCopyLink}
              className={`shrink-0 px-3 py-1.5 rounded-lg font-label-md text-xs font-semibold flex items-center gap-1 active:scale-95 transition-all cursor-pointer ${
                isCopied
                  ? 'bg-[#dcb8ff] text-[#480081]'
                  : 'bg-[#62f9ee] text-[#003734] shadow-[0_0_12px_rgba(98,249,238,0.25)] hover:bg-[#3cdcd1]'
              }`}
              type="button"
            >
              <span className="material-symbols-outlined text-[15px]">content_copy</span>
              <span>{isCopied ? 'Kopyalandı!' : 'Kopyala'}</span>
            </button>
          </div>
        </div>

        {/* Social Fast Share Section */}
        <div className="flex flex-col gap-2">
          <span className="font-label-md text-xs uppercase tracking-wider text-[#bacac7] font-semibold">
            Hızlı Paylaş
          </span>
          <div className="grid grid-cols-4 gap-2">
            <button
              onClick={() => handleShareSocial('WhatsApp')}
              className="flex flex-col items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#292a2e] active:scale-95 transition-all hover:bg-[#343439] cursor-pointer"
              type="button"
            >
              <div className="w-8 h-8 rounded-full bg-[#25D366]/20 text-[#25D366] flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]">chat</span>
              </div>
              <span className="font-label-sm text-[11px] text-[#bacac7]">WhatsApp</span>
            </button>
            <button
              onClick={() => handleShareSocial('Instagram')}
              className="flex flex-col items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#292a2e] active:scale-95 transition-all hover:bg-[#343439] cursor-pointer"
              type="button"
            >
              <div className="w-8 h-8 rounded-full bg-[#E1306C]/20 text-[#E1306C] flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]">send</span>
              </div>
              <span className="font-label-sm text-[11px] text-[#bacac7]">Instagram</span>
            </button>
            <button
              onClick={() => handleShareSocial('Telegram')}
              className="flex flex-col items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#292a2e] active:scale-95 transition-all hover:bg-[#343439] cursor-pointer"
              type="button"
            >
              <div className="w-8 h-8 rounded-full bg-[#229ED9]/20 text-[#229ED9] flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]">near_me</span>
              </div>
              <span className="font-label-sm text-[11px] text-[#bacac7]">Telegram</span>
            </button>
            <button
              onClick={() => handleShareSocial('Paylaş')}
              className="flex flex-col items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#292a2e] active:scale-95 transition-all hover:bg-[#343439] cursor-pointer"
              type="button"
            >
              <div className="w-8 h-8 rounded-full bg-[#7701d0]/30 text-[#dcb8ff] flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]">share</span>
              </div>
              <span className="font-label-sm text-[11px] text-[#bacac7]">Daha Fazla</span>
            </button>
          </div>
        </div>

        {/* Primary Action Hero Button (Gradient Glow Pill) */}
        <div className="pt-1">
          <button
            onClick={handleStart}
            className="w-full py-3.5 px-6 rounded-full bg-gradient-to-r from-[#3cdcd1] via-[#62f9ee] to-[#dcb8ff] text-[#00201e] font-headline-sm text-sm font-bold flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(98,249,238,0.45)] active:scale-[0.98] transition-all cursor-pointer hover:brightness-105"
            type="button"
          >
            <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              play_arrow
            </span>
            <span>Watch Party'yi Başlat</span>
          </button>
        </div>
      </div>
    </div>
  );
};
