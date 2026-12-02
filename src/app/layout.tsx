import type { Metadata, Viewport } from "next";
import { Source_Sans_3 } from "next/font/google";
import localFont from "next/font/local";
import { themeScript } from "@/lib/theme";
import "./globals.css";

// Source Serif Pro, the face used in the Cauldron wordmark (SIL OFL, see ./fonts/OFL.txt).
const sourceSerif = localFont({
  src: [
    { path: "./fonts/SourceSerifPro-400-latin.woff2", weight: "400", style: "normal" },
    { path: "./fonts/SourceSerifPro-400-italic-latin.woff2", weight: "400", style: "italic" },
    { path: "./fonts/SourceSerifPro-600-latin.woff2", weight: "600", style: "normal" },
    { path: "./fonts/SourceSerifPro-700-latin.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-source-serif",
  display: "swap",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Cauldron",
  description: "A digital pantry that tracks ingredients, expiry dates, receipts, and recipes.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f0eb" },
    { media: "(prefers-color-scheme: dark)", color: "#17110f" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${sourceSerif.variable} ${sourceSans.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Applies a saved light/dark choice before the first paint (see lib/theme.ts). */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-ground">{children}</body>
    </html>
  );
}
