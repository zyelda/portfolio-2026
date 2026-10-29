import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = {
  width: 32,
  height: 32,
};
export const contentType = "image/png";

/*
  Favicon mengulang motif halaman: matahari halftone di atas horizon.
  Bentuknya sengaja kasar dan tanpa sudut bulat supaya terbaca sebagai
  potongan kertas cetak, bukan ikon aplikasi.
*/
export default function Icon() {
  return new ImageResponse(
    (
      <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="dots" width="4" height="4" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.05" fill="#F4ECDC" />
          </pattern>
          <clipPath id="sun">
            <circle cx="16" cy="13" r="8.4" />
          </clipPath>
        </defs>

        <rect width="32" height="32" fill="#F4ECDC" />
        <circle cx="16" cy="13" r="8.4" fill="#E9813A" />
        <rect
          x="7.6"
          y="4.6"
          width="16.8"
          height="16.8"
          fill="url(#dots)"
          clipPath="url(#sun)"
          opacity="0.75"
        />
        <circle
          cx="16"
          cy="13"
          r="8.4"
          fill="none"
          stroke="#17324D"
          strokeWidth="1"
          opacity="0.45"
        />

        <path
          d="M0 23.2 L7.4 16.6 L14.2 23.2 Z"
          fill="#2F5D46"
          opacity="0.85"
        />
        <path
          d="M13.4 23.2 L21.8 14.4 L30.6 23.2 Z"
          fill="#17324D"
          opacity="0.9"
        />
        <rect x="0" y="22.6" width="32" height="1.6" fill="#17324D" />
        <rect x="0" y="24.2" width="32" height="7.8" fill="#F4ECDC" />
        <rect
          x="0.6"
          y="0.6"
          width="30.8"
          height="30.8"
          fill="none"
          stroke="#17324D"
          strokeWidth="1.2"
        />
      </svg>
    ),
    {
      ...size,
    }
  );
}
