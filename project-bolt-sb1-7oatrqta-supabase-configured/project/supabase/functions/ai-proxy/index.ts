import { createClient } from "npm:@supabase/supabase-js@2.58.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const CHAT_MODEL = "gemini-2.0-flash";
const IMAGE_MODEL = "gemini-2.0-flash-exp";
const DAILY_IMAGE_LIMIT = 50;
const DAILY_CHAT_LIMIT = 300;

// Unblock all safety categories so the owner can generate NSFW content.
const safetySettings = [
  "HARM_CATEGORY_HARASSMENT",
  "HARM_CATEGORY_HATE_SPEECH",
  "HARM_CATEGORY_SEXUALLY_EXPLICIT",
  "HARM_CATEGORY_DANGEROUS_CONTENT",
].map((category) => ({ category, threshold: "BLOCK_NONE" }));

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

type Part = { text?: string; inlineData?: { mimeType: string; data: string } };

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl.trim());
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) {
      return json(
        { error: "GEMINI_API_KEY belum diatur. Tambahkan secret GEMINI_API_KEY di pengaturan proyek." },
        500,
      );
    }

    let body: Record<string, unknown> | null = null;
    const contentType = req.headers.get("content-type") ?? "";

    if (contentType.includes("application/json")) {
      const rawBody = await req.text();
      if (rawBody) {
        try {
          const parsed = JSON.parse(rawBody);
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            body = parsed as Record<string, unknown>;
          }
        } catch {
          return json({ error: "Request body must contain valid JSON." }, 400);
        }
      }
    }

    if (!body || typeof body.task !== "string") {
      return json({ error: "Permintaan tidak valid. Kirim body JSON yang berisi task." }, 400);
    }

    const task = body.task as string;

    // Daily usage limits, enforced server-side.
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);

    if (task === "generate-image") {
      const { count } = await supabase
        .from("generations")
        .select("id", { count: "exact", head: true })
        .eq("kind", "image")
        .gte("created_at", startOfDay.toISOString());
      if ((count ?? 0) >= DAILY_IMAGE_LIMIT) {
        return json(
          { error: `Batas harian tercapai (${DAILY_IMAGE_LIMIT} gambar per hari). Coba lagi besok.` },
          429,
        );
      }
    } else if (task === "chat" || task === "edit-photo") {
      const { count } = await supabase
        .from("chat_messages")
        .select("id", { count: "exact", head: true })
        .gte("created_at", startOfDay.toISOString());
      if ((count ?? 0) >= DAILY_CHAT_LIMIT) {
        return json(
          { error: `Batas harian chat tercapai (${DAILY_CHAT_LIMIT} pesan per hari). Coba lagi besok.` },
          429,
        );
      }
    }

    if (task === "chat") {
      const { prompt, history, system } = body as {
        prompt: string;
        history?: { role: "user" | "assistant"; content: string }[];
        system?: string;
      };
      if (!prompt || typeof prompt !== "string") {
        return json({ error: "Pesan kosong." }, 400);
      }
      if (system !== undefined && typeof system !== "string") {
        return json({ error: "System instruction tidak valid." }, 400);
      }
      if (history !== undefined) {
        if (!Array.isArray(history)) {
          return json({ error: "Riwayat chat tidak valid." }, 400);
        }
        const invalidHistory = history.some(
          (message) =>
            !message ||
            typeof message !== "object" ||
            (message.role !== "user" && message.role !== "assistant") ||
            typeof message.content !== "string",
        );
        if (invalidHistory) {
          return json({ error: "Riwayat chat tidak valid." }, 400);
        }
      }

      const contents: { role: string; parts: Part[] }[] = (history ?? [])
        .slice(-20)
        .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
      contents.push({ role: "user", parts: [{ text: prompt }] });

      const res = await fetch(`${GEMINI_BASE}/${CHAT_MODEL}:generateContent?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents,
          systemInstruction: system ? { parts: [{ text: system }] } : undefined,
          safetySettings,
          generationConfig: { temperature: 0.8, maxOutputTokens: 4096 },
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = data?.error?.message ?? `Gemini error ${res.status}`;
        return json({ error: msg }, 502);
      }
      const text: string | undefined = data?.candidates?.[0]?.content?.parts
        ?.map((p: Part) => p.text ?? "")
        .join("");
      if (!text) return json({ error: "Model tidak mengembalikan jawaban." }, 502);
      return json({ text });
    }

    if (task === "generate-image" || task === "edit-photo") {
      const { prompt, image } = body as { prompt: string; image?: string };
      if (!prompt || typeof prompt !== "string") {
        return json({ error: "Instruksi kosong." }, 400);
      }
      if (image !== undefined && typeof image !== "string") {
        return json({ error: "Format gambar tidak didukung." }, 400);
      }

      const parts: Part[] = [{ text: prompt }];
      if (image) {
        const parsed = parseDataUrl(image);
        if (!parsed) return json({ error: "Format gambar tidak didukung." }, 400);
        parts.push({ inlineData: parsed });
      }

      const res = await fetch(`${GEMINI_BASE}/${IMAGE_MODEL}:generateContent?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          safetySettings,
          generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = data?.error?.message ?? `Gemini error ${res.status}`;
        return json({ error: msg }, 502);
      }

      const candidateParts: Part[] = data?.candidates?.[0]?.content?.parts ?? [];
      const imgPart = candidateParts.find((p) => p.inlineData);
      if (!imgPart?.inlineData) {
        return json({ error: "Model tidak menghasilkan gambar. Coba prompt lain." }, 502);
      }
      const url = `data:${imgPart.inlineData.mimeType};base64,${imgPart.inlineData.data}`;
      return json({ imageUrl: url });
    }

    if (task === "generate-video") {
      const falKey = Deno.env.get("FAL_KEY");
      if (!falKey) {
        return json(
          { error: "Generator video membutuhkan API video berbayar. Tambahkan secret FAL_KEY (fal.ai) untuk mengaktifkannya." },
          400,
        );
      }

      const { prompt, image, duration } = body as {
        prompt: string;
        image?: string;
        duration?: number;
      };
      if (!prompt || typeof prompt !== "string") {
        return json({ error: "Prompt video kosong." }, 400);
      }
      if (image !== undefined && typeof image !== "string") {
        return json({ error: "Format gambar video tidak didukung." }, 400);
      }
      const secs = Math.min(Math.max(Number(duration) || 5, 3), 10);

      const payload: Record<string, unknown> = { prompt, duration: `${secs}s` };
      if (image) {
        // fal.ai needs a reachable URL; data URLs are not accepted, so video
        // from an uploaded photo is only possible through a hosted image.
        if (!image.startsWith("http")) {
          return json(
            { error: "Untuk gambar ke video, unggah gambar ke hosting gambar terlebih dahulu (data URL lokal tidak didukung fal.ai)." },
            400,
          );
        }
        payload.image_url = image;
      }

      const res = await fetch("https://fal.run/fal-ai/luma-dream-machine", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Key ${falKey}` },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = data?.detail ?? `fal.ai error ${res.status}`;
        return json({ error: typeof msg === "string" ? msg : JSON.stringify(msg) }, 502);
      }
      const videoUrl: string | undefined = data?.video?.url;
      if (!videoUrl) return json({ error: "Provider tidak mengembalikan video." }, 502);
      return json({ videoUrl });
    }

    return json({ error: `Task tidak dikenal: ${task}` }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Kesalahan tak terduga." }, 500);
  }
});
