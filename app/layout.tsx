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
  title: "Senlyzer Watermark — Đóng dấu ảnh trên trình duyệt",
  description: "Thêm watermark chữ hoặc logo lên nhiều ảnh. Xem trước và xuất PNG, JPEG, WebP ngay trên thiết bị.",
  keywords: ["watermark", "đóng dấu ảnh", "logo watermark", "xử lý ảnh hàng loạt"],
  openGraph: {
    title: "Senlyzer Watermark",
    description: "Đóng dấu ảnh ngay trên trình duyệt của bạn.",
    type: "website",
    locale: "vi_VN",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
