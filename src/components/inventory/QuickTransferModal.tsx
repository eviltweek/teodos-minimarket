'use client';

import React, { useState, useEffect } from 'react';
import { ProductoConDetalle } from '@/types/database';
import { InventoryService } from '@/lib/inventoryService';
import { useAuth } from '@/context/AuthContext';
import { X, ArrowRightLeft, AlertCircle, Plus, Minus } from 'lucide-react';

interface QuickTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  product: ProductoConDetalle | null;
}

export const QuickTransferModal: React.FC<QuickTransferModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  product,
}) => {
  const { profile } = useAuth();
  const [cantidad, setCantidad] = useState<number>(6);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (product) {
      const maxAlmacen = Number(product.stock_almacen || 0);
      setCantidad(Math.min(maxAlmacen, 6));
      setErrorMsg(null);
    }
  }, [product, isOpen]);

  if (!isOpen || !product) return null;

  const currentGondola = Number(product.stock_gondola || 0);
  const currentAlmacen = Number(product.stock_almacen || 0);

  const handleTransfer = async () => {
    if (cantidad <= 0) {
      setErrorMsg('Ingresa una cantidad mayor a 0');
      return;
    }
    if (cantidad > currentAlmacen) {
      setErrorMsg(`Solo hay ${currentAlmacen} unidades disponibles en almacén`);
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await InventoryService.transferToGondola(
        product.id_producto,
        Number(cantidad),
        profile?.id_usuario || 'reponedor-teodos'
      );

      if (res.success) {
        onSuccess();
        onClose();
      } else {
        setErrorMsg(res.error || 'Error al trasladar');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error de conexión');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 animate-fade-in overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 my-auto">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
              <ArrowRightLeft className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                Poner en Góndola (Reposición)
              </h3>
              <p className="text-[10px] text-slate-500">
                Traslado de Almacén a piso de venta
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-full text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5">
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">
              {product.nombre}
            </h4>
            <p className="text-[10px] text-slate-500 font-mono">
              Cód: {product.codigo_barras}
            </p>
          </div>

          {errorMsg && (
            <div className="p-2.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-600 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Comparativa antes y después */}
          <div className="grid grid-cols-2 gap-2 text-center text-xs">
            <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <span className="text-[10px] text-slate-400 uppercase font-bold block">Almacén (Origen)</span>
              <span className="text-xs text-slate-500">{currentAlmacen} disp.</span>
              <p className="text-xs font-bold text-red-600 mt-1">
                Quedarán: {currentAlmacen - cantidad}
              </p>
            </div>

            <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
              <span className="text-[10px] text-emerald-600 uppercase font-bold block">Góndola (Destino)</span>
              <span className="text-xs text-slate-500">{currentGondola} ahora</span>
              <p className="text-xs font-bold text-emerald-600 mt-1">
                Pasará a: {currentGondola + cantidad}
              </p>
            </div>
          </div>

          {/* Selector de cantidad */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 text-center">
              Cantidad a trasladar ({product.unidades}):
            </label>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setCantidad(Math.max(1, cantidad - 1))}
                className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-slate-200 font-bold"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="number"
                min="1"
                max={currentAlmacen}
                value={cantidad}
                onChange={(e) => setCantidad(Number(e.target.value))}
                className="w-20 text-center py-2 text-base font-black rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setCantidad(Math.min(currentAlmacen, cantidad + 1))}
                className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-slate-200 font-bold"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Atajos de cantidad */}
            <div className="flex justify-center gap-1.5 pt-1">
              {[6, 12, currentAlmacen].filter(q => q > 0 && q <= currentAlmacen).map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCantidad(q)}
                  className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-600"
                >
                  {q === currentAlmacen ? 'Todo el almacén' : `+${q}`}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleTransfer}
            disabled={isSubmitting || currentAlmacen === 0}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white rounded-2xl font-bold text-xs shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            {isSubmitting ? (
              <span>Trasladando...</span>
            ) : (
              <>
                <ArrowRightLeft className="w-4 h-4" />
                <span>Confirmar Traslado de {cantidad} un.</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
