import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/* Cadangan PNG untuk peramban yang belum membaca favicon SVG. Hanya huruf T, bukan logo. */
export default function Icon() {
  return new ImageResponse(
    (
      <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
        <rect width="32" height="32" rx="6" fill="#17191c" />
        <path d="M8 8h16v4.4h-5.6V25h-4.8V12.4H8z" fill="#9bd8ff" />
      </svg>
    ),
    { ...size }
  );
}
