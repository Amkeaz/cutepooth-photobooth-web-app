/**
 * Center-crop ("cover") and resize an image/video source into a crisp JPEG data URL.
 * Keeps couple payloads fast to encrypt, upload, and share while preserving HD print clarity.
 */
export function drawSourceCover(
  ctx: CanvasRenderingContext2D,
  source: HTMLVideoElement | HTMLImageElement,
  sourceWidth: number,
  sourceHeight: number,
  dx: number,
  dy: number,
  dWidth: number,
  dHeight: number,
  mirrored = false
): void {
  if (sourceWidth <= 0 || sourceHeight <= 0) return;

  const targetRatio = dWidth / dHeight;
  const sourceRatio = sourceWidth / sourceHeight;

  let sx = 0;
  let sy = 0;
  let sWidth = sourceWidth;
  let sHeight = sourceHeight;

  if (sourceRatio > targetRatio) {
    sWidth = sourceHeight * targetRatio;
    sx = (sourceWidth - sWidth) / 2;
  } else {
    sHeight = sourceWidth / targetRatio;
    sy = (sourceHeight - sHeight) / 2;
  }

  ctx.save();
  if (mirrored) {
    ctx.translate(dx + dWidth, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(source, sx, sy, sWidth, sHeight, 0, 0, dWidth, dHeight);
  } else {
    ctx.drawImage(source, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight);
  }
  ctx.restore();
}

export function captureVideoFrame(
  video: HTMLVideoElement,
  targetAspectRatio: number,
  mirrored: boolean
): string {
  const maxWidth = 900;
  const width = maxWidth;
  const height = Math.round(maxWidth / targetAspectRatio);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D tidak didukung di browser ini.');
  }

  drawSourceCover(
    ctx,
    video,
    video.videoWidth,
    video.videoHeight,
    0,
    0,
    width,
    height,
    mirrored
  );

  return canvas.toDataURL('image/jpeg', 0.88);
}

export function processUploadedImageFile(
  file: File,
  targetAspectRatio: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxWidth = 900;
        const width = maxWidth;
        const height = Math.round(maxWidth / targetAspectRatio);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Canvas 2D tidak didukung di browser ini.');
        }

        drawSourceCover(
          ctx,
          img,
          img.naturalWidth,
          img.naturalHeight,
          0,
          0,
          width,
          height,
          false
        );

        resolve(canvas.toDataURL('image/jpeg', 0.88));
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Gagal membaca file gambar.'));
    };
    img.src = objectUrl;
  });
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat gambar untuk render.'));
    img.src = src;
  });
}
