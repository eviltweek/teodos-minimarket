'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { InventoryService } from '@/lib/inventoryService';
import { formatCurrency, formatDate } from '@/lib/utils';
import { 
  TrendingUp, 
  ShieldAlert, 
  Lock, 
  Search, 
  Building2, 
  Calendar 
} from 'lucide-react';

export const CostHistoryView: React.FC = () => {
  const { profile } = useAuth();
  const isAdmin = profile?.rol_nombre === 'Administrador';

  const [history, setHistory] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const data = await InventoryService.getCostHistory();
      setHistory(data);
      setLoading(false);
    };
    if (isAdmin) {
      loadData();
    }
  }, [isAdmin]);

  // Si no es administrador, mostrar pantalla de restricción de seguridad
  if (!isAdmin) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 text-center shadow-sm">
        <div className="w-16 h-16 rounded-3xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-3 shadow-md shadow-amber-500/10">
          <Lock className="w-8 h-8" />
        </div>
        <h3 className="text-base font-black text-slate-900 dark:text-white mb-1">
          Módulo Restringido (HU 4)
        </h3>
        <p className="text-xs text-slate-500 max-w-xs mx-auto mb-4">
          El historial de precios de costo de compra e información de rentabilidad es confidencial y solo accesible para el <strong>Administrador</strong>.
        </p>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
          <span>Tu rol actual: {profile?.rol_nombre || 'Invitado'}</span>
        </div>
      </div>
    );
  }

  const filtered = history.filter(item =>
    item.productoNombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.codigoBarras.includes(searchTerm) ||
    item.proveedorNombre.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalInvertido = history.reduce((sum, item) => sum + (item.precioCosto * item.cantidadComprada), 0);
  const avgMargin = history.length > 0 
    ? (history.reduce((sum, item) => sum + item.margenPorcentaje, 0) / history.length).toFixed(1)
    : '0';
  const totalArticulos = history.reduce((sum, item) => sum + item.cantidadComprada, 0);

  return (
    <div className="space-y-4 pb-12">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-800 to-indigo-900 p-4 rounded-3xl text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-white/10 rounded-2xl backdrop-blur-sm">
              <TrendingUp className="w-5 h-5 text-purple-200" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-base font-extrabold tracking-tight">
                  Historial de Precios de Costo (HU 4)
                </h2>
                <span className="text-[10px] font-bold bg-amber-400 text-purple-950 px-2 py-0.2 rounded-full uppercase">
                  Solo Admin
                </span>
              </div>
              <p className="text-xs text-purple-200">
                Seguimiento de compras, evolución de costos y márgenes de ganancia
              </p>
            </div>
          </div>
        </div>

        {/* Métricas clave */}
        <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-white/15 text-center">
          <div className="bg-white/10 rounded-xl p-2 backdrop-blur-xs">
            <span className="text-[10px] uppercase text-purple-200 block font-semibold">Total Compras</span>
            <span className="text-xs sm:text-sm font-black">{formatCurrency(totalInvertido)}</span>
          </div>
          <div className="bg-white/10 rounded-xl p-2 backdrop-blur-xs">
            <span className="text-[10px] uppercase text-purple-200 block font-semibold">Margen Prom.</span>
            <span className="text-xs sm:text-sm font-black text-amber-300">{avgMargin}%</span>
          </div>
          <div className="bg-white/10 rounded-xl p-2 backdrop-blur-xs">
            <span className="text-[10px] uppercase text-purple-200 block font-semibold">Volumen Total</span>
            <span className="text-xs sm:text-sm font-black">{totalArticulos} un.</span>
          </div>
        </div>
      </div>

      {/* Buscador */}
      <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <Search className="w-4 h-4 text-slate-400 ml-1" />
        <input
          type="text"
          placeholder="Buscar producto o proveedor..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1 text-xs bg-transparent text-slate-900 dark:text-white focus:outline-none"
        />
        {searchTerm && (
          <button onClick={() => setSearchTerm('')} className="text-xs text-slate-400 hover:text-slate-600 px-2">
            Limpiar
          </button>
        )}
      </div>

      {/* Tabla / Tarjetas de Historial de Compras */}
      <div className="space-y-2">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Cargando historial de compras desde Supabase...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            No se encontraron registros de costos con los filtros aplicados.
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.movimientoId}
              className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
                    {item.productoNombre}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                    <Building2 className="w-3 h-3 text-slate-400" />
                    <span>{item.proveedorNombre}</span>
                    <span>•</span>
                    <Calendar className="w-3 h-3 text-slate-400 ml-1" />
                    <span>{formatDate(item.fecha)}</span>
                  </p>
                </div>

                <div className="text-right flex-shrink-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/50 px-2 py-0.5 rounded-full border border-purple-200 dark:border-purple-800">
                    +{item.margenPorcentaje}% margen
                  </span>
                </div>
              </div>

              {/* Detalle numérico del costo vs venta */}
              <div className="grid grid-cols-4 gap-1.5 bg-slate-50 dark:bg-slate-800/40 p-2 rounded-xl text-center text-[11px]">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Ingresó</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">
                    {item.cantidadComprada} un.
                  </span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">P. Costo</span>
                  <span className="font-extrabold text-slate-900 dark:text-white">
                    {formatCurrency(item.precioCosto)}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">P. Venta</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(item.precioVenta)}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Ganancia/un.</span>
                  <span className="font-extrabold text-indigo-600 dark:text-indigo-400">
                    {formatCurrency(item.precioVenta - item.precioCosto)}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
