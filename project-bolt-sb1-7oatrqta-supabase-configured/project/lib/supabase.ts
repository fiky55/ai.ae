import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  (process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co').replace(/\/$/, '');
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  'placeholder-public-key';

export const supabase = createClient(supabaseUrl, supabaseKey);

export const AI_PROXY_URL = `${supabaseUrl}/functions/v1/ai-proxy`;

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
  try {
    if (supabaseUrl.includes('placeholder.supabase.co') || supabaseKey.startsWith('placeholder-')) {
      return {
        error: 'Konfigurasi Supabase belum lengkap. Tambahkan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY.',
      };
    }

    const response = await fetch(AI_PROXY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
      },
      body: JSON.stringify({
        task,
        ...payload,
      }),
    });

    const raw = await response.text();
    let data: ProxyResponse | null = null;
    try {
      data = raw ? JSON.parse(raw) as ProxyResponse : null;
    } catch {
      data = null;
    }

    if (!response.ok) {
      const message = data?.error || raw || `Gagal menghubungkan ke server AI (${response.status}).`;
      console.error('AI Proxy Error:', response.status, message);
      return { error: message };
    }

    if (!data) {
      return {
        error: 'Server AI tidak memberikan respons.',
      };
    }

    return data as ProxyResponse;

  } catch (err) {
    console.error('AI Proxy Network Error:', err);

    return {
      error:
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan koneksi ke server AI.',
    };
  }
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Gagal membaca berkas.'));
    reader.readAsDataURL(file);
  });
}
