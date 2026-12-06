import React from 'react';
import { RotateCcw } from 'lucide-react';
import { EMOTION_THEMES, STRATEGY_LABELS } from '../constants/emotions';
import { STRATEGY_LIST } from '../engine/ruleAndRlEngine';
import { EmotionType, LearningEvent, QTable } from '../types/chatbot';

interface QTableOverviewProps {
  qTable: QTable;
  activeEmotion: EmotionType;
  learningEvents: LearningEvent[];
  onResetQTable: () => void;
}

const EMOTIONS: EmotionType[] = [
  'Mutlu',
  'Üzgün',
  'Öfkeli',
  'Kaygılı',
  'Meraklı',
  'Nötr',
];

export const QTableOverview: React.FC<QTableOverviewProps> = ({
  qTable,
  activeEmotion,
  learningEvents,
  onResetQTable,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-100">
            Q-Table Pekiştirme Matrisi
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Her duygu durumu için yanıt stratejilerinin güncel XP puanları (0–100).
          </p>
        </div>
        <button
          type="button"
          onClick={onResetQTable}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>XP Sıfırla</span>
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#111827]">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-white/[0.08] text-slate-400">
              <th className="py-3 px-4 font-medium">Duygu</th>
              {STRATEGY_LIST.map((s) => (
                <th key={s.id} className="py-3 px-3 font-medium text-right whitespace-nowrap">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {EMOTIONS.map((em) => {
              const row = qTable[em];
              const maxScore = Math.max(...Object.values(row));
              const theme = EMOTION_THEMES[em];
              const isCurrent = em === activeEmotion;

              return (
                <tr
                  key={em}
                  className={isCurrent ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'}
                >
                  <td className="py-2.5 px-4 font-medium whitespace-nowrap">
                    <span className={theme.textClass}>{em}</span>
                    {isCurrent && (
                      <span className="ml-2 text-[10px] font-mono text-slate-400">
                        (Aktif)
                      </span>
                    )}
                  </td>
                  {STRATEGY_LIST.map((st) => {
                    const score = row[st.id];
                    const isBest = score === maxScore;
                    return (
                      <td
                        key={st.id}
                        className={`py-2.5 px-3 text-right font-mono tabular-nums ${
                          isBest ? 'text-slate-100 font-semibold' : 'text-slate-400'
                        }`}
                      >
                        {score} XP
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Learning History */}
      <div>
        <h4 className="text-xs font-semibold text-slate-300 mb-2.5">
          Son Geri Bildirim Güncellemeleri
        </h4>
        {learningEvents.length === 0 ? (
          <div className="p-4 rounded-xl border border-white/[0.08] bg-[#111827] text-xs text-slate-400">
            Henüz geri bildirim verilmedi. Sohbet penceresindeki bir cevabın altında 👍 veya 👎 butonuna tıklayarak Q-Table öğrenimini başlatabilirsiniz.
          </div>
        ) : (
          <div className="space-y-2">
            {learningEvents.slice(0, 8).map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border border-white/[0.08] bg-[#111827] text-xs"
              >
                <div className="flex items-center gap-2 min-w-0 truncate">
                  <span className={EMOTION_THEMES[ev.emotion].textClass}>
                    {ev.emotion}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-200 truncate">
                    {STRATEGY_LABELS[ev.strategy]}
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono tabular-nums shrink-0">
                  <span className="text-slate-400">
                    {ev.previousScore} → {ev.newScore} XP
                  </span>
                  <span
                    className={
                      ev.delta > 0 ? 'text-emerald-300 font-semibold' : 'text-amber-300 font-semibold'
                    }
                  >
                    {ev.delta > 0 ? `+${ev.delta}` : ev.delta}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
