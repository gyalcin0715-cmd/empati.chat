import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function searchWikipediaSummary(query: string) {
  const encoded = encodeURIComponent(query.trim());
  const searchUrl = `https://tr.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encoded}&srlimit=3&format=json&origin=*`;
  const searchRes = await fetch(searchUrl, {
    headers: { 'User-Agent': 'EmpatiLab/1.0 (https://aistudio.google.com)' },
  });
  if (!searchRes.ok) return { summary: '', sources: [] };
  const searchData = (await searchRes.json()) as {
    query?: { search?: Array<{ title: string; snippet: string }> };
  };
  const hits = searchData.query?.search ?? [];
  if (hits.length === 0) return { summary: '', sources: [] };

  const topTitle = hits[0].title;
  const summaryRes = await fetch(
    `https://tr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topTitle)}`,
    { headers: { 'User-Agent': 'EmpatiLab/1.0 (https://aistudio.google.com)' } }
  );

  let summary = '';
  if (summaryRes.ok) {
    const sumJson = (await summaryRes.json()) as { extract?: string };
    summary = sumJson.extract ?? '';
  }

  const sources = hits.map((h) => ({
    title: `${h.title} — Vikipedi`,
    url: `https://tr.wikipedia.org/wiki/${encodeURIComponent(h.title.replace(/ /g, '_'))}`,
    snippet: h.snippet.replace(/<[^>]+>/g, ''),
  }));

  return { summary, sources };
}

async function searchWikimediaImages(query: string) {
  const results: Array<{
    title: string;
    url: string;
    thumbnailUrl: string;
    source: string;
    description?: string;
  }> = [];
  const seenUrls = new Set<string>();
  let commonsQuery = query.trim();

  // 1. First query Turkish Wikipedia for Turkish topic thumbnails + English langlink
  try {
    const trUrl =
      `https://tr.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query.trim())}` +
      `&gsrlimit=6&prop=pageimages|langlinks|info&inprop=url&lllang=en&piprop=thumbnail&pithumbsize=640&format=json&origin=*`;
    const trRes = await fetch(trUrl, {
      headers: { 'User-Agent': 'EmpatiLab/1.0 (https://aistudio.google.com)' },
    });
    if (trRes.ok) {
      const trData = (await trRes.json()) as {
        query?: {
          pages?: Record<
            string,
            {
              index?: number;
              title: string;
              fullurl?: string;
              thumbnail?: { source?: string };
              langlinks?: Array<{ '*': string }>;
            }
          >;
        };
      };
      const trPages = Object.values(trData.query?.pages ?? {}).sort(
        (a, b) => (a.index ?? 99) - (b.index ?? 99)
      );

      const firstEn = trPages[0]?.langlinks?.[0]?.['*'];
      if (firstEn) {
        commonsQuery = firstEn;
      }

      for (const p of trPages) {
        const thumb = p.thumbnail?.source;
        if (!thumb || seenUrls.has(thumb)) continue;
        seenUrls.add(thumb);
        results.push({
          title: p.title,
          url:
            p.fullurl ??
            `https://tr.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`,
          thumbnailUrl: thumb,
          source: 'Vikipedi TR',
        });
        if (results.length >= 3) break;
      }
    }
  } catch {
    // Continue to Wikimedia Commons search
  }

  // 2. Query Wikimedia Commons (using resolved English subject when available)
  const encoded = encodeURIComponent(commonsQuery);
  const apiUrl =
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encoded}` +
    `&gsrlimit=8&prop=imageinfo&iiprop=url|mime|extmetadata&iiurlwidth=640&format=json&origin=*`;

  const res = await fetch(apiUrl, {
    headers: { 'User-Agent': 'EmpatiLab/1.0 (https://aistudio.google.com)' },
  });
  if (!res.ok) return results;

  const data = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          title: string;
          imageinfo?: Array<{
            url?: string;
            thumburl?: string;
            descriptionurl?: string;
            mime?: string;
            extmetadata?: {
              ImageDescription?: { value?: string };
            };
          }>;
        }
      >;
    };
  };

  const pages = Object.values(data.query?.pages ?? {});
  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (!info) continue;
    const mime = info.mime ?? '';
    if (!mime.startsWith('image/') || mime === 'image/svg+xml') continue;
    const thumb = info.thumburl ?? info.url;
    if (!thumb || seenUrls.has(thumb)) continue;
    seenUrls.add(thumb);

    const cleanTitle = p.title.replace(/^File:/i, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' ');
    const rawDesc = info.extmetadata?.ImageDescription?.value ?? '';
    const cleanDesc = rawDesc.replace(/<[^>]+>/g, '').trim().slice(0, 110);

    results.push({
      title: cleanTitle,
      url: info.descriptionurl ?? info.url ?? thumb,
      thumbnailUrl: thumb,
      source: 'Wikimedia Commons',
      description: cleanDesc || undefined,
    });

    if (results.length >= 6) break;
  }

  return results;
}

function extractErrorStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null) {
    const maybe = err as { status?: number; code?: number; message?: string };
    if (typeof maybe.status === 'number') return maybe.status;
    if (typeof maybe.code === 'number') return maybe.code;
    if (typeof maybe.message === 'string') {
      if (maybe.message.includes('"code":429') || maybe.message.includes('RESOURCE_EXHAUSTED')) {
        return 429;
      }
      if (maybe.message.includes('"code":403') || maybe.message.includes('PERMISSION_DENIED')) {
        return 403;
      }
      if (maybe.message.includes('"code":400') || maybe.message.includes('API_KEY_INVALID')) {
        return 400;
      }
    }
  }
  return 500;
}

function formatFriendlyGeminiError(err: unknown): { status: number; code: string; message: string } {
  const status = extractErrorStatus(err);
  const raw = err instanceof Error ? err.message : '';

  if (status === 429 || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message:
        'Gemini API kullanım kotası veya istek limiti aşıldı (429). Kısa bir süre bekleyebilir, Settings > Secrets panelinden faturalandırması açık bir API anahtarı seçebilir ya da aşağıdaki butonla Yerel Türkçe NLP moduna geçebilirsiniz.',
    };
  }

  if (status === 403 || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message:
        'Gemini API anahtarı yetkisi reddedildi (403). Lütfen Settings > Secrets panelinden API anahtarınızı kontrol edin.',
    };
  }

  if (status === 400 && raw.includes('API_KEY_INVALID')) {
    return {
      status: 400,
      code: 'API_KEY_INVALID',
      message:
        'Geçersiz Gemini API anahtarı (400). Lütfen Settings > Secrets panelinden geçerli bir anahtar tanımlayın.',
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    code: 'GEMINI_ERROR',
    message: raw && !raw.startsWith('{') ? raw : 'Sunucu Gemini API yanıtı alınırken geçici bir hata oluştu.',
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithGeminiFallback(
  ai: GoogleGenAI,
  params: {
    contents: Array<{
      role: 'user' | 'model';
      parts: Array<{ text?: string; inlineData?: { data: string; mimeType: string } }>;
    }>;
    systemInstruction: string;
    useSearch: boolean;
  }
) {
  const attempts: Array<{ model: string; useSearch: boolean }> = [
    { model: 'gemini-4-hydrogen', useSearch: params.useSearch },
    ...(params.useSearch ? [{ model: 'gemini-4-hydrogen', useSearch: false }] : []),
    { model: 'gemini-3.1-flash-lite', useSearch: false },
  ];

  let lastError: unknown;
  for (let i = 0; i < attempts.length; i++) {
    const attempt = attempts[i];
    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
          ...(attempt.useSearch ? { tools: [{ googleSearch: {} }] } : {}),
        },
      });
      return { response, modelUsed: attempt.model };
    } catch (err) {
      lastError = err;
      const status = extractErrorStatus(err);
      if (status !== 429 && status !== 503 && status !== 500) {
        throw err;
      }
      if (i < attempts.length - 1) {
        await sleep(450);
      }
    }
  }

  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    });
  });

  app.post('/api/chat', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(400).json({
        error: 'GEMINI_API_KEY ortam değişkeni tanımlı değil. Settings > Secrets üzerinden ekleyin veya Yerel Türkçe NLP Motorunu kullanın.',
      });
      return;
    }

    const {
      message,
      emotion,
      confidence,
      intent,
      tone,
      ruleDirective,
      strategyLabel,
      history,
      attachment,
      webSearchEnabled,
      responseLength,
      userProfile,
    } = req.body ?? {};

    if ((typeof message !== 'string' || !message.trim()) && !attachment?.base64Data) {
      res.status(400).json({ error: 'Geçerli bir kullanıcı mesajı veya görsel gereklidir.' });
      return;
    }

    try {
      const lengthHint =
        responseLength === 'kisa'
          ? 'Yanıtını kısa ve öz (1-2 cümle) tut.'
          : responseLength === 'detayli'
            ? 'Yanıtını açıklayıcı, örneklerle zenginleştirilmiş (4-6 cümle) tut.'
            : 'Yanıtını doğal, net ve akıcı (2-4 cümle) tut.';

      const profileLine =
        userProfile && (userProfile.name || userProfile.interests)
          ? `Kullanıcı Profili -> İsim: ${userProfile.name || 'Belirtilmedi'}, Rol: ${userProfile.role || 'Belirtilmedi'}, İlgi Alanları: ${userProfile.interests || 'Belirtilmedi'}, Hitap Tercihi: ${userProfile.addressStyle === 'siz' ? 'Siz (Resmi/Kibar)' : 'Sen (Samimi)'}.`
          : '';

      const systemInstruction = [
        'Sen EmpatiLab adlı duyguya duyarlı, çok yönlü ve bağlamı hatırlayan Türkçe yapay zeka asistanısın.',
        profileLine,
        `Algılanan Duygu: ${emotion ?? 'Nötr'} (Güven: %${confidence ?? 70}).`,
        `Algılanan Niyet: ${intent ?? 'Sohbet'}, Cümle Tonu: ${tone ?? 'Dengeli'}.`,
        `Tetiklenen Davranış Kuralı: ${ruleDirective ?? 'Doğal ve yardımcı bir üslup kullan.'}`,
        `Pekiştirmeli Öğrenme (Q-Table) tarafından seçilen strateji: ${strategyLabel ?? 'Empati'}.`,
        lengthHint,
        'Kurallar:',
        '1. Kullanıcının son mesajında tam olarak ne söylediğini (ve varsa eklediği görseli) anla ve doğrudan konusuna yanıt ver.',
        '2. Önceki mesajlarda kullanıcının anlattıklarını hatırla ve konuşmayı önceki bağlama dayanarak devam ettir.',
        '3. Yanıtını Türkçe, seçilen stratejiye ve kural yönergesine sadık kalarak oluştur.',
      ]
        .filter(Boolean)
        .join('\n');

      const contents: Array<{
        role: 'user' | 'model';
        parts: Array<{ text?: string; inlineData?: { data: string; mimeType: string } }>;
      }> = [];

      if (Array.isArray(history)) {
        for (const h of history.slice(-12)) {
          if (typeof h?.text === 'string' && h.text.trim()) {
            contents.push({
              role: h.role === 'user' ? 'user' : 'model',
              parts: [{ text: h.text.trim() }],
            });
          }
        }
      }

      const currentParts: Array<{ text?: string; inlineData?: { data: string; mimeType: string } }> = [];
      if (attachment?.base64Data && attachment?.mimeType) {
        currentParts.push({
          inlineData: {
            data: attachment.base64Data,
            mimeType: attachment.mimeType,
          },
        });
      }
      currentParts.push({
        text: (typeof message === 'string' && message.trim()) || 'Bu görseli inceleyip Türkçe açıklar mısın?',
      });

      contents.push({
        role: 'user',
        parts: currentParts,
      });

      const { response, modelUsed } = await generateWithGeminiFallback(ai, {
        contents,
        systemInstruction,
        useSearch: Boolean(webSearchEnabled),
      });

      const text = response.text?.trim();
      if (!text) {
        res.status(502).json({ error: 'Model boş bir yanıt döndürdü.' });
        return;
      }

      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const webSources = groundingChunks
        .map((chunk: { web?: { uri?: string; title?: string } }) => chunk.web)
        .filter((w): w is { uri: string; title?: string } => Boolean(w?.uri))
        .slice(0, 5)
        .map((w) => ({
          title: w.title || w.uri,
          url: w.uri,
        }));

      res.json({ reply: text, model: modelUsed, webSources });
    } catch (err: unknown) {
      const friendly = formatFriendlyGeminiError(err);
      res.status(friendly.status).json({ error: friendly.message, code: friendly.code });
    }
  });

  app.post('/api/search/web', async (req, res) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!query) {
      res.status(400).json({ error: 'Arama sorgusu boş olamaz.' });
      return;
    }

    const ai = getGeminiClient();
    if (ai) {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Kullanıcının şu internet araştırması isteğini Türkçe özetle ve güncel bilgileri paylaş: "${query}"`,
          config: {
            tools: [{ googleSearch: {} }],
            systemInstruction: 'Güncel web araması sonuçlarını kullanarak net, doğru ve Türkçe bir özet sun (3-5 cümle).',
          },
        });

        const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        const sources = chunks
          .map((chunk: { web?: { uri?: string; title?: string } }) => chunk.web)
          .filter((w): w is { uri: string; title?: string } => Boolean(w?.uri))
          .slice(0, 5)
          .map((w) => ({
            title: w.title || w.uri,
            url: w.uri,
          }));

        if (response.text?.trim()) {
          res.json({
            summary: response.text.trim(),
            sources,
            provider: 'googleSearch',
          });
          return;
        }
      } catch {
        // Fallback cleanly to Wikipedia public search below
      }
    }

    try {
      const wiki = await searchWikipediaSummary(query);
      res.json({
        summary:
          wiki.summary ||
          `"${query}" için canlı Vikipedi ve web dizininde bulunan bağlantılar aşağıda listelendi.`,
        sources: wiki.sources,
        provider: 'wikipedia',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Web araması başarısız oldu.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/search/images', async (req, res) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!query) {
      res.status(400).json({ error: 'Görsel arama sorgusu boş olamaz.' });
      return;
    }

    try {
      const images = await searchWikimediaImages(query);
      res.json({ images });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Görsel arama sırasında hata oluştu.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/search/videos', async (req, res) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!query) {
      res.status(400).json({ error: 'Video arama sorgusu boş olamaz.' });
      return;
    }

    const videos: Array<{
      title: string;
      url: string;
      source: string;
      description?: string;
    }> = [];

    const ai = getGeminiClient();
    if (ai) {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Find relevant educational or informative YouTube or web videos for: "${query}". Summarize briefly in Turkish.`,
          config: {
            tools: [{ googleSearch: {} }],
          },
        });

        const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        for (const chunk of chunks as Array<{ web?: { uri?: string; title?: string } }>) {
          const w = chunk.web;
          if (!w?.uri) continue;
          const isVideoHost = /youtube\.com|youtu\.be|vimeo\.com|ted\.com|khanacademy/i.test(w.uri);
          if (isVideoHost || videos.length < 4) {
            videos.push({
              title: w.title || query,
              url: w.uri,
              source: isVideoHost ? 'Video Kaynağı' : 'Web Kaynağı',
            });
          }
          if (videos.length >= 5) break;
        }
      } catch {
        // Ignore and provide direct verified search links below
      }
    }

    if (videos.length === 0) {
      const encoded = encodeURIComponent(query);
      videos.push(
        {
          title: `"${query}" — YouTube Video Sonuçları`,
          url: `https://www.youtube.com/results?search_query=${encoded}`,
          source: 'YouTube Arama',
          description: 'Konuyla ilgili Türkçe ve uluslararası video anlatımları',
        },
        {
          title: `"${query}" — Khan Academy / Eğitim Videoları`,
          url: `https://tr.khanacademy.org/search?page_search_query=${encoded}`,
          source: 'Khan Academy TR',
          description: 'Ücretsiz eğitim videoları ve ders içerikleri',
        },
        {
          title: `"${query}" — TED Konuşmaları`,
          url: `https://www.ted.com/search?q=${encoded}`,
          source: 'TED',
          description: 'Konuyla ilgili konuşmalar ve görsel sunumlar',
        }
      );
    }

    res.json({ videos });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EmpatiLab server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
