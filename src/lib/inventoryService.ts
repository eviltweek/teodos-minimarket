import { supabase, uploadProductImage } from './supabase';
import { generateUUID } from './utils';
import { 
  ProductoConDetalle, 
  Proveedor, 
  Rol, 
  MovimientoInventario, 
  UbicacionAfectada 
} from '@/types/database';
import { 
  INITIAL_ROLES, 
  INITIAL_PROVEEDORES, 
  INITIAL_PRODUCTOS, 
  INITIAL_MOVIMIENTOS 
} from './mockData';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toValidUuidOrNull(val?: string | null): string | null {
  if (!val) return null;
  return UUID_REGEX.test(val) ? val : null;
}

export const InventoryService = {
  /**
   * Obtiene la lista de roles directamente de la tabla 'rol' en Supabase
   */
  async getRoles(): Promise<Rol[]> {
    try {
      const { data, error } = await supabase.from('rol').select('*');
      if (error) {
        console.error('Error al consultar tabla rol en Supabase:', error.message);
      } else if (data && data.length > 0) {
        return data;
      }
    } catch (err) {
      console.error('Excepción al conectar con Supabase rol:', err);
    }
    return INITIAL_ROLES;
  },

  /**
   * Obtiene la lista de proveedores directamente de Supabase
   */
  async getSuppliers(): Promise<Proveedor[]> {
    try {
      const { data, error } = await supabase.from('proveedor').select('*').order('razon_social', { ascending: true });
      if (error) {
        console.error('Error al consultar tabla proveedor en Supabase:', error.message);
      } else if (data && data.length > 0) {
        return data;
      }
    } catch (err) {
      console.error('Excepción al conectar con Supabase proveedor:', err);
    }
    return INITIAL_PROVEEDORES;
  },

  /**
   * Crea un nuevo proveedor directamente en la tabla 'proveedor' de Supabase
   */
  async addSupplier(supplierData: {
    razon_social: string;
    nombre_contacto?: string | null;
    telefono?: string | null;
    email?: string | null;
  }): Promise<{ success: boolean; supplier?: Proveedor; error?: string }> {
    try {
      const newId = generateUUID();
      const newSup: Proveedor = {
        id_proveedor: newId,
        razon_social: supplierData.razon_social.trim(),
        nombre_contacto: supplierData.nombre_contacto?.trim() || null,
        telefono: supplierData.telefono?.trim() || null,
        email: supplierData.email?.trim() || null,
        estado: true,
      };

      const { error } = await supabase.from('proveedor').insert(newSup);
      if (error) {
        return { success: false, error: `Error en Supabase al crear proveedor: ${error.message} (Código ${error.code})` };
      }

      return { success: true, supplier: newSup };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  /**
   * HU 1: Obtiene productos en tiempo real desde PostgreSQL en Supabase
   */
  async getProducts(): Promise<ProductoConDetalle[]> {
    try {
      const { data, error } = await supabase
        .from('producto')
        .select(`
          *,
          proveedor:id_proveedor(*),
          imagenes:imagen_producto(*)
        `)
        .order('nombre', { ascending: true });

      if (error) {
        console.error('Error de lectura en Supabase producto:', error.message, error.details);
      } else if (data && data.length > 0) {
        return data.map((p: any) => {
          const gondola = Number(p.stock_gondola || 0);
          const almacen = Number(p.stock_almacen || 0);
          const total = gondola + almacen;
          const mainImg = p.imagenes?.find((i: any) => i.es_principal)?.url_imagen || p.imagenes?.[0]?.url_imagen;

          return {
            ...p,
            total_stock: total,
            imagen_url: mainImg || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80',
            es_faltante: total <= 3 || gondola === 0,
          };
        });
      }
    } catch (err) {
      console.error('Excepción al conectar con Supabase producto:', err);
    }

    return INITIAL_PRODUCTOS;
  },

  /**
   * HU 3: Ingreso de mercadería (Compras) -> Guarda DIRECTAMENTE en Supabase
   */
  async registerIncome(params: {
    productoId?: string;
    nombre?: string;
    codigoBarras?: string;
    unidades?: string;
    precioVenta?: number;
    proveedorId: string;
    cantidad: number;
    precioCosto: number;
    ubicacion: UbicacionAfectada;
    imageFile?: File | null;
    usuarioId: string;
  }): Promise<{ success: boolean; product: ProductoConDetalle; error?: string }> {
    try {
      const now = new Date().toISOString();
      const validProvId = toValidUuidOrNull(params.proveedorId);
      const validUserId = toValidUuidOrNull(params.usuarioId);

      // 1. Subir imagen a Supabase Storage si se incluyó foto
      let uploadedImageUrl: string | null = null;
      if (params.imageFile) {
        const { url, error: uploadErr } = await uploadProductImage(params.imageFile);
        if (uploadErr) {
          console.warn('Aviso de storage:', uploadErr.message);
        }
        uploadedImageUrl = url;
      }

      // Si es un producto existente:
      if (params.productoId && toValidUuidOrNull(params.productoId)) {
        // Consultar el producto actual en Supabase
        const { data: current, error: getErr } = await supabase
          .from('producto')
          .select('*')
          .eq('id_producto', params.productoId)
          .single();

        let baseGondola = 0;
        let baseAlmacen = 0;
        let baseVenta = params.precioVenta || 0;

        if (!getErr && current) {
          baseGondola = Number(current.stock_gondola || 0);
          baseAlmacen = Number(current.stock_almacen || 0);
          baseVenta = params.precioVenta ?? Number(current.precio_venta || 0);
        }

        const addGondola = params.ubicacion === 'GONDOLA' || params.ubicacion === 'AMBAS' ? params.cantidad : 0;
        const addAlmacen = params.ubicacion === 'ALMACEN' ? params.cantidad : 0;

        const updatedGondola = baseGondola + addGondola;
        const updatedAlmacen = baseAlmacen + addAlmacen;

        // Actualizar en Supabase tabla 'producto'
        const { error: updateErr } = await supabase
          .from('producto')
          .update({
            stock_gondola: updatedGondola,
            stock_almacen: updatedAlmacen,
            id_proveedor: validProvId,
            precio_venta: baseVenta,
          })
          .eq('id_producto', params.productoId);

        if (updateErr) {
          return {
            success: false,
            product: null as any,
            error: `Error de Supabase al actualizar stock: ${updateErr.message} (Código ${updateErr.code})`,
          };
        }

        // Si se subió foto, insertar en 'imagen_producto'
        if (uploadedImageUrl) {
          await supabase.from('imagen_producto').insert({
            id_imagen: generateUUID(),
            id_producto: params.productoId,
            url_imagen: uploadedImageUrl,
            es_principal: true,
            fecha_subida: now,
          });
        }

        // Registrar en 'movimiento_inventario'
        await this.addMovement({
          id_producto: params.productoId,
          id_usuario: validUserId,
          id_proveedor: validProvId,
          tipo_movimiento: 'INGRESO',
          cantidad: params.cantidad,
          ubicacion_afectada: params.ubicacion,
          precio_costo: params.precioCosto,
          fecha_movimiento: now,
        });

        const updatedProduct: ProductoConDetalle = {
          id_producto: params.productoId,
          codigo_barras: current?.codigo_barras || params.codigoBarras || '',
          nombre: current?.nombre || params.nombre || '',
          unidades: current?.unidades || params.unidades || 'Unidad',
          stock_gondola: updatedGondola,
          stock_almacen: updatedAlmacen,
          precio_venta: baseVenta,
          estado: true,
          fecha_creacion: current?.fecha_creacion || now,
          id_proveedor: validProvId,
          total_stock: updatedGondola + updatedAlmacen,
          imagen_url: uploadedImageUrl || current?.imagen_url,
          es_faltante: (updatedGondola + updatedAlmacen) <= 3 || updatedGondola === 0,
        };

        return { success: true, product: updatedProduct };
      } else {
        // Crear NUEVO producto en tabla 'producto' de Supabase
        const newId = generateUUID();
        const initialGondola = params.ubicacion === 'GONDOLA' ? params.cantidad : 0;
        const initialAlmacen = params.ubicacion === 'ALMACEN' || params.ubicacion === 'AMBAS' ? params.cantidad : 0;
        const finalPrecioVenta = params.precioVenta || Number((params.precioCosto * 1.3).toFixed(2));
        const finalCodigo = params.codigoBarras?.trim() || `775${Math.floor(1000000000 + Math.random() * 9000000000)}`;

        const { error: insertErr } = await supabase.from('producto').insert({
          id_producto: newId,
          codigo_barras: finalCodigo,
          nombre: params.nombre || 'Producto Nuevo',
          unidades: params.unidades || 'Unidad',
          stock_gondola: initialGondola,
          stock_almacen: initialAlmacen,
          precio_venta: finalPrecioVenta,
          estado: true,
          fecha_creacion: now,
          id_proveedor: validProvId,
        });

        if (insertErr) {
          return {
            success: false,
            product: null as any,
            error: `Error de Supabase al insertar producto: ${insertErr.message} (Código ${insertErr.code}). Verifica que las políticas RLS permitan escritura en Supabase.`,
          };
        }

        if (uploadedImageUrl) {
          await supabase.from('imagen_producto').insert({
            id_imagen: generateUUID(),
            id_producto: newId,
            url_imagen: uploadedImageUrl,
            es_principal: true,
            fecha_subida: now,
          });
        }

        await this.addMovement({
          id_producto: newId,
          id_usuario: validUserId,
          id_proveedor: validProvId,
          tipo_movimiento: 'INGRESO',
          cantidad: params.cantidad,
          ubicacion_afectada: params.ubicacion,
          precio_costo: params.precioCosto,
          fecha_movimiento: now,
        });

        const newProd: ProductoConDetalle = {
          id_producto: newId,
          codigo_barras: finalCodigo,
          nombre: params.nombre || 'Producto Nuevo',
          unidades: params.unidades || 'Unidad',
          stock_gondola: initialGondola,
          stock_almacen: initialAlmacen,
          precio_venta: finalPrecioVenta,
          estado: true,
          fecha_creacion: now,
          id_proveedor: validProvId,
          total_stock: params.cantidad,
          imagen_url: uploadedImageUrl || undefined,
          es_faltante: params.cantidad <= 3 || initialGondola === 0,
        };

        return { success: true, product: newProd };
      }
    } catch (err: any) {
      console.error('Error general en registerIncome:', err);
      return { success: false, product: null as any, error: err.message };
    }
  },

  /**
   * HU 7: Venta -> Descuenta automáticamente 'stock_gondola' en Supabase
   */
  async registerSale(items: { productoId: string; cantidad: number }[], usuarioId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const now = new Date().toISOString();
      const validUserId = toValidUuidOrNull(usuarioId);

      for (const item of items) {
        if (!toValidUuidOrNull(item.productoId)) continue;

        // Consultar stock en piso actual desde Supabase
        const { data: prod, error: fetchErr } = await supabase
          .from('producto')
          .select('id_producto, nombre, stock_gondola, stock_almacen')
          .eq('id_producto', item.productoId)
          .single();

        if (fetchErr || !prod) {
          return { success: false, error: `No se encontró el producto en Supabase: ${fetchErr?.message}` };
        }

        const currentGondola = Number(prod.stock_gondola || 0);
        if (currentGondola < item.cantidad) {
          return {
            success: false,
            error: `Stock insuficiente en góndola para "${prod.nombre}". Disponible: ${currentGondola}, Solicitado: ${item.cantidad}`,
          };
        }

        const newGondola = currentGondola - item.cantidad;

        // Descontar en Supabase
        const { error: updateErr } = await supabase
          .from('producto')
          .update({ stock_gondola: newGondola })
          .eq('id_producto', item.productoId);

        if (updateErr) {
          return { success: false, error: `Error en Supabase al descontar stock: ${updateErr.message}` };
        }

        // Registrar movimiento VENTA en Supabase
        const movRes = await this.addMovement({
          id_producto: item.productoId,
          id_usuario: validUserId,
          id_proveedor: null,
          tipo_movimiento: 'VENTA',
          cantidad: item.cantidad,
          ubicacion_afectada: 'GONDOLA',
          precio_costo: null,
          fecha_movimiento: now,
        });
        if (!movRes.success) {
          return {
            success: false,
            error: `Stock descontado, pero Supabase bloqueó el registro en movimiento_inventario: ${movRes.error}`,
          };
        }
      }

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  /**
   * HU 6: Modo Auditoría -> Sobrescribe stock físico en Supabase y registra descuadre
   */
  async registerAudit(params: {
    productoId: string;
    stockGondolaContado: number;
    stockAlmacenContado: number;
    usuarioId: string;
    motivoAjuste?: string;
  }): Promise<{ success: boolean; diferenciaGondola: number; diferenciaAlmacen: number; error?: string }> {
    try {
      const validProdId = toValidUuidOrNull(params.productoId);
      const validUserId = toValidUuidOrNull(params.usuarioId);
      if (!validProdId) return { success: false, diferenciaGondola: 0, diferenciaAlmacen: 0, error: 'ID de producto inválido' };

      const { data: current, error: getErr } = await supabase
        .from('producto')
        .select('*')
        .eq('id_producto', validProdId)
        .single();

      if (getErr || !current) {
        return { success: false, diferenciaGondola: 0, diferenciaAlmacen: 0, error: 'No se pudo leer el producto de Supabase' };
      }

      const prevGondola = Number(current.stock_gondola || 0);
      const prevAlmacen = Number(current.stock_almacen || 0);

      const difGondola = params.stockGondolaContado - prevGondola;
      const difAlmacen = params.stockAlmacenContado - prevAlmacen;
      const now = new Date().toISOString();

      // Sobrescribir en Supabase
      const { error: updateErr } = await supabase
        .from('producto')
        .update({
          stock_gondola: params.stockGondolaContado,
          stock_almacen: params.stockAlmacenContado,
        })
        .eq('id_producto', validProdId);

      if (updateErr) {
        return { success: false, diferenciaGondola: 0, diferenciaAlmacen: 0, error: `Error en Supabase: ${updateErr.message}` };
      }

      // Registrar movimiento AUDITORIA en Supabase
      await this.addMovement({
        id_producto: validProdId,
        id_usuario: validUserId,
        id_proveedor: null,
        tipo_movimiento: 'AUDITORIA',
        cantidad: Math.abs(difGondola + difAlmacen),
        ubicacion_afectada: difGondola !== 0 && difAlmacen !== 0 ? 'AMBAS' : (difGondola !== 0 ? 'GONDOLA' : 'ALMACEN'),
        precio_costo: null,
        fecha_movimiento: now,
      });

      return {
        success: true,
        diferenciaGondola: difGondola,
        diferenciaAlmacen: difAlmacen,
      };
    } catch (err: any) {
      return { success: false, diferenciaGondola: 0, diferenciaAlmacen: 0, error: err.message };
    }
  },

  /**
   * Traslado Almacén -> Góndola en Supabase
   */
  async transferToGondola(productoId: string, cantidad: number, usuarioId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const validProdId = toValidUuidOrNull(productoId);
      const validUserId = toValidUuidOrNull(usuarioId);
      if (!validProdId) return { success: false, error: 'ID de producto inválido' };

      const { data: current, error: getErr } = await supabase
        .from('producto')
        .select('*')
        .eq('id_producto', validProdId)
        .single();

      if (getErr || !current) return { success: false, error: 'Producto no encontrado en Supabase' };

      const almacen = Number(current.stock_almacen || 0);
      if (almacen < cantidad) {
        return { success: false, error: `Stock en almacén insuficiente (${almacen}) para trasladar ${cantidad}` };
      }

      const newAlmacen = almacen - cantidad;
      const newGondola = Number(current.stock_gondola || 0) + cantidad;

      const { error: updateErr } = await supabase
        .from('producto')
        .update({
          stock_almacen: newAlmacen,
          stock_gondola: newGondola,
        })
        .eq('id_producto', validProdId);

      if (updateErr) return { success: false, error: `Error en Supabase: ${updateErr.message}` };

      await this.addMovement({
        id_producto: validProdId,
        id_usuario: validUserId,
        id_proveedor: null,
        tipo_movimiento: 'TRASLADO_GONDOLA',
        cantidad,
        ubicacion_afectada: 'GONDOLA',
        precio_costo: null,
        fecha_movimiento: new Date().toISOString(),
      });

      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  /**
   * HU 4: Historial de precios de costo de compras desde Supabase
   */
  async getCostHistory(): Promise<{
    movimientoId: string;
    productoNombre: string;
    codigoBarras: string;
    fecha: string;
    precioCosto: number;
    precioVenta: number;
    margenPorcentaje: number;
    cantidadComprada: number;
    proveedorNombre: string;
  }[]> {
    const movements = await this.getMovements();
    const products = await this.getProducts();
    const suppliers = await this.getSuppliers();

    return movements
      .filter(m => m.tipo_movimiento === 'INGRESO' && m.precio_costo && m.precio_costo > 0)
      .map(m => {
        const prod = products.find(p => p.id_producto === m.id_producto);
        const prov = suppliers.find(s => s.id_proveedor === m.id_proveedor);
        const pVenta = Number(prod?.precio_venta || 0);
        const pCosto = Number(m.precio_costo || 0);
        const margin = pVenta > 0 ? Number((((pVenta - pCosto) / pVenta) * 100).toFixed(1)) : 0;

        return {
          movimientoId: m.id_movimiento,
          productoNombre: prod?.nombre || 'Producto Desconocido',
          codigoBarras: prod?.codigo_barras || '-',
          fecha: m.fecha_movimiento,
          precioCosto: pCosto,
          precioVenta: pVenta,
          margenPorcentaje: margin,
          cantidadComprada: Number(m.cantidad || 0),
          proveedorNombre: prov?.razon_social || 'Proveedor',
        };
      })
      .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
  },

  /**
   * Obtiene todos los movimientos de inventario de Supabase
   */
  async getMovements(): Promise<MovimientoInventario[]> {
    try {
      const { data, error } = await supabase
        .from('movimiento_inventario')
        .select('*')
        .order('fecha_movimiento', { ascending: false });

      if (error) {
        console.error('Error al leer movimiento_inventario en Supabase:', error.message);
      } else if (data && data.length > 0) {
        return data;
      }
    } catch (err) {
      console.error('Excepción en getMovements:', err);
    }

    return INITIAL_MOVIMIENTOS;
  },

  /**
   * Obtiene movimientos reales en Supabase junto con estado de consulta para el Dashboard
   */
  async getLiveMovements(): Promise<{ movements: MovimientoInventario[]; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('movimiento_inventario')
        .select('*')
        .order('fecha_movimiento', { ascending: false });

      if (error) {
        console.error('Error al leer movimiento_inventario en Supabase:', error.message);
        return { movements: [], error: `${error.message} (${error.code || 'Supabase'})` };
      }

      return { movements: data || [] };
    } catch (err: any) {
      console.error('Excepción en getLiveMovements:', err);
      return { movements: [], error: err?.message || 'Error de conexión con Supabase' };
    }
  },

  /**
   * Inserta un movimiento en la tabla 'movimiento_inventario' de Supabase
   */
  async addMovement(mov: Partial<MovimientoInventario>): Promise<{ success: boolean; error?: string }> {
    const validProdId = toValidUuidOrNull(mov.id_producto);
    const validUserId = toValidUuidOrNull(mov.id_usuario);
    const validProvId = toValidUuidOrNull(mov.id_proveedor);

    const fullMov = {
      id_movimiento: generateUUID(),
      id_producto: validProdId,
      id_usuario: validUserId,
      id_proveedor: validProvId,
      tipo_movimiento: mov.tipo_movimiento || 'INGRESO',
      cantidad: mov.cantidad || 0,
      ubicacion_afectada: mov.ubicacion_afectada || 'GONDOLA',
      precio_costo: mov.precio_costo ?? null,
      fecha_movimiento: mov.fecha_movimiento || new Date().toISOString(),
    };

    try {
      const { error } = await supabase.from('movimiento_inventario').insert(fullMov);
      if (error) {
        console.warn('Aviso al insertar movimiento en Supabase:', error.message, error.code);
        // Si falla por llave foránea (ej. id_usuario aún no existe en tabla usuario), reintentar sin id_usuario/id_proveedor
        if (error.code === '23503' || error.message?.toLowerCase().includes('foreign key')) {
          const { error: retryErr } = await supabase.from('movimiento_inventario').insert({
            ...fullMov,
            id_usuario: null,
            id_proveedor: null,
          });
          if (!retryErr) {
            return { success: true };
          }
          return { success: false, error: `${retryErr.message} (Código ${retryErr.code})` };
        }
        return { success: false, error: `${error.message} (Código ${error.code})` };
      }
      return { success: true };
    } catch (e: any) {
      console.warn('Excepción al insertar movimiento en Supabase:', e);
      return { success: false, error: e?.message || 'Error al registrar movimiento' };
    }
  },

  /**
   * Poblar catálogo base de Minimarket Teodos en Supabase si está vacío
   */
  async seedInitialDataToSupabase(): Promise<{ success: boolean; message: string }> {
    try {
      // 1. Roles
      const { error: errRoles } = await supabase.from('rol').upsert(INITIAL_ROLES);
      if (errRoles) return { success: false, message: `Error en roles: ${errRoles.message}` };

      // 2. Proveedores
      const { error: errSuppliers } = await supabase.from('proveedor').upsert(INITIAL_PROVEEDORES);
      if (errSuppliers) return { success: false, message: `Error en proveedores: ${errSuppliers.message}` };

      // 3. Productos
      const prodsToInsert = INITIAL_PRODUCTOS.map(p => ({
        id_producto: p.id_producto,
        codigo_barras: p.codigo_barras,
        nombre: p.nombre,
        unidades: p.unidades,
        stock_gondola: p.stock_gondola,
        stock_almacen: p.stock_almacen,
        precio_venta: p.precio_venta,
        estado: true,
        fecha_creacion: p.fecha_creacion,
        id_proveedor: p.id_proveedor,
      }));

      const { error: errProducts } = await supabase.from('producto').upsert(prodsToInsert);
      if (errProducts) return { success: false, message: `Error en productos: ${errProducts.message}` };

      return { success: true, message: '¡Datos iniciales de Teodos sincronizados exitosamente con Supabase!' };
    } catch (err: any) {
      return { success: false, message: err.message };
    }
  },
};
