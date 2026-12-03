import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return `S/ ${amount.toFixed(2)}`;
}

export function formatDate(dateString: string): string {
  try {
    const d = new Date(dateString);
    return d.toLocaleDateString('es-PE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateString;
  }
}

/**
 * Generador universal de UUID v4 compatible con contextos HTTP (Safari / Chrome móvil)
 */
export function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    try {
      return crypto.randomUUID();
    } catch {
      // Fallback si falla en contextos no seguros
    }
  }

  // Fallback RFC4122 v4
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Reproduce un sonido de pitido (Beep) para emular el lector de códigos de barra físico de minimarket
 */
export function playScannerBeep(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1800, ctx.currentTime); // 1800Hz beep
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch {
    // Audio context not allowed or unsupported
  }
}

/**
 * Busca un producto por código de barras con limpieza de espacios y compatibilidad UPC-A / EAN-13
 */
export function findProductByBarcode<T extends { codigo_barras?: string | null }>(
  products: T[],
  rawCode: string
): T | undefined {
  const clean = rawCode.trim().toLowerCase();
  if (!clean) return undefined;

  return products.find((p) => {
    const dbCode = (p.codigo_barras || '').trim().toLowerCase();
    if (!dbCode) return false;
    if (dbCode === clean) return true;
    if (dbCode.length === 13 && clean.length === 12 && dbCode === `0${clean}`) return true;
    if (clean.length === 13 && dbCode.length === 12 && clean === `0${dbCode}`) return true;
    return false;
  });
}
