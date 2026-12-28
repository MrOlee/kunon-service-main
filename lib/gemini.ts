import { GoogleGenerativeAI } from "@google/generative-ai";

const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-2.5-flash-lite"] as const;
const BANSOS_BASE_URL = "https://bansos.gratis/v1";
const BANSOS_MODEL = "deepseek-v4.1-flash-1214";

function isRetryable(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /\[503|\[429|high demand|overloaded|rate limit/i.test(message);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function generateWithBansos(prompt: string): Promise<string> {
  const apiKey = process.env.BANSOS_API_KEY;
  if (!apiKey) throw new Error("BANSOS_API_KEY belum diatur.");

  const response = await fetch(`${BANSOS_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "User-Agent":
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130 Safari/537.36",
    },
    body: JSON.stringify({
      model: BANSOS_MODEL,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    throw new Error(`Bansos API error ${response.status}`);
  }

  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("Bansos API tidak mengembalikan teks.");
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
  try {
    return await generateWithBansos(prompt);
  } catch (bansosError) {
    console.error("Bansos API gagal, pindah ke Gemini:", bansosError);
    return generateWithGemini(prompt);
  }
}
