import type { Metadata, Viewport } from "next";
import { Inter, Inter_Tight } from "next/font/google";
import "./globals.css";
import { BagProvider } from "@/bag/BagProvider";
import { BagDrawer } from "@/bag/BagDrawer";

const inter = Inter({ variable: "--font-text", subsets: ["latin"], display: "swap" });
const interTight = Inter_Tight({ variable: "--font-display", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "joshuasol cube 3×3",
  description: "Twenty-six pieces. One cube. The joshuasol cube range, from 2×2 to megaminx.",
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
