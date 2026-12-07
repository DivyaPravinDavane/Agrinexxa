import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        agri: {
          50: "#F2F8F4",
          100: "#E1EFE6",
          200: "#C4E0CE",
          300: "#97C8AA",
          400: "#63AA7F",
          500: "#398B5A",
          600: "#247245",
          700: "#1B5E36",
          800: "#144D2B",
          900: "#0F3D22",
          950: "#082414",
        },
        earth: {
          50: "#FAF8F5",
          100: "#F3EFE8",
          200: "#E5DDD0",
          500: "#8B6F47",
          700: "#5C472B",
        },
      },
      boxShadow: {
        soft: "0 4px 20px -2px rgba(20, 77, 43, 0.06), 0 2px 6px -1px rgba(20, 77, 43, 0.04)",
        card: "0 8px 30px rgba(20, 77, 43, 0.07)",
      },
    },
  },
  plugins: [],
};
export default config;
