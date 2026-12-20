import { Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";

const deva = Noto_Sans_Devanagari({ subsets: ["devanagari"], weight: ["400", "500", "600"], variable: "--font-deva", display: "swap" });

export const metadata = {
  title: "Groww Goals",
  description: "Know if you'll make it before you start. A goal plan for young earners, by Team The Outliers for PMx 2027.",
  robots: { index: false, follow: false },
  icons: { icon: "/groww/logo.webp" },
};

export const viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={deva.variable}>
      <head>
        <link rel="preload" href="/groww/GrowwSans-Variable.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body className="min-h-[100dvh]"><Providers>{children}</Providers></body>
    </html>
  );
}
