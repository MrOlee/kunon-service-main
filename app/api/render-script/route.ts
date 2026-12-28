import { NextRequest, NextResponse } from "next/server";
import { generateGeminiText } from "@/lib/gemini";
import { isPlatform, platformFormat } from "@/lib/platforms";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const topic = typeof body?.topic === "string" ? body.topic.trim() : "";
    const platform = isPlatform(body?.platform) ? body.platform : "youtube";

    if (!topic) {
      return NextResponse.json({ error: "Topik atau judul wajib diisi." }, { status: 400 });
    }

    const prompt = `Buatkan naskah video vertikal ${platformFormat(platform)} berbahasa Indonesia tentang: "${topic}".

Aturan ketat:
- Tepat 6 baris, satu baris adalah satu scene yang dibacakan suara.
- Baris pertama adalah hook yang bikin penasaran.
- Baris terakhir adalah ajakan follow atau komentar.
- Setiap baris maksimal 12 kata, bahasa santai dan jelas saat dibacakan.
- Tanpa nomor, tanpa tanda kutip, tanpa penjelasan, tanpa baris kosong.
- Keluarkan hanya 6 baris naskahnya.`;

    const raw = await generateGeminiText(prompt);
    const lines = raw
      .split(/\n+/)
      .map((line) => line.replace(/^\s*(?:\d+[.)]|[-*])\s*/, "").trim())
      .filter(Boolean)
      .slice(0, 9);

    if (lines.length === 0) {
      throw new Error("AI tidak mengembalikan naskah. Coba lagi.");
    }

    return NextResponse.json({ script: lines.join("\n") });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal membuat naskah AI.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
