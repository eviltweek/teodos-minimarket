// Script SQL optimizado para ejecutar en el Supabase SQL Editor con Row Level Security (RLS) habilitado

export const SUPABASE_SETUP_SQL = `-- ============================================================
-- SCRIPT DE CONFIGURACIÓN CON ROW LEVEL SECURITY (RLS) ACTIVO
-- MINIMARKET TEODOS - PROYECTO FINAL ESAN
-- Ejecutar en: Supabase Dashboard > SQL Editor > Run
-- ============================================================

-- 1. ASEGURAR LOS 3 ROLES PRINCIPALES DE TEODOS
INSERT INTO rol (id_rol, nombre)
VALUES 
  ('11111111-1111-4111-8111-111111111111', 'Administrador'),
  ('22222222-2222-4222-8222-222222222222', 'Cajero'),
  ('33333333-3333-4333-8333-333333333333', 'Reponedor')
ON CONFLICT (id_rol) DO UPDATE SET nombre = EXCLUDED.nombre;

-- 2. HABILITAR ROW LEVEL SECURITY (RLS) EN TODAS LAS TABLAS
ALTER TABLE rol ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuario ENABLE ROW LEVEL SECURITY;
ALTER TABLE producto ENABLE ROW LEVEL SECURITY;
ALTER TABLE proveedor ENABLE ROW LEVEL SECURITY;
ALTER TABLE imagen_producto ENABLE ROW LEVEL SECURITY;
ALTER TABLE movimiento_inventario ENABLE ROW LEVEL SECURITY;

-- 3. POLÍTICAS PARA LA TABLA 'rol'
-- Lectura pública para que la pantalla de registro pueda cargar los roles disponibles sin haber iniciado sesión
DROP POLICY IF EXISTS "Lectura de roles para todos" ON rol;
CREATE POLICY "Lectura de roles para todos"
ON rol FOR SELECT
TO anon, authenticated
USING (true);

-- 4. POLÍTICAS PARA LA TABLA 'usuario'
-- Lectura de usuarios para personal autenticado
DROP POLICY IF EXISTS "Lectura de usuarios autenticados" ON usuario;
CREATE POLICY "Lectura de usuarios autenticados"
ON usuario FOR SELECT
TO authenticated
USING (true);

-- Permitir a un usuario autenticado gestionar su propio perfil
DROP POLICY IF EXISTS "Gestionar perfil propio" ON usuario;
CREATE POLICY "Gestionar perfil propio"
ON usuario FOR ALL
TO authenticated
USING (auth.uid() = id_usuario)
WITH CHECK (auth.uid() = id_usuario);

-- 5. TRIGGER AUTOMÁTICO EN auth.users (MEJOR PRÁCTICA SUPABASE)
-- Al registrarse en Supabase Auth, se sincroniza automáticamente en public.usuario con id_rol
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.usuario (id_usuario, id_rol, nombre, email, estado)
  VALUES (
    new.id,
    COALESCE(
      (new.raw_user_meta_data->>'id_rol')::uuid,
      '11111111-1111-4111-8111-111111111111'::uuid
    ),
    COALESCE(new.raw_user_meta_data->>'nombre', split_part(new.email, '@', 1)),
    new.email,
    true
  )
  ON CONFLICT (id_usuario) DO UPDATE
  SET id_rol = EXCLUDED.id_rol,
      nombre = EXCLUDED.nombre;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 6. POLÍTICAS PARA LA TABLA 'producto'
-- Lectura de catálogo
DROP POLICY IF EXISTS "Lectura de productos" ON producto;
CREATE POLICY "Lectura de productos"
ON producto FOR SELECT
TO anon, authenticated
USING (true);

-- Modificación de productos (ingreso mercadería, cobro restando góndola, auditoría)
DROP POLICY IF EXISTS "Modificación de productos por personal autenticado" ON producto;
CREATE POLICY "Modificación de productos por personal autenticado"
ON producto FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- 7. POLÍTICAS PARA LA TABLA 'proveedor'
DROP POLICY IF EXISTS "Lectura de proveedores" ON proveedor;
CREATE POLICY "Lectura de proveedores"
ON proveedor FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Modificación de proveedores por personal autenticado" ON proveedor;
CREATE POLICY "Modificación de proveedores por personal autenticado"
ON proveedor FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- 8. POLÍTICAS PARA 'imagen_producto'
DROP POLICY IF EXISTS "Lectura de imagenes" ON imagen_producto;
CREATE POLICY "Lectura de imagenes"
ON imagen_producto FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Insercion de imagenes por personal autenticado" ON imagen_producto;
CREATE POLICY "Insercion de imagenes por personal autenticado"
ON imagen_producto FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- 9. POLÍTICAS PARA 'movimiento_inventario' (Kardex)
DROP POLICY IF EXISTS "Lectura de movimientos por personal autenticado" ON movimiento_inventario;
CREATE POLICY "Lectura de movimientos por personal autenticado"
ON movimiento_inventario FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Insercion de movimientos por personal autenticado" ON movimiento_inventario;
CREATE POLICY "Insercion de movimientos por personal autenticado"
ON movimiento_inventario FOR INSERT
TO authenticated
WITH CHECK (true);

-- 10. POLÍTICAS DE SUPABASE STORAGE (BUCKET 'productos')
-- Nota: 'storage.objects' ya tiene RLS activado por defecto en Supabase por el sistema.
INSERT INTO storage.buckets (id, name, public)
VALUES ('productos', 'productos', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Lectura publica de fotos de productos" ON storage.objects;
CREATE POLICY "Lectura publica de fotos de productos"
ON storage.objects FOR SELECT
USING (bucket_id = 'productos');

DROP POLICY IF EXISTS "Subida de fotos en bucket productos" ON storage.objects;
CREATE POLICY "Subida de fotos en bucket productos"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'productos');

DROP POLICY IF EXISTS "Actualizacion de fotos en bucket productos" ON storage.objects;
CREATE POLICY "Actualizacion de fotos en bucket productos"
ON storage.objects FOR UPDATE
TO anon, authenticated
USING (bucket_id = 'productos');
`;
