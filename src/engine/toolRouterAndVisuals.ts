import { ChatToolMode, EmotionType, GeneratedVisual } from '../types/chatbot';
import { foldTurkishAscii, normalizeTurkish } from './turkishNlp';

export type ResolvedToolAction =
  | 'chat'
  | 'web'
  | 'image_search'
  | 'video_search'
  | 'image_gen';

function cleanQueryForTool(raw: string, phrasesToStrip: string[]): string {
  let result = raw.trim();
  for (const phrase of phrasesToStrip) {
    const regex = new RegExp(phrase, 'gi');
    result = result.replace(regex, ' ');
  }
  return result.replace(/\s+/g, ' ').replace(/^[,\-:.!?]+|[,\-:.!?]+$/g, '').trim() || raw.trim();
}

export function detectToolIntent(
  text: string,
  explicitMode: ChatToolMode = 'auto'
): { tool: ResolvedToolAction; query: string } {
  const trimmed = text.trim();
  const norm = normalizeTurkish(trimmed);
  const folded = foldTurkishAscii(norm);

  if (explicitMode !== 'auto') {
    return { tool: explicitMode, query: trimmed };
  }

  // Slash commands
  if (/^\/(gorsel|görsel|çiz|ciz)\s+/i.test(trimmed)) {
    return {
      tool: 'image_gen',
      query: trimmed.replace(/^\/(gorsel|görsel|çiz|ciz)\s+/i, '').trim(),
    };
  }
  if (/^\/(gorselbul|görselbul|resim)\s+/i.test(trimmed)) {
    return {
      tool: 'image_search',
      query: trimmed.replace(/^\/(gorselbul|görselbul|resim)\s+/i, '').trim(),
    };
  }
  if (/^\/video\s+/i.test(trimmed)) {
    return {
      tool: 'video_search',
      query: trimmed.replace(/^\/video\s+/i, '').trim(),
    };
  }
  if (/^\/ara\s+/i.test(trimmed)) {
    return {
      tool: 'web',
      query: trimmed.replace(/^\/ara\s+/i, '').trim(),
    };
  }

  // Natural Turkish intent detection
  const genPatterns = [
    'görsel oluştur', 'gorsel olustur', 'görsel üret', 'gorsel uret',
    'resim çiz', 'resim ciz', 'resim oluştur', 'resim olustur',
    'afiş tasarla', 'illüstrasyon çiz',
  ];
  if (genPatterns.some((p) => norm.includes(p) || folded.includes(p))) {
    return {
      tool: 'image_gen',
      query: cleanQueryForTool(trimmed, [
        'bana', 'lütfen', 'bir', 'görsel oluştur', 'gorsel olustur',
        'görsel üret', 'gorsel uret', 'resim çiz', 'resim ciz',
        'resim oluştur', 'resim olustur', 'oluşturur musun', 'çizer misin',
      ]),
    };
  }

  const imgSearchPatterns = [
    'görsel bul', 'gorsel bul', 'görseli bul', 'gorseli bul',
    'fotoğraf bul', 'fotograf bul', 'resim bul', 'resmi bul',
    'resmini göster', 'görsellerini bul', 'fotoğraflarını bul',
  ];
  if (imgSearchPatterns.some((p) => norm.includes(p) || folded.includes(p))) {
    return {
      tool: 'image_search',
      query: cleanQueryForTool(trimmed, [
        'bana', 'lütfen', 'görseli bul', 'görsel bul', 'gorsel bul',
        'fotoğraf bul', 'fotograf bul', 'resim bul', 'resmi bul',
        'resmini göster', 'bulur musun', 'getir',
      ]),
    };
  }

  const videoSearchPatterns = [
    'video bul', 'videosunu bul', 'videoları bul', 'videolarını bul',
    'youtube videosu', 'video öner', 'video getir',
  ];
  if (videoSearchPatterns.some((p) => norm.includes(p) || folded.includes(p))) {
    return {
      tool: 'video_search',
      query: cleanQueryForTool(trimmed, [
        'bana', 'lütfen', 'video bul', 'videosunu bul', 'videoları bul',
        'videolarını bul', 'youtube videosu', 'video öner', 'video getir',
        'bulur musun',
      ]),
    };
  }

  const webSearchPatterns = [
    'internetten bak', 'internetten ara', 'internette ara', 'internetten veri',
    "web'de ara", 'webde ara', 'web araması', 'google da ara', "google'da ara",
  ];
  if (webSearchPatterns.some((p) => norm.includes(p) || folded.includes(p))) {
    return {
      tool: 'web',
      query: cleanQueryForTool(trimmed, [
        'internetten bak', 'internetten ara', 'internette ara',
        'internetten veri al', "web'de ara", 'webde ara', 'web araması yap',
        "google'da ara", 'lütfen', 'bana',
      ]),
    };
  }

  return { tool: 'chat', query: trimmed };
}

function hashPrompt(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const EMOTION_PALETTES: Record<
  EmotionType,
  { bg1: string; bg2: string; accent1: string; accent2: string; glow: string }
> = {
  Mutlu: {
    bg1: '#091B18',
    bg2: '#132E25',
    accent1: '#34D399',
    accent2: '#FBBF24',
    glow: '#FDE68A',
  },
  Üzgün: {
    bg1: '#091426',
    bg2: '#122645',
    accent1: '#38BDF8',
    accent2: '#818CF8',
    glow: '#BAE6FD',
  },
  Öfkeli: {
    bg1: '#0A1C1E',
    bg2: '#1A1733',
    accent1: '#2DD4BF',
    accent2: '#A78BFA',
    glow: '#99F6E4',
  },
  Kaygılı: {
    bg1: '#0E122B',
    bg2: '#1C224A',
    accent1: '#818CF8',
    accent2: '#C084FC',
    glow: '#DDD6FE',
  },
  Meraklı: {
    bg1: '#071926',
    bg2: '#0E2E42',
    accent1: '#22D3EE',
    accent2: '#38BDF8',
    glow: '#A5F3FC',
  },
  Nötr: {
    bg1: '#0B111E',
    bg2: '#162033',
    accent1: '#94A3B8',
    accent2: '#60A5FA',
    glow: '#CBD5E1',
  },
};

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function generateVectorArtwork(
  prompt: string,
  emotion: EmotionType
): GeneratedVisual {
  const norm = normalizeTurkish(prompt);
  const folded = foldTurkishAscii(norm);
  const palette = EMOTION_PALETTES[emotion];
  const seed = hashPrompt(prompt);

  const isSpace = /(uzay|yıldız|yildiz|galaksi|gezegen|gece|ay|evren)/i.test(folded);
  const isNature = /(dağ|dag|gün batımı|gun batimi|orman|doğa|doga|deniz|okyanus|manzara|güneş|gunes)/i.test(folded);
  const isTech = /(yapay zeka|kod|sistem|robot|gelecek|siber|veri|ağ|ag|beyin)/i.test(folded);

  let sceneElements = '';

  if (isSpace) {
    const stars = Array.from({ length: 28 }, (_, i) => {
      const x = ((seed + i * 97) % 740) + 30;
      const y = ((seed + i * 53) % 340) + 25;
      const r = ((seed + i) % 3) + 1;
      const op = (0.35 + ((i * 17) % 60) / 100).toFixed(2);
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="${palette.glow}" opacity="${op}" />`;
    }).join('');
    sceneElements = `
      ${stars}
      <circle cx="560" cy="175" r="88" fill="url(#orbGrad)" opacity="0.92" />
      <ellipse cx="560" cy="175" rx="155" ry="34" transform="rotate(-14 560 175)" fill="none" stroke="${palette.accent2}" stroke-width="3" opacity="0.65" />
      <circle cx="210" cy="285" r="32" fill="${palette.accent1}" opacity="0.35" />
    `;
  } else if (isNature) {
    sceneElements = `
      <circle cx="400" cy="165" r="76" fill="url(#orbGrad)" opacity="0.9" />
      <path d="M0 320 L160 190 L295 275 L465 155 L640 285 L800 205 L800 450 L0 450 Z" fill="${palette.bg2}" opacity="0.95" />
      <path d="M0 365 Q200 325 400 365 T800 355 L800 450 L0 450 Z" fill="${palette.accent1}" opacity="0.22" />
      <path d="M0 390 Q240 360 480 395 T800 380" fill="none" stroke="${palette.accent2}" stroke-width="2.5" opacity="0.65" />
    `;
  } else if (isTech) {
    const nodes = Array.from({ length: 9 }, (_, i) => {
      const cx = 130 + (i % 3) * 260 + ((seed + i * 29) % 50);
      const cy = 95 + Math.floor(i / 3) * 110 + ((seed + i * 19) % 30);
      return { cx, cy };
    });
    const lines = nodes
      .slice(0, -1)
      .map(
        (n, idx) =>
          `<line x1="${n.cx}" y1="${n.cy}" x2="${nodes[idx + 1].cx}" y2="${nodes[idx + 1].cy}" stroke="${palette.accent1}" stroke-width="1.8" opacity="0.45" />`
      )
      .join('');
    const circles = nodes
      .map(
        (n, idx) =>
          `<circle cx="${n.cx}" cy="${n.cy}" r="${idx % 2 === 0 ? 11 : 7}" fill="${idx % 2 === 0 ? palette.accent1 : palette.accent2}" opacity="0.85" />`
      )
      .join('');
    sceneElements = `
      <g opacity="0.22" stroke="${palette.accent1}" stroke-width="1">
        <line x1="80" y1="0" x2="80" y2="450" /><line x1="240" y1="0" x2="240" y2="450" />
        <line x1="400" y1="0" x2="400" y2="450" /><line x1="560" y1="0" x2="560" y2="450" />
        <line x1="720" y1="0" x2="720" y2="450" />
      </g>
      ${lines}
      ${circles}
    `;
  } else {
    const cx1 = 240 + (seed % 140);
    const cx2 = 480 + (seed % 120);
    sceneElements = `
      <circle cx="${cx1}" cy="200" r="115" fill="url(#orbGrad)" opacity="0.55" />
      <circle cx="${cx2}" cy="245" r="85" fill="${palette.accent2}" opacity="0.28" />
      <path d="M40 310 C 210 140, 520 360, 760 150" fill="none" stroke="${palette.accent1}" stroke-width="4" opacity="0.7" />
      <path d="M40 350 C 250 190, 550 390, 760 210" fill="none" stroke="${palette.accent2}" stroke-width="2" opacity="0.5" />
      <rect x="90" y="70" width="620" height="310" rx="18" fill="none" stroke="${palette.glow}" stroke-opacity="0.16" stroke-width="1.5" />
    `;
  }

  const displayTitle = prompt.length > 48 ? `${prompt.slice(0, 46).trim()}…` : prompt;
  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${palette.bg1}" />
      <stop offset="100%" stop-color="${palette.bg2}" />
    </linearGradient>
    <radialGradient id="orbGrad" cx="35%" cy="35%" r="70%">
      <stop offset="0%" stop-color="${palette.accent2}" />
      <stop offset="100%" stop-color="${palette.accent1}" />
    </radialGradient>
  </defs>
  <rect width="800" height="450" fill="url(#bgGrad)" />
  ${sceneElements}
  <rect x="28" y="374" width="744" height="50" rx="10" fill="#080C14" fill-opacity="0.72" stroke="#FFFFFF" stroke-opacity="0.12" />
  <text x="48" y="405" fill="#F8FAFC" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="600">${escapeXml(displayTitle)}</text>
  <text x="752" y="405" text-anchor="end" fill="${palette.accent1}" font-family="monospace" font-size="13">Duygu: ${escapeXml(emotion)}</text>
</svg>`;

  return {
    prompt,
    svgMarkup,
    title: displayTitle,
  };
}
