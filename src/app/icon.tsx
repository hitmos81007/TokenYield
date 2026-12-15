import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div style={{
        display: "flex",
        width: "100%",
        height: "100%",
        alignItems: "flex-end",
        justifyContent: "center",
        gap: 3,
        paddingBottom: 7,
        borderRadius: 8,
        background: "#047857",
      }}>
        {[7, 12, 17].map((height) => (
          <div key={height} style={{ width: 3, height, borderRadius: 2, background: "#FFFFFF" }} />
        ))}
      </div>
    ),
    size,
  );
}
