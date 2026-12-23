"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { GalleryPanel } from "@/components/admin/gallery-panel";
import { MessagePanel } from "@/components/admin/message-panel";
import { InkSurface } from "@/components/tree/ink-surface";
import { Kid } from "@/components/tree/kid";
import { Doodle, Underline } from "@/components/tree/sketch-bits";
import { btn, inkLink } from "@/components/tree/ui";

/*
  Sesi disimpan di cookie httpOnly yang dipasang server, jadi halaman ini
  tidak pernah memegang token. Status cukup dibaca dari /api/admin/session.
*/
export default function AdminDashboard() {
  const [session, setSession] = useState(false);
  const [password, setPassword] = useState("");
  const [checking, setChecking] = useState(true);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    fetch("/api/admin/session", { cache: "no-store" })
      .then((response) => response.json())
      .then((json) => {
        setSession(Boolean(json?.signedIn));
        if (json && !json.configured) {
          setErrorMsg("Kata sandi admin belum dipasang di server. Isi ADMIN_PASSWORD dulu.");
        }
      })
      .catch(() => setErrorMsg("Server admin tidak merespons."))
      .finally(() => setChecking(false));
  }, []);

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    setSending(true);
    setErrorMsg("");

    try {
      const response = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await response.json().catch(() => null);
      if (!response.ok) throw new Error(json?.error ?? "Akses ditolak.");
      setPassword("");
      setSession(true);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Akses ditolak.");
    } finally {
      setSending(false);
    }
  };

  const handleLogout = useCallback(async () => {
    await fetch("/api/admin/session", { method: "DELETE" }).catch(() => null);
    setSession(false);
  }, []);

  const handleUnauthorized = useCallback(() => {
    setErrorMsg("Sesi berakhir. Masuk lagi untuk melanjutkan.");
    setSession(false);
  }, []);

  if (checking) {
    return (
      <p role="status" className="flex min-h-dvh items-center justify-center font-crayon text-[28px]">
        Memuat
      </p>
    );
  }

  if (!session) {
    return (
      <InkSurface className="flex min-h-dvh flex-col items-center justify-center overflow-x-clip px-6 py-12">
        <div className="relative w-full max-w-[430px]">
          <Doodle name="tree" className="absolute right-full bottom-[60px] mr-10 hidden h-[230px] w-[230px] lg:block" />
          <Doodle name="flower" className="absolute bottom-[60px] left-full ml-12 hidden h-[90px] w-[90px] lg:block" />
          <form id="masuk" onSubmit={handleLogin} data-ink="paper" data-nail="left right" className="px-7 pt-11 pb-8 sm:px-10">
            <h1 className="font-crayon text-[40px] leading-[44px]">
              <Kid text="Halaman pemilik" />
            </h1>
            <p className="mt-3 text-[20px] leading-7 text-[#5d5650]">Tempat mengatur foto galeri dan catatan pengunjung.</p>
            <label htmlFor="admin-password" className="font-crayon mt-6 block text-[24px] leading-7">
              Kata sandi
            </label>
            <div data-ink="lines" data-gap="50" className="mt-1">
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                autoComplete="current-password"
                aria-describedby="masuk-pesan"
                className="block h-[52px] w-full bg-transparent px-1 text-[24px]"
              />
            </div>
            <p id="masuk-pesan" role="alert" className="mt-4 min-h-6 text-[18px] leading-6 text-[#a3261f]">
              {errorMsg}
            </p>
          </form>
          <span aria-hidden="true" data-ink="strings" className="mx-auto block h-7 w-[190px]" />
          <p className="text-center">
            <button type="submit" form="masuk" disabled={sending || !password} data-ink="sign" data-tilt="-1.4" className={`${btn} min-w-[200px]`}>
              {sending ? "Memeriksa" : "Masuk"}
            </button>
          </p>
        </div>
        <Link href="/" className={`${inkLink} mt-9 text-[20px]`}>
          Kembali ke portofolio
          <Underline />
        </Link>
      </InkSurface>
    );
  }

  return (
    <InkSurface className="mx-auto max-w-[1180px] px-6 pt-8 pb-20 sm:px-10">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <h1 data-ink="sign" data-tilt="-1.6" className="font-crayon flex h-[64px] items-center px-7 text-[32px] leading-none">
          <Kid text="Halaman pemilik" />
        </h1>
        <div className="flex items-center gap-7">
          <Link href="/" className={`${inkLink} text-[21px]`}>
            Lihat situs
            <Underline />
          </Link>
          <button type="button" onClick={handleLogout} data-ink="button" data-soft className={btn}>
            Keluar
          </button>
        </div>
      </header>

      <GalleryPanel onUnauthorized={handleUnauthorized} />
      <MessagePanel onUnauthorized={handleUnauthorized} />
    </InkSurface>
  );
}
