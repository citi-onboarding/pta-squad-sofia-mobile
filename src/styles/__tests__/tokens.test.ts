import tokens from "@/styles/tokens";

describe("DistriLux design tokens", () => {
  it("publishes the DistriLux palette and shape scale", () => {
    expect(tokens).toMatchObject({
      colors: {
        primary: "#11243B",
        accent: "#F5A623",
        background: "#F5F7FA",
        "field-border": "#8494A8",
      },
      radius: {
        sm: "6px",
        md: "12px",
        lg: "16px",
        xl: "18px",
        "2xl": "28px",
        pill: "999px",
      },
    });
  });

  it("publishes the DistriLux mobile display and tabular figure styles", () => {
    expect(tokens).toMatchObject({
      typography: {
        "display-mobile": { fontSize: 36 },
        figure: { fontSize: 44, fontVariant: ["tabular-nums"] },
      },
    });
  });
});
