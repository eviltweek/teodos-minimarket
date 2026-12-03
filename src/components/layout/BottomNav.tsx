'use client';

import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { 
  Search, 
  ShoppingCart, 
  PlusCircle, 
  AlertTriangle, 
  ClipboardCheck, 
  TrendingUp,
  ArrowRightLeft,
  Building2,
  BarChart3
} from 'lucide-react';

export type ActiveTab = 'dashboard' | 'inventario' | 'ventas' | 'ingreso' | 'faltantes' | 'auditoria' | 'costos' | 'traslado' | 'proveedores';

interface BottomNavProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  faltantesCount?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onTabChange, faltantesCount = 0 }) => {
  const { profile } = useAuth();
  const role = profile?.rol_nombre || 'Administrador';

  // Opciones de navegación adaptadas por rol de Minimarket Teodos
  const getNavItems = () => {
    switch (role) {
      case 'Cajero':
        return [
          { id: 'ventas' as ActiveTab, label: 'Cobro / POS', icon: ShoppingCart },
          { id: 'inventario' as ActiveTab, label: 'Consultar', icon: Search },
          { id: 'dashboard' as ActiveTab, label: 'Dashboard', icon: BarChart3 },
          { id: 'faltantes' as ActiveTab, label: 'Faltantes', icon: AlertTriangle, badge: faltantesCount },
        ];
      case 'Reponedor':
        return [
          { id: 'dashboard' as ActiveTab, label: 'Dashboard', icon: BarChart3 },
          { id: 'inventario' as ActiveTab, label: 'Stock', icon: Search },
          { id: 'ingreso' as ActiveTab, label: 'Ingreso', icon: PlusCircle },
          { id: 'traslado' as ActiveTab, label: 'Góndola', icon: ArrowRightLeft },
          { id: 'proveedores' as ActiveTab, label: 'Proveedores', icon: Building2 },
          { id: 'faltantes' as ActiveTab, label: 'Faltantes', icon: AlertTriangle, badge: faltantesCount },
          { id: 'auditoria' as ActiveTab, label: 'Auditoría', icon: ClipboardCheck },
        ];
      case 'Administrador':
      default:
        return [
          { id: 'dashboard' as ActiveTab, label: 'Dashboard', icon: BarChart3 },
          { id: 'inventario' as ActiveTab, label: 'Inventario', icon: Search },
          { id: 'ventas' as ActiveTab, label: 'Ventas', icon: ShoppingCart },
          { id: 'ingreso' as ActiveTab, label: 'Ingreso', icon: PlusCircle },
          { id: 'proveedores' as ActiveTab, label: 'Proveedores', icon: Building2 },
          { id: 'faltantes' as ActiveTab, label: 'Faltantes', icon: AlertTriangle, badge: faltantesCount },
          { id: 'auditoria' as ActiveTab, label: 'Auditoría', icon: ClipboardCheck },
          { id: 'costos' as ActiveTab, label: 'Costos (HU4)', icon: TrendingUp },
        ];
    }
  };

  const navItems = getNavItems();

  return (
    <div className="fixed bottom-0 sm:bottom-4 left-0 right-0 z-40 flex justify-center px-0 sm:px-4 pointer-events-none">
      <nav className="w-full max-w-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg border-t sm:border border-slate-200 dark:border-slate-800 shadow-xl rounded-none sm:rounded-2xl px-1.5 sm:px-2 py-1 safe-bottom pointer-events-auto transition-all">
        <div className="flex items-center justify-between sm:justify-around overflow-x-auto scrollbar-none gap-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`relative flex flex-col items-center justify-center flex-1 min-w-[54px] py-1 px-1 rounded-xl transition-all active:scale-90 ${
                  isActive
                    ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 font-medium'
                }`}
              >
                <div className="relative">
                  <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110 stroke-[2.4]' : 'stroke-[1.8]'}`} />
                  {Boolean(item.badge && item.badge > 0) && (
                    <span className="absolute -top-1 -right-2 bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full min-w-[16px] text-center shadow-sm">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] mt-0.5 tracking-tight truncate max-w-[64px]">
                  {item.label}
                </span>
                {isActive && (
                  <span className="w-1 h-1 rounded-full bg-emerald-600 dark:bg-emerald-400 mt-0.5"></span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
