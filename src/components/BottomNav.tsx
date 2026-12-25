import React from 'react';
import { TabType } from '../types';

interface BottomNavProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentTab, onSelectTab }) => {
  const tabs: { id: TabType; label: string; icon: string }[] = [
    { id: 'ana-sayfa', label: 'Ana Sayfa', icon: 'home' },
    { id: 'ara', label: 'Ara', icon: 'search' },
    { id: 'odalarim', label: 'Odalarım', icon: 'meeting_room' },
    { id: 'profil', label: 'Profil', icon: 'person' }
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 pb-[env(safe-area-inset-bottom)] bg-[#121317]/90 backdrop-blur-xl shadow-[0_-1px_16px_rgba(0,0,0,0.5)]">
      <div className="flex justify-around items-center h-16 max-w-2xl mx-auto px-2">
        {tabs.map((tab) => {
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`flex flex-col items-center justify-center min-w-[64px] min-h-[44px] h-12 rounded-xl transition-all active:scale-95 gap-0.5 cursor-pointer ${
                isActive
                  ? 'text-[#62f9ee] font-semibold drop-shadow-[0_0_10px_rgba(98,249,238,0.45)] scale-105'
                  : 'text-[#bacac7] hover:text-[#e3e2e8]'
              }`}
            >
              <span
                className="material-symbols-outlined text-[22px]"
                style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}
              >
                {tab.icon}
              </span>
              <span className="font-label-sm text-[10px] tracking-wide">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
