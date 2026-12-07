import { ImageResponse } from "next/og";
import { bubblePath, checkPath } from "./brand-mark";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #7477FF 0%, #4338CA 100%)",
        }}
      >
        <svg width="180" height="180" viewBox="0 0 64 64">
          <path d={bubblePath} fill="#fff" />
          <path d={checkPath} fill="none" stroke="#4F46E5" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    ),
    size,
  );
}
