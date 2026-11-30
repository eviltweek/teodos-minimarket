'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { RolNombre } from '@/types/database';
import { 
  X, 
  LogIn, 
  UserPlus, 
  ShieldCheck, 
  Mail, 
  Lock, 
  User, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { login, register, rolesList } = useAuth();

  const [isLoginTab, setIsLoginTab] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [selectedRolNombre, setSelectedRolNombre] = useState<RolNombre>('Administrador');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!email || !password) {
      setErrorMsg('Por favor completa todos los campos requeridos.');
      return;
    }

    setLoading(true);

    try {
      if (isLoginTab) {
        // Inicio de sesión
        const res = await login(email, password);
        if (res.success) {
          setSuccessMsg('¡Inicio de sesión exitoso!');
          setTimeout(() => {
            onClose();
          }, 800);
        } else {
          setErrorMsg(res.error || 'Credenciales inválidas.');
        }
      } else {
        // Registro con selección de rol
        if (!nombre.trim()) {
          setErrorMsg('Por favor ingresa tu nombre completo.');
          setLoading(false);
          return;
        }

        const roleObj = rolesList.find(r => r.nombre === selectedRolNombre) || rolesList[0];
        const roleId = roleObj?.id_rol || '11111111-1111-4111-8111-111111111111';

        const res = await register({
          email,
          pass: password,
          nombre,
          id_rol: roleId,
          rol_nombre: selectedRolNombre,
        });

        if (res.success) {
          setSuccessMsg(`¡Usuario registrado en Supabase Auth! Rol "${selectedRolNombre}" asignado correctamente.`);
          setTimeout(() => {
            onClose();
          }, 1200);
        } else {
          setErrorMsg(res.error || 'Error al registrar el usuario.');
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error de conexión con Supabase.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 animate-fade-in overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 my-auto">
        {/* Cabecera */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/30">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Acceso al Sistema Teodos
              </h3>
              <p className="text-xs text-slate-500">
                Supabase Auth & Roles de Minimarket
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

        {/* Tabs de Login vs Registro */}
        <div className="p-5 pb-2">
          <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl text-xs font-bold mb-4">
            <button
              type="button"
              onClick={() => {
                setIsLoginTab(true);
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                isLoginTab
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Iniciar Sesión</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsLoginTab(false);
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                !isLoginTab
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Registrar Usuario</span>
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 mb-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 mb-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2 animate-bounce">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {!isLoginTab && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>Nombre Completo *</span>
                </label>
                <input
                  type="text"
                  placeholder="ej. Manuel Rodriguez"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>Correo Electrónico *</span>
              </label>
              <input
                type="email"
                placeholder="ej. usuario@teodos.pe"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <span>Contraseña *</span>
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>

            {/* Selector de Rol Requerido al Registrarse */}
            {!isLoginTab && (
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="block text-xs font-black text-slate-800 dark:text-slate-200 flex items-center justify-between">
                  <span>Seleccionar Rol en Minimarket Teodos:</span>
                  <span className="text-[10px] text-emerald-600 font-bold uppercase">Requerido</span>
                </label>

                <div className="grid grid-cols-3 gap-1.5">
                  {(['Administrador', 'Cajero', 'Reponedor'] as RolNombre[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setSelectedRolNombre(r)}
                      className={`py-2 px-1 rounded-xl text-xs font-bold border transition-all text-center ${
                        selectedRolNombre === r
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>

                <p className="text-[10px] text-slate-500 leading-tight">
                  {selectedRolNombre === 'Administrador' && 'Acceso total: HU 1, HU 2, HU 3, HU 4 (costos), HU 6 y HU 7.'}
                  {selectedRolNombre === 'Cajero' && 'Acceso a cobros (HU 7), búsqueda de stock (HU 1) y lista de faltantes (HU 2).'}
                  {selectedRolNombre === 'Reponedor' && 'Acceso a ingreso (HU 3), traslado a góndola, faltantes (HU 2) y auditoría (HU 6).'}
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white rounded-2xl font-bold text-xs shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
            >
              {loading ? (
                <span>Procesando en Supabase Auth...</span>
              ) : isLoginTab ? (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Ingresar al Minimarket</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Completar Registro con Rol Asignado</span>
                </>
              )}
            </button>
          </form>
        </div>

        <div className="p-3 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 text-center">
          <p className="text-[11px] text-slate-400">
            Minimarket Teodos • Proyecto Final ESAN Innovación & Negocios Digitales
          </p>
        </div>
      </div>
    </div>
  );
};
