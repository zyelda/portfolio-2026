import { unstable_cache } from "next/cache";

/*
  Semua data GitHub lewat satu pintu. Token milik pemilik akun, jadi GitHub
  juga mengembalikan repo privat; setiap fungsi di sini membuangnya sebelum
  datanya dipakai.
*/

export const PEMILIK = "zyelda";

export type Repo = {
  nama: string;
  url: string;
  situs: string | null;
  bahasa: { nama: string; persen: number }[];
  commit: number;
  dibuat: string;
  diperbarui: string;
  readme: string;
};
export type Detail = Omit<Repo, "readme"> & {
  minggu: { mulai: string; jumlah: number }[];
  terakhir: { pesan: string; tanggal: string; url: string }[];
};
export type Hari = { tanggal: string; jumlah: number };
export type IsiHari = { repo: { nama: string; url: string; jumlah: number; commit: { pesan: string; url: string }[] }[]; repoBaru: { nama: string; url: string }[]; privat: number };

async function graphql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const json = await response.json().catch(() => null);
  if (!response.ok || !json?.data || json.errors) throw new Error(`GitHub ${response.status}: ${json?.errors?.[0]?.message ?? "gagal"}`);
  return json.data as T;
}

type Bahasa = { totalSize: number; edges: { size: number; node: { name: string } }[] };
const persenBahasa = (b: Bahasa | null) => (b?.edges ?? []).map((e) => ({ nama: e.node.name, persen: Math.round((e.size / Math.max(1, b!.totalSize)) * 1000) / 10 }));

/* Baris berisi nomor mahasiswa memuat nama orang lain, jadi tidak ikut dibaca. */
const bersihReadme = (teks: string) =>
  teks
    .split("\n")
    .filter((b) => !/\b[A-Z]\d[A-Z]\d{8,}\b/i.test(b) && !/^\s*(!\[|<|\|?\s*:?-{3,})/.test(b))
    .join(" ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#*_`>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 600);

const MEDAN = `name url homepageUrl isPrivate isFork createdAt pushedAt
  languages(first: 6, orderBy: { field: SIZE, direction: DESC }) { totalSize edges { size node { name } } }`;

export const semuaRepo = unstable_cache(
  async (): Promise<Repo[]> => {
    type Simpul = { name: string; url: string; homepageUrl: string | null; isPrivate: boolean; createdAt: string; pushedAt: string; languages: Bahasa; readme: { text?: string } | null; defaultBranchRef: { target: { history: { totalCount: number } } } | null };
    const data = await graphql<{ user: { repositories: { nodes: Simpul[] } } }>(
      `query ($login: String!) { user(login: $login) { repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, orderBy: { field: PUSHED_AT, direction: DESC }) {
        nodes { ${MEDAN} readme: object(expression: "HEAD:README.md") { ... on Blob { text } } defaultBranchRef { target { ... on Commit { history { totalCount } } } } }
      } } }`,
      { login: PEMILIK }
    );
    return data.user.repositories.nodes
      .filter((r) => !r.isPrivate)
      .map((r) => ({
        nama: r.name,
        url: r.url,
        situs: r.homepageUrl || null,
        bahasa: persenBahasa(r.languages),
        commit: r.defaultBranchRef?.target.history.totalCount ?? 0,
        dibuat: r.createdAt,
        diperbarui: r.pushedAt,
        readme: bersihReadme(r.readme?.text ?? ""),
      }));
  },
  ["github-semua-repo-2"],
  { revalidate: 3600 }
);

const awalMinggu = (iso: string) => {
  const d = new Date(iso);
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  return d.toISOString().slice(0, 10);
};

export const detailRepo = unstable_cache(
  async (nama: string): Promise<Detail | null> => {
    const repo = (await semuaRepo()).find((r) => r.nama.toLowerCase() === nama.toLowerCase());
    if (!repo) return null;
    type Commit = { messageHeadline: string; committedDate: string; url: string };
    const data = await graphql<{ repository: { defaultBranchRef: { target: { history: { nodes: Commit[] } } } | null } }>(
      `query ($login: String!, $nama: String!) { repository(owner: $login, name: $nama) { defaultBranchRef { target { ... on Commit { history(first: 100) { nodes { messageHeadline committedDate url } } } } } } }`,
      { login: PEMILIK, nama: repo.nama }
    );
    const commit = data.repository.defaultBranchRef?.target.history.nodes ?? [];
    const hitung = new Map<string, number>();
    for (const c of commit) hitung.set(awalMinggu(c.committedDate), (hitung.get(awalMinggu(c.committedDate)) ?? 0) + 1);
    const minggu: Detail["minggu"] = [];
    if (commit.length) {
      const jalan = new Date(awalMinggu(commit.at(-1)!.committedDate));
      const akhir = awalMinggu(commit[0].committedDate);
      for (let i = 0; i < 160; i++) {
        const mulai = jalan.toISOString().slice(0, 10);
        if (mulai > akhir) break;
        minggu.push({ mulai, jumlah: hitung.get(mulai) ?? 0 });
        jalan.setUTCDate(jalan.getUTCDate() + 7);
      }
    }
    return {
      nama: repo.nama,
      url: repo.url,
      situs: repo.situs,
      bahasa: repo.bahasa,
      commit: repo.commit,
      dibuat: repo.dibuat,
      diperbarui: repo.diperbarui,
      minggu,
      terakhir: commit.slice(0, 5).map((c) => ({ pesan: c.messageHeadline, tanggal: c.committedDate, url: c.url })),
    };
  },
  ["github-detail-repo"],
  { revalidate: 1800 }
);

/* Kalender kontribusi tiap tahun sejak akun dibuat, dipakai peta setahun dan jalan di bagian Jejak. */
export const kontribusi = unstable_cache(
  async (): Promise<Hari[]> => {
    const kini = new Date();
    const tahun = Array.from({ length: Math.min(8, kini.getUTCFullYear() - 2022) }, (_, i) => 2023 + i);
    type Kalender = { contributionCalendar: { weeks: { contributionDays: { date: string; contributionCount: number }[] }[] } };
    const data = await graphql<{ user: Record<string, Kalender> }>(
      `query ($login: String!) { user(login: $login) { ${tahun
        .map((t) => `t${t}: contributionsCollection(from: "${t}-01-01T00:00:00Z", to: "${t}-12-31T23:59:59Z") { contributionCalendar { weeks { contributionDays { date contributionCount } } } }`)
        .join(" ")} } }`,
      { login: PEMILIK }
    );
    const batas = new Date(kini.getTime() + 8 * 3600_000).toISOString().slice(0, 10);
    const semua = new Map<string, number>();
    for (const t of tahun) for (const m of data.user[`t${t}`].contributionCalendar.weeks) for (const h of m.contributionDays) if (h.date <= batas) semua.set(h.date, h.contributionCount);
    return [...semua].sort(([a], [b]) => (a < b ? -1 : 1)).map(([tanggal, jumlah]) => ({ tanggal, jumlah }));
  },
  ["github-kontribusi"],
  { revalidate: 1800 }
);

export const isiHari = unstable_cache(
  async (tanggal: string): Promise<IsiHari> => {
    const kemarin = new Date(new Date(`${tanggal}T00:00:00Z`).getTime() - 8 * 3600_000).toISOString();
    const besok = new Date(new Date(`${tanggal}T00:00:00Z`).getTime() + 28 * 3600_000).toISOString();
    type Baris = { contributions: { totalCount: number }; repository: { name: string; url: string; isPrivate: boolean; defaultBranchRef: { target: { history: { nodes: { messageHeadline: string; url: string }[] } } } | null } };
    const data = await graphql<{
      user: { contributionsCollection: { commitContributionsByRepository: Baris[]; repositoryContributions: { nodes: { repository: { name: string; url: string; isPrivate: boolean } }[] } } };
    }>(
      `query ($login: String!, $dari: DateTime!, $ke: DateTime!, $sejak: GitTimestamp!, $sampai: GitTimestamp!) { user(login: $login) { contributionsCollection(from: $dari, to: $ke) {
        commitContributionsByRepository(maxRepositories: 20) { contributions { totalCount } repository { name url isPrivate defaultBranchRef { target { ... on Commit { history(first: 6, since: $sejak, until: $sampai) { nodes { messageHeadline url } } } } } } }
        repositoryContributions(first: 20) { nodes { repository { name url isPrivate } } }
      } } }`,
      { login: PEMILIK, dari: `${tanggal}T00:00:00Z`, ke: `${tanggal}T23:59:59Z`, sejak: kemarin, sampai: besok }
    );
    const c = data.user.contributionsCollection;
    const publik = c.commitContributionsByRepository.filter((b) => !b.repository.isPrivate);
    return {
      repo: publik.map((b) => ({
        nama: b.repository.name,
        url: b.repository.url,
        jumlah: b.contributions.totalCount,
        commit: (b.repository.defaultBranchRef?.target.history.nodes ?? []).map((n) => ({ pesan: n.messageHeadline, url: n.url })),
      })),
      repoBaru: c.repositoryContributions.nodes.filter((n) => !n.repository.isPrivate).map((n) => ({ nama: n.repository.name, url: n.repository.url })),
      privat: c.commitContributionsByRepository.length - publik.length,
    };
  },
  ["github-isi-hari"],
  { revalidate: 3600 }
);

const KODE = /\.(tsx?|jsx?|mjs|cjs|py|php|kt|java|swift|css|html|vue|prisma|sql|toml|gradle|kts|ipynb|md)$/i;
const BUKAN_KODE = /(^|\/)(node_modules|vendor|dist|build|public|assets|system|\.next|\.git|\.claude|\.idea|gradle|migrations|__pycache__)\/|\.min\.|package-lock|(^|\/)\.env/i;

export const daftarBerkas = unstable_cache(
  async (nama: string): Promise<{ sha: string; berkas: string[] }> => {
    const response = await fetch(`https://api.github.com/repos/${PEMILIK}/${encodeURIComponent(nama)}/git/trees/HEAD?recursive=1`, {
      headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json" },
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) throw new Error(`GitHub tree ${response.status}`);
    const json = (await response.json()) as { sha: string; tree: { path: string; type: string; size?: number }[] };
    return {
      sha: json.sha,
      berkas: json.tree.filter((t) => t.type === "blob" && KODE.test(t.path) && !BUKAN_KODE.test(t.path) && (t.size ?? 0) < 200_000).map((t) => t.path),
    };
  },
  ["github-berkas"],
  { revalidate: 3600 }
);

export async function isiBerkas(nama: string, path: string): Promise<string> {
  const response = await fetch(`https://raw.githubusercontent.com/${PEMILIK}/${encodeURIComponent(nama)}/HEAD/${path.split("/").map(encodeURIComponent).join("/")}`, {
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`GitHub raw ${response.status}`);
  return response.text();
}
