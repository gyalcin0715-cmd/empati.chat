import React, { useState } from 'react';
import { Brain, Database, Download, Globe, RotateCcw, Trash2, Volume2, X } from 'lucide-react';
import { AppSettings, ResponseLength } from '../types/chatbot';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  hasServerGeminiKey: boolean;
  onClose: () => void;
  onChangeSettings: (next: AppSettings) => void;
  onResetAllQTable: () => void;
  onResetRules: () => void;
  onExportData: () => void;
  onClearAllSessions: () => void;
}

type SettingsTab = 'ai' | 'rl' | 'data';

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  hasServerGeminiKey,
  onClose,
  onChangeSettings,
  onResetAllQTable,
  onResetRules,
  onExportData,
  onClearAllSessions,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('ai');
  const [confirmClear, setConfirmClear] = useState(false);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="w-full max-w-xl rounded-xl border border-white/[0.1] bg-[#0F1623] text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08] shrink-0">
          <h2 id="settings-modal-title" className="font-display text-base font-semibold">
            Gelişmiş Sistem ve Öğrenme Ayarları
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Ayarları kapat"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Settings Tab Bar */}
        <div
          role="tablist"
          aria-label="Ayar kategorileri"
          className="flex items-center gap-2 px-5 pt-3 border-b border-white/[0.08] bg-[#0B101B] shrink-0 overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ai'}
            onClick={() => setActiveTab('ai')}
            className={`inline-flex items-center gap-1.5 pb-2.5 px-1 text-xs font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'ai'
                ? 'border-sky-400 text-slate-50'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Yapay Zeka & Araçlar</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'rl'}
            onClick={() => setActiveTab('rl')}
            className={`inline-flex items-center gap-1.5 pb-2.5 px-1 text-xs font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'rl'
                ? 'border-sky-400 text-slate-50'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Brain className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Pekiştirmeli Öğrenme</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'data'}
            onClick={() => setActiveTab('data')}
            className={`inline-flex items-center gap-1.5 pb-2.5 px-1 text-xs font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'data'
                ? 'border-sky-400 text-slate-50'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Database className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Veri & Yönetim</span>
          </button>
        </div>

        <div className="p-5 space-y-5 text-sm overflow-y-auto custom-scrollbar">
          {activeTab === 'ai' && (
            <>
              {/* Engine Mode */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-200">
                  Yanıt Üretim Motoru
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeSettings({ ...settings, engineMode: 'local' })
                    }
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      settings.engineMode === 'local'
                        ? 'bg-sky-500/10 border-sky-400/50 text-slate-50'
                        : 'bg-[#0B101B] border-white/[0.08] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="text-xs font-semibold">Yerel Türkçe NLP</div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Tarayıcı içinde harici anahtar gerektirmeden anında çalışır.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onChangeSettings({ ...settings, engineMode: 'gemini' })
                    }
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      settings.engineMode === 'gemini'
                        ? 'bg-sky-500/10 border-sky-400/50 text-slate-50'
                        : 'bg-[#0B101B] border-white/[0.08] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="text-xs font-semibold">Sunucu Gemini LLM</div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Görsel analizi ve güncel internet destekli akıllı yanıtlar.
                    </div>
                  </button>
                </div>

                {settings.engineMode === 'gemini' && (
                  <p className="text-xs text-slate-400 bg-[#0B101B] border border-white/[0.06] rounded-lg p-3 leading-relaxed">
                    {hasServerGeminiKey
                      ? 'Sunucu ortamında Gemini bağlantısı hazır. Algılanan duygu, kullanıcı profili, kural yönergesi ve Q-Table stratejisi otomatik iletilir.'
                      : 'Sunucu ortamında Gemini anahtarı henüz tanımlanmamış; sohbet için Yerel Türkçe NLP modunu veya doğrudan Web/Görsel/Video arama araçlarını kullanabilirsiniz.'}
                  </p>
                )}
              </div>

              {/* Response Length */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-200">
                  Yanıt Uzunluğu Tercihi
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'kisa', label: 'Kısa', desc: '1-2 net cümle' },
                      { id: 'dengeli', label: 'Dengeli', desc: '2-4 akıcı cümle' },
                      { id: 'detayli', label: 'Detaylı', desc: 'Örnekli kapsamlı' },
                    ] as Array<{ id: ResponseLength; label: string; desc: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChangeSettings({ ...settings, responseLength: opt.id })
                      }
                      className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        settings.responseLength === opt.id
                          ? 'bg-sky-500/10 border-sky-400/50 text-slate-50'
                          : 'bg-[#0B101B] border-white/[0.08] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div className="text-xs font-semibold">{opt.label}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggles: Web Grounding + Auto TTS */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#0B101B] border border-white/[0.08]">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-200">
                      Canlı İnternet Verisi Desteği
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Sunucu LLM modunda güncel web araması ve Vikipedi özetlerini etkinleştirir.
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.webSearchEnabled}
                    aria-label="Canlı internet verisi desteği"
                    onClick={() =>
                      onChangeSettings({
                        ...settings,
                        webSearchEnabled: !settings.webSearchEnabled,
                      })
                    }
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                      settings.webSearchEnabled ? 'bg-emerald-500' : 'bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                        settings.webSearchEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#0B101B] border border-white/[0.08]">
                  <div className="min-w-0 flex items-start gap-2.5">
                    <Volume2 className="w-4 h-4 text-sky-300 mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <div className="text-xs font-semibold text-slate-200">
                        Bot Yanıtlarını Sesli Oku
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Yeni gelen asistan cevaplarını tarayıcı Türkçe sesiyle otomatik okur.
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.autoSpeak}
                    aria-label="Bot yanıtlarını otomatik sesli oku"
                    onClick={() =>
                      onChangeSettings({
                        ...settings,
                        autoSpeak: !settings.autoSpeak,
                      })
                    }
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                      settings.autoSpeak ? 'bg-sky-500' : 'bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                        settings.autoSpeak ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </>
          )}

          {activeTab === 'rl' && (
            <>
              {/* Learning Step */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="rl-step-select" className="font-semibold text-slate-200">
                    Pekiştirmeli Öğrenme Ödül / Ceza Adımı
                  </label>
                  <span className="font-mono text-sky-300 tabular-nums">
                    ±{settings.learningStep} XP
                  </span>
                </div>
                <select
                  id="rl-step-select"
                  value={settings.learningStep}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      learningStep: Number(e.target.value),
                    })
                  }
                  className="w-full bg-[#0B101B] text-slate-100 text-xs px-3 py-2.5 rounded-lg border border-white/[0.1] focus:outline-none focus:border-sky-400/60"
                >
                  <option value={5}>±5 XP (Yavaş ve dengeli adaptasyon)</option>
                  <option value={10}>±10 XP (Varsayılan standart öğrenme)</option>
                  <option value={15}>±15 XP (Hızlı strateji değişimi)</option>
                  <option value={20}>±20 XP (Agresif Q-Table güncellemesi)</option>
                </select>
              </div>

              {/* Exploration Mode */}
              <div className="space-y-2">
                <label htmlFor="exploration-mode-select" className="block text-xs font-semibold text-slate-200">
                  Strateji Seçim Politikası
                </label>
                <select
                  id="exploration-mode-select"
                  value={settings.explorationMode}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      explorationMode: e.target.value as 'greedy' | 'adaptive',
                    })
                  }
                  className="w-full bg-[#0B101B] text-slate-100 text-xs px-3 py-2.5 rounded-lg border border-white/[0.1] focus:outline-none focus:border-sky-400/60"
                >
                  <option value="adaptive">
                    Uyarlanabilir (Kural + Q-Table dengeli seçim)
                  </option>
                  <option value="greedy">
                    Saf Q-Table (Her zaman en yüksek XP puanlı strateji)
                  </option>
                </select>
              </div>

              <div className="p-3.5 rounded-lg bg-[#0B101B] border border-white/[0.08] flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-slate-200">
                    Q-Table Puanlarını Sıfırla
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Tüm duyguların strateji XP değerlerini başlangıç puanlarına döndürür.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onResetAllQTable}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-amber-200 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-400/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sıfırla</span>
                </button>
              </div>
            </>
          )}

          {activeTab === 'data' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-lg bg-[#0B101B] border border-white/[0.08] flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-slate-200">
                    Tüm Verileri JSON Olarak Dışa Aktar
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Sohbet geçmişi, profil, kurallar ve Q-Table puanlarınızı tek dosyada indirin.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onExportData}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-sky-200 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-400/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>JSON İndir</span>
                </button>
              </div>

              <div className="p-3.5 rounded-lg bg-[#0B101B] border border-white/[0.08] flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-slate-200">
                    Davranış Kurallarını Varsayılana Döndür
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Eklediğiniz özel kuralları kaldırır ve 6 temel kuralı geri yükler.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onResetRules}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-200 bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Kuralları Sıfırla</span>
                </button>
              </div>

              <div className="p-3.5 rounded-lg bg-[#0B101B] border border-red-500/20 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-red-200">
                    Tüm Sohbet Geçmişini Temizle
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Kayıtlı tüm konuşmaları siler ve temiz bir oturum başlatır.
                  </div>
                </div>
                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-red-200 bg-red-500/10 hover:bg-red-500/20 border border-red-400/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Geçmişi Sil</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllSessions();
                      setConfirmClear(false);
                      onClose();
                    }}
                    className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-950 bg-red-400 hover:bg-red-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Eminim, Sil
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-950 hover:bg-white transition-colors cursor-pointer"
            >
              Kaydet ve Kapat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
