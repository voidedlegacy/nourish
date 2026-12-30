import { z } from "zod";
import { labels } from "./model";

export type AIProvider = "gemini" | "openai";

const scannedItemSchema = z.object({
  name: z.string().trim().min(1).max(200),
  unit: z.string().trim().min(1).max(120).default("1 serving"),
  confidence: z.enum(["high", "medium", "low"]).default("medium"),
  n: z.array(z.coerce.number().finite().nonnegative().catch(0)).min(4),
});

const responseSchema = z.object({
  items: z.array(scannedItemSchema),
  note: z.string().optional(),
});

export type ScannedFood = {
  name: string;
  unit: string;
  confidence: "high" | "medium" | "low";
  n: number[];
  checked: boolean;
};

export async function compressPhoto(file: File): Promise<{
  base64: string;
  mimeType: string;
  dataUrl: string;
}> {
  const srcUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read image."));
      el.src = srcUrl;
    });
    const maxDim = 1024;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable.");
    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
    const base64 = dataUrl.split(",")[1] ?? "";
    return { base64, mimeType: "image/jpeg", dataUrl };
  } finally {
    URL.revokeObjectURL(srcUrl);
  }
}

const PROMPT = `You are a nutrition estimation assistant. Look at the meal photo and identify every distinct food and drink item visible.
For each item, estimate realistic portion size and nutrition for that exact visible portion.

Return ONLY valid JSON matching this exact structure:
{
  "items": [
    {
      "name": "Food item name",
      "unit": "estimated portion (e.g. '3 pieces (~150g)', '1 cup', '2 tbsp')",
      "confidence": "high" | "medium" | "low",
      "n": [calories_kcal, carbs_g, protein_g, fat_g, fiber_g, sugar_g, saturated_fat_g, trans_fat_g, cholesterol_mg, sodium_mg, potassium_mg, vitamin_a_ug, vitamin_c_mg, calcium_mg, iron_mg]
    }
  ],
  "note": "Optional brief note about assumptions (e.g. sauces, oils, portion size)"
}

Rules:
- "n" MUST be an array of 15 non-negative numbers in the exact order: ${labels.join(", ")}.
- If no food is visible, return {"items": [], "note": "No food detected in this photo."}.
- Be realistic with restaurant/fast-food portions and cooking oils.`;

function normalizeResponse(rawText: string): {
  items: ScannedFood[];
  note?: string;
} {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  const parsed = responseSchema.parse(JSON.parse(cleaned));
  return {
    note: parsed.note,
    items: parsed.items.map((item) => ({
      name: item.name,
      unit: item.unit,
      confidence: item.confidence,
      n: labels.map((_, i) => Math.round((item.n[i] ?? 0) * 10) / 10),
      checked: true,
    })),
  };
}

export async function analyzeMealPhoto(opts: {
  base64: string;
  mimeType: string;
  provider: AIProvider;
  apiKey: string;
  hint?: string;
}): Promise<{ items: ScannedFood[]; note?: string }> {
  const key = opts.apiKey.trim();
  if (!key) throw new Error("Add an API key first.");
  const prompt = opts.hint?.trim()
    ? `${PROMPT}\n\nUser note about this meal: ${opts.hint.trim()}`
    : PROMPT;

  if (opts.provider === "gemini") {
    const callGemini = (model: string) =>
      fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(45000),
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inline_data: {
                      mime_type: opts.mimeType,
                      data: opts.base64,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.2,
            },
          }),
        },
      );

    let res = await callGemini("gemini-flash-latest");
    if (res.status === 404) {
      const listRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`,
        { signal: AbortSignal.timeout(15000) },
      );
      if (listRes.ok) {
        const listData: {
          models?: { name: string; supportedGenerationMethods?: string[] }[];
        } = await listRes.json();
        const fallback = listData.models
          ?.filter(
            (m) =>
              m.supportedGenerationMethods?.includes("generateContent") &&
              /gemini.*flash/i.test(m.name) &&
              !/(tts|image|audio|live|embedding|lite)/i.test(m.name),
          )
          .map((m) => m.name.replace(/^models\//, ""))
          .sort()
          .reverse()[0];
        if (fallback) res = await callGemini(fallback);
      }
    }
    if (!res.ok) {
      const errBody = await res.json().catch(() => null);
      const msg =
        errBody?.error?.message ||
        (res.status === 400 || res.status === 403
          ? "Invalid Gemini API key or permission denied."
          : res.status === 429
            ? "Gemini rate limit reached. Wait a moment and try again."
            : `Gemini error (${res.status}).`);
      throw new Error(msg);
    }
    const data = await res.json();
    const text: string =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    if (!text) throw new Error("Gemini returned an empty response.");
    return normalizeResponse(text);
  }

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    signal: AbortSignal.timeout(45000),
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            {
              type: "image_url",
              image_url: {
                url: `data:${opts.mimeType};base64,${opts.base64}`,
              },
            },
          ],
        },
      ],
    }),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    const msg =
      errBody?.error?.message ||
      (res.status === 401
        ? "Invalid OpenAI API key."
        : res.status === 429
          ? "OpenAI rate limit or quota reached."
          : `OpenAI error (${res.status}).`);
    throw new Error(msg);
  }
  const data = await res.json();
  const text: string = data?.choices?.[0]?.message?.content ?? "";
  if (!text) throw new Error("OpenAI returned an empty response.");
  return normalizeResponse(text);
}
