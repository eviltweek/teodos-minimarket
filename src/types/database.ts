// Tipos de la base de datos de PostgreSQL en Supabase para Minimarket Teodos

export type RolNombre = 'Administrador' | 'Cajero' | 'Reponedor';

export interface Rol {
  id_rol: string; // uuid
  nombre: RolNombre | string; // varchar
}

export interface Usuario {
  id_usuario: string; // uuid (se vincula con auth.users.id)
  id_rol: string; // uuid
  nombre: string | null; // varchar
  email: string | null; // varchar
  estado: boolean | null; // bool
  rol?: Rol;
}

export interface Proveedor {
  id_proveedor: string; // uuid
  razon_social: string; // varchar
  nombre_contacto: string | null; // varchar
  telefono: string | null; // varchar
  email: string | null; // varchar
  estado: boolean | null; // bool
}

export interface Producto {
  id_producto: string; // uuid
  codigo_barras: string; // varchar, Unique
  nombre: string | null; // varchar
  unidades: string | null; // varchar (ej. "Unidad", "Botella", "Paquete", "Kg")
  stock_gondola: number | null; // float4
  stock_almacen: number | null; // float4
  precio_venta: number | null; // float4
  estado: boolean | null; // bool
  fecha_creacion: string | null; // timestamp
  id_proveedor: string | null; // uuid
  proveedor?: Proveedor;
  imagenes?: ImagenProducto[];
}

export interface ImagenProducto {
  id_imagen: string; // uuid
  id_producto: string; // uuid
  url_imagen: string | null; // varchar
  es_principal: boolean | null; // bool
  fecha_subida: string | null; // timestamp
}

export type TipoMovimiento = 
  | 'INGRESO' 
  | 'VENTA' 
  | 'TRASLADO_GONDOLA' 
  | 'AUDITORIA' 
  | 'AJUSTE' 
  | 'MERMA';

export type UbicacionAfectada = 'GONDOLA' | 'ALMACEN' | 'AMBAS';

export interface MovimientoInventario {
  id_movimiento: string; // uuid
  id_producto: string | null; // uuid
  id_usuario: string | null; // uuid
  id_proveedor: string | null; // uuid
  tipo_movimiento: TipoMovimiento | string | null; // varchar
  cantidad: number | null; // float4
  ubicacion_afectada: UbicacionAfectada | string | null; // varchar
  precio_costo: number | null; // float4
  fecha_movimiento: string; // timestamptz
  producto?: Producto;
  usuario?: Usuario;
  proveedor?: Proveedor;
}

// Modelos extendidos para la interfaz de usuario
export interface ProductoConDetalle extends Producto {
  total_stock: number;
  imagen_url?: string;
  es_faltante: boolean;
  margen_ganancia?: number;
}
