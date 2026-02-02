"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

export default function Home() {
  const [email, setEmail] = useState("");

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Image
              src="/senlyzer-logo.svg"
              alt="Senlyzer Logo"
              width={150}
              height={40}
              className="h-10 w-auto"
            />
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a
              href="#features"
              className="text-foreground/70 hover:text-foreground transition-colors"
            >
              Tính năng
            </a>
            <a
              href="#how-it-works"
              className="text-foreground/70 hover:text-foreground transition-colors"
            >
              Cách dùng
            </a>
            <a
              href="#pricing"
              className="text-foreground/70 hover:text-foreground transition-colors"
            >
              Bảng giá
            </a>
          </div>
          <Link href="/watermark" className="px-6 py-2.5 rounded-full bg-gradient-to-r from-primary to-secondary text-white font-medium hover:opacity-90 transition-opacity">
            Bắt đầu ngay
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center pt-20">
        {/* Background Effects */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/30 rounded-full blur-3xl animate-float"></div>
          <div
            className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/30 rounded-full blur-3xl animate-float"
            style={{ animationDelay: "2s" }}
          ></div>
          <div
            className="absolute top-1/2 left-1/2 w-64 h-64 bg-accent/20 rounded-full blur-3xl animate-float"
            style={{ animationDelay: "4s" }}
          ></div>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass mb-8">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
            <span className="text-sm text-foreground/80">
              Miễn phí sử dụng • Không cần đăng ký
            </span>
          </div>

          <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
            <span className="bg-gradient-to-r from-foreground via-primary-light to-accent bg-clip-text text-transparent animate-gradient">
              Thêm Watermark
            </span>
            <br />
            <span className="text-foreground">Chuyên Nghiệp & Nhanh Chóng</span>
          </h1>

          <p className="text-xl md:text-2xl text-foreground/60 max-w-3xl mx-auto mb-12 leading-relaxed">
            Bảo vệ hình ảnh của bạn với watermark tùy chỉnh. Hỗ trợ nhiều định
            dạng, xử lý hàng loạt và hoàn toàn miễn phí.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link href="/watermark" className="group px-8 py-4 rounded-full bg-gradient-to-r from-primary to-secondary text-white font-semibold text-lg hover:shadow-lg hover:shadow-primary/50 transition-all duration-300 animate-pulse-glow">
              <span className="flex items-center gap-2">
                Thêm Watermark Ngay
                <svg
                  className="w-5 h-5 group-hover:translate-x-1 transition-transform"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 7l5 5m0 0l-5 5m5-5H6"
                  />
                </svg>
              </span>
            </Link>
            <Link href="/watermark" className="px-8 py-4 rounded-full glass text-foreground font-semibold text-lg hover:bg-white/10 transition-colors">
              Xem Demo
            </Link>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-8 max-w-2xl mx-auto">
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                50K+
              </div>
              <div className="text-foreground/60 mt-1">Ảnh đã xử lý</div>
            </div>
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                10+
              </div>
              <div className="text-foreground/60 mt-1">Định dạng hỗ trợ</div>
            </div>
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                100%
              </div>
              <div className="text-foreground/60 mt-1">Miễn phí</div>
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <svg
            className="w-6 h-6 text-foreground/40"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 14l-7 7m0 0l-7-7m7 7V3"
            />
          </svg>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-32 relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-20">
            <span className="text-primary font-semibold tracking-wider uppercase">
              Tính năng
            </span>
            <h2 className="text-4xl md:text-5xl font-bold mt-4 mb-6">
              Tất cả những gì bạn cần
            </h2>
            <p className="text-foreground/60 text-xl max-w-2xl mx-auto">
              Công cụ watermark mạnh mẽ với đầy đủ tính năng cho mọi nhu cầu
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="group p-8 rounded-3xl glass hover:bg-white/10 transition-all duration-300 hover:-translate-y-2">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-primary-light flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <svg
                  className="w-7 h-7 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-3">Text Watermark</h3>
              <p className="text-foreground/60 leading-relaxed">
                Thêm watermark văn bản với font chữ, màu sắc và kích thước tùy
                chỉnh theo ý muốn.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="group p-8 rounded-3xl glass hover:bg-white/10 transition-all duration-300 hover:-translate-y-2">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-secondary to-pink-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <svg
                  className="w-7 h-7 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-3">Logo Watermark</h3>
              <p className="text-foreground/60 leading-relaxed">
                Đặt logo thương hiệu lên ảnh với độ trong suốt và vị trí linh
                hoạt.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="group p-8 rounded-3xl glass hover:bg-white/10 transition-all duration-300 hover:-translate-y-2">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-accent to-cyan-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <svg
                  className="w-7 h-7 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-3">Xử lý hàng loạt</h3>
              <p className="text-foreground/60 leading-relaxed">
                Upload và thêm watermark cho hàng trăm ảnh cùng lúc, tiết kiệm
                thời gian.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="group p-8 rounded-3xl glass hover:bg-white/10 transition-all duration-300 hover:-translate-y-2">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <svg
                  className="w-7 h-7 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-3">Bảo mật cao</h3>
              <p className="text-foreground/60 leading-relaxed">
                Ảnh được xử lý trực tiếp trên trình duyệt, không upload lên
                server.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="group p-8 rounded-3xl glass hover:bg-white/10 transition-all duration-300 hover:-translate-y-2">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <svg
                  className="w-7 h-7 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-3">Xử lý siêu nhanh</h3>
              <p className="text-foreground/60 leading-relaxed">
                Tối ưu hiệu suất với công nghệ Canvas API, xử lý ảnh trong tích
                tắc.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="group p-8 rounded-3xl glass hover:bg-white/10 transition-all duration-300 hover:-translate-y-2">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-violet-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <svg
                  className="w-7 h-7 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-3">Nhiều định dạng</h3>
              <p className="text-foreground/60 leading-relaxed">
                Hỗ trợ PNG, JPG, WEBP, GIF và nhiều định dạng ảnh phổ biến khác.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-32 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary/5 to-transparent"></div>
        <div className="relative max-w-7xl mx-auto px-6">
          <div className="text-center mb-20">
            <span className="text-primary font-semibold tracking-wider uppercase">
              Cách sử dụng
            </span>
            <h2 className="text-4xl md:text-5xl font-bold mt-4 mb-6">
              Chỉ 3 bước đơn giản
            </h2>
            <p className="text-foreground/60 text-xl max-w-2xl mx-auto">
              Thêm watermark chưa bao giờ dễ dàng đến thế
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-12">
            {/* Step 1 */}
            <div className="relative text-center">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center mx-auto mb-6 text-3xl font-bold text-white">
                1
              </div>
              <h3 className="text-2xl font-bold mb-4">Upload ảnh</h3>
              <p className="text-foreground/60 leading-relaxed">
                Kéo thả hoặc chọn ảnh từ máy tính. Hỗ trợ upload nhiều ảnh cùng
                lúc.
              </p>
              {/* Connector line */}
              <div className="hidden md:block absolute top-10 left-[60%] w-[80%] h-0.5 bg-gradient-to-r from-primary/50 to-transparent"></div>
            </div>

            {/* Step 2 */}
            <div className="relative text-center">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-secondary to-accent flex items-center justify-center mx-auto mb-6 text-3xl font-bold text-white">
                2
              </div>
              <h3 className="text-2xl font-bold mb-4">Tùy chỉnh watermark</h3>
              <p className="text-foreground/60 leading-relaxed">
                Nhập text hoặc upload logo, điều chỉnh vị trí, kích thước và độ
                trong suốt.
              </p>
              {/* Connector line */}
              <div className="hidden md:block absolute top-10 left-[60%] w-[80%] h-0.5 bg-gradient-to-r from-secondary/50 to-transparent"></div>
            </div>

            {/* Step 3 */}
            <div className="text-center">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-accent to-primary flex items-center justify-center mx-auto mb-6 text-3xl font-bold text-white">
                3
              </div>
              <h3 className="text-2xl font-bold mb-4">Tải về</h3>
              <p className="text-foreground/60 leading-relaxed">
                Nhấn nút tải về và nhận ảnh đã được thêm watermark ngay lập tức.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 relative">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="p-12 md:p-16 rounded-3xl glass relative overflow-hidden">
            {/* Background decoration */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-secondary/20 rounded-full blur-3xl"></div>

            <div className="relative z-10">
              <h2 className="text-3xl md:text-5xl font-bold mb-6">
                Sẵn sàng bảo vệ ảnh của bạn?
              </h2>
              <p className="text-foreground/60 text-xl mb-10 max-w-xl mx-auto">
                Bắt đầu thêm watermark ngay hôm nay. Hoàn toàn miễn phí, không
                cần đăng ký.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <input
                  type="email"
                  placeholder="Email của bạn (tùy chọn)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full sm:w-80 px-6 py-4 rounded-full bg-white/10 border border-white/20 text-foreground placeholder:text-foreground/40 focus:outline-none focus:border-primary transition-colors"
                />
                <Link href="/watermark" className="w-full sm:w-auto px-8 py-4 rounded-full bg-gradient-to-r from-primary to-secondary text-white font-semibold hover:shadow-lg hover:shadow-primary/50 transition-all duration-300 text-center">
                  Bắt đầu miễn phí
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <Image
                src="/senlyzer-logo.svg"
                alt="Senlyzer Logo"
                width={120}
                height={32}
                className="h-8 w-auto"
              />
            </div>

            <div className="flex items-center gap-8 text-foreground/60">
              <a href="#" className="hover:text-foreground transition-colors">
                Điều khoản
              </a>
              <a href="#" className="hover:text-foreground transition-colors">
                Bảo mật
              </a>
              <a href="#" className="hover:text-foreground transition-colors">
                Liên hệ
              </a>
            </div>

            <p className="text-foreground/40 text-sm">
              © 2026 Senlyzer. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
