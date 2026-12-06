import { ImageResponse } from "next/og";

export const alt = "LoopLens — Find Out Where Your AI Agent Went Wrong";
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
          backgroundColor: "#FFFDF7",
          color: "#000000",
          padding: "56px 64px",
          border: "10px solid #000000",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#FFDE00",
              border: "4px solid #000000",
              boxShadow: "6px 6px 0px #000000",
              padding: "10px 22px",
              fontSize: "26px",
              fontWeight: 900,
              letterSpacing: "-0.02em",
            }}
          >
            LOOPLENS
          </div>
          <div
            style={{
              display: "flex",
              backgroundColor: "#A3E635",
              border: "4px solid #000000",
              boxShadow: "4px 4px 0px #000000",
              padding: "8px 16px",
              fontSize: "20px",
              fontWeight: 800,
            }}
          >
            LOCAL-FIRST FORENSICS
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 900,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            Find out where your AI agent went wrong.
          </div>
          <div
            style={{
              fontSize: "26px",
              fontWeight: 600,
              color: "#3F3F46",
            }}
          >
            Inspect JSON/JSONL traces · Detect tool loops · Analyze failures · Replay &amp; export reports
          </div>
        </div>

        <div style={{ display: "flex", gap: "16px", fontSize: "20px", fontWeight: 800 }}>
          <div
            style={{
              display: "flex",
              backgroundColor: "#FFFFFF",
              border: "3px solid #000000",
              boxShadow: "4px 4px 0px #000000",
              padding: "8px 16px",
            }}
          >
            Timeline &amp; Inspector
          </div>
          <div
            style={{
              display: "flex",
              backgroundColor: "#22D3EE",
              border: "3px solid #000000",
              boxShadow: "4px 4px 0px #000000",
              padding: "8px 16px",
            }}
          >
            Loop Detection
          </div>
          <div
            style={{
              display: "flex",
              backgroundColor: "#FF5C5C",
              border: "3px solid #000000",
              boxShadow: "4px 4px 0px #000000",
              padding: "8px 16px",
            }}
          >
            Failure Analysis
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
