import type { Config } from "tailwindcss";

/**
 * FakturaGuard design system — "Nəzarət Postu" (the inspection post).
 *
 * The product is a measuring instrument for documents, not a SaaS dashboard, so
 * the palette is taken from plant hardware rather than from a UI kit: an
 * oxidised-steel chassis in deep petrol, a cool paper inspection surface, and
 * three signal lamps (patina / amber / oxide) that carry the traffic-light
 * verdict the whole product is built around.
 *
 * Tailwind's stock scale names are deliberately remapped rather than extended.
 * ~4,300 lines of UI already speak in `slate`/`blue`/`emerald`/`rose`/`amber`,
 * and those names carry correct semantics here (neutral / primary / approved /
 * blocked / review). Remapping re-skins the whole product coherently and keeps
 * one source of truth for colour; adding a parallel set of names would leave two
 * palettes fighting each other.
 */
const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Chassis: anodised housing for navigation and the instrument bar.
        navy: {
          950: "#050F13",
          900: "#081A1F",
          800: "#0F2D35",
          700: "#17444F",
        },
        // Neutral: cool steel with a faint green cast — never a blue-grey.
        slate: {
          50: "#F4F6F4",
          100: "#E8ECEA",
          200: "#D5DBD9",
          300: "#B4BEBC",
          400: "#8A9896",
          500: "#657472",
          600: "#4D5B5A",
          700: "#3C4847",
          800: "#2A3433",
          900: "#18211F",
          950: "#0D1413",
        },
        // Primary: instrument teal. The colour of the machine being switched on.
        blue: {
          50: "#E6F4F6",
          100: "#C7E7EC",
          200: "#95D2DB",
          300: "#5CB7C6",
          400: "#2E99AD",
          500: "#117C92",
          600: "#0C6479",
          700: "#0B5161",
          800: "#0D414E",
          900: "#0E3641",
          950: "#062028",
        },
        // Secondary accent: petrol blue, for provenance and match-evidence notes.
        indigo: {
          50: "#EDF1F6",
          100: "#D7E0EB",
          200: "#B2C4D8",
          300: "#85A2BF",
          400: "#5C81A4",
          500: "#416689",
          600: "#345272",
          700: "#2C435C",
          800: "#27384B",
          900: "#233140",
          950: "#131C26",
        },
        // Lamp: approved.
        emerald: {
          50: "#E7F4EC",
          100: "#C9E7D4",
          200: "#99D1AF",
          300: "#63B587",
          400: "#3A9A69",
          500: "#1F8155",
          600: "#166846",
          700: "#135339",
          800: "#12422F",
          900: "#0F3627",
          950: "#061F15",
        },
        // Lamp: needs a human.
        amber: {
          50: "#FDF3E3",
          100: "#FAE3BE",
          200: "#F4C77F",
          300: "#EBA741",
          400: "#DC8C1C",
          500: "#BC7314",
          600: "#985A12",
          700: "#7A4814",
          800: "#653C16",
          900: "#563316",
          950: "#301A08",
        },
        // Lamp: payment blocked.
        rose: {
          50: "#FCEDEA",
          100: "#F8D6CF",
          200: "#F0AC9E",
          300: "#E47C66",
          400: "#D4573C",
          500: "#B83A20",
          600: "#9C2F19",
          700: "#7D2715",
          800: "#642115",
          900: "#541E14",
          950: "#2D0D09",
        },
      },
      fontFamily: {
        // Plex covers Azerbaijani (ə ğ ı ö ş ü ç) AND Cyrillic in one metric
        // family — the product shows Russian supplier text beside Azerbaijani
        // ERP names in the same table, so this is a requirement, not a taste.
        sans: ["var(--font-plex-sans)", "Segoe UI", "system-ui", "sans-serif"],
        mono: ["var(--font-plex-mono)", "Consolas", "ui-monospace", "monospace"],
      },
      borderRadius: {
        // Machined, not pillowy. Panels get 4–8px; only lamps are fully round.
        lg: "0.3rem",
        xl: "0.375rem",
        "2xl": "0.5rem",
        "3xl": "0.75rem",
      },
      boxShadow: {
        // A single elevation on the inspection surface, plus a seated inset for
        // chassis panels. Nothing floats for decoration.
        sm: "0 1px 1px rgba(13, 20, 19, 0.04)",
        DEFAULT: "0 1px 2px rgba(13, 20, 19, 0.06)",
        md: "0 2px 8px -2px rgba(13, 20, 19, 0.10)",
        lg: "0 8px 24px -8px rgba(13, 20, 19, 0.18)",
        seated: "inset 0 1px 0 rgba(255,255,255,0.05), 0 1px 2px rgba(0,0,0,0.4)",
        lamp: "0 0 0 1px rgba(255,255,255,0.08)",
      },
      keyframes: {
        // The one orchestrated moment: a scan line crossing the trace rail.
        sweep: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
        // A lamp striking as the sweep passes it.
        strike: {
          "0%": { transform: "scale(0.82)", opacity: "0" },
          "55%": { transform: "scale(1.06)", opacity: "1" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        // Slow breathing glow on a live lamp.
        "pulse-lamp": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.45" },
        },
        // Readout counting into place.
        readout: {
          "0%": { opacity: "0", transform: "translateY(0.35em)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "slide-panel": {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        sweep: "sweep 1.15s cubic-bezier(0.4, 0, 0.2, 1) infinite",
        strike: "strike 420ms cubic-bezier(0.2, 0.9, 0.3, 1.2) both",
        "pulse-lamp": "pulse-lamp 1.6s ease-in-out infinite",
        readout: "readout 340ms cubic-bezier(0.2, 0.8, 0.3, 1) both",
        "slide-panel": "slide-panel 260ms cubic-bezier(0.2, 0.8, 0.3, 1) both",
      },
    },
  },
  plugins: [],
};

export default config;
