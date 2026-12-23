import { getGithubRepos } from "@/lib/github-fetcher";
import { Pinwheel } from "@/components/tree/pinwheel";
import { ScrollHint } from "@/components/tree/scroll-hint";
import { SkipLink } from "@/components/tree/skip-link";
import { Stage } from "@/components/tree/stage";
import { BirdBoards } from "@/components/tree/boards/bird";
import { BookBoard } from "@/components/tree/boards/book";
import { CertificateBoards } from "@/components/tree/boards/certificates";
import { CodingBoard } from "@/components/tree/boards/coding";
import { ContactBoard } from "@/components/tree/boards/contact";
import { EndBoard } from "@/components/tree/boards/end";
import { GalleryBoards } from "@/components/tree/boards/gallery";
import { GuestbookBoards } from "@/components/tree/boards/guestbook";
import { MusicBoard } from "@/components/tree/boards/music";
import { RepoPaperBoard } from "@/components/tree/boards/repo-paper";
import { SignpostBoard } from "@/components/tree/boards/signpost";
import { SocialBoards } from "@/components/tree/boards/social";

/*
  Daftar repositori dibaca dari GitHub di server. Tanpa revalidate, halaman
  dirender sekali saat build dan daftar proyek membeku sampai deploy berikut.
*/
export const revalidate = 3600;

/*
  Seluruh halaman adalah satu gambar. Pohon kecil tumbuh besar, seorang
  anak datang membawa buku, lalu kamera berpindah dari satu benda ke benda
  lain: buku, penanda jalan, kertas di batang, amplop, ayunan, jemuran,
  dua anak di bawah pohon, burung, buah, dan kotak surat. Urutan papan di
  bawah ini sama dengan urutan perjalanan kamera.
*/
export default async function Home() {
  const repos = await getGithubRepos();

  return (
    <div className="theme-sketch">
      <SkipLink />
      <Stage>
        <main id="main">
          <BookBoard />
          <SignpostBoard />
          <RepoPaperBoard repos={repos} />
          <CertificateBoards />
          <MusicBoard />
          <CodingBoard />
          <GalleryBoards />
          <GuestbookBoards />
          <BirdBoards />
          <SocialBoards />
          <ContactBoard />
        </main>
        <EndBoard />
      </Stage>
      <ScrollHint />
      <Pinwheel />
      <noscript>
        <style>{`.world-layer{position:static;overflow:visible;pointer-events:auto}.world-board{position:relative;visibility:visible;transform:none!important;margin:24px auto;max-width:calc(100vw - 24px);opacity:1}.stage-spacer{display:none}.world-board [data-page]{position:relative!important;left:0!important;height:auto!important;min-height:560px}.world-board img,.world-board [data-late]{opacity:1!important}`}</style>
      </noscript>
    </div>
  );
}
