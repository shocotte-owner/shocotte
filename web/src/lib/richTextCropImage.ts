import type { Area } from 'react-easy-crop';

/** 画像を読み込んで HTMLImageElement を返す */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', () =>
      reject(new Error('image load failed')),
    );
    image.src = src;
  });
}

/** canvas から File を生成する */
function canvasToFile(
  canvas: HTMLCanvasElement,
  fileName: string,
  mimeType: string,
): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('crop failed'));
        return;
      }

      resolve(
        new File([blob], fileName, {
          type: mimeType || blob.type || 'image/png',
        }),
      );
    }, mimeType || 'image/png');
  });
}

/** crop 領域を切り出した File を返す */
export async function getCroppedImageFile(
  imageSrc: string,
  pixelCrop: Area,
  fileName: string,
  mimeType: string,
): Promise<File> {
  const image = await loadImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('canvas unsupported');
  }

  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height,
  );

  return canvasToFile(canvas, fileName, mimeType);
}
