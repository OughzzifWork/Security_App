export interface OcrProgress {
  status: string;
  progress: number;
}

export interface OcrResult {
  rawText: string;
  confidence: number;
}

declare global {
  interface Window {
    Tesseract?: any;
  }
}

const TESSERACT_CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';

let loadPromise: Promise<any> | null = null;

function loadTesseract(): Promise<any> {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (!loadPromise) {
    loadPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = TESSERACT_CDN;
      script.async = true;
      script.onload = () => resolve(window.Tesseract);
      script.onerror = () => {
        loadPromise = null;
        reject(new Error('Impossible de charger le moteur OCR. Une connexion internet est requise lors de la première utilisation.'));
      };
      document.head.appendChild(script);
    });
  }
  return loadPromise;
}

export function fileToDataUrl(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Impossible de lire le fichier image.'));
    reader.readAsDataURL(file);
  });
}

export async function ocrImage(
  imageDataUrl: string,
  onProgress?: (p: OcrProgress) => void
): Promise<OcrResult> {
  const Tesseract = await loadTesseract();
  const { data } = await Tesseract.recognize(imageDataUrl, 'eng', {
    logger: (m: any) => {
      if (m?.status && typeof m.progress === 'number') {
        onProgress?.({ status: m.status, progress: m.progress });
      }
    },
  });
  return { rawText: data.text || '', confidence: typeof data.confidence === 'number' ? data.confidence : 0 };
}

export function extractPlateFromText(rawText: string): string | null {
  const text = rawText
    .toUpperCase()
    .replace(/[|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Format français nouveau : AB-123-CD
  const fr = text.match(/\b([A-HJ-NPR-Z]{2})[- ](\d{3})[- ]([A-HJ-NPR-Z]{2})\b/);
  if (fr) return `${fr[1]}-${fr[2]}-${fr[3]}`;

  // Format marocain : 12345-A-67 / 12345 A 6 / 1234 D 45
  const ma = text.match(/\b(\d{1,5})[- ]([A-Z]{1,2})[- ](\d{1,2})\b/);
  if (ma) return `${ma[1]}-${ma[2]}-${ma[3]}`;

  // Collé sans séparateur : 12345A6
  const glue = text.match(/\b(\d{3,5})([A-Z]{1,2})(\d{1,2})\b/);
  if (glue) return `${glue[1]}-${glue[2]}-${glue[3]}`;

  return null;
}
