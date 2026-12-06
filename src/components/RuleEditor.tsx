import React, { useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { EMOTION_THEMES, STRATEGY_LABELS } from '../constants/emotions';
import { STRATEGY_LIST } from '../engine/ruleAndRlEngine';
import { EmotionType, RuleDefinition, StrategyId } from '../types/chatbot';

interface RuleEditorProps {
  rules: RuleDefinition[];
  onUpdateRule: (rule: RuleDefinition) => void;
  onAddRule: (rule: Omit<RuleDefinition, 'id' | 'number'>) => void;
  onDeleteRule: (id: string) => void;
  onResetRules: () => void;
}

const EMOTIONS: EmotionType[] = [
  'Mutlu',
  'Üzgün',
  'Öfkeli',
  'Kaygılı',
  'Meraklı',
  'Nötr',
];

export const RuleEditor: React.FC<RuleEditorProps> = ({
  rules,
  onUpdateRule,
  onAddRule,
  onDeleteRule,
  onResetRules,
}) => {
  const [name, setName] = useState('');
  const [emotion, setEmotion] = useState<EmotionType>('Kaygılı');
  const [keywordsInput, setKeywordsInput] = useState('');
  const [directive, setDirective] = useState('');
  const [preferredStrategy, setPreferredStrategy] = useState<StrategyId>('empati');
  const [formError, setFormError] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !directive.trim()) {
      setFormError('Kural adı ve davranış yönergesi zorunludur.');
      return;
    }

    const triggerKeywords = keywordsInput
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);

    onAddRule({
      name: name.trim(),
      emotion,
      triggerKeywords,
      directive: directive.trim(),
      preferredStrategy,
      active: true,
      isCustom: true,
    });

    setName('');
    setKeywordsInput('');
    setDirective('');
    setFormError('');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-100">
            Davranış Kuralları Yönetimi
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Tetikleyici kelimeler veya duygular için botun üslup kurallarını düzenleyin.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetRules}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Varsayılanlara Dön</span>
        </button>
      </div>

      {/* Add New Custom Rule Form */}
      <form
        onSubmit={handleCreate}
        className="p-4 rounded-xl border border-white/[0.08] bg-[#111827] space-y-3"
      >
        <div className="text-xs font-semibold text-slate-200">
          Yeni Özel Kural Ekle
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="new-rule-name" className="block text-xs text-slate-400 mb-1">
              Kural Adı
            </label>
            <input
              id="new-rule-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Örn: Sınav Stresi Desteği"
              className="w-full bg-[#0B101B] text-slate-100 placeholder-slate-500 text-xs px-3 py-2 rounded-lg border border-white/[0.1] focus:outline-none focus:border-sky-400/60"
            />
          </div>

          <div>
            <label htmlFor="new-rule-emotion" className="block text-xs text-slate-400 mb-1">
              Hedef Duygu
            </label>
            <select
              id="new-rule-emotion"
              value={emotion}
              onChange={(e) => setEmotion(e.target.value as EmotionType)}
              className="w-full bg-[#0B101B] text-slate-100 text-xs px-3 py-2 rounded-lg border border-white/[0.1] focus:outline-none focus:border-sky-400/60"
            >
              {EMOTIONS.map((em) => (
                <option key={em} value={em}>
                  {em}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="new-rule-keywords" className="block text-xs text-slate-400 mb-1">
              Anahtar Kelimeler (virgülle, opsiyonel)
            </label>
            <input
              id="new-rule-keywords"
              type="text"
              value={keywordsInput}
              onChange={(e) => setKeywordsInput(e.target.value)}
              placeholder="Örn: sınav, mülakat, proje"
              className="w-full bg-[#0B101B] text-slate-100 placeholder-slate-500 text-xs px-3 py-2 rounded-lg border border-white/[0.1] focus:outline-none focus:border-sky-400/60"
            />
          </div>

          <div>
            <label htmlFor="new-rule-strategy" className="block text-xs text-slate-400 mb-1">
              Öncelikli Strateji
            </label>
            <select
              id="new-rule-strategy"
              value={preferredStrategy}
              onChange={(e) => setPreferredStrategy(e.target.value as StrategyId)}
              className="w-full bg-[#0B101B] text-slate-100 text-xs px-3 py-2 rounded-lg border border-white/[0.1] focus:outline-none focus:border-sky-400/60"
            >
              {STRATEGY_LIST.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="new-rule-directive" className="block text-xs text-slate-400 mb-1">
            Davranış Yönergesi
          </label>
          <input
            id="new-rule-directive"
            type="text"
            value={directive}
            onChange={(e) => setDirective(e.target.value)}
            placeholder="Örn: Kullanıcı sınav stresi yaşıyor -> Adım adım sakinleştirici plan sun"
            className="w-full bg-[#0B101B] text-slate-100 placeholder-slate-500 text-xs px-3 py-2 rounded-lg border border-white/[0.1] focus:outline-none focus:border-sky-400/60"
          />
        </div>

        {formError && (
          <p className="text-xs text-red-400" role="alert">
            {formError}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-sky-400 text-slate-950 hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kural Ekle</span>
          </button>
        </div>
      </form>

      {/* Existing Rules List */}
      <div className="space-y-3">
        {rules.map((rule) => {
          const rTheme = EMOTION_THEMES[rule.emotion];
          return (
            <div
              key={rule.id}
              className={`p-4 rounded-xl border transition-colors ${
                rule.active
                  ? 'bg-[#111827] border-white/[0.08]'
                  : 'bg-[#0B101B] border-white/[0.04] opacity-65'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-slate-200">
                      Kural #{rule.number}
                    </span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span className="font-medium text-slate-100">{rule.name}</span>
                    <span aria-hidden="true" className="text-slate-600">
                      ·
                    </span>
                    <span className={rTheme.textClass}>{rule.emotion}</span>
                    {rule.isCustom && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span className="text-cyan-300 font-mono">Özel</span>
                      </>
                    )}
                  </div>

                  {rule.triggerKeywords.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                      <span>Tetikleyiciler:</span>
                      {rule.triggerKeywords.map((kw) => (
                        <code
                          key={kw}
                          className="px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-slate-200 font-mono"
                        >
                          {kw}
                        </code>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onUpdateRule({ ...rule, active: !rule.active })}
                    className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      rule.active
                        ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300'
                        : 'bg-white/[0.03] border-white/[0.08] text-slate-400'
                    }`}
                  >
                    {rule.active ? 'Aktif' : 'Pasif'}
                  </button>

                  {rule.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteRule(rule.id)}
                      aria-label={`Kural #${rule.number} (${rule.name}) sil`}
                      className="p-1.5 rounded text-slate-400 hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2">
                  <label
                    htmlFor={`rule-dir-${rule.id}`}
                    className="block text-[11px] text-slate-400 mb-1"
                  >
                    Davranış Yönergesi
                  </label>
                  <input
                    id={`rule-dir-${rule.id}`}
                    type="text"
                    value={rule.directive}
                    onChange={(e) =>
                      onUpdateRule({ ...rule, directive: e.target.value })
                    }
                    className="w-full bg-[#0B101B] text-slate-200 text-xs px-2.5 py-1.5 rounded border border-white/[0.08] focus:outline-none focus:border-sky-400/60"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`rule-strat-${rule.id}`}
                    className="block text-[11px] text-slate-400 mb-1"
                  >
                    Tercih Edilen Strateji
                  </label>
                  <select
                    id={`rule-strat-${rule.id}`}
                    value={rule.preferredStrategy}
                    onChange={(e) =>
                      onUpdateRule({
                        ...rule,
                        preferredStrategy: e.target.value as StrategyId,
                      })
                    }
                    className="w-full bg-[#0B101B] text-slate-200 text-xs px-2.5 py-1.5 rounded border border-white/[0.08] focus:outline-none focus:border-sky-400/60"
                  >
                    {STRATEGY_LIST.map((st) => (
                      <option key={st.id} value={st.id}>
                        {STRATEGY_LABELS[st.id]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
