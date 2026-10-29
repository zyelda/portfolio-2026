/*
  Pembatas laju sederhana per instance. Cukup untuk portofolio satu proses,
  tetapi bukan proteksi terdistribusi: beberapa instance serverless punya
  penghitung masing-masing. Batas ini memperlambat penyalahgunaan, bukan
  menggantikan WAF.
*/

const MAX_KEYS = 5000;
const buckets = new Map<string, Map<string, number[]>>();

export function clientKey(req: Request) {
  const forwarded = req.headers.get("x-vercel-forwarded-for");
  const real = req.headers.get("x-real-ip");
  const chain = req.headers.get("x-forwarded-for");

  const raw =
    forwarded || real || chain?.split(",")[0] || "unknown";

  return raw.trim().slice(0, 64) || "unknown";
}

function prune(entries: Map<string, number[]>, now: number, windowMs: number) {
  for (const [key, times] of entries) {
    const fresh = times.filter((time) => now - time < windowMs);
    if (fresh.length) entries.set(key, fresh);
    else entries.delete(key);
  }
}

export type LimitResult =
  | { ok: true }
  | { ok: false; retryAfter: number };

export function rateLimit(
  scope: string,
  req: Request,
  limit: number,
  windowMs: number
): LimitResult {
  const now = Date.now();
  const key = clientKey(req);

  let bucket = buckets.get(scope);
  if (!bucket) {
    bucket = new Map();
    buckets.set(scope, bucket);
  }

  const history = (bucket.get(key) ?? []).filter(
    (time) => now - time < windowMs
  );

  if (history.length >= limit) {
    const oldest = history[0] ?? now;
    return {
      ok: false,
      retryAfter: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)),
    };
  }

  history.push(now);
  bucket.set(key, history);

  if (bucket.size > MAX_KEYS) {
    prune(bucket, now, windowMs);
    if (bucket.size > MAX_KEYS) {
      bucket.clear();
    }
  }

  return { ok: true };
}
