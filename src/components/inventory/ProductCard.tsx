'use client';

import React from 'react';
import { ProductoConDetalle } from '@/types/database';
import { formatCurrency } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { 
  Package, 
  Layers, 
  ArrowRightLeft, 
  AlertTriangle, 
  CheckCircle2, 
  Barcode, 
  Plus 
} from 'lucide-react';

interface ProductCardProps {
  product: ProductoConDetalle;
  onQuickTransfer: (product: ProductoConDetalle) => void;
  onQuickIncome?: (product: ProductoConDetalle) => void;
  onAudit?: (product: ProductoConDetalle) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onQuickTransfer,
  onQuickIncome,
  onAudit,
}) => {
  const { profile } = useAuth();
  const role = profile?.rol_nombre || 'Administrador';

  const gondola = Number(product.stock_gondola || 0);
  const almacen = Number(product.stock_almacen || 0);
  const total = gondola + almacen;

  // Estados de inventario
  const isAgotado = total === 0;
  const isGondolaVacia = gondola === 0 && almacen > 0;
  const isStockBajo = !isAgotado && !isGondolaVacia && (total <= 3 || gondola <= 2);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-3 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col gap-2.5">
      {/* Cabecera del producto */}
      <div className="flex gap-3 items-start">
        {/* Imagen del producto (Supabase Storage / Fallback) */}
        <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 flex-shrink-0 border border-slate-200/60 dark:border-slate-700">
          {product.imagen_url ? (
            <img
              src={product.imagen_url}
              alt={product.nombre || 'Producto'}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-400">
              <Package className="w-6 h-6" />
            </div>
          )}
          {isAgotado && (
            <div className="absolute inset-0 bg-red-600/80 backdrop-blur-[1px] flex items-center justify-center text-white text-[9px] font-extrabold uppercase tracking-wider text-center p-0.5">
              Agotado
            </div>
          )}
        </div>

        {/* Info central */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1 mb-0.5">
            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-0.5">
              <Barcode className="w-3 h-3" />
              {product.codigo_barras}
            </span>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
              {formatCurrency(Number(product.precio_venta || 0))}
            </span>
          </div>

          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight line-clamp-2">
            {product.nombre}
          </h4>

          <div className="flex items-center gap-2 mt-1">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
              {product.unidades || 'Unidad'}
            </span>

            {/* Badges de alerta de reposición */}
            {isGondolaVacia ? (
              <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                <AlertTriangle className="w-3 h-3" /> Reponer a Góndola
              </span>
            ) : isStockBajo ? (
              <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                Stock Bajo
              </span>
            ) : isAgotado ? (
              <span className="text-[10px] font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                Comprar a Proveedor
              </span>
            ) : (
              <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                <CheckCircle2 className="w-3 h-3" /> Óptimo
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Métricas de Stock: Góndola vs Almacén */}
      <div className="grid grid-cols-3 gap-1.5 bg-slate-50 dark:bg-slate-800/60 p-2 rounded-xl text-center border border-slate-100 dark:border-slate-800">
        <div>
          <span className="text-[10px] text-slate-500 uppercase font-semibold block">Góndola</span>
          <span className={`text-xs sm:text-sm font-bold ${gondola === 0 ? 'text-red-500 font-extrabold' : 'text-slate-900 dark:text-white'}`}>
            {gondola}
          </span>
        </div>
        <div>
          <span className="text-[10px] text-slate-500 uppercase font-semibold block">Almacén</span>
          <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
            {almacen}
          </span>
        </div>
        <div>
          <span className="text-[10px] text-slate-500 uppercase font-semibold block">Total</span>
          <span className={`text-xs sm:text-sm font-extrabold ${total === 0 ? 'text-red-600' : 'text-emerald-600 dark:text-emerald-400'}`}>
            {total}
          </span>
        </div>
      </div>

      {/* Botones de acción rápida en piso */}
      <div className="flex items-center gap-1.5 pt-0.5">
        {/* Traslado rápido a góndola si hay stock en almacén */}
        {almacen > 0 && (role === 'Reponedor' || role === 'Administrador') && (
          <button
            onClick={() => onQuickTransfer(product)}
            className="flex-1 py-1.5 px-2 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-all active:scale-95 border border-emerald-200/80 dark:border-emerald-800"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>Poner en Góndola</span>
          </button>
        )}

        {/* Ingreso rápido de mercadería */}
        {onQuickIncome && (role === 'Administrador' || role === 'Reponedor') && (
          <button
            onClick={() => onQuickIncome(product)}
            className="py-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-all active:scale-95"
            title="Ingreso de compras"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Ingreso</span>
          </button>
        )}

        {/* Auditoría / Conteo físico */}
        {onAudit && (role === 'Administrador' || role === 'Reponedor') && (
          <button
            onClick={() => onAudit(product)}
            className="py-1.5 px-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-all active:scale-95"
            title="Verificar stock físico (Auditoría)"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Auditar</span>
          </button>
        )}
      </div>
    </div>
  );
};
