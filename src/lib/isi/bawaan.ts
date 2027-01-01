import type { Isi } from "./skema";

/* Isi awal situs. Dipakai sampai pemilik menyimpan versinya sendiri lewat /admin. */

const unduhan = (id: string) => `https://drive.google.com/uc?export=download&id=${id}`;

export const BAWAAN: Isi = {
  profil: {
    nama: "Aditias Zulmatoriq",
    sapa: { id: "Halo, saya Toriq.", en: "Hi, I'm Toriq." },
    kalimat: { id: "Saya merancang dan membangun web.", en: "I design and build websites." },
    peran: { id: "UI/UX designer dan web developer", en: "UI/UX designer and web developer" },
    bio: { id: "Mahasiswa Informatika di Mataram, Lombok. Sedang mendalami AI.", en: "Informatics student in Mataram, Lombok. Currently deep into AI." },
    status: { id: "Terbuka untuk magang dan freelance.", en: "Open to internships and freelance work." },
    foto: "/profile-duotone.webp",
    esign: "/esign.webp",
    kampus: { id: "Universitas Mataram", en: "University of Mataram" },
    prodi: { id: "S1 Teknik Informatika, angkatan 2023", en: "BSc Informatics, class of 2023" },
    ipk: { id: "IPK 3,61 dari 4,00", en: "GPA 3.61 out of 4.00" },
    kota: { id: "Mataram, Lombok (WITA)", en: "Mataram, Lombok (UTC+8)" },
    catatan: "",
  },
  kontak: {
    email: "zulmatoriq123@gmail.com",
    telepon: "+62 852-3794-9283",
    cvId: unduhan("1bX10wqWE7zEC8vnu43VFUKUztnSns099"),
    cvEn: unduhan("1Ka5aGx3tJDGHvo8Tk2GnUZEoiSEnyflj"),
    portofolioId: unduhan("1Wf0yMTiv1QX_nPdoipjDgGLDw9y0aoqa"),
    portofolioEn: unduhan("1lg8mm_Ms7iycIlMWiI4xSgR-tJeNDDyJ"),
    github: "https://github.com/zyelda",
    linkedin: "https://linkedin.com/in/aditias-zulmatoriq-5174752a6",
    instagram: "https://instagram.com/zoelmatoriq",
    tiktok: "https://www.tiktok.com/@zoelmatoriq",
    facebook: "https://www.facebook.com/share/1SMWFai5U2/",
  },
  bantuan: [
    {
      id: "baru",
      tampil: true,
      kalimat: { id: "Saya belum punya website.", en: "I don't have a website yet." },
      jawaban: { id: "Kita mulai dari tujuan dan isinya. Saya rancang tampilannya, kamu beri masukan, lalu saya bangun sampai bisa dibuka siapa pun.", en: "We start with its purpose and content. I design it, you give feedback, then I build it until anyone can open it." },
      pesan: { id: "Halo Toriq, saya belum punya website dan ingin membuatnya. Ini untuk ", en: "Hi Toriq, I don't have a website yet and would like one. It is for " },
    },
    {
      id: "ponsel",
      tampil: true,
      kalimat: { id: "Website saya susah dipakai.", en: "My website is hard to use." },
      jawaban: { id: "Kirim alamatnya. Saya cari bagian yang membuat orang bingung atau berhenti, lalu rapikan susunan dan tampilannya di ponsel dan laptop.", en: "Send me the address. I find the parts that confuse people or make them leave, then tidy the layout on phone and laptop." },
      pesan: { id: "Halo Toriq, website saya susah dipakai. Alamatnya ", en: "Hi Toriq, my website is hard to use. The address is " },
    },
    {
      id: "ide",
      tampil: true,
      kalimat: { id: "Saya baru punya idenya.", en: "I only have the idea." },
      jawaban: { id: "Itu cukup untuk mulai. Idenya saya ubah menjadi rancangan yang bisa diklik, jadi bisa dicoba dulu sebelum dibangun penuh.", en: "That is enough to start. I turn it into a clickable design, so you can try it before anything is fully built." },
      pesan: { id: "Halo Toriq, saya punya ide aplikasi. Singkatnya ", en: "Hi Toriq, I have an idea for an app. In short, " },
    },
    {
      id: "magang",
      tampil: true,
      kalimat: { id: "Saya mencari anggota tim.", en: "I'm looking for a teammate." },
      jawaban: { id: "Saya terbuka untuk magang dan freelance di UI/UX atau web. Ceritakan perannya dan kapan mulainya.", en: "I'm open to internships and freelance work in UI/UX or web. Tell me about the role and when it starts." },
      pesan: { id: "Halo Toriq, kami mencari anggota tim untuk peran ", en: "Hi Toriq, we are looking for a teammate for the role of " },
    },
  ],
  karya: [
    { id: "bisindo", tampil: true, nama: "BISINDO Lens", ringkas: { id: "Latihan abjad bahasa isyarat lewat kamera, langsung di browser.", en: "Practise the Indonesian sign alphabet with a camera, right in the browser." }, gambar: "/karya/bisindo.webp", situs: "https://bisindo-lens.vercel.app", kode: "https://github.com/zyelda/BISINDO-Lens" },
    { id: "rinjani", tampil: true, nama: "Garis Rinjani", ringkas: { id: "Peta 3D Lombok dengan cuaca, gempa, dan ombak terkini.", en: "A 3D map of Lombok with current weather, earthquakes and waves." }, gambar: "/karya/rinjani.webp", situs: "https://garis-rinjani.pages.dev", kode: "https://github.com/zyelda/garis-rinjani" },
    { id: "berkas", tampil: true, nama: "Berkas", ringkas: { id: "Mengurai satu nama atau domain menjadi graf koneksi dari sumber publik.", en: "Turns one name or domain into a graph of connections from public sources." }, gambar: "/karya/berkas.webp", situs: "https://nexus-osint-lyart.vercel.app", kode: "https://github.com/zyelda/nexus-osint" },
    { id: "gis", tampil: true, nama: "GIS SPPG Mataram", ringkas: { id: "Peta sekolah dan dapur gizi di Mataram, dikerjakan bertiga. Demonya belum tersedia.", en: "A map of schools and school meal kitchens in Mataram, built by three people. No demo yet." }, gambar: "", situs: "", kode: "https://github.com/zyelda/gis-sppg-sekolah" },
  ],
  jejak: [
    { id: "kuliah", tampil: true, judul: { id: "S1 Informatika, Universitas Mataram", en: "BSc Informatics, University of Mataram" }, isi: { id: "Anggota HMIF.", en: "Member of the student association (HMIF)." }, mulai: "2023", selesai: "" },
    { id: "magang", tampil: true, judul: { id: "Magang di PT Abi Group", en: "Internship at PT Abi Group" }, isi: { id: "Website perusahaan, dari UI sampai server.", en: "Company website, from interface to server." }, mulai: "2026-01", selesai: "2026-02" },
    { id: "pkm", tampil: true, judul: { id: "Insentif nasional PKM GFT", en: "National PKM GFT grant" }, isi: { id: "Gagasan konstelasi nanosatelit pemantau atmosfer, tim tiga orang.", en: "A nanosatellite constellation idea for watching the atmosphere, team of three." }, mulai: "2026", selesai: "2026" },
  ],
  alat: (
    [
      ["TypeScript", "tampilan", "typescript", "Kode web yang salah ketiknya ketahuan sebelum tayang.", "Web code that catches typos before launch."],
      ["JavaScript", "tampilan", "javascript", "Membuat halaman bereaksi saat disentuh.", "Makes a page react when you touch it."],
      ["React", "tampilan", "react", "Menyusun halaman dari potongan yang bisa dipakai lagi.", "Builds pages from pieces I can reuse."],
      ["Next.js", "tampilan", "nextjs", "Kerangka website ini, supaya halamannya cepat terbuka.", "The framework of this website, so pages open fast."],
      ["Tailwind CSS", "tampilan", "tailwindcss", "Mengatur warna, jarak, dan ukuran.", "Sets colour, spacing and size."],
      ["Node.js", "server", "nodejs", "Menjalankan JavaScript di server.", "Runs JavaScript on the server."],
      ["Hapi.js", "server", "hapi", "Mengatur permintaan yang masuk ke server.", "Handles requests that reach the server."],
      ["PHP", "server", "php", "Bahasa server untuk website dinamis.", "A server language for dynamic websites."],
      ["Laravel", "server", "laravel", "Kerangka PHP untuk aplikasi web lengkap.", "A PHP framework for complete web apps."],
      ["Python", "server", "", "Bahasa untuk mengolah data dan AI.", "A language for data and AI."],
      ["PostgreSQL", "server", "postgresql", "Tempat data disimpan rapi.", "Where data is stored in order."],
      ["SQL", "server", "", "Bahasa untuk bertanya ke database.", "The language for asking a database."],
      ["Prisma", "server", "prisma", "Penghubung kode dengan database.", "Connects code to the database."],
      ["Supabase", "server", "supabase", "Database dan login yang siap pakai.", "A ready-made database and login."],
      ["Git", "rilis", "git", "Mencatat setiap perubahan kode.", "Records every change to the code."],
      ["Docker", "rilis", "docker", "Membungkus aplikasi supaya jalan sama di mana saja.", "Packs an app so it runs the same anywhere."],
      ["AWS EC2", "rilis", "aws-ec2", "Komputer sewaan di cloud untuk menjalankan server.", "A rented cloud computer that runs a server."],
      ["AWS S3", "rilis", "aws-s3", "Tempat menyimpan gambar dan file di cloud.", "Cloud storage for images and files."],
      ["Postman", "rilis", "postman", "Menguji API sebelum dipakai halaman.", "Tests an API before a page uses it."],
      ["Swift", "belajar", "swift", "Bahasa untuk membuat aplikasi iPhone.", "The language for building iPhone apps."],
      ["iOS", "belajar", "apple", "Sistem operasi iPhone.", "The operating system of the iPhone."],
    ] as const
  ).map(([nama, kelompok, ikon, id, en]) => ({ id: nama.toLowerCase().replace(/[^a-z0-9]+/g, "-"), tampil: true, nama, kelompok, ikon, guna: { id, en } })),
  sertifikat: [
    { id: "0LZ05J3D3X65", tampil: true, judul: "Belajar Back-End Pemula dengan JavaScript", penerbit: "Dicoding Indonesia x AWS", tanggal: "2025-11", nomor: "0LZ05J3D3X65", pdf: "/certificates/sertifikat-1.pdf", gambar: "/certificates/sertifikat-1.webp" },
    { id: "QLZ96N187Z5D", tampil: true, judul: "Belajar Dasar Pemrograman JavaScript", penerbit: "Dicoding Indonesia x AWS", tanggal: "2025-10", nomor: "QLZ96N187Z5D", pdf: "/certificates/sertifikat-3.pdf", gambar: "/certificates/sertifikat-3.webp" },
    { id: "KEXL2LQ4WZG2", tampil: true, judul: "Belajar Dasar Cloud dan Gen AI di AWS", penerbit: "Dicoding Indonesia x AWS", tanggal: "2025-09", nomor: "KEXL2LQ4WZG2", pdf: "/certificates/sertifikat-2.pdf", gambar: "/certificates/sertifikat-2.webp" },
    { id: "MRZMNRY1LPYQ", tampil: true, judul: "Belajar Dasar Pemrograman Web", penerbit: "Dicoding Indonesia", tanggal: "2025-03", nomor: "MRZMNRY1LPYQ", pdf: "/certificates/sertifikat-4.pdf", gambar: "/certificates/sertifikat-4.webp" },
  ],
  pantau: (
    [
      ["Portofolio ini", "https://zoelmatoriq.vercel.app"],
      ["BISINDO Lens", "https://bisindo-lens.vercel.app"],
      ["Garis Rinjani", "https://garis-rinjani.pages.dev"],
      ["Berkas", "https://nexus-osint-lyart.vercel.app"],
      ["Fun Remote Access", "https://fun-remote-access.vercel.app"],
      ["Tour Guide Booking", "https://php-codeigniter-tourguide-booking-system.vercel.app"],
      ["Jejak Pendaki", "https://jejak-pendaki-adventure.vercel.app"],
    ] as const
  ).map(([nama, alamat]) => ({ id: new URL(alamat).hostname.split(".")[0].slice(0, 40), tampil: true, nama, alamat })),
  pengetahuan: [],
  bagian: { bantuan: true, karya: true, pantau: true, jejak: true, alat: true, kode: true, sertifikat: true, musik: true, tanya: true },
};
