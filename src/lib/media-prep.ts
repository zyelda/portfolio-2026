import {
  IMAGE_MAX_EDGE,
  IMAGE_TARGET_BYTES,
  MAX_VIDEO_BYTES,
  MAX_VIDEO_SECONDS,
} from "@/lib/gallery";

/*
  Berkas dikecilkan di peramban sebelum menyentuh jaringan. Server tetap
  memeriksa ukuran dan tipe sebagai pagar terakhir, tetapi berkas 4 MB tidak
  perlu diunggah hanya untuk ditolak atau diperkecil di sana.
*/

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file);
    } catch {
      /* jatuh ke jalur <img> di bawah */
    }
  }

  const url = URL.createObjectURL(file);

  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function drawToCanvas(source: ImageBitmap | HTMLImageElement) {
  const width = source.width;
  const height = source.height;
  const scale = Math.min(1, IMAGE_MAX_EDGE / Math.max(width, height));

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Kanvas tidak tersedia di peramban ini.");

  context.drawImage(source as CanvasImageSource, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function toWebp(canvas: HTMLCanvasElement) {
  const qualities = [0.82, 0.74, 0.66, 0.58];
  let smallest: Blob | null = null;

  for (const quality of qualities) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality)
    );

    if (!blob) continue;
    if (!smallest || blob.size < smallest.size) smallest = blob;
    if (blob.size <= IMAGE_TARGET_BYTES) break;
  }

  if (!smallest) throw new Error("Gambar gagal dikompresi.");
  return smallest;
}

export async function prepareImage(file: File) {
  const source = await decode(file);

  try {
    const canvas = drawToCanvas(source);
    const blob = await toWebp(canvas);

    if (blob.size > 5 * 1024 * 1024) {
      throw new Error("Gambar masih terlalu besar setelah dikompresi.");
    }

    const name = `${file.name.replace(/\.[^.]+$/, "") || "galeri"}.webp`;
    return new File([blob], name, { type: "image/webp" });
  } finally {
    if (source instanceof ImageBitmap) source.close();
  }
}

export async function prepareVideo(file: File) {
  if (file.size > MAX_VIDEO_BYTES) {
    throw new Error(
      `Video ${(file.size / 1024 / 1024).toFixed(1)} MB. Batasnya 12 MB, kompres dulu.`
    );
  }

  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.preload = "metadata";
  video.muted = true;
  video.playsInline = true;
  video.src = url;

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(
        () => reject(new Error("Video tidak merespons. Coba berkas lain.")),
        12000
      );

      video.onloadedmetadata = () => {
        window.clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(timer);
        reject(new Error("Video tidak bisa dibaca peramban."));
      };
    });

    if (!Number.isFinite(video.duration) || video.duration > MAX_VIDEO_SECONDS) {
      throw new Error(`Durasi video maksimal ${MAX_VIDEO_SECONDS} detik.`);
    }

    const poster = await capturePoster(video).catch(() => undefined);
    return { poster, duration: video.duration };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* Poster diambil dari detik pertama supaya bingkai polaroid tidak kosong. */
async function capturePoster(video: HTMLVideoElement) {
  const target = Math.min(1, Math.max(0.1, video.duration / 3));

  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("Poster timeout")), 6000);

    video.onseeked = () => {
      window.clearTimeout(timer);
      resolve();
    };

    try {
      video.currentTime = target;
    } catch (error) {
      window.clearTimeout(timer);
      reject(error);
    }
  });

  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth || 720;
  canvas.height = video.videoHeight || 900;

  const context = canvas.getContext("2d");
  if (!context) return undefined;

  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  const blob = await toWebp(canvas);

  return new File([blob], "poster.webp", { type: "image/webp" });
}
