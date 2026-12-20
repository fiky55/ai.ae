'use client';

import { useState } from 'react';
import { Film, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { ImagePicker } from '@/components/image-picker';
import { callAiProxy } from '@/lib/supabase';

export default function ImageToVideoPage() {
  const [image, setImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [duration, setDuration] = useState(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  async function generate() {
    if (!image || busy) return;
    setBusy(true);
    setError(null);
    setVideoUrl(null);

    const result = await callAiProxy('generate-video', {
      prompt: prompt.trim() || 'Animasikan gambar ini dengan gerakan halus dan sinematik',
      image,
      duration,
    });

    if (result.error || !result.videoUrl) {
      setError(result.error ?? 'Gagal membuat video. Coba lagi.');
    } else {
      setVideoUrl(result.videoUrl);
    }
    setBusy(false);
  }

  return (
    <div className="animate-fade-up space-y-8">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Film className="h-6 w-6 text-primary" />
          Image to Video
        </h1>
        <p className="text-muted-foreground">
          Hidupkan foto menjadi klip video singkat.
        </p>
      </header>

      <Card className="border-border/80 bg-card/70">
        <CardContent className="space-y-5 p-5">
          <ImagePicker value={image} onChange={setImage} label="Foto sumber" />
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Instruksi animasi (opsional)... contoh: kamera perlahan mendekat, rambut tertiup angin"
            rows={2}
          />
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-muted-foreground">Durasi</p>
              <p className="text-sm font-medium text-primary">{duration} detik</p>
            </div>
            <Slider
              value={[duration]}
              onValueChange={(v) => setDuration(v[0])}
              min={3}
              max={10}
              step={1}
            />
          </div>
          {error && (
            <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <Button onClick={generate} disabled={!image || busy} className="w-full sm:w-auto">
            {busy ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-2 h-4 w-4" />
            )}
            {busy ? 'Sedang membuat... (bisa beberapa menit)' : 'Buat video dari foto'}
          </Button>
          {!image && (
            <p className="text-xs text-muted-foreground">
              Pilih foto dari galeri atau kamera terlebih dahulu.
            </p>
          )}
        </CardContent>
      </Card>

      {videoUrl && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Hasil video
          </h2>
          <video src={videoUrl} controls autoPlay className="w-full max-w-xl rounded-xl border border-border bg-black" />
        </section>
      )}
    </div>
  );
}
