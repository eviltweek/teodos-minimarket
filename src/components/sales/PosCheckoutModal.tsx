'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ProductoConDetalle } from '@/types/database';
import { InventoryService } from '@/lib/inventoryService';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, playScannerBeep, findProductByBarcode } from '@/lib/utils';
import { 
  ShoppingCart, 
  Trash2, 
  Plus, 
  Minus, 
  AlertCircle, 
  X, 
  Barcode, 
  QrCode, 
  CreditCard, 
  Banknote, 
  Receipt,
  CheckCircle2
} from 'lucide-react';

interface CartItem {
  product: ProductoConDetalle;
  quantity: number;
}

interface PosCheckoutModalProps {
  products: ProductoConDetalle[];
  onSaleComplete: () => void;
  onOpenScanner: () => void;
  scannedBarcodeEvent?: { code: string; timestamp: number } | null;
  onClearScannedBarcode?: () => void;
}

export const PosCheckoutModal: React.FC<PosCheckoutModalProps> = ({
  products,
  onSaleComplete,
  onOpenScanner,
  scannedBarcodeEvent,
  onClearScannedBarcode,
}) => {
  const { profile } = useAuth();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'EFECTIVO' | 'YAPE' | 'TARJETA'>('EFECTIVO');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scanSuccessMsg, setScanSuccessMsg] = useState<string | null>(null);
  const [completedSale, setCompletedSale] = useState<{ total: number; count: number; date: string } | null>(null);

  // Filtrar productos para agregar rápido
  const filteredProducts = products.filter(p => {
    const term = searchTerm.toLowerCase().trim();
    return (
      (p.nombre?.toLowerCase().includes(term) || p.codigo_barras.toLowerCase().includes(term)) &&
      Number(p.stock_gondola || 0) > 0
    );
  }).slice(0, 6);

  const addToCart = useCallback((product: ProductoConDetalle) => {
    setErrorMsg(null);
    playScannerBeep();
    const gondola = Number(product.stock_gondola || 0);

    setCart(prev => {
      const existing = prev.find(item => item.product.id_producto === product.id_producto);
      if (existing) {
        if (existing.quantity >= gondola) {
          setErrorMsg(`Stock máximo en góndola alcanzado (${gondola} un.) para ${product.nombre}`);
          return prev;
        }
        return prev.map(item =>
          item.product.id_producto === product.id_producto
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        return [...prev, { product, quantity: 1 }];
      }
    });
  }, []);

  // Procesar código escaneado con cámara dentro de POS
  useEffect(() => {
    if (!scannedBarcodeEvent?.code) return;

    const found = findProductByBarcode(products, scannedBarcodeEvent.code);
    if (found) {
      if (Number(found.stock_gondola || 0) > 0) {
        addToCart(found);
        setScanSuccessMsg(`Agregado a caja: ${found.nombre}`);
        setSearchTerm('');
      } else {
        setScanSuccessMsg(null);
        setErrorMsg(`"${found.nombre}" no tiene stock disponible en góndola (0 unidades). Traslada desde almacén primero.`);
      }
    } else {
      setScanSuccessMsg(null);
      setSearchTerm(scannedBarcodeEvent.code);
      setErrorMsg(`Código "${scannedBarcodeEvent.code}" no encontrado en el catálogo de Teodos.`);
    }

    onClearScannedBarcode?.();
  }, [scannedBarcodeEvent, products, addToCart, onClearScannedBarcode]);

  const updateQuantity = (productId: string, delta: number) => {
    setErrorMsg(null);
    setCart(prev =>
      prev
        .map(item => {
          if (item.product.id_producto === productId) {
            const newQty = item.quantity + delta;
            const gondola = Number(item.product.stock_gondola || 0);
            if (newQty > gondola) {
              setErrorMsg(`No puedes vender más de ${gondola} unidades (stock en piso).`);
              return item;
            }
            return { ...item, quantity: newQty };
          }
          return item;
        })
        .filter(item => item.quantity > 0)
    );
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id_producto !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setErrorMsg(null);
  };

  const totalAmount = cart.reduce((sum, item) => sum + (Number(item.product.precio_venta || 0) * item.quantity), 0);
  const totalItemsCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setIsProcessing(true);
    setErrorMsg(null);

    try {
      const saleItems = cart.map(item => ({
        productoId: item.product.id_producto,
        cantidad: item.quantity,
      }));

      const res = await InventoryService.registerSale(saleItems, profile?.id_usuario || 'cajero-teodos');

      if (res.success) {
        setCompletedSale({
          total: totalAmount,
          count: totalItemsCount,
          date: new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        });
        setCart([]);
        onSaleComplete();
      } else {
        setErrorMsg(res.error || 'No se pudo completar la venta');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error registrando la venta');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-4 pb-12">
      {/* Cabecera del POS */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-4 rounded-3xl text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
              <ShoppingCart className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight">
                Caja Registradora / Ventas (HU 7)
              </h2>
              <p className="text-xs text-emerald-100">
                Resta automática e inmediata de stock en góndola
              </p>
            </div>
          </div>
          <button
            onClick={onOpenScanner}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-emerald-800 rounded-xl text-xs font-bold shadow-md hover:bg-emerald-50 active:scale-95 transition-all"
          >
            <Barcode className="w-4 h-4" />
            <span>Escanear</span>
          </button>
        </div>
      </div>

      {/* Alerta de Venta Exitosa */}
      {completedSale && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded-3xl animate-fade-in shadow-sm">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-2xl bg-emerald-500 text-white shadow-md">
                <Receipt className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-black text-emerald-900 dark:text-emerald-200">
                  ¡Venta Cobrada con Éxito!
                </h4>
                <p className="text-xs text-emerald-700 dark:text-emerald-300">
                  Total: <strong>{formatCurrency(completedSale.total)}</strong> ({completedSale.count} productos) • {completedSale.date}
                </p>
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                  ✓ El stock en góndola se descontó automáticamente en Supabase.
                </p>
              </div>
            </div>
            <button
              onClick={() => setCompletedSale(null)}
              className="p-1 rounded-full text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {scanSuccessMsg && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
            <span>{scanSuccessMsg}</span>
          </div>
          <button onClick={() => setScanSuccessMsg(null)} className="text-emerald-500 hover:text-emerald-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-2xl text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Buscador rápido de producto para agregar al carrito */}
      <div className="bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
          Buscar o escanear producto para cobrar (Nombre o Código):
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="ej. Inca Kola, Gloria, 7750..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchTerm.trim()) {
                e.preventDefault();
                const exact = findProductByBarcode(products, searchTerm);
                if (exact && Number(exact.stock_gondola || 0) > 0) {
                  addToCart(exact);
                  setScanSuccessMsg(`Agregado a caja: ${exact.nombre}`);
                  setSearchTerm('');
                } else if (filteredProducts.length === 1) {
                  addToCart(filteredProducts[0]);
                  setSearchTerm('');
                }
              }
            }}
            className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="px-2 text-xs text-slate-400 hover:text-slate-600"
            >
              Limpiar
            </button>
          )}
          <button
            type="button"
            onClick={onOpenScanner}
            className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 flex-shrink-0 active:scale-95 transition-all"
            title="Escanear código de barras con cámara"
          >
            <Barcode className="w-4 h-4" />
            <span className="hidden sm:inline">Escanear</span>
          </button>
        </div>

        {/* Sugerencias rápidas */}
        {searchTerm && (
          <div className="mt-2 space-y-1 max-h-40 overflow-y-auto">
            {filteredProducts.length === 0 ? (
              <p className="text-xs text-slate-400 py-2 text-center">
                No se encontraron productos disponibles en góndola.
              </p>
            ) : (
              filteredProducts.map(p => (
                <button
                  key={p.id_producto}
                  onClick={() => {
                    addToCart(p);
                    setSearchTerm('');
                  }}
                  className="w-full text-left p-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-transparent hover:border-emerald-200 flex items-center justify-between transition-colors group"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-emerald-600">
                      {p.nombre}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Góndola: {p.stock_gondola} {p.unidades} • Cód: {p.codigo_barras}
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-emerald-600">
                    {formatCurrency(Number(p.precio_venta || 0))}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Carrito de Compra */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
            Productos en Caja ({cart.length})
          </span>
          {cart.length > 0 && (
            <button
              onClick={clearCart}
              className="text-[11px] text-red-500 hover:text-red-700 font-semibold"
            >
              Vaciar carrito
            </button>
          )}
        </div>

        {cart.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            <ShoppingCart className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="text-xs font-medium">El carrito de cobro está vacío</p>
            <p className="text-[11px] text-slate-400 mt-1">
              Escanea con la cámara o busca un producto arriba para comenzar a vender.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[300px] overflow-y-auto">
            {cart.map(item => {
              const unitPrice = Number(item.product.precio_venta || 0);
              const subtotal = unitPrice * item.quantity;
              const maxGondola = Number(item.product.stock_gondola || 0);

              return (
                <div key={item.product.id_producto} className="p-3 flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <h5 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {item.product.nombre}
                    </h5>
                    <p className="text-[10px] text-slate-400">
                      {formatCurrency(unitPrice)} c/u • Disp. góndola: {maxGondola}
                    </p>
                  </div>

                  {/* Selector de cantidad táctil */}
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1">
                    <button
                      onClick={() => updateQuantity(item.product.id_producto, -1)}
                      className="p-1 rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold text-slate-800 dark:text-white">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.product.id_producto, 1)}
                      className="p-1 rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right min-w-[60px]">
                    <span className="text-xs font-bold text-slate-900 dark:text-white block">
                      {formatCurrency(subtotal)}
                    </span>
                    <button
                      onClick={() => removeFromCart(item.product.id_producto)}
                      className="text-red-400 hover:text-red-600 p-0.5"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Resumen y Métodos de Pago */}
        {cart.length > 0 && (
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 space-y-3">
            {/* Selector de medio de pago común en Perú */}
            <div>
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                Método de Pago:
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('EFECTIVO')}
                  className={`py-2 px-1 rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 border transition-all ${
                    paymentMethod === 'EFECTIVO'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Banknote className="w-4 h-4" />
                  <span>Efectivo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('YAPE')}
                  className={`py-2 px-1 rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 border transition-all ${
                    paymentMethod === 'YAPE'
                      ? 'bg-purple-700 text-white border-purple-700 shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <QrCode className="w-4 h-4" />
                  <span>Yape / Plin</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('TARJETA')}
                  className={`py-2 px-1 rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 border transition-all ${
                    paymentMethod === 'TARJETA'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Tarjeta</span>
                </button>
              </div>
            </div>

            {/* Total */}
            <div className="flex items-center justify-between pt-1">
              <div>
                <span className="text-xs text-slate-500">Total a Cobrar</span>
                <p className="text-[11px] text-slate-400">({totalItemsCount} artículos)</p>
              </div>
              <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                {formatCurrency(totalAmount)}
              </span>
            </div>

            {/* Botón de Confirmar Venta */}
            <button
              onClick={handleCheckout}
              disabled={isProcessing}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white rounded-2xl font-black text-sm shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isProcessing ? (
                <span>Registrando venta y descontando stock...</span>
              ) : (
                <>
                  <Receipt className="w-4 h-4" />
                  <span>Cobrar Venta ({formatCurrency(totalAmount)})</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
