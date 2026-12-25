import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onInstalled?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ onInstalled }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={async () => {
          const accepted = await install();
          if (accepted) {
            onInstalled?.();
          }
        }}
        aria-label="Uygulamayı Ana Ekrana Yükle"
        className="min-w-[40px] min-h-[40px] px-2.5 rounded-full bg-[#62f9ee]/15 border border-[#62f9ee]/40 text-[#62f9ee] hover:bg-[#62f9ee]/25 active:scale-95 transition-all flex items-center justify-center gap-1 text-xs font-bold cursor-pointer"
        title="WatchWith Uygulamasını Yükle"
      >
        <span className="material-symbols-outlined text-[18px]">install_mobile</span>
        <span className="hidden sm:inline">Yükle</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="iPhone'a Yükle"
          className="min-w-[40px] min-h-[40px] px-2.5 rounded-full bg-[#62f9ee]/15 border border-[#62f9ee]/40 text-[#62f9ee] hover:bg-[#62f9ee]/25 active:scale-95 transition-all flex items-center justify-center gap-1 text-xs font-bold cursor-pointer"
          title="Ana Ekrana Ekle"
        >
          <span className="material-symbols-outlined text-[18px]">ios_share</span>
          <span className="hidden sm:inline">Yükle</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-[#1a1b20] border border-[#343439] p-5 shadow-2xl flex flex-col gap-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#62f9ee] text-[22px]">
                    install_mobile
                  </span>
                  <h3 className="font-headline-sm text-base font-bold text-white">
                    iPhone &amp; iPad&apos;e Yükle
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Kapat"
                  className="min-w-[40px] min-h-[40px] rounded-full bg-[#292a2e] text-[#bacac7] hover:text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
              <ol className="text-sm text-[#e3e2e8] space-y-2 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#62f9ee]/20 text-[#62f9ee] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>
                    Safari alt çubuğundaki <strong>Paylaş</strong>{' '}
                    <span className="material-symbols-outlined text-[15px] align-middle text-[#62f9ee]">
                      ios_share
                    </span>{' '}
                    düğmesine dokun.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#62f9ee]/20 text-[#62f9ee] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    Aşağı kaydır ve <strong>Ana Ekrana Ekle</strong> seçeneğine dokun.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-1 w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#62f9ee] to-[#dcb8ff] text-[#003734] text-sm font-bold active:scale-95 transition-transform cursor-pointer"
              >
                Anladım
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
