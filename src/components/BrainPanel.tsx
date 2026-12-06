import React from 'react';
import {
  Activity,
  Brain,
  GitBranch,
  Layers,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { EMOTION_THEMES, STRATEGY_LABELS } from '../constants/emotions';
import { STRATEGY_LIST } from '../engine/ruleAndRlEngine';
import {
  BrainSnapshot,
  EmotionType,
  LearningEvent,
  QTable,
  RuleDefinition,
} from '../types/chatbot';
import { BrainTab } from './TopBar';
import { RuleEditor } from './RuleEditor';
import { QTableOverview } from './QTableOverview';

interface BrainPanelProps {
  activeTab: BrainTab;
  onSelectTab: (tab: BrainTab) => void;
  snapshot: BrainSnapshot | null;
  activeEmotion: EmotionType;
  qTable: QTable;
  rules: RuleDefinition[];
  learningEvents: LearningEvent[];
  onUpdateRule: (rule: RuleDefinition) => void;
  onAddRule: (rule: Omit<RuleDefinition, 'id' | 'number'>) => void;
  onDeleteRule: (id: string) => void;
  onResetRules: () => void;
  onResetQTable: () => void;
}

export const BrainPanel: React.FC<BrainPanelProps> = ({
  activeTab,
  onSelectTab,
  snapshot,
  activeEmotion,
  qTable,
  rules,
  learningEvents,
  onUpdateRule,
  onAddRule,
  onDeleteRule,
  onResetRules,
  onResetQTable,
}) => {
  const theme = EMOTION_THEMES[activeEmotion];
  const currentQScores = qTable[activeEmotion];

  return (
    <aside
      aria-label="Canlı Beyin ve Analiz Paneli"
      data-testid="brain-panel"
      className="flex flex-col h-full min-h-0 rounded-xl border border-white/[0.08] bg-[#0D131F] overflow-hidden"
    >
      {/* Right panel header with segmented tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/[0.08] bg-[#0B101B] shrink-0">
        <div className="flex items-center gap-2.5">
          <Brain
            className="w-4 h-4 shrink-0"
            style={{ color: theme.accentHex }}
            aria-hidden="true"
          />
          <h2 className="font-display text-sm font-semibold text-slate-100 whitespace-nowrap">
            Canlı Beyin & Analiz Paneli
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Analiz paneli sekmeleri"
          className="flex items-center gap-1 p-1 rounded-lg bg-[#121A2A] border border-white/[0.06]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'live'}
            onClick={() => onSelectTab('live')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'live'
                ? 'bg-slate-800 text-slate-50 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            4 Aşamalı Analiz
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'rules'}
            onClick={() => onSelectTab('rules')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'rules'
                ? 'bg-slate-800 text-slate-50 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Kuralları Düzenle
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'qtable'}
            onClick={() => onSelectTab('qtable')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'qtable'
                ? 'bg-slate-800 text-slate-50 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Q-Tablosu
          </button>
        </div>
      </div>

      {/* Scrollable panel body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {activeTab === 'rules' ? (
          <RuleEditor
            rules={rules}
            onUpdateRule={onUpdateRule}
            onAddRule={onAddRule}
            onDeleteRule={onDeleteRule}
            onResetRules={onResetRules}
          />
        ) : activeTab === 'qtable' ? (
          <QTableOverview
            qTable={qTable}
            activeEmotion={activeEmotion}
            learningEvents={learningEvents}
            onResetQTable={onResetQTable}
          />
        ) : !snapshot ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl border border-white/[0.08] bg-[#111827]">
              <h3 className="font-display text-sm font-semibold text-slate-100">
                Analiz Motoru Hazır
              </h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Soldaki sohbet alanından bir mesaj gönderdiğinizde ya da hızlı test duygu butonlarından birine tıkladığınızda; NLP çıkarımı, duygu skoru, tetiklenen kural ve Q-Table strateji puanları burada gerçek zamanlı güncellenir.
              </p>
            </div>

            {/* Still show baseline Q-Table for current Nötr emotion so Module 4 is tangible */}
            <div className="p-4 rounded-xl border border-white/[0.08] bg-[#111827] space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">
                  Başlangıç Q-Table Strateji Puanları (Nötr)
                </span>
                <span className="font-mono text-slate-400 tabular-nums">
                  0 – 100 XP
                </span>
              </div>
              <div className="space-y-2.5">
                {STRATEGY_LIST.map((st) => {
                  const val = currentQScores[st.id];
                  return (
                    <div key={st.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-300">{st.label}</span>
                        <span className="font-mono text-slate-300 tabular-nums">
                          {val} XP
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-800/90 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-slate-400 transition-all duration-300"
                          style={{ width: `${val}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* MODÜL 1: NLP (Doğal Dil Anlama) */}
            <section
              aria-labelledby="module-nlp-title"
              data-testid="module-nlp"
              className="p-3.5 rounded-xl border border-white/[0.08] bg-[#111827] space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers
                    className="w-4 h-4 text-slate-300 shrink-0"
                    aria-hidden="true"
                  />
                  <h3
                    id="module-nlp-title"
                    className="font-display text-xs font-semibold text-slate-100"
                  >
                    1. Modül — NLP (Doğal Dil Anlama)
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                  {snapshot.nlp.tokens.length} kelime
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="px-2.5 py-2 rounded-lg bg-[#0B101B] border border-white/[0.06] flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400">Niyet</span>
                  <span
                    data-testid="nlp-intent"
                    className="font-mono text-xs font-semibold text-slate-100 px-2 py-0.5 rounded bg-white/[0.06] border border-white/[0.1]"
                  >
                    {snapshot.nlp.intent}
                  </span>
                </div>

                <div className="px-2.5 py-2 rounded-lg bg-[#0B101B] border border-white/[0.06] flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400">Ton</span>
                  <span
                    data-testid="nlp-tone"
                    className="font-mono text-xs font-semibold text-slate-100 px-2 py-0.5 rounded bg-white/[0.06] border border-white/[0.1]"
                  >
                    {snapshot.nlp.tone}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5" data-testid="nlp-keywords">
                <span className="text-[11px] text-slate-400 mr-1">
                  Anahtar Kelimeler:
                </span>
                {snapshot.nlp.keywords.length > 0 ? (
                  snapshot.nlp.keywords.map((kw) => (
                    <code
                      key={kw}
                      className="px-2 py-0.5 rounded text-xs font-mono text-sky-200 bg-sky-500/10 border border-sky-400/20"
                    >
                      {kw}
                    </code>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">
                    Belirgin kelime yok
                  </span>
                )}
                {snapshot.nlp.hasNegation && (
                  <code className="px-2 py-0.5 rounded text-xs font-mono text-amber-200 bg-amber-500/10 border border-amber-400/20">
                    olumsuzlama-eki
                  </code>
                )}
              </div>
            </section>

            {/* MODÜL 2: Duygu Analizi */}
            <section
              aria-labelledby="module-emotion-title"
              data-testid="module-emotion"
              style={{ borderColor: theme.borderTint }}
              className="p-3.5 rounded-xl border bg-[#111827] space-y-2.5 transition-colors duration-300"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity
                    className="w-4 h-4 shrink-0"
                    style={{ color: theme.accentHex }}
                    aria-hidden="true"
                  />
                  <h3
                    id="module-emotion-title"
                    className="font-display text-xs font-semibold text-slate-100"
                  >
                    2. Modül — Duygu Analizi (Sentiment)
                  </h3>
                </div>
                <span
                  data-testid="emotion-confidence"
                  style={{ color: theme.accentHex }}
                  className="text-xs font-mono font-semibold tabular-nums"
                >
                  %{snapshot.emotion.confidence} Güven
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-[11px] text-slate-400">Baskın:</span>
                  <span
                    data-testid="emotion-dominant"
                    style={{ color: theme.accentHex }}
                    className="font-display text-lg font-bold"
                  >
                    {snapshot.emotion.dominant}
                  </span>
                </div>
                <div className="text-right text-[11px] text-slate-400 truncate">
                  {snapshot.emotion.matchedSignals.length > 0 && (
                    <span>
                      Sinyaller:{' '}
                      <span className="font-mono text-slate-200">
                        {snapshot.emotion.matchedSignals.slice(0, 3).join(', ')}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                {snapshot.emotion.distribution.slice(0, 3).map((item) => {
                  const itemTheme = EMOTION_THEMES[item.emotion];
                  return (
                    <div key={item.emotion} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-300">{item.emotion}</span>
                        <span className="font-mono text-slate-300 tabular-nums">
                          %{item.percentage}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800/90 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${itemTheme.barClass}`}
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* MODÜL 3: Kural Tabanlı Sistem */}
            <section
              aria-labelledby="module-rule-title"
              data-testid="module-rule"
              className="p-3.5 rounded-xl border border-white/[0.08] bg-[#111827] space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <GitBranch
                    className="w-4 h-4 text-slate-300 shrink-0"
                    aria-hidden="true"
                  />
                  <h3
                    id="module-rule-title"
                    className="font-display text-xs font-semibold text-slate-100"
                  >
                    3. Modül — Kural Tabanlı Sistem
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTab('rules')}
                  className="text-xs text-sky-300 hover:text-sky-200 underline underline-offset-2 cursor-pointer whitespace-nowrap"
                >
                  Kuralı Düzenle
                </button>
              </div>

              <div className="px-3 py-2.5 rounded-lg bg-[#0B101B] border border-white/[0.06] space-y-1">
                <div
                  data-testid="triggered-rule-title"
                  className="text-xs font-semibold text-slate-100 leading-snug"
                >
                  Kural #{snapshot.ruleMatch.rule.number} Tetiklendi:{' '}
                  <span style={{ color: theme.accentHex }}>
                    Kullanıcı {snapshot.ruleMatch.rule.emotion.toLocaleLowerCase('tr-TR')}
                  </span>{' '}
                  → {snapshot.ruleMatch.rule.directive}
                </div>
                <p className="text-[11px] text-slate-400">
                  {snapshot.ruleMatch.matchReason}
                </p>
              </div>
            </section>

            {/* MODÜL 4: Pekiştirmeli Öğrenme (RL / Q-Table Simülasyonu) */}
            <section
              aria-labelledby="module-rl-title"
              data-testid="module-rl"
              className="p-3.5 rounded-xl border border-white/[0.08] bg-[#111827] space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <TrendingUp
                    className="w-4 h-4 shrink-0"
                    style={{ color: theme.accentHex }}
                    aria-hidden="true"
                  />
                  <h3
                    id="module-rl-title"
                    className="font-display text-xs font-semibold text-slate-100"
                  >
                    4. Modül — Pekiştirmeli Öğrenme (Q-Table)
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  Duygu: {snapshot.emotion.dominant}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {STRATEGY_LIST.map((st) => {
                  const score = currentQScores[st.id];
                  const isSelected = snapshot.selectedStrategy === st.id;
                  return (
                    <div
                      key={st.id}
                      data-testid={`rl-strategy-${st.id}`}
                      className={`p-2 rounded-lg border transition-colors ${
                        isSelected
                          ? 'bg-white/[0.05] border-white/[0.16]'
                          : 'bg-[#0B101B]/60 border-white/[0.04]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] mb-1 gap-1">
                        <div className="flex items-center gap-1 min-w-0">
                          <span
                            className={`truncate ${
                              isSelected
                                ? 'font-semibold text-slate-50'
                                : 'text-slate-300'
                            }`}
                          >
                            {st.label}
                          </span>
                          {isSelected && (
                            <Sparkles
                              className="w-3 h-3 shrink-0"
                              style={{ color: theme.accentHex }}
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <span
                          data-testid={`rl-score-${st.id}`}
                          className="font-mono text-[11px] text-slate-200 tabular-nums shrink-0"
                        >
                          {score} XP
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800/90 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isSelected ? theme.barClass : 'bg-slate-600'
                          }`}
                          style={{ width: `${score}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-slate-400 leading-snug pt-1 border-t border-white/[0.06]">
                {snapshot.strategyReason}
              </p>
            </section>
          </>
        )}
      </div>
    </aside>
  );
};
