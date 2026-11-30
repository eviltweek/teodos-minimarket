'use client';

import React, { useState } from 'react';
import { ProductoConDetalle, Proveedor } from '@/types/database';
import { formatCurrency } from '@/lib/utils';
import { 
  AlertTriangle, 
  Copy, 
  Check, 
  ArrowRightLeft, 
  Send 
} from 'lucide-react';

interface FaltantesListProps {
  products: ProductoConDetalle[];
  suppliers: Proveedor[];
  onQuickTransfer: (product: ProductoConDetalle) => void;
  onIncomeProduct: (product: ProductoConDetalle) => void;
}

export const FaltantesList: React.FC<FaltantesListProps> = ({
  products,
  suppliers,
  onQuickTransfer,
  onIncomeProduct,
}) => {
  const [filterType, setFilterType] = useState<'all' | 'agotados' | 'gondola' | 'criticos'>('all');
  const [copied, setCopied] = useState(false);

  // Filtrar productos faltantes
  const faltantes = products.filter(p => {
    const total = Number(p.total_stock || 0);
    const gondola = Number(p.stock_gondola || 0);
    const almacen = Number(p.stock_almacen || 0);

    if (filterType === 'agotados') return total === 0;
    if (filterType === 'gondola') return gondola === 0 && almacen > 0;
    if (filterType === 'criticos') return total > 0 && total <= 3;
    
    // 'all' faltantes: agotados o góndola vacía o críticos
    return total <= 3 || gondola === 0;
  });

  // Generar reporte de texto para pedido a proveedores
  const generateOrderText = () => {
    const dateStr = new Date().toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
    let text = `🛒 *LISTA DE FALTANTES Y PEDIDO - MINIMARKET TEODOS*\n📅 Fecha: ${dateStr}\n\n`;

    if (faltantes.length === 0) {
      text += 'Todos los productos se encuentran con stock óptimo.\n';
      return text;
    }

    // Agrupar por proveedor
    const bySupplier: { [key: string]: ProductoConDetalle[] } = {};
    faltantes.forEach(p => {
      const sup = suppliers.find(s => s.id_proveedor === p.id_proveedor)?.razon_social || 'Varios / Otros';
      if (!bySupplier[sup]) bySupplier[sup] = [];
      bySupplier[sup].push(p);
    });

    Object.entries(bySupplier).forEach(([supName, prods]) => {
      text += `🏢 *PROVEEDOR: ${supName.toUpperCase()}*\n`;
      prods.forEach(p => {
        const gondola = Number(p.stock_gondola || 0);
        const almacen = Number(p.stock_almacen || 0);
        const total = gondola + almacen;
        const sugerido = total === 0 ? 24 : 12;
        text += `• ${p.nombre} (Cód: ${p.codigo_barras})\n   Stock actual: ${total} ${p.unidades} (Góndola: ${gondola}, Almacén: ${almacen})\n   👉 Sugerido a comprar: ${sugerido} un.\n`;
      });
      text += '\n';
    });

    text += `Emitido desde el Sistema Digital PWA Teodos`;
    return text;
  };

  const handleCopyOrder = () => {
    const text = generateOrderText();
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareWhatsApp = () => {
    const text = generateOrderText();
    const encoded = encodeURIComponent(text);
    window.open(`https://api.whatsapp.com/send?text=${encoded}`, '_blank');
  };

  return (
    <div className="space-y-3 pb-8">
      {/* Header del módulo */}
      <div className="bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-transparent p-4 rounded-3xl border border-amber-200/60 dark:border-amber-900/40">
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-amber-500 text-white shadow-md shadow-amber-500/20">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                Lista de Faltantes (HU 2)
              </h2>
              <p className="text-xs text-slate-500">
                Solución al cuaderno: seguimiento de quiebres de stock y pedidos
              </p>
            </div>
          </div>

          <span className="text-xs font-black px-2.5 py-1 rounded-full bg-rose-500 text-white shadow-sm">
            {faltantes.length} pendientes
          </span>
        </div>

        {/* Acciones de exportación directa a WhatsApp / Portapapeles */}
        <div className="flex gap-2 pt-2">
          <button
            onClick={handleShareWhatsApp}
            className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Compartir por WhatsApp</span>
          </button>
          <button
            onClick={handleCopyOrder}
            className="py-2 px-3 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copiado' : 'Copiar'}</span>
          </button>
        </div>
      </div>

      {/* Filtros de faltantes */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
        <button
          onClick={() => setFilterType('all')}
          className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap transition-colors ${
            filterType === 'all'
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
          }`}
        >
          Todos ({products.filter(p => (Number(p.total_stock || 0) <= 3 || Number(p.stock_gondola || 0) === 0)).length})
        </button>
        <button
          onClick={() => setFilterType('agotados')}
          className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap transition-colors ${
            filterType === 'agotados'
              ? 'bg-red-600 text-white'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
          }`}
        >
          Agotados 0 ({products.filter(p => Number(p.total_stock || 0) === 0).length})
        </button>
        <button
          onClick={() => setFilterType('gondola')}
          className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap transition-colors ${
            filterType === 'gondola'
              ? 'bg-amber-600 text-white'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
          }`}
        >
          Góndola vacía ({products.filter(p => Number(p.stock_gondola || 0) === 0 && Number(p.stock_almacen || 0) > 0).length})
        </button>
        <button
          onClick={() => setFilterType('criticos')}
          className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap transition-colors ${
            filterType === 'criticos'
              ? 'bg-orange-600 text-white'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
          }`}
        >
          Stock Crítico ≤3 ({products.filter(p => Number(p.total_stock || 0) > 0 && Number(p.total_stock || 0) <= 3).length})
        </button>
      </div>

      {/* Lista de productos en riesgo */}
      {faltantes.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 text-center">
          <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2">
            <Check className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-1">
            ¡Inventario Abastecido!
          </h3>
          <p className="text-xs text-slate-500">
            No hay productos agotados o críticos bajo el filtro seleccionado.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {faltantes.map((prod) => {
            const gondola = Number(prod.stock_gondola || 0);
            const almacen = Number(prod.stock_almacen || 0);
            const total = gondola + almacen;
            const sup = suppliers.find(s => s.id_proveedor === prod.id_proveedor);

            return (
              <div
                key={prod.id_producto}
                className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
                      {prod.nombre}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Cód: {prod.codigo_barras} • {prod.unidades} • Prov: {sup?.razon_social || 'No asignado'}
                    </p>
                  </div>

                  {total === 0 ? (
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400 border border-red-200 dark:border-red-800 flex-shrink-0">
                      Agotado
                    </span>
                  ) : gondola === 0 ? (
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400 border border-amber-200 dark:border-amber-800 flex-shrink-0">
                      En Almacén
                    </span>
                  ) : (
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-400 border border-orange-200 dark:border-orange-800 flex-shrink-0">
                      Crítico ({total})
                    </span>
                  )}
                </div>

                {/* Métricas de góndola y almacén */}
                <div className="flex items-center justify-between text-xs bg-slate-50 dark:bg-slate-800/40 p-2 rounded-xl">
                  <div className="flex items-center gap-3">
                    <span>
                      Góndola: <strong className={gondola === 0 ? 'text-red-600' : ''}>{gondola}</strong>
                    </span>
                    <span>
                      Almacén: <strong>{almacen}</strong>
                    </span>
                  </div>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                    P. Venta: {formatCurrency(Number(prod.precio_venta || 0))}
                  </span>
                </div>

                {/* Acciones de resolución inmediata */}
                <div className="flex gap-2">
                  {almacen > 0 && (
                    <button
                      onClick={() => onQuickTransfer(prod)}
                      className="flex-1 py-1.5 px-3 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 rounded-xl text-xs font-bold flex items-center justify-center gap-1 border border-emerald-200 dark:border-emerald-800 transition-all active:scale-95"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                      <span>Trasladar a Góndola ({almacen} disp.)</span>
                    </button>
                  )}
                  <button
                    onClick={() => onIncomeProduct(prod)}
                    className="py-1.5 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-all active:scale-95"
                  >
                    <span>+ Pedir a Proveedor</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
