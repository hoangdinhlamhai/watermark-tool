export type WatermarkPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "center-left"
  | "center"
  | "center-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export type ImageFormat = "png" | "jpeg" | "webp";
export type SupportedImageMime = "image/png" | "image/jpeg" | "image/webp";

export type WatermarkSource =
  | { type: "text"; text: string; color?: string; fontFamily?: string; fontWeight?: number }
  | { type: "logo"; file: Blob };

export interface WatermarkSettings {
  source: WatermarkSource;
  position: WatermarkPosition;
  opacity: number;
  /** Logo width or text font size as a percentage of the source image width. */
  scale: number;
  /** Inset from the nearest image edges, in source-image pixels. */
  padding: number;
}

export interface RenderOptions {
  format: ImageFormat;
  quality?: number;
  jpegBackground?: string;
}

export interface ValidatedImage {
  file: File;
  format: ImageFormat;
  mimeType: SupportedImageMime;
}

export interface FileRejection {
  file: File;
  reason: string;
}

export interface ValidationResult {
  accepted: ValidatedImage[];
  rejected: FileRejection[];
}

export interface RenderedImage {
  blob: Blob;
  fileName: string;
  mimeType: SupportedImageMime;
  format: ImageFormat;
}

export interface BatchProgress {
  completed: number;
  total: number;
  fileName: string;
  status: "processing" | "success" | "error";
}

export type BatchItemResult =
  | { status: "success"; input: File; output: RenderedImage }
  | { status: "error"; input: File; error: string };

export interface BatchResult {
  results: BatchItemResult[];
  succeeded: RenderedImage[];
  failed: Array<{ file: File; error: string }>;
}

export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
export const MAX_IMAGE_COUNT = 100;
export const MAX_IMAGE_PIXELS = 40_000_000;
export const MAX_BATCH_BYTES = 200 * 1024 * 1024;
export const SUPPORTED_MIME_TYPES: Record<ImageFormat, SupportedImageMime> = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
};
