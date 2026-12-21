import { ArrowDown, ArrowDownRight, ArrowUpRight, Check } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const ticks = ["9 vị trí đặt watermark", "Ảnh xử lý ngay trên máy", "Tải từng ảnh hoặc gom ZIP"];

export default function Home() {
  return (
    <main className="site-shell">
      <a className="skip-link" href="#main">Bỏ qua điều hướng</a>
      <header className="topbar">
        <Link href="/" aria-label="Senlyzer Watermark, trang chủ" className="brand">
          <Image src="/senlyzer-logo.svg" alt="Senlyzer" width={144} height={38} priority />
          <span className="brand-divider" />
          <span className="brand-product">Watermark</span>
        </Link>
        <nav aria-label="Điều hướng chính" className="topnav">
          <a href="#cach-dung">Cách dùng</a>
          <a href="#bang-gia">Bảng giá</a>
          <Link className="button button-ink button-small" href="/watermark">Mở công cụ <span aria-hidden="true"><ArrowUpRight aria-hidden="true" size={18} /></span></Link>
        </nav>
      </header>

      <section className="hero" id="main">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-rule" />Công cụ đóng dấu ảnh</p>
          <h1>Đặt dấu lên ảnh.<br /><span>Giữ ảnh ở máy bạn.</span></h1>
          <p className="hero-intro">Thêm logo hoặc dòng chữ lên nhiều ảnh cùng lúc. Xem trước, chỉnh vị trí rồi xuất theo định dạng bạn cần.</p>
          <div className="hero-actions">
            <Link className="button button-ink" href="/watermark">Bắt đầu đóng dấu <span aria-hidden="true"><ArrowUpRight aria-hidden="true" size={18} /></span></Link>
            <a className="text-link" href="#cach-dung">Xem cách hoạt động <span aria-hidden="true"><ArrowDown aria-hidden="true" size={18} /></span></a>
          </div>
          <ul className="tick-list">
            {ticks.map((item) => <li key={item}><span aria-hidden="true"><Check aria-hidden="true" size={18} /></span>{item}</li>)}
          </ul>
        </div>
        <div className="hero-art" aria-label="Minh họa ảnh đã được đóng dấu" role="img">
          <div className="art-index">MINH HỌA GIAO DIỆN <span>LOGO</span></div>
          <div className="photo-sheet">
            <div className="photo-sun" />
            <div className="photo-hill photo-hill-back" />
            <div className="photo-hill photo-hill-front" />
            <div className="photo-stamp">SENLYZER<br /><small>© ORIGINAL</small></div>
            <div className="photo-corner photo-corner-one" />
            <div className="photo-corner photo-corner-two" />
          </div>
          <div className="art-caption"><span>Logo ở góc phải</span><span>Ví dụ vị trí đặt dấu</span></div>
          <div className="art-note"><span className="note-mark"><ArrowUpRight aria-hidden="true" size={18} /></span><span>Ảnh không rời khỏi<br />trình duyệt của bạn.</span></div>
        </div>
      </section>

      <section className="feature-strip" id="cach-dung" aria-labelledby="features-title">
        <div className="section-heading">
          <p className="eyebrow">Quy trình gọn</p>
          <h2 id="features-title">Từ ảnh gốc đến bộ ảnh hoàn chỉnh.</h2>
        </div>
        <div className="steps-list">
          <article className="step-row"><span className="step-number">01</span><div><h3>Chọn ảnh và dấu</h3><p>Tải nhiều ảnh hoặc logo riêng. Có thể dùng chữ, điều chỉnh độ mờ, kích thước và khoảng cách.</p></div><span className="step-arrow" aria-hidden="true"><ArrowDownRight aria-hidden="true" size={18} /></span></article>
          <article className="step-row"><span className="step-number">02</span><div><h3>Kiểm tra trước khi xuất</h3><p>Xem bản xem trước trực tiếp. Ảnh chỉ được xử lý trong trình duyệt, không tải lên máy chủ.</p></div><span className="step-arrow" aria-hidden="true"><ArrowDownRight aria-hidden="true" size={18} /></span></article>
          <article className="step-row"><span className="step-number">03</span><div><h3>Tải theo cách của bạn</h3><p>Xuất PNG, JPEG hoặc WebP. Từng ảnh thành công đều có thể tải riêng hoặc gom vào một file ZIP.</p></div><span className="step-arrow" aria-hidden="true"><ArrowDownRight aria-hidden="true" size={18} /></span></article>
        </div>
      </section>

      <section className="pricing-section" id="bang-gia" aria-labelledby="pricing-title">
        <div className="pricing-intro">
          <p className="eyebrow">Dùng thử rồi chọn</p>
          <h2 id="pricing-title">Giá rõ ràng.<br />Lượt dùng không hết hạn.</h2>
          <p>Đăng nhập bằng Google để nhận lượt miễn phí. Gói trả phí được cộng tự động sau khi SePay xác nhận giao dịch.</p>
        </div>
        <div className="price-list">
          <article className="price-row">
            <div><span className="price-label">01 / Bắt đầu</span><h3>Miễn phí</h3></div>
            <p className="price-amount">0₫</p>
            <p className="price-detail">10 lượt xuất<br />cho tài khoản Google</p>
            <Link href="/watermark#account" className="price-link">Tạo tài khoản <span aria-hidden="true"><ArrowUpRight aria-hidden="true" size={18} /></span></Link>
          </article>
          <article className="price-row">
            <div><span className="price-label">02 / Dùng thêm</span><h3>Gói 50 lượt</h3></div>
            <p className="price-amount">10.000₫</p>
            <p className="price-detail">Cộng thêm 50 lượt<br />không hết hạn</p>
            <Link href="/watermark#account" className="price-link">Mua qua SePay <span aria-hidden="true"><ArrowUpRight aria-hidden="true" size={18} /></span></Link>
          </article>
          <article className="price-row">
            <div><span className="price-label">03 / Không giới hạn</span><h3>Vĩnh viễn</h3></div>
            <p className="price-amount">20.000₫</p>
            <p className="price-detail">Xuất không giới hạn<br />không hết hạn</p>
            <Link href="/watermark#account" className="price-link">Mua qua SePay <span aria-hidden="true"><ArrowUpRight aria-hidden="true" size={18} /></span></Link>
          </article>
          <p className="pricing-footnote">Đăng nhập bằng Google để tạo mã đơn riêng. Khi chuyển khoản, thay nội dung QR bằng mã đó để hệ thống cộng gói đúng tài khoản.</p>
        </div>
      </section>

      <footer className="site-footer"><Link href="/" className="brand brand-footer"><Image src="/senlyzer-logo.svg" alt="Senlyzer" width={116} height={30} /><span className="brand-product">Watermark</span></Link><p>Ảnh của bạn vẫn ở thiết bị của bạn.</p><Link href="/watermark">Mở công cụ <span aria-hidden="true"><ArrowUpRight aria-hidden="true" size={18} /></span></Link></footer>
    </main>
  );
}
