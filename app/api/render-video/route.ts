import { NextRequest, NextResponse } from "next/server";
import { isPlatform } from "@/lib/platforms";

const JSON2VIDEO_URL = "https://api.json2video.com/v2/movies";
const MAX_SCENES = 10;
const MAX_SCRIPT_CHARS = 750;
const VOICE = "id-ID-GadisNeural";

interface RenderRequest {
  title?: unknown;
  script?: unknown;
  platform?: unknown;
}

function splitScript(script: string): string[] {
  const lines = script
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length > 1) return lines;
  return script
    .split(/(?<=[.!?])\s+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function textScene(text: string, background: string, color: string, fontSize: string) {
  return {
    "background-color": background,
    elements: [
      {
        type: "text",
        text,
        width: 960,
        height: 1500,
        x: 60,
        y: 210,
        settings: {
          "font-size": fontSize,
          "font-family": "Inter",
          "font-weight": "800",
          color,
          "text-align": "center",
          "line-height": "1.25",
          "vertical-position": "center",
          "horizontal-position": "center",
        },
      },
      { type: "voice", text, voice: VOICE, model: "azure" },
    ],
  };
}

async function callJson2Video(path: string, init?: RequestInit) {
  const apiKey = process.env.JSON2VIDEO_API_KEY;
  if (!apiKey) {
    throw new Error("JSON2VIDEO_API_KEY belum dipasang di environment server.");
  }
  const res = await fetch(`${JSON2VIDEO_URL}${path}`, {
    ...init,
    headers: {
      "x-api-key": apiKey,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || data?.success === false) {
    const message =
      data?.message || data?.error || `JSON2Video menolak permintaan (HTTP ${res.status}).`;
    throw new Error(message);
  }
  return data;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as RenderRequest | null;
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const script = typeof body?.script === "string" ? body.script.trim() : "";
    const platform = body?.platform;

    if (!title) {
      return NextResponse.json({ error: "Judul video wajib diisi." }, { status: 400 });
    }
    if (!script) {
      return NextResponse.json({ error: "Naskah wajib diisi." }, { status: 400 });
    }
    if (platform !== undefined && !isPlatform(platform)) {
      return NextResponse.json({ error: "Platform tidak dikenal." }, { status: 400 });
    }

    const lines = splitScript(script);
    if (lines.length + 1 > MAX_SCENES) {
      return NextResponse.json(
        {
          error: `Naskah terlalu panjang: maksimal ${MAX_SCENES - 1} baris scene supaya video di bawah 60 detik.`,
        },
        { status: 400 }
      );
    }
    if (title.length + script.length > MAX_SCRIPT_CHARS) {
      return NextResponse.json(
        { error: "Naskah terlalu panjang untuk video di bawah 60 detik. Persingkat dulu." },
        { status: 400 }
      );
    }

    const movie = {
      resolution: "custom",
      width: 1080,
      height: 1920,
      quality: "high",
      scenes: [
        textScene(title, "#ffd84f", "#000000", "88px"),
        ...lines.map((line) => textScene(line, "#141414", "#ffffff", "72px")),
      ],
    };

    const data = await callJson2Video("", {
      method: "POST",
      body: JSON.stringify(movie),
    });

    if (!data?.project) {
      throw new Error("JSON2Video tidak mengembalikan ID project render.");
    }
    return NextResponse.json({
      project: data.project,
      status: "rendering",
      platform: platform ?? "youtube",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memulai render video.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const project = req.nextUrl.searchParams.get("project")?.trim();
    if (!project) {
      return NextResponse.json({ error: "Parameter project wajib diisi." }, { status: 400 });
    }

    const data = await callJson2Video(`?project=${encodeURIComponent(project)}`);
    const movie = data?.movie ?? data;
    return NextResponse.json({
      project,
      status: movie?.status ?? "unknown",
      url: movie?.url ?? null,
      thumbnail: movie?.thumbnail ?? null,
      duration: movie?.duration ?? null,
      error:
        movie?.status === "error" || movie?.status === "failed"
          ? movie?.message ?? movie?.error ?? null
          : null,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal mengecek status render.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
