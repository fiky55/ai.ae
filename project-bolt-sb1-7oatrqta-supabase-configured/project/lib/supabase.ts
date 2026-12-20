import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

export const AI_PROXY_URL = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/ai-proxy`;

export type ChatRole = 'user' | 'assistant';

export interface ChatSession {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  session_id: string;
  role: ChatRole;
  content: string;
  created_at: string;
}

export type PromptCategory = 'image' | 'video' | 'horor' | 'aksi' | 'cerita' | 'lainnya';

export const PROMPT_CATEGORIES: { value: PromptCategory; label: string }[] = [
  { value: 'image', label: 'Gambar' },
  { value: 'video', label: 'Video' },
  { value: 'horor', label: 'Horor' },
  { value: 'aksi', label: 'Aksi' },
  { value: 'cerita', label: 'Cerita' },
  { value: 'lainnya', label: 'Lainnya' },
];

export interface SavedPrompt {
  id: string;
  title: string;
  content: string;
  category: PromptCategory;
  created_at: string;
  updated_at: string;
}

export interface Generation {
  id: string;
  kind: 'image' | 'video';
  prompt: string;
  style: string | null;
  result_url: string;
  created_at: string;
}

export interface ProxyResponse {
  text?: string;
  imageUrl?: string;
  videoUrl?: string;
  error?: string;
}

export async function callAiProxy(
  task: 'chat' | 'generate-image' | 'generate-video' | 'edit-photo',
  payload: Record<string, unknown>,
): Promise<ProxyResponse> {
  const res = await fetch(AI_PROXY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task, ...payload }),
  });
  if (!res.ok && res.status !== 429 && res.status !== 400 && res.status !== 502) {
    return { error: `Permintaan gagal (${res.status}).` };
  }
  const data = await res.json().catch(() => null);
  if (!data) return { error: 'Respons server tidak valid.' };
  return data as ProxyResponse;
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Gagal membaca berkas.'));
    reader.readAsDataURL(file);
  });
}
