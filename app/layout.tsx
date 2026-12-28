import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./modals.css";

export const metadata: Metadata = {
  title: "YK건기 Games",
  description: "퍼펙트 로드와 YK건기 최후의 현장(TD) 바로가기",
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
      <body className="min-h-full">{children}</body>
    </html>
  );
}
