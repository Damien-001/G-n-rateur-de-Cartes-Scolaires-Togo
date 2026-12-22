import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export { normalizeDateToInput, formatDateDisplay } from './dateUtils';

/**
 * Redimensionne et compresse une image (logo, cachet, signature) en DataURL
 * pour éviter d'alourdir le DOM, le cache local et l'export PDF/ZIP.
 */
export function compressAssetImage(
  file: File,
  maxDimension = 320,
  quality = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error('Lecture image impossible'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      // Ne pas re-rasteriser un SVG vectoriel
      if (file.type === 'image/svg+xml') {
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width >= height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(dataUrl);
            return;
          }

          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          // Préserver la transparence pour les PNG/WebP (cachets, signatures, logos)
          const outputMime =
            file.type === 'image/png' || file.type === 'image/webp'
              ? 'image/png'
              : 'image/jpeg';
          const compressed =
            outputMime === 'image/jpeg'
              ? canvas.toDataURL(outputMime, quality)
              : canvas.toDataURL(outputMime);

          // Garder l'original s'il est déjà plus petit
          resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
        } catch {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
