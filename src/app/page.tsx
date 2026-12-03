'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { BottomNav, ActiveTab } from '@/components/layout/BottomNav';
import { ProductCard } from '@/components/inventory/ProductCard';
import { BarcodeScannerModal } from '@/components/inventory/BarcodeScannerModal';
import { IncomeFormModal } from '@/components/inventory/IncomeFormModal';
import { AuditModal } from '@/components/audit/AuditModal';
import { QuickTransferModal } from '@/components/inventory/QuickTransferModal';
import { FaltantesList } from '@/components/inventory/FaltantesList';
import { PosCheckoutModal } from '@/components/sales/PosCheckoutModal';
import { CostHistoryView } from '@/components/reports/CostHistoryView';
import { DashboardView } from '@/components/reports/DashboardView';
import { AuthModal } from '@/components/auth/AuthModal';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { DatabaseDiagnosticModal } from '@/components/admin/DatabaseDiagnosticModal';
import { AddSupplierModal } from '@/components/suppliers/AddSupplierModal';
import { SuppliersList } from '@/components/suppliers/SuppliersList';

import { InventoryService } from '@/lib/inventoryService';
import { ProductoConDetalle, Proveedor } from '@/types/database';
import { useAuth } from '@/context/AuthContext';
import { findProductByBarcode } from '@/lib/utils';
import { 
  Search, 
  Barcode, 
  Package, 
  Layers, 
  Plus, 
  RefreshCw, 
  ArrowRightLeft,
  Store,
  AlertCircle
} from 'lucide-react';

export default function Home() {
  const { profile, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('inventario');

  // Ajustar pestaña por defecto según rol
  useEffect(() => {
    if (profile?.rol_nombre === 'Cajero') {
      setActiveTab('ventas');
    } else {
      setActiveTab('inventario');
    }
  }, [profile?.rol_nombre]);

  // Estado de Datos
  const [products, setProducts] = useState<ProductoConDetalle[]>([]);
  const [suppliers, setSuppliers] = useState<Proveedor[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtros de búsqueda en tiempo real
  const [searchQuery, setSearchQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'gondola' | 'almacen' | 'faltantes'>('all');

  // Estado de Modales
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannerTarget, setScannerTarget] = useState<'tab' | 'income'>('tab');
  const [isIncomeOpen, setIsIncomeOpen] = useState(false);
  const [isAuditOpen, setIsAuditOpen] = useState(false);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isDbSetupOpen, setIsDbSetupOpen] = useState(false);
  const [isAddSupplierOpen, setIsAddSupplierOpen] = useState(false);

  // Producto seleccionado y resultados de escaneo
  const [selectedProduct, setSelectedProduct] = useState<ProductoConDetalle | null>(null);
  const [incomeInitialBarcode, setIncomeInitialBarcode] = useState<string | null>(null);
  const [posScannedBarcode, setPosScannedBarcode] = useState<{ code: string; timestamp: number } | null>(null);
  const [incomeScannedBarcode, setIncomeScannedBarcode] = useState<{ code: string; timestamp: number } | null>(null);
  const [scanFeedbackMsg, setScanFeedbackMsg] = useState<{ text: string; barcode?: string } | null>(null);

  const openScanner = useCallback((target: 'tab' | 'income' = 'tab') => {
    setScanFeedbackMsg(null);
    setScannerTarget(target);
    setIsScannerOpen(true);
  }, []);

  // Cargar datos
  const loadData = useCallback(async () => {
    try {
      const [prods, sups] = await Promise.all([
        InventoryService.getProducts(),
        InventoryService.getSuppliers(),
      ]);
      setProducts(prods);
      setSuppliers(sups);
    } catch (err) {
      console.warn('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = () => {
    loadData();
  };

  // Manejador de Escaneo de Código de Barras
  const handleScanSuccess = useCallback((code: string) => {
    const cleanCode = code.trim();
    if (!cleanCode) return;

    // Si el escáner fue abierto desde el formulario de Ingreso (HU 3)
    if (scannerTarget === 'income') {
      setIncomeScannedBarcode({ code: cleanCode, timestamp: Date.now() });
      return;
    }

    // Si estamos en Caja / POS (HU 7), permanecer en Ventas y agregar directo al carrito
    if (activeTab === 'ventas') {
      setPosScannedBarcode({ code: cleanCode, timestamp: Date.now() });
      return;
    }

    const found = findProductByBarcode(products, cleanCode);

    if (activeTab === 'auditoria') {
      if (found) {
        setScanFeedbackMsg(null);
        setSelectedProduct(found);
        setIsAuditOpen(true);
      } else {
        setScanFeedbackMsg({
          text: `Código "${cleanCode}" no encontrado en el catálogo para auditar.`,
          barcode: cleanCode,
        });
      }
      return;
    }

    if (activeTab === 'ingreso') {
      setScanFeedbackMsg(null);
      if (found) {
        setSelectedProduct(found);
        setIncomeInitialBarcode(null);
      } else {
        setSelectedProduct(null);
        setIncomeInitialBarcode(cleanCode);
      }
      setIsIncomeOpen(true);
      return;
    }

    // Inventario (HU 1) u otra pestaña: ir a Inventario y mostrar el producto
    setActiveTab('inventario');
    setStockFilter('all');
    if (found) {
      setSearchQuery(found.codigo_barras);
      setScanFeedbackMsg(null);
    } else {
      setSearchQuery(cleanCode);
      setScanFeedbackMsg({
        text: `Código escaneado "${cleanCode}" aún no está registrado en el catálogo.`,
        barcode: cleanCode,
      });
    }
  }, [scannerTarget, activeTab, products]);

  // Acciones Rápidas
  const handleQuickTransfer = (product: ProductoConDetalle) => {
    setSelectedProduct(product);
    setIsTransferOpen(true);
  };

  const handleQuickIncome = (product: ProductoConDetalle) => {
    setSelectedProduct(product);
    setIsIncomeOpen(true);
  };

  const handleQuickAudit = (product: ProductoConDetalle) => {
    setSelectedProduct(product);
    setIsAuditOpen(true);
  };

  // Filtrado de productos para la vista HU 1
  const filteredProducts = products.filter(p => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || p.nombre?.toLowerCase().includes(q) || p.codigo_barras.includes(q);

    const gondola = Number(p.stock_gondola || 0);
    const almacen = Number(p.stock_almacen || 0);
    const total = gondola + almacen;

    let matchesFilter = true;
    if (stockFilter === 'gondola') matchesFilter = gondola > 0;
    if (stockFilter === 'almacen') matchesFilter = almacen > 0;
    if (stockFilter === 'faltantes') matchesFilter = total <= 3 || gondola === 0;

    return matchesSearch && matchesFilter;
  });

  // Métricas agregadas
  const totalGondolaStock = products.reduce((acc, p) => acc + Number(p.stock_gondola || 0), 0);
  const totalAlmacenStock = products.reduce((acc, p) => acc + Number(p.stock_almacen || 0), 0);
  const totalFaltantesCount = products.filter(p => (Number(p.total_stock || 0) <= 3 || Number(p.stock_gondola || 0) === 0)).length;

  // Pantalla de carga mientras se verifica la sesión en Supabase
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 flex flex-col items-center justify-center p-4 text-white">
        <div className="w-16 h-16 rounded-2xl bg-emerald-600 flex items-center justify-center mb-4 animate-pulse shadow-lg shadow-emerald-500/30">
          <Store className="w-8 h-8 text-white" />
        </div>
        <h2 className="text-lg font-black tracking-tight mb-1">Minimarket Teodos</h2>
        <p className="text-xs text-slate-400 mb-6">Verificando sesión en Supabase...</p>
        <RefreshCw className="w-6 h-6 animate-spin text-emerald-400" />
      </div>
    );
  }

  // Si no ha iniciado sesión, mostrar obligatoriamente la pantalla de acceso (Login / Registro con selección de Rol)
  if (!profile) {
    return (
      <AuthScreen onLoginSuccess={loadData} />
    );
  }

  return (
    <div className="min-h-screen bg-slate-100/60 dark:bg-slate-950 flex flex-col selection:bg-emerald-500 selection:text-white">
      {/* Barra de Navegación Superior */}
      <Navbar
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenDbSetup={() => setIsDbSetupOpen(true)}
        onRefreshData={handleRefresh}
        onGoToInventory={() => {
          setActiveTab('inventario');
          setSearchQuery('');
          setStockFilter('all');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Banner de Contexto ESAN y Rol */}
      <div className="bg-slate-900 text-slate-300 text-[11px] px-3 py-1.5 border-b border-slate-800">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <div 
            onClick={() => {
              setActiveTab('inventario');
              setSearchQuery('');
              setStockFilter('all');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-1.5 truncate cursor-pointer hover:opacity-85 transition-opacity"
            title="Ir a consulta de inventario"
          >
            <span className="font-semibold text-emerald-400">Minimarket Teodos</span>
            <span>•</span>
            <span className="truncate">Proyecto Final Innovación & Negocios Digitales (ESAN)</span>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <span className="text-slate-400">Usuario:</span>
            <span className="font-bold text-white">{profile?.nombre?.split(' ')[0] || 'Demo'}</span>
            <span className="text-emerald-400 font-semibold">({profile?.rol_nombre})</span>
          </div>
        </div>
      </div>

      {/* Contenido Principal con espaciado inferior suficiente para no solapar la barra fija en PC */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-3 sm:p-5 pb-36 sm:pb-44 md:pb-52">
        {/* TAB: INVENTARIO (HU 1) */}
        {activeTab === 'inventario' && (
          <div className="space-y-3.5">
            {/* Tarjetas de Resumen KPI */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-white dark:bg-slate-900 p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm text-center">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">
                  En Góndola
                </span>
                <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  {totalGondolaStock}
                </span>
                <span className="text-[10px] text-slate-400 block">Piso de venta</span>
              </div>

              <div className="bg-white dark:bg-slate-900 p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm text-center">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">
                  En Almacén
                </span>
                <span className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  {totalAlmacenStock}
                </span>
                <span className="text-[10px] text-slate-400 block">Reserva</span>
              </div>

              <div 
                onClick={() => setActiveTab('faltantes')}
                className="bg-white dark:bg-slate-900 p-2.5 rounded-2xl border border-rose-200 dark:border-rose-900/50 shadow-sm text-center cursor-pointer hover:bg-rose-50/50 transition-colors"
              >
                <span className="text-[10px] text-rose-600 font-semibold uppercase tracking-wider block">
                  Faltantes
                </span>
                <span className="text-base sm:text-lg font-black text-rose-600">
                  {totalFaltantesCount}
                </span>
                <span className="text-[10px] text-rose-500 font-bold block">Ver lista &gt;</span>
              </div>
            </div>

            {/* Barra de Búsqueda y Botón de Cámara */}
            <div className="bg-white dark:bg-slate-900 p-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center gap-2">
              <div className="flex-1 flex items-center gap-2 bg-slate-100 dark:bg-slate-800/80 px-3 py-2 rounded-xl">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar por nombre o código de barras..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 text-xs bg-transparent text-slate-900 dark:text-white focus:outline-none placeholder:text-slate-400"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="text-xs text-slate-400 hover:text-slate-600 px-1"
                  >
                    ×
                  </button>
                )}
              </div>

              {/* Botón de Escanear Código con la Cámara */}
              <button
                onClick={() => openScanner('tab')}
                className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/20 transition-all flex-shrink-0"
                title="Escanear con cámara"
              >
                <Barcode className="w-4 h-4" />
                <span className="hidden sm:inline">Escanear</span>
              </button>

              {/* Botón Nuevo Ingreso */}
              {(profile?.rol_nombre === 'Administrador' || profile?.rol_nombre === 'Reponedor') && (
                <button
                  onClick={() => {
                    setSelectedProduct(null);
                    setIncomeInitialBarcode(null);
                    setIsIncomeOpen(true);
                  }}
                  className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl transition-colors flex-shrink-0"
                  title="Ingreso de mercadería (HU 3)"
                >
                  <Plus className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Chips de Filtro Rápido */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
              <button
                onClick={() => setStockFilter('all')}
                className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap transition-colors ${
                  stockFilter === 'all'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                }`}
              >
                Todos ({products.length})
              </button>
              <button
                onClick={() => setStockFilter('gondola')}
                className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap transition-colors ${
                  stockFilter === 'gondola'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                }`}
              >
                En Góndola ({products.filter(p => Number(p.stock_gondola || 0) > 0).length})
              </button>
              <button
                onClick={() => setStockFilter('almacen')}
                className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap transition-colors ${
                  stockFilter === 'almacen'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                }`}
              >
                En Almacén ({products.filter(p => Number(p.stock_almacen || 0) > 0).length})
              </button>
              <button
                onClick={() => setStockFilter('faltantes')}
                className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap transition-colors ${
                  stockFilter === 'faltantes'
                    ? 'bg-rose-600 text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                }`}
              >
                Faltantes / Críticos ({totalFaltantesCount})
              </button>
            </div>

            {/* Listado de Productos */}
            {loading ? (
              <div className="p-12 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
                <RefreshCw className="w-6 h-6 animate-spin text-emerald-600" />
                <span>Cargando inventario de Minimarket Teodos...</span>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
                <Package className="w-10 h-10 text-slate-400 mx-auto mb-2 opacity-50" />
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-1">
                  No se encontraron productos
                </h4>
                <p className="text-xs text-slate-400 max-w-xs mx-auto mb-3">
                  Prueba cambiando el término de búsqueda o registra un nuevo producto en catálogo.
                </p>
                <button
                  onClick={() => {
                    setSelectedProduct(null);
                    setIncomeInitialBarcode(searchQuery.trim() || null);
                    setIsIncomeOpen(true);
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm"
                >
                  + Ingresar Nuevo Producto
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {filteredProducts.map((p) => (
                  <ProductCard
                    key={p.id_producto}
                    product={p}
                    onQuickTransfer={handleQuickTransfer}
                    onQuickIncome={handleQuickIncome}
                    onAudit={handleQuickAudit}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: VENTAS / POS (HU 7) */}
        {activeTab === 'ventas' && (
          <PosCheckoutModal
            products={products}
            onSaleComplete={loadData}
            onOpenScanner={() => openScanner('tab')}
            scannedBarcodeEvent={posScannedBarcode}
            onClearScannedBarcode={() => setPosScannedBarcode(null)}
          />
        )}

        {/* TAB: INGRESO DE MERCADERÍA (HU 3) */}
        {activeTab === 'ingreso' && (
          <div className="space-y-4">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 text-center shadow-sm">
              <div className="w-14 h-14 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto mb-3 shadow-md shadow-emerald-500/10">
                <Plus className="w-8 h-8" />
              </div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white mb-1">
                Ingreso de Mercadería y Compras (HU 3)
              </h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto mb-4">
                Registra la recepción de productos de proveedores, sube fotos a Supabase Storage y actualiza automáticamente el stock en almacén o góndola.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  onClick={() => openScanner('tab')}
                  className="px-5 py-3 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 active:scale-95 text-white rounded-2xl text-xs font-black shadow-md transition-all inline-flex items-center gap-2"
                >
                  <Barcode className="w-4 h-4 text-emerald-400" />
                  <span>Escanear Producto</span>
                </button>
                <button
                  onClick={() => {
                    setSelectedProduct(null);
                    setIncomeInitialBarcode(null);
                    setIsIncomeOpen(true);
                  }}
                  className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-2xl text-xs font-black shadow-lg shadow-emerald-600/25 transition-all inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Abrir Formulario de Ingreso</span>
                </button>
              </div>
            </div>

            {/* Acceso rápido a productos existentes para registrar compra */}
            <div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
                O selecciona un producto existente para sumar mercadería:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {products.slice(0, 6).map((p) => (
                  <button
                    key={p.id_producto}
                    onClick={() => handleQuickIncome(p)}
                    className="p-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 flex items-center justify-between text-left transition-colors group"
                  >
                    <div>
                      <h5 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-600">
                        {p.nombre}
                      </h5>
                      <span className="text-[11px] text-slate-400">
                        Stock actual: {p.total_stock} un. • Cód: {p.codigo_barras}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-1 rounded-xl">
                      + Ingresar
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB: FALTANTES (HU 2) */}
        {activeTab === 'faltantes' && (
          <FaltantesList
            products={products}
            suppliers={suppliers}
            onQuickTransfer={handleQuickTransfer}
            onIncomeProduct={handleQuickIncome}
          />
        )}

        {/* TAB: TRASLADO INTERNO (Almacén -> Góndola) */}
        {activeTab === 'traslado' && (
          <div className="space-y-3">
            <div className="bg-gradient-to-r from-teal-600 to-emerald-700 p-4 rounded-3xl text-white shadow-md">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-white/20 rounded-xl">
                  <ArrowRightLeft className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold tracking-tight">
                    Reposición de Góndolas en Piso de Venta
                  </h2>
                  <p className="text-xs text-teal-100">
                    Productos con reserva disponible en almacén para pasar a piso
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {products
                .filter(p => Number(p.stock_almacen || 0) > 0)
                .map(p => (
                  <div
                    key={p.id_producto}
                    className="p-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shadow-sm"
                  >
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                        {p.nombre}
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        En Almacén: <strong className="text-emerald-600">{p.stock_almacen}</strong> • En Góndola: {p.stock_gondola}
                      </p>
                    </div>
                    <button
                      onClick={() => handleQuickTransfer(p)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold rounded-xl transition-all shadow-sm flex items-center gap-1"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                      <span>Trasladar</span>
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* TAB: AUDITORÍA (HU 6) */}
        {activeTab === 'auditoria' && (
          <div className="space-y-3.5">
            <div className="bg-gradient-to-r from-purple-700 to-indigo-800 p-4 rounded-3xl text-white shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-white/20 rounded-xl">
                    <Layers className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold tracking-tight">
                      Modo Auditoría Física (HU 6)
                    </h2>
                    <p className="text-xs text-purple-200">
                      Recuento físico, cálculo de mermas y ajuste de descuadres
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => openScanner('tab')}
                  className="px-3 py-1.5 bg-white text-purple-900 rounded-xl text-xs font-bold shadow-sm flex items-center gap-1"
                >
                  <Barcode className="w-3.5 h-3.5" />
                  <span>Escanear</span>
                </button>
              </div>
            </div>

            {scanFeedbackMsg && (
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{scanFeedbackMsg.text}</span>
                </div>
                <button onClick={() => setScanFeedbackMsg(null)} className="font-bold px-1.5">×</button>
              </div>
            )}

            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Selecciona un producto para auditar stock físico:
              </span>
              {products.map(p => (
                <div
                  key={p.id_producto}
                  className="p-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shadow-sm"
                >
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      {p.nombre}
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Góndola: {p.stock_gondola} • Almacén: {p.stock_almacen} • Total: {p.total_stock} {p.unidades}
                    </p>
                  </div>
                  <button
                    onClick={() => handleQuickAudit(p)}
                    className="px-3 py-1.5 bg-purple-700 hover:bg-purple-800 active:scale-95 text-white text-xs font-bold rounded-xl transition-all shadow-sm"
                  >
                    Auditar Stock
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: PROVEEDORES */}
        {activeTab === 'proveedores' && (
          <SuppliersList
            suppliers={suppliers}
            products={products}
            onOpenAddSupplier={() => setIsAddSupplierOpen(true)}
          />
        )}

        {/* TAB: DASHBOARD DE STOCKS Y VENTAS */}
        {activeTab === 'dashboard' && (
          <DashboardView
            products={products}
            suppliers={suppliers}
            onGoToTab={(tab) => {
              setScanFeedbackMsg(null);
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {/* TAB: COSTOS (HU 4) - Solo Admin */}
        {activeTab === 'costos' && <CostHistoryView />}
      </main>

      {/* Navegación Inferior Móvil Fija */}
      <BottomNav
        activeTab={activeTab}
        onTabChange={(tab) => {
          setScanFeedbackMsg(null);
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        faltantesCount={totalFaltantesCount}
      />

      {/* Modales del Sistema */}
      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={handleScanSuccess}
        productsList={products}
        title={
          scannerTarget === 'income'
            ? 'Escanear Código para Ingreso'
            : activeTab === 'ventas'
            ? 'Escanear Producto para Cobrar'
            : activeTab === 'auditoria'
            ? 'Escanear Producto para Auditar'
            : 'Escanear Código de Barras'
        }
      />

      <IncomeFormModal
        isOpen={isIncomeOpen}
        onClose={() => {
          setIsIncomeOpen(false);
          setIncomeInitialBarcode(null);
        }}
        onSuccess={loadData}
        initialProduct={selectedProduct}
        initialBarcode={incomeInitialBarcode}
        productsList={products}
        suppliersList={suppliers}
        onOpenAddSupplier={() => setIsAddSupplierOpen(true)}
        onOpenScanner={() => openScanner('income')}
        scannedBarcodeEvent={incomeScannedBarcode}
        onClearScannedBarcode={() => setIncomeScannedBarcode(null)}
      />

      <AuditModal
        isOpen={isAuditOpen}
        onClose={() => setIsAuditOpen(false)}
        onSuccess={loadData}
        product={selectedProduct}
      />

      <QuickTransferModal
        isOpen={isTransferOpen}
        onClose={() => setIsTransferOpen(false)}
        onSuccess={loadData}
        product={selectedProduct}
      />

      <AddSupplierModal
        isOpen={isAddSupplierOpen}
        onClose={() => setIsAddSupplierOpen(false)}
        onSupplierCreated={(newSup) => {
          setSuppliers(prev => [newSup, ...prev]);
          loadData();
        }}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />

      <DatabaseDiagnosticModal
        isOpen={isDbSetupOpen}
        onClose={() => setIsDbSetupOpen(false)}
      />
    </div>
  );
}
