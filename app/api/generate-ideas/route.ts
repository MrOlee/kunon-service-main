import { NextRequest, NextResponse } from "next/server";
import { generateGeminiText } from "@/lib/gemini";
import { isPlatform, platformFormat } from "@/lib/platforms";

type Volume = "High" | "Medium" | "Low";


export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      keyword,
      platform: rawPlatform,
      region,
      timeRange,
    }: {
      keyword: string;
      platform?: string;
      region: "id" | "us";
      timeRange: "1d" | "7d" | "30d";
    } = body;
    const platform = isPlatform(rawPlatform) ? rawPlatform : "youtube";

    if (!keyword) {
      return NextResponse.json(
        { error: "Keyword wajib diisi." },
        { status: 400 }
      );
    }

    const prompt = `
Kamu adalah asisten riset ide konten ${platformFormat(platform)}. Sesuaikan gaya hook, durasi, dan format judul dengan kebiasaan penonton ${platformFormat(platform)}.

Cari 5-10 ide video berdasarkan:
- platform: "${platformFormat(platform)}"
- keyword: "${keyword}"
- region: "${region}"
- timeRange: "${timeRange}"

Balas HANYA dalam format JSON array, tanpa teks lain.
Setiap item harus seperti ini:
{
  "idea": "judul ide singkat",
  "category": "kategori singkat",
  "volume": "High" | "Medium" | "Low"
}
`;

    const text = (await generateGeminiText(prompt)).trim();

    let ideas: any[] = [];
    try {
      ideas = JSON.parse(
        text
          .replace(/```json/gi, "")
          .replace(/```/g, "")
          .trim()
      );
    } catch {
      ideas = [];
    }

    const ideasWithId = ideas.map((item, index) => ({
      id: index + 1,
      idea: item.idea ?? "",
      category: item.category ?? "",
      volume: (item.volume as Volume) ?? "Medium",
    }));

    return NextResponse.json({ ideas: ideasWithId });
  } catch (err: any) {
    console.error("Error generate-ideas:", err);
    return NextResponse.json(
      {
        error:
          err?.message ||
          "Terjadi kesalahan saat memanggil Gemini API untuk generate ide.",
      },
      { status: 500 }
    );
  }
}
