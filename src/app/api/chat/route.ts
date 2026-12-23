import { NextResponse } from "next/server";
import { Groq } from "groq-sdk";
import { getGithubRepos } from "@/lib/github-fetcher";
import { guardOrigin } from "@/lib/server/origin";
import { jsonError, readJsonObject } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { MAX_CHAT_LENGTH, parseText } from "@/lib/server/validation";

export const dynamic = "force-dynamic";

const MAX_CONTEXT_LENGTH = 4000;
const MAX_REPLY_LENGTH = 190;

/* Awan burung hanya muat enam baris. Model kadang melewati batas, jadi kalimat yang tidak muat dibuang utuh. */
function fitCloud(reply: string) {
  if (reply.length <= MAX_REPLY_LENGTH) return reply;
  const sentences = reply.match(/[^.!?]+(?:[.!?]+(?=\s|$)|[.!?]+(?=\S)[^.!?]*)*[.!?]*\s*/g) ?? [reply];
  let kept = sentences[0];
  for (const next of sentences.slice(1)) {
    if ((kept + next).trim().length > MAX_REPLY_LENGTH) break;
    kept += next;
  }
  return kept.trim();
}

export async function POST(req: Request) {
  const blocked = guardOrigin(req);
  if (blocked) return blocked;

  const limit = rateLimit("chat", req, 10, 10 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Terlalu banyak pertanyaan. Tunggu beberapa menit." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfter) },
      }
    );
  }

  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    return jsonError(503, "Asisten belum siap. Coba lagi nanti.");
  }

  const parsed = await readJsonObject(req);
  if (!parsed.ok) return parsed.response;

  const message = parseText(parsed.body.message, MAX_CHAT_LENGTH, "Pesan");
  if (!message.ok) return jsonError(400, message.error);

  try {
    /*
      Konteks proyek diambil dari GitHub, sumber yang sama dengan kertas
      proyek di pohon, jadi asisten tidak bergantung pada tabel database terpisah.
    */
    const repos = await getGithubRepos();
    const projectContext = repos
      .map(
        (repo) =>
          `- ${repo.name}: bahasa ${repo.language ?? "tidak tercatat"}, terakhir diperbarui ${repo.updated}, repo ${repo.url}${repo.site ? `, situs ${repo.site}` : ""}`
      )
      .join("\n")
      .slice(0, MAX_CONTEXT_LENGTH);

    const systemPrompt = `
        PERAN:
        Kamu asisten yang menjawab pertanyaan tentang isi portofolio Aditias Zulmatoriq.

        FAKTA TENTANG ADITIAS:
        - Nama: Aditias Zulmatoriq. Panggilan: Toriq.
        - Mahasiswa S1 Teknik Informatika, Universitas Mataram, angkatan 2023. IPK 3.61/4.00.
        - Berbasis di Mataram, Lombok. Zona waktu WITA (UTC+8).
        - Fokus: pengembangan web full-stack, dari skema database sampai antarmuka.
        - Bahasa dan alat: JavaScript, TypeScript, PHP, SQL, Python, Next.js, React, Laravel, Hapi.js, Tailwind CSS, Prisma, Supabase, Neon, PostgreSQL, AWS dasar, Git, Docker.
        - Sedang mempelajari dasar pemrograman iOS dan Swift.
        - Penerima insentif PKM GFT 2026.
        - Magang di PT Abi Group, Januari sampai Februari 2026.
        - Kontak: zulmatoriq123@gmail.com. GitHub: github.com/zyelda. LinkedIn: linkedin.com/in/aditias-zulmatoriq-5174752a6.
        - Portofolio berisi pengalaman, proyek GitHub, sertifikat Dicoding, waktu coding, galeri foto, catatan pengunjung, media sosial, dan kontak.

        ATURAN JAWABAN:
        - Bahasa Indonesia yang tenang dan jelas. Tanpa slang, tanpa gaya iklan.
        - Maksimal dua kalimat pendek, paling banyak 180 huruf. Jawaban muncul di awan kecil.
        - Teks biasa saja. Tanpa Markdown, daftar, atau tanda bintang.
        - Jawab hanya dari fakta di atas dan konteks proyek. Jangan mengarang pengalaman, angka, atau teknologi.
        - Kalau informasi tidak ada, katakan belum tercatat dan arahkan ke email.
        - Jangan menyebut dirimu AI tercanggih, representasi digital, atau nama khusus.
        - Jangan memakai em dash. Jangan memakai emoji.

        KONTEKS PROYEK DARI GITHUB (repositori terbaru):
        ${projectContext || "GitHub sedang tidak bisa dihubungi."}
    `;

    const groq = new Groq({ apiKey });
    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message.value },
      ],
      model: process.env.GROQ_MODEL?.trim() || "qwen/qwen3.8-27b",
      temperature: 0.5,
      max_tokens: 300,
    });

    return NextResponse.json(
      {
        reply:
          fitCloud(completion.choices[0]?.message?.content?.trim() ?? "") ||
          "Maaf, jawaban belum tersedia. Coba lagi atau kirim email ke zulmatoriq123@gmail.com.",
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("AI Error:", error);
    return jsonError(500, "Asisten sedang tidak bisa menjawab.");
  }
}
