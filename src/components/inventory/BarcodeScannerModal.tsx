'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import {
  X,
  Camera,
  Barcode,
  Sparkles,
  RefreshCw,
  ImagePlus,
  CheckCircle2,
  AlertCircle,
  SwitchCamera,
} from 'lucide-react';
import { playScannerBeep } from '@/lib/utils';
import { ProductoConDetalle } from '@/types/database';

interface CameraOption {
  id: string;
  label: string;
}

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (barcode: string) => void;
  productsList?: ProductoConDetalle[];
  title?: string;
  subtitle?: string;
}

const BARCODE_FORMATS: Html5QrcodeSupportedFormats[] = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.CODE_93,
  Html5QrcodeSupportedFormats.ITF,
  Html5QrcodeSupportedFormats.CODABAR,
  Html5QrcodeSupportedFormats.QR_CODE,
];

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  onScanSuccess,
  productsList = [],
  title = 'Escanear Código de Barras',
  subtitle = 'Apunta al código EAN-13 / UPC o toma una foto',
}) => {
  const [manualCode, setManualCode] = useState('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanStatusMsg, setScanStatusMsg] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [cameras, setCameras] = useState<CameraOption[]>([]);
  const [activeCameraIdx, setActiveCameraIdx] = useState<number>(0);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const hasScannedRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const onScanSuccessRef = useRef(onScanSuccess);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onScanSuccessRef.current = onScanSuccess;
    onCloseRef.current = onClose;
  }, [onScanSuccess, onClose]);

  const stopCamera = useCallback(async () => {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    setIsScanning(false);

    if (scanner) {
      try {
        if (scanner.isScanning) {
          await scanner.stop();
        }
      } catch {
        // Ignorar errores al detener si ya no estaba escaneando
      }
      try {
        scanner.clear();
      } catch {
        // Ignorar errores al limpiar DOM
      }
    }
  }, []);

  const handleDecoded = useCallback(
    async (decodedText: string) => {
      if (hasScannedRef.current) return;
      const cleanCode = decodedText.trim();
      if (!cleanCode) return;

      hasScannedRef.current = true;
      playScannerBeep();
      setScanStatusMsg(`Código detectado: ${cleanCode}`);
      await stopCamera();
      onScanSuccessRef.current(cleanCode);
      onCloseRef.current();
    },
    [stopCamera]
  );

  const startCameraWithIndex = useCallback(
    async (preferredIdx?: number) => {
      await stopCamera();
      hasScannedRef.current = false;
      setCameraError(null);
      setScanStatusMsg(null);

      // En navegadores móviles, la cámara en vivo requiere HTTPS o localhost
      if (
        typeof window !== 'undefined' &&
        !window.isSecureContext &&
        window.location.hostname !== 'localhost' &&
        window.location.hostname !== '127.0.0.1'
      ) {
        setCameraError(
          'El navegador bloquea la cámara en vivo porque la conexión es HTTP. Usa el botón "Foto del Código" aquí abajo o accede mediante HTTPS (Vercel).'
        );
        return;
      }

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          'Tu navegador no permite acceso a la cámara en vivo. Usa "Foto del Código" o ingresa el código manualmente.'
        );
        return;
      }

      try {
        const scanner = new Html5Qrcode('barcode-reader', {
          verbose: false,
          formatsToSupport: BARCODE_FORMATS,
          useBarCodeDetectorIfSupported: true,
          experimentalFeatures: {
            useBarCodeDetectorIfSupported: true,
          },
        });
        scannerRef.current = scanner;

        const buildScanConfig = (trackConstraint: MediaTrackConstraints) => ({
          fps: 15,
          qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
            const width = Math.max(200, Math.min(340, Math.floor(viewfinderWidth * 0.85)));
            const height = Math.max(110, Math.min(170, Math.floor(viewfinderHeight * 0.48)));
            return { width, height };
          },
          disableFlip: false,
          videoConstraints: {
            ...trackConstraint,
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });

        let availableCameras: CameraOption[] = [];
        try {
          const devices = await Html5Qrcode.getCameras();
          availableCameras = devices.map((d, i) => ({
            id: d.id,
            label: d.label || `Cámara ${i + 1}`,
          }));
          setCameras(availableCameras);
        } catch {
          availableCameras = [];
        }

        let started = false;

        // 1. Si el usuario eligió explícitamente cambiar a una cámara por índice
        if (preferredIdx !== undefined && availableCameras.length > 0) {
          const safeIdx = preferredIdx % availableCameras.length;
          setActiveCameraIdx(safeIdx);
          const camId = availableCameras[safeIdx].id;
          try {
            await scanner.start(
              camId,
              buildScanConfig({ deviceId: { exact: camId } }),
              (decodedText) => {
                handleDecoded(decodedText);
              },
              () => {}
            );
            started = true;
          } catch {
            started = false;
          }
        }

        // 2. Por defecto: exigir SIEMPRE cámara trasera ('environment') primero
        if (!started) {
          try {
            await scanner.start(
              { facingMode: { exact: 'environment' } },
              buildScanConfig({ facingMode: { exact: 'environment' } }),
              (decodedText) => {
                handleDecoded(decodedText);
              },
              () => {}
            );
            started = true;
          } catch {
            started = false;
          }
        }

        // 3. Fallback buscando explícitamente etiqueta de cámara trasera en getCameras()
        if (!started && availableCameras.length > 0) {
          const backIdx = availableCameras.findIndex((c) =>
            /back|rear|trasera|posterior|environment/i.test(c.label)
          );
          if (backIdx >= 0) {
            setActiveCameraIdx(backIdx);
            const camId = availableCameras[backIdx].id;
            try {
              await scanner.start(
                camId,
                buildScanConfig({ deviceId: { exact: camId } }),
                (decodedText) => {
                  handleDecoded(decodedText);
                },
                () => {}
              );
              started = true;
            } catch {
              started = false;
            }
          }
        }

        // 4. Fallback suave con facingMode 'environment' o cámara disponible (para PC/laptops sin cámara trasera)
        if (!started) {
          try {
            await scanner.start(
              { facingMode: 'environment' },
              buildScanConfig({ facingMode: 'environment' }),
              (decodedText) => {
                handleDecoded(decodedText);
              },
              () => {}
            );
            started = true;
          } catch {
            await scanner.start(
              { facingMode: 'user' },
              buildScanConfig({ facingMode: 'user' }),
              (decodedText) => {
                handleDecoded(decodedText);
              },
              () => {}
            );
            started = true;
          }
        }

        if (started) {
          setIsScanning(true);

          // Sincronizar lista de cámaras e índice activo después de obtener permisos
          try {
            const devices = availableCameras.length > 0 ? availableCameras : await Html5Qrcode.getCameras();
            if (devices.length > 0) {
              const mapped = devices.map((d, i) => ({
                id: d.id,
                label: d.label || `Cámara ${i + 1}`,
              }));
              setCameras(mapped);
              const activeDeviceId = scanner.getRunningTrackSettings()?.deviceId;
              if (activeDeviceId) {
                const foundIdx = mapped.findIndex((c) => c.id === activeDeviceId);
                if (foundIdx >= 0) setActiveCameraIdx(foundIdx);
              }
            }
          } catch {
            // Ignorar si no es posible leer settings de pista
          }

          // Intentar habilitar enfoque continuo si la cámara lo soporta
          try {
            await scanner.applyVideoConstraints({
              advanced: [{ focusMode: 'continuous' } as unknown as MediaTrackConstraintSet],
            });
          } catch {
            // No todos los navegadores soportan focusMode
          }
        }
      } catch (err: unknown) {
        console.warn('Camera access error:', err);
        setCameraError(
          'No se pudo iniciar la cámara en vivo (verifica permisos). Puedes usar "Foto del Código" o ingresarlo manualmente.'
        );
        await stopCamera();
      }
    },
    [handleDecoded, stopCamera]
  );

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setManualCode('');
      setCameraError(null);
      setScanStatusMsg(null);
      return;
    }

    hasScannedRef.current = false;
    const timer = setTimeout(() => {
      startCameraWithIndex();
    }, 250);

    return () => {
      clearTimeout(timer);
      stopCamera();
    };
  }, [isOpen, startCameraWithIndex, stopCamera]);

  const handleSwitchCamera = () => {
    if (cameras.length < 2) return;
    const nextIdx = (activeCameraIdx + 1) % cameras.length;
    startCameraWithIndex(nextIdx);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsProcessingFile(true);
    setCameraError(null);
    setScanStatusMsg('Analizando código de barras en la imagen...');

    try {
      const fileScanner = new Html5Qrcode('barcode-file-reader', {
        verbose: false,
        formatsToSupport: BARCODE_FORMATS,
        useBarCodeDetectorIfSupported: true,
        experimentalFeatures: {
          useBarCodeDetectorIfSupported: true,
        },
      });

      const result = await fileScanner.scanFileV2(file, false);
      try {
        fileScanner.clear();
      } catch {
        // Ignorar cleanup
      }

      if (result?.decodedText) {
        await handleDecoded(result.decodedText);
      } else {
        setScanStatusMsg(null);
        setCameraError('No se detectó ningún código de barras en la foto. Acércate más e intenta con buena luz.');
      }
    } catch {
      setScanStatusMsg(null);
      setCameraError(
        'No se pudo leer el código en esa imagen. Asegúrate de que las barras se vean nítidas y horizontales.'
      );
    } finally {
      setIsProcessingFile(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    await handleDecoded(manualCode);
  };

  const handleQuickSelect = async (code: string) => {
    await handleDecoded(code);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
              <Barcode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                {title}
              </h3>
              <p className="text-[11px] text-slate-500">
                {subtitle}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {cameras.length > 1 && (
              <button
                type="button"
                onClick={handleSwitchCamera}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                title="Cambiar cámara (Frontal / Trasera)"
              >
                <SwitchCamera className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Viewport de Cámara */}
        <div className="relative bg-slate-950 flex flex-col items-center justify-center min-h-[240px] max-h-[300px] overflow-hidden">
          <div id="barcode-reader" className="w-full" />
          <div id="barcode-file-reader" className="hidden" />

          {/* Línea láser guía sutil cuando está escaneando */}
          {isScanning && (
            <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
              <div className="w-56 h-0.5 bg-emerald-400/90 shadow-[0_0_8px_rgba(52,211,153,0.9)] animate-pulse" />
              <span className="mt-16 text-white text-[11px] bg-black/65 px-3 py-1 rounded-full font-medium">
                Mantén el código horizontal y con buena luz
              </span>
            </div>
          )}

          {cameraError && !isScanning && (
            <div className="p-5 text-center max-w-xs">
              <Camera className="w-10 h-10 text-slate-500 mx-auto mb-2" />
              <p className="text-xs text-amber-300 font-medium leading-relaxed">
                {cameraError}
              </p>
            </div>
          )}
        </div>

        {/* Controles de Foto / Manual / Códigos Rápidos */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900/60 overflow-y-auto space-y-3">
          {scanStatusMsg && (
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{scanStatusMsg}</span>
            </div>
          )}

          {cameraError && isScanning && (
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{cameraError}</span>
            </div>
          )}

          {/* Botón para escanear desde foto (ideal si la cámara web no enfoca o está en HTTP) */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessingFile}
              className="flex-1 py-2 px-3 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-98 disabled:opacity-50"
            >
              <ImagePlus className="w-4 h-4 text-emerald-400" />
              <span>{isProcessingFile ? 'Leyendo foto...' : 'Foto / Imagen del Código'}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleImageUpload}
              className="hidden"
            />
            {!isScanning && (
              <button
                type="button"
                onClick={() => startCameraWithIndex(activeCameraIdx)}
                className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold rounded-xl flex items-center gap-1"
                title="Reintentar cámara"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reintentar</span>
              </button>
            )}
          </div>

          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              placeholder="Escribe o pega el código (ej. 7750151...)"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-all active:scale-95"
            >
              Buscar
            </button>
          </form>

          {/* Quick test barcodes for Minimarket Teodos */}
          {productsList.length > 0 && (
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
          )}
        </div>
      </div>
    </div>
  );
};
