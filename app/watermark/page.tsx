"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import {
  createImageArchive,
  exportWatermarkedImage,
  renderPreview,
  validateImageFiles,
  type ImageFormat,
  type WatermarkPosition,
  type WatermarkSettings,
} from "@/lib/watermark";
import type { RenderedImage } from "@/lib/watermark/types";

type Entry = {
  id: string;
  file: File;
  sourceUrl: string;
  status: "ready" | "processing" | "accepted" | "error";
  message?: string;
  output?: RenderedImage;
  previousOutput?: RenderedImage;
  operationId?: string;
  retryQuota?: boolean;
  forceRender?: boolean;
};
type Entitlement = { plan: string; remainingUses: number | null; unlimited: boolean };
type PaymentOrder = { orderCode: string; tier: "basic" | "pro"; amountVnd: number; status: "pending" | "paid"; createdAt: string; paidAt?: string | null };

const positions: Array<{ key: WatermarkPosition; label: string }> = [
  { key: "top-left", label: "Trên trái" }, { key: "top-center", label: "Trên giữa" }, { key: "top-right", label: "Trên phải" },
  { key: "center-left", label: "Giữa trái" }, { key: "center", label: "Chính giữa" }, { key: "center-right", label: "Giữa phải" },
  { key: "bottom-left", label: "Dưới trái" }, { key: "bottom-center", label: "Dưới giữa" }, { key: "bottom-right", label: "Dưới phải" },
];

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export default function WatermarkPage() {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [entitlement, setEntitlement] = useState<Entitlement | null>(null);
  const [entitlementError, setEntitlementError] = useState(false);
  const [paymentOrder, setPaymentOrder] = useState<PaymentOrder | null>(null);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [message, setMessage] = useState("");
  const [dragging, setDragging] = useState(false);
  const [sourceType, setSourceType] = useState<"text" | "logo">("text");
  const [watermarkText, setWatermarkText] = useState("© Senlyzer");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [position, setPosition] = useState<WatermarkPosition>("bottom-right");
  const [opacity, setOpacity] = useState(72);
  const [scale, setScale] = useState(18);
  const [padding, setPadding] = useState(28);
  const [format, setFormat] = useState<ImageFormat>("png");
  const [jpegBackground, setJpegBackground] = useState("#ffffff");
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewError, setPreviewError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const entriesRef = useRef<Entry[]>(entries);
  const addQueueRef = useRef<Promise<void>>(Promise.resolve());
  const firstFile = entries[0]?.file;

  const settings = useMemo<WatermarkSettings>(() => ({
    source: sourceType === "text"
      ? { type: "text", text: watermarkText || "Watermark", color: "#ffffff", fontFamily: "Arial, sans-serif", fontWeight: 700 }
      : { type: "logo", file: logoFile ?? new Blob() },
    position, opacity, scale, padding,
  }), [sourceType, watermarkText, logoFile, position, opacity, scale, padding]);

  const refreshEntitlement = useCallback(async () => {
    try {
      const response = await fetch("/api/usage", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load usage");
      setEntitlement(await response.json() as Entitlement);
      setEntitlementError(false);
    } catch { setEntitlementError(true); }
  }, []);

  const activeOrderCode = paymentOrder?.orderCode;
  const activeOrderStatus = paymentOrder?.status;

  useEffect(() => {
    if (!session?.user) return;
    let active = true;
    fetch("/api/usage", { cache: "no-store" }).then(async (response) => {
      if (!response.ok) throw new Error("Không tải được số lượt hiện có.");
      return response.json() as Promise<Entitlement>;
    }).then((value) => { if (active) { setEntitlement(value); setEntitlementError(false); } }).catch(() => { if (active) { setEntitlement(null); setEntitlementError(true); } });
    return () => { active = false; };
  }, [session?.user]);

  useEffect(() => {
    if (!session?.user || !activeOrderCode || activeOrderStatus !== "pending") return;
    let active = true;
    let timer: number;
    const pollOrder = async () => {
      try {
        const response = await fetch(`/api/payments/sepay/order?code=${encodeURIComponent(activeOrderCode)}`, { cache: "no-store" });
        if (response.ok) {
          const updated = await response.json() as PaymentOrder;
          if (active) {
            setPaymentOrder(updated);
            if (updated.status === "paid") {
              setPaymentMessage("Đã nhận thanh toán. Gói đã được cộng vào tài khoản.");
              await refreshEntitlement();
              return;
            }
          }
        }
      } catch { /* Keep the pending order visible; the next poll can recover. */ }
      if (active) timer = window.setTimeout(pollOrder, 6_000);
    };
    timer = window.setTimeout(pollOrder, 4_000);
    return () => { active = false; window.clearTimeout(timer); };
  }, [session?.user, activeOrderCode, activeOrderStatus, refreshEntitlement]);

  useEffect(() => {
    let active = true;
    let createdUrl = "";
    if (!firstFile || (sourceType === "logo" && !logoFile) || (sourceType === "text" && !watermarkText.trim())) {
      Promise.resolve().then(() => { if (active) { setPreviewUrl(""); setPreviewError(""); } });
      return () => { active = false; };
    }
    renderPreview(firstFile, settings).then((blob) => {
      createdUrl = URL.createObjectURL(blob);
      if (active) { setPreviewUrl(createdUrl); setPreviewError(""); }
      else URL.revokeObjectURL(createdUrl);
    }).catch((error: unknown) => {
      if (active) {
        setPreviewUrl("");
        setPreviewError(error instanceof Error ? error.message : "Không tạo được bản xem trước.");
      }
    });
    return () => { active = false; if (createdUrl) URL.revokeObjectURL(createdUrl); };
  }, [firstFile, settings, sourceType, logoFile, watermarkText]);

  useEffect(() => { entriesRef.current = entries; }, [entries]);
  useEffect(() => () => {
    entriesRef.current.forEach((entry) => URL.revokeObjectURL(entry.sourceUrl));
  }, []);

  const addFiles = useCallback((files: FileList | File[]) => {
    const list = Array.from(files);
    addQueueRef.current = addQueueRef.current.then(async () => {
      const currentEntries = entriesRef.current;
      const totalBytes = currentEntries.reduce((total, entry) => total + entry.file.size, 0);
      const validation = await validateImageFiles(list, currentEntries.length, totalBytes);
      if (validation.rejected.length) setMessage(validation.rejected.map((item) => `${item.file.name}: ${item.reason}`).join(" · "));
      if (validation.accepted.length) {
        const additions = validation.accepted.map(({ file }) => ({
          id: crypto.randomUUID(), file, sourceUrl: URL.createObjectURL(file), status: "ready" as const,
        }));
        entriesRef.current = [...entriesRef.current, ...additions];
        setEntries(entriesRef.current);
        if (!validation.rejected.length) setMessage(`${validation.accepted.length} ảnh đã sẵn sàng. Ảnh vẫn nằm trên thiết bị của bạn.`);
      }
    }).catch(() => setMessage("Không thể thêm ảnh. Hãy thử lại."));
  }, []);

  const addLogo = async (file: File | undefined) => {
    if (!file) return;
    const validation = await validateImageFiles([file]);
    if (!validation.accepted.length) {
      setMessage(validation.rejected[0]?.reason || "Logo phải là PNG, JPEG hoặc WebP, tối đa 20 MB.");
      setLogoFile(null);
      return;
    }
    setLogoFile(file);
    setMessage(`Đã chọn logo ${file.name}.`);
  };

  const removeEntry = (id: string) => {
    const removed = entriesRef.current.find((entry) => entry.id === id);
    if (removed) URL.revokeObjectURL(removed.sourceUrl);
    entriesRef.current = entriesRef.current.filter((entry) => entry.id !== id);
    setEntries(entriesRef.current);
  };

  const sendCode = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthBusy(true); setAuthMessage("");
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: "sign-in" });
      if (result.error) setAuthMessage(result.error.message || "Không gửi được mã. Hãy thử lại sau.");
      else { setOtpSent(true); setAuthMessage("Mã xác minh đã được gửi. Kiểm tra hộp thư của bạn."); }
    } catch { setAuthMessage("Không kết nối được máy chủ. Hãy thử lại."); }
    finally { setAuthBusy(false); }
  };

  const verifyCode = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthBusy(true); setAuthMessage("");
    try {
      const result = await authClient.signIn.emailOtp({ email: email.trim(), otp: otp.trim() });
      if (result.error) setAuthMessage(result.error.message || "Mã không hợp lệ hoặc đã hết hạn.");
      else { setAuthMessage("Đã đăng nhập. Đang tải số lượt…"); setOtpSent(false); setOtp(""); }
    } catch { setAuthMessage("Không kết nối được máy chủ. Hãy thử lại."); }
    finally { setAuthBusy(false); }
  };

  const createPaymentOrder = async (tier: PaymentOrder["tier"]) => {
    setPaymentBusy(true);
    setPaymentMessage("");
    try {
      const response = await fetch("/api/payments/sepay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier }),
      });
      const result = await response.json() as PaymentOrder & { error?: string };
      if (!response.ok) { setPaymentMessage(result.error || "Không tạo được mã thanh toán."); return; }
      setPaymentOrder(result);
      setPaymentMessage("Đơn đã tạo. Dùng mã chuyển khoản bên dưới để gắn giao dịch với tài khoản.");
    } catch { setPaymentMessage("Không kết nối được máy chủ. Hãy thử lại."); }
    finally { setPaymentBusy(false); }
  };

  const copyPaymentCode = async () => {
    if (!paymentOrder) return;
    try {
      await navigator.clipboard.writeText(paymentOrder.orderCode);
      setPaymentMessage("Đã sao chép mã chuyển khoản.");
    } catch { setPaymentMessage("Hãy chọn và sao chép mã chuyển khoản hiển thị bên dưới."); }
  };

  const exportAll = async () => {
    if (!session?.user) { setMessage("Đăng nhập bằng email đã xác minh để xuất ảnh."); document.getElementById("account")?.scrollIntoView({ behavior: "smooth" }); return; }
    if (sourceType === "logo" && !logoFile) { setMessage("Chọn logo trước khi xuất."); return; }
    if (sourceType === "text" && !watermarkText.trim()) { setMessage("Nhập nội dung watermark trước khi xuất."); return; }
    setProcessing(true); setMessage("");
    const candidates = entries.filter((entry) => entry.status !== "accepted");
    let failedCount = 0;
    for (let index = 0; index < candidates.length; index++) {
      const entry = candidates[index];
      setProgress(`Đang xử lý ${index + 1}/${candidates.length}: ${entry.file.name}`);
      setEntries((current) => current.map((item) => item.id === entry.id ? { ...item, status: "processing", message: undefined } : item));
      let output = entry.output;
      let operationId = entry.operationId;
      try {
        output = entry.forceRender ? await exportWatermarkedImage(entry.file, settings, { format, jpegBackground }) : output ?? await exportWatermarkedImage(entry.file, settings, { format, jpegBackground });
        operationId = operationId ?? crypto.randomUUID();
        setEntries((current) => current.map((item) => item.id === entry.id ? { ...item, output, operationId } : item));
        const response = await fetch("/api/usage", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ operationId }),
        });
        const result = await response.json() as { remainingUses?: number | null; unlimited?: boolean; error?: string };
        if (!response.ok) {
          setEntries((current) => current.map((item) => item.id === entry.id ? {
            ...item, status: "error", output, operationId, retryQuota: response.status !== 409,
            message: response.status === 409 ? "Đã hết lượt. Ảnh này chưa được xuất." : (result.error || "Chưa ghi nhận được lượt. Có thể thử lại."),
          } : item));
          failedCount += 1;
          if (response.status === 409) break;
          continue;
        }
        setEntitlement((current) => current ? { ...current, remainingUses: result.remainingUses ?? null, unlimited: Boolean(result.unlimited) } : current);
        setEntries((current) => current.map((item) => item.id === entry.id ? { ...item, status: "accepted", output, operationId, retryQuota: false, forceRender: false, message: "Đã xuất · đã ghi nhận 1 lượt" } : item));
      } catch {
        failedCount += 1;
        setEntries((current) => current.map((item) => item.id === entry.id ? {
          ...item, status: "error", output, operationId, retryQuota: Boolean(output && operationId),
          message: output ? "Chưa nhận được xác nhận lượt. Thử lại để kiểm tra cùng yêu cầu." : "Không tạo được ảnh. Kiểm tra file rồi thử lại.",
        } : item));
      }
    }
    await refreshEntitlement();
    setProgress(""); setProcessing(false);
    setMessage(failedCount ? `${failedCount} ảnh chưa xuất được. Xem thông báo bên cạnh từng ảnh để thử lại.` : "Hoàn tất. Tải từng ảnh hoặc gom các ảnh đã xuất vào ZIP.");
  };

  const retryQuota = async (entry: Entry) => {
    if (!entry.output || !entry.operationId) return;
    setMessage("");
    try {
      const response = await fetch("/api/usage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ operationId: entry.operationId }) });
      const result = await response.json() as { remainingUses?: number | null; unlimited?: boolean; error?: string };
      if (!response.ok) { setMessage(result.error || "Chưa ghi nhận được lượt. Hãy thử lại."); return; }
      setEntries((current) => current.map((item) => item.id === entry.id ? { ...item, status: "accepted", retryQuota: false, message: "Đã xuất · đã ghi nhận 1 lượt" } : item));
      await refreshEntitlement();
    } catch { setMessage("Không kết nối được máy chủ. Hãy thử lại cùng yêu cầu này."); }
  };

  const downloadZip = async () => {
    const outputs = entries.filter((entry) => entry.status === "accepted" && entry.output).map((entry) => entry.output!);
    if (!outputs.length) return;
    try {
      const archive = await createImageArchive(outputs, "senlyzer-watermark.zip");
      downloadBlob(archive, "senlyzer-watermark.zip");
      setMessage("ZIP đã tạo. Mỗi ảnh bên dưới vẫn có thể tải riêng.");
    } catch {
      setMessage("Không tạo được ZIP. Các ảnh đã xuất vẫn có nút tải riêng bên dưới.");
    }
  };

  const acceptedCount = entries.filter((entry) => entry.status === "accepted").length;

  return (
    <main className="tool-shell">
      <a className="skip-link" href="#workspace">Bỏ qua điều hướng</a>
      <header className="topbar tool-topbar">
        <Link href="/" className="brand" aria-label="Trở về Senlyzer Watermark"><Image src="/senlyzer-logo.svg" alt="Senlyzer" width={132} height={35} /><span className="brand-divider" /><span className="brand-product">Watermark</span></Link>
        <nav className="topnav" aria-label="Điều hướng"><Link href="/#bang-gia">Bảng giá</Link>{session?.user ? <button className="button button-outline button-small" onClick={async () => { await authClient.signOut(); setEntitlement(null); setPaymentOrder(null); setPaymentMessage(""); }}>Đăng xuất</button> : <a className="button button-ink button-small" href="#account">Đăng nhập</a>}</nav>
      </header>

      <section className="tool-heading">
        <div><p className="eyebrow"><span className="eyebrow-rule" />Xử lý trên trình duyệt</p><h1>Đóng dấu ảnh</h1><p>Chọn ảnh, chỉnh dấu, xem trước rồi xuất. Tệp ảnh không được gửi lên máy chủ.</p></div>
        <div className="privacy-stamp"><span aria-hidden="true">◉</span><span>Ảnh nằm<br />trên thiết bị này</span></div>
      </section>

      <section className="account-band" id="account" aria-labelledby="account-title">
        {session?.user ? <>
          <div><p className="eyebrow">Tài khoản</p><h2 id="account-title">{session.user.email}</h2></div>
          <div className="quota-counter"><span>Số lượt còn lại</span><strong>{entitlement?.unlimited ? "∞" : entitlement?.remainingUses ?? (sessionPending ? "…" : "—")}</strong><small>{entitlement?.unlimited ? "Không giới hạn" : entitlement ? "Lượt xuất ảnh · không hết hạn" : entitlementError ? "Không tải được hạn mức · thử tải lại trang" : "Đang tải hạn mức"}</small></div>
        </> : <>
          <div className="account-copy"><p className="eyebrow">Lượt xuất</p><h2 id="account-title">Đăng nhập bằng email</h2><p>Xác minh email để nhận 10 lượt miễn phí và lưu số lượt đã mua.</p></div>
          <form className="auth-form" onSubmit={otpSent ? verifyCode : sendCode}>
            <label htmlFor="account-email">Email của bạn</label>
            <div className="auth-input-row"><input id="account-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="ban@example.com" disabled={otpSent} />
              {otpSent ? <><input aria-label="Mã xác minh email" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={otp} onChange={(event) => setOtp(event.target.value)} placeholder="Mã 6 số" /><button className="button button-ink" type="submit" disabled={authBusy}>{authBusy ? "Đang xác minh…" : "Xác minh"}</button></> : <button className="button button-ink" type="submit" disabled={authBusy}>{authBusy ? "Đang gửi…" : "Gửi mã"}</button>}</div>
            {otpSent && <button className="resend-button" type="button" onClick={() => { setOtpSent(false); setOtp(""); setAuthMessage(""); }}>Đổi email</button>}
            {authMessage && <p className="form-message" role="status">{authMessage}</p>}
          </form>
        </>}
        {!session?.user && <p className="account-price-note">Gói 10.000₫ thêm 50 lượt · Gói 20.000₫ không giới hạn. <Link href="/#bang-gia">Chi tiết giá</Link></p>}
        {session?.user && <div className="sepay-purchase">
          <div className="purchase-heading"><div><strong>Mua lượt qua SePay</strong><p>Chọn gói để tạo mã riêng cho tài khoản này. Giao dịch hợp lệ sẽ tự cộng lượt.</p></div><span className="sepay-mark">SEPAY · VIETQR</span></div>
          {!paymentOrder ? <div className="purchase-options"><button type="button" className="button button-outline" disabled={paymentBusy} onClick={() => createPaymentOrder("basic")}>{paymentBusy ? "Đang tạo mã…" : "Basic · 10.000₫ · 50 lượt"}</button><button type="button" className="button button-ink" disabled={paymentBusy} onClick={() => createPaymentOrder("pro")}>{paymentBusy ? "Đang tạo mã…" : "Pro · 20.000₫ · Không giới hạn"}</button></div> : <div className="payment-instruction">
            <div className="payment-qr-frame"><Image src={paymentOrder.tier === "basic" ? "/qr-vietqr-sepay-basic.png" : "/qr-vietqr-sepay-pro.png"} alt={`Mã QR SePay cho gói ${paymentOrder.tier === "basic" ? "Basic 10.000 đồng" : "Pro 20.000 đồng"}`} width={170} height={216} unoptimized /></div>
            <div className="payment-steps"><p className="payment-tier-label">Gói {paymentOrder.tier === "basic" ? "Basic · 10.000₫" : "Pro · 20.000₫"}</p><h3>{paymentOrder.status === "paid" ? "Đã thanh toán" : "Quét QR để chuyển khoản"}</h3><p>Trong ứng dụng ngân hàng, thay nội dung có sẵn bằng mã riêng này:</p><div className="payment-code"><code>{paymentOrder.orderCode}</code><button type="button" className="file-action" onClick={copyPaymentCode}>Sao chép</button></div><p className="payment-reminder">Giữ đúng số tiền trên QR và chỉ chuyển khoản một lần cho mã này. Đơn chỉ được cộng gói khi SePay báo giao dịch vào thành công.</p><button type="button" className="text-button" onClick={() => { setPaymentOrder(null); setPaymentMessage(""); }}>Tạo đơn khác</button></div>
          </div>}
          {paymentMessage && <p className="payment-status" role="status" aria-live="polite">{paymentMessage}</p>}
        </div>}
      </section>

      <section className="workspace" id="workspace" aria-label="Không gian đóng dấu ảnh">
        <aside className="settings-panel">
          <div className="panel-title"><span className="panel-number">01</span><h2>Thiết lập dấu</h2></div>
          <fieldset className="source-toggle"><legend>Loại watermark</legend><label><input type="radio" name="source-type" checked={sourceType === "text"} onChange={() => setSourceType("text")} /> Chữ</label><label><input type="radio" name="source-type" checked={sourceType === "logo"} onChange={() => setSourceType("logo")} /> Logo</label></fieldset>
          {sourceType === "text" ? <label className="field-label" htmlFor="watermark-text">Nội dung chữ<input id="watermark-text" value={watermarkText} onChange={(event) => setWatermarkText(event.target.value)} maxLength={80} placeholder="© Tên của bạn" /></label> : <div className="field-label">Tệp logo<button type="button" className="button button-outline file-pick" onClick={() => logoInputRef.current?.click()}>{logoFile?.name ?? "Chọn ảnh logo"}</button><input ref={logoInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="visually-hidden" onChange={(event) => { void addLogo(event.target.files?.[0]); event.target.value = ""; }} /></div>}
          <fieldset className="position-field"><legend>Vị trí</legend><div className="position-grid">{positions.map(({ key, label }) => <button key={key} type="button" className={position === key ? "position-dot selected" : "position-dot"} aria-label={label} aria-pressed={position === key} title={label} onClick={() => setPosition(key)}><span /></button>)}</div><p className="selected-position">{positions.find((item) => item.key === position)?.label}</p></fieldset>
          <label className="range-field">Độ mờ <span>{opacity}%</span><input type="range" min="10" max="100" value={opacity} onChange={(event) => setOpacity(Number(event.target.value))} /></label>
          <label className="range-field">Kích thước <span>{scale}%</span><input type="range" min="5" max="50" value={scale} onChange={(event) => setScale(Number(event.target.value))} /></label>
          <label className="range-field">Lề <span>{padding} px</span><input type="range" min="0" max="100" value={padding} onChange={(event) => setPadding(Number(event.target.value))} /></label>
          <label className="field-label" htmlFor="output-format">Định dạng xuất<select id="output-format" value={format} onChange={(event) => setFormat(event.target.value as ImageFormat)}><option value="png">PNG · giữ nền trong suốt</option><option value="jpeg">JPEG · nền trắng</option><option value="webp">WebP · dung lượng gọn</option></select></label>
          <p className="helper-note">Hỗ trợ PNG, JPEG, WebP. GIF động không được hỗ trợ.</p>
        </aside>

        <div className="image-workspace">
          <div className="panel-title upload-title"><span className="panel-number">02</span><div><h2>Ảnh của bạn</h2><p>{entries.length ? `${entries.length} ảnh trong danh sách` : "Thêm ảnh để bắt đầu"}</p></div></div>
          <div className={dragging ? "drop-zone is-dragging" : "drop-zone"} role="button" tabIndex={0} onClick={() => fileInputRef.current?.click()} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); fileInputRef.current?.click(); } }} onDragEnter={(event) => { event.preventDefault(); setDragging(true); }} onDragOver={(event) => event.preventDefault()} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); addFiles(event.dataTransfer.files); }}>
            <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp,.gif" multiple className="visually-hidden" onChange={(event) => { if (event.target.files) addFiles(event.target.files); event.target.value = ""; }} />
            <span className="upload-symbol" aria-hidden="true">＋</span><span><strong>Kéo ảnh vào đây</strong><br />hoặc chọn từ thiết bị</span><small>PNG, JPEG, WebP · 20 MB/ảnh · tổng 200 MB</small>
          </div>

          {entries.length > 0 ? <div className="preview-layout">
            <figure className="main-preview"><div className="preview-image-wrap"><Image src={previewUrl || entries[0].sourceUrl} alt={previewUrl ? `Bản xem trước watermark trên ${entries[0].file.name}` : entries[0].file.name} fill unoptimized sizes="(max-width: 900px) 100vw, 60vw" className="preview-image" /></div><figcaption><span>Bản xem trước</span><span>{entries[0].file.name}</span></figcaption></figure>
            <p className="preview-caption">{previewError ? `Chưa xem trước được: ${previewError}` : "Bản xem trước không trừ lượt. Mỗi ảnh được tính 1 lượt khi bản xuất hoàn tất và máy chủ xác nhận."}</p>
          </div> : <div className="empty-workspace"><div className="empty-paper"><span className="crop-mark crop-a" /><span className="crop-mark crop-b" /><span className="empty-sun" /><span className="empty-horizon" /><span className="empty-hill" /><span className="empty-watermark">YOUR MARK</span></div><p>Ảnh xem trước sẽ xuất hiện ở đây</p></div>}

          {entries.length > 0 && <div className="file-list" aria-label="Danh sách ảnh">
            <div className="file-list-heading"><h3>Danh sách xuất</h3><button type="button" className="text-button" disabled={processing} onClick={() => { entries.forEach((entry) => URL.revokeObjectURL(entry.sourceUrl)); entriesRef.current = []; setEntries([]); setMessage(""); }}>Xóa danh sách</button></div>
            {entries.map((entry) => <article key={entry.id} className="file-row"><Image src={entry.sourceUrl} alt="" width={56} height={44} unoptimized className="file-thumb" /><div className="file-info"><strong title={entry.file.name}>{entry.file.name}</strong><span>{(entry.file.size / 1024 / 1024).toFixed(1)} MB · {entry.status === "ready" ? "Sẵn sàng" : entry.status === "processing" ? "Đang xử lý" : entry.status === "accepted" ? "Đã xuất" : entry.message}</span></div>{entry.status === "accepted" && entry.output && <button type="button" className="file-action" aria-label={`Tải ${entry.output.fileName}`} onClick={() => downloadBlob(entry.output!.blob, entry.output!.fileName)}>Tải ảnh</button>}{entry.status !== "accepted" && entry.previousOutput && <button type="button" className="file-action" aria-label={`Tải bản đã xuất ${entry.previousOutput.fileName}`} onClick={() => downloadBlob(entry.previousOutput!.blob, entry.previousOutput!.fileName)}>Bản trước</button>}{entry.retryQuota ? <button type="button" className="file-action" onClick={() => retryQuota(entry)}>Thử lại</button> : entry.status === "accepted" ? <button type="button" className="remove-action" onClick={() => setEntries((current) => current.map((item) => item.id === entry.id ? { ...item, status: "ready", previousOutput: item.output, output: undefined, operationId: undefined, retryQuota: false, forceRender: true, message: "Lượt xuất trước đã tính. Bản mới sẽ trừ thêm 1 lượt." } : item))}>Xuất lại · 1 lượt</button> : <button type="button" className="remove-action" aria-label={`Xóa ${entry.file.name}`} disabled={entry.status === "processing" || processing} onClick={() => removeEntry(entry.id)}>Xóa</button>}</article>)}
          </div>}

          <div className="export-bar"><div><label htmlFor="export-jpeg-bg">Màu nền JPEG</label><input id="export-jpeg-bg" type="color" value={jpegBackground} onChange={(event) => setJpegBackground(event.target.value)} disabled={format !== "jpeg"} aria-label="Màu nền cho ảnh JPEG" /></div><div className="export-actions"><button type="button" className="button button-ink" disabled={!entries.length || processing} onClick={exportAll}>{processing ? "Đang xuất…" : `Xuất ảnh${entries.length ? ` · ${entries.length}` : ""}`}</button><button type="button" className="button button-outline" disabled={!acceptedCount || processing} onClick={downloadZip}>Tải ZIP{acceptedCount ? ` · ${acceptedCount}` : ""}</button></div></div>
          {(progress || message) && <p className="workspace-message" role="status" aria-live="polite">{progress || message}</p>}
        </div>
      </section>
      <footer className="tool-footer"><Link href="/">← Senlyzer Watermark</Link><span>Ảnh xử lý trong trình duyệt · GIF động chưa hỗ trợ</span></footer>
    </main>
  );
}
