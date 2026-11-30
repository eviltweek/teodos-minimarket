'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { RolNombre } from '@/types/database';
import { 
  Store, 
  ShieldCheck, 
  LogIn, 
  UserPlus, 
  Mail, 
  Lock, 
  User, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles,
  ShoppingBag,
  Package,
  TrendingUp,
  Loader2,
  Smartphone
} from 'lucide-react';

interface AuthScreenProps {
  onLoginSuccess?: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLoginSuccess }) => {
  const { login, register, rolesList } = useAuth();

  const [isLoginTab, setIsLoginTab] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nombre, setNombre] = useState('');
  const [selectedRolNombre, setSelectedRolNombre] = useState<RolNombre>('Administrador');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!email.trim() || !password.trim()) {
      setErrorMsg('Por favor completa tu correo y contraseña.');
      return;
    }

    setLoading(true);

    try {
      if (isLoginTab) {
        // Iniciar Sesión en Supabase Auth
        const res = await login(email.trim(), password);
        if (res.success) {
          setSuccessMsg('¡Inicio de sesión exitoso! Ingresando al minimarket...');
          if (onLoginSuccess) {
            setTimeout(() => onLoginSuccess(), 600);
          }
        } else {
          setErrorMsg(res.error || 'Credenciales inválidas o correo no registrado.');
        }
      } else {
        // Registrarse en Supabase Auth con selección de Rol
        if (!nombre.trim()) {
          setErrorMsg('Por favor escribe tu nombre completo.');
          setLoading(false);
          return;
        }

        if (password.length < 6) {
          setErrorMsg('La contraseña debe tener al menos 6 caracteres (requisito de Supabase Auth).');
          setLoading(false);
          return;
        }

        const roleObj = rolesList.find(r => r.nombre === selectedRolNombre) || rolesList[0];
        const roleId = roleObj?.id_rol || '11111111-1111-4111-8111-111111111111';

        const res = await register({
          email: email.trim(),
          pass: password,
          nombre: nombre.trim(),
          id_rol: roleId,
          rol_nombre: selectedRolNombre,
        });

        if (res.success) {
          setSuccessMsg(`¡Cuenta creada con éxito! Rol "${selectedRolNombre}" asignado y sincronizado en Supabase.`);
          if (onLoginSuccess) {
            setTimeout(() => onLoginSuccess(), 800);
          }
        } else {
          setErrorMsg(res.error || 'Error al registrar el usuario en Supabase.');
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error de conexión con el servicio de autenticación.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 flex flex-col justify-center items-center p-3 sm:p-6 text-slate-100">
      {/* Contenedor Principal */}
      <div className="w-full max-w-md bg-white dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden transition-all text-slate-900 dark:text-white">
        
        {/* Cabecera de Marca Teodos & ESAN */}
        <div className="p-6 pb-4 bg-gradient-to-b from-emerald-500/10 to-transparent border-b border-slate-100 dark:border-slate-800/80 text-center relative">
          <div className="inline-flex p-3 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white shadow-lg shadow-emerald-500/30 mb-3 ring-4 ring-emerald-500/10">
            <Store className="w-8 h-8" />
          </div>
          
          <div className="flex items-center justify-center gap-2 mb-1">
            <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              Minimarket Teodos
            </h1>
            <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-700">
              PWA
            </span>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
            Control de inventarios, góndolas, almacén y caja registradora en tiempo real.
          </p>

          <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-[10px] text-slate-600 dark:text-slate-300 font-semibold">
            <Sparkles className="w-3 h-3 text-amber-500" />
            <span>Proyecto Final ESAN • Innovación & Negocios Digitales</span>
          </div>
        </div>

        {/* Formulario */}
        <div className="p-5 sm:p-6 space-y-4">
          
          {/* Selector de Pestaña: Iniciar Sesión vs Registro */}
          <div className="flex p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setIsLoginTab(true);
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                isLoginTab
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-md font-extrabold'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              <LogIn className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Iniciar Sesión</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsLoginTab(false);
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`flex-1 py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                !isLoginTab
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-md font-extrabold'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              <UserPlus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Registrarse</span>
            </button>
          </div>

          {/* Mensajes de Alerta */}
          {errorMsg && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/80 rounded-2xl text-xs text-red-700 dark:text-red-300 flex items-start gap-2.5 animate-fade-in">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
              <span className="leading-snug">{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 rounded-2xl text-xs text-emerald-700 dark:text-emerald-300 flex items-start gap-2.5 animate-fade-in">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
              <span className="leading-snug font-medium">{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Si es pestaña de registro, pedir Nombre */}
            {!isLoginTab && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span>Nombre Completo *</span>
                </label>
                <input
                  type="text"
                  placeholder="ej. Manuel Rodriguez"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400"
                  required
                />
              </div>
            )}

            {/* Correo Electrónico */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>Correo Electrónico *</span>
              </label>
              <input
                type="email"
                placeholder="ej. contacto@teodos.pe"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400"
                required
              />
            </div>

            {/* Contraseña */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <span>Contraseña *</span>
              </label>
              <input
                type="password"
                placeholder="Mínimo 6 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400"
                required
              />
            </div>

            {/* SELECTOR DE ROL OBLIGATORIO AL REGISTRARSE */}
            {!isLoginTab && (
              <div className="pt-2 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-1">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Selecciona tu Rol en el Minimarket:</span>
                  </label>
                  <span className="text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 rounded-full">
                    Obligatorio
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {/* Administrador */}
                  <button
                    type="button"
                    onClick={() => setSelectedRolNombre('Administrador')}
                    className={`p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1 ${
                      selectedRolNombre === 'Administrador'
                        ? 'bg-purple-50 dark:bg-purple-950/40 border-purple-600 text-purple-900 dark:text-purple-200 ring-2 ring-purple-600/30'
                        : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <div className={`p-1.5 rounded-xl ${selectedRolNombre === 'Administrador' ? 'bg-purple-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-500'}`}>
                      <TrendingUp className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-black leading-tight">Administrador</span>
                  </button>

                  {/* Cajero */}
                  <button
                    type="button"
                    onClick={() => setSelectedRolNombre('Cajero')}
                    className={`p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1 ${
                      selectedRolNombre === 'Cajero'
                        ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 text-blue-900 dark:text-blue-200 ring-2 ring-blue-600/30'
                        : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <div className={`p-1.5 rounded-xl ${selectedRolNombre === 'Cajero' ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-500'}`}>
                      <ShoppingBag className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-black leading-tight">Cajero</span>
                  </button>

                  {/* Reponedor */}
                  <button
                    type="button"
                    onClick={() => setSelectedRolNombre('Reponedor')}
                    className={`p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1 ${
                      selectedRolNombre === 'Reponedor'
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-600 text-amber-900 dark:text-amber-200 ring-2 ring-amber-600/30'
                        : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <div className={`p-1.5 rounded-xl ${selectedRolNombre === 'Reponedor' ? 'bg-amber-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-500'}`}>
                      <Package className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-black leading-tight">Reponedor</span>
                  </button>
                </div>

                {/* Explicación de Permisos del Rol */}
                <div className="p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200/80 dark:border-slate-700/60 text-[11px] text-slate-600 dark:text-slate-300">
                  {selectedRolNombre === 'Administrador' && (
                    <p>
                      👑 <strong>Administrador:</strong> Acceso total al minimarket (Costos HU 4, Ingresos HU 3, Auditorías HU 6, Caja HU 7, Proveedores e Inventario).
                    </p>
                  )}
                  {selectedRolNombre === 'Cajero' && (
                    <p>
                      💳 <strong>Cajero:</strong> Enfoque en piso de venta (Punto de Venta HU 7, búsqueda en góndolas HU 1 y reporte de faltantes HU 2).
                    </p>
                  )}
                  {selectedRolNombre === 'Reponedor' && (
                    <p>
                      📦 <strong>Reponedor:</strong> Enfoque operativo (Recepción con fotos HU 3, traslados almacén a góndola, faltantes HU 2 y recuento físico HU 6).
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Botón Principal de Envío */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white rounded-2xl font-bold text-xs shadow-lg shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-4 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Procesando en Supabase Auth...</span>
                </>
              ) : isLoginTab ? (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Ingresar al Sistema Teodos</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Crear Cuenta con Rol &quot;{selectedRolNombre}&quot;</span>
                </>
              )}
            </button>
          </form>

          {/* Acceso Rápido / Credenciales de Evaluación ESAN */}
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2 text-center">
              Acceso Rápido para Pruebas / Demostración ESAN
            </span>

            <div className="grid grid-cols-3 gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setIsLoginTab(true);
                  setEmail('admin@teodos.pe');
                  setPassword('admin123');
                }}
                className="p-1.5 text-center bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors font-medium truncate"
                title="Autocompletar Administrador"
              >
                Admin Demo
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsLoginTab(true);
                  setEmail('cajero@teodos.pe');
                  setPassword('cajero123');
                }}
                className="p-1.5 text-center bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors font-medium truncate"
                title="Autocompletar Cajero"
              >
                Cajero Demo
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsLoginTab(true);
                  setEmail('reponedor@teodos.pe');
                  setPassword('reponedor123');
                }}
                className="p-1.5 text-center bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors font-medium truncate"
                title="Autocompletar Reponedor"
              >
                Reponedor Demo
              </button>
            </div>
          </div>
        </div>

        {/* Pie de pantalla */}
        <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5 text-emerald-500" />
            <span>PWA Móvil Instalable</span>
          </div>
          <span>Supabase PostgreSQL</span>
        </div>
      </div>
    </div>
  );
};
