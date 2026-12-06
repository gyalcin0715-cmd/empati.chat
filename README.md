# EmpatiLab — Duyguya Göre Davranış Değiştiren Akıllı Chatbot

Mesajlardaki duyguyu, niyeti ve konuşma bağlamını gerçek zamanlı analiz ederek yanıt stratejisini uyarlayan, pekiştirmeli öğrenme (Q-Table) ve kural tabanlı karar motoruna sahip Türkçe yapay zeka sohbet uygulaması.

## Özellikler

- **4 Aşamalı Canlı Beyin & Analiz Paneli**
  1. **NLP (Doğal Dil Anlama):** Anahtar kelimeler, niyet (`Soru`, `Şikayet`, `Sohbet`, `Paylaşım`) ve cümle tonu çıkarımı.
  2. **Duygu Analizi:** `Mutlu`, `Üzgün`, `Öfkeli`, `Kaygılı`, `Meraklı`, `Nötr` tespiti, güven skoru ve dinamik arayüz vurgu rengi.
  3. **Kural Tabanlı Sistem:** Önceden tanımlı davranış kuralları ve canlı **Kuralları Düzenle** sekmesi.
  4. **Pekiştirmeli Öğrenme (Q-Table):** `👍 İşe yaradı (+XP)` / `👎 Geliştirilmeli (-XP)` geri bildirimleriyle strateji puanlarını canlı güncelleme ve alternatif stratejiye geçiş.
- **Çoklu Sohbet & Bağlam Hafızası:** Önceki konuşma turlarını hatırlama, kayıtlı sohbet geçmişi (`localStorage`) ve yeni sohbet oluşturma.
- **Yerleşik Araçlar:**
  - Canlı internet araması (`/api/search/web`)
  - Görsel arama (`/api/search/images` — Vikipedi TR + Wikimedia Commons)
  - Video arama (`/api/search/videos`)
  - Duygu temalı yerel SVG/PNG görsel oluşturucu
  - Türkçe sesle yazma (Web Speech API) ve sesli okuma (`speechSynthesis`)
  - Görsel yükleme ve Gemini çok modlu analiz desteği
- **Kullanıcı Profili & Gelişmiş Ayarlar:** Kişiselleştirme profili, motor seçimi (Yerel Türkçe NLP veya Sunucu Gemini LLM), yanıt uzunluğu, RL adım ayarları ve JSON veri dışa aktarma.

## Kurulum ve Çalıştırma

### Gereksinimler
- Node.js 20+

### 1. Bağımlılıkları Yükleyin
```bash
npm install
```

### 2. Ortam Değişkenlerini Ayarlayın
`.env.example` dosyasını `.env` olarak kopyalayın (isteğe bağlı — Yerel Türkçe NLP modu API anahtarı olmadan da tam çalışır):
```bash
cp .env.example .env
```
`.env` içinde `GEMINI_API_KEY` değerini tanımlarsanız **Sunucu Gemini LLM** modu da aktif olur.

### 3. Geliştirme Sunucusunu Başlatın
```bash
npm run dev
```
Uygulama `http://localhost:3000` adresinde açılır.

### 4. Test, Derleme ve Prodüksiyon
```bash
# Birim testleri (NLP, Kural Motoru, Q-Table, Araç Yönlendirme)
npx tsx --test src/engine/engine.test.ts

# Tip kontrolü ve derleme
npm run lint
npm run build
npm start
```

## Proje Yapısı

```text
├── .env.example
├── .gitignore
├── index.html
├── metadata.json
├── package.json
├── server.ts                       # Express + Vite sunucu ve /api/* uç noktaları
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── App.tsx                     # Ana uygulama ve durum yönetimi
    ├── index.css                   # Tailwind CSS v4 tema ayarları
    ├── main.tsx
    ├── components/
    │   ├── BrainPanel.tsx          # 4 aşamalı canlı analiz paneli
    │   ├── ChatPanel.tsx           # Sohbet, sesle yazma, dosya ve medya kartları
    │   ├── ProfileModal.tsx        # Kullanıcı profili ve istatistikler
    │   ├── QTableOverview.tsx      # Tüm duygular için Q-Table görünümü
    │   ├── RuleEditor.tsx          # Kural düzenleme ve ekleme arayüzü
    │   ├── SettingsModal.tsx       # Gelişmiş ayarlar ve JSON dışa aktarım
    │   └── TopBar.tsx              # Üst gezinme çubuğu
    ├── constants/
    │   └── emotions.ts             # Duygu renk temaları ve hızlı test örnekleri
    ├── engine/
    │   ├── conversationContext.ts  # Çok turlu bağlam ve konu hafızası
    │   ├── engine.test.ts          # Birim testleri
    │   ├── ruleAndRlEngine.ts      # Kural motoru ve Q-Table RL mantığı
    │   ├── toolRouterAndVisuals.ts # Araç yönlendirme ve SVG sahne üreticisi
    │   └── turkishNlp.ts           # Türkçe NLP ve ağırlıklı duygu sözlüğü
    └── types/
        └── chatbot.ts              # Ortak TypeScript tipleri
```
