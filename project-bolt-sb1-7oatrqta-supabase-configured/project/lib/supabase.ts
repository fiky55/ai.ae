import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://placeholder.supabase.co';
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  'placeholder-public-key';

export const supabase = createClient(supabaseUrl, supabaseKey);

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
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key =
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!url || !key) {
      return {
        error: 'Konfigurasi Supabase belum lengkap. Tambahkan URL dan anon key proyek.',
      };
    }

    const response = await fetch(`${url.replace(/\/$/, '')}/functions/v1/ai-proxy`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        task,
        ...payload,
      }),
    });

    const responseText = await response.text();
    let data: ProxyResponse & { message?: string } = {};

    if (responseText) {
      try {
        data = JSON.parse(responseText) as ProxyResponse & { message?: string };
      } catch {
        return {
          error: responseText || 'Server AI mengirim respons yang tidak valid.',
        };
      }
    }

    if (!response.ok) {
      console.error('AI Proxy Error:', response.status, data);
      return {
        error:
          data.error ||
          data.message ||
          `Gagal menghubungkan ke server AI (${response.status}).`,
      };
    }

    if (!data || (!data.text && !data.imageUrl && !data.videoUrl && !data.error)) {
      return {
        error: 'Server AI tidak memberikan respons.',
      };
    }

    return data;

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
