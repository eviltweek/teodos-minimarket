'use client';

import React, { useState } from 'react';
import { Proveedor, ProductoConDetalle } from '@/types/database';
import { 
  Building2, 
  Phone, 
  Mail, 
  User, 
  Plus, 
  Search, 
  ExternalLink,
  MessageCircle,
  Package
} from 'lucide-react';

interface SuppliersListProps {
  suppliers: Proveedor[];
  products: ProductoConDetalle[];
  onOpenAddSupplier: () => void;
}

export const SuppliersList: React.FC<SuppliersListProps> = ({
  suppliers,
  products,
  onOpenAddSupplier,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = suppliers.filter(s => {
    const term = searchTerm.toLowerCase();
    return (
      s.razon_social.toLowerCase().includes(term) ||
      (s.nombre_contacto && s.nombre_contacto.toLowerCase().includes(term)) ||
      (s.telefono && s.telefono.includes(term))
    );
  });

  return (
    <div className="space-y-3.5 pb-12">
      {/* Cabecera */}
      <div className="bg-gradient-to-r from-blue-700 to-indigo-800 p-4 rounded-3xl text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-white/10 rounded-2xl backdrop-blur-sm">
              <Building2 className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight">
                Directorio de Proveedores
              </h2>
              <p className="text-xs text-blue-200">
                Gestión de distribuidores registrados en Supabase
              </p>
            </div>
          </div>

          <button
            onClick={onOpenAddSupplier}
            className="px-3.5 py-2 bg-white hover:bg-blue-50 text-blue-800 text-xs font-bold rounded-xl shadow-md transition-all active:scale-95 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>+ Nuevo</span>
          </button>
        </div>
      </div>

      {/* Buscador */}
      <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <Search className="w-4 h-4 text-slate-400 ml-1" />
        <input
          type="text"
          placeholder="Buscar proveedor por empresa, contacto o teléfono..."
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

      {/* Listado de Proveedores */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
            <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-2 opacity-50" />
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-1">
              No se encontraron proveedores
            </h4>
            <p className="text-xs text-slate-400 max-w-xs mx-auto mb-3">
              Puedes agregar un nuevo distribuidor haciendo clic en el botón inferior.
            </p>
            <button
              onClick={onOpenAddSupplier}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm"
            >
              + Agregar Primer Proveedor
            </button>
          </div>
        ) : (
          filtered.map((s) => {
            const productCount = products.filter(p => p.id_proveedor === s.id_proveedor).length;
            const cleanPhone = s.telefono ? s.telefono.replace(/[^0-9]/g, '') : '';

            return (
              <div
                key={s.id_proveedor}
                className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                      {s.razon_social}
                    </h4>
                    {s.nombre_contacto && (
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>Contacto: {s.nombre_contacto}</span>
                      </p>
                    )}
                  </div>

                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800 flex items-center gap-1 flex-shrink-0">
                    <Package className="w-3 h-3" />
                    <span>{productCount} productos</span>
                  </span>
                </div>

                {/* Datos de contacto */}
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                  {s.telefono && (
                    <div className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-mono">{s.telefono}</span>
                    </div>
                  )}

                  {s.email && (
                    <div className="flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{s.email}</span>
                    </div>
                  )}
                </div>

                {/* Acciones de llamada y WhatsApp directo */}
                <div className="flex gap-2 pt-1">
                  {s.telefono && (
                    <>
                      <a
                        href={`https://wa.me/${cleanPhone.startsWith('51') ? cleanPhone : `51${cleanPhone}`}?text=${encodeURIComponent(`Hola ${s.nombre_contacto || ''}, te escribo de Minimarket Teodos para consultar stock y pedidos.`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 py-1.5 px-3 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border border-emerald-200 dark:border-emerald-800 transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                        <span>WhatsApp</span>
                      </a>

                      <a
                        href={`tel:${s.telefono}`}
                        className="py-1.5 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Llamar</span>
                      </a>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
