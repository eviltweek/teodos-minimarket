'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { RolNombre } from '@/types/database';
import { 
  Store, 
  ShieldCheck, 
  Smartphone, 
  LogOut, 
  LogIn, 
  Database, 
  RefreshCw, 
  ChevronDown, 
  Sparkles 
} from 'lucide-react';

interface NavbarProps {
  onOpenAuth: () => void;
  onOpenDbSetup: () => void;
  onRefreshData: () => void;
  onGoToInventory?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenAuth, onOpenDbSetup, onRefreshData, onGoToInventory }) => {
  const { user, profile, logout, switchRoleQuick } = useAuth();
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstallPWA = async () => {
    if (!deferredPrompt) {
      alert('Para instalar en tu móvil:\n• Android/Chrome: Menú (⋮) > "Instalar aplicación"\n• iOS/Safari: Compartir > "Agregar a pantalla de inicio"');
      return;
    }
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  const getRoleBadgeColor = (rol?: RolNombre) => {
    switch (rol) {
      case 'Administrador':
        return 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-900/40 dark:text-purple-300';
      case 'Cajero':
        return 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/40 dark:text-blue-300';
      case 'Reponedor':
        return 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/40 dark:text-amber-300';
      default:
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 py-2.5 transition-colors">
      <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
        {/* Brand - Clic para ir a Consulta de Inventario */}
        <button
          type="button"
          onClick={onGoToInventory}
          className="flex items-center gap-2 text-left group transition-all active:scale-95 cursor-pointer rounded-xl p-1 -m-1 hover:bg-slate-100 dark:hover:bg-slate-800/60 focus:outline-none"
          title="Ir a consulta de inventario"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform flex-shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base tracking-tight text-slate-900 dark:text-white leading-none group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                Teodos
              </span>
              <span className="text-[10px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                PWA
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-tight">
              Minimarket & Stocks
            </p>
          </div>
        </button>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5">
          {/* Botón PWA */}
          <button
            onClick={handleInstallPWA}
            title="Instalar como app móvil"
            className="flex items-center gap-1 text-xs font-semibold px-2 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80 transition-all active:scale-95"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Instalar</span>
          </button>

          {/* Sincronización Supabase */}
          <button
            onClick={onRefreshData}
            title="Refrescar datos con Supabase"
            className="p-1.5 rounded-lg text-slate-600 hover:text-emerald-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {/* Estado de Supabase DB */}
          <button
            onClick={onOpenDbSetup}
            title="Diagnóstico de base de datos Supabase"
            className="p-1.5 rounded-lg text-slate-600 hover:text-emerald-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors"
          >
            <Database className="w-4 h-4" />
          </button>

          {/* Selector de Rol interactivo para sustentación */}
          <div className="relative">
            <button
              onClick={() => setShowRoleMenu(!showRoleMenu)}
              className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border shadow-sm transition-all active:scale-95 ${getRoleBadgeColor(profile?.rol_nombre)}`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{profile?.rol_nombre || 'Sin Rol'}</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {showRoleMenu && (
              <div className="absolute right-0 mt-1.5 w-52 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 p-1.5 z-50 text-xs">
                <div className="px-2 py-1 text-[11px] font-semibold text-slate-400 border-b border-slate-100 dark:border-slate-800 mb-1 flex items-center justify-between">
                  <span>CAMBIAR ROL (DEMO)</span>
                  <Sparkles className="w-3 h-3 text-amber-500" />
                </div>
                {(['Administrador', 'Cajero', 'Reponedor'] as RolNombre[]).map((r) => (
                  <button
                    key={r}
                    onClick={() => {
                      switchRoleQuick(r);
                      setShowRoleMenu(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg font-medium flex items-center justify-between transition-colors ${
                      profile?.rol_nombre === r 
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' 
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{r}</span>
                    {profile?.rol_nombre === r && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    )}
                  </button>
                ))}

                <div className="border-t border-slate-100 dark:border-slate-800 mt-1 pt-1">
                  <button
                    onClick={() => {
                      logout();
                      setShowRoleMenu(false);
                    }}
                    className="w-full text-left px-2 py-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-1.5 font-medium transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Cerrar sesión ({profile?.email?.split('@')[0] || profile?.nombre?.split(' ')[0] || 'Salir'})</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
