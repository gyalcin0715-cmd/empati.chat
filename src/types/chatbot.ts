export type EmotionType =
  | 'Mutlu'
  | 'Üzgün'
  | 'Öfkeli'
  | 'Kaygılı'
  | 'Meraklı'
  | 'Nötr';

export type IntentType = 'Soru' | 'Şikayet' | 'Sohbet' | 'Paylaşım';

export type ToneType =
  | 'Coşkulu'
  | 'Kırılgan'
  | 'Gergin'
  | 'Endişeli'
  | 'Araştırmacı'
  | 'Dengeli';

export type StrategyId = 'empati' | 'cozum' | 'mizah' | 'kisa';

export interface StrategyMeta {
  id: StrategyId;
  label: string;
  shortDesc: string;
}

export interface NlpAnalysis {
  normalizedText: string;
  tokens: string[];
  keywords: string[];
  intent: IntentType;
  tone: ToneType;
  hasNegation: boolean;
  intensifierCount: number;
  hasQuestionMark: boolean;
  hasExclamation: boolean;
}

export interface EmotionScoreItem {
  emotion: EmotionType;
  score: number;
  percentage: number;
}

export interface EmotionResult {
  dominant: EmotionType;
  confidence: number;
  distribution: EmotionScoreItem[];
  matchedSignals: string[];
}

export interface RuleDefinition {
  id: string;
  number: number;
  name: string;
  emotion: EmotionType;
  triggerKeywords: string[];
  directive: string;
  preferredStrategy: StrategyId;
  active: boolean;
  isCustom?: boolean;
}

export interface RuleMatchResult {
  rule: RuleDefinition;
  matchReason: string;
}

export type QTable = Record<EmotionType, Record<StrategyId, number>>;

export interface LearningEvent {
  id: string;
  timestamp: string;
  emotion: EmotionType;
  strategy: StrategyId;
  delta: number;
  previousScore: number;
  newScore: number;
}

export interface BrainSnapshot {
  messageId: string;
  userText: string;
  timestamp: string;
  nlp: NlpAnalysis;
  emotion: EmotionResult;
  ruleMatch: RuleMatchResult;
  selectedStrategy: StrategyId;
  strategyReason: string;
  qScoresSnapshot: Record<StrategyId, number>;
  engineSource: 'local' | 'gemini';
}

export type FeedbackType = 'up' | 'down' | null;

export type EngineMode = 'local' | 'gemini';
export type ResponseLength = 'kisa' | 'dengeli' | 'detayli';
export type ChatToolMode = 'auto' | 'web' | 'image_search' | 'video_search' | 'image_gen';

export interface AppSettings {
  engineMode: EngineMode;
  learningStep: number;
  explorationMode: 'greedy' | 'adaptive';
  webSearchEnabled: boolean;
  responseLength: ResponseLength;
  autoSpeak: boolean;
}

export interface UserProfile {
  name: string;
  role: string;
  interests: string;
  addressStyle: 'sen' | 'siz';
  avatarColor: string;
  avatarDataUrl?: string;
}

export interface ImageAttachment {
  name: string;
  mimeType: string;
  dataUrl: string;
  base64Data: string;
}

export interface WebSource {
  title: string;
  url: string;
  snippet?: string;
}

export interface MediaSearchItem {
  title: string;
  url: string;
  thumbnailUrl?: string;
  source: string;
  description?: string;
}

export interface GeneratedVisual {
  prompt: string;
  svgMarkup: string;
  title: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  emotion?: EmotionType;
  strategy?: StrategyId;
  ruleNumber?: number;
  feedback?: FeedbackType;
  feedbackDelta?: number;
  snapshot?: BrainSnapshot;
  isError?: boolean;
  attachment?: {
    name: string;
    dataUrl: string;
  };
  webSources?: WebSource[];
  imageResults?: MediaSearchItem[];
  videoResults?: MediaSearchItem[];
  generatedVisual?: GeneratedVisual;
  toolUsed?: ChatToolMode;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
  activeEmotion: EmotionType;
  latestSnapshot: BrainSnapshot | null;
  rejectedByEmotion: Partial<Record<EmotionType, StrategyId[]>>;
}

