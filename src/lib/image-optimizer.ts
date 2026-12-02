export interface OptimizedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
}

const MAX_WIDTH = 900;
const QUALITY = 0.75;

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Unable to decode image "${file.name}".`));
    };
    img.src = objectUrl;
  });
}

export async function optimizeImageFile(file: File): Promise<OptimizedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error(`"${file.name}" is not a valid image file.`);
  }
  if (file.size > 25 * 1024 * 1024) {
    throw new Error(`"${file.name}" exceeds the 25MB raw file limit.`);
  }

  const img = await loadImageElement(file);
  const scale = img.naturalWidth > MAX_WIDTH ? MAX_WIDTH / img.naturalWidth : 1;
  const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
  const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas context unavailable.');
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  // Prefer WebP (~75% quality) with automatic JPEG fallback
  let dataUrl = canvas.toDataURL('image/webp', QUALITY);
  if (!dataUrl.startsWith('data:image/webp')) {
    dataUrl = canvas.toDataURL('image/jpeg', QUALITY);
  }

  const sizeBytes = Math.round((dataUrl.length * 3) / 4);
  return {
    dataUrl,
    width: targetWidth,
    height: targetHeight,
    sizeBytes,
  };
}
