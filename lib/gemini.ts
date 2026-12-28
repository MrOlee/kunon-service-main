import { GoogleGenerativeAI } from "@google/generative-ai";

const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-2.5-flash-lite"] as const;
const PROVIDERS = [
  {
    name: "CanTrustAI",
    baseUrl: "https://api.cantrustai.xyz/v1",
    model: "deepseek/deepseek-v4.1-flash",
    envKey: "CANTRUST_API_KEY",
  },
  {
    name: "Bansos",
    baseUrl: "https://bansos.gratis/v1",
    model: "deepseek-v4.1-flash-1214",
    envKey: "BANSOS_API_KEY",
  },
] as const;

function isRetryable(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /\[503|\[429|high demand|overloaded|rate limit/i.test(message);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function generateWithProvider(
  provider: (typeof PROVIDERS)[number],
  prompt: string
): Promise<string> {
  const apiKey = process.env[provider.envKey];
  if (!apiKey) throw new Error(`${provider.envKey} belum diatur.`);

  const response = await fetch(`${provider.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "User-Agent":
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130 Safari/537.36",
    },
    body: JSON.stringify({
      model: provider.model,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    throw new Error(`${provider.name} API error ${response.status}`);
  }

  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error(`${provider.name} API tidak mengembalikan teks.`);
  return text;
}

async function generateWithGemini(prompt: string): Promise<string> {
  const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!);
  let lastError: unknown;

  for (const modelName of GEMINI_MODELS) {
    const model = genAI.getGenerativeModel({ model: modelName });
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const result = await model.generateContent(prompt);
        return result.response.text();
      } catch (error) {
        lastError = error;
        if (!isRetryable(error)) throw error;
        if (attempt < 2) await sleep(1500 * (attempt + 1));
      }
    }
  }

  throw lastError instanceof Error
    ? new Error(
        "Model AI sedang sibuk (permintaan tinggi). Coba lagi beberapa saat lagi."
      )
    : lastError;
}

export async function generateGeminiText(prompt: string): Promise<string> {
  for (const provider of PROVIDERS) {
    try {
      return await generateWithProvider(provider, prompt);
    } catch (error) {
      console.error(`${provider.name} API gagal, pindah ke cadangan:`, error);
    }
  }
  return generateWithGemini(prompt);
}
