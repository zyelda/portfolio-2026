/*
  Satu skema untuk semua isi situs yang bisa diubah pemilik. Formulir di
  /admin digambar dari skema ini, dan server memeriksa kiriman dengan skema
  yang sama, jadi keduanya tidak bisa berbeda aturan.
*/

export type Dwi = { id: string; en: string };

export type Profil = {
  nama: string;
  sapa: Dwi;
  kalimat: Dwi;
  peran: Dwi;
  bio: Dwi;
  status: Dwi;
  foto: string;
  esign: string;
  kampus: Dwi;
  prodi: Dwi;
  ipk: Dwi;
  kota: Dwi;
  catatan: string;
};
export type Kontak = {
  email: string;
  telepon: string;
  cvId: string;
  cvEn: string;
  portofolioId: string;
  portofolioEn: string;
  github: string;
  linkedin: string;
  instagram: string;
  tiktok: string;
  facebook: string;
};
type Butir = { id: string; tampil: boolean };
export type Bantuan = Butir & { kalimat: Dwi; jawaban: Dwi; pesan: Dwi };
export type Karya = Butir & { nama: string; ringkas: Dwi; gambar: string; situs: string; kode: string };
export type Jejak = Butir & { judul: Dwi; isi: Dwi; mulai: string; selesai: string };
export type Alat = Butir & { nama: string; kelompok: string; ikon: string; guna?: Dwi };
export type Sertifikat = Butir & { judul: string; penerbit: string; tanggal: string; nomor: string; pdf: string; gambar: string };
export type Pantau = Butir & { nama: string; alamat: string };
export type Pengetahuan = Butir & { topik: string; isi: string; sumber: string };
export type Bagian = Record<"bantuan" | "karya" | "pantau" | "jejak" | "alat" | "kode" | "sertifikat" | "musik" | "tanya", boolean>;

export type Isi = {
  profil: Profil;
  kontak: Kontak;
  bantuan: Bantuan[];
  karya: Karya[];
  jejak: Jejak[];
  alat: Alat[];
  sertifikat: Sertifikat[];
  pantau: Pantau[];
  pengetahuan: Pengetahuan[];
  bagian: Bagian;
};
export type KunciIsi = keyof Isi;

export type Medan = {
  kunci: string;
  label: string;
  jenis: "teks" | "panjang" | "dwi" | "dwiPanjang" | "tautan" | "email" | "telepon" | "waktu" | "gambar" | "pdf" | "pilihan" | "centang";
  petunjuk?: string;
  wajib?: boolean;
  maks?: number;
  pilihan?: [nilai: string, label: string][];
  /* Khusus PDF: halaman pertamanya digambar ke medan ini. */
  pratinjau?: string;
  /* Khusus PDF: boleh diisi tautan https dari luar, misalnya Google Drive. */
  bolehTautan?: boolean;
};

type Aturan = { judul: string; keterangan: string; medan: Medan[] } & ({ jenis: "satu" } | { jenis: "daftar"; satuan: string; maks: number; urutOtomatis?: boolean });

const IKON = ["typescript", "javascript", "nextjs", "react", "tailwindcss", "nodejs", "php", "laravel", "hapi", "prisma", "postgresql", "supabase", "aws-ec2", "aws-s3", "git", "docker", "postman", "swift", "apple"];

export const SKEMA: Record<KunciIsi, Aturan> = {
  sertifikat: {
    judul: "Sertifikat",
    keterangan: "Pilih PDF-nya, gambar pratinjau dibuat otomatis dari halaman pertama. Urutan di sini sama dengan urutan di halaman.",
    jenis: "daftar",
    satuan: "sertifikat",
    maks: 40,
    medan: [
      { kunci: "pdf", label: "Berkas PDF", jenis: "pdf", pratinjau: "gambar", petunjuk: "Boleh kosong kalau hanya ada gambarnya." },
      { kunci: "gambar", label: "Gambar pratinjau", jenis: "gambar", wajib: true },
      { kunci: "judul", label: "Judul", jenis: "teks", wajib: true, maks: 90 },
      { kunci: "penerbit", label: "Penerbit", jenis: "teks", maks: 90 },
      { kunci: "tanggal", label: "Tanggal terbit", jenis: "waktu", wajib: true },
      { kunci: "nomor", label: "Nomor sertifikat", jenis: "teks", maks: 60 },
    ],
  },
  karya: {
    judul: "Karya",
    keterangan: "Proyek utama. Bahasa, jumlah commit, dan pembaruan terakhir diambil sendiri dari alamat GitHub-nya.",
    jenis: "daftar",
    satuan: "karya",
    maks: 20,
    medan: [
      { kunci: "nama", label: "Nama", jenis: "teks", wajib: true, maks: 40 },
      { kunci: "ringkas", label: "Penjelasan satu kalimat", jenis: "dwiPanjang", wajib: true, maks: 180 },
      { kunci: "gambar", label: "Gambar", jenis: "gambar", petunjuk: "Screenshot mendatar, perbandingan 16:10 paling pas." },
      { kunci: "situs", label: "Alamat website", jenis: "tautan", petunjuk: "Karya tanpa alamat website tidak tampil di halaman." },
      { kunci: "kode", label: "Alamat kode", jenis: "tautan" },
    ],
  },
  bantuan: {
    judul: "Kebutuhan pengunjung",
    keterangan: "Contoh kalimat di bawah kolom tulis. Kalau dipilih, isi pesannya langsung tertulis dan tinggal dikirim ke WhatsApp.",
    jenis: "daftar",
    satuan: "kebutuhan",
    maks: 8,
    medan: [
      { kunci: "kalimat", label: "Kalimat pengunjung", jenis: "dwi", wajib: true, maks: 60 },
      { kunci: "jawaban", label: "Jawabanmu", jenis: "dwiPanjang", wajib: true, maks: 260, petunjuk: "Tidak tampil di halaman. Dipakai saat pengunjung bertanya hal yang sama di tanya jawab." },
      { kunci: "pesan", label: "Isi pesan WhatsApp", jenis: "dwiPanjang", wajib: true, maks: 200 },
    ],
  },
  jejak: {
    judul: "Jejak",
    keterangan: "Pendidikan dan pengalaman. Urutan dan panjang batangnya mengikuti tanggal. Baris sertifikat ditambahkan otomatis.",
    jenis: "daftar",
    satuan: "jejak",
    urutOtomatis: true,
    maks: 14,
    medan: [
      { kunci: "judul", label: "Judul", jenis: "dwi", wajib: true, maks: 80 },
      { kunci: "isi", label: "Keterangan", jenis: "dwiPanjang", maks: 180 },
      { kunci: "mulai", label: "Mulai", jenis: "waktu", wajib: true },
      { kunci: "selesai", label: "Selesai", jenis: "waktu", petunjuk: "Kosongkan tahunnya kalau masih berjalan." },
    ],
  },
  alat: {
    judul: "Tools",
    keterangan: "Disusun menjadi kalimat menurut kelompoknya. Kegunaannya muncul saat namanya disorot atau ditekan.",
    jenis: "daftar",
    satuan: "tool",
    maks: 60,
    medan: [
      { kunci: "nama", label: "Nama", jenis: "teks", wajib: true, maks: 30 },
      {
        kunci: "kelompok",
        label: "Kelompok",
        jenis: "pilihan",
        wajib: true,
        pilihan: [["tampilan", "Yang dilihat pengunjung"], ["server", "Yang bekerja di belakang"], ["rilis", "Yang menjaganya tetap jalan"], ["belajar", "Sedang dipelajari"]],
      },
      { kunci: "guna", label: "Kegunaan singkat", jenis: "dwi", maks: 90 },
      { kunci: "ikon", label: "Ikon", jenis: "pilihan", pilihan: [["", "Tanpa ikon"], ...IKON.map((i): [string, string] => [i, i])] },
    ],
  },
  pantau: {
    judul: "Pemantau situs",
    keterangan: "Situs yang diperiksa langsung dari halaman. Screenshot diperbarui otomatis tiap tujuh hari, dan yang belum punya screenshot tidak tampil.",
    jenis: "daftar",
    satuan: "situs",
    maks: 12,
    medan: [
      { kunci: "nama", label: "Nama", jenis: "teks", wajib: true, maks: 40 },
      { kunci: "alamat", label: "Alamat situs", jenis: "tautan", wajib: true },
    ],
  },
  pengetahuan: {
    judul: "Pengetahuan AI",
    keterangan: "Fakta tentang dirimu untuk bagian tanya jawab. Yang disembunyikan tidak dibaca AI. Yang ditampilkan bisa disebut kepada siapa saja, jadi jangan tulis hal rahasia.",
    jenis: "daftar",
    satuan: "fakta",
    maks: 60,
    medan: [
      { kunci: "topik", label: "Topik", jenis: "teks", wajib: true, maks: 60 },
      { kunci: "isi", label: "Fakta", jenis: "panjang", wajib: true, maks: 500 },
      { kunci: "sumber", label: "Asal fakta", jenis: "teks", maks: 90, petunjuk: "Catatan untukmu sendiri, tidak dibaca AI." },
    ],
  },
  profil: {
    judul: "Profil",
    keterangan: "Kalimat pembuka, perkenalan, dan isi kartu pengenal.",
    jenis: "satu",
    medan: [
      { kunci: "sapa", label: "Sapaan di layar pertama", jenis: "dwi", wajib: true, maks: 40 },
      { kunci: "kalimat", label: "Kalimat di layar pertama", jenis: "dwi", wajib: true, maks: 80 },
      { kunci: "nama", label: "Nama lengkap", jenis: "teks", wajib: true, maks: 50 },
      { kunci: "peran", label: "Peran", jenis: "dwi", wajib: true, maks: 60 },
      { kunci: "bio", label: "Perkenalan", jenis: "dwiPanjang", wajib: true, maks: 220 },
      { kunci: "status", label: "Status", jenis: "dwi", maks: 90, petunjuk: "Misalnya terbuka untuk magang. Boleh kosong." },
      { kunci: "foto", label: "Foto kartu", jenis: "gambar", wajib: true, petunjuk: "Foto tegak paling pas." },
      { kunci: "esign", label: "Tanda tangan di kartu", jenis: "gambar", petunjuk: "PNG atau WebP transparan. Bisa disimpan siapa saja yang membuka halaman, jadi boleh dikosongkan." },
      { kunci: "kampus", label: "Kartu: kampus atau tempat kerja", jenis: "dwi", maks: 60 },
      { kunci: "prodi", label: "Program studi (dibaca AI)", jenis: "dwi", maks: 70 },
      { kunci: "ipk", label: "Nilai (dibaca AI)", jenis: "dwi", maks: 70 },
      { kunci: "kota", label: "Kartu: kota", jenis: "dwi", maks: 60 },
      { kunci: "catatan", label: "Fakta tambahan untuk tanya jawab", jenis: "panjang", maks: 1200, petunjuk: "Tidak tampil di halaman, tetapi bisa disebut saat pengunjung bertanya. Jangan tulis hal rahasia." },
    ],
  },
  kontak: {
    judul: "Kontak dan berkas",
    keterangan: "QR di balik kartu ikut berubah. Kolom media sosial yang kosong tidak ditampilkan.",
    jenis: "satu",
    medan: [
      { kunci: "email", label: "Email", jenis: "email", wajib: true },
      { kunci: "telepon", label: "Nomor WhatsApp", jenis: "telepon", wajib: true, petunjuk: "Tulis dengan kode negara, misalnya +62." },
      { kunci: "cvId", label: "CV bahasa Indonesia", jenis: "pdf", bolehTautan: true },
      { kunci: "cvEn", label: "CV bahasa Inggris", jenis: "pdf", bolehTautan: true, petunjuk: "Kalau kosong, versi Indonesia yang dipakai." },
      { kunci: "portofolioId", label: "Portofolio bahasa Indonesia", jenis: "pdf", bolehTautan: true },
      { kunci: "portofolioEn", label: "Portofolio bahasa Inggris", jenis: "pdf", bolehTautan: true, petunjuk: "Kalau kosong, versi Indonesia yang dipakai." },
      { kunci: "github", label: "GitHub", jenis: "tautan" },
      { kunci: "linkedin", label: "LinkedIn", jenis: "tautan" },
      { kunci: "instagram", label: "Instagram", jenis: "tautan" },
      { kunci: "tiktok", label: "TikTok", jenis: "tautan" },
      { kunci: "facebook", label: "Facebook", jenis: "tautan" },
    ],
  },
  bagian: {
    judul: "Bagian halaman",
    keterangan: "Matikan bagian yang tidak ingin ditampilkan. Isinya tetap tersimpan.",
    jenis: "satu",
    medan: [
      { kunci: "bantuan", label: "Kebutuhan pengunjung", jenis: "centang" },
      { kunci: "karya", label: "Karya", jenis: "centang" },
      { kunci: "pantau", label: "Pemantau situs", jenis: "centang" },
      { kunci: "jejak", label: "Jejak", jenis: "centang" },
      { kunci: "alat", label: "Tools", jenis: "centang" },
      { kunci: "kode", label: "Aktivitas kode", jenis: "centang" },
      { kunci: "sertifikat", label: "Sertifikat", jenis: "centang" },
      { kunci: "musik", label: "Musik", jenis: "centang" },
      { kunci: "tanya", label: "Tanya jawab", jenis: "centang" },
    ],
  },
};

export const URUTAN_ADMIN: KunciIsi[] = ["sertifikat", "karya", "pengetahuan", "bantuan", "jejak", "alat", "pantau", "profil", "kontak", "bagian"];
export const adalahKunci = (v: unknown): v is KunciIsi => typeof v === "string" && Object.hasOwn(SKEMA, v);

export const butirKosong = (medan: Medan[]): Record<string, unknown> =>
  Object.fromEntries(medan.map((m) => [m.kunci, m.jenis.startsWith("dwi") ? { id: "", en: "" } : m.jenis === "centang" ? true : m.jenis === "pilihan" ? (m.pilihan?.[0]?.[0] ?? "") : ""]));

export const WAKTU = /^(19|20)\d\d(-(0[1-9]|1[0-2]))?$/;
const HTTPS = /^https:\/\/[^\s<>"']+$/i;
const LOKAL = /^\/[\w./-]+$/;

export class IsiSalah extends Error {}

/* Mengembalikan nilai yang sudah bersih, atau melempar IsiSalah dengan pesan yang bisa ditampilkan. */
export function periksa(kunci: KunciIsi, nilai: unknown, bersih: (s: string) => string): unknown {
  const aturan = SKEMA[kunci];
  const satu = (mentah: unknown, sebutan: string) => {
    if (!mentah || typeof mentah !== "object") throw new IsiSalah(`${sebutan} tidak terbaca.`);
    const isi = mentah as Record<string, unknown>;
    const teks = (v: unknown, m: Medan) => {
      const s = typeof v === "string" ? bersih(v) : "";
      const maks = m.maks ?? 400;
      if (s.length > maks) throw new IsiSalah(`${sebutan}: ${m.label} maksimal ${maks} huruf.`);
      return s;
    };
    return Object.fromEntries(
      aturan.medan.map((m) => {
        const v = isi[m.kunci];
        if (m.jenis === "centang") return [m.kunci, v === true];
        if (m.jenis === "dwi" || m.jenis === "dwiPanjang") {
          const d = (v ?? {}) as Partial<Dwi>;
          const hasil = { id: teks(d.id, m), en: teks(d.en, m) };
          if (m.wajib && !hasil.id) throw new IsiSalah(`${sebutan}: ${m.label} belum diisi.`);
          return [m.kunci, hasil];
        }
        const s = teks(v, m);
        if (m.wajib && !s) throw new IsiSalah(`${sebutan}: ${m.label} belum diisi.`);
        if (s) {
          const cocok = {
            tautan: () => HTTPS.test(s),
            email: () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s),
            telepon: () => /^\+?[\d\s()-]{8,24}$/.test(s),
            waktu: () => WAKTU.test(s),
            gambar: () => HTTPS.test(s) || LOKAL.test(s),
            pdf: () => HTTPS.test(s) || LOKAL.test(s),
            pilihan: () => Boolean(m.pilihan?.some(([p]) => p === s)),
          }[m.jenis as string];
          if (cocok && !cocok()) throw new IsiSalah(`${sebutan}: ${m.label} belum benar.`);
        }
        return [m.kunci, s];
      })
    );
  };

  if (aturan.jenis === "satu") return satu(nilai, aturan.judul);
  if (!Array.isArray(nilai)) throw new IsiSalah(`${aturan.judul} tidak terbaca.`);
  if (nilai.length > aturan.maks) throw new IsiSalah(`${aturan.judul} maksimal ${aturan.maks}.`);
  const dipakai = new Set<string>();
  return nilai.map((b, i) => {
    const id = String((b as Butir | null)?.id ?? "");
    if (!/^[\w-]{1,40}$/.test(id) || dipakai.has(id)) throw new IsiSalah(`${aturan.judul} nomor ${i + 1} tidak terbaca.`);
    dipakai.add(id);
    const hasil = satu(b, `${aturan.judul} nomor ${i + 1}`);
    if (kunci === "jejak" && hasil.selesai && String(hasil.selesai) < String(hasil.mulai).slice(0, String(hasil.selesai).length)) throw new IsiSalah(`Jejak nomor ${i + 1}: selesai lebih awal dari mulai.`);
    return { id, tampil: (b as Butir).tampil !== false, ...hasil };
  });
}
