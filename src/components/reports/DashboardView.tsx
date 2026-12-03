'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ProductoConDetalle, Proveedor, MovimientoInventario } from '@/types/database';
import { InventoryService } from '@/lib/inventoryService';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatDate } from '@/lib/utils';
import { ActiveTab } from '@/components/layout/BottomNav';
import {
  BarChart3,
  ShoppingBag,
  Package,
  AlertTriangle,
  TrendingUp,
  RefreshCw,
  ArrowRightLeft,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  Clock,
  CheckCircle2,
  Building2,
} from 'lucide-react';

interface DashboardViewProps {
  products: ProductoConDetalle[];
  suppliers: Proveedor[];
  onGoToTab: (tab: ActiveTab) => void;
}

type PeriodFilter = 'hoy' | '7d' | '30d' | 'todo';

export const DashboardView: React.FC<DashboardViewProps> = ({
  products,
  suppliers,
  onGoToTab,
}) => {
  const { profile } = useAuth();
  const isAdmin = profile?.rol_nombre === 'Administrador';

  const [movements, setMovements] = useState<MovimientoInventario[]>([]);
  const [movementsError, setMovementsError] = useState<string | null>(null);
  const [loadingMovements, setLoadingMovements] = useState(true);
  const [period, setPeriod] = useState<PeriodFilter>('todo');
  const [chartMode, setChartMode] = useState<'ventas' | 'actividad'>('ventas');

  const loadMovements = useCallback(async () => {
    setLoadingMovements(true);
    setMovementsError(null);
    try {
      const res = await InventoryService.getLiveMovements();
      setMovements(res.movements);
      if (res.error) {
        setMovementsError(res.error);
      }
    } finally {
      setLoadingMovements(false);
    }
  }, []);

  useEffect(() => {
    loadMovements();
  }, [loadMovements, products]);

  // Filtrar movimientos según el periodo seleccionado
  const filteredMovements = useMemo(() => {
    if (period === 'todo') return movements;

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const msPerDay = 24 * 60 * 60 * 1000;

    return movements.filter((m) => {
      const time = new Date(m.fecha_movimiento).getTime();
      if (Number.isNaN(time)) return false;
      if (period === 'hoy') return time >= startOfToday;
      if (period === '7d') return time >= now.getTime() - 7 * msPerDay;
      if (period === '30d') return time >= now.getTime() - 30 * msPerDay;
      return true;
    });
  }, [movements, period]);

  // Métricas de Stock en Tiempo Real
  const stockStats = useMemo(() => {
    let totalGondola = 0;
    let totalAlmacen = 0;
    let valorGondola = 0;
    let valorAlmacen = 0;
    let agotadosCount = 0;
    let gondolaVaciaCount = 0;
    let stockBajoCount = 0;
    let optimosCount = 0;

    for (const p of products) {
      const g = Number(p.stock_gondola || 0);
      const a = Number(p.stock_almacen || 0);
      const total = g + a;
      const precio = Number(p.precio_venta || 0);

      totalGondola += g;
      totalAlmacen += a;
      valorGondola += g * precio;
      valorAlmacen += a * precio;

      if (total <= 0) {
        agotadosCount++;
      } else if (g <= 0) {
        gondolaVaciaCount++;
      } else if (total <= 3 || g <= 2) {
        stockBajoCount++;
      } else {
        optimosCount++;
      }
    }

    const totalUnidades = totalGondola + totalAlmacen;
    const valorTotalVenta = valorGondola + valorAlmacen;
    const criticosTotal = agotadosCount + gondolaVaciaCount + stockBajoCount;
    const pctGondola = totalUnidades > 0 ? Math.round((totalGondola / totalUnidades) * 100) : 0;

    return {
      totalGondola,
      totalAlmacen,
      totalUnidades,
      valorGondola,
      valorAlmacen,
      valorTotalVenta,
      agotadosCount,
      gondolaVaciaCount,
      stockBajoCount,
      optimosCount,
      criticosTotal,
      pctGondola,
    };
  }, [products]);

  // Métricas de Ventas y Movimientos
  const salesStats = useMemo(() => {
    const productMap = new Map(products.map((p) => [p.id_producto, p]));
    const ventas = filteredMovements.filter((m) => m.tipo_movimiento === 'VENTA');
    const ingresos = filteredMovements.filter((m) => m.tipo_movimiento === 'INGRESO');

    let totalIngresosVenta = 0;
    let totalUnidadesVendidas = 0;
    const byProduct = new Map<
      string,
      { id: string; nombre: string; unidades: number; monto: number; stockGondola: number }
    >();

    for (const v of ventas) {
      const qty = Math.abs(Number(v.cantidad || 0));
      const prod = (v.id_producto ? productMap.get(v.id_producto) : undefined) || v.producto;
      const precioUnit = Number(prod?.precio_venta || 0);
      const monto = qty * precioUnit;

      totalUnidadesVendidas += qty;
      totalIngresosVenta += monto;

      const prodId = v.id_producto || prod?.id_producto || 'unknown';
      const existing = byProduct.get(prodId);
      if (existing) {
        existing.unidades += qty;
        existing.monto += monto;
      } else {
        byProduct.set(prodId, {
          id: prodId,
          nombre: prod?.nombre || 'Producto',
          unidades: qty,
          monto,
          stockGondola: Number(prod?.stock_gondola || 0),
        });
      }
    }

    const topSelling = Array.from(byProduct.values())
      .sort((a, b) => b.unidades - a.unidades || b.monto - a.monto)
      .slice(0, 5);

    let totalUnidadesIngresadas = 0;
    let totalCompraCosto = 0;
    for (const ing of ingresos) {
      const qty = Math.abs(Number(ing.cantidad || 0));
      totalUnidadesIngresadas += qty;
      totalCompraCosto += qty * Number(ing.precio_costo || 0);
    }

    const ticketPromedioUnitario =
      ventas.length > 0 ? totalIngresosVenta / ventas.length : 0;

    return {
      ventasCount: ventas.length,
      totalIngresosVenta,
      totalUnidadesVendidas,
      topSelling,
      ingresosCount: ingresos.length,
      totalUnidadesIngresadas,
      totalCompraCosto,
      ticketPromedioUnitario,
    };
  }, [filteredMovements, products]);

  // Serie diaria de ventas y actividad (últimos 7 días) para gráfico visual
  const last7DaysChart = useMemo(() => {
    const productMap = new Map(products.map((p) => [p.id_producto, p]));
    const days: {
      key: string;
      label: string;
      monto: number;
      unidadesVendidas: number;
      unidadesTotales: number;
      movimientosCount: number;
    }[] = [];
    const now = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const label = d.toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric' });
      days.push({
        key,
        label,
        monto: 0,
        unidadesVendidas: 0,
        unidadesTotales: 0,
        movimientosCount: 0,
      });
    }

    const dayMap = new Map(days.map((d) => [d.key, d]));

    for (const m of movements) {
      const d = new Date(m.fecha_movimiento);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const bucket = dayMap.get(key);
      if (!bucket) continue;

      const qty = Math.abs(Number(m.cantidad || 0));
      bucket.movimientosCount += 1;
      bucket.unidadesTotales += qty;

      if (m.tipo_movimiento === 'VENTA') {
        const prod = (m.id_producto ? productMap.get(m.id_producto) : undefined) || m.producto;
        bucket.unidadesVendidas += qty;
        bucket.monto += qty * Number(prod?.precio_venta || 0);
      }
    }

    const maxMonto = Math.max(...days.map((d) => d.monto), 1);
    const maxUnidadesTotales = Math.max(...days.map((d) => d.unidadesTotales), 1);
    return { days, maxMonto, maxUnidadesTotales };
  }, [movements, products]);

  // Productos con mayor urgencia de atención
  const urgentProducts = useMemo(() => {
    return [...products]
      .filter((p) => Number(p.stock_gondola || 0) <= 2 || Number(p.total_stock || 0) <= 3)
      .sort((a, b) => Number(a.stock_gondola || 0) - Number(b.stock_gondola || 0))
      .slice(0, 5);
  }, [products]);

  const getMovementBadge = (tipo?: string | null) => {
    switch (tipo) {
      case 'VENTA':
        return {
          label: 'Venta',
          classes: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
          icon: ArrowUpRight,
        };
      case 'INGRESO':
        return {
          label: 'Ingreso',
          classes: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
          icon: ArrowDownRight,
        };
      case 'TRASLADO_GONDOLA':
        return {
          label: 'Traslado',
          classes: 'bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300',
          icon: ArrowRightLeft,
        };
      default:
        return {
          label: tipo || 'Auditoría',
          classes: 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
          icon: Layers,
        };
    }
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Cabecera Ejecutiva del Dashboard */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900 p-4 sm:p-5 rounded-3xl text-white shadow-lg border border-slate-700/60">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/20 border border-emerald-400/30 rounded-2xl">
              <BarChart3 className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight">
                Dashboard de Stocks y Ventas
              </h2>
              <p className="text-xs text-slate-300">
                Resumen ejecutivo en vivo • {products.length} productos y {suppliers.length} proveedores
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadMovements}
            disabled={loadingMovements}
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingMovements ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>

        {/* Filtro rápido de periodo */}
        <div className="flex flex-wrap gap-1.5 mt-4 pt-3 border-t border-white/10">
          {(
            [
              { id: 'hoy', label: 'Hoy' },
              { id: '7d', label: 'Últimos 7 días' },
              { id: '30d', label: 'Últimos 30 días' },
              { id: 'todo', label: 'Todo el historial' },
            ] as { id: PeriodFilter; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPeriod(item.id)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all ${
                period === item.id
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {movementsError && (
        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-2xl text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-600" />
          <span>
            No se pudieron leer los movimientos en Supabase: <strong>{movementsError}</strong>. Si iniciaste en modo demo sin contraseña real, inicia sesión con un usuario registrado para consultar datos protegidos por RLS.
          </span>
        </div>
      )}

      {/* 4 Tarjetas KPI Principales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {/* KPI 1: Ventas */}
        <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Ingresos por Ventas
            </span>
            <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <p className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400">
            {formatCurrency(salesStats.totalIngresosVenta)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {salesStats.totalUnidadesVendidas} un. en {salesStats.ventasCount} ítems vendidos
          </p>
        </div>

        {/* KPI 2: Valorización del Stock */}
        <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Valor Stock (P. Venta)
            </span>
            <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
            {formatCurrency(stockStats.valorTotalVenta)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
            Góndola: {formatCurrency(stockStats.valorGondola)}
          </p>
        </div>

        {/* KPI 3: Unidades en Tienda */}
        <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Stock Total Físico
            </span>
            <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <p className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
            {stockStats.totalUnidades} <span className="text-xs font-bold text-slate-400">un.</span>
          </p>
          <div className="mt-1.5">
            <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex">
              <div
                className="bg-emerald-500 h-full"
                style={{ width: `${stockStats.pctGondola}%` }}
              />
              <div
                className="bg-blue-500 h-full"
                style={{ width: `${100 - stockStats.pctGondola}%` }}
              />
            </div>
            <p className="text-[10px] text-slate-500 mt-1">
              {stockStats.totalGondola} góndola • {stockStats.totalAlmacen} almacén
            </p>
          </div>
        </div>

        {/* KPI 4: Alertas de Stock */}
        <button
          type="button"
          onClick={() => onGoToTab('faltantes')}
          className="text-left bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-rose-200 dark:border-rose-900/50 shadow-sm hover:border-rose-400 transition-colors"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
              Alertas de Stock
            </span>
            <div className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-lg sm:text-xl font-black text-rose-600">
            {stockStats.criticosTotal} <span className="text-xs font-bold">prod.</span>
          </p>
          <p className="text-[11px] text-rose-500 font-medium mt-0.5">
            {stockStats.agotadosCount} agotados • {stockStats.gondolaVaciaCount} sin góndola
          </p>
        </button>
      </div>

      {/* Resumen de Ingresos de Compras (Visible monto de inversión solo para Admin por HU 4) */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Abastecimiento e Ingresos de Mercadería
            </p>
            <p className="text-[11px] text-slate-500">
              {salesStats.totalUnidadesIngresadas} unidades recibidas en {salesStats.ingresosCount} lotes
              {isAdmin && ` • Inversión: ${formatCurrency(salesStats.totalCompraCosto)}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onGoToTab('ventas')}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
          >
            Ir a Caja (POS)
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onGoToTab('costos')}
              className="px-3 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200 dark:bg-purple-950/60 text-purple-800 dark:text-purple-200 text-xs font-bold transition-colors"
            >
              Ver Costos (HU 4)
            </button>
          )}
        </div>
      </div>

      {/* Gráfico de Ventas Últimos 7 Días + Salud de Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Gráfico de barras de ventas / movimientos últimos 7 días */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {chartMode === 'ventas'
                  ? 'Ventas de los Últimos 7 Días'
                  : 'Actividad de Inventario (7 Días)'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {chartMode === 'ventas'
                  ? 'Monto cobrado por día según movimientos de tipo VENTA en caja'
                  : 'Unidades movilizadas por día (ventas, ingresos, traslados y auditorías)'}
              </p>
            </div>
            <div className="flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setChartMode('ventas')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  chartMode === 'ventas'
                    ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                Ventas (S/)
              </button>
              <button
                type="button"
                onClick={() => setChartMode('actividad')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  chartMode === 'actividad'
                    ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                Movimientos
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end pt-3 pb-1 px-1">
            {last7DaysChart.days.map((day) => {
              const value = chartMode === 'ventas' ? day.monto : day.unidadesTotales;
              const maxVal =
                chartMode === 'ventas' ? last7DaysChart.maxMonto : last7DaysChart.maxUnidadesTotales;
              const heightPct = value > 0 ? Math.max(14, Math.round((value / maxVal) * 100)) : 5;

              return (
                <div key={day.key} className="flex flex-col items-center gap-1">
                  <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 truncate max-w-full">
                    {value > 0
                      ? chartMode === 'ventas'
                        ? `S/${day.monto.toFixed(0)}`
                        : `${day.unidadesTotales}u`
                      : '—'}
                  </span>
                  <div className="w-full max-w-[38px] h-28 flex items-end justify-center">
                    <div
                      className={`w-full rounded-t-xl transition-all ${
                        value > 0
                          ? chartMode === 'ventas'
                            ? 'bg-gradient-to-t from-emerald-600 to-teal-400 shadow-sm'
                            : 'bg-gradient-to-t from-blue-600 to-indigo-400 shadow-sm'
                          : 'bg-slate-100 dark:bg-slate-800'
                      }`}
                      style={{ height: `${heightPct}%` }}
                      title={`${day.label}: ${formatCurrency(day.monto)} (${day.unidadesVendidas} un. vendidas, ${day.movimientosCount} mov.)`}
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 capitalize text-center leading-tight">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Estado de Salud del Catálogo */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mb-0.5">
              Salud del Inventario
            </h3>
            <p className="text-[11px] text-slate-500 mb-3">
              Distribución de {products.length} productos activos
            </p>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" /> Stock Óptimo
                </span>
                <span className="font-black text-slate-900 dark:text-white">{stockStats.optimosCount}</span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="w-4 h-4" /> Stock Bajo
                </span>
                <span className="font-black text-slate-900 dark:text-white">{stockStats.stockBajoCount}</span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-orange-600 dark:text-orange-400">
                  <ArrowRightLeft className="w-4 h-4" /> Góndola Vacía
                </span>
                <span className="font-black text-slate-900 dark:text-white">{stockStats.gondolaVaciaCount}</span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="w-4 h-4" /> Agotado Total (0)
                </span>
                <span className="font-black text-slate-900 dark:text-white">{stockStats.agotadosCount}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onGoToTab('faltantes')}
            className="mt-4 w-full py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-bold transition-colors"
          >
            Revisar Faltantes y Pedidos
          </button>
        </div>
      </div>

      {/* Top Productos Más Vendidos + Reposición Urgente */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Top Vendidos */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Productos Más Vendidos
            </h3>
            <span className="text-[11px] text-slate-400 font-semibold">Top 5</span>
          </div>

          {salesStats.topSelling.length === 0 ? (
            <div className="p-6 text-center bg-slate-50 dark:bg-slate-800/40 rounded-2xl">
              <ShoppingBag className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Aún no hay ventas registradas en este periodo
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5 mb-3">
                Registra un cobro en Caja (HU 7) para ver el ranking en tiempo real.
              </p>
              <button
                type="button"
                onClick={() => onGoToTab('ventas')}
                className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold"
              >
                Abrir Caja / POS
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {salesStats.topSelling.map((item, idx) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white text-xs font-black flex items-center justify-center flex-shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {item.nombre}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.unidades} un. vendidas • Quedan {item.stockGondola} en góndola
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 flex-shrink-0">
                    {formatCurrency(item.monto)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Productos con Reposición Urgente */}
        <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Reposición Prioritaria
            </h3>
            <button
              type="button"
              onClick={() => onGoToTab('inventario')}
              className="text-[11px] font-bold text-emerald-600 hover:underline"
            >
              Ver todo el stock
            </button>
          </div>

          {urgentProducts.length === 0 ? (
            <div className="p-6 text-center bg-emerald-50/50 dark:bg-emerald-950/20 rounded-2xl">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-1.5" />
              <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                ¡Todo el stock está abastecido!
              </p>
              <p className="text-[11px] text-emerald-600/80 mt-0.5">
                No hay productos críticos ni agotados en góndola.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {urgentProducts.map((p) => {
                const g = Number(p.stock_gondola || 0);
                const a = Number(p.stock_almacen || 0);
                const canTransfer = g <= 2 && a > 0;
                return (
                  <div
                    key={p.id_producto}
                    className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {p.nombre}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Góndola: <strong className="text-rose-600">{g}</strong> • Almacén:{' '}
                        <strong className="text-blue-600">{a}</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onGoToTab(canTransfer ? 'traslado' : 'faltantes')}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex-shrink-0 ${
                        canTransfer
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                      }`}
                    >
                      {canTransfer ? 'Pasar a Góndola' : 'Pedir Compra'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Últimos Movimientos del Kardex */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400" />
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Últimos Movimientos de Inventario
            </h3>
          </div>
          <span className="text-[11px] text-slate-400">
            {filteredMovements.length} registrados
          </span>
        </div>

        {filteredMovements.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">
            No hay movimientos registrados para el filtro seleccionado.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredMovements.slice(0, 8).map((mov) => {
              const badge = getMovementBadge(mov.tipo_movimiento);
              const Icon = badge.icon;
              const prod = products.find((p) => p.id_producto === mov.id_producto) || mov.producto;
              return (
                <div
                  key={mov.id_movimiento}
                  className="py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`p-1.5 rounded-xl flex-shrink-0 ${badge.classes}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 dark:text-slate-200 truncate">
                        {prod?.nombre || 'Producto'}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {badge.label} • {mov.ubicacion_afectada || 'TIENDA'} • {formatDate(mov.fecha_movimiento)}
                      </p>
                    </div>
                  </div>
                  <span className="font-black text-slate-900 dark:text-white flex-shrink-0">
                    {mov.tipo_movimiento === 'VENTA' ? '-' : '+'}
                    {Math.abs(Number(mov.cantidad || 0))} un.
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
