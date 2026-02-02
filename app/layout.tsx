import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "WatermarkPro - Thêm Watermark Chuyên Nghiệp & Miễn Phí",
  description: "Công cụ thêm watermark ảnh trực tuyến miễn phí. Hỗ trợ text watermark, logo watermark, xử lý hàng loạt. Bảo vệ bản quyền hình ảnh của bạn ngay hôm nay!",
  keywords: ["watermark", "thêm watermark", "watermark ảnh", "bảo vệ ảnh", "copyright", "logo watermark"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
