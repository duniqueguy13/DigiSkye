import { ImageResponse } from "next/og";

export const alt = "DigiSkye — Connect without limits.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background:
            "radial-gradient(circle at 15% 10%, #4c1d95 0%, transparent 42%), #07050d",
          color: "white",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 18,
              border: "2px solid #c4b5fd",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 28,
              color: "#e9d5ff",
            }}
          >
            D
          </div>
          <div style={{ fontSize: 36, letterSpacing: -1 }}>DigiSkye</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 72, lineHeight: 1.05, letterSpacing: -2 }}>
            Connect without limits.
          </div>
          <div style={{ fontSize: 28, color: "#d8c9f0", maxWidth: 860 }}>
            A cryptographic Digiprint. You decide who can reach you, and how.
          </div>
        </div>
        <div style={{ fontSize: 22, color: "#c4b5fd" }}>
          Permission-based identity · Working MVP
        </div>
      </div>
    ),
    size,
  );
}
