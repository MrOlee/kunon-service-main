import { GoogleGenerativeAI } from "@google/generative-ai";

const MODELS = ["gemini-2.5-flash", "gemini-2.5-flash-lite"] as const;

function isRetryable(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /\[503|\[429|high demand|overloaded|rate limit/i.test(message);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function generateGeminiText(prompt: string): Promise<string> {
  const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY!);
  let lastError: unknown;

  for (const modelName of MODELS) {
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
