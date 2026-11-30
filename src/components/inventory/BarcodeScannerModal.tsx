'use client';

import React, { useEffect, useState, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { X, Camera, Barcode, Sparkles } from 'lucide-react';
import { playScannerBeep } from '@/lib/utils';
import { ProductoConDetalle } from '@/types/database';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (barcode: string) => void;
  productsList?: ProductoConDetalle[];
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  onScanSuccess,
  productsList = [],
}) => {
  const [manualCode, setManualCode] = useState('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }

    let isMounted = true;

    const startCamera = async () => {
      try {
        setCameraError(null);
        const scanner = new Html5Qrcode('barcode-reader');
        scannerRef.current = scanner;

        const config = {
          fps: 10,
          qrbox: { width: 250, height: 160 },
          aspectRatio: 1.0,
        };

        await scanner.start(
          { facingMode: 'environment' },
          config,
          (decodedText) => {
            if (isMounted) {
              playScannerBeep();
              onScanSuccess(decodedText);
              stopCamera();
              onClose();
            }
          },
          () => {
            // Error de frame en búsqueda normal
          }
        );
        setIsScanning(true);
      } catch (err: any) {
        console.warn('Camera access message:', err);
        setCameraError('No se pudo acceder a la cámara. Puedes ingresar el código manualmente o seleccionar un producto de prueba.');
        setIsScanning(false);
      }
    };

    // Pequeño delay para renderizar el elemento DOM antes de iniciar la cámara
    const timer = setTimeout(() => {
      startCamera();
    }, 300);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      stopCamera();
    };
  }, [isOpen]);

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {
        // Ignorar cleanup errors
      }
      scannerRef.current = null;
      setIsScanning(false);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    playScannerBeep();
    onScanSuccess(manualCode.trim());
    onClose();
  };

  const handleQuickSelect = (code: string) => {
    playScannerBeep();
    onScanSuccess(code);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
              <Barcode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Escanear Código de Barras
              </h3>
              <p className="text-[11px] text-slate-500">
                Apunta con la cámara o ingresa el código
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewport de Cámara */}
        <div className="relative bg-slate-950 flex flex-col items-center justify-center min-h-[240px] overflow-hidden">
          <div id="barcode-reader" className="w-full"></div>

          {/* Guía visual de escaneo */}
          {isScanning && (
            <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
              <div className="w-64 h-36 border-2 border-dashed border-emerald-400 rounded-2xl relative shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]">
                <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-red-500/80 animate-pulse"></div>
              </div>
              <p className="text-white text-xs mt-3 bg-black/60 px-3 py-1 rounded-full font-medium">
                Centra las barras del producto en el recuadro
              </p>
            </div>
          )}

          {cameraError && (
            <div className="p-4 text-center max-w-xs">
              <Camera className="w-10 h-10 text-slate-600 mx-auto mb-2" />
              <p className="text-xs text-amber-300 font-medium mb-1">
                {cameraError}
              </p>
              <p className="text-[11px] text-slate-400">
                Usa el teclado inferior para buscar rápido
              </p>
            </div>
          )}
        </div>

        {/* Manual Fallback & Quick Test Barcodes */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900/60 overflow-y-auto">
          <form onSubmit={handleManualSubmit} className="flex gap-2 mb-3">
            <input
              type="text"
              placeholder="Escribe el código (ej. 7750151...)"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-all active:scale-95"
            >
              Buscar
            </button>
          </form>

          {/* Quick test barcodes for Minimarket Teodos */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-500" />
                Códigos de prueba de Teodos:
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {productsList.slice(0, 4).map((p) => (
                <button
                  key={p.id_producto}
                  type="button"
                  onClick={() => handleQuickSelect(p.codigo_barras)}
                  className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-left hover:border-emerald-500 dark:hover:border-emerald-500 transition-colors group"
                >
                  <p className="text-[11px] font-bold text-slate-800 dark:text-slate-200 truncate group-hover:text-emerald-600">
                    {p.nombre}
                  </p>
                  <p className="text-[10px] font-mono text-slate-500">
                    {p.codigo_barras}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
