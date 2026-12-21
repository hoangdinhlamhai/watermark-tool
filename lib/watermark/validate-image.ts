import {
  MAX_IMAGE_BYTES,
  MAX_IMAGE_COUNT,
  MAX_BATCH_BYTES,
  SUPPORTED_MIME_TYPES,
  type FileRejection,
  type ImageFormat,
  type ValidationResult,
  type ValidatedImage,
} from "./types";

const EXTENSION_FORMAT: Record<string, ImageFormat> = {
  png: "png",
  jpg: "jpeg",
  jpeg: "jpeg",
  webp: "webp",
};

function detectFormat(bytes: Uint8Array): ImageFormat | "gif" | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "webp";
  if (bytes.length >= 6 && ["GIF87a", "GIF89a"].includes(String.fromCharCode(...bytes.slice(0, 6)))) return "gif";
  return null;
}

function validateIdentity(file: File, actual: ReturnType<typeof detectFormat>): string | null {
  if (actual === "gif") return "GIF động chưa được hỗ trợ. Hãy chọn PNG, JPG hoặc WebP.";
  if (!actual) return "Không nhận diện được định dạng ảnh. Hãy chọn PNG, JPG hoặc WebP hợp lệ.";
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const byExtension = EXTENSION_FORMAT[extension];
  if (!byExtension) return "Chỉ hỗ trợ tệp PNG, JPG và WebP.";
  const byMime = (Object.entries(SUPPORTED_MIME_TYPES) as Array<[ImageFormat, string]>).find(([, mime]) => mime === file.type)?.[0];
  if (byExtension !== actual || (byMime && byMime !== actual)) {
    return "Phần mở rộng hoặc MIME không khớp với nội dung tệp.";
  }
  return null;
}

/** Validates names, declared MIME, file signatures, size, and total batch count in-browser. */
export async function validateImageFiles(
  files: Iterable<File>,
  existingCount = 0,
  existingBytes = 0,
): Promise<ValidationResult> {
  const accepted: ValidatedImage[] = [];
  const rejected: FileRejection[] = [];
  const list = Array.from(files);
  let remaining = Math.max(0, MAX_IMAGE_COUNT - existingCount);
  let batchBytes = existingBytes;

  for (const file of list) {
    if (file.size === 0) {
      rejected.push({ file, reason: "Tệp ảnh đang trống." });
      continue;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      rejected.push({ file, reason: "Mỗi ảnh tối đa 20 MB." });
      continue;
    }
    if (batchBytes + file.size > MAX_BATCH_BYTES) {
      rejected.push({ file, reason: "Tổng dung lượng danh sách ảnh tối đa 200 MB." });
      continue;
    }
    const signature = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const actual = detectFormat(signature);
    const identityError = validateIdentity(file, actual);
    if (identityError) {
      rejected.push({ file, reason: identityError });
      continue;
    }
    if (remaining <= 0) {
      rejected.push({ file, reason: `Mỗi lượt tối đa ${MAX_IMAGE_COUNT} ảnh.` });
      continue;
    }
    const format = actual as ImageFormat;
    accepted.push({ file, format, mimeType: SUPPORTED_MIME_TYPES[format] });
    remaining -= 1;
    batchBytes += file.size;
  }
  return { accepted, rejected };
}
