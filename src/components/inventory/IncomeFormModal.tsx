'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ProductoConDetalle, Proveedor, UbicacionAfectada } from '@/types/database';
import { InventoryService } from '@/lib/inventoryService';
import { useAuth } from '@/context/AuthContext';
import { findProductByBarcode, formatCurrency } from '@/lib/utils';
import { 
  X, 
  Camera, 
  Upload, 
  PackagePlus, 
  Building2, 
  CheckCircle2, 
  AlertCircle,
  AlertTriangle,
  Barcode
} from 'lucide-react';

interface IncomeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialProduct?: ProductoConDetalle | null;
  initialBarcode?: string | null;
  productsList: ProductoConDetalle[];
  suppliersList: Proveedor[];
  onOpenAddSupplier?: () => void;
  onOpenScanner?: () => void;
  scannedBarcodeEvent?: { code: string; timestamp: number } | null;
  onClearScannedBarcode?: () => void;
}

export const IncomeFormModal: React.FC<IncomeFormModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialProduct,
  initialBarcode,
  productsList,
  suppliersList,
  onOpenAddSupplier,
  onOpenScanner,
  scannedBarcodeEvent,
  onClearScannedBarcode,
}) => {
  const { profile } = useAuth();

  const [isNewProduct, setIsNewProduct] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [nombre, setNombre] = useState('');
  const [codigoBarras, setCodigoBarras] = useState('');
  const [unidades, setUnidades] = useState('Unidad');
  const [proveedorId, setProveedorId] = useState('');
  const [cantidad, setCantidad] = useState<number>(12);
  const [precioCosto, setPrecioCosto] = useState<number>(3.50);
  const [precioVenta, setPrecioVenta] = useState<number>(4.50);
  const [ubicacion, setUbicacion] = useState<UbicacionAfectada>('ALMACEN');
  
  // Manejo de fotos y Supabase Storage
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Manejador al cambiar de producto seleccionado en el dropdown
  const handleProductChange = useCallback((prodId: string) => {
    setSelectedProductId(prodId);
    const prod = productsList.find(p => p.id_producto === prodId);
    if (prod) {
      setNombre(prod.nombre || '');
      setCodigoBarras(prod.codigo_barras || '');
      setUnidades(prod.unidades || 'Unidad');
      setPrecioVenta(Number(prod.precio_venta || 0));
      if (prod.id_proveedor) setProveedorId(prod.id_proveedor);
      setPreviewUrl(prod.imagen_url || null);
    }
  }, [productsList]);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    if (initialProduct) {
      setIsNewProduct(false);
      setSelectedProductId(initialProduct.id_producto);
      setNombre(initialProduct.nombre || '');
      setCodigoBarras(initialProduct.codigo_barras || '');
      setUnidades(initialProduct.unidades || 'Unidad');
      setPrecioVenta(Number(initialProduct.precio_venta || 0));
      setProveedorId(initialProduct.id_proveedor || suppliersList[0]?.id_proveedor || '');
      setPreviewUrl(initialProduct.imagen_url || null);
    } else if (initialBarcode) {
      setIsNewProduct(true);
      setNombre('');
      setCodigoBarras(initialBarcode);
      setUnidades('Unidad');
      setPreviewUrl(null);
      setSelectedFile(null);
      setProveedorId(suppliersList[0]?.id_proveedor || '');
    } else if (productsList.length > 0 && !isNewProduct) {
      setSelectedProductId(productsList[0].id_producto);
      setPrecioVenta(Number(productsList[0].precio_venta || 0));
      setProveedorId(productsList[0].id_proveedor || suppliersList[0]?.id_proveedor || '');
      setPreviewUrl(productsList[0].imagen_url || null);
    }
  }, [initialProduct, initialBarcode, isOpen, productsList, suppliersList]);

  // Procesar escaneo realizado desde dentro del formulario de ingreso
  useEffect(() => {
    if (!isOpen || !scannedBarcodeEvent?.code) return;

    const code = scannedBarcodeEvent.code;
    const found = findProductByBarcode(productsList, code);
    if (found) {
      setIsNewProduct(false);
      handleProductChange(found.id_producto);
      setErrorMessage(null);
      setSuccessMessage(`Producto detectado en catálogo: ${found.nombre}`);
    } else {
      setIsNewProduct(true);
      setCodigoBarras(code);
      setErrorMessage(null);
      setSuccessMessage(`Código nuevo (${code}) capturado. Completa el nombre y datos del producto.`);
    }

    onClearScannedBarcode?.();
  }, [isOpen, scannedBarcodeEvent, productsList, handleProductChange, onClearScannedBarcode]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      const objUrl = URL.createObjectURL(file);
      setPreviewUrl(objUrl);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (cantidad <= 0) {
      setErrorMessage('La cantidad debe ser mayor a cero.');
      return;
    }

    if (precioCosto <= 0) {
      setErrorMessage('El precio de costo debe ser mayor a cero.');
      return;
    }

    if (!proveedorId) {
      setErrorMessage('Por favor selecciona el proveedor de la mercadería.');
      return;
    }

    if (isNewProduct && !nombre.trim()) {
      setErrorMessage('Ingresa el nombre del nuevo producto.');
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await InventoryService.registerIncome({
        productoId: isNewProduct ? undefined : selectedProductId,
        nombre: isNewProduct ? nombre : undefined,
        codigoBarras: isNewProduct ? codigoBarras : undefined,
        unidades: isNewProduct ? unidades : undefined,
        precioVenta: Number(precioVenta) > 0 ? Number(precioVenta) : undefined,
        proveedorId,
        cantidad: Number(cantidad),
        precioCosto: Number(precioCosto),
        ubicacion,
        imageFile: selectedFile,
        usuarioId: profile?.id_usuario || 'admin-teodos',
      });

      if (result.success) {
        setSuccessMessage(`¡Ingreso registrado! Se agregaron ${cantidad} unidades al stock.`);
        setTimeout(() => {
          onSuccess();
          onClose();
        }, 1200);
      } else {
        setErrorMessage(result.error || 'Ocurrió un error al registrar el ingreso.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error de conexión.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const currentSelected = productsList.find(p => p.id_producto === selectedProductId);
  const currentTotal = currentSelected ? Number(currentSelected.total_stock || 0) : 0;
  const projectedTotal = currentTotal + Number(cantidad || 0);

  const numericCosto = Number(precioCosto || 0);
  const numericVenta = Number(precioVenta || 0);
  const isVentaMenorAlCosto = numericCosto > 0 && numericVenta > 0 && numericVenta < numericCosto;
  const isVentaIgualAlCosto = numericCosto > 0 && numericVenta > 0 && numericVenta === numericCosto;
  const diferenciaPrecio = numericVenta - numericCosto;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 animate-fade-in overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 my-auto">
        {/* Cabecera */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/30">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
              <PackagePlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Ingreso de Mercadería (HU 3)
              </h3>
              <p className="text-xs text-slate-500">
                Recepción de proveedores con foto y actualización de stock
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

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {errorMessage && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2 animate-bounce">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Toggle entre Producto existente vs Nuevo */}
          <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setIsNewProduct(false)}
              className={`flex-1 py-1.5 rounded-lg transition-all ${
                !isNewProduct
                  ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Producto Existente
            </button>
            <button
              type="button"
              onClick={() => setIsNewProduct(true)}
              className={`flex-1 py-1.5 rounded-lg transition-all ${
                isNewProduct
                  ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              + Nuevo en Catálogo
            </button>
          </div>

          {!isNewProduct ? (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Seleccionar Producto
                </label>
                {onOpenScanner && (
                  <button
                    type="button"
                    onClick={onOpenScanner}
                    className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                  >
                    <Barcode className="w-3.5 h-3.5" />
                    <span>Escanear código</span>
                  </button>
                )}
              </div>
              <select
                value={selectedProductId}
                onChange={(e) => handleProductChange(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
              >
                {productsList.map((p) => (
                  <option key={p.id_producto} value={p.id_producto}>
                    {p.nombre} (Stock actual: {p.total_stock} {p.unidades})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-3 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200/80 dark:border-slate-700">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Nombre del Producto *
                </label>
                <input
                  type="text"
                  placeholder="ej. Galleta Morochas 6 pk"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Código de Barras
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      placeholder="775..."
                      value={codigoBarras}
                      onChange={(e) => setCodigoBarras(e.target.value)}
                      className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                    />
                    {onOpenScanner && (
                      <button
                        type="button"
                        onClick={onOpenScanner}
                        className="px-2.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl flex items-center justify-center flex-shrink-0 active:scale-95 transition-all"
                        title="Escanear código de barras con cámara"
                      >
                        <Barcode className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Presentación
                  </label>
                  <input
                    type="text"
                    placeholder="ej. Botella, Unidad, Kg"
                    value={unidades}
                    onChange={(e) => setUnidades(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Proveedor */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-slate-500" /> Proveedor de la Mercadería *
              </label>
              {onOpenAddSupplier && (
                <button
                  type="button"
                  onClick={onOpenAddSupplier}
                  className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5"
                >
                  + Nuevo Proveedor
                </button>
              )}
            </div>
            <select
              value={proveedorId}
              onChange={(e) => setProveedorId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
              required
            >
              <option value="">-- Seleccionar Proveedor --</option>
              {suppliersList.map((s) => (
                <option key={s.id_proveedor} value={s.id_proveedor}>
                  {s.razon_social}
                </option>
              ))}
            </select>
          </div>

          {/* Cantidad y Precios */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Cantidad a Ingresar *
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={cantidad}
                onChange={(e) => setCantidad(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Precio de Costo (S/) *
              </label>
              <input
                type="number"
                min="0.1"
                step="0.01"
                value={precioCosto}
                onChange={(e) => setPrecioCosto(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Precio de Venta Público (S/)
              </label>
              <input
                type="number"
                min="0.1"
                step="0.01"
                value={precioVenta}
                onChange={(e) => setPrecioVenta(Number(e.target.value))}
                className={`w-full px-3 py-2 text-xs rounded-xl border bg-white dark:bg-slate-800 font-bold transition-colors ${
                  isVentaMenorAlCosto
                    ? 'border-amber-500 ring-2 ring-amber-400/40 text-amber-700 dark:text-amber-300'
                    : 'border-slate-300 dark:border-slate-700 text-emerald-600'
                }`}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Destino en Tienda
              </label>
              <select
                value={ubicacion}
                onChange={(e) => setUbicacion(e.target.value as UbicacionAfectada)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
              >
                <option value="ALMACEN">Almacén (Reserva)</option>
                <option value="GONDOLA">Góndola (Piso de venta)</option>
              </select>
            </div>
          </div>

          {/* Warning no bloqueante si el precio de venta es menor o igual al costo */}
          {isVentaMenorAlCosto && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-2xl text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold">
                  Advertencia: El precio de venta ({formatCurrency(numericVenta)}) es menor al costo ({formatCurrency(numericCosto)})
                </p>
                <p className="text-[11px] text-amber-700 dark:text-amber-300 leading-snug">
                  Se generaría una pérdida de <strong>{formatCurrency(Math.abs(diferenciaPrecio))}</strong> por unidad. Puedes continuar y guardar el registro si es una oferta o liquidación.
                </p>
              </div>
            </div>
          )}

          {isVentaIgualAlCosto && (
            <div className="p-2.5 bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800 rounded-xl text-[11px] text-amber-800 dark:text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-500" />
              <span>
                Aviso: El precio de venta es igual al costo ({formatCurrency(numericCosto)}). El margen de ganancia sería 0%.
              </span>
            </div>
          )}

          {/* Carga de Fotos a Supabase Storage */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Camera className="w-3.5 h-3.5 text-emerald-600" /> Foto del Producto (Supabase Storage)
              </span>
              <span className="text-[10px] text-slate-400">Opcional</span>
            </label>

            <div className="flex items-center gap-3">
              <label className="cursor-pointer flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 border border-dashed border-slate-300 dark:border-slate-600 transition-colors">
                <Upload className="w-4 h-4 text-emerald-600" />
                <span>Tomar Foto / Subir</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {previewUrl && (
                <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-emerald-500 shadow-sm flex-shrink-0">
                  <img src={previewUrl} alt="Vista previa" className="w-full h-full object-cover" />
                </div>
              )}
            </div>
          </div>

          {/* Proyección matemática del stock (Requisito HU 3) */}
          <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 text-xs">
            <span className="font-bold text-emerald-800 dark:text-emerald-300 block mb-1">
              Actualización Matemática de Stock:
            </span>
            <div className="flex items-center justify-between text-slate-700 dark:text-slate-300 font-medium">
              <span>Stock Actual: <strong>{currentTotal}</strong></span>
              <span>+</span>
              <span>Ingreso: <strong>{cantidad}</strong> ({ubicacion})</span>
              <span>=</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-extrabold text-sm">
                {projectedTotal} un.
              </span>
            </div>
          </div>

          {/* Botón de Enviar */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white rounded-2xl font-bold text-sm shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <span>Guardando en Supabase...</span>
              ) : (
                <>
                  <PackagePlus className="w-4 h-4" />
                  <span>Confirmar Ingreso de Mercadería</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
