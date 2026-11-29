import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        terra: {
          50: "#ecfdf5",
          500: "#10b981",
          700: "#047857",
          950: "#022c22",
        },
      },
    },
  },
  plugins: [],
};

export default config;
