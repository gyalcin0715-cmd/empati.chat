import {
  ChatMessage,
  EmotionResult,
  EmotionType,
  NlpAnalysis,
  QTable,
  RuleDefinition,
  RuleMatchResult,
  StrategyId,
  StrategyMeta,
  UserProfile,
} from '../types/chatbot';
import { generateContextualTurkishResponse } from './conversationContext';
import { foldTurkishAscii } from './turkishNlp';

export const STRATEGY_LIST: StrategyMeta[] = [
  {
    id: 'empati',
    label: 'Empati',
    shortDesc: 'Duyguyu anlayan, sıcak ve destekleyici yaklaşım',
  },
  {
    id: 'cozum',
    label: 'Çözüm Odaklılık',
    shortDesc: 'Adım adım aksiyon ve somut öneri sunan yaklaşım',
  },
  {
    id: 'mizah',
    label: 'Mizah',
    shortDesc: 'Hafifleten, gülümseten ve pozitif enerji katan yaklaşım',
  },
  {
    id: 'kisa',
    label: 'Kısa Cevap',
    shortDesc: 'Net, hızlı ve doğrudan öze inen yaklaşım',
  },
];

export const DEFAULT_RULES: RuleDefinition[] = [
  {
    id: 'rule-happy',
    number: 1,
    name: 'Pozitif Enerji Paylaşımı',
    emotion: 'Mutlu',
    triggerKeywords: [],
    directive: 'Neşeli, kutlayıcı ve kullanıcının heyecanını paylaşan dil aktif',
    preferredStrategy: 'empati',
    active: true,
  },
  {
    id: 'rule-sad',
    number: 2,
    name: 'Duygusal Destek Protokolü',
    emotion: 'Üzgün',
    triggerKeywords: [],
    directive: 'Empatik, yumuşak ve yargısız destekleyici dil aktif',
    preferredStrategy: 'empati',
    active: true,
  },
  {
    id: 'rule-angry',
    number: 3,
    name: 'Gerilim Azaltma & Çözüm',
    emotion: 'Öfkeli',
    triggerKeywords: [],
    directive: 'Sakinleştirici, savunmaya geçmeyen ve somut çözüm odaklı dil aktif',
    preferredStrategy: 'cozum',
    active: true,
  },
  {
    id: 'rule-anxious',
    number: 4,
    name: 'Güven ve Netlik Sağlama',
    emotion: 'Kaygılı',
    triggerKeywords: [],
    directive: 'Güven verici, karmaşayı azaltan ve adım adım rahatlatan dil aktif',
    preferredStrategy: 'empati',
    active: true,
  },
  {
    id: 'rule-curious',
    number: 5,
    name: 'Keşif & Açıklama Modu',
    emotion: 'Meraklı',
    triggerKeywords: [],
    directive: 'Açıklayıcı, örneklerle zenginleştirilmiş ve keşfi teşvik eden dil aktif',
    preferredStrategy: 'cozum',
    active: true,
  },
  {
    id: 'rule-neutral',
    number: 6,
    name: 'Dengeli İletişim Standardı',
    emotion: 'Nötr',
    triggerKeywords: [],
    directive: 'Net, akıcı ve doğrudan yardımcı iletişim tonu aktif',
    preferredStrategy: 'kisa',
    active: true,
  },
];

export function createInitialQTable(): QTable {
  return {
    Mutlu: { empati: 60, cozum: 45, mizah: 65, kisa: 40 },
    Üzgün: { empati: 70, cozum: 45, mizah: 25, kisa: 35 },
    Öfkeli: { empati: 55, cozum: 70, mizah: 20, kisa: 50 },
    Kaygılı: { empati: 68, cozum: 62, mizah: 25, kisa: 40 },
    Meraklı: { empati: 45, cozum: 72, mizah: 40, kisa: 55 },
    Nötr: { empati: 50, cozum: 55, mizah: 45, kisa: 65 },
  };
}

export function evaluateRuleEngine(
  nlp: NlpAnalysis,
  emotion: EmotionResult,
  rules: RuleDefinition[]
): RuleMatchResult {
  const activeRules = rules.filter((r) => r.active);
  const normalized = nlp.normalizedText;
  const folded = foldTurkishAscii(normalized);

  // Priority 1: Custom or keyword-triggered rule matching user text
  for (const rule of activeRules) {
    if (rule.triggerKeywords.length > 0) {
      const matchedKw = rule.triggerKeywords.find((kw) => {
        const cleanKw = kw.toLocaleLowerCase('tr-TR').trim();
        if (!cleanKw) return false;
        return normalized.includes(cleanKw) || folded.includes(foldTurkishAscii(cleanKw));
      });
      if (matchedKw) {
        return {
          rule,
          matchReason: `Anahtar kelime eşleşmesi ("${matchedKw}") nedeniyle öncelikli tetiklendi.`,
        };
      }
    }
  }

  // Priority 2: Active rule matching dominant emotion (prefer custom rules first if any)
  const customEmotionRule = activeRules.find(
    (r) => r.isCustom && r.emotion === emotion.dominant
  );
  if (customEmotionRule) {
    return {
      rule: customEmotionRule,
      matchReason: `"${emotion.dominant}" duygu durumu için özel tanımlı kural eşleşti.`,
    };
  }

  const standardEmotionRule = activeRules.find(
    (r) => r.emotion === emotion.dominant
  );
  if (standardEmotionRule) {
    return {
      rule: standardEmotionRule,
      matchReason: `Baskın duygu "${emotion.dominant}" (%${emotion.confidence}) eşleşmesiyle tetiklendi.`,
    };
  }

  // Fallback
  const fallback = activeRules[0] ?? DEFAULT_RULES[5];
  return {
    rule: fallback,
    matchReason: 'Varsayılan genel iletişim kuralı uygulandı.',
  };
}

export function selectStrategy(
  emotion: EmotionType,
  qTable: QTable,
  rule: RuleDefinition,
  rejectedStrategies: StrategyId[] = [],
  explorationMode: 'greedy' | 'adaptive' = 'adaptive'
): { strategy: StrategyId; reason: string } {
  const scores = qTable[emotion];
  const strategies = (Object.keys(scores) as StrategyId[]).map((id) => ({
    id,
    score: scores[id],
  }));

  // Filter out strategies explicitly downvoted in the recent turn if alternatives exist
  const available = strategies.filter((s) => !rejectedStrategies.includes(s.id));
  const pool = available.length > 0 ? available : strategies;

  // Sort descending by Q-score; tie-break by rule's preferredStrategy
  pool.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.id === rule.preferredStrategy) return -1;
    if (b.id === rule.preferredStrategy) return 1;
    return 0;
  });

  const best = pool[0];
  const preferredScore = scores[rule.preferredStrategy];
  const bestLabel = STRATEGY_LIST.find((s) => s.id === best.id)?.label ?? best.id;

  // In adaptive mode, if user hasn't downvoted preferredStrategy and it is tied or ahead, highlight rule synergy
  if (
    explorationMode === 'adaptive' &&
    !rejectedStrategies.includes(rule.preferredStrategy) &&
    preferredScore >= best.score - 4
  ) {
    const prefLabel =
      STRATEGY_LIST.find((s) => s.id === rule.preferredStrategy)?.label ??
      rule.preferredStrategy;
    return {
      strategy: rule.preferredStrategy,
      reason: `Kural #${rule.number} tercihi ve Q-Table skoru (${preferredScore} XP) uyumlu olduğu için "${prefLabel}" seçildi.`,
    };
  }

  if (rejectedStrategies.length > 0 && rejectedStrategies.includes(rule.preferredStrategy)) {
    return {
      strategy: best.id,
      reason: `Önceki olumsuz geri bildirim sonrası Q-Table en yüksek alternatif olan "${bestLabel}" (${best.score} XP) stratejisine geçiş yaptı.`,
    };
  }

  return {
    strategy: best.id,
    reason: `Q-Table üzerinde "${emotion}" duygusu için en yüksek puana (${best.score} XP) sahip "${bestLabel}" stratejisi seçildi.`,
  };
}

export function applyRlFeedback(
  qTable: QTable,
  emotion: EmotionType,
  strategy: StrategyId,
  delta: number
): {
  updatedQTable: QTable;
  previousScore: number;
  newScore: number;
} {
  const currentEmotionScores = qTable[emotion];
  const previousScore = currentEmotionScores[strategy];
  const newScore = Math.max(0, Math.min(100, previousScore + delta));

  const updatedQTable: QTable = {
    ...qTable,
    [emotion]: {
      ...currentEmotionScores,
      [strategy]: newScore,
    },
  };

  return {
    updatedQTable,
    previousScore,
    newScore,
  };
}

export function generateLocalResponse(params: {
  userText: string;
  nlp: NlpAnalysis;
  emotion: EmotionResult;
  rule: RuleDefinition;
  strategy: StrategyId;
  history?: ChatMessage[];
  userProfile?: UserProfile;
  hasAttachment?: boolean;
}): string {
  return generateContextualTurkishResponse({
    userText: params.userText,
    nlp: params.nlp,
    emotion: params.emotion,
    rule: params.rule,
    strategy: params.strategy,
    history: params.history ?? [],
    userProfile: params.userProfile,
    hasAttachment: params.hasAttachment,
  });
}
