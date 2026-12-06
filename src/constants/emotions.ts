import { EmotionType, StrategyId } from '../types/chatbot';

export interface EmotionTheme {
  emotion: EmotionType;
  label: string;
  accentHex: string;
  secondaryHex: string;
  surfaceTint: string;
  borderTint: string;
  textClass: string;
  barClass: string;
  subtleGlow: string;
  description: string;
}

export const EMOTION_THEMES: Record<EmotionType, EmotionTheme> = {
  Mutlu: {
    emotion: 'Mutlu',
    label: 'Mutlu',
    accentHex: '#34D399',
    secondaryHex: '#FBBF24',
    surfaceTint: 'rgba(16, 185, 129, 0.08)',
    borderTint: 'rgba(52, 211, 153, 0.35)',
    textClass: 'text-emerald-300',
    barClass: 'bg-gradient-to-r from-amber-400 to-emerald-400',
    subtleGlow: '0 0 40px -12px rgba(52, 211, 153, 0.25)',
    description: 'Pozitif, enerjik ve neşeli duygu durumu',
  },
  Üzgün: {
    emotion: 'Üzgün',
    label: 'Üzgün',
    accentHex: '#38BDF8',
    secondaryHex: '#60A5FA',
    surfaceTint: 'rgba(56, 189, 248, 0.08)',
    borderTint: 'rgba(56, 189, 248, 0.35)',
    textClass: 'text-sky-300',
    barClass: 'bg-sky-400',
    subtleGlow: '0 0 40px -12px rgba(56, 189, 248, 0.25)',
    description: 'Düşük enerji, kırılganlık veya hüzün sinyali',
  },
  Öfkeli: {
    emotion: 'Öfkeli',
    label: 'Öfkeli',
    accentHex: '#2DD4BF',
    secondaryHex: '#A78BFA',
    surfaceTint: 'rgba(45, 212, 191, 0.08)',
    borderTint: 'rgba(45, 212, 191, 0.35)',
    textClass: 'text-teal-300',
    barClass: 'bg-gradient-to-r from-teal-400 to-violet-400',
    subtleGlow: '0 0 40px -12px rgba(45, 212, 191, 0.25)',
    description: 'Gerginlik algılandı — sakinleştirici turkuaz/mor mod aktif',
  },
  Kaygılı: {
    emotion: 'Kaygılı',
    label: 'Kaygılı',
    accentHex: '#818CF8',
    secondaryHex: '#A5B4FC',
    surfaceTint: 'rgba(129, 140, 248, 0.08)',
    borderTint: 'rgba(129, 140, 248, 0.35)',
    textClass: 'text-indigo-300',
    barClass: 'bg-indigo-400',
    subtleGlow: '0 0 40px -12px rgba(129, 140, 248, 0.25)',
    description: 'Endişe veya belirsizlik kaynaklı stres sinyali',
  },
  Meraklı: {
    emotion: 'Meraklı',
    label: 'Meraklı',
    accentHex: '#22D3EE',
    secondaryHex: '#38BDF8',
    surfaceTint: 'rgba(34, 211, 238, 0.08)',
    borderTint: 'rgba(34, 211, 238, 0.35)',
    textClass: 'text-cyan-300',
    barClass: 'bg-cyan-400',
    subtleGlow: '0 0 40px -12px rgba(34, 211, 238, 0.25)',
    description: 'Araştırmacı, sorgulayıcı ve keşif odaklı durum',
  },
  Nötr: {
    emotion: 'Nötr',
    label: 'Nötr',
    accentHex: '#94A3B8',
    secondaryHex: '#64748B',
    surfaceTint: 'rgba(148, 163, 184, 0.07)',
    borderTint: 'rgba(148, 163, 184, 0.28)',
    textClass: 'text-slate-300',
    barClass: 'bg-slate-400',
    subtleGlow: '0 0 40px -12px rgba(148, 163, 184, 0.16)',
    description: 'Dengeli ve bilgi odaklı iletişim durumu',
  },
};

export const QUICK_EMOTION_PROMPTS: Array<{
  label: string;
  text: string;
  emotionHint: EmotionType;
}> = [
  {
    label: 'Çok mutluyum!',
    text: 'Çok mutluyum! Bugün harika bir haber aldım.',
    emotionHint: 'Mutlu',
  },
  {
    label: 'Bugün moralim çok bozuk...',
    text: 'Bugün moralim çok bozuk...',
    emotionHint: 'Üzgün',
  },
  {
    label: 'Bu sistem neden çalışmıyor, çok sinirlendim!',
    text: 'Bu sistem neden çalışmıyor, çok sinirlendim!',
    emotionHint: 'Öfkeli',
  },
  {
    label: 'Bu konu nasıl çalışıyor merak ettim',
    text: 'Bu konu nasıl çalışıyor merak ettim?',
    emotionHint: 'Meraklı',
  },
  {
    label: 'Yarınki sınav yetişmeyecek diye endişeliyim',
    text: 'Yarınki sınav yetişmeyecek diye çok endişeliyim.',
    emotionHint: 'Kaygılı',
  },
];

export const STRATEGY_LABELS: Record<StrategyId, string> = {
  empati: 'Empati',
  cozum: 'Çözüm Odaklılık',
  mizah: 'Mizah',
  kisa: 'Kısa Cevap',
};
