import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/*
  Cadangan PNG untuk peramban yang belum membaca favicon SVG. Gambarnya sama
  dengan icon1.svg: pohon krayon dengan satu apel. Tepi diberi lingkaran
  putih tipis supaya tetap terbaca di tab berlatar gelap.
*/
export default function Icon() {
  return new ImageResponse(
    (
      <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
        <circle cx="16" cy="16" r="15.6" fill="#fffdf8" />
        <path
          d="M13.2 30.5 C13.9 26.5 14 23.5 14.3 19.5 L17.7 19.5 C18 23.5 18.1 26.5 18.8 30.5 Z"
          fill="#a45f33"
          stroke="#2b2724"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M5.2 16 A4.6 4.6 0 0 1 8.4 7.6 A6.2 6.2 0 0 1 18.4 4.2 A5.4 5.4 0 0 1 26.8 9.6 A4.8 4.8 0 0 1 26.4 19 A4.8 4.8 0 0 1 18.2 21.6 A4.6 4.6 0 0 1 10 21.4 A4.2 4.2 0 0 1 5.2 16 Z"
          fill="#3f9e4c"
          stroke="#2b2724"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M9.4 11.6 A3.4 3.4 0 0 1 13.4 7.6 A3.6 3.6 0 0 1 17.8 8.4" fill="none" stroke="#93c83e" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="21.4" cy="14.6" r="3.3" fill="#e2342f" stroke="#2b2724" strokeWidth="1.4" />
      </svg>
    ),
    { ...size }
  );
}
