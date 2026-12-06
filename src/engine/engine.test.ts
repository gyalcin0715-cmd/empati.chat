import test from 'node:test';
import assert from 'node:assert/strict';
import { runFullNlpPipeline } from './turkishNlp';
import {
  applyRlFeedback,
  createInitialQTable,
  DEFAULT_RULES,
  evaluateRuleEngine,
  generateLocalResponse,
  selectStrategy,
} from './ruleAndRlEngine';
import { detectToolIntent, generateVectorArtwork } from './toolRouterAndVisuals';
import { RuleDefinition } from '../types/chatbot';

test('detects Mutlu emotion and enthusiastic tone for happy Turkish message', () => {
  const { nlp, emotion } = runFullNlpPipeline('Çok mutluyum! Bugün harika bir haber aldım.');
  assert.equal(emotion.dominant, 'Mutlu');
  assert.ok(emotion.confidence >= 65);
  assert.equal(nlp.tone, 'Coşkulu');
  assert.ok(nlp.keywords.length > 0);
});

test('detects Üzgün emotion for sad Turkish message', () => {
  const { nlp, emotion } = runFullNlpPipeline('Bugün moralim çok bozuk...');
  assert.equal(emotion.dominant, 'Üzgün');
  assert.equal(nlp.tone, 'Kırılgan');
  assert.equal(nlp.intent, 'Paylaşım');
});

test('detects Öfkeli emotion and Şikayet intent for angry complaint', () => {
  const { nlp, emotion } = runFullNlpPipeline(
    'Bu sistem neden çalışmıyor, çok sinirlendim!'
  );
  assert.equal(emotion.dominant, 'Öfkeli');
  assert.equal(nlp.intent, 'Şikayet');
  assert.equal(nlp.tone, 'Gergin');
});

test('detects Meraklı emotion and Soru intent for curious Turkish question', () => {
  const { nlp, emotion } = runFullNlpPipeline(
    'Bu konu nasıl çalışıyor merak ettim?'
  );
  assert.equal(emotion.dominant, 'Meraklı');
  assert.equal(nlp.intent, 'Soru');
  assert.equal(nlp.tone, 'Araştırmacı');
});

test('handles Turkish negation cleanly (mutlu değilim -> Üzgün)', () => {
  const { emotion } = runFullNlpPipeline('Bugün hiç mutlu değilim, keyfim yok');
  assert.equal(emotion.dominant, 'Üzgün');
});

test('evaluates custom keyword rule with higher priority than default emotion rules', () => {
  const customRule: RuleDefinition = {
    id: 'rule-custom-1',
    number: 7,
    name: 'Sınav Desteği',
    emotion: 'Kaygılı',
    triggerKeywords: ['sınav', 'vize'],
    directive: 'Sınav kaygısına özel sakin nefes ve planlama rehberi aktif',
    preferredStrategy: 'cozum',
    active: true,
    isCustom: true,
  };

  const { nlp, emotion } = runFullNlpPipeline('Yarınki sınav için çok korkuyorum');
  const match = evaluateRuleEngine(nlp, emotion, [...DEFAULT_RULES, customRule]);
  assert.equal(match.rule.id, 'rule-custom-1');
  assert.equal(match.rule.number, 7);
});

test('Q-Table RL updates +10 / -10 XP and switches strategy after downvote', () => {
  let qTable = createInitialQTable();
  const initialEmpathy = qTable.Üzgün.empati;
  const initialCozum = qTable.Üzgün.cozum;

  const downResult = applyRlFeedback(qTable, 'Üzgün', 'empati', -10);
  qTable = downResult.updatedQTable;
  assert.equal(qTable.Üzgün.empati, initialEmpathy - 10);

  const upResult = applyRlFeedback(qTable, 'Üzgün', 'cozum', 10);
  qTable = upResult.updatedQTable;
  assert.equal(qTable.Üzgün.cozum, initialCozum + 10);

  const rule = DEFAULT_RULES.find((r) => r.emotion === 'Üzgün')!;
  const nextSelection = selectStrategy('Üzgün', qTable, rule, ['empati'], 'adaptive');
  assert.notEqual(nextSelection.strategy, 'empati');
  assert.equal(nextSelection.strategy, 'cozum');
});

test('generates distinct Turkish responses across different RL strategies', () => {
  const { nlp, emotion } = runFullNlpPipeline('Bugün moralim çok bozuk...');
  const rule = DEFAULT_RULES[1];

  const empathyReply = generateLocalResponse({
    userText: 'Bugün moralim çok bozuk...',
    nlp,
    emotion,
    rule,
    strategy: 'empati',
  });
  const solutionReply = generateLocalResponse({
    userText: 'Bugün moralim çok bozuk...',
    nlp,
    emotion,
    rule,
    strategy: 'cozum',
  });
  const humorReply = generateLocalResponse({
    userText: 'Bugün moralim çok bozuk...',
    nlp,
    emotion,
    rule,
    strategy: 'mizah',
  });

  assert.notEqual(empathyReply, solutionReply);
  assert.notEqual(solutionReply, humorReply);
});

test('remembers previous conversation topic and continues thread on follow-up', () => {
  const history = [
    {
      id: 'u1',
      role: 'user' as const,
      text: 'Yarın çok önemli bir matematik sınavım var ve hiç hazır değilim.',
      timestamp: '10:00',
    },
    {
      id: 'a1',
      role: 'assistant' as const,
      text: 'Matematik sınavı yaklaşırken endişelenmen çok normal.',
      timestamp: '10:00',
    },
  ];

  const followUpText = 'Peki sence bu gece nasıl çalışmalıyım?';
  const { nlp, emotion } = runFullNlpPipeline(followUpText);
  const rule = DEFAULT_RULES[4];
  const reply = generateLocalResponse({
    userText: followUpText,
    nlp,
    emotion,
    rule,
    strategy: 'cozum',
    history,
  });

  assert.ok(
    reply.toLocaleLowerCase('tr-TR').includes('matematik') ||
      reply.toLocaleLowerCase('tr-TR').includes('pomodoro') ||
      reply.toLocaleLowerCase('tr-TR').includes('konu'),
    `Expected contextual follow-up response, got: ${reply}`
  );
});

test('recalls user name from earlier turn in conversation', () => {
  const history = [
    {
      id: 'u1',
      role: 'user' as const,
      text: 'Merhaba, benim adım Zeynep.',
      timestamp: '10:00',
    },
  ];
  const text = 'Bugün çok mutluyum!';
  const { nlp, emotion } = runFullNlpPipeline(text);
  const reply = generateLocalResponse({
    userText: text,
    nlp,
    emotion,
    rule: DEFAULT_RULES[0],
    strategy: 'empati',
    history,
  });

  assert.ok(reply.includes('Zeynep'), `Expected user name Zeynep in reply: ${reply}`);
});

test('detectToolIntent routes natural Turkish phrases and slash commands accurately', () => {
  const gen = detectToolIntent('Bana yıldızlı gece uzay manzarası görsel oluştur', 'auto');
  assert.equal(gen.tool, 'image_gen');
  assert.ok(gen.query.includes('yıldızlı'));

  const img = detectToolIntent('Ankara kalesi fotoğraf bul', 'auto');
  assert.equal(img.tool, 'image_search');
  assert.ok(img.query.includes('Ankara'));

  const vid = detectToolIntent('/video kuantum bilgisayarlar', 'auto');
  assert.equal(vid.tool, 'video_search');
  assert.equal(vid.query, 'kuantum bilgisayarlar');

  const web = detectToolIntent('yapay zeka gelişmelerini internetten ara', 'auto');
  assert.equal(web.tool, 'web');

  const explicit = detectToolIntent('sadece kedi', 'image_search');
  assert.equal(explicit.tool, 'image_search');
  assert.equal(explicit.query, 'sadece kedi');

  const chat = detectToolIntent('Bugün kendimi biraz yorgun hissediyorum', 'auto');
  assert.equal(chat.tool, 'chat');
});

test('generateVectorArtwork returns valid SVG markup reflecting prompt and emotion', () => {
  const art = generateVectorArtwork('Yıldızlı gece uzay manzarası', 'Meraklı');
  assert.ok(art.svgMarkup.startsWith('<svg'));
  assert.ok(art.svgMarkup.includes('Yıldızlı gece'));
  assert.ok(art.svgMarkup.includes('Duygu: Meraklı'));
  assert.ok(art.svgMarkup.includes('</svg>'));
});

test('generateLocalResponse uses UserProfile name when not spoken in history', () => {
  const text = 'Bugün çok mutluyum!';
  const { nlp, emotion } = runFullNlpPipeline(text);
  const reply = generateLocalResponse({
    userText: text,
    nlp,
    emotion,
    rule: DEFAULT_RULES[0],
    strategy: 'empati',
    history: [],
    userProfile: {
      name: 'Emre',
      role: 'Yazılımcı',
      interests: 'Yapay Zeka',
      addressStyle: 'sen',
      avatarColor: '#38BDF8',
    },
  });

  assert.ok(reply.includes('Emre'), `Expected UserProfile name Emre in reply: ${reply}`);
});

