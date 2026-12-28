"use client";

import { useEffect, useRef, useState } from "react";
import AppShell from "@/components/layout/AppShell";
import PlatformSelect from "@/components/PlatformSelect";
import type { Platform } from "@/lib/platforms";

type RenderState = "idle" | "rendering" | "done" | "error";

export default function RenderVideoPage() {
  const [title, setTitle] = useState("");
  const [script, setScript] = useState("");
  const [platform, setPlatform] = useState<Platform>("youtube");
  const [state, setState] = useState<RenderState>("idle");
  const [statusText, setStatusText] = useState("");
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [makingScript, setMakingScript] = useState(false);
  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (pollTimer.current) clearInterval(pollTimer.current);
    };
  }, []);

  const stopPolling = () => {
    if (pollTimer.current) {
      clearInterval(pollTimer.current);
      pollTimer.current = null;
    }
  };

  const pollStatus = (project: string) => {
    let attempts = 0;
    pollTimer.current = setInterval(async () => {
      attempts += 1;
      if (attempts > 60) {
        stopPolling();
        setState("error");
        setErrorMsg("Render terlalu lama (lebih dari 5 menit). Coba render ulang.");
        return;
      }
      try {
        const res = await fetch(`/api/render-video?project=${encodeURIComponent(project)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Gagal mengecek status render.");

        if (data.status === "done" && data.url) {
          stopPolling();
          setVideoUrl(data.url);
          setState("done");
          setStatusText("Video selesai dirender.");
        } else if (data.status === "error" || data.status === "failed") {
          stopPolling();
          setState("error");
          setErrorMsg(data.error || "Render gagal di JSON2Video. Coba lagi.");
        } else {
          setStatusText(`Sedang merender... status: ${data.status}`);
        }
      } catch (err) {
        stopPolling();
        setState("error");
        setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan.");
      }
    }, 5000);
  };

  const handleRender = async () => {
    stopPolling();
    setState("rendering");
    setErrorMsg(null);
    setVideoUrl(null);
    setStatusText("Mengirim naskah ke JSON2Video...");

    try {
      const res = await fetch("/api/render-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, script, platform }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memulai render.");

      setStatusText("Render berjalan, biasanya selesai dalam 1-2 menit...");
      pollStatus(data.project);
    } catch (err) {
      setState("error");
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan.");
    }
  };

  const handleMakeScript = async () => {
    setMakingScript(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/render-script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: title, platform }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membuat naskah AI.");
      setScript(data.script);
      setStatusText("Naskah AI terisi. Boleh diedit sebelum render.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setMakingScript(false);
    }
  };

  const rendering = state === "rendering";

  return (
    <AppShell
      title="Render Video"
      subtitle="Ubah naskah jadi video vertikal 1080x1920 dengan suara Bahasa Indonesia."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <PlatformSelect value={platform} onChange={setPlatform} />

          <div>
            <label className="font-bold text-xs uppercase">Judul Video</label>
            <input
              className="w-full border-2 border-black px-2 py-2 bg-white focus:bg-[#fff1f8]"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: 3 Fakta Kucing Oren"
            />
          </div>

          <div>
            <label className="font-bold text-xs uppercase">
              Naskah (satu baris = satu scene, maksimal 9 baris)
            </label>
            <textarea
              className="w-full h-[300px] border-2 border-black px-3 py-3 bg-[#fffdf5]"
              value={script}
              onChange={(e) => setScript(e.target.value)}
              placeholder={
                "Baris pertama yang dibacakan suara.\nBaris kedua muncul sebagai scene berikutnya.\nBaris penutup dengan ajakan follow."
              }
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleMakeScript}
              disabled={makingScript || rendering || !title.trim()}
              className="border-2 border-black bg-[#7ee08a] font-bold uppercase text-xs px-4 py-2 shadow-[4px_4px_0_0_rgba(0,0,0,1)] disabled:opacity-50 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_0_rgba(0,0,0,1)]"
            >
              {makingScript ? "AI Menulis Naskah..." : "Buat Naskah AI"}
            </button>
            <button
              type="button"
              onClick={handleRender}
            disabled={rendering || !title.trim() || !script.trim()}
            className="border-2 border-black bg-[#ff4fa3] text-white font-bold uppercase text-xs px-4 py-2 shadow-[4px_4px_0_0_rgba(0,0,0,1)] disabled:opacity-50 active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_0_rgba(0,0,0,1)]"
          >
              {rendering ? "Sedang Merender..." : "Render Video"}
            </button>
          </div>

          {statusText && state !== "error" && (
            <p className="text-xs font-semibold">{statusText}</p>
          )}
          {errorMsg && <p className="text-red-600 font-semibold text-xs">{errorMsg}</p>}
        </div>

        <div className="space-y-4">
          <label className="font-bold text-xs uppercase">Hasil Video</label>
          {videoUrl ? (
            <>
              <video
                src={videoUrl}
                controls
                className="w-full max-w-[360px] aspect-[9/16] border-4 border-black bg-black"
              />
              <a
                href={videoUrl}
                download
                target="_blank"
                rel="noreferrer"
                className="inline-block border-2 border-black bg-[#ffd84f] font-bold uppercase text-xs px-4 py-2 shadow-[4px_4px_0_0_rgba(0,0,0,1)]"
              >
                Unduh MP4
              </a>
            </>
          ) : (
            <div className="w-full max-w-[360px] aspect-[9/16] border-4 border-dashed border-black bg-[#fffdf5] flex items-center justify-center p-4">
              <p className="text-xs font-semibold text-center">
                {rendering
                  ? "Video sedang dirender di cloud..."
                  : "Video hasil render akan muncul di sini."}
              </p>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
