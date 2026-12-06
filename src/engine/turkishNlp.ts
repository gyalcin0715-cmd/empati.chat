import {
  EmotionResult,
  EmotionScoreItem,
  EmotionType,
  IntentType,
  NlpAnalysis,
  ToneType,
} from '../types/chatbot';

const TURKISH_STOPWORDS = new Set([
  've', 'ile', 'bir', 'bu', 'şu', 'o', 'da', 'de', 'ki', 'ama', 'fakat',
  'lakin', 'ancak', 'için', 'gibi', 'kadar', 'çok', 'az', 'daha', 'en',
  'ben', 'sen', 'biz', 'siz', 'onlar', 'bana', 'sana', 'beni', 'seni',
  'benim', 'senin', 'bizim', 'veya', 'ya', 'hem', 'ne', 'mi', 'mı', 'mu',
  'mü', 'var', 'yok', 'olan', 'olarak', 'diye', 'her', 'hiç', 'şey',
  'bugün', 'şimdi', 'artık', 'böyle', 'şöyle', 'öyle', 'nasıl', 'neden',
  'niçin', 'acaba', 'ise', 'çünkü', 'zaten', 'bile', 'sadece', 'yalnızca',
  'ettim', 'oldu', 'oluyor', 'misin', 'mısın', 'musun', 'müsün', 'gerçekten',
]);

const NEGATION_TERMS = [
  'değil', 'degil', 'yok', 'hiç', 'hic', 'olmadı', 'olmadi', 'olmuyor',
  'istemiyorum', 'sevmiyorum', 'yapamıyorum', 'yapamiyorum', 'calismiyor',
  'çalışmıyor', 'bitmiyor', 'geçmiyor', 'gecmiyor',
];

const INTENSIFIER_TERMS = [
  'çok', 'cok', 'aşırı', 'asiri', 'fazla', 'inanılmaz', 'inanilmaz',
  'gerçekten', 'gercekten', 'kesinlikle', 'tamamen', 'son derece', 'oldukça',
  'berbat', 'harika', 'muhteşem', 'muhtesem',
];

interface LexiconEntry {
  stem: string;
  weight: number;
  label?: string;
}

const EMOTION_LEXICON: Record<Exclude<EmotionType, 'Nötr'>, LexiconEntry[]> = {
  Mutlu: [
    { stem: 'mutlu', weight: 3.4 },
    { stem: 'sevinç', weight: 3.2 },
    { stem: 'sevinc', weight: 3.2 },
    { stem: 'sevindim', weight: 3.2 },
    { stem: 'harika', weight: 3.0 },
    { stem: 'süper', weight: 2.8 },
    { stem: 'super', weight: 2.8 },
    { stem: 'muhteşem', weight: 3.2 },
    { stem: 'muhtesem', weight: 3.2 },
    { stem: 'şahane', weight: 3.0 },
    { stem: 'sahane', weight: 3.0 },
    { stem: 'mükemmel', weight: 3.0 },
    { stem: 'mukemmel', weight: 3.0 },
    { stem: 'keyifli', weight: 2.6 },
    { stem: 'keyfim yerinde', weight: 3.2 },
    { stem: 'güzel', weight: 2.0 },
    { stem: 'guzel', weight: 2.0 },
    { stem: 'başardım', weight: 3.5 },
    { stem: 'basardim', weight: 3.5 },
    { stem: 'kazandım', weight: 3.3 },
    { stem: 'kazandim', weight: 3.3 },
    { stem: 'bayıldım', weight: 2.9 },
    { stem: 'teşekkür', weight: 2.1 },
    { stem: 'tesekkur', weight: 2.1 },
    { stem: 'huzurlu', weight: 2.5 },
    { stem: 'heyecanlı', weight: 2.4 },
    { stem: 'enerjik', weight: 2.3 },
    { stem: 'gülümsüyorum', weight: 2.8 },
    { stem: 'iyiyim', weight: 2.5 },
    { stem: 'iyi hissediyorum', weight: 3.0 },
    { stem: 'bravo', weight: 2.5 },
    { stem: 'kutluyorum', weight: 2.6 },
    { stem: '😊', weight: 2.5 },
    { stem: '😄', weight: 2.6 },
    { stem: '🥳', weight: 3.0 },
    { stem: '🎉', weight: 2.8 },
    { stem: '❤️', weight: 2.2 },
  ],
  Üzgün: [
    { stem: 'üzgün', weight: 3.5 },
    { stem: 'uzgun', weight: 3.5 },
    { stem: 'üzüldüm', weight: 3.4 },
    { stem: 'uzuldum', weight: 3.4 },
    { stem: 'moralim bozuk', weight: 3.8 },
    { stem: 'canım sıkkın', weight: 3.4 },
    { stem: 'canim sikkin', weight: 3.4 },
    { stem: 'bozuk', weight: 2.2 },
    { stem: 'mutsuz', weight: 3.3 },
    { stem: 'ağl', weight: 3.2 },
    { stem: 'hüzün', weight: 3.1 },
    { stem: 'huzun', weight: 3.1 },
    { stem: 'yalnız', weight: 2.7 },
    { stem: 'yalniz', weight: 2.7 },
    { stem: 'kırgın', weight: 2.9 },
    { stem: 'kirgin', weight: 2.9 },
    { stem: 'hayal kırıklığı', weight: 3.2 },
    { stem: 'tükendim', weight: 3.1 },
    { stem: 'yorgun', weight: 2.1 },
    { stem: 'bıktım', weight: 2.4 },
    { stem: 'umutsuz', weight: 3.2 },
    { stem: 'kaybettim', weight: 3.0 },
    { stem: 'özledim', weight: 2.6 },
    { stem: 'keyifsiz', weight: 2.8 },
    { stem: 'kötü hissediyorum', weight: 3.4 },
    { stem: 'yolunda gitmiyor', weight: 2.8 },
    { stem: '😔', weight: 2.8 },
    { stem: '😢', weight: 3.0 },
    { stem: '😭', weight: 3.2 },
    { stem: '💔', weight: 2.8 },
  ],
  Öfkeli: [
    { stem: 'sinir', weight: 3.4 },
    { stem: 'sinirlendim', weight: 3.8 },
    { stem: 'sinirliyim', weight: 3.8 },
    { stem: 'kızgın', weight: 3.5 },
    { stem: 'kizgin', weight: 3.5 },
    { stem: 'kızdım', weight: 3.3 },
    { stem: 'öfke', weight: 3.6 },
    { stem: 'ofke', weight: 3.6 },
    { stem: 'öfkeliyim', weight: 3.8 },
    { stem: 'çalışmıyor', weight: 2.9 },
    { stem: 'calismiyor', weight: 2.9 },
    { stem: 'saçma', weight: 2.8 },
    { stem: 'sacma', weight: 2.8 },
    { stem: 'rezalet', weight: 3.3 },
    { stem: 'berbat', weight: 2.7 },
    { stem: 'nefret', weight: 3.5 },
    { stem: 'deliriyorum', weight: 3.3 },
    { stem: 'çıldır', weight: 3.3 },
    { stem: 'cildir', weight: 3.3 },
    { stem: 'yeter artık', weight: 3.2 },
    { stem: 'yeter artik', weight: 3.2 },
    { stem: 'haksızlık', weight: 3.1 },
    { stem: 'bozuldu', weight: 2.4 },
    { stem: 'lanet', weight: 3.3 },
    { stem: 'iğrenç', weight: 3.0 },
    { stem: 'katlanamıyorum', weight: 3.1 },
    { stem: '😡', weight: 3.2 },
    { stem: '🤬', weight: 3.5 },
    { stem: '😤', weight: 2.8 },
    { stem: '💢', weight: 2.8 },
  ],
  Kaygılı: [
    { stem: 'kaygı', weight: 3.6 },
    { stem: 'kaygi', weight: 3.6 },
    { stem: 'endişe', weight: 3.5 },
    { stem: 'endise', weight: 3.5 },
    { stem: 'korkuyorum', weight: 3.5 },
    { stem: 'korku', weight: 3.0 },
    { stem: 'stres', weight: 3.2 },
    { stem: 'panik', weight: 3.4 },
    { stem: 'tedirgin', weight: 3.2 },
    { stem: 'gergin', weight: 2.8 },
    { stem: 'telaş', weight: 2.9 },
    { stem: 'yetişmeyecek', weight: 3.1 },
    { stem: 'yetismeyecek', weight: 3.1 },
    { stem: 'başaramam', weight: 3.3 },
    { stem: 'huzursuz', weight: 3.0 },
    { stem: 'ya olmazsa', weight: 3.2 },
    { stem: 'belirsiz', weight: 2.6 },
    { stem: 'eyvah', weight: 2.9 },
    { stem: 'çekiniyorum', weight: 2.7 },
    { stem: 'ne yapacağım', weight: 2.6 },
    { stem: 'sınav', weight: 1.6 },
    { stem: 'mülakat', weight: 1.7 },
    { stem: '😰', weight: 3.0 },
    { stem: '😨', weight: 3.0 },
    { stem: '😟', weight: 2.8 },
  ],
  Meraklı: [
    { stem: 'merak', weight: 3.5 },
    { stem: 'nasıl çalışıyor', weight: 3.6 },
    { stem: 'nasil calisiyor', weight: 3.6 },
    { stem: 'nasıl', weight: 2.2 },
    { stem: 'nasil', weight: 2.2 },
    { stem: 'öğrenmek', weight: 3.0 },
    { stem: 'ogrenmek', weight: 3.0 },
    { stem: 'araştırıyorum', weight: 3.1 },
    { stem: 'mantığı', weight: 2.9 },
    { stem: 'mantigi', weight: 2.9 },
    { stem: 'detay', weight: 2.5 },
    { stem: 'ilginç', weight: 2.7 },
    { stem: 'ilginc', weight: 2.7 },
    { stem: 'keşfet', weight: 2.9 },
    { stem: 'acaba', weight: 2.5 },
    { stem: 'nedir', weight: 2.4 },
    { stem: 'anlatır mısın', weight: 2.8 },
    { stem: 'örnek', weight: 2.0 },
    { stem: 'neden oluyor', weight: 2.6 },
    { stem: '🤔', weight: 2.8 },
    { stem: '🧐', weight: 2.9 },
    { stem: '💡', weight: 2.5 },
  ],
};

export function foldTurkishAscii(input: string): string {
  return input
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c');
}

export function normalizeTurkish(text: string): string {
  return text.toLocaleLowerCase('tr-TR').trim();
}

export function extractKeywords(text: string): string[] {
  const cleaned = text
    .toLocaleLowerCase('tr-TR')
    .replace(/[.,!?;:"'()\[\]{}…/\\]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return [];

  const rawWords = cleaned.split(' ').filter((w) => w.length >= 3);
  const unique: string[] = [];

  for (const word of rawWords) {
    if (TURKISH_STOPWORDS.has(word)) continue;
    if (!unique.includes(word)) {
      unique.push(word);
    }
    if (unique.length >= 5) break;
  }

  if (unique.length === 0 && rawWords.length > 0) {
    return rawWords.slice(0, 3);
  }
  return unique;
}

export function detectIntent(normalized: string, hasQuestionMark: boolean): IntentType {
  const folded = foldTurkishAscii(normalized);

  const complaintMarkers = [
    'çalışmıyor', 'calismiyor', 'bozuldu', 'sistem bozuk', 'hata', 'sorun',
    'sinir', 'kızgın', 'saçma', 'rezalet', 'berbat', 'yavaş', 'olmuyor',
    'kötü hizmet', 'şikayet', 'sikayet', 'düzgün değil', 'bıktım',
  ];
  const questionMarkers = [
    'nasıl', 'nasil', 'neden', 'niçin', 'nicin', 'kim', 'hangi', 'nedir',
    'ne zaman', 'nerede', 'acaba', 'mısın', 'misin', 'musun', 'müsün',
    'mı ', 'mi ', 'mu ', 'mü ', 'anlatır', 'açıklar',
  ];
  const sharingMarkers = [
    'mutluyum', 'üzgünüm', 'uzgunum', 'moralim', 'moralim bozuk', 'hissediyorum',
    'korkuyorum', 'kaygılı', 'endişeli', 'endişeliyim', 'heyecanlıyım',
    'başardım', 'kazandım', 'bugün', 'canım', 'stresliyim', 'yalnızım',
    'sinirlendim', 'merak ettim',
  ];
  const chatMarkers = [
    'merhaba', 'selam', 'günaydın', 'iyi akşamlar', 'nasılsın', 'nasilsin',
    'teşekkür', 'tesekkur', 'sağol', 'görüşürüz', 'tamam', 'harikasın',
  ];

  let complaintScore = 0;
  let questionScore = hasQuestionMark ? 2 : 0;
  let sharingScore = 0;
  let chatScore = 0;

  for (const m of complaintMarkers) {
    if (normalized.includes(m) || folded.includes(m)) complaintScore += 2;
  }
  for (const m of questionMarkers) {
    if (normalized.includes(m) || folded.includes(m)) questionScore += 1.5;
  }
  for (const m of sharingMarkers) {
    if (normalized.includes(m) || folded.includes(m)) sharingScore += 2;
  }
  for (const m of chatMarkers) {
    if (normalized.includes(m) || folded.includes(m)) chatScore += 2;
  }

  // If explicit "merak ettim" with question word -> Soru
  if ((normalized.includes('merak') || normalized.includes('nasıl')) && complaintScore === 0) {
    questionScore += 1.5;
  }

  if (complaintScore >= 2 && complaintScore >= questionScore && complaintScore >= sharingScore) {
    return 'Şikayet';
  }
  if (questionScore >= 2 && questionScore > sharingScore) return 'Soru';
  if (sharingScore >= 2) return 'Paylaşım';
  if (chatScore >= 2) return 'Sohbet';
  if (hasQuestionMark) return 'Soru';
  return normalized.length > 36 ? 'Paylaşım' : 'Sohbet';
}

export function detectTone(
  dominant: EmotionType,
  hasExclamation: boolean,
  hasQuestionMark: boolean,
  intensifierCount: number
): ToneType {
  switch (dominant) {
    case 'Mutlu':
      return hasExclamation || intensifierCount > 0 ? 'Coşkulu' : 'Dengeli';
    case 'Üzgün':
      return 'Kırılgan';
    case 'Öfkeli':
      return 'Gergin';
    case 'Kaygılı':
      return 'Endişeli';
    case 'Meraklı':
      return 'Araştırmacı';
    case 'Nötr':
    default:
      return hasQuestionMark ? 'Araştırmacı' : 'Dengeli';
  }
}

export function analyzeNlp(text: string): NlpAnalysis {
  const normalizedText = normalizeTurkish(text);
  const folded = foldTurkishAscii(normalizedText);
  const tokens = normalizedText
    .replace(/[.,!?;:"'()\[\]{}…]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const keywords = extractKeywords(text);
  const hasQuestionMark = text.includes('?');
  const hasExclamation = text.includes('!');

  const hasNegation = NEGATION_TERMS.some(
    (neg) => normalizedText.includes(neg) || folded.includes(neg)
  );

  let intensifierCount = 0;
  for (const term of INTENSIFIER_TERMS) {
    if (normalizedText.includes(term) || folded.includes(term)) {
      intensifierCount += 1;
    }
  }
  if (hasExclamation) {
    intensifierCount += 1;
  }

  const intent = detectIntent(normalizedText, hasQuestionMark);

  // Tone gets refined after emotion detection; provide preliminary here
  const tone: ToneType = hasExclamation
    ? 'Coşkulu'
    : hasQuestionMark
      ? 'Araştırmacı'
      : 'Dengeli';

  return {
    normalizedText,
    tokens,
    keywords,
    intent,
    tone,
    hasNegation,
    intensifierCount,
    hasQuestionMark,
    hasExclamation,
  };
}

export function detectEmotion(text: string, nlp: NlpAnalysis): EmotionResult {
  const normalized = nlp.normalizedText;
  const folded = foldTurkishAscii(normalized);

  const rawScores: Record<EmotionType, number> = {
    Mutlu: 0.4,
    Üzgün: 0.4,
    Öfkeli: 0.3,
    Kaygılı: 0.3,
    Meraklı: 0.4,
    Nötr: 1.2,
  };

  const matchedSignals: string[] = [];

  (Object.keys(EMOTION_LEXICON) as Array<Exclude<EmotionType, 'Nötr'>>).forEach(
    (emotion) => {
      for (const entry of EMOTION_LEXICON[emotion]) {
        const stem = entry.stem;
        if (normalized.includes(stem) || folded.includes(stem)) {
          rawScores[emotion] += entry.weight;
          if (!matchedSignals.includes(stem)) {
            matchedSignals.push(stem);
          }
        }
      }
    }
  );

  // Negation adjustment: e.g. "mutlu değilim", "iyi değil", "keyfim yok"
  if (nlp.hasNegation) {
    const positiveNegated =
      (normalized.includes('mutlu') || normalized.includes('iyi') || normalized.includes('keyif')) &&
      (normalized.includes('değil') || normalized.includes('degil') || normalized.includes('yok'));

    if (positiveNegated) {
      rawScores.Üzgün += rawScores.Mutlu * 0.9 + 2.2;
      rawScores.Mutlu = Math.max(0.2, rawScores.Mutlu * 0.2);
    }
  }

  // Question / Curiosity boost when no anger/sadness dominates
  if (nlp.hasQuestionMark && rawScores.Öfkeli < 2.5 && rawScores.Üzgün < 2.5) {
    rawScores.Meraklı += 1.6;
  }

  // Ellipsis often signals sadness or hesitation
  if (text.includes('...') && rawScores.Üzgün > 1.0) {
    rawScores.Üzgün += 0.8;
  }

  // Intensifier multiplier on non-neutral winner
  const boostFactor = 1 + Math.min(nlp.intensifierCount, 3) * 0.14;
  (['Mutlu', 'Üzgün', 'Öfkeli', 'Kaygılı', 'Meraklı'] as const).forEach((em) => {
    if (rawScores[em] > 1.5) {
      rawScores[em] *= boostFactor;
    }
  });

  // Determine dominant emotion
  const entries = (Object.keys(rawScores) as EmotionType[]).map((emotion) => ({
    emotion,
    score: Number(rawScores[emotion].toFixed(2)),
  }));

  entries.sort((a, b) => b.score - a.score);
  const totalScore = entries.reduce((sum, item) => sum + item.score, 0) || 1;

  const distribution: EmotionScoreItem[] = entries.map((item) => ({
    emotion: item.emotion,
    score: item.score,
    percentage: Math.max(2, Math.round((item.score / totalScore) * 100)),
  }));

  // Normalize percentages to sum cleanly to 100
  const pctSum = distribution.reduce((s, d) => s + d.percentage, 0);
  if (distribution.length > 0 && pctSum !== 100) {
    distribution[0].percentage += 100 - pctSum;
  }

  const dominant = distribution[0].emotion;
  const topScore = entries[0].score;
  const secondScore = entries[1]?.score ?? 0;

  // Calculate realistic confidence % (55..98%)
  let confidence = 64;
  if (dominant === 'Nötr' && matchedSignals.length === 0) {
    confidence = 78;
  } else {
    const margin = Math.max(0, topScore - secondScore);
    confidence = Math.min(
      98,
      Math.max(58, Math.round(62 + margin * 6.5 + Math.min(nlp.intensifierCount, 2) * 4))
    );
  }

  return {
    dominant,
    confidence,
    distribution,
    matchedSignals: matchedSignals.slice(0, 6),
  };
}

export function runFullNlpPipeline(text: string): {
  nlp: NlpAnalysis;
  emotion: EmotionResult;
} {
  const baseNlp = analyzeNlp(text);
  const emotion = detectEmotion(text, baseNlp);
  const refinedTone = detectTone(
    emotion.dominant,
    baseNlp.hasExclamation,
    baseNlp.hasQuestionMark,
    baseNlp.intensifierCount
  );

  return {
    nlp: {
      ...baseNlp,
      tone: refinedTone,
    },
    emotion,
  };
}
