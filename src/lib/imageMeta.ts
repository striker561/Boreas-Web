import type { ImageMeta } from "../types/boreas";

const ACCEPTED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export function isAcceptedImage(file: File): boolean {
  return ACCEPTED_TYPES.has(file.type);
}

export async function readImageMeta(file: File): Promise<ImageMeta> {
  const url = URL.createObjectURL(file);

  try {
    const dimensions = await loadDimensions(url);
    return {
      filename: file.name,
      mimeType: file.type || "unknown",
      sizeBytes: file.size,
      width: dimensions.width,
      height: dimensions.height,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadDimensions(
  url: string,
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () =>
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("Could not read image dimensions"));
    img.src = url;
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
