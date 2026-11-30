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
