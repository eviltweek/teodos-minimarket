'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { RolNombre, Rol } from '@/types/database';
import { InventoryService } from '@/lib/inventoryService';

export interface UserProfile {
  id_usuario: string;
  id_rol: string;
  nombre: string;
  email: string;
  rol_nombre: RolNombre;
  estado: boolean;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  register: (data: { email: string; pass: string; nombre: string; id_rol: string; rol_nombre: RolNombre }) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  switchRoleQuick: (rol: RolNombre) => void;
  rolesList: Rol[];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_USER_PROFILE_KEY = 'teodos_active_profile_v1';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [rolesList, setRolesList] = useState<Rol[]>([]);

  // Cargar lista de roles y sesión al iniciar
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const roles = await InventoryService.getRoles();
        setRolesList(roles);

        // Verificar sesión activa en Supabase Auth
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session?.user) {
          setUser(session.user);
          await loadUserProfile(session.user, roles);
        } else {
          setUser(null);
          setProfile(null);
          localStorage.removeItem(LOCAL_USER_PROFILE_KEY);
        }
      } catch (err) {
        console.warn('Error inicializando autenticación:', err);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    // Escuchar cambios de estado en Supabase Auth
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        setUser(session.user);
        const roles = rolesList.length > 0 ? rolesList : await InventoryService.getRoles();
        await loadUserProfile(session.user, roles);
      } else if (event === 'SIGNED_OUT' || !session) {
        setUser(null);
        setProfile(null);
        localStorage.removeItem(LOCAL_USER_PROFILE_KEY);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const setDefaultDemoUser = (roles: Rol[]) => {
    const adminRole = roles.find(r => r.nombre === 'Administrador') || roles[0];
    const defaultProfile: UserProfile = {
      id_usuario: 'user-admin-demo',
      id_rol: adminRole ? adminRole.id_rol : '11111111-1111-4111-8111-111111111111',
      nombre: 'Administrador Principal',
      email: 'admin@teodos.pe',
      rol_nombre: 'Administrador',
      estado: true,
    };
    setProfile(defaultProfile);
    localStorage.setItem(LOCAL_USER_PROFILE_KEY, JSON.stringify(defaultProfile));
  };

  const loadUserProfile = async (authUser: User, roles: Rol[]) => {
    try {
      // 1. Intentar consultar tabla 'usuario' en Supabase
      const { data, error } = await supabase
        .from('usuario')
        .select('*, rol:id_rol(*)')
        .eq('id_usuario', authUser.id)
        .maybeSingle();

      if (!error && data) {
        const roleObj = roles.find(r => r.id_rol === data.id_rol);
        const prof: UserProfile = {
          id_usuario: data.id_usuario,
          id_rol: data.id_rol,
          nombre: data.nombre || authUser.email?.split('@')[0] || 'Usuario',
          email: data.email || authUser.email || '',
          rol_nombre: (data.rol?.nombre as RolNombre) || (roleObj?.nombre as RolNombre) || 'Administrador',
          estado: data.estado ?? true,
        };
        setProfile(prof);
        localStorage.setItem(LOCAL_USER_PROFILE_KEY, JSON.stringify(prof));
        return;
      }
    } catch (e) {
      console.warn('Notice loading user profile from Supabase:', e);
    }

    // Fallback: usar user_metadata de Supabase Auth
    const meta = authUser.user_metadata || {};
    const roleId = meta.id_rol || roles[0]?.id_rol;
    const roleObj = roles.find(r => r.id_rol === roleId);

    const fallbackProfile: UserProfile = {
      id_usuario: authUser.id,
      id_rol: roleId,
      nombre: meta.nombre || authUser.email?.split('@')[0] || 'Usuario',
      email: authUser.email || '',
      rol_nombre: (meta.rol_nombre as RolNombre) || (roleObj?.nombre as RolNombre) || 'Administrador',
      estado: true,
    };

    setProfile(fallbackProfile);
    localStorage.setItem(LOCAL_USER_PROFILE_KEY, JSON.stringify(fallbackProfile));
  };

  const login = async (email: string, pass: string): Promise<{ success: boolean; error?: string }> => {
    try {
      setLoading(true);
      const cleanEmail = email.trim();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: pass,
      });

      if (error) {
        // Si las credenciales demo no están en Supabase Auth aún, registrarlas automáticamente o habilitar demo para sustentar
        if (cleanEmail.endsWith('@teodos.pe') && (pass === 'admin123' || pass === 'cajero123' || pass === 'reponedor123')) {
          const rolKey: RolNombre = cleanEmail.startsWith('admin') ? 'Administrador' : cleanEmail.startsWith('cajero') ? 'Cajero' : 'Reponedor';
          const roleObj = rolesList.find(r => r.nombre === rolKey) || rolesList[0];
          
          try {
            const regRes = await supabase.auth.signUp({
              email: cleanEmail,
              password: pass,
              options: {
                data: {
                  nombre: rolKey === 'Administrador' ? 'Administrador Teodos' : `${rolKey} Teodos`,
                  id_rol: roleObj?.id_rol || '11111111-1111-4111-8111-111111111111',
                  rol_nombre: rolKey,
                }
              }
            });

            if (!regRes.error && regRes.data?.user) {
              setUser(regRes.data.user);
              await supabase.from('usuario').upsert({
                id_usuario: regRes.data.user.id,
                id_rol: roleObj?.id_rol || '11111111-1111-4111-8111-111111111111',
                nombre: rolKey === 'Administrador' ? 'Administrador Teodos' : `${rolKey} Teodos`,
                email: cleanEmail,
                estado: true,
              });
              await loadUserProfile(regRes.data.user, rolesList);
              return { success: true };
            }
          } catch (e) {
            console.warn('Demo auto-signup exception:', e);
          }

          const demoProf: UserProfile = {
            id_usuario: 'demo-' + rolKey.toLowerCase(),
            id_rol: roleObj?.id_rol || '11111111-1111-4111-8111-111111111111',
            nombre: `${rolKey} Teodos`,
            email: cleanEmail,
            rol_nombre: rolKey,
            estado: true,
          };
          setProfile(demoProf);
          localStorage.setItem(LOCAL_USER_PROFILE_KEY, JSON.stringify(demoProf));
          return { success: true };
        }

        return { success: false, error: error.message };
      }

      if (data.user) {
        setUser(data.user);
        const roles = rolesList.length > 0 ? rolesList : await InventoryService.getRoles();
        await loadUserProfile(data.user, roles);
        return { success: true };
      }

      return { success: false, error: 'No se pudo iniciar sesión' };
    } catch (err: any) {
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  const register = async (data: {
    email: string;
    pass: string;
    nombre: string;
    id_rol: string;
    rol_nombre: RolNombre;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      setLoading(true);

      // 1. Registro en Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: data.email,
        password: data.pass,
        options: {
          data: {
            nombre: data.nombre,
            id_rol: data.id_rol,
            rol_nombre: data.rol_nombre,
          },
        },
      });

      if (authError) {
        return { success: false, error: authError.message };
      }

      const registeredUser = authData.user;
      if (!registeredUser) {
        return { success: false, error: 'Error al registrar el usuario en Supabase Auth' };
      }

      setUser(registeredUser);

      // 2. Requisito: Al registrarse en Auth, actualizar el id_rol en la tabla 'usuario' de Supabase
      const { error: upsertError } = await supabase.from('usuario').upsert({
        id_usuario: registeredUser.id,
        id_rol: data.id_rol,
        nombre: data.nombre,
        email: data.email,
        estado: true,
      });

      if (upsertError) {
        console.error('Error al actualizar tabla usuario en Supabase:', upsertError.message);
        return { 
          success: false, 
          error: `Usuario creado en Auth, pero Supabase bloqueó guardar en la tabla 'usuario': ${upsertError.message} (Código ${upsertError.code}). Desactiva RLS en la tabla usuario.` 
        };
      }

      // 3. Crear perfil de sesión activo
      const newProfile: UserProfile = {
        id_usuario: registeredUser.id,
        id_rol: data.id_rol,
        nombre: data.nombre,
        email: data.email,
        rol_nombre: data.rol_nombre,
        estado: true,
      };

      setProfile(newProfile);
      localStorage.setItem(LOCAL_USER_PROFILE_KEY, JSON.stringify(newProfile));

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('Sign out warning:', err);
    }
    setUser(null);
    setProfile(null);
    localStorage.removeItem(LOCAL_USER_PROFILE_KEY);
  };

  /**
   * Selector rápido de rol para demostraciones académicas (ESAN)
   */
  const switchRoleQuick = async (rolNombre: RolNombre) => {
    const roleObj = rolesList.find(r => r.nombre === rolNombre);
    if (!roleObj) return;

    const newProfile: UserProfile = {
      id_usuario: profile?.id_usuario || user?.id || 'user-demo',
      id_rol: roleObj.id_rol,
      nombre: profile?.nombre || 'Usuario Demo',
      email: profile?.email || `${rolNombre.toLowerCase()}@teodos.pe`,
      rol_nombre: rolNombre,
      estado: true,
    };
    setProfile(newProfile);
    localStorage.setItem(LOCAL_USER_PROFILE_KEY, JSON.stringify(newProfile));

    if (user?.id) {
      try {
        await supabase
          .from('usuario')
          .update({ id_rol: roleObj.id_rol })
          .eq('id_usuario', user.id);
      } catch (e) {
        console.warn('Sync role to Supabase usuario:', e);
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        login,
        register,
        logout,
        switchRoleQuick,
        rolesList,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser utilizado dentro de un AuthProvider');
  }
  return context;
};
