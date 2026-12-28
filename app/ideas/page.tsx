"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import { getSupabaseClient } from "@/lib/supabase/client";
import { isPlatform, platformLabel, type Platform } from "@/lib/platforms";

type SavedIdea = {
  id: string;
  title: string;
  category: string;
  volume: string;
  platform: Platform;
  createdAt: Date | null;
};

export default function IdeasPage() {
  const router = useRouter();
  const [ideas, setIdeas] = useState<SavedIdea[]>([]);
  const [loading, setLoading] = useState(true);
  const [authChecking, setAuthChecking] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabaseClient();
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let active = true;

    async function loadIdeas() {
      const { data, error: queryError } = await supabase
        .from("ideas")
        .select("id, title, category, volume, platform, created_at")
        .order("created_at", { ascending: false });

      if (!active) return;
      if (queryError) {
        setError("Gagal memuat ide. Coba refresh halaman.");
      } else {
        setIdeas(
          (data ?? []).map((row) => ({
            id: row.id,
            title: row.title ?? "",
            category: row.category ?? "",
            volume: row.volume ?? "-",
            platform: isPlatform(row.platform) ? row.platform : "youtube",
            createdAt: row.created_at ? new Date(row.created_at) : null,
          }))
        );
        setError(null);
      }
      setLoading(false);
    }

    async function start() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!active) return;
      setAuthChecking(false);
      if (!user) {
        router.push("/");
        return;
      }

      await loadIdeas();
      channel = supabase
        .channel("ideas-changes")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "ideas",
            filter: `user_id=eq.${user.id}`,
          },
          () => void loadIdeas()
        )
        .subscribe();
    }

    void start();
    return () => {
      active = false;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [router]);

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus ide ini dari daftar?")) return;

    const { error: deleteError } = await getSupabaseClient()
      .from("ideas")
      .delete()
      .eq("id", id);
    if (deleteError) {
      alert("Gagal menghapus ide. Coba lagi sebentar lagi.");
      return;
    }
    setIdeas((current) => current.filter((idea) => idea.id !== id));
  };

  const hasIdeas = ideas.length > 0;

  if (authChecking) {
    return (
      <main className="min-h-screen bg-[#fdf7ea] flex items-center justify-center">
        <p className="text-xs md:text-sm font-semibold">
          Mengecek sesi login...
        </p>
      </main>
    );
  }

  return (
    <AppShell
      title="Kelola Ide"
      subtitle="Lihat, buka, dan kelola ide yang sudah kamu simpan dari Niche Finder."
    >
      {loading ? (
        <div className="border-4 border-dashed border-black bg-[#fffdf5] p-6 text-center shadow-[6px_6px_0_0_rgba(0,0,0,1)]">
          <p className="font-bold mb-2 text-sm">
            Memuat ide dari database...
          </p>
        </div>
      ) : !hasIdeas ? (
        <div className="border-4 border-dashed border-black bg-[#fffdf5] p-6 text-center shadow-[6px_6px_0_0_rgba(0,0,0,1)]">
          <p className="font-bold mb-2 text-sm">
            Belum ada ide yang tersimpan.
          </p>
          <p className="text-[11px] mb-3">
            Pergi ke halaman <b>Niche Finder</b>, cari niche, lalu klik{" "}
            <b>&quot;Simpan&quot;</b> pada salah satu ide untuk menyimpan ke
            sini.
          </p>
          <Link
            href="/niche-finder"
            className="inline-block border-2 border-black bg-[#ffd84f] px-4 py-2 text-[11px] font-semibold uppercase shadow-[4px_4px_0_0_rgba(0,0,0,1)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_0_rgba(0,0,0,1)]"
          >
            Buka Niche Finder
          </Link>
        </div>
      ) : (
        <div className="border-4 border-black bg-white shadow-[6px_6px_0_0_rgba(0,0,0,1)] overflow-x-auto">
          {error && (
            <p className="text-[11px] text-red-600 font-semibold px-3 py-2">
              {error}
            </p>
          )}

          <table className="w-full border-collapse text-[11px] md:text-xs">
            <thead>
              <tr>
                <th className="border-2 border-black bg-[#ffd84f] px-2 py-2 w-8">
                  #
                </th>
                <th className="border-2 border-black bg-[#ffd84f] px-2 py-2">
                  Judul Ide
                </th>
                <th className="border-2 border-black bg-[#ffd84f] px-2 py-2">
                  Kategori
                </th>
                <th className="border-2 border-black bg-[#ffd84f] px-2 py-2">
                  Platform
                </th>
                <th className="border-2 border-black bg-[#ffd84f] px-2 py-2">
                  Volume
                </th>
                <th className="border-2 border-black bg-[#ffd84f] px-2 py-2">
                  Dibuat
                </th>
                <th className="border-2 border-black bg-[#ffd84f] px-2 py-2">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody>
              {ideas.map((idea, index) => (
                <tr key={idea.id}>
                  <td className="border-2 border-black px-2 py-2 text-center">
                    {index + 1}
                  </td>
                  <td className="border-2 border-black px-2 py-2">
                    {idea.title}
                  </td>
                  <td className="border-2 border-black px-2 py-2">
                    {idea.category || "-"}
                  </td>
                  <td className="border-2 border-black px-2 py-2 text-center font-bold">
                    {platformLabel(idea.platform)}
                  </td>
                  <td className="border-2 border-black px-2 py-2 text-center">
                    {idea.volume || "-"}
                  </td>
                  <td className="border-2 border-black px-2 py-2 text-center">
                    {idea.createdAt
                      ? idea.createdAt.toLocaleString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "-"}
                  </td>
                  <td className="border-2 border-black px-2 py-2">
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/story-builder?title=${encodeURIComponent(
                          idea.title
                        )}&category=${encodeURIComponent(idea.category || "")}`}
                        className="border-2 border-black bg-[#ffe06b] font-bold uppercase text-[10px] px-2 py-1 shadow-[3px_3px_0_0_rgba(0,0,0,1)] hover:bg-[#fff1a6]"
                      >
                        Buka Naskah
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(idea.id)}
                        className="border-2 border-black bg-white font-bold uppercase text-[10px] px-2 py-1 shadow-[3px_3px_0_0_rgba(0,0,0,1)] hover:bg-[#ffecc1]"
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}
