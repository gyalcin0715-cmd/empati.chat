import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Compass,
  Download,
  ExternalLink,
  Globe,
  HeartHandshake,
  History,
  Image as ImageIcon,
  ImagePlus,
  MessageSquare,
  Mic,
  MicOff,
  PlayCircle,
  Plus,
  Send,
  ShieldAlert,
  Smile,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  EMOTION_THEMES,
  QUICK_EMOTION_PROMPTS,
  STRATEGY_LABELS,
} from '../constants/emotions';
import {
  ChatMessage,
  ChatSession,
  ChatToolMode,
  EmotionType,
  EngineMode,
  FeedbackType,
  GeneratedVisual,
  ImageAttachment,
} from '../types/chatbot';

interface ChatPanelProps {
  messages: ChatMessage[];
  activeEmotion: EmotionType;
  isGenerating: boolean;
  sessions: ChatSession[];
  activeSessionId: string;
  toolMode: ChatToolMode;
  engineMode: EngineMode;
  speakingMessageId: string | null;
  onChangeToolMode: (mode: ChatToolMode) => void;
  onSendMessage: (text: string, attachment?: ImageAttachment) => void;
  onFeedback: (messageId: string, feedback: Exclude<FeedbackType, null>) => void;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onNewChat: () => void;
  onSpeakMessage: (messageId: string, text: string) => void;
  onSwitchToLocalEngine: () => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const TOOL_MODE_OPTIONS: Array<{
  id: ChatToolMode;
  label: string;
  placeholder: string;
}> = [
  {
    id: 'auto',
    label: 'Otomatik',
    placeholder: 'Mesajınızı yazın (veya "görsel oluştur...", "kedi fotoğrafı bul..." deyin)...',
  },
  {
    id: 'web',
    label: 'Web Ara',
    placeholder: 'İnternette araştırmak istediğiniz konuyu yazın...',
  },
  {
    id: 'image_search',
    label: 'Görsel Bul',
    placeholder: 'Bulmak istediğiniz fotoğraf veya görseli yazın...',
  },
  {
    id: 'video_search',
    label: 'Video Bul',
    placeholder: 'Bulmak istediğiniz video konusunu yazın...',
  },
  {
    id: 'image_gen',
    label: 'Görsel Üret',
    placeholder: 'Oluşturmak istediğiniz sahneyi tarif edin (Örn: yıldızlı gece uzay)...',
  },
];

function downloadGeneratedVisualPng(visual: GeneratedVisual) {
  const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(visual.svgMarkup)}`;
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 450;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, 800, 450);
      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `empatilab-gorsel-${Date.now()}.png`;
      a.click();
    }
  };
  img.onerror = () => {
    const a = document.createElement('a');
    a.href = svgDataUrl;
    a.download = `empatilab-gorsel-${Date.now()}.svg`;
    a.click();
  };
  img.src = svgDataUrl;
}

export function EmotionIcon({
  emotion,
  className = 'w-4 h-4',
}: {
  emotion: EmotionType;
  className?: string;
}) {
  switch (emotion) {
    case 'Mutlu':
      return <Smile className={className} aria-hidden="true" />;
    case 'Üzgün':
      return <HeartHandshake className={className} aria-hidden="true" />;
    case 'Öfkeli':
      return <ShieldAlert className={className} aria-hidden="true" />;
    case 'Kaygılı':
      return <AlertCircle className={className} aria-hidden="true" />;
    case 'Meraklı':
      return <Compass className={className} aria-hidden="true" />;
    case 'Nötr':
    default:
      return <MessageSquare className={className} aria-hidden="true" />;
  }
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  activeEmotion,
  isGenerating,
  sessions,
  activeSessionId,
  toolMode,
  engineMode,
  speakingMessageId,
  onChangeToolMode,
  onSendMessage,
  onFeedback,
  onSelectSession,
  onDeleteSession,
  onNewChat,
  onSpeakMessage,
  onSwitchToLocalEngine,
}) => {
  const [input, setInput] = useState('');
  const [showSessions, setShowSessions] = useState(false);
  const [pendingAttachment, setPendingAttachment] = useState<ImageAttachment | undefined>(undefined);
  const [composerNotice, setComposerNotice] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const theme = EMOTION_THEMES[activeEmotion];

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isGenerating]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if ((!trimmed && !pendingAttachment) || isGenerating) return;
    setComposerNotice(null);
    onSendMessage(trimmed, pendingAttachment);
    setInput('');
    setPendingAttachment(undefined);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setComposerNotice(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setComposerNotice('Sadece görsel dosyaları (PNG, JPG, WebP) eklenebilir.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setComposerNotice('Eklenen görsel en fazla 4 MB boyutunda olabilir.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const dataUrl = reader.result;
        const commaIdx = dataUrl.indexOf(',');
        const base64Data = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
        setPendingAttachment({
          name: file.name,
          mimeType: file.type,
          dataUrl,
          base64Data,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleToggleDictation = () => {
    setComposerNotice(null);
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setComposerNotice('Bu tarayıcıda sesle yazma (Web Speech API) desteklenmiyor.');
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = 'tr-TR';
      recognition.interimResults = false;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i++) {
          const item = event.results[i]?.[0]?.transcript;
          if (item) parts.push(item.trim());
        }
        const spoken = parts.join(' ').trim();
        if (spoken) {
          setInput((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
        }
      };

      recognition.onerror = (ev) => {
        setIsListening(false);
        if (ev.error === 'not-allowed') {
          setComposerNotice('Mikrofon izni verilmedi. Tarayıcı ayarlarından izin verebilirsiniz.');
        } else if (ev.error !== 'aborted') {
          setComposerNotice('Ses algılanamadı, tekrar deneyebilirsiniz.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setComposerNotice('Sesle yazma başlatılamadı.');
    }
  };

  const activeToolOption =
    TOOL_MODE_OPTIONS.find((t) => t.id === toolMode) ?? TOOL_MODE_OPTIONS[0];

  return (
    <section
      aria-label="Sohbet Arayüzü"
      data-testid="chat-panel"
      data-emotion={activeEmotion}
      style={{
        borderColor: theme.borderTint,
        boxShadow: theme.subtleGlow,
      }}
      className="flex flex-col h-full min-h-0 rounded-xl border bg-[#0D131F] transition-colors duration-300 overflow-hidden"
    >
      {/* Chat panel contextual header */}
      <div
        style={{ backgroundColor: theme.surfaceTint }}
        className="flex items-center justify-between gap-3 px-5 py-3 border-b border-white/[0.08] transition-colors duration-300 shrink-0"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            style={{
              color: theme.accentHex,
              borderColor: theme.borderTint,
            }}
            className="flex items-center justify-center w-9 h-9 rounded-lg border bg-[#0B101B] shrink-0 transition-colors duration-300"
          >
            <EmotionIcon emotion={activeEmotion} className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-sm font-semibold text-slate-100 truncate">
              Duyguya Duyarlı Sohbet Asistanı
            </h1>
            <div className="flex items-center gap-2 text-xs text-slate-400 truncate">
              <span className={theme.textClass}>Aktif Duygu: {theme.label}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{theme.description}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          aria-expanded={showSessions}
          onClick={() => setShowSessions((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            showSessions
              ? 'bg-white/[0.12] border-white/[0.2] text-slate-50'
              : 'bg-[#0B101B]/80 border-white/[0.1] text-slate-300 hover:text-slate-100 hover:bg-white/[0.08]'
          }`}
        >
          <History className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sohbetler ({sessions.length})</span>
        </button>
      </div>

      {/* Collapsible Saved Chats Drawer */}
      {showSessions && (
        <div
          aria-label="Kayıtlı Sohbetler"
          data-testid="saved-sessions-drawer"
          className="border-b border-white/[0.08] bg-[#0A0F1A] px-5 py-3.5 space-y-2.5 max-h-64 overflow-y-auto custom-scrollbar shrink-0"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-slate-200">
              Kayıtlı Sohbetler
            </span>
            <button
              type="button"
              onClick={() => {
                onNewChat();
                setShowSessions(false);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-300 hover:text-sky-200 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Yeni Sohbet Başlat</span>
            </button>
          </div>

          <div className="space-y-1.5">
            {sessions.map((sess) => {
              const isCurrent = sess.id === activeSessionId;
              const sTheme = EMOTION_THEMES[sess.activeEmotion];
              const userMsgCount = sess.messages.filter(
                (m) => m.role === 'user'
              ).length;

              return (
                <div
                  key={sess.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border transition-colors ${
                    isCurrent
                      ? 'bg-white/[0.07] border-white/[0.18]'
                      : 'bg-[#111827] border-white/[0.06] hover:border-white/[0.14]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSession(sess.id);
                      setShowSessions(false);
                    }}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="text-xs font-medium text-slate-100 truncate">
                      {sess.title}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                      <span className={sTheme.textClass}>{sess.activeEmotion}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {userMsgCount} mesaj
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{sess.updatedAt}</span>
                    </div>
                  </button>

                  {sessions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteSession(sess.id)}
                      aria-label={`"${sess.title}" sohbetini sil`}
                      className="p-1.5 rounded text-slate-400 hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Messages area */}
      <div
        className="flex-1 overflow-y-auto px-5 py-4 space-y-4 custom-scrollbar"
        aria-live="polite"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const msgTheme = msg.emotion ? EMOTION_THEMES[msg.emotion] : theme;
          const isSpeaking = speakingMessageId === msg.id;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                style={
                  !isUser
                    ? {
                        borderColor: msg.isError
                          ? 'rgba(248, 113, 113, 0.35)'
                          : msgTheme.borderTint,
                      }
                    : undefined
                }
                className={`max-w-[92%] sm:max-w-[85%] rounded-xl px-4 py-3 text-[15px] leading-relaxed ${
                  isUser
                    ? 'bg-slate-800/90 text-slate-50 border border-white/[0.08]'
                    : msg.isError
                      ? 'bg-red-950/30 text-red-200 border'
                      : 'bg-[#121A2A] text-slate-100 border transition-colors duration-300'
                }`}
              >
                {/* User attached image preview */}
                {msg.attachment && (
                  <div className="mb-2.5">
                    <img
                      src={msg.attachment.dataUrl}
                      alt={msg.attachment.name}
                      className="max-h-52 rounded-lg border border-white/[0.12] object-cover"
                    />
                    <div className="text-[11px] text-slate-400 mt-1 font-mono truncate">
                      {msg.attachment.name}
                    </div>
                  </div>
                )}

                {msg.text && <p className="whitespace-pre-wrap">{msg.text}</p>}

                {/* Generated Artwork Preview */}
                {msg.generatedVisual && (
                  <div className="mt-3 rounded-lg border border-white/[0.1] bg-[#0B101B] overflow-hidden">
                    <img
                      src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(
                        msg.generatedVisual.svgMarkup
                      )}`}
                      alt={msg.generatedVisual.title}
                      className="w-full h-auto block aspect-[16/9] object-cover"
                    />
                    <div className="flex items-center justify-between gap-2 px-3 py-2 border-t border-white/[0.08] text-xs">
                      <span className="text-slate-300 truncate">
                        {msg.generatedVisual.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => downloadGeneratedVisualPng(msg.generatedVisual!)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/[0.07] hover:bg-white/[0.14] text-slate-100 text-[11px] font-medium transition-colors shrink-0 cursor-pointer"
                      >
                        <Download className="w-3 h-3" aria-hidden="true" />
                        <span>PNG İndir</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Web Search Image Results Grid */}
                {msg.imageResults && msg.imageResults.length > 0 && (
                  <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {msg.imageResults.map((imgItem, idx) => {
                      const imgKey = `${msg.id}-img-${idx}`;
                      const hasFailed = failedImages[imgKey];
                      return (
                        <a
                          key={imgKey}
                          href={imgItem.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group rounded-lg border border-white/[0.1] bg-[#0B101B] overflow-hidden hover:border-sky-400/50 transition-colors"
                        >
                          <div className="aspect-[4/3] bg-slate-900 flex items-center justify-center overflow-hidden">
                            {!hasFailed && imgItem.thumbnailUrl ? (
                              <img
                                src={imgItem.thumbnailUrl}
                                alt={imgItem.title}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setFailedImages((prev) => ({
                                    ...prev,
                                    [imgKey]: true,
                                  }))
                                }
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <ImageIcon className="w-6 h-6 text-slate-500" aria-hidden="true" />
                            )}
                          </div>
                          <div className="p-2">
                            <div className="text-[11px] font-medium text-slate-200 truncate">
                              {imgItem.title}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {imgItem.source}
                            </div>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                )}

                {/* Video Search Results List */}
                {msg.videoResults && msg.videoResults.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {msg.videoResults.map((vid, idx) => (
                      <a
                        key={`${msg.id}-vid-${idx}`}
                        href={vid.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-start gap-3 p-2.5 rounded-lg border border-white/[0.08] bg-[#0B101B] hover:border-sky-400/50 transition-colors"
                      >
                        <PlayCircle
                          className="w-5 h-5 text-sky-300 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-slate-100 truncate">
                            {vid.title}
                          </div>
                          {vid.description && (
                            <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                              {vid.description}
                            </p>
                          )}
                          <div className="flex items-center gap-1.5 text-[11px] text-sky-300 mt-1">
                            <span>{vid.source}</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                )}

                {/* Grounded Web Sources */}
                {msg.webSources && msg.webSources.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-white/[0.07] space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
                      <Globe className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                      <span>İnternet Kaynakları</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.webSources.map((src, idx) => (
                        <a
                          key={`${msg.id}-src-${idx}`}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0B101B] border border-white/[0.09] hover:border-sky-400/50 text-[11px] text-sky-200 max-w-[230px] truncate transition-colors"
                        >
                          <span className="truncate">{src.title}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Clean unboxed metadata below assistant message */}
                {!isUser && !msg.isError && msg.emotion && msg.strategy && (
                  <div className="mt-2.5 pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className={msgTheme.textClass}>{msg.emotion}</span>
                      <span aria-hidden="true">·</span>
                      <span>Strateji: {STRATEGY_LABELS[msg.strategy]}</span>
                      {msg.ruleNumber ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">Kural #{msg.ruleNumber}</span>
                        </>
                      ) : null}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{msg.timestamp}</span>
                    </div>

                    {msg.text && (
                      <button
                        type="button"
                        onClick={() => onSpeakMessage(msg.id, msg.text)}
                        aria-label={isSpeaking ? 'Sesli okumayı durdur' : 'Cevabı sesli oku'}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] transition-colors cursor-pointer ${
                          isSpeaking
                            ? 'bg-sky-500/20 text-sky-200'
                            : 'hover:bg-white/[0.08] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {isSpeaking ? (
                          <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{isSpeaking ? 'Durdur' : 'Dinle'}</span>
                      </button>
                    )}
                  </div>
                )}

                {msg.isError && engineMode === 'gemini' && (
                  <div className="mt-3 pt-2.5 border-t border-red-400/20 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={onSwitchToLocalEngine}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-950 hover:bg-white transition-colors cursor-pointer"
                    >
                      Yerel Türkçe NLP Moduna Geç
                    </button>
                  </div>
                )}

                {isUser && (
                  <div className="mt-1.5 text-[11px] text-slate-400 font-mono text-right">
                    {msg.timestamp}
                  </div>
                )}
              </div>

              {/* Feedback row under every real assistant message */}
              {!isUser && !msg.isError && msg.emotion && msg.strategy && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={msg.feedback !== null && msg.feedback !== undefined}
                    onClick={() => onFeedback(msg.id, 'up')}
                    aria-label={`Bu cevaba olumlu geri bildirim ver (${STRATEGY_LABELS[msg.strategy]})`}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default ${
                      msg.feedback === 'up'
                        ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                        : msg.feedback === 'down'
                          ? 'bg-white/[0.02] border-white/[0.06] text-slate-600 opacity-50'
                          : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-emerald-500/10 hover:border-emerald-400/30 hover:text-emerald-200'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>İşe yaradı</span>
                  </button>

                  <button
                    type="button"
                    disabled={msg.feedback !== null && msg.feedback !== undefined}
                    onClick={() => onFeedback(msg.id, 'down')}
                    aria-label={`Bu cevaba olumsuz geri bildirim ver (${STRATEGY_LABELS[msg.strategy]})`}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default ${
                      msg.feedback === 'down'
                        ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                        : msg.feedback === 'up'
                          ? 'bg-white/[0.02] border-white/[0.06] text-slate-600 opacity-50'
                          : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-amber-500/10 hover:border-amber-400/30 hover:text-amber-200'
                    }`}
                  >
                    <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Geliştirilmeli</span>
                  </button>

                  {msg.feedback && typeof msg.feedbackDelta === 'number' && (
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        msg.feedbackDelta > 0 ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {msg.feedbackDelta > 0 ? `+${msg.feedbackDelta}` : msg.feedbackDelta} XP
                      {' · '}
                      {msg.feedback === 'up'
                        ? 'Strateji pekiştirildi'
                        : 'Alternatif stratejiye geçilecek'}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {isGenerating && (
          <div className="flex items-start">
            <div className="rounded-xl px-4 py-3 bg-[#121A2A] border border-white/[0.08] text-sm text-slate-400">
              İstek işleniyor, duygu analizi ve araç sonuçları hazırlanıyor...
            </div>
          </div>
        )}

        <div ref={listEndRef} />
      </div>

      {/* Quick Emotion Prompt Buttons + Tool Bar + Input Area */}
      <div className="border-t border-white/[0.08] bg-[#0B101B] px-4 py-3 space-y-2.5 shrink-0">
        <div>
          <p className="text-[11px] text-slate-400 mb-1.5">
            Hızlı Test Duygu Örnekleri
          </p>
          <div className="flex items-center gap-1.5 overflow-x-auto sm:flex-wrap sm:overflow-visible pb-1 sm:pb-0 custom-scrollbar">
            {QUICK_EMOTION_PROMPTS.map((item) => {
              const pTheme = EMOTION_THEMES[item.emotionHint];
              return (
                <button
                  key={item.label}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => onSendMessage(item.text)}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium bg-white/[0.04] hover:bg-white/[0.09] text-slate-200 border border-white/[0.09] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <span
                    style={{ color: pTheme.accentHex }}
                    className="mr-1.5 font-mono"
                  >
                    {item.emotionHint}
                  </span>
                  <span className="text-slate-500 mr-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Built-in Tool Mode Selector */}
        <div
          role="group"
          aria-label="Asistan Araç Modu"
          className="flex items-center gap-1.5 overflow-x-auto pb-0.5 custom-scrollbar"
        >
          {TOOL_MODE_OPTIONS.map((opt) => {
            const active = toolMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeToolMode(opt.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-sky-500/15 border-sky-400/50 text-sky-200'
                    : 'bg-[#121A2A] border-white/[0.07] text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.id === 'web' && <Globe className="w-3 h-3" aria-hidden="true" />}
                {opt.id === 'image_search' && <ImageIcon className="w-3 h-3" aria-hidden="true" />}
                {opt.id === 'video_search' && <PlayCircle className="w-3 h-3" aria-hidden="true" />}
                {opt.id === 'image_gen' && <Sparkles className="w-3 h-3" aria-hidden="true" />}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {/* Pending Attachment Preview & Composer Notices */}
        {pendingAttachment && (
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#121A2A] border border-white/[0.1]">
            <img
              src={pendingAttachment.dataUrl}
              alt={pendingAttachment.name}
              className="w-10 h-10 rounded object-cover border border-white/[0.12] shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs text-slate-200 truncate">{pendingAttachment.name}</div>
              <div className="text-[11px] text-slate-400">Görsel mesaja eklendi</div>
            </div>
            <button
              type="button"
              onClick={() => setPendingAttachment(undefined)}
              aria-label="Ekli görseli kaldır"
              className="p-1 rounded text-slate-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {composerNotice && (
          <p className="text-xs text-amber-300">{composerNotice}</p>
        )}

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Görsel dosyası seç"
          />

          <button
            type="button"
            disabled={isGenerating}
            onClick={() => fileInputRef.current?.click()}
            aria-label="Görsel ekle"
            title="Görsel ekle"
            className="p-2.5 rounded-lg bg-[#121A2A] hover:bg-white/[0.08] text-slate-300 border border-white/[0.1] transition-colors shrink-0 cursor-pointer disabled:opacity-50"
          >
            <ImagePlus className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={isGenerating}
            onClick={handleToggleDictation}
            aria-label={isListening ? 'Sesle yazmayı durdur' : 'Sesle yaz'}
            title={isListening ? 'Dinlemeyi durdur' : 'Mikrofon ile sesle yaz'}
            className={`p-2.5 rounded-lg border transition-colors shrink-0 cursor-pointer disabled:opacity-50 ${
              isListening
                ? 'bg-red-500/20 border-red-400/50 text-red-200'
                : 'bg-[#121A2A] hover:bg-white/[0.08] text-slate-300 border-white/[0.1]'
            }`}
          >
            {isListening ? (
              <MicOff className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Mic className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <label htmlFor="chat-message-input" className="sr-only">
            Mesajınızı yazın
          </label>
          <input
            id="chat-message-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isListening
                ? 'Dinleniyor... Türkçe konuşabilirsiniz'
                : activeToolOption.placeholder
            }
            disabled={isGenerating}
            className="flex-1 min-w-0 bg-[#121A2A] text-slate-100 placeholder-slate-500 text-sm px-3.5 py-2.5 rounded-lg border border-white/[0.1] focus:outline-none focus:border-sky-400/60 transition-colors"
          />

          <button
            type="submit"
            disabled={(!input.trim() && !pendingAttachment) || isGenerating}
            style={{
              backgroundColor: theme.accentHex,
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-950 hover:opacity-90 disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>Gönder</span>
          </button>
        </form>
      </div>
    </section>
  );
};
