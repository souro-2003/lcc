import type { Metadata, Viewport } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "./globals.css";
import { SITE_URL } from "@/lib/settings";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "CSCS Cards, CITB Courses and First Aid Training in London | Learning Connect Construction",
    template: "%s | Learning Connect",
  },
  description:
    "Book CSCS cards, CITB SMSTS and SSSTS, the CITB HS&E test and first aid courses in London. Classroom in Southall or live online. No account needed.",
  openGraph: { type: "website", locale: "en_GB", siteName: "Learning Connect Construction", images: ["/images/hero.jpg"] },
  twitter: { card: "summary_large_image" },
  icons: {
    icon: [{ url: "/favicon-48.png", type: "image/png", sizes: "48x48" }, { url: "/icon-192.png", type: "image/png", sizes: "192x192" }],
    apple: "/apple-touch-icon.png",
  },
  formatDetection: { telephone: true },
  // Let Google show large image previews and full text snippets
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
};

export const viewport: Viewport = { themeColor: "#193d68" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body className="font-sans">{children}</body>
    </html>
  );
}
