# ai.ae — Dashboard AI Pribadi

Dashboard AI pribadi bertema gelap: Chat AI, Image Generator, Video Generator, Image to Video,
Photo Editor, dan Prompt Library. Dibangun dengan Next.js + Tailwind + Supabase.

## Fitur

- **Chat AI** — tanya jawab, menulis, menerjemahkan, coding; riwayat tersimpan dan bisa dihapus.
- **Image Generator** — buat gambar dari teks atau foto referensi. Gaya: Realistis, Anime, Sinematik.
- **Video Generator** — video pendek dari teks, durasi 3–10 detik.
- **Image to Video** — animasikan foto dari galeri/kamera.
- **Photo Editor** — unggah foto (galeri atau kamera), lalu tulis instruksi pengeditan.
- **Prompt Library** — simpan, ubah, salin, dan hapus prompt (kategori: Gambar, Video, Horor, Aksi, Cerita).

API Key hanya tersimpan di server (Supabase Edge Function), tidak pernah ada di browser.
Batas pemakaian harian ditegakkan di server: 50 gambar/hari, 300 pesan chat/hari.

## Deploy ke GitHub + Vercel

1. **Push ke GitHub**
   ```bash
   git init
   git add .
   git commit -m "ai.ae initial release"
   git branch -M main
   git remote add origin https://github.com/<username>/ai-ae.git
   git push -u origin main
   ```

2. **Deploy ke Vercel**
   - Buka [vercel.com/new](https://vercel.com/new), impor repositori di atas.
   - Framework otomatis terdeteksi sebagai Next.js — tidak perlu mengubah setting build.
   - Tambahkan Environment Variables berikut (ambil nilainya dari file `.env` lokal / dashboard Supabase):
     | Nama | Keterangan |
     |---|---|
     | `NEXT_PUBLIC_SUPABASE_URL` | URL proyek Supabase |
     | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Kunci anon Supabase |
   - Klik **Deploy**.

3. **Secret Edge Function** (sekali saja, via dashboard Supabase → Edge Functions → Secrets):
   - `GEMINI_API_KEY` — dari [Google AI Studio](https://aistudio.google.com/apikey) untuk chat, gambar, dan editor foto.
   - `FAL_KEY` *(opsional)* — dari [fal.ai](https://fal.ai/dashboard/keys) untuk mengaktifkan generator video.

## Development lokal

```bash
npm install
npm run dev
```

## Struktur

- `app/` — halaman dashboard (beranda, chat, image, video, image-to-video, editor, prompts).
- `components/` — shell navigasi + komponen UI (shadcn/ui).
- `lib/supabase.ts` — klien database + pemanggil AI proxy.
- `supabase/functions/ai-proxy/` — server proxy yang menyimpan API key dan menegakkan batas harian.
- `supabase/migrations/` — skema database (prompts, chat_sessions, chat_messages, generations).
