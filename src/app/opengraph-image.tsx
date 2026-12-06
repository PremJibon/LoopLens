import { ImageResponse } from "next/og";

export const alt = "LoopLens — Find Out Where Your AI Agent Went Wrong";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

const capabilities = [
  "Execution Timeline",
  "Loop Detection",
  "Tool Call Inspector",
  "Step-by-Step Replay",
];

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
          backgroundColor: "#0F172A",
          color: "#F8FAFC",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
            }}
          >
            <div
              style={{
                width: "52px",
                height: "52px",
                borderRadius: "12px",
                backgroundColor: "#1B2336",
                border: "1px solid #475569",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg
                width="30"
                height="30"
                viewBox="0 0 32 32"
                fill="none"
              >
                <circle
                  cx="14"
                  cy="14"
                  r="6.5"
                  stroke="#22C55E"
                  strokeWidth="2.4"
                />
                <path
                  d="M11.5 14a2.5 2.5 0 0 1 4.27-1.77"
                  stroke="#F8FAFC"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
                <path
                  d="M19 19l5.5 5.5"
                  stroke="#22C55E"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <span
              style={{
                fontSize: "28px",
                fontWeight: 700,
                letterSpacing: "-0.02em",
                color: "#F8FAFC",
              }}
            >
              LoopLens
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "8px 16px",
              borderRadius: "9999px",
              backgroundColor: "#1B2336",
              border: "1px solid #22C55E",
              color: "#22C55E",
              fontSize: "16px",
              fontWeight: 600,
              letterSpacing: "0.04em",
            }}
          >
            LOCAL-FIRST AGENT FORENSICS
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            maxWidth: "980px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "64px",
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
              color: "#F8FAFC",
            }}
          >
            Find out where your AI agent went wrong.
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "26px",
              lineHeight: 1.4,
              color: "#94A3B8",
            }}
          >
            Inspect recorded JSON &amp; JSONL execution traces, detect tool-call
            loops with evidence, and export diagnostic reports — 100% in your
            browser.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            flexWrap: "wrap",
          }}
        >
          {capabilities.map((label) => (
            <div
              key={label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 18px",
                borderRadius: "8px",
                backgroundColor: "#1B2336",
                border: "1px solid #475569",
                fontSize: "18px",
                fontWeight: 500,
                color: "#F8FAFC",
              }}
            >
              <div
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "9999px",
                  backgroundColor: "#22C55E",
                  display: "flex",
                }}
              />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
