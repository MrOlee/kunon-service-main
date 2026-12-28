"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase/client";

export default function UpdatePasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    let active = true;
    getSupabaseClient()
      .auth.getSession()
      .then(({ data }) => {
        if (!active) return;
        if (data.session) {
          setReady(true);
        } else {
          setError(
            "Tautan ini sudah kedaluwarsa atau tidak valid. Minta undangan baru, lalu buka tautan terbarunya."
          );
        }
      })
      .catch(() => {
        if (active) {
          setError("Terjadi kesalahan saat memeriksa tautan ini.");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }
    if (password !== confirmation) {
      setError("Password dan konfirmasinya tidak sama.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await getSupabaseClient().auth.updateUser({
        password,
      });
      if (error) throw error;
      router.push("/niche-finder");
    } catch {
      setError("Terjadi kesalahan saat menyimpan password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#fdf7ea] flex items-center justify-center px-4">
      <div className="max-w-md w-full border-4 border-black bg-white shadow-[10px_10px_0_0_rgba(0,0,0,1)]">
        <header className="border-b-4 border-black bg-[#ffd84f] px-5 py-3">
          <p className="text-[11px] md:text-xs font-semibold uppercase">
            AI Short Generator - Buat Password
          </p>
        </header>
        <section className="px-5 py-5 text-xs md:text-sm">
          <div className="mb-4">
            <h1 className="text-xl md:text-2xl font-extrabold uppercase tracking-wide mb-1">
              Buat Password
            </h1>
            <p className="text-[11px] md:text-xs">
              Buat password untuk akun kunon-service kamu, lalu kamu langsung
              masuk ke dashboard.
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1">
              <label className="font-bold">Password baru</label>
              <input
                required
                type="password"
                autoComplete="new-password"
                className="w-full border-2 border-black px-2 py-2 bg-white outline-none focus:bg-[#ffeef8]"
                placeholder="Minimal 8 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold">Ulangi password</label>
              <input
                required
                type="password"
                autoComplete="new-password"
                className="w-full border-2 border-black px-2 py-2 bg-white outline-none focus:bg-[#ffeef8]"
                placeholder="Ulangi password baru"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
              />
            </div>
            {error && (
              <p className="text-[11px] text-red-600 font-semibold">{error}</p>
            )}
            <button
              type="submit"
              disabled={!ready || loading}
              className="mt-2 w-full border-2 border-black bg-[#ff4fa3] text-white font-bold uppercase text-[11px] px-4 py-2 shadow-[4px_4px_0_0_rgba(0,0,0,1)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_0_rgba(0,0,0,1)] disabled:opacity-60"
            >
              {loading ? "Memproses..." : "Simpan Password"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
