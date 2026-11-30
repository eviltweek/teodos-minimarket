# 🛒 Minimarket Teodos - Sistema PWA de Gestión de Inventarios y Ventas

**Trabajo Final:** Curso de Innovación y Negocios Digitales (ESAN)  
**Negocio:** Minimarket Teodos  
**Problema resuelto:** Sustitución del cuaderno físico por una aplicación web móvil e instalable (PWA) para control de inventarios en piso, quiebres de stock, reposición y compras.

---

## 🚀 Stack Tecnológico
- **Lenguaje:** TypeScript
- **Framework Web:** Next.js 14 (App Router) + React 18
- **Estilos:** Tailwind CSS + shadcn/ui design tokens
- **Base de Datos:** PostgreSQL en Supabase
- **Autenticación:** Supabase Auth (Email / Password)
- **Almacenamiento de Archivos:** Supabase Storage (Bucket `productos`)
- **PWA:** Web App Manifest + Service Worker para instalación en celulares (Android & iOS)
- **Lector de Códigos de Barras:** html5-qrcode con cámara móvil y feedback auditivo

---

## 👥 Roles del Negocio
1. **Administrador:** Acceso completo, dashboard de KPIs, historial confidencial de precios de costo y márgenes de ganancia (HU 4), auditorías (HU 6) y gestión general.
2. **Cajero:** Módulo de cobro rápido / POS táctil (HU 7) con resta automática de stock en góndola, consulta de inventario (HU 1) y lista de faltantes (HU 2).
3. **Reponedor:** Consulta de stock góndola/almacén (HU 1), recepción de compras con fotos (HU 3), traslado interno a góndola, faltantes (HU 2) y auditoría física (HU 6).

---

## 📋 Historias de Usuario Desarrolladas
- **HU 1:** Búsqueda y consulta de stock en tiempo real diferenciando **Góndola** (piso de venta) vs **Almacén** (reserva).
- **HU 2:** Marcado de productos agotados y generación de **Lista de Faltantes** con exportación directa para pedidos por WhatsApp.
- **HU 3:** Formulario móvil para ingreso de compras con fotos en Supabase Storage y actualización matemática del stock.
- **HU 4:** Vista restringida (solo Admin) del historial de precios de costo de compra y cálculo de márgenes comerciales.
- **HU 6:** Modo Auditoría física para comparar stock en sistema vs contado real, calculando descuadres (+/-).
- **HU 7:** Caja registradora / POS con validación de existencia en góndola y descuento automático al cobrar.

---

## ⚙️ Configuración y Ejecución

1. **Variables de Entorno (`.env.local`):**
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://qqbeakcxdkjfuupjdgiw.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
   ```
   *(Este archivo se encuentra protegido en `.gitignore` para no exponer credenciales sensibles)*

2. **Iniciar en modo desarrollo:**
   ```bash
   npm run dev
   ```
   Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

3. **Compilar para producción:**
   ```bash
   npm run build
   npm run start
   ```

---

## 📅 Bitácora de Desarrollo del Proyecto

| Fecha | Hito / Tarea Realizada | Estado | Detalle Técnico |
| :--- | :--- | :--- | :--- |
| **01/11/2026** | Modelo de datos relacional en PostgreSQL | ✅ Completado | Tablas `rol`, `usuario`, `producto`, `proveedor`, `imagen_producto`, `movimiento_inventario`. |
| **01/11/2026** | Inicialización PWA con Next.js 14 App Router | ✅ Completado | Configuración de Service Worker, Web App Manifest e iconos responsivos. |
| **01/11/2026** | Autenticación Supabase Auth y sincronización de roles | ✅ Completado | Pantalla de registro obligatoria con asignación de rol (`Administrador`, `Cajero`, `Reponedor`). |
| **01/11/2026** | HU 1: Stock Góndola vs Almacén + Lector de Código de Barras | ✅ Completado | Escáner con cámara móvil, feedback auditivo beep y tarjetas de producto en tiempo real. |
| **01/11/2026** | HU 2: Faltantes y Pedidos WhatsApp por Proveedor | ✅ Completado | Agrupación automática por proveedor y generación de pedidos con 1 clic a WhatsApp. |
| **01/11/2026** | HU 3: Ingreso de Mercadería y Fotos a Supabase Storage | ✅ Completado | Subida a bucket público `productos` y registro de movimiento en kardex. |
| **01/11/2026** | HU 4: Historial de Costos y Márgenes (Solo Administrador) | ✅ Completado | Restricción de seguridad por rol y visualización de evolución de costos de compra. |
| **01/11/2026** | HU 6: Auditoría de Stock Físico y Descuadres (+/-) | ✅ Completado | Recuento físico comparativo y justificación de descuadres. |
| **01/11/2026** | HU 7: Caja Registradora / POS táctil con descuento automático | ✅ Completado | Cobro en múltiples medios de pago y resta en tiempo real del stock en góndola. |
| **01/11/2026** | Módulo de Gestión de Proveedores | ✅ Completado | Directorio telefónico, correo y creación de nuevos proveedores conectados a Supabase. |
| **01/11/2026** | Redirección Home en Logo/Nombre "Teodos" | ✅ Completado | Acceso directo a consulta de inventario reseteando filtros y scroll. |
| **01/11/2026** | Arquitectura RLS en Supabase y Trigger `SECURITY DEFINER` | ✅ Completado | Seguridad de nivel empresarial en base de datos y resolución de error 42501. |
| **01/11/2026** | Optimización de Interfaz Responsive para PC | ✅ Completado | Dock flotante en `BottomNav` y compensación de scroll `pb-52` para tarjetas. |
| **25/11/2026** | Optimización de Service Worker (Network-First) | ✅ Completado | Corrección de errores 404 por desincronización de caché estática. |
| **30/11/2026** | Integración y versionamiento con Git / GitHub | ✅ Completado | Repositorio remoto vinculado en `eviltweek/teodos-minimarket.git` con claves protegidas. |
| **30/11/2026** | Configuración para despliegue Cloud en Vercel con HTTPS | ✅ Completado | Soporte nativo para PWA e integración con Supabase Auth Redirect URLs. |
