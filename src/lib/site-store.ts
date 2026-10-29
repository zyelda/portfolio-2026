import type { SupabaseClient } from "@supabase/supabase-js";
import {
  GALLERY_SLOTS,
  clampDescription,
  emptyGalleryItem,
  emptyGalleryRecord,
  isMediaType,
  type GalleryItem,
  type GalleryRecord,
} from "@/lib/gallery";

/*
  Skema target ada di supabase/migrations/0001_gallery_and_moderation.sql.
  Kalau migrasi itu belum dijalankan, panel admin tetap harus bisa dipakai,
  jadi data disimpan sebagai manifest JSON di bucket privat `site-data`.
  Keduanya melewati bentuk yang sama, sehingga frontend tidak tahu (dan tidak
  perlu tahu) mana yang sedang aktif.
*/

const MANIFEST_BUCKET = "site-data";
const GALLERY_MANIFEST = "gallery.json";
const MODERATION_MANIFEST = "moderation.json";

type GalleryManifest = { slots?: GalleryRecord[]; migratedToDb?: boolean };
type ModerationManifest = { hidden?: string[] };

let galleryDriver: Promise<"db" | "storage"> | null = null;

/*
  Supabase Storage menyajikan objek lewat lapisan cache HTTP. Tepat setelah
  manifest ditulis, pembacaan biasa masih bisa mengembalikan versi lama
  selama beberapa ratus milidetik. Karena setiap route Next.js memegang
  instance modulnya sendiri, cache di memori tidak menolong. Pembacaan di
  bawah memakai URL dengan penanda waktu supaya selalu mengenai versi asli.
*/
async function fetchManifestText(path: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !key) return null;

  try {
    const response = await fetch(
      `${url}/storage/v1/object/authenticated/${MANIFEST_BUCKET}/${path}?v=${Date.now()}`,
      {
        headers: { Authorization: `Bearer ${key}`, apikey: key },
        cache: "no-store",
      }
    );

    if (!response.ok) return null;
    return await response.text();
  } catch {
    return null;
  }
}

function driver(client: SupabaseClient) {
  if (!galleryDriver) {
    galleryDriver = Promise.resolve(
      client.from("gallery_slots").select("slot").limit(1)
    ).then(({ error }) => (error ? "storage" : "db"));
  }
  return galleryDriver;
}

function isMissingColumn(error: { code?: string } | null) {
  return Boolean(error && (error.code === "42703" || error.code === "PGRST204"));
}

async function readJson<T>(
  client: SupabaseClient,
  path: string,
  fallback: T
): Promise<T> {
  const text = await fetchManifestText(path);

  if (text) {
    try {
      return JSON.parse(text) as T;
    } catch {
      return fallback;
    }
  }

  const { data, error } = await client.storage
    .from(MANIFEST_BUCKET)
    .download(path);

  if (error || !data) return fallback;

  try {
    return JSON.parse(await data.text()) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(
  client: SupabaseClient,
  path: string,
  value: unknown
): Promise<boolean> {
  const body = new Blob([JSON.stringify(value, null, 2)], {
    type: "application/json",
  });

  const { error } = await client.storage
    .from(MANIFEST_BUCKET)
    .upload(path, body, {
      upsert: true,
      contentType: "application/json",
      cacheControl: "0",
    });

  return !error;
}

function publicUrl(client: SupabaseClient, path: string | null) {
  if (!path) return null;
  return client.storage.from("gallery").getPublicUrl(path).data.publicUrl;
}

/* ---------------------------------------------------------------- galeri */

export async function readGallery(client: SupabaseClient): Promise<GalleryRecord[]> {
  const mode = await driver(client);
  const records = new Map<number, GalleryRecord>(
    GALLERY_SLOTS.map((slot) => [slot, emptyGalleryRecord(slot)])
  );

  if (mode === "db") {
    const { data } = await client
      .from("gallery_slots")
      .select("slot, media_type, storage_path, poster_path, description, updated_at");

    let rows = data ?? [];

    /*
      Tabel baru dibuat oleh migrasi dalam keadaan kosong, sementara unggahan
      yang sudah ada masih tersimpan di manifest Storage. Tanpa langkah ini,
      menjalankan SQL justru mengosongkan galeri yang sebelumnya tampil.
      Salin sekali, lalu tandai manifest supaya slot yang sengaja dikosongkan
      nanti tidak dihidupkan lagi.
    */
    if (!rows.length) {
      const manifest = await readJson<GalleryManifest>(
        client,
        GALLERY_MANIFEST,
        { slots: [] }
      );
      const pending = (manifest.slots ?? []).filter(
        (row) => isMediaType(row.mediaType) && row.mediaPath
      );

      if (!manifest.migratedToDb && pending.length) {
        const { error } = await client.from("gallery_slots").upsert(
          pending.map((row) => ({
            slot: row.slot,
            media_type: row.mediaType,
            storage_path: row.mediaPath,
            poster_path: row.posterPath,
            description: clampDescription(row.description),
            updated_at: row.updatedAt ?? new Date().toISOString(),
          }))
        );

        if (!error) {
          await writeJson(client, GALLERY_MANIFEST, {
            slots: manifest.slots ?? [],
            migratedToDb: true,
          });

          const { data: copied } = await client
            .from("gallery_slots")
            .select("slot, media_type, storage_path, poster_path, description, updated_at");
          rows = copied ?? [];
        }
      }
    }

    for (const row of rows) {
      const slot = Number(row.slot);
      const record = records.get(slot);
      if (!record) continue;

      record.mediaType = isMediaType(row.media_type) ? row.media_type : null;
      record.mediaPath = row.storage_path ?? null;
      record.posterPath = row.poster_path ?? null;
      record.description = clampDescription(String(row.description ?? ""));
      record.updatedAt = row.updated_at ?? null;
    }

    return [...records.values()];
  }

  const manifest = await readJson<GalleryManifest>(client, GALLERY_MANIFEST, {
    slots: [],
  });

  for (const row of manifest.slots ?? []) {
    const slot = Number(row.slot);
    const record = records.get(slot);
    if (!record) continue;

    record.mediaType = isMediaType(row.mediaType) ? row.mediaType : null;
    record.mediaPath = row.mediaPath ?? null;
    record.posterPath = row.posterPath ?? null;
    record.description = clampDescription(String(row.description ?? ""));
    record.updatedAt = row.updatedAt ?? null;
  }

  return [...records.values()];
}

export async function readGalleryItems(
  client: SupabaseClient
): Promise<GalleryItem[]> {
  const records = await readGallery(client);

  return records.map((record) => ({
    ...emptyGalleryItem(record.slot),
    mediaType: record.mediaType,
    mediaUrl: publicUrl(client, record.mediaPath),
    posterUrl: publicUrl(client, record.posterPath),
    description: record.description,
    updatedAt: record.updatedAt,
  }));
}

export async function writeGalleryRecord(
  client: SupabaseClient,
  record: GalleryRecord
): Promise<boolean> {
  const mode = await driver(client);
  const stamped: GalleryRecord = {
    ...record,
    description: clampDescription(record.description),
    updatedAt: new Date().toISOString(),
  };

  if (mode === "db") {
    const { error } = await client.from("gallery_slots").upsert({
      slot: stamped.slot,
      media_type: stamped.mediaType,
      storage_path: stamped.mediaPath,
      poster_path: stamped.posterPath,
      description: stamped.description,
      updated_at: stamped.updatedAt,
    });

    if (error) return false;
  } else {
    const manifest = await readJson<GalleryManifest>(client, GALLERY_MANIFEST, {
      slots: [],
    });
    const slots = (manifest.slots ?? []).filter(
      (row) => Number(row.slot) !== stamped.slot
    );
    slots.push(stamped);

    if (!(await writeJson(client, GALLERY_MANIFEST, { slots }))) return false;
  }

  return true;
}

export async function clearGalleryRecord(
  client: SupabaseClient,
  slot: number
): Promise<boolean> {
  const mode = await driver(client);

  if (mode === "db") {
    const { error } = await client
      .from("gallery_slots")
      .delete()
      .eq("slot", slot);
    if (error) return false;
  } else {
    const manifest = await readJson<GalleryManifest>(client, GALLERY_MANIFEST, {
      slots: [],
    });
    const slots = (manifest.slots ?? []).filter((row) => Number(row.slot) !== slot);

    if (!(await writeJson(client, GALLERY_MANIFEST, { slots }))) return false;
  }

  return true;
}

/* ------------------------------------------------------------- moderasi */

export async function readHiddenIds(client: SupabaseClient): Promise<Set<string>> {
  const { data, error } = await client
    .from("anonymous_messages")
    .select("id")
    .eq("is_hidden", true);

  if (!error && data) {
    return new Set(data.map((row) => String(row.id)));
  }

  const manifest = await readJson<ModerationManifest>(
    client,
    MODERATION_MANIFEST,
    { hidden: [] }
  );

  return new Set((manifest.hidden ?? []).map(String));
}

async function noteExists(client: SupabaseClient, id: string) {
  const { data, error } = await client
    .from("anonymous_messages")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  return !error && Boolean(data?.id);
}

async function writeHiddenManifest(
  client: SupabaseClient,
  id: string,
  hidden: boolean
) {
  const manifest = await readJson<ModerationManifest>(
    client,
    MODERATION_MANIFEST,
    { hidden: [] }
  );

  const next = new Set((manifest.hidden ?? []).map(String));
  if (hidden) next.add(id);
  else next.delete(id);

  return writeJson(client, MODERATION_MANIFEST, { hidden: [...next] });
}

export async function setNoteHidden(
  client: SupabaseClient,
  id: string,
  hidden: boolean
): Promise<boolean> {
  const { data, error } = await client
    .from("anonymous_messages")
    .update({ is_hidden: hidden })
    .eq("id", id)
    .select("id, is_hidden")
    .single();

  if (!error && data && Boolean(data.is_hidden) === hidden) return true;

  /*
    Kolom is_hidden belum ada: simpan keputusan moderasi di manifest. Baris
    harus tetap ada di tabel, kalau tidak status "berhasil" akan menipu.
  */
  if (isMissingColumn(error) || error?.code === "PGRST116") {
    if (!(await noteExists(client, id))) return false;
    return writeHiddenManifest(client, id, hidden);
  }

  return false;
}

export async function deleteNote(
  client: SupabaseClient,
  id: string
): Promise<boolean> {
  const { data, error } = await client
    .from("anonymous_messages")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) return false;
  if (!data?.length) return false;

  /* Id yang sudah tidak ada tidak perlu menumpuk di manifest. */
  const manifest = await readJson<ModerationManifest>(
    client,
    MODERATION_MANIFEST,
    { hidden: [] }
  );

  if ((manifest.hidden ?? []).map(String).includes(id)) {
    await writeHiddenManifest(client, id, false);
  }

  return true;
}
