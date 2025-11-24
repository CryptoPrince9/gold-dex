import { Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  weight: ['200', '300', '400', '500', '600', '700'],
});

export const metadata = {
  title: "Gold-Dex | Trade Gold XKX",
  description: "Securely trade Gold XKX tokens pegged to live gold prices.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${outfit.variable} antialiased font-sans`}
      >
        {children}
      </body>
    </html>
  );
}
