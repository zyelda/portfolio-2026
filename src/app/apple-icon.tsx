import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/* Ikon layar utama iOS: pohon yang sama di atas kertas putih, dengan ruang tepi untuk sudut membulat. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: 180, height: 180, display: "flex", alignItems: "center", justifyContent: "center", background: "#fffdf8" }}>
        <svg width="132" height="132" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M13.2 30.5 C13.9 26.5 14 23.5 14.3 19.5 L17.7 19.5 C18 23.5 18.1 26.5 18.8 30.5 Z"
            fill="#a45f33"
            stroke="#2b2724"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M5.2 16 A4.6 4.6 0 0 1 8.4 7.6 A6.2 6.2 0 0 1 18.4 4.2 A5.4 5.4 0 0 1 26.8 9.6 A4.8 4.8 0 0 1 26.4 19 A4.8 4.8 0 0 1 18.2 21.6 A4.6 4.6 0 0 1 10 21.4 A4.2 4.2 0 0 1 5.2 16 Z"
            fill="#3f9e4c"
            stroke="#2b2724"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path d="M9.4 11.6 A3.4 3.4 0 0 1 13.4 7.6 A3.6 3.6 0 0 1 17.8 8.4" fill="none" stroke="#93c83e" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="21.4" cy="14.6" r="3.3" fill="#e2342f" stroke="#2b2724" strokeWidth="1.1" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
