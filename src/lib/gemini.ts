import crypto from "node:crypto";

const aiCache = new Map<string, { expiresAt: number; text: string }>();

export function hasGeminiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10);
}

interface GeminiTextOptions {
  prompt: string;
  systemInstruction?: string;
  cacheTtlMs?: number;
  timeoutMs?: number;
  imageBase64?: string;
  imageMimeType?: string;
}

export async function callGemini(options: GeminiTextOptions): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const cacheKey = crypto
    .createHash("sha256")
    .update(`${model}:${options.systemInstruction ?? ""}:${options.prompt}:${options.imageBase64?.slice(0, 64) ?? ""}`)
    .digest("hex");

  const cached = aiCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.text;
  }

  const parts: Array<Record<string, unknown>> = [{ text: options.prompt }];
  if (options.imageBase64 && options.imageMimeType) {
    parts.push({
      inline_data: {
        mime_type: options.imageMimeType,
        data: options.imageBase64,
      },
    });
  }

  const body: Record<string, unknown> = {
    contents: [{ role: "user", parts }],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 500,
    },
  };

  if (options.systemInstruction) {
    body.systemInstruction = { parts: [{ text: options.systemInstruction }] };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 12000);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      }
    );
    clearTimeout(timer);

    if (!res.ok) return null;
    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text ?? "")
      .join("")
      .trim();

    if (!text) return null;

    aiCache.set(cacheKey, {
      expiresAt: Date.now() + (options.cacheTtlMs ?? 5 * 60 * 1000),
      text,
    });
    return text;
  } catch {
    clearTimeout(timer);
    return null;
  }
}
