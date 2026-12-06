import {
  ChatMessage,
  EmotionResult,
  NlpAnalysis,
  RuleDefinition,
  StrategyId,
  UserProfile,
} from '../types/chatbot';
import { foldTurkishAscii, normalizeTurkish } from './turkishNlp';

export type ConversationDomain =
  | 'exam_study'
  | 'tech_system'
  | 'work_career'
  | 'relationships'
  | 'health_sleep'
  | 'ai_chatbot'
  | 'greeting'
  | 'gratitude'
  | 'general';

export interface ConversationMemory {
  userName?: string;
  recentUserTopics: string[];
  lastUserTopic?: string;
  lastUserMessage?: string;
  lastAssistantMessage?: string;
  lastDomain: ConversationDomain;
  isFollowUp: boolean;
  isAffirmative: boolean;
  isNegative: boolean;
  turnCount: number;
}

const TOPIC_STOPWORDS = new Set([
  'çok', 'cok', 'bugün', 'bugun', 'yarın', 'yarin', 'dün', 'dun',
  'neden', 'nasil', 'nasıl', 'acaba', 'biraz', 'fazla', 'peki', 'sence',
  'bence', 'şöyle', 'boyle', 'böyle', 'öyle', 'oyle', 'çalışmıyor', 'calismiyor',
  'sinirlendim', 'sinirliyim', 'mutluyum', 'üzgünüm', 'uzgunum', 'korkuyorum',
  'endişeliyim', 'endiseliyim', 'kaygılıyım', 'ettim', 'oluyor', 'aldım',
  'aldim', 'bozuk', 'moralim', 'merak', 'harika', 'süper', 'super', 'kötü',
  'kotu', 'iyi', 'güzel', 'guzel', 'evet', 'hayır', 'hayir', 'tamam',
  'devam', 'oldu', 'olmadı', 'olmadi', 'yapmalıyım', 'yapmaliyim', 'ne',
  'neler', 'nasıl', 'konu', 'konuda', 'hakkında', 'hakkinda', 'şey', 'sey',
  'bir', 'daha', 'nasıl', 'çalışmalıyım', 'calismaliyim', 'gerekiyor',
  'lazım', 'lazim', 'istiyorum', 'bilmiyorum', 'anlat', 'söyle', 'soyle',
]);

function detectDomainFromText(text: string): ConversationDomain {
  const norm = normalizeTurkish(text);
  const folded = foldTurkishAscii(norm);

  const hasAny = (terms: string[]) =>
    terms.some((t) => norm.includes(t) || folded.includes(foldTurkishAscii(t)));

  if (
    hasAny([
      'sınav', 'vize', 'final', 'ders', 'matematik', 'fizik', 'kimya',
      'ödev', 'okul', 'üniversite', 'kpss', 'yks', 'çalışmalı', 'notlar',
    ])
  ) {
    return 'exam_study';
  }

  if (
    hasAny([
      'sistem', 'kod', 'hata', 'bug', 'sunucu', 'uygulama', 'site', 'ekran',
      'çalışmıyor', 'bozuldu', 'yazılım', 'program', 'veritabanı', 'api',
    ])
  ) {
    return 'tech_system';
  }

  if (
    hasAny([
      'iş', 'proje', 'mülakat', 'toplantı', 'patron', 'yönetici', 'sunum',
      'kariyer', 'terfi', 'maaş', 'ofis', 'staj', 'cv', 'ekip',
    ])
  ) {
    return 'work_career';
  }

  if (
    hasAny([
      'arkadaş', 'sevgili', 'eşim', 'aile', 'annem', 'babam', 'kardeşim',
      'tartıştık', 'kırıldım', 'yalnız', 'özledim', 'ilişki', 'kalbim',
    ])
  ) {
    return 'relationships';
  }

  if (
    hasAny([
      'uyku', 'uyuyamıyorum', 'yorgun', 'tükendim', 'dinlen', 'enerjim',
      'başım', 'stres', 'nefes', 'sağlık', 'hasta',
    ])
  ) {
    return 'health_sleep';
  }

  if (
    hasAny([
      'sen kimsin', 'nasıl çalışıyor', 'bu konu nasıl', 'yapay zeka', 'nlp',
      'q-table', 'pekiştirme', 'chatbot', 'bot', 'algoritma', 'duygu analizi',
      'neler yapabilirsin', 'nasıl öğreniyorsun',
    ])
  ) {
    return 'ai_chatbot';
  }

  if (hasAny(['teşekkür', 'sağol', 'eyvallah', 'eline sağlık', 'harikasın'])) {
    return 'gratitude';
  }

  if (
    norm.split(/\s+/).length <= 4 &&
    hasAny(['merhaba', 'selam', 'günaydın', 'iyi akşamlar', 'nasılsın', 'naber'])
  ) {
    return 'greeting';
  }

  return 'general';
}

function extractUserName(messages: ChatMessage[]): string | undefined {
  for (const m of messages) {
    if (m.role !== 'user') continue;
    const match = m.text.match(/(?:benim\s+adım|adım|ismim)\s+([A-ZÇĞİÖŞÜa-zçğıöşü]{2,18})/i);
    if (match?.[1]) {
      const raw = match[1];
      return raw.charAt(0).toLocaleUpperCase('tr-TR') + raw.slice(1).toLocaleLowerCase('tr-TR');
    }
  }
  return undefined;
}

function extractConcreteTopicFromText(text: string): string | undefined {
  const cleaned = text
    .toLocaleLowerCase('tr-TR')
    .replace(/[.,!?;:"'()\[\]{}…/\\]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return undefined;

  const words = cleaned
    .split(' ')
    .filter((w) => w.length >= 3 && !TOPIC_STOPWORDS.has(w));

  if (words.length === 0) return undefined;
  return words.slice(0, 2).join(' ');
}

export function buildConversationMemory(
  currentText: string,
  history: ChatMessage[]
): ConversationMemory {
  const userMessages = history.filter((m) => m.role === 'user');
  const assistantMessages = history.filter(
    (m) => m.role === 'assistant' && !m.isError
  );

  const userName = extractUserName([
    ...userMessages,
    { id: 'cur', role: 'user', text: currentText, timestamp: '' },
  ]);

  const recentUserTopics: string[] = [];
  let lastDomain: ConversationDomain = detectDomainFromText(currentText);

  for (let i = userMessages.length - 1; i >= 0; i--) {
    const msg = userMessages[i];
    const topic = extractConcreteTopicFromText(msg.text);
    if (topic && !recentUserTopics.includes(topic)) {
      recentUserTopics.push(topic);
    }
    if (lastDomain === 'general') {
      const prevDom = detectDomainFromText(msg.text);
      if (prevDom !== 'general' && prevDom !== 'greeting') {
        lastDomain = prevDom;
      }
    }
  }

  const norm = normalizeTurkish(currentText);
  const folded = foldTurkishAscii(norm);
  const wordCount = norm.split(/\s+/).filter(Boolean).length;

  const followUpMarkers = [
    'peki', 'sonra', 'devam', 'nasıl yani', 'örnek', 'ornek', 'bunu',
    'bunun', 'onun', 'o konuda', 'ama ', 'fakat ', 'evet', 'hayır', 'hayir',
    'denedim', 'olmadı', 'olmadi', 'yetişir mi', 'yetisir mi', 'ne yapmalıyım',
    'ne yapmaliyim', 'neden böyle', 'haklısın', 'haklisin', 'anladım', 'anladim',
  ];

  const hasFollowUpCue = followUpMarkers.some(
    (marker) => norm.includes(marker) || folded.includes(foldTurkishAscii(marker))
  );

  const isFollowUp =
    userMessages.length > 0 &&
    (hasFollowUpCue || (wordCount <= 6 && detectDomainFromText(currentText) === 'general'));

  const isAffirmative = /^(evet|tabii|olur|tamam|aynen|katılıyorum|katiliyorum|haklısın|haklisin)/i.test(
    norm
  );
  const isNegative = /^(hayır|hayir|yok|olmadı|olmadi|sanmıyorum|sanmiyorum|istemiyorum)/i.test(
    norm
  );

  return {
    userName,
    recentUserTopics,
    lastUserTopic: recentUserTopics[0],
    lastUserMessage: userMessages[userMessages.length - 1]?.text,
    lastAssistantMessage: assistantMessages[assistantMessages.length - 1]?.text,
    lastDomain,
    isFollowUp,
    isAffirmative,
    isNegative,
    turnCount: userMessages.length + 1,
  };
}

export function generateSessionTitle(firstUserText: string): string {
  const cleaned = firstUserText.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Yeni Sohbet';
  if (cleaned.length <= 36) return cleaned;
  return `${cleaned.slice(0, 34).trim()}…`;
}

export function generateContextualTurkishResponse(params: {
  userText: string;
  nlp: NlpAnalysis;
  emotion: EmotionResult;
  rule: RuleDefinition;
  strategy: StrategyId;
  history: ChatMessage[];
  userProfile?: UserProfile;
  hasAttachment?: boolean;
}): string {
  const { userText, nlp, emotion, rule, strategy, history, userProfile, hasAttachment } = params;
  const memory = buildConversationMemory(userText, history);
  const currentTopic = extractConcreteTopicFromText(userText);
  const activeTopic = currentTopic ?? memory.lastUserTopic;
  const effectiveName = memory.userName || userProfile?.name?.trim() || undefined;
  const namePrefix = effectiveName ? `${effectiveName}, ` : '';
  const norm = nlp.normalizedText;
  const em = emotion.dominant;

  if (hasAttachment && !userText.trim()) {
    return `${namePrefix}eklediğin görseli aldım! Bu görselle ilgili tam olarak ne yapmamı istersin? (Detaylı görsel analizi için Ayarlar'dan Sunucu Gemini LLM modunu kullanabilirsin.)`;
  }

  const continuationLead =
    memory.isFollowUp && memory.lastUserTopic
      ? `Az önce bahsettiğin "${memory.lastUserTopic}" konusundan devam edersek; `
      : '';

  // 1. Gratitude
  if (memory.lastDomain === 'gratitude' && !nlp.hasQuestionMark) {
    if (strategy === 'mizah') {
      return `${namePrefix}rica ederim! Duygu devrelerim şu an gururdan parlıyor; başka bir konuda da konuşmak istersen buradayım.`;
    }
    if (strategy === 'kisa') {
      return `${namePrefix}rica ederim, her zaman buradayım. Başka bir konuda devam etmek ister misin?`;
    }
    return memory.lastUserTopic
      ? `${namePrefix}rica ederim! "${memory.lastUserTopic}" konusunda biraz olsun rahatladıysan ne mutlu bana. İstersen diğer adımlara da geçebiliriz.`
      : `${namePrefix}rica ederim, yardımcı olabildiğime sevindim. Konuşmak istediğin başka bir konu varsa devam edebiliriz.`;
  }

  // 2. Greeting
  if (memory.lastDomain === 'greeting' && !memory.isFollowUp) {
    if (strategy === 'mizah') {
      return `${namePrefix}merhaba! Bugün enerji seviyen nasıl, ruh halin hangi renge göz kırpıyor? Anlat bakalım, sohbete başlayalım.`;
    }
    if (strategy === 'kisa') {
      return `${namePrefix}merhaba! Bugün nasıl hissediyorsun, hangi konuda konuşalım?`;
    }
    return `${namePrefix}merhaba, hoş geldin! Bugün kendini nasıl hissediyorsun? Aklındaki bir konuyu, soruyu ya da yaşadığın bir durumu paylaşırsan ona göre birlikte ilerleyebiliriz.`;
  }

  // 3. Explicit AI / How it works questions
  if (memory.lastDomain === 'ai_chatbot') {
    if (strategy === 'mizah') {
      return `${namePrefix}kısaca arka planda tam bir ekip çalışması var: önce mesajındaki kelimeleri ayıklıyorum, duyguna göre renk değiştiriyorum, kural kitabına bakıyorum ve sağdaki Q-Table puanlarına göre hangi tarzda konuşacağımı seçiyorum. 👍 veya 👎 verdikçe de huyum değişiyor!`;
    }
    if (strategy === 'kisa') {
      return `${namePrefix}4 aşamalı çalışıyorum: NLP ile niyet ve anahtar kelimeleri çıkarır, baskın duyguyu ölçer, eşleşen kuralı tetikler ve Q-Table puanına göre en uygun yanıt stratejisini seçerim.`;
    }
    return `${namePrefix}güzel bir soru! Sağdaki analiz panelinde gördüğün gibi mesajını önce Türkçe NLP ile parçalayıp niyetini ve anahtar kelimelerini çıkarıyorum. Ardından duygu skorunu hesaplayıp ilgili kuralı devreye alıyor ve Q-Table pekiştirme puanlarına göre (${rule.name}) en uygun üslubu seçiyorum; 👍 veya 👎 oylarınla da bir sonraki yanıt tarzımı doğrudan eğitmiş oluyorsun.`;
  }

  // 4. Exam & Study domain (handles multi-turn follow-ups!)
  if (memory.lastDomain === 'exam_study') {
    if (memory.isFollowUp || nlp.intent === 'Soru') {
      if (strategy === 'cozum') {
        return `${continuationLead}${namePrefix}bu akşam verimi artırmak için 3 net adım uygulayabilirsin: 1) Önce en yüksek puanlı veya en temel 2 konuyu seç, 2) 25 dakika odaklanıp 5 dakika ara verdiğin 3 Pomodoro turu yap, 3) Son 20 dakikada mutlaka örnek soru çöz. İstersen konuları öncelik sırasına göre şimdi birlikte listeleyelim mi?`;
      }
      if (strategy === 'mizah') {
        return `${continuationLead}${namePrefix}beyni sabaha kadar bilgiyle doldurmaya çalışınca genelde kısa devre yapıyor. Onun yerine en kritik 2 başlığı seçip 25'er dakikalık kısa turlarla gitmek, uykusuz maratondan çok daha fazla puan kurtarır!`;
      }
      if (strategy === 'kisa') {
        return `${continuationLead}${namePrefix}tüm konuları tek gecede bitirmeye çalışmak yerine en kritik 2 başlığa odaklanıp 25 dakikalık bloklarla soru çözmen en verimlisi olur.`;
      }
      return `${continuationLead}${namePrefix}zamanın daraldığını hissettiğinde panik yapmak çok doğal, ama hala toparlayabileceğin bir alan var. Kendini bunaltmadan en önemli birkaç konuyu seçip kısa tekrarlar yapman bile büyük fark yaratır; şu an en çok hangi kısım gözünü korkutuyor?`;
    }

    // Initial exam sharing
    if (em === 'Mutlu') {
      return `${namePrefix}${activeTopic ?? 'sınav'} tarafındaki bu güzel gelişme harika! Emeklerinin karşılığını almak büyük bir rahatlama verir; bu motivasyonu nasıl kutlamayı düşünüyorsun?`;
    }
    if (strategy === 'cozum') {
      return `${namePrefix}${activeTopic ?? 'sınav'} konusundaki baskıyı azaltmak için belirsizliği bölelim: elindeki konuları "kesin çıkar", "orta" ve "sonraya bırakılabilir" diye üçe ayır. İlk hangisinden başlamak istersin?`;
    }
    return `${namePrefix}${activeTopic ?? 'sınav'} yaklaşırken yetişmeyecek endişesi yaşaman çok anlaşılır. Tüm yükü tek seferde omuzlamak zorunda değilsin; istersen hangi ders veya konu seni en çok zorluyor, birlikte sakin bir plan çıkaralım.`;
  }

  // 5. Technical / System / Coding domain
  if (memory.lastDomain === 'tech_system') {
    if (memory.isFollowUp) {
      if (memory.isNegative || norm.includes('olmadı') || norm.includes('hata')) {
        return `${continuationLead}${namePrefix}ilk yöntem sonuç vermediyse sorunun kaynağı muhtemelen yapılandırma veya bağımlılık tarafında. Aldığın tam hata mesajını ya da son yaptığın değişikliği yazarsan doğrudan kök nedene inelim.`;
      }
      return `${continuationLead}${namePrefix}bir sonraki adım olarak sistemin en son sorunsuz çalıştığı noktayı kontrol edip log/konsol çıktısına bakmak en hızlı yolu verir. Ekranda tam olarak nasıl bir uyarı görüyorsun?`;
    }

    if (strategy === 'cozum') {
      return `${namePrefix}${activeTopic ?? 'sistem'} tarafındaki aksaklığın sinir bozucu olduğunu anlıyorum. Sakin bir sırayla çözelim: 1) Hata tam olarak hangi işlemde tetikleniyor? 2) Konsolda veya ekranda görünen bir hata metni var mı? Bunu paylaşırsan doğrudan çözüme geçebiliriz.`;
    }
    if (strategy === 'empati') {
      return `${namePrefix}tam işin ortasında ${activeTopic ?? 'sistemin'} takılması gerçekten insanın sabrını zorlar. Önce derin bir nefes alalım; ne olduğunu ve nerede kilitlendiğini anlatırsan adım adım birlikte çözelim.`;
    }
    if (strategy === 'mizah') {
      return `${namePrefix}teknoloji bazen tam acelemiz olduğu anı seçip inatlaşıyor! Klavyeye küsmeden önce şu ${activeTopic ?? 'sistem'} aksaklığının tam nerede takıldığını söyle, birlikte halledelim.`;
    }
    return `${namePrefix}${activeTopic ?? 'sistem'} sorununun can sıkıcı olduğunu anlıyorum. Tam hangi adımda hata aldığını yazarsan hemen çözelim.`;
  }

  // 6. Work / Career / Project domain
  if (memory.lastDomain === 'work_career') {
    if (em === 'Mutlu') {
      return `${namePrefix}${activeTopic ?? 'iş ve proje'} konusundaki bu başarıyı içtenlikle kutlarım! Emeğinin karşılığını görmek harika olmalı; bir sonraki hedefin ne olacak?`;
    }
    if (memory.isFollowUp) {
      return `${continuationLead}${namePrefix}bu süreçte kontrol edebileceğin en somut detaya odaklanman işini kolaylaştırır. İstersen öncelik sırasını veya atacağın bir sonraki adımı birlikte netleştirelim.`;
    }
    if (strategy === 'cozum') {
      return `${namePrefix}${activeTopic ?? 'iş'} sürecindeki yükü hafifletmek için görevleri bugün mutlaka bitmesi gerekenler ve yarına kalabilecekler diye ikiye ayıralım. Şu an önündeki en acil madde hangisi?`;
    }
    return `${namePrefix}${activeTopic ?? 'iş'} tarafında yaşadıkların seni yormuş veya germiş gibi görünüyor. Durumu biraz daha açmak istersen seni dinliyorum; birlikte daha yönetilebilir hale getirebiliriz.`;
  }

  // 7. Relationships / Personal domain
  if (memory.lastDomain === 'relationships') {
    if (memory.isFollowUp) {
      return `${continuationLead}${namePrefix}insan ilişkilerinde karşılıklı duygular karıştığında net kalmak zorlaşabiliyor. Şu an karşı tarafa tam olarak neyi ifade etmek istediğini düşünüyorsun?`;
    }
    if (strategy === 'cozum') {
      return `${namePrefix}${activeTopic ?? 'ilişki'} konusunda yaşanan kırgınlığı konuşmak için suçlayıcı olmayan, sadece kendi hislerini anlatan kısa bir "ben dili" cümlesi kurmak çok işe yarar. İstersen nasıl ifade edebileceğini birlikte taslaklayalım.`;
    }
    return `${namePrefix}${activeTopic ?? 'yakınların'} ile ilgili yaşadığın bu durumun seni duygusal olarak etkilemesi çok doğal. İçindekileri rahatça paylaşabilirsin, yargılamadan dinliyorum.`;
  }

  // 8. Health / Sleep / Fatigue domain
  if (memory.lastDomain === 'health_sleep') {
    if (strategy === 'cozum') {
      return `${namePrefix}zihin ve beden yorulduğunda çözüm üretmek de zorlaşır. Şu an 10 dakika ekrandan uzaklaşıp su içmek ve omuzlarını gevşetmek bile toparlanmana yardımcı olur; ardından devam etmek istediğin şeye dönebiliriz.`;
    }
    return `${namePrefix}kendini bu kadar yorgun veya uykusuz hissetmen her şeyi olduğundan daha ağır gösterir. Şu an kendine biraz şefkat gösterip tempoyu düşürmen en doğrusu olur; seni en çok ne yordu?`;
  }

  // 9. General conversation + Follow-up continuity
  if (memory.isFollowUp) {
    const refTopic = memory.lastUserTopic ? `"${memory.lastUserTopic}"` : 'az önce konuştuğumuz';
    if (memory.isAffirmative) {
      return `${namePrefix}harika, ${refTopic} konusunda hemfikiriz. O zaman bir sonraki somut adımı belirleyip ilerleyelim; aklındaki detayı paylaşabilirsin.`;
    }
    if (memory.isNegative) {
      return `${namePrefix}anladım, ${refTopic} yaklaşımı senin durumuna tam uymadı. Sorunu başka bir açıdan ele alalım; tam olarak neyin farklı olmasını istersin?`;
    }
    if (nlp.intent === 'Soru') {
      return `${continuationLead}${namePrefix}bu noktayı biraz daha netleştirelim: ${activeTopic ?? 'konuyu'} kendi hedefine göre küçük parçalara ayırarak ilerlemek en sağlıklı sonucu verir. Hangi kısmını daha detaylı konuşalım?`;
    }
    return `${continuationLead}${namePrefix}anlattıklarını takip ediyorum. Bu durum sende nasıl bir his uyandırıyor veya nasıl bir sonuç görmek istiyorsun?`;
  }

  // 10. Emotion + Strategy rich general responses referencing user's actual topic/message
  const topicText = activeTopic ? `"${activeTopic}"` : 'bu';
  const customRuleNote = rule.isCustom ? ` (${rule.name} yaklaşımıyla)` : '';

  switch (em) {
    case 'Mutlu':
      if (strategy === 'mizah') {
        return `${namePrefix}aman nazar değmesin, ${topicText} konusundaki enerjin resmen ekranı aydınlattı! Bu güzel ruh halini koruyup etrafa da biraz bulaştırmak lazım.`;
      }
      if (strategy === 'cozum') {
        return `${namePrefix}${topicText} ile ilgili yakaladığın bu harika motivasyon çok değerli! İstersen bu yüksek enerjiyi yeni bir hedefe veya sonraki adıma dönüştürmek için plan yapalım.`;
      }
      if (strategy === 'kisa') {
        return `${namePrefix}ne güzel bir haber! ${topicText} konusundaki sevincin daim olsun.`;
      }
      return `${namePrefix}${topicText} hakkında bu kadar mutlu hissetmeni duymak gerçekten çok güzel${customRuleNote}! Seni en çok neyin sevindirdiğini biraz daha anlatmak ister misin?`;

    case 'Üzgün':
      if (strategy === 'cozum') {
        return `${namePrefix}${topicText} konusunda moralinin bozuk olması anlaşılır. Her şeyi bir anda düzeltmeye çalışmak yerine bugün seni biraz olsun rahatlatacak tek bir küçük adım seçelim; ne iyi gelirdi?`;
      }
      if (strategy === 'mizah') {
        return `${namePrefix}bazen günler gerçekten tersinden başlıyor. Kendine hiç yüklenme; en ağır bulutlar bile dağılıyor, biraz nefes alacak küçük bir mola vermeyi hak ediyorsun.`;
      }
      if (strategy === 'kisa') {
        return `${namePrefix}üzgün hissetmeni anlıyorum ve yanındayım. Konuşmak istediğin her an buradayım.`;
      }
      return `${namePrefix}bugün ${topicText} nedeniyle kendini kırgın ve yorgun hissetmen çok anlaşılır${customRuleNote}. Acele etmeden içinden geldiği kadarını anlatabilirsin, seni dikkatle dinliyorum.`;

    case 'Öfkeli':
      if (strategy === 'empati') {
        return `${namePrefix}${topicText} konusunda yaşadığın aksaklığın seni ne kadar gerdiğini anlıyorum. Beklentinin karşılanmaması sabır zorlar; seni en çok öfkelendiren noktayı anlatırsan birlikte bakalım.`;
      }
      if (strategy === 'mizah') {
        return `${namePrefix}bazen her şey üst üste gelip insanın sabır barajını zorluyor. Öfkeyi biraz kenara bırakıp şu ${topicText} meselesini birlikte tatlıya bağlayalım.`;
      }
      if (strategy === 'kisa') {
        return `${namePrefix}tepkin anlaşılır. Tam olarak neyi düzeltmek istediğini yazarsan doğrudan çözüme geçebiliriz.`;
      }
      return `${namePrefix}${topicText} tarafındaki aksaklığa sinirlenmekte haklısın. Gel bunu adım adım çözelim: önce tam olarak nerede sorun çıktığını netleştirelim, ardından en hızlı çözümü uygulayalım.`;

    case 'Kaygılı':
      if (strategy === 'cozum') {
        return `${namePrefix}${topicText} konusundaki belirsizliği azaltmak için kontrol edebileceğin alanı seçelim. İlk 15 dakikada yapabileceğin en küçük adım ne olurdu?`;
      }
      if (strategy === 'mizah') {
        return `${namePrefix}zihnimiz bazen en ufak belirsizlikte acil durum sirenini çalıyor. Sesi biraz kısıp gerçekçi bakalım; düşündüğünden daha kolay toparlayacaksın.`;
      }
      if (strategy === 'kisa') {
        return `${namePrefix}derin bir nefes al; her şeyi aynı anda çözmek zorunda değilsin, ilk küçük adımdan başlayalım.`;
      }
      return `${namePrefix}${topicText} hakkında endişelenmen çok normal${customRuleNote}, belirsizlik insanı yorar. Şu an kontrol tamamen elinden çıkmış değil; seni en çok kaygılandıran detayı paylaşırsan birlikte sakinleştirebiliriz.`;

    case 'Meraklı':
      if (strategy === 'empati') {
        return `${namePrefix}${topicText} konusuna duyduğun merak harika! Aklındaki soruyu biraz daha açarsan adım adım ve anlaşılır örneklerle birlikte inceleyebiliriz.`;
      }
      if (strategy === 'mizah') {
        return `${namePrefix}merak etmek öğrenmenin en iyi yakıtıdır! Sağdaki canlı beyin paneli de seninle birlikte çalışıyor; konunun hangi tarafını kurcalamak istersin?`;
      }
      if (strategy === 'kisa') {
        return `${namePrefix}güzel soru! ${topicText} konusunun hangi detayını öğrenmek istediğini belirtirsen net şekilde özetleyeyim.`;
      }
      return `${namePrefix}harika bir soru! ${topicText} konusunu mantığı, çalışma adımları ve gerçek hayat örneği üzerinden ele alabiliriz. Tam olarak hangi yönünü merak ediyorsun?`;

    case 'Nötr':
    default:
      if (strategy === 'empati') {
        return `${namePrefix}seni dinliyorum. ${activeTopic ? `"${activeTopic}" hakkında` : 'Bugün'} ne konuşmak veya hangi konuda destek almak istersin?`;
      }
      if (strategy === 'cozum') {
        return `${namePrefix}hazırım. ${activeTopic ? `"${activeTopic}" ile ilgili` : ''} hedefini veya aklındaki soruyu biraz daha detaylandırırsan somut adımlarla yardımcı olayım.`;
      }
      if (strategy === 'mizah') {
        return `${namePrefix}sakin ve dengeli bir başlangıç! Bakalım sohbet ilerledikçe duygular ve Q-Table puanları nasıl şekillenecek; söz sende.`;
      }
      return `${namePrefix}anladım. ${activeTopic ? `"${activeTopic}" konusunda` : ''} nasıl devam etmemi istersin?`;
  }
}
