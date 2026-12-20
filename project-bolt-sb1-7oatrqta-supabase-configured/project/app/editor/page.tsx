'use client';

import { useState } from 'react';
import { Wand2, Loader2, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { ImagePicker } from '@/components/image-picker';
import { callAiProxy } from '@/lib/supabase';

const QUICK_ACTIONS = [
  'Hapus latar belakang, ganti dengan warna polos',
  'Perbaiki pencahayaan agar lebih cerah dan jelas',
  'Ubah menjadi gaya lukisan digital',
  'Jadikan hitam putih artistik',
  'Pertajam dan tingkatkan resolusi wajah',
];

export default function PhotoEditorPage() {
  const [image, setImage] = useState<string | null>(null);
  const [instruction, setInstruction] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  async function edit() {
    if (!image || !instruction.trim() || busy) return;
    setBusy(true);
    setError(null);
    setResultUrl(null);

    const result = await callAiProxy('edit-photo', {
      prompt: instruction.trim(),
      image,
    });

    if (result.error || !result.imageUrl) {
      setError(result.error ?? 'Gagal mengedit foto. Coba lagi.');
    } else {
      setResultUrl(result.imageUrl);
    }
    setBusy(false);
  }

  return (
    <div className="animate-fade-up space-y-8">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Wand2 className="h-6 w-6 text-primary" />
          Photo Editor
        </h1>
        <p className="text-muted-foreground">
          Unggah foto dari galeri atau kamera, lalu tulis instruksi pengeditan.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/80 bg-card/70">
          <CardContent className="space-y-4 p-5">
            <ImagePicker value={image} onChange={setImage} label="Foto asli" />
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Instruksi pengeditan</p>
              <Textarea
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                placeholder="Contoh: ganti langit menjadi matahari terbenam, tambahkan efek bokeh"
                rows={3}
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_ACTIONS.map((q) => (
                  <button
                    key={q}
                    onClick={() => setInstruction(q)}
                    className="rounded-full border border-border bg-secondary/60 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
            {error && (
              <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}
            <Button
              onClick={edit}
              disabled={!image || !instruction.trim() || busy}
              className="w-full sm:w-auto"
            >
              {busy ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="mr-2 h-4 w-4" />
              )}
              {busy ? 'Sedang mengedit...' : 'Edit foto'}
            </Button>
          </CardContent>
        </Card>

        <Card className="border-border/80 bg-card/70">
          <CardContent className="p-5">
            <p className="mb-3 text-sm font-medium text-muted-foreground">Hasil</p>
            {busy ? (
              <div className="flex aspect-square w-full animate-pulse items-center justify-center rounded-xl border border-border bg-secondary/40">
                <Wand2 className="h-8 w-8 text-muted-foreground" />
              </div>
            ) : resultUrl ? (
              <div className="space-y-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resultUrl}
                  alt="Hasil edit"
                  className="max-h-[480px] w-full rounded-xl border border-border object-contain"
                />
                <a href={resultUrl} download="ai-ae-edit.png">
                  <Button variant="secondary" className="w-full sm:w-auto">
                    <Download className="mr-2 h-4 w-4" />
                    Unduh hasil
                  </Button>
                </a>
              </div>
            ) : (
              <div className="flex aspect-square w-full items-center justify-center rounded-xl border border-dashed border-border text-center">
                <p className="max-w-xs px-4 text-sm text-muted-foreground">
                  Hasil edit akan muncul di sini setelah kamu menekan tombol Edit foto.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
