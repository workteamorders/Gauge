import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { brand, indexable, origin } from "@config/brand";
import { DataProvider } from "@/components/data";
import { PointerLight } from "@/components/pointer-light";
import { Footer, Header } from "@/components/shell";
import "@/styles/tokens.css";
import "@/styles/base.css";
import "@/styles/components.css";
import "@/styles/motion.css";

export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: { default: `${brand.name}: ${brand.tagline}`, template: `%s | ${brand.name}` },
  description: brand.description,
  robots: indexable ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: { type: "website", locale: "en_US", siteName: brand.name, title: brand.name, description: brand.description, images: [{ url: "/og.png", width: 1200, height: 630, alt: `${brand.name}, ${brand.tagline}` }] },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }], apple: "/apple-icon.png" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#1c1d20", colorScheme: "dark" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Data mulai diambil bersamaan dengan skrip, bukan sesudahnya. */}
        <link rel="preload" href="/api/snapshot" as="fetch" crossOrigin="anonymous" />
      </head>
      <body>
        <a className="skip" href="#content">
          Skip to main content
        </a>
        <PointerLight />
        <DataProvider>
          <Header />
          <main id="content" tabIndex={-1}>
            {children}
          </main>
          <Footer />
        </DataProvider>
      </body>
    </html>
  );
}
