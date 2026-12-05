import type { Metadata, Viewport } from "next";
import { Inter, Inter_Tight } from "next/font/google";
import "./globals.css";
import { BagProvider } from "@/bag/BagProvider";
import { BagDrawer } from "@/bag/BagDrawer";

const inter = Inter({ variable: "--font-text", subsets: ["latin"], display: "swap" });
const interTight = Inter_Tight({ variable: "--font-display", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://cube.joshuasol.com"),
  alternates: { canonical: "/" },
  title: "joshuasol cube 3×3",
  description: "Twenty-six pieces. One cube. The joshuasol cube range, from 2×2 to megaminx.",
  openGraph: {
    title: "joshuasol cube 3×3",
    description: "A speedcube that turns light and stops where you mean it to. Orders open soon.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "The joshuasol cube 3×3" }],
    type: "website",
    url: "https://cube.joshuasol.com",
    siteName: "joshuasol",
  },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
};

export const viewport: Viewport = { themeColor: "#f5f5f3" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${interTight.variable}`}>
      <body>
        <BagProvider>
          {children}
          <BagDrawer />
        </BagProvider>
      </body>
    </html>
  );
}
