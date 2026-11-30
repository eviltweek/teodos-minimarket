'use client';

import React, { useState, useEffect } from 'react';
import { ProductoConDetalle } from '@/types/database';
import { InventoryService } from '@/lib/inventoryService';
import { useAuth } from '@/context/AuthContext';
import { 
  X, 
  ClipboardCheck, 
  CheckCircle2, 
  AlertTriangle, 
  TrendingDown, 
  TrendingUp 
} from 'lucide-react';

interface AuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  product: ProductoConDetalle | null;
}

export const AuditModal: React.FC<AuditModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  product,
}) => {
  const { profile } = useAuth();

  const [contadoGondola, setContadoGondola] = useState<number>(0);
  const [contadoAlmacen, setContadoAlmacen] = useState<number>(0);
  const [motivo, setMotivo] = useState('Recuento físico periódico');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusResult, setStatusResult] = useState<{ msg: string; success: boolean } | null>(null);

  useEffect(() => {
    if (product) {
      setContadoGondola(Number(product.stock_gondola || 0));
      setContadoAlmacen(Number(product.stock_almacen || 0));
      setStatusResult(null);
    }
  }, [product, isOpen]);

  if (!isOpen || !product) return null;

  const currentGondola = Number(product.stock_gondola || 0);
  const currentAlmacen = Number(product.stock_almacen || 0);
  const currentTotal = currentGondola + currentAlmacen;

  const difGondola = contadoGondola - currentGondola;
  const difAlmacen = contadoAlmacen - currentAlmacen;
  const difTotal = difGondola + difAlmacen;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setStatusResult(null);

    try {
      const res = await InventoryService.registerAudit({
        productoId: product.id_producto,
        stockGondolaContado: Number(contadoGondola),
        stockAlmacenContado: Number(contadoAlmacen),
        usuarioId: profile?.id_usuario || 'admin-teodos',
        motivoAjuste: motivo,
      });

      if (res.success) {
        setStatusResult({
          msg: `¡Auditoría guardada! Stock actualizado a ${contadoGondola + contadoAlmacen} unidades.`,
          success: true,
        });
        setTimeout(() => {
          onSuccess();
          onClose();
        }, 1200);
      } else {
        setStatusResult({
          msg: res.error || 'Error al guardar la auditoría',
          success: false,
        });
      }
    } catch (err: any) {
      setStatusResult({
        msg: err.message || 'Error de conexión',
        success: false,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 animate-fade-in overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 my-auto">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/30">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-400">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                Modo Auditoría (HU 6)
              </h3>
              <p className="text-[11px] text-slate-500">
                Ajuste de inventario físico y cálculo de descuadre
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Info Producto */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200/80 dark:border-slate-700">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-0.5">
              {product.nombre}
            </h4>
            <p className="text-[11px] text-slate-500 font-mono">
              Cód: {product.codigo_barras} • {product.unidades}
            </p>
          </div>

          {statusResult && (
            <div className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
              statusResult.success
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200'
                : 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200'
            }`}>
              {statusResult.success ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> : <AlertTriangle className="w-4 h-4 flex-shrink-0" />}
              <span>{statusResult.msg}</span>
            </div>
          )}

          {/* Comparativa: Stock en Sistema vs Conteo Físico Real */}
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {/* Góndola */}
              <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                  En Góndola
                </span>
                <p className="text-xs text-slate-500 mb-1.5">
                  Sistema: <strong className="text-slate-800 dark:text-slate-200">{currentGondola}</strong>
                </p>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Conteo Físico:
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={contadoGondola}
                  onChange={(e) => setContadoGondola(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                />
                <div className="mt-1.5 text-[11px] font-bold">
                  {difGondola === 0 ? (
                    <span className="text-slate-400">Sin descuadre</span>
                  ) : difGondola > 0 ? (
                    <span className="text-emerald-600 flex items-center gap-0.5">
                      <TrendingUp className="w-3 h-3" /> +{difGondola} sobrante
                    </span>
                  ) : (
                    <span className="text-red-600 flex items-center gap-0.5">
                      <TrendingDown className="w-3 h-3" /> {difGondola} faltante
                    </span>
                  )}
                </div>
              </div>

              {/* Almacén */}
              <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                  En Almacén
                </span>
                <p className="text-xs text-slate-500 mb-1.5">
                  Sistema: <strong className="text-slate-800 dark:text-slate-200">{currentAlmacen}</strong>
                </p>
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Conteo Físico:
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={contadoAlmacen}
                  onChange={(e) => setContadoAlmacen(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                />
                <div className="mt-1.5 text-[11px] font-bold">
                  {difAlmacen === 0 ? (
                    <span className="text-slate-400">Sin descuadre</span>
                  ) : difAlmacen > 0 ? (
                    <span className="text-emerald-600 flex items-center gap-0.5">
                      <TrendingUp className="w-3 h-3" /> +{difAlmacen} sobrante
                    </span>
                  ) : (
                    <span className="text-red-600 flex items-center gap-0.5">
                      <TrendingDown className="w-3 h-3" /> {difAlmacen} faltante
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Resumen General del Descuadre */}
            <div className={`p-3 rounded-2xl border text-xs flex items-center justify-between ${
              difTotal === 0
                ? 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                : difTotal > 0
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-800 dark:text-red-200'
            }`}>
              <div>
                <span className="font-bold block">Descuadre Total Calculado:</span>
                <span className="text-[11px] opacity-80">
                  {currentTotal} sistema → {contadoGondola + contadoAlmacen} físico
                </span>
              </div>
              <span className="text-sm font-black">
                {difTotal > 0 ? `+${difTotal}` : difTotal} un.
              </span>
            </div>

            {/* Motivo de Auditoría */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Motivo u Observación del Ajuste:
              </label>
              <select
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="Recuento físico periódico">Recuento físico periódico</option>
                <option value="Merma o producto vencido">Merma o producto vencido</option>
                <option value="Pérdida o rotura de empaque">Pérdida o rotura de empaque</option>
                <option value="Corrección de ingreso erróneo">Corrección de ingreso erróneo</option>
              </select>
            </div>
          </div>

          {/* Botón de Confirmación */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-purple-700 hover:bg-purple-800 active:scale-98 text-white rounded-2xl font-bold text-xs shadow-md shadow-purple-700/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <span>Guardando ajuste en Supabase...</span>
              ) : (
                <>
                  <ClipboardCheck className="w-4 h-4" />
                  <span>Sobrescribir Stock Físico y Cerrar Auditoría</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
