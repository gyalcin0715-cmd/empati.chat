import { useEffect, useState } from 'react';
import { EMOTION_THEMES, STRATEGY_LABELS } from './constants/emotions';
import { generateSessionTitle } from './engine/conversationContext';
import {
  applyRlFeedback,
  createInitialQTable,
  DEFAULT_RULES,
  evaluateRuleEngine,
  generateLocalResponse,
  selectStrategy,
} from './engine/ruleAndRlEngine';
import { detectToolIntent, generateVectorArtwork } from './engine/toolRouterAndVisuals';
import { runFullNlpPipeline } from './engine/turkishNlp';
import { BrainPanel } from './components/BrainPanel';
import { ChatPanel } from './components/ChatPanel';
import { ProfileModal } from './components/ProfileModal';
import { SettingsModal } from './components/SettingsModal';
import { BrainTab, TopBar } from './components/TopBar';
import {
  AppSettings,
  BrainSnapshot,
  ChatMessage,
  ChatSession,
  ChatToolMode,
  FeedbackType,
  ImageAttachment,
  LearningEvent,
  MediaSearchItem,
  QTable,
  RuleDefinition,
  UserProfile,
  WebSource,
} from './types/chatbot';

const STORAGE_KEYS = {
  rules: 'empatilab_rules_v1',
  qTable: 'empatilab_qtable_v1',
  settings: 'empatilab_settings_v1',
  sessions: 'empatilab_sessions_v1',
  activeSessionId: 'empatilab_active_session_v1',
  profile: 'empatilab_profile_v1',
};

const DEFAULT_SETTINGS: AppSettings = {
  engineMode: 'local',
  learningStep: 10,
  explorationMode: 'adaptive',
  webSearchEnabled: true,
  responseLength: 'dengeli',
  autoSpeak: false,
};

const DEFAULT_PROFILE: UserProfile = {
  name: '',
  role: '',
  interests: '',
  addressStyle: 'sen',
  avatarColor: '#38BDF8',
};

function formatTimeNow(): string {
  return new Date().toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function createInitialMessages(): ChatMessage[] {
  return [
    {
      id: `welcome-${Date.now()}`,
      role: 'assistant',
      text: 'Merhaba! Ben EmpatiLab. Mesajlarındaki duyguyu ve bağlamı anlayarak sohbeti sürdürüyorum; ayrıca internet araması, görsel/video bulma, görsel oluşturma, sesle yazma ve görsel analizi araçlarını da kullanabilirsin.',
      timestamp: formatTimeNow(),
    },
  ];
}

function createNewSession(): ChatSession {
  const now = formatTimeNow();
  return {
    id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: 'Yeni Sohbet',
    createdAt: now,
    updatedAt: now,
    messages: createInitialMessages(),
    activeEmotion: 'Nötr',
    latestSnapshot: null,
    rejectedByEmotion: {},
  };
}

export default function App() {
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.sessions);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatSession[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [createNewSession()];
  });

  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem(STORAGE_KEYS.activeSessionId);
      if (savedId) return savedId;
    } catch {
      // ignore
    }
    return '';
  });

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? sessions[0];

  useEffect(() => {
    if (activeSession && activeSession.id !== activeSessionId) {
      setActiveSessionId(activeSession.id);
    }
  }, [activeSession, activeSessionId]);

  const [rules, setRules] = useState<RuleDefinition[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.rules);
      if (saved) return JSON.parse(saved) as RuleDefinition[];
    } catch {
      // ignore
    }
    return DEFAULT_RULES;
  });

  const [qTable, setQTable] = useState<QTable>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.qTable);
      if (saved) return JSON.parse(saved) as QTable;
    } catch {
      // ignore
    }
    return createInitialQTable();
  });

  const [hasExplicitSettings, setHasExplicitSettings] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(STORAGE_KEYS.settings));
    } catch {
      return false;
    }
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.settings);
      if (saved) {
        return { ...DEFAULT_SETTINGS, ...(JSON.parse(saved) as Partial<AppSettings>) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS;
  });

  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.profile);
      if (saved) {
        return { ...DEFAULT_PROFILE, ...(JSON.parse(saved) as Partial<UserProfile>) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_PROFILE;
  });

  const [learningEvents, setLearningEvents] = useState<LearningEvent[]>([]);
  const [brainTab, setBrainTab] = useState<BrainTab>('live');
  const [mobilePane, setMobilePane] = useState<'chat' | 'brain'>('chat');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [hasServerGeminiKey, setHasServerGeminiKey] = useState(false);
  const [toolMode, setToolMode] = useState<ChatToolMode>('auto');
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.sessions, JSON.stringify(sessions));
    } catch {
      // ignore
    }
  }, [sessions]);

  useEffect(() => {
    if (!activeSession?.id) return;
    try {
      localStorage.setItem(STORAGE_KEYS.activeSessionId, activeSession.id);
    } catch {
      // ignore
    }
  }, [activeSession?.id]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.rules, JSON.stringify(rules));
    } catch {
      // ignore
    }
  }, [rules]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.qTable, JSON.stringify(qTable));
    } catch {
      // ignore
    }
  }, [qTable]);

  useEffect(() => {
    if (!hasExplicitSettings) return;
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings, hasExplicitSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(userProfile));
    } catch {
      // ignore
    }
  }, [userProfile]);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.hasGeminiKey === 'boolean') {
          setHasServerGeminiKey(data.hasGeminiKey);
          if (data.hasGeminiKey && !hasExplicitSettings) {
            setSettings((prev) => ({ ...prev, engineMode: 'gemini' }));
          }
        }
      })
      .catch(() => {
        // Offline / local mode fallback
      });
  }, [hasExplicitSettings]);

  const speakText = (messageId: string, text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakingMessageId === messageId) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'tr-TR';
    utterance.rate = 1;
    utterance.onend = () => setSpeakingMessageId(null);
    utterance.onerror = () => setSpeakingMessageId(null);
    setSpeakingMessageId(messageId);
    window.speechSynthesis.speak(utterance);
  };

  const updateActiveSession = (
    updater: (sess: ChatSession) => ChatSession
  ) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === activeSession.id ? updater(s) : s))
    );
  };

  const handleSelectTab = (tab: BrainTab) => {
    setBrainTab(tab);
    setMobilePane('brain');
  };

  const handleNewChat = () => {
    const fresh = createNewSession();
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
  };

  const handleSelectSession = (id: string) => {
    setActiveSessionId(id);
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== id);
      if (remaining.length === 0) {
        const fresh = createNewSession();
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (id === activeSession.id) {
        setActiveSessionId(remaining[0].id);
      }
      return remaining;
    });
  };

  const appendAssistantMessage = (botMsg: ChatMessage) => {
    updateActiveSession((sess) => ({
      ...sess,
      updatedAt: formatTimeNow(),
      messages: [...sess.messages, botMsg],
    }));
    if (settings.autoSpeak && botMsg.text && !botMsg.isError) {
      speakText(botMsg.id, botMsg.text);
    }
  };

  const handleSendMessage = async (text: string, attachment?: ImageAttachment) => {
    const timestamp = formatTimeNow();
    const userMsgId = `u-${Date.now()}`;
    const currentMessages = activeSession.messages;
    const effectiveText = text.trim() || (attachment ? 'Görsel paylaşımı' : '');

    const userMsg: ChatMessage = {
      id: userMsgId,
      role: 'user',
      text: text.trim(),
      timestamp,
      attachment: attachment
        ? { name: attachment.name, dataUrl: attachment.dataUrl }
        : undefined,
    };

    // Run Turkish NLP & Emotion Engine
    const { nlp, emotion } = runFullNlpPipeline(effectiveText);
    const ruleMatch = evaluateRuleEngine(nlp, emotion, rules);
    const rejectedList =
      activeSession.rejectedByEmotion[emotion.dominant] ?? [];
    const { strategy, reason } = selectStrategy(
      emotion.dominant,
      qTable,
      ruleMatch.rule,
      rejectedList,
      settings.explorationMode
    );

    const snapshot: BrainSnapshot = {
      messageId: userMsgId,
      userText: effectiveText,
      timestamp,
      nlp,
      emotion,
      ruleMatch,
      selectedStrategy: strategy,
      strategyReason: reason,
      qScoresSnapshot: { ...qTable[emotion.dominant] },
      engineSource: settings.engineMode,
    };

    const isFirstUserMessage = !currentMessages.some((m) => m.role === 'user');
    const updatedTitle = isFirstUserMessage
      ? generateSessionTitle(effectiveText)
      : activeSession.title;

    updateActiveSession((sess) => ({
      ...sess,
      title: updatedTitle,
      updatedAt: timestamp,
      activeEmotion: emotion.dominant,
      latestSnapshot: snapshot,
      messages: [...sess.messages, userMsg],
    }));

    const { tool, query } = detectToolIntent(text, toolMode);

    // 1. Local Vector/Canvas Visual Generation
    if (tool === 'image_gen') {
      const promptText = query || effectiveText;
      const visual = generateVectorArtwork(promptText, emotion.dominant);
      const namePrefix = userProfile.name.trim() ? `${userProfile.name.trim()}, ` : '';
      appendAssistantMessage({
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: `${namePrefix}"${visual.title}" temalı görselini algılanan ${emotion.dominant} duygu paletine göre oluşturdum. Dilersen PNG olarak indirebilirsin.`,
        timestamp: formatTimeNow(),
        emotion: emotion.dominant,
        strategy,
        ruleNumber: ruleMatch.rule.number,
        feedback: null,
        snapshot,
        generatedVisual: visual,
        toolUsed: 'image_gen',
      });
      return;
    }

    // 2. Web Image Search
    if (tool === 'image_search') {
      setIsGenerating(true);
      try {
        const res = await fetch('/api/search/images', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: query || effectiveText }),
        });
        const data = (await res.json()) as { images?: MediaSearchItem[]; error?: string };
        if (!res.ok) throw new Error(data.error ?? 'Görsel araması yapılamadı.');
        const images = data.images ?? [];
        appendAssistantMessage({
          id: `a-${Date.now()}`,
          role: 'assistant',
          text:
            images.length > 0
              ? `"${query || effectiveText}" için bulduğum ${images.length} görseli aşağıda paylaşıyorum:`
              : `"${query || effectiveText}" için doğrudan görsel sonucu bulunamadı; farklı veya daha genel anahtar kelimeler deneyebilirsin.`,
          timestamp: formatTimeNow(),
          emotion: emotion.dominant,
          strategy,
          ruleNumber: ruleMatch.rule.number,
          feedback: null,
          snapshot,
          imageResults: images,
          toolUsed: 'image_search',
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Görsel arama hatası.';
        appendAssistantMessage({
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: `Görsel Arama Hatası: ${msg}`,
          timestamp: formatTimeNow(),
          isError: true,
        });
      } finally {
        setIsGenerating(false);
      }
      return;
    }

    // 3. Web Video Search
    if (tool === 'video_search') {
      setIsGenerating(true);
      try {
        const res = await fetch('/api/search/videos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: query || effectiveText }),
        });
        const data = (await res.json()) as { videos?: MediaSearchItem[]; error?: string };
        if (!res.ok) throw new Error(data.error ?? 'Video araması yapılamadı.');
        const videos = data.videos ?? [];
        appendAssistantMessage({
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: `"${query || effectiveText}" konusu için video ve anlatım kaynaklarını derledim:`,
          timestamp: formatTimeNow(),
          emotion: emotion.dominant,
          strategy,
          ruleNumber: ruleMatch.rule.number,
          feedback: null,
          snapshot,
          videoResults: videos,
          toolUsed: 'video_search',
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Video arama hatası.';
        appendAssistantMessage({
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: `Video Arama Hatası: ${msg}`,
          timestamp: formatTimeNow(),
          isError: true,
        });
      } finally {
        setIsGenerating(false);
      }
      return;
    }

    // 4. Live Internet Search
    if (tool === 'web') {
      setIsGenerating(true);
      try {
        const res = await fetch('/api/search/web', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: query || effectiveText }),
        });
        const data = (await res.json()) as {
          summary?: string;
          sources?: WebSource[];
          error?: string;
        };
        if (!res.ok) throw new Error(data.error ?? 'İnternet araması yapılamadı.');
        appendAssistantMessage({
          id: `a-${Date.now()}`,
          role: 'assistant',
          text:
            data.summary ||
            `"${query || effectiveText}" için internet kaynakları aşağıda listelendi.`,
          timestamp: formatTimeNow(),
          emotion: emotion.dominant,
          strategy,
          ruleNumber: ruleMatch.rule.number,
          feedback: null,
          snapshot,
          webSources: data.sources ?? [],
          toolUsed: 'web',
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'İnternet arama hatası.';
        appendAssistantMessage({
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: `Web Arama Hatası: ${msg}`,
          timestamp: formatTimeNow(),
          isError: true,
        });
      } finally {
        setIsGenerating(false);
      }
      return;
    }

    // 5. Standard Conversational Chat (Gemini multimodal + grounding OR Local Context NLP)
    if (settings.engineMode === 'gemini') {
      setIsGenerating(true);
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            emotion: emotion.dominant,
            confidence: emotion.confidence,
            intent: nlp.intent,
            tone: nlp.tone,
            ruleDirective: ruleMatch.rule.directive,
            strategyLabel: STRATEGY_LABELS[strategy],
            webSearchEnabled: settings.webSearchEnabled,
            responseLength: settings.responseLength,
            userProfile,
            attachment: attachment
              ? { mimeType: attachment.mimeType, base64Data: attachment.base64Data }
              : undefined,
            history: currentMessages
              .filter((m) => !m.isError)
              .slice(-12)
              .map((m) => ({
                role: m.role,
                text: m.text,
              })),
          }),
        });

        const data = (await res.json()) as {
          reply?: string;
          webSources?: WebSource[];
          error?: string;
        };
        if (!res.ok) {
          throw new Error(
            data?.error ?? 'Sunucu LLM yanıtı alınırken bir hata oluştu.'
          );
        }

        appendAssistantMessage({
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply ?? '',
          timestamp: formatTimeNow(),
          emotion: emotion.dominant,
          strategy,
          ruleNumber: ruleMatch.rule.number,
          feedback: null,
          snapshot,
          webSources: data.webSources,
        });
      } catch (err: unknown) {
        const errMsg =
          err instanceof Error
            ? err.message
            : 'Sunucu LLM bağlantısı kurulamadı.';
        appendAssistantMessage({
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: `Sunucu LLM Modu Hatası: ${errMsg}`,
          timestamp: formatTimeNow(),
          isError: true,
        });
      } finally {
        setIsGenerating(false);
      }
      return;
    }

    // Context-aware multi-turn local Turkish dialogue response
    const replyText = generateLocalResponse({
      userText: text,
      nlp,
      emotion,
      rule: ruleMatch.rule,
      strategy,
      history: currentMessages,
      userProfile,
      hasAttachment: Boolean(attachment),
    });

    appendAssistantMessage({
      id: `a-${Date.now()}`,
      role: 'assistant',
      text: replyText,
      timestamp: formatTimeNow(),
      emotion: emotion.dominant,
      strategy,
      ruleNumber: ruleMatch.rule.number,
      feedback: null,
      snapshot,
    });
  };

  const handleFeedback = (
    messageId: string,
    feedback: Exclude<FeedbackType, null>
  ) => {
    const targetMsg = activeSession.messages.find((m) => m.id === messageId);
    if (
      !targetMsg ||
      !targetMsg.emotion ||
      !targetMsg.strategy ||
      targetMsg.feedback
    ) {
      return;
    }

    const delta =
      feedback === 'up' ? settings.learningStep : -settings.learningStep;

    const { updatedQTable, previousScore, newScore } = applyRlFeedback(
      qTable,
      targetMsg.emotion,
      targetMsg.strategy,
      delta
    );

    setQTable(updatedQTable);

    updateActiveSession((sess) => {
      const existingRejected =
        sess.rejectedByEmotion[targetMsg.emotion!] ?? [];
      const nextRejected =
        feedback === 'down'
          ? existingRejected.includes(targetMsg.strategy!)
            ? existingRejected
            : [...existingRejected, targetMsg.strategy!]
          : existingRejected.filter((s) => s !== targetMsg.strategy);

      return {
        ...sess,
        rejectedByEmotion: {
          ...sess.rejectedByEmotion,
          [targetMsg.emotion!]: nextRejected,
        },
        messages: sess.messages.map((m) =>
          m.id === messageId ? { ...m, feedback, feedbackDelta: delta } : m
        ),
      };
    });

    setLearningEvents((prev) => [
      {
        id: `ev-${Date.now()}`,
        timestamp: formatTimeNow(),
        emotion: targetMsg.emotion!,
        strategy: targetMsg.strategy!,
        delta,
        previousScore,
        newScore,
      },
      ...prev,
    ]);
  };

  const handleUpdateRule = (updated: RuleDefinition) => {
    setRules((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  const handleAddRule = (newRule: Omit<RuleDefinition, 'id' | 'number'>) => {
    const maxNum = rules.reduce((max, r) => Math.max(max, r.number), 0);
    const created: RuleDefinition = {
      ...newRule,
      id: `rule-custom-${Date.now()}`,
      number: maxNum + 1,
    };
    setRules((prev) => [...prev, created]);
  };

  const handleDeleteRule = (id: string) => {
    setRules((prev) => prev.filter((r) => r.id !== id));
  };

  const handleResetRules = () => {
    setRules(DEFAULT_RULES);
  };

  const handleResetQTable = () => {
    setQTable(createInitialQTable());
    updateActiveSession((sess) => ({ ...sess, rejectedByEmotion: {} }));
    setLearningEvents([]);
  };

  const handleChangeSettings = (next: AppSettings) => {
    setHasExplicitSettings(true);
    setSettings(next);
  };

  const handleExportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      userProfile,
      settings,
      rules,
      qTable,
      sessions,
      learningEvents,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `empatilab-yedek-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClearAllSessions = () => {
    const fresh = createNewSession();
    setSessions([fresh]);
    setActiveSessionId(fresh.id);
    setLearningEvents([]);
  };

  const theme = EMOTION_THEMES[activeSession.activeEmotion];

  return (
    <div className="min-h-screen h-screen flex flex-col bg-[#080C14] text-slate-100 overflow-hidden">
      <TopBar
        activeTab={brainTab}
        userProfile={userProfile}
        onSelectTab={handleSelectTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onNewChat={handleNewChat}
      />

      {/* Mobile pane switcher (visible below lg) */}
      <div className="flex lg:hidden items-center justify-between gap-2 px-4 py-2 border-b border-white/[0.08] bg-[#0B101B] shrink-0">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#121A2A] border border-white/[0.06]">
          <button
            type="button"
            onClick={() => setMobilePane('chat')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mobilePane === 'chat'
                ? 'bg-slate-800 text-slate-50'
                : 'text-slate-400'
            }`}
          >
            Sohbet
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('brain')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              mobilePane === 'brain'
                ? 'bg-slate-800 text-slate-50'
                : 'text-slate-400'
            }`}
          >
            Beyin Paneli
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className={theme.textClass}>{activeSession.activeEmotion}</span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <button
            type="button"
            onClick={() => setIsProfileOpen(true)}
            className="text-slate-300 underline underline-offset-2 cursor-pointer"
          >
            Profil
          </button>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="text-slate-300 underline underline-offset-2 cursor-pointer"
          >
            Ayarlar
          </button>
        </div>
      </div>

      {/* Main 2-panel workbench */}
      <main className="flex-1 min-h-0 p-3 sm:p-5 lg:p-6">
        <div className="h-full max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div
            className={`lg:col-span-7 min-h-0 h-full ${
              mobilePane === 'chat' ? 'block' : 'hidden lg:block'
            }`}
          >
            <ChatPanel
              messages={activeSession.messages}
              activeEmotion={activeSession.activeEmotion}
              isGenerating={isGenerating}
              sessions={sessions}
              activeSessionId={activeSession.id}
              toolMode={toolMode}
              engineMode={settings.engineMode}
              speakingMessageId={speakingMessageId}
              onChangeToolMode={setToolMode}
              onSendMessage={handleSendMessage}
              onFeedback={handleFeedback}
              onSelectSession={handleSelectSession}
              onDeleteSession={handleDeleteSession}
              onNewChat={handleNewChat}
              onSpeakMessage={speakText}
              onSwitchToLocalEngine={() =>
                handleChangeSettings({ ...settings, engineMode: 'local' })
              }
            />
          </div>

          <div
            className={`lg:col-span-5 min-h-0 h-full ${
              mobilePane === 'brain' ? 'block' : 'hidden lg:block'
            }`}
          >
            <BrainPanel
              activeTab={brainTab}
              onSelectTab={setBrainTab}
              snapshot={activeSession.latestSnapshot}
              activeEmotion={activeSession.activeEmotion}
              qTable={qTable}
              rules={rules}
              learningEvents={learningEvents}
              onUpdateRule={handleUpdateRule}
              onAddRule={handleAddRule}
              onDeleteRule={handleDeleteRule}
              onResetRules={handleResetRules}
              onResetQTable={handleResetQTable}
            />
          </div>
        </div>
      </main>

      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        hasServerGeminiKey={hasServerGeminiKey}
        onClose={() => setIsSettingsOpen(false)}
        onChangeSettings={handleChangeSettings}
        onResetAllQTable={handleResetQTable}
        onResetRules={handleResetRules}
        onExportData={handleExportData}
        onClearAllSessions={handleClearAllSessions}
      />

      <ProfileModal
        isOpen={isProfileOpen}
        profile={userProfile}
        sessions={sessions}
        learningEvents={learningEvents}
        onClose={() => setIsProfileOpen(false)}
        onSaveProfile={setUserProfile}
      />
    </div>
  );
}
