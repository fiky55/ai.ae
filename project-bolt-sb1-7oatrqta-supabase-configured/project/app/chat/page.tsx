'use client';

import { useEffect, useRef, useState } from 'react';
import { Send, Trash2, Plus, MessageSquare, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import {
  supabase,
  callAiProxy,
  type ChatSession,
  type ChatMessage,
} from '@/lib/supabase';

const CHAT_SYSTEM =
  'Kamu adalah asisten AI pribadi milik pemilik ai.ae. Jawab dengan bahasa yang jelas dan membantu. ' +
  'Kamu bisa membantu tanya jawab, menulis, menerjemahkan, coding, dan menganalisis gambar yang dikirim pengguna.';

export default function ChatPage() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('chat_sessions')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(50);
      const rows = data ?? [];
      setSessions(rows);
      if (rows.length > 0) setActiveId(rows[0].id);
    })();
  }, []);

  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    (async () => {
      const { data } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('session_id', activeId)
        .order('created_at', { ascending: true });
      setMessages(data ?? []);
    })();
  }, [activeId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  async function newSession() {
    const { data, error: err } = await supabase
      .from('chat_sessions')
      .insert({})
      .select()
      .single();
    if (err || !data) {
      console.error('Failed to create chat session:', err);
      const localSession: ChatSession = {
        id: `local-${crypto.randomUUID()}`,
        title: 'Percakapan baru',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setSessions((prev) => [localSession, ...prev]);
      setActiveId(localSession.id);
      setMessages([]);
      setError(
        err?.message
          ? `Chat lokal aktif, tetapi percakapan tidak tersimpan: ${err.message}`
          : 'Chat lokal aktif, tetapi percakapan tidak tersimpan.',
      );
      return;
    }
    setSessions((prev) => [data, ...prev]);
    setActiveId(data.id);
    setError(null);
  }

  async function deleteSession(id: string) {
    await supabase.from('chat_sessions').delete().eq('id', id);
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (activeId === id) setActiveId(next[0]?.id ?? null);
      return next;
    });
  }

  async function clearAll() {
    await supabase.from('chat_sessions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    setSessions([]);
    setActiveId(null);
    setMessages([]);
  }

  async function send() {
    const prompt = input.trim();
    if (!prompt || busy) return;

    setError(null);
    setBusy(true);
    setInput('');

    let sessionId = activeId;
    if (!sessionId) {
      const { data, error: err } = await supabase
        .from('chat_sessions')
        .insert({})
        .select()
        .single();
      if (err || !data) {
        console.error('Failed to persist chat session:', err);
        sessionId = `local-${crypto.randomUUID()}`;
        setActiveId(sessionId);
        setSessions((prev) => [
          {
            id: sessionId!,
            title: 'Percakapan baru',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        setError(
          err?.message
            ? `Mode chat lokal: ${err.message}`
            : 'Mode chat lokal: riwayat tidak bisa disimpan.',
        );
      } else {
        sessionId = data.id;
        setSessions((prev) => [data, ...prev]);
        setActiveId(data.id);
      }
    }
    const resolvedSessionId = sessionId as string;

    const { data: userMsg, error: userErr } = await supabase
      .from('chat_messages')
      .insert({ session_id: resolvedSessionId, role: 'user', content: prompt })
      .select()
      .single();
    let userMessage: ChatMessage;
    if (userErr || !userMsg) {
      console.error('Failed to persist user message:', userErr);
      userMessage = {
        id: `tmp-user-${Date.now()}`,
        session_id: resolvedSessionId,
        role: 'user',
        content: prompt,
        created_at: new Date().toISOString(),
      };
    } else {
      userMessage = userMsg;
    }
    setMessages((prev) => [...prev, userMessage]);

    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    const result = await callAiProxy('chat', { prompt, history, system: CHAT_SYSTEM });

    if (result.error || !result.text) {
      setError(result.error ?? 'AI tidak menjawab. Coba lagi.');
      setBusy(false);
      return;
    }

    const { data: aiMsg, error: aiErr } = await supabase
      .from('chat_messages')
      .insert({ session_id: resolvedSessionId, role: 'assistant', content: result.text })
      .select()
      .single();

    if (!aiErr && aiMsg) {
      setMessages((prev) => [...prev, aiMsg]);
    } else {
      setMessages((prev) => [
        ...prev,
        {
          id: `tmp-${Date.now()}`,
          session_id: resolvedSessionId,
          role: 'assistant',
          content: result.text!,
          created_at: new Date().toISOString(),
        },
      ]);
    }

    await supabase
      .from('chat_sessions')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', resolvedSessionId);
    setError(null);
    setBusy(false);
  }

  return (
    <div className="flex h-[calc(100vh-7rem)] animate-fade-up gap-4 md:h-[calc(100vh-9rem)]">
      <aside className="hidden w-60 shrink-0 flex-col gap-2 md:flex">
        <Button onClick={newSession} variant="secondary" className="justify-start">
          <Plus className="mr-2 h-4 w-4" />
          Percakapan baru
        </Button>
        <ScrollArea className="flex-1 rounded-lg border border-border bg-card/50">
          <div className="space-y-1 p-2">
            {sessions.length === 0 && (
              <p className="p-3 text-xs text-muted-foreground">Belum ada percakapan.</p>
            )}
            {sessions.map((s) => (
              <div
                key={s.id}
                className={cn(
                  'group flex items-center gap-1 rounded-md px-2 py-1.5 text-sm transition-colors',
                  s.id === activeId
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                )}
              >
                <button
                  className="flex-1 truncate text-left"
                  onClick={() => setActiveId(s.id)}
                  title={s.title}
                >
                  <MessageSquare className="mr-2 inline h-3.5 w-3.5" />
                  {s.title}
                </button>
                <button
                  className="opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                  onClick={() => deleteSession(s.id)}
                  aria-label="Hapus percakapan"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </ScrollArea>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" className="justify-start text-muted-foreground hover:text-destructive">
              <Trash2 className="mr-2 h-4 w-4" />
              Hapus semua riwayat
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Hapus semua riwayat chat?</AlertDialogTitle>
              <AlertDialogDescription>
                Seluruh percakapan akan dihapus permanen dan tidak bisa dikembalikan.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction onClick={clearAll}>Hapus</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col rounded-xl border border-border bg-card/50">
        <div className="flex items-center justify-between border-b border-border px-4 py-3 md:hidden">
          <Button onClick={newSession} size="sm" variant="secondary">
            <Plus className="mr-1 h-3.5 w-3.5" />
            Baru
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="ghost" className="text-muted-foreground">
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Hapus semua riwayat chat?</AlertDialogTitle>
                <AlertDialogDescription>
                  Seluruh percakapan akan dihapus permanen.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Batal</AlertDialogCancel>
                <AlertDialogAction onClick={clearAll}>Hapus</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 ring-1 ring-primary/25">
                <MessageSquare className="h-5 w-5 text-primary" />
              </span>
              <p className="font-medium">Mulai percakapan</p>
              <p className="max-w-xs text-sm text-muted-foreground">
                Tanya jawab, minta bantuan menulis, menerjemahkan bahasa, coding, atau kirim
                pertanyaan apa pun.
              </p>
            </div>
          ) : (
            <div className="mx-auto max-w-2xl space-y-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}
                >
                  <div
                    className={cn(
                      'max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
                      m.role === 'user'
                        ? 'rounded-br-md bg-primary text-primary-foreground'
                        : 'rounded-bl-md bg-secondary text-secondary-foreground',
                    )}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {busy && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-secondary px-4 py-3">
                    <span className="typing-dot h-2 w-2 rounded-full bg-muted-foreground" />
                    <span className="typing-dot h-2 w-2 rounded-full bg-muted-foreground" />
                    <span className="typing-dot h-2 w-2 rounded-full bg-muted-foreground" />
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {error && (
          <p className="mx-4 mb-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="border-t border-border p-3">
          <div className="mx-auto flex max-w-2xl items-end gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="Tulis pesan... (Shift+Enter untuk baris baru)"
              rows={1}
              className="max-h-32 min-h-[44px] resize-none"
            />
            <Button size="icon" className="h-11 w-11 shrink-0" onClick={send} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
