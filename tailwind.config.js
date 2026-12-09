const { fontWeight: defaultFontWeight } = require("tailwindcss/defaultTheme");
const { colors, fontFamily, radius } = require("./src/styles/tokens.json");

// Keep the utility aliases used by C0 until its consumers are replaced.
const families = { ...fontFamily, medium: fontFamily.semibold };
// The local font files already carry their respective weights.
const fontWeight = Object.fromEntries(
  Object.entries(defaultFontWeight).filter(
    ([name]) => !Object.hasOwn(families, name),
  ),
);

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    fontWeight,
    extend: {
      colors: {
        ...colors,
        brand: {
          DEFAULT: colors.primary,
          light: colors["on-primary-muted"],
          dark: colors["primary-hover"],
        },
        ink: {
          DEFAULT: colors.ink,
          muted: colors.muted,
          inverse: colors["on-primary"],
        },
        success: colors.status["ok-ink"],
        warning: colors.status["attention-ink"],
        danger: colors.status["error-ink"],
      },
      fontFamily: families,
      borderRadius: radius,
    },
  },
  plugins: [],
};
