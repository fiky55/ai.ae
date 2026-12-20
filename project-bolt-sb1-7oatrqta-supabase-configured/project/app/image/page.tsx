'use client';

import { useEffect, useState } from 'react';
import { ImageIcon, Loader2, Download, Sparkles, Trash2 } from 'lucide-react';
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
import { ImagePicker } from '@/components/image-picker';
import { supabase, callAiProxy, type Generation } from '@/lib/supabase';

const STYLES = [
  { value: 'realistis', label: 'Realistis', suffix: 'gaya realistis, detail tinggi, pencahayaan alami' },
  { value: 'anime', label: 'Anime', suffix: 'gaya anime, warna cerah, garis bersih' },
  { value: 'sinematik', label: 'Sinematik', suffix: 'gaya sinematik, pencahayaan dramatis, komposisi film' },
  { value: 'bebas', label: 'Bebas', suffix: '' },
];

export default function ImageGeneratorPage() {
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState('realistis');
  const [image, setImage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<Generation[]>([]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('generations')
        .select('*')
        .eq('kind', 'image')
        .order('created_at', { ascending: false })
        .limit(30);
      setHistory(data ?? []);
    })();
  }, []);

  async function generate() {
    const p = prompt.trim();
    if (!p || busy) return;
    setBusy(true);
    setError(null);

    const styleDef = STYLES.find((s) => s.value === style);
    const fullPrompt = styleDef?.suffix ? `${p}, ${styleDef.suffix}` : p;

    const result = await callAiProxy('generate-image', {
      prompt: fullPrompt,
      image: image ?? undefined,
    });

    if (result.error || !result.imageUrl) {
      setError(result.error ?? 'Gagal membuat gambar. Coba lagi.');
      setBusy(false);
      return;
    }

    const { data: row, error: dbErr } = await supabase
      .from('generations')
      .insert({ kind: 'image', prompt: p, style, result_url: result.imageUrl })
      .select()
      .single();
    if (!dbErr && row) {
      setHistory((prev) => [row, ...prev]);
    } else {
      setHistory((prev) => [
        {
          id: `tmp-${Date.now()}`,
          kind: 'image',
          prompt: p,
          style,
          result_url: result.imageUrl!,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
    }
    setBusy(false);
  }

  function download(url: string, name: string) {
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function remove(id: string) {
    await supabase.from('generations').delete().eq('id', id);
    setHistory((prev) => prev.filter((g) => g.id !== id));
  }

  return (
    <div className="animate-fade-up space-y-8">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <ImageIcon className="h-6 w-6 text-primary" />
          Image Generator
        </h1>
        <p className="text-muted-foreground">
          Buat gambar dari teks, dengan foto referensi opsional.
        </p>
      </header>

      <Card className="border-border/80 bg-card/70">
        <CardContent className="space-y-4 p-5">
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Deskripsikan gambar yang ingin dibuat... contoh: kucing oren duduk di jendela saat matahari terbenam"
            rows={3}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Gaya</p>
              <Select value={style} onValueChange={setStyle}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STYLES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <ImagePicker value={image} onChange={setImage} label="Foto referensi (opsional)" />
          </div>
          {error && (
            <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <Button onClick={generate} disabled={busy || !prompt.trim()} className="w-full sm:w-auto">
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
            {busy ? 'Sedang membuat...' : 'Buat gambar'}
          </Button>
        </CardContent>
      </Card>

      {busy && (
        <div className="flex aspect-square w-full max-w-sm animate-pulse items-center justify-center rounded-xl border border-border bg-secondary/40">
          <ImageIcon className="h-8 w-8 text-muted-foreground" />
        </div>
      )}

      {history.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Riwayat gambar
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {history.map((g) => (
              <Card key={g.id} className="group overflow-hidden border-border/80 bg-card/70">
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.result_url} alt={g.prompt} className="aspect-square w-full object-cover" />
                  <div className="absolute right-2 top-2 flex gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button
                      size="icon"
                      variant="secondary"
                      className="h-8 w-8"
                      onClick={() => download(g.result_url, 'ai-ae-gambar.png')}
                      aria-label="Unduh gambar"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="destructive"
                      className="h-8 w-8"
                      onClick={() => remove(g.id)}
                      aria-label="Hapus gambar"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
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
