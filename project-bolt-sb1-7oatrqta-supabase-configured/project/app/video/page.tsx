'use client';

import { useEffect, useState } from 'react';
import { Clapperboard, Loader2, Sparkles, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { supabase, callAiProxy, type Generation } from '@/lib/supabase';

export default function VideoGeneratorPage() {
  const [prompt, setPrompt] = useState('');
  const [duration, setDuration] = useState(5);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<Generation[]>([]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('generations')
        .select('*')
        .eq('kind', 'video')
        .order('created_at', { ascending: false })
        .limit(20);
      setHistory(data ?? []);
    })();
  }, []);

  async function generate() {
    const p = prompt.trim();
    if (!p || busy) return;
    setBusy(true);
    setError(null);

    const result = await callAiProxy('generate-video', { prompt: p, duration });

    if (result.error || !result.videoUrl) {
      setError(result.error ?? 'Gagal membuat video. Coba lagi.');
      setBusy(false);
      return;
    }

    const { data: row, error: dbErr } = await supabase
      .from('generations')
      .insert({ kind: 'video', prompt: p, style: `${duration}s`, result_url: result.videoUrl })
      .select()
      .single();
    if (!dbErr && row) {
      setHistory((prev) => [row, ...prev]);
    }
    setBusy(false);
  }

  async function remove(id: string) {
    await supabase.from('generations').delete().eq('id', id);
    setHistory((prev) => prev.filter((g) => g.id !== id));
  }

  return (
    <div className="animate-fade-up space-y-8">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Clapperboard className="h-6 w-6 text-primary" />
          Video Generator
        </h1>
        <p className="text-muted-foreground">
          Buat video pendek dari deskripsi teks. Video berjalan melalui layanan API khusus video.
        </p>
      </header>

      <Card className="border-border/80 bg-card/70">
        <CardContent className="space-y-5 p-5">
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Deskripsikan video yang ingin dibuat... contoh: ombak menggulung di pantai saat matahari terbit, gerakan lambat"
            rows={3}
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
            <p className="text-xs text-muted-foreground">
              Durasi pendek menghemat biaya API video.
            </p>
          </div>
          {error && (
            <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <Button onClick={generate} disabled={busy || !prompt.trim()} className="w-full sm:w-auto">
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
            {busy ? 'Sedang membuat... (bisa beberapa menit)' : 'Buat video'}
          </Button>
        </CardContent>
      </Card>

      {history.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Riwayat video
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {history.map((g) => (
              <Card key={g.id} className="group overflow-hidden border-border/80 bg-card/70">
                <div className="relative bg-black">
                  <video src={g.result_url} controls className="aspect-video w-full" preload="metadata" />
                  <Button
                    size="icon"
                    variant="destructive"
                    className="absolute right-2 top-2 h-8 w-8"
                    onClick={() => remove(g.id)}
                    aria-label="Hapus video"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <CardContent className="p-3">
                  <p className="line-clamp-2 text-xs text-muted-foreground">{g.prompt}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
