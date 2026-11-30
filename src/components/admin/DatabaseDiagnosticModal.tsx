'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { SUPABASE_SETUP_SQL } from '@/lib/databaseSetupSql';
import { InventoryService } from '@/lib/inventoryService';
import { 
  X, 
  Database, 
  Copy, 
  Check, 
  ShieldAlert, 
  Server,
  UploadCloud
} from 'lucide-react';

interface DatabaseDiagnosticModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DatabaseDiagnosticModal: React.FC<DatabaseDiagnosticModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [testResults, setTestResults] = useState<{ [key: string]: boolean | string }>({});
  const [testing, setTesting] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedStatus, setSeedStatus] = useState<string | null>(null);

  const handleSeed = async () => {
    setSeeding(true);
    setSeedStatus(null);
    const res = await InventoryService.seedInitialDataToSupabase();
    setSeedStatus(res.message);
    setSeeding(false);
    await runDiagnostics();
  };

  if (!isOpen) return null;

  const handleCopySql = () => {
    navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const runDiagnostics = async () => {
    setTesting(true);
    const results: { [key: string]: boolean | string } = {};

    const tables = ['rol', 'usuario', 'producto', 'proveedor', 'movimiento_inventario', 'imagen_producto'];

    for (const tbl of tables) {
      try {
        const { error, count } = await supabase.from(tbl).select('*', { count: 'exact', head: true });
        if (error) {
          results[tbl] = `Error: ${error.message}`;
        } else {
          results[tbl] = `Conectado (${count ?? 0} registros)`;
        }
      } catch (err: any) {
        results[tbl] = `Excepción: ${err.message}`;
      }
    }

    // Storage bucket check (verificando acceso al bucket 'productos')
    try {
      const { error } = await supabase.storage.from('productos').list('', { limit: 1 });
      if (error) {
        results['storage_bucket'] = `Pendiente: ${error.message}`;
      } else {
        results['storage_bucket'] = 'Bucket "productos" ACTIVO Y OPERATIVO';
      }
    } catch (e: any) {
      results['storage_bucket'] = e.message;
    }

    setTestResults(results);
    setTesting(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 animate-fade-in overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 my-auto max-h-[90vh] flex flex-col">
        {/* Cabecera */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/30">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Diagnóstico y Setup de Supabase
              </h3>
              <p className="text-[11px] text-slate-500">
                PostgreSQL, Storage y Políticas de RLS
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Info de Configuración */}
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-semibold">Supabase Host:</span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                qqbeakcxdkjfuupjdgiw.supabase.co
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-semibold">API Key:</span>
              <span className="font-mono text-slate-600 dark:text-slate-400">
                Anon Key configurada en .env.local (Segura)
              </span>
            </div>
          </div>

          {/* Botones de Acción */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={runDiagnostics}
              disabled={testing}
              className="py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all active:scale-98 flex items-center justify-center gap-1.5"
            >
              <Server className="w-3.5 h-3.5" />
              <span>{testing ? 'Comprobando...' : 'Probar Conexión'}</span>
            </button>

            <button
              onClick={handleSeed}
              disabled={seeding}
              className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all active:scale-98 flex items-center justify-center gap-1.5"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>{seeding ? 'Guardando...' : 'Sincronizar a Supabase'}</span>
            </button>
          </div>

          {seedStatus && (
            <div className="p-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
              {seedStatus}
            </div>
          )}

          {/* Resultados de Diagnóstico */}
          {Object.keys(testResults).length > 0 && (
            <div className="space-y-1 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs">
              <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                Estado por Tabla:
              </span>
              {Object.entries(testResults).map(([key, val]) => (
                <div key={key} className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800 last:border-none">
                  <span className="font-mono font-semibold">{key}</span>
                  <span className={`text-[11px] font-medium ${
                    String(val).includes('Error') || String(val).includes('Pendiente') 
                      ? 'text-amber-500' 
                      : 'text-emerald-600 dark:text-emerald-400 font-bold'
                  }`}>
                    {String(val)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Sección de Script SQL para Políticas RLS */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                <ShieldAlert className="w-4 h-4 text-emerald-600" />
                Script SQL para Supabase (Políticas RLS y Bucket):
              </span>
              <button
                onClick={handleCopySql}
                className="py-1 px-2.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 rounded-lg text-xs font-bold flex items-center gap-1 border border-emerald-300 dark:border-emerald-800 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? '¡Copiado!' : 'Copiar SQL'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Si las consultas en Supabase devuelven 0 filas debido a Row Level Security (RLS), copia este script y pégalo en el <strong>Supabase Dashboard &gt; SQL Editor &gt; Run</strong>.
            </p>
            <div className="relative">
              <pre className="p-3 bg-slate-900 text-slate-200 rounded-2xl text-[10px] font-mono overflow-x-auto max-h-48 border border-slate-800 scrollbar-thin">
                {SUPABASE_SETUP_SQL}
              </pre>
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white rounded-xl text-xs font-bold transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
