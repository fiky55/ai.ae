import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'Supabase configuration is missing. Set NEXT_PUBLIC_SUPABASE_URL and a public Supabase key.',
  );
}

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
    const { data, error } = await supabase.functions.invoke(
      'ai-proxy',
      {
        body: {
          task,
          ...payload,
        },
      },
    );

    if (error) {
      console.error('AI Proxy Error:', error);

      return {
        error: error.message || 'Gagal menghubungkan ke server AI.',
      };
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
