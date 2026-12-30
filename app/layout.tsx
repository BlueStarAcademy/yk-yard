import type { Metadata, Viewport } from "next";
import { PwaRoot } from "@/src/components/PwaRoot";
import "./globals.css";
import "./modals.css";

export const metadata: Metadata = {
  title: "YK건기 Games",
  description: "퍼펙트 로드와 YK건기 최후의 현장(TD) 바로가기",
  applicationName: "YK건기 최후의 현장(TD)",
  appleWebApp: {
    capable: true,
    title: "최후의현장",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#E10600",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" className="h-full">
      <body className="min-h-full">
        <PwaRoot />
        {children}
      </body>
    </html>
  );
}
