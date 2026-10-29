import { ImageResponse } from "next/og";

/*
  Kartu pratinjau 1200x630. Warnanya hanya memakai palet kertas, tinta, tanah
  liat, dan pinus yang sudah dipakai halaman, jadi tautan yang dibagikan tetap
  terasa sebagai bagian dari portofolio, bukan gambar template terpisah.
*/
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt =
  "Kartu portofolio Aditias Zulmatoriq dengan tulisan coding = slow living di atas kertas krem.";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          overflow: "hidden",
          background: "#f4ecdc",
          fontFamily: "Georgia, serif",
        }}
      >
        {/* Panel tinta di kanan: bidang kolase tempat stempel dan kartu miring. */}
        <div
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            width: 392,
            height: 630,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 34,
            background: "#17324d",
          }}
        >
          <div
            style={{
              width: 196,
              height: 196,
              display: "flex",
              borderRadius: 999,
              background: "#e9813a",
            }}
          />

          <div
            style={{
              width: 268,
              height: 168,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              background: "#fbf4e6",
              border: "3px solid #17324d",
              transform: "rotate(-4deg)",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: 20,
                letterSpacing: 6,
                color: "#b6422e",
                textTransform: "uppercase",
              }}
            >
              Portofolio
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 64,
                lineHeight: 1,
                fontWeight: 700,
                color: "#17324d",
              }}
            >
              2026
            </div>
          </div>

          <div
            style={{
              display: "flex",
              fontSize: 17,
              letterSpacing: 3,
              color: "#f4ecdc",
            }}
          >
            MATARAM, INDONESIA
          </div>
        </div>

        {/* Sisi kiri: judul, garis aksen, lalu identitas. */}
        <div
          style={{
            width: 808,
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "64px 56px 60px 64px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              fontSize: 18,
              letterSpacing: 5,
              color: "#3a5068",
              textTransform: "uppercase",
            }}
          >
            <div
              style={{
                width: 12,
                height: 12,
                display: "flex",
                background: "#b6422e",
              }}
            />
            Aditias Zulmatoriq
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                fontSize: 96,
                lineHeight: 0.96,
                letterSpacing: "-0.035em",
                color: "#17324d",
              }}
            >
              coding =
            </div>

            <div
              style={{
                display: "flex",
                position: "relative",
                marginTop: 14,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  bottom: 12,
                  width: 480,
                  height: 30,
                  display: "flex",
                  background: "#e9813a",
                }}
              />
              <div
                style={{
                  display: "flex",
                  position: "relative",
                  fontSize: 96,
                  lineHeight: 0.96,
                  letterSpacing: "-0.035em",
                  color: "#17324d",
                }}
              >
                slow living
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 10,
              borderTop: "2px solid rgba(23, 50, 77, 0.32)",
              paddingTop: 22,
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: 27,
                color: "#17324d",
              }}
            >
              Software engineer yang membangun web dari database sampai
              tampilan.
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 19,
                letterSpacing: 2,
                color: "#3a5068",
              }}
            >
              zoelmatoriq.vercel.app
            </div>
          </div>
        </div>
      </div>
    ),
    size
  );
}
