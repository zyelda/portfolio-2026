import { ImageResponse } from "next/og";
import { bacaIsiHalaman } from "@/lib/server/isi";

/* Kartu pratinjau tautan: kalimat pembuka yang sama dengan layar pertama, di atas arus titik. */
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Kalimat pembuka portofolio Toriq";
export const revalidate = 3600;

const titik = Array.from({ length: 22 }, (_, g) =>
  Array.from({ length: 44 }, (_, i) => {
    const x = i * 28 + (g % 3) * 9;
    return { x, y: g * 34 - 40 + 46 * Math.sin(x * 0.006 + g * 0.24) + 18 * Math.sin(x * 0.014 - g * 0.5), a: 0.1 + 0.5 * (0.5 + 0.5 * Math.sin(x * 0.012 - g * 0.7)) ** 2 };
  })
).flat();

export default async function OpengraphImage() {
  const { sapa, kalimat } = (await bacaIsiHalaman()).profil;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 72, background: "#17191c", position: "relative" }}>
        <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", top: 0, left: 0 }}>
          {titik.map((t, i) => (
            <circle key={i} cx={t.x} cy={t.y} r="1.8" fill={i % 13 ? "#f2f4f5" : "#9bd8ff"} opacity={t.a} />
          ))}
        </svg>
        <div style={{ display: "flex", fontSize: 104, letterSpacing: -5, lineHeight: 1, color: "#f2f4f5" }}>{sapa.id}</div>
        <div style={{ display: "flex", fontSize: 104, letterSpacing: -5, lineHeight: 1, color: "#9aa3ab", marginTop: 12 }}>{kalimat.id}</div>
      </div>
    ),
    { ...size }
  );
}
