import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, Trash2, User, X } from 'lucide-react';
import { ChatSession, EmotionType, LearningEvent, UserProfile } from '../types/chatbot';
import { EMOTION_THEMES } from '../constants/emotions';

interface ProfileModalProps {
  isOpen: boolean;
  profile: UserProfile;
  sessions: ChatSession[];
  learningEvents: LearningEvent[];
  onClose: () => void;
  onSaveProfile: (next: UserProfile) => void;
}

const AVATAR_COLORS = [
  '#38BDF8',
  '#34D399',
  '#2DD4BF',
  '#818CF8',
  '#FBBF24',
  '#F472B6',
];

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  profile,
  sessions,
  learningEvents,
  onClose,
  onSaveProfile,
}) => {
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(profile);
      setUploadError(null);
    }
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const totalUserMessages = sessions.reduce(
    (sum, s) => sum + s.messages.filter((m) => m.role === 'user').length,
    0
  );

  const emotionCounts: Partial<Record<EmotionType, number>> = {};
  sessions.forEach((s) => {
    s.messages.forEach((m) => {
      if (m.role === 'assistant' && m.emotion) {
        emotionCounts[m.emotion] = (emotionCounts[m.emotion] ?? 0) + 1;
      }
    });
  });

  const topEmotionEntry = Object.entries(emotionCounts).sort(
    (a, b) => (b[1] ?? 0) - (a[1] ?? 0)
  )[0];
  const topEmotion = (topEmotionEntry?.[0] as EmotionType | undefined) ?? 'Nötr';

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Lütfen geçerli bir görsel dosyası seçin.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setUploadError('Profil fotoğrafı en fazla 2 MB olabilir.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, avatarDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      ...draft,
      name: draft.name.trim(),
      role: draft.role.trim(),
      interests: draft.interests.trim(),
    });
    onClose();
  };

  const initial = (draft.name.trim().charAt(0) || 'K').toLocaleUpperCase('tr-TR');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="w-full max-w-xl rounded-xl border border-white/[0.1] bg-[#0F1623] text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08] shrink-0">
          <div className="flex items-center gap-2.5">
            <User className="w-4 h-4 text-sky-300" aria-hidden="true" />
            <h2 id="profile-modal-title" className="font-display text-base font-semibold">
              Kullanıcı Profili ve Kişiselleştirme
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Profili kapat"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5 overflow-y-auto custom-scrollbar text-sm">
          {/* Avatar + Live Usage Stats */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-[#0B101B] border border-white/[0.07]">
            <div className="flex items-center gap-3.5">
              {draft.avatarDataUrl ? (
                <img
                  src={draft.avatarDataUrl}
                  alt="Profil fotoğrafı"
                  className="w-14 h-14 rounded-xl object-cover border border-white/[0.15] shrink-0"
                />
              ) : (
                <div
                  style={{ backgroundColor: draft.avatarColor }}
                  className="w-14 h-14 rounded-xl flex items-center justify-center font-display text-xl font-bold text-slate-950 shrink-0"
                >
                  {initial}
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-slate-200 transition-colors cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Fotoğraf Yükle</span>
                  </button>
                  {draft.avatarDataUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, avatarDataUrl: undefined }))
                      }
                      aria-label="Profil fotoğrafını kaldır"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {AVATAR_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          avatarColor: hex,
                          avatarDataUrl: undefined,
                        }))
                      }
                      aria-label={`Profil rengi ${hex}`}
                      style={{ backgroundColor: hex }}
                      className={`w-5 h-5 rounded-md flex items-center justify-center cursor-pointer transition-transform ${
                        !draft.avatarDataUrl && draft.avatarColor === hex
                          ? 'ring-2 ring-white scale-110'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      {!draft.avatarDataUrl && draft.avatarColor === hex && (
                        <Check className="w-3 h-3 text-slate-950" aria-hidden="true" />
                      )}
                    </button>
                  ))}
                </div>
                {uploadError && (
                  <p className="text-[11px] text-red-300">{uploadError}</p>
                )}
              </div>
            </div>

            <div className="sm:ml-auto grid grid-cols-3 gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 sm:border-l border-white/[0.08] sm:pl-4">
              <div>
                <div className="text-[11px] text-slate-400">Sohbet</div>
                <div className="font-mono text-sm font-semibold text-slate-100 tabular-nums">
                  {sessions.length}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Mesaj</div>
                <div className="font-mono text-sm font-semibold text-slate-100 tabular-nums">
                  {totalUserMessages}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">RL Puan</div>
                <div className="font-mono text-sm font-semibold text-slate-100 tabular-nums">
                  {learningEvents.length}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="profile-name-input" className="block text-xs font-semibold text-slate-200">
                Adınız
              </label>
              <input
                id="profile-name-input"
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="Örn: Zeynep"
                className="w-full bg-[#0B101B] text-slate-100 placeholder-slate-500 text-xs px-3 py-2.5 rounded-lg border border-white/[0.1] focus:outline-none focus:border-sky-400/60"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-role-input" className="block text-xs font-semibold text-slate-200">
                Meslek veya Odak Alanı
              </label>
              <input
                id="profile-role-input"
                type="text"
                value={draft.role}
                onChange={(e) => setDraft({ ...draft, role: e.target.value })}
                placeholder="Örn: Öğrenci, Yazılım Geliştirici"
                className="w-full bg-[#0B101B] text-slate-100 placeholder-slate-500 text-xs px-3 py-2.5 rounded-lg border border-white/[0.1] focus:outline-none focus:border-sky-400/60"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="profile-interests-input" className="block text-xs font-semibold text-slate-200">
              İlgi Alanları ve Konular
            </label>
            <input
              id="profile-interests-input"
              type="text"
              value={draft.interests}
              onChange={(e) => setDraft({ ...draft, interests: e.target.value })}
              placeholder="Örn: Yapay zeka, müzik, psikoloji, tasarım"
              className="w-full bg-[#0B101B] text-slate-100 placeholder-slate-500 text-xs px-3 py-2.5 rounded-lg border border-white/[0.1] focus:outline-none focus:border-sky-400/60"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-200">
              Asistan Hitap Tercihi
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setDraft({ ...draft, addressStyle: 'sen' })}
                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  draft.addressStyle === 'sen'
                    ? 'bg-sky-500/10 border-sky-400/50 text-slate-50'
                    : 'bg-[#0B101B] border-white/[0.08] text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="text-xs font-semibold">Samimi (Sen)</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Doğal ve sıcak günlük sohbet tonu
                </div>
              </button>
              <button
                type="button"
                onClick={() => setDraft({ ...draft, addressStyle: 'siz' })}
                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  draft.addressStyle === 'siz'
                    ? 'bg-sky-500/10 border-sky-400/50 text-slate-50'
                    : 'bg-[#0B101B] border-white/[0.08] text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="text-xs font-semibold">Resmi (Siz)</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Profesyonel ve kibar hitap biçimi
                </div>
              </button>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#0B101B] border border-white/[0.06] flex items-center justify-between text-xs text-slate-400">
            <span>Sohbetlerde en sık algılanan duygu durumu:</span>
            <span className={`font-semibold ${EMOTION_THEMES[topEmotion].textClass}`}>
              {topEmotion}
            </span>
          </div>

          <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-300 bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] transition-colors cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-950 hover:bg-white transition-colors cursor-pointer"
            >
              Profili Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
