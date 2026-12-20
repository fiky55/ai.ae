'use client';

import { useEffect, useState } from 'react';
import { Library, Plus, Trash2, Copy, Loader2, Check, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { supabase, PROMPT_CATEGORIES, type PromptCategory, type SavedPrompt } from '@/lib/supabase';

export default function PromptLibraryPage() {
  const [prompts, setPrompts] = useState<SavedPrompt[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('semua');
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<PromptCategory>('image');
  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('prompts')
        .select('*')
        .order('created_at', { ascending: false });
      setPrompts(data ?? []);
      setLoading(false);
    })();
  }, []);

  async function save() {
    if (!title.trim() || !content.trim() || saving) return;
    setSaving(true);
    if (editId) {
      const { data, error } = await supabase
        .from('prompts')
        .update({ title: title.trim(), content: content.trim(), category, updated_at: new Date().toISOString() })
        .eq('id', editId)
        .select()
        .single();
      if (!error && data) {
        setPrompts((prev) => prev.map((p) => (p.id === editId ? data : p)));
      }
    } else {
      const { data, error } = await supabase
        .from('prompts')
        .insert({ title: title.trim(), content: content.trim(), category })
        .select()
        .single();
      if (!error && data) {
        setPrompts((prev) => [data, ...prev]);
      }
    }
    setSaving(false);
    setOpen(false);
    setEditId(null);
    setTitle('');
    setContent('');
    setCategory('image');
  }

  function openEdit(p: SavedPrompt) {
    setEditId(p.id);
    setTitle(p.title);
    setContent(p.content);
    setCategory(p.category);
    setOpen(true);
  }

  async function remove(id: string) {
    await supabase.from('prompts').delete().eq('id', id);
    setPrompts((prev) => prev.filter((p) => p.id !== id));
  }

  async function copy(p: SavedPrompt) {
    try {
      await navigator.clipboard.writeText(p.content);
      setCopiedId(p.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // clipboard not available
    }
  }

  const filtered = filter === 'semua' ? prompts : prompts.filter((p) => p.category === filter);

  return (
    <div className="animate-fade-up space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Library className="h-6 w-6 text-primary" />
            Prompt Library
          </h1>
          <p className="text-muted-foreground">
            Kumpulan prompt tersimpan: gambar, video, horor, aksi, dan cerita.
          </p>
        </div>
        <Dialog
          open={open}
          onOpenChange={(v) => {
            setOpen(v);
            if (!v) {
              setEditId(null);
              setTitle('');
              setContent('');
              setCategory('image');
            }
          }}
        >
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Prompt baru
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editId ? 'Ubah prompt' : 'Simpan prompt baru'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Judul prompt"
              />
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Isi prompt..."
                rows={5}
              />
              <Select value={category} onValueChange={(v) => setCategory(v as PromptCategory)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PROMPT_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Batal
              </Button>
              <Button onClick={save} disabled={saving || !title.trim() || !content.trim()}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Simpan
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </header>

      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="semua">Semua</TabsTrigger>
          {PROMPT_CATEGORIES.map((c) => (
            <TabsTrigger key={c.value} value={c.value}>
              {c.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {loading ? (
        <p className="text-sm text-muted-foreground">Memuat prompt...</p>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
          <Library className="h-8 w-8 text-muted-foreground" />
          <p className="font-medium">Belum ada prompt</p>
          <p className="max-w-xs text-sm text-muted-foreground">
            Simpan prompt favoritmu agar mudah dipakai ulang di Image Generator, Video Generator,
            dan Chat AI.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((p) => {
            const catLabel =
              PROMPT_CATEGORIES.find((c) => c.value === p.category)?.label ?? p.category;
            return (
              <Card key={p.id} className="group border-border/80 bg-card/70">
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{p.title}</p>
                      <p className="text-[11px] uppercase tracking-wide text-primary/80">
                        {catLabel}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => copy(p)}
                        aria-label="Salin prompt"
                      >
                        {copiedId === p.id ? (
                          <Check className="h-3.5 w-3.5 text-primary" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => openEdit(p)}
                        aria-label="Ubah prompt"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => remove(p.id)}
                        aria-label="Hapus prompt"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  <p className="line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                    {p.content}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
