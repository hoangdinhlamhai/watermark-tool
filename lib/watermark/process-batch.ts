import { exportWatermarkedImage } from "./render-image";
import type { BatchItemResult, BatchProgress, BatchResult, RenderOptions, WatermarkSettings } from "./types";

/** Processes a batch with limited concurrent decodes/encodes; failures are isolated per input. */
export async function processImageBatch(
  files: File[],
  settings: WatermarkSettings,
  options: RenderOptions,
  onProgress?: (progress: BatchProgress) => void,
  concurrency = 2,
): Promise<BatchResult> {
  const results: BatchItemResult[] = new Array(files.length);
  let nextIndex = 0;
  let completed = 0;
  const workerCount = Math.min(files.length, Math.max(1, Math.min(3, Math.floor(concurrency) || 1)));

  async function worker() {
    while (true) {
      const index = nextIndex++;
      if (index >= files.length) return;
      const file = files[index];
      onProgress?.({ completed, total: files.length, fileName: file.name, status: "processing" });
      try {
        const output = await exportWatermarkedImage(file, settings, options);
        results[index] = { status: "success", input: file, output };
        completed += 1;
        onProgress?.({ completed, total: files.length, fileName: file.name, status: "success" });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Không thể xử lý ảnh này.";
        results[index] = { status: "error", input: file, error: message };
        completed += 1;
        onProgress?.({ completed, total: files.length, fileName: file.name, status: "error" });
      }
    }
  }

  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  const succeeded = results.flatMap((result) => result.status === "success" ? [result.output] : []);
  const failed = results.flatMap((result) => result.status === "error" ? [{ file: result.input, error: result.error }] : []);
  return { results, succeeded, failed };
}
