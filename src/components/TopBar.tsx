import React from 'react';
import { Plus, User } from 'lucide-react';
import { UserProfile } from '../types/chatbot';

export type BrainTab = 'live' | 'rules' | 'qtable';

interface TopBarProps {
  activeTab: BrainTab;
  userProfile: UserProfile;
  onSelectTab: (tab: BrainTab) => void;
  onOpenSettings: () => void;
  onOpenProfile: () => void;
  onNewChat: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  userProfile,
  onSelectTab,
  onOpenSettings,
  onOpenProfile,
  onNewChat,
}) => {
  const displayName = userProfile.name.trim() || 'Profil';
  const initial = userProfile.name.trim().charAt(0).toLocaleUpperCase('tr-TR');

  return (
    <header className="flex items-center justify-between gap-4 lg:gap-8 px-4 sm:px-5 lg:px-7 py-3 border-b border-white/[0.08] bg-[#0B101B]">
      {/* Zone 1: Single text element wordmark */}
      <a
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          onSelectTab('live');
        }}
        className="font-display text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded"
      >
        EmpatiLab
      </a>

      {/* Zone 2: Clean single-line text navigation links */}
      <nav
        aria-label="Ana gezinme"
        className="hidden md:flex items-center gap-6 text-sm font-medium"
      >
        <button
          type="button"
          onClick={() => onSelectTab('live')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
            activeTab === 'live'
              ? 'text-slate-50 border-slate-200'
              : 'text-slate-400 border-transparent hover:text-slate-200'
          }`}
        >
          Canlı Analiz
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('rules')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
            activeTab === 'rules'
              ? 'text-slate-50 border-slate-200'
              : 'text-slate-400 border-transparent hover:text-slate-200'
          }`}
        >
          Kuralları Düzenle
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('qtable')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
            activeTab === 'qtable'
              ? 'text-slate-50 border-slate-200'
              : 'text-slate-400 border-transparent hover:text-slate-200'
          }`}
        >
          Q-Tablosu
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="py-1 text-slate-400 border-b border-transparent hover:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Ayarlar
        </button>
      </nav>

      {/* Zone 3: Profile trigger + Primary New Chat action */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenProfile}
          aria-label="Kullanıcı profili"
          data-testid="open-profile-btn"
          className="inline-flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium text-slate-200 bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.09] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          {userProfile.avatarDataUrl ? (
            <img
              src={userProfile.avatarDataUrl}
              alt=""
              className="w-5 h-5 rounded object-cover"
            />
          ) : (
            <span
              style={{ backgroundColor: userProfile.avatarColor }}
              className="w-5 h-5 rounded flex items-center justify-center text-[11px] font-bold text-slate-950"
            >
              {initial || <User className="w-3 h-3" aria-hidden="true" />}
            </span>
          )}
          <span className="max-w-[90px] truncate">{displayName}</span>
        </button>

        <button
          type="button"
          onClick={onNewChat}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-100 bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Yeni Sohbet</span>
        </button>
      </div>
    </header>
  );
};
