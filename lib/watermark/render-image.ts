import {
  MAX_IMAGE_PIXELS,
  SUPPORTED_MIME_TYPES,
  type ImageFormat,
  type RenderOptions,
  type RenderedImage,
  type WatermarkPosition,
  type WatermarkSettings,
} from "./types";

function assertBrowser(): void {
  if (typeof window === "undefined" || typeof createImageBitmap === "undefined") {
    throw new Error("Xử lý ảnh chỉ khả dụng trong trình duyệt.");
  }
}

function extensionFor(fileName: string, format: ImageFormat): string {
  const base = fileName.replace(/\.[^.]+$/, "").trim() || "anh";
  return `${base}.${format === "jpeg" ? "jpg" : format}`;
}

function positionAt(position: WatermarkPosition, width: number, height: number, boxWidth: number, boxHeight: number, inset: number) {
  const horizontal = position.endsWith("left") ? "left" : position.endsWith("right") ? "right" : "center";
  const vertical = position.startsWith("top") ? "top" : position.startsWith("bottom") ? "bottom" : "center";
  const safeInsetX = Math.min(Math.max(0, inset), Math.max(0, (width - boxWidth) / 2));
  const safeInsetY = Math.min(Math.max(0, inset), Math.max(0, (height - boxHeight) / 2));
  const x = horizontal === "left" ? safeInsetX : horizontal === "right" ? width - boxWidth - safeInsetX : (width - boxWidth) / 2;
  const y = vertical === "top" ? safeInsetY : vertical === "bottom" ? height - boxHeight - safeInsetY : (height - boxHeight) / 2;
  return { x, y };
}

function drawText(ctx: CanvasRenderingContext2D, text: string, canvasWidth: number, canvasHeight: number, settings: WatermarkSettings) {
  const maxWidth = Math.max(1, canvasWidth * 0.84);
  let fontSize = Math.max(8, Math.min(canvasWidth * (settings.scale / 100), canvasHeight * 0.5));
  ctx.font = `${settings.source.type === "text" ? settings.source.fontWeight ?? 600 : 600} ${fontSize}px ${settings.source.type === "text" ? settings.source.fontFamily ?? "Arial, sans-serif" : "Arial, sans-serif"}`;
  while (ctx.measureText(text).width > maxWidth && fontSize > 8) {
    fontSize *= maxWidth / ctx.measureText(text).width;
    ctx.font = `${settings.source.type === "text" ? settings.source.fontWeight ?? 600 : 600} ${fontSize}px ${settings.source.type === "text" ? settings.source.fontFamily ?? "Arial, sans-serif" : "Arial, sans-serif"}`;
  }
  const metrics = ctx.measureText(text);
  const boxWidth = Math.min(maxWidth, metrics.width);
  const boxHeight = Math.min(canvasHeight, Math.max(fontSize * 1.25, metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent));
  const { x, y } = positionAt(settings.position, canvasWidth, canvasHeight, boxWidth, boxHeight, settings.padding);
  ctx.fillStyle = settings.source.type === "text" ? settings.source.color ?? "#ffffff" : "#ffffff";
  ctx.textBaseline = "top";
  ctx.fillText(text, x, y, maxWidth);
}

async function encode(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Trình duyệt không thể xuất ảnh ở định dạng đã chọn.")), mimeType, quality);
  });
}

/** Shared browser-only renderer. Calling it creates no quota operation; callers decide preview vs explicit export. */
export async function renderWatermarkedImage(
  file: File,
  settings: WatermarkSettings,
  options: RenderOptions,
): Promise<RenderedImage> {
  assertBrowser();
  const source = await createImageBitmap(file);
  let logo: ImageBitmap | undefined;
  const canvas = document.createElement("canvas");
  try {
    if (source.width * source.height > MAX_IMAGE_PIXELS) throw new Error("Ảnh có kích thước điểm ảnh quá lớn (tối đa 40 megapixel).");
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Trình duyệt không hỗ trợ xử lý Canvas.");
    if (options.format === "jpeg") {
      ctx.fillStyle = options.jpegBackground ?? "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(source, 0, 0);
    ctx.globalAlpha = Math.min(1, Math.max(0, settings.opacity / 100));

    if (settings.source.type === "text") {
      if (!settings.source.text.trim()) throw new Error("Nhập nội dung watermark trước khi xuất ảnh.");
      drawText(ctx, settings.source.text.trim(), canvas.width, canvas.height, settings);
    } else {
      logo = await createImageBitmap(settings.source.file);
      if (logo.width * logo.height > MAX_IMAGE_PIXELS) throw new Error("Logo tải lên có kích thước điểm ảnh quá lớn.");
      const maxWidth = Math.max(1, canvas.width * 0.84);
      const desiredWidth = Math.min(maxWidth, Math.max(1, canvas.width * (settings.scale / 100)));
      const ratio = Math.min(desiredWidth / logo.width, canvas.height * 0.84 / logo.height);
      const width = logo.width * ratio;
      const height = logo.height * ratio;
      const { x, y } = positionAt(settings.position, canvas.width, canvas.height, width, height, settings.padding);
      ctx.drawImage(logo, x, y, width, height);
    }
    ctx.globalAlpha = 1;
    const mimeType = SUPPORTED_MIME_TYPES[options.format];
    const blob = await encode(canvas, mimeType, Math.min(1, Math.max(0.1, options.quality ?? 0.92)));
    if (blob.type !== mimeType) throw new Error(`Trình duyệt không hỗ trợ xuất ${options.format.toUpperCase()}.`);
    return {
      blob,
      fileName: `watermarked_${extensionFor(file.name, options.format)}`,
      mimeType,
      format: options.format,
    };
  } finally {
    source.close();
    logo?.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}

/** Live previews are unmetered; this helper returns only the preview Blob. */
export async function renderPreview(file: File, settings: WatermarkSettings): Promise<Blob> {
  const result = await renderWatermarkedImage(file, settings, { format: "webp", quality: 0.8 });
  return result.blob;
}

/** Explicit final export entry point, one Blob per image. Quota acceptance belongs to the caller. */
export function exportWatermarkedImage(file: File, settings: WatermarkSettings, options: RenderOptions): Promise<RenderedImage> {
  return renderWatermarkedImage(file, settings, options);
}
