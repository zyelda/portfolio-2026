"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient, type Session } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MessagePanel } from "@/components/admin/message-panel";
import { GalleryPanel } from "@/components/admin/gallery-panel";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""
);

const fieldClass =
  "h-11 rounded-none border-2 border-ink bg-paper px-3 text-sm text-ink shadow-none placeholder:text-ink-70 focus-visible:border-ink focus-visible:ring-0 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-clay";

export default function AdminDashboard() {
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setErrorMsg("");

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setErrorMsg("Akses ditolak. Periksa email dan kata sandi.");
    setLoading(false);
  };

  const handleLogout = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const handleUnauthorized = useCallback(() => {
    setErrorMsg("Sesi berakhir. Masuk lagi untuk melanjutkan.");
    supabase.auth.signOut();
  }, []);

  if (loading && !session) {
    return (
      <div className="paper-grain flex min-h-screen items-center justify-center bg-paper px-5">
        <p className="font-label text-[11px] text-ink-70">Memuat sesi</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="paper-grain flex min-h-screen items-center justify-center bg-paper px-5 py-16">
        <div className="w-full max-w-md border-2 border-ink bg-paper-warm p-7 shadow-print-lg md:p-9">
          <p className="font-label text-[11px] text-ink-70">Area terbatas / 01</p>
          <h1 className="mt-4 font-display text-3xl leading-tight font-semibold">
            Masuk untuk membaca pesan.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-70">
            Halaman ini hanya untuk pemilik situs. Pesan anonim tidak
            ditampilkan di halaman publik.
          </p>

          <form onSubmit={handleLogin} className="mt-8 space-y-5">
            {errorMsg ? (
              <p
                role="alert"
                className="border-l-2 border-clay pl-3 text-sm text-clay"
              >
                {errorMsg}
              </p>
            ) : null}

            <div>
              <label
                htmlFor="admin-email"
                className="font-label block text-[11px] text-ink-70"
              >
                Email
              </label>
              <Input
                id="admin-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                autoComplete="email"
                className={`mt-2 ${fieldClass}`}
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="font-label block text-[11px] text-ink-70"
              >
                Kata sandi
              </label>
              <Input
                id="admin-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                autoComplete="current-password"
                className={`mt-2 ${fieldClass}`}
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full shadow-print-sm">
              {loading ? "Memeriksa" : "Masuk"}
            </Button>
          </form>

          <Link
            href="/"
            className="ink-underline mt-6 inline-flex min-h-11 items-center font-label text-[11px] text-ink"
          >
            Kembali ke portofolio
          </Link>
        </div>
      </div>
    );
  }

  const token = session.access_token;

  return (
    <div className="paper-grain min-h-screen bg-paper">
      <header className="sticky top-0 z-50 border-b-2 border-ink bg-paper">
        <div className="mx-auto flex h-16 max-w-[1100px] items-center justify-between gap-4 px-5 md:px-8">
          <div>
            <p className="font-display text-lg leading-none font-semibold">
              Kotak masuk
            </p>
            <p className="font-label mt-1 text-[11px] text-ink-70">
              Galeri dan buku tamu
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/#guestbook"
              className="ink-underline hidden min-h-11 items-center font-label text-[11px] text-ink sm:inline-flex"
            >
              Buka buku tamu
            </Link>
            <Button onClick={handleLogout} variant="outline" className="min-h-11">
              Keluar
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1100px] px-5 py-12 md:px-8 md:py-16">
        {errorMsg ? (
          <p
            role="alert"
            className="mb-6 border-l-2 border-clay pl-3 text-sm text-clay"
          >
            {errorMsg}
          </p>
        ) : null}

        <GalleryPanel token={token} onUnauthorized={handleUnauthorized} />
        <MessagePanel token={token} onUnauthorized={handleUnauthorized} />
      </div>
    </div>
  );
}
