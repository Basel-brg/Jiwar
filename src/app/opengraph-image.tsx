import { ImageResponse } from "next/og";

export const dynamic = "force-dynamic";

export const size = {
  width: 1200,
  height: 630,
};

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
          padding: "64px 72px",
          background: "#FAF7F2",
          color: "#16241E",
          border: "16px solid #1B4D3E",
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
              background: "#FCEEE6",
              color: "#C85A28",
              padding: "10px 22px",
              borderRadius: 999,
              fontSize: 24,
              fontWeight: 700,
            }}
          >
            مورّدون موثّقون قانونياً · تسعير جملة لحظي
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              fontSize: 44,
              fontWeight: 800,
              color: "#1B4D3E",
            }}
          >
            <span>Jiwar · جِوار</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.15,
              color: "#16241E",
            }}
          >
            الجمعية الذكية لأحياء سوريا
          </div>
          <div
            style={{
              fontSize: 30,
              color: "#4A5A52",
              maxWidth: 920,
              lineHeight: 1.4,
            }}
          >
            اجمع طلب حارتك على الطاقة الشمسية والمازوت والمونة، وكل جار ينضم
            يخفّض السعر فوراً على الجميع.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #DFD6C7",
            paddingTop: 24,
            fontSize: 24,
            color: "#1B4D3E",
            fontWeight: 600,
          }}
        >
          <span>توفير 20% – 35% للحي</span>
          <span>نقطة استلام موحّدة بالحي · كود JW-XXXX</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
