import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <svg width="180" height="180" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
        <rect width="32" height="32" fill="#17191c" />
        <path d="M8 8h16v4.4h-5.6V25h-4.8V12.4H8z" fill="#9bd8ff" />
      </svg>
    ),
    { ...size }
  );
}
