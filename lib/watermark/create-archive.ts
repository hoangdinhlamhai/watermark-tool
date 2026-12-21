import type { RenderedImage } from "./types";

function safeName(name: string): string {
  const cleaned = name.normalize("NFKC").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").replace(/^\.+/, "").trim();
  return cleaned || "watermarked-image";
}

function uniqueName(name: string, used: Set<string>): string {
  const safe = safeName(name);
  if (!used.has(safe.toLowerCase())) {
    used.add(safe.toLowerCase());
    return safe;
  }
  const dot = safe.lastIndexOf(".");
  const stem = dot > 0 ? safe.slice(0, dot) : safe;
  const extension = dot > 0 ? safe.slice(dot) : "";
  let suffix = 2;
  let candidate = `${stem} (${suffix})${extension}`;
  while (used.has(candidate.toLowerCase())) candidate = `${stem} (${++suffix})${extension}`;
  used.add(candidate.toLowerCase());
  return candidate;
}

/** Packages accepted output Blobs only. ZIP packaging itself does not charge quota. */
export async function createImageArchive(outputs: RenderedImage[], archiveName = "watermarked-images.zip"): Promise<File> {
  if (outputs.length === 0) throw new Error("Chưa có ảnh xuất thành công để nén thành ZIP.");
  const { zipSync } = await import("fflate");
  const entries: Record<string, Uint8Array> = {};
  const usedNames = new Set<string>();
  for (const output of outputs) {
    entries[uniqueName(output.fileName, usedNames)] = new Uint8Array(await output.blob.arrayBuffer());
  }
  // Image formats are already compressed, so store entries without recompressing them.
  const zip = zipSync(entries, { level: 0 });
  return new File([zip], safeName(archiveName), { type: "application/zip" });
}

/** Object URLs should be revoked by the UI when its corresponding item is removed or replaced. */
export function createBlobObjectUrl(blob: Blob): string {
  if (typeof URL === "undefined" || typeof URL.createObjectURL !== "function") {
    throw new Error("Tải xuống chỉ khả dụng trong trình duyệt.");
  }
  return URL.createObjectURL(blob);
}

export function revokeBlobObjectUrl(url: string | undefined): void {
  if (url && typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") URL.revokeObjectURL(url);
}
