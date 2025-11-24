/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        "./app/**/*.{js,ts,jsx,tsx,mdx}",
        "./pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./components/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                background: "var(--background)",
                foreground: "var(--foreground)",
                gold: {
                    primary: "#D4AF37",
                    secondary: "#C5A028",
                    glow: "rgba(212, 175, 55, 0.3)",
                },
            },
            fontFamily: {
                sans: ["var(--font-outfit)", "sans-serif"],
            },
            animation: {
                float: "float 8s ease-in-out infinite",
            },
            keyframes: {
                float: {
                    "0%, 100%": { transform: "translateY(0)" },
                    "50%": { transform: "translateY(-15px)" },
                },
            },
        },
    },
    plugins: [],
};
