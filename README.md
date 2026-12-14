# La Font Ecolodge — Plataforma Web de Lujo & CMS Administrable

Aplicación web full-stack en **React + JavaScript + Tailwind CSS** y **Node.js + Express + SQLite** diseñada para **La Font Ecolodge** (Buenavista, Quindío, Colombia).

## Características Principales

### 1. Sitio Público de Lujo (Rol Cliente)
- **Hero inmersivo** con barra flotante de consulta de disponibilidad (Llegada, Salida, Huéspedes).
- **100% Bilingüe (Español / Inglés)** con cambio instantáneo y conversión orientativa COP/USD.
- **Totalmente Responsivo y Cross-Browser** (Celulares, Tablets, Escritorio; Chrome, Safari, Firefox, Edge).
- **Catálogo de Cabañas y Suites** con vista dedicada, galería múltiple y **Calendario de Disponibilidad en Tiempo Real**.
- **Flujo Completo de Reserva hacia WhatsApp**: selección de fechas libres, experiencias adicionales, datos del huésped, registro de solicitud en base de datos y redirección automática al chat de WhatsApp oficial de La Font con el resumen completo para coordinar el pago.
- **Secciones Editoriales**: Esencia/Historia, Gastronomía & Desayuno, Experiencias & Bienestar (Spa/Jacuzzi), Galería con Lightbox, Reseñas Verificadas y Mapa Interactivo (Buenavista, Quindío).

### 2. Panel de Administrador Totalmente Autogestionable (`/admin`)
- **Acceso protegido por rol Administrador** (`/admin/login`).
- **CRUD completo de Cabañas** (crear, editar, activar/ocultar, eliminar, precios, textos ES/EN y subida segura de fotografías reales).
- **Calendario y Bloqueos Manuales**: clic en cualquier fecha o bloqueo por rango (Booking.com, mantenimiento, reserva directa).
- **Gestión de Reservas WhatsApp**: aprobar/confirmar pago (bloquea fechas automáticamente en el calendario), cancelar (libera fechas), registrar reservas manuales y abrir chat WhatsApp directo con el huésped.
- **CMS Total de Contenido**: edición en vivo de Hero, Historia, Gastronomía, Experiencias, Galería y Reseñas.
- **Configuración de WhatsApp**: número oficial y mensaje de saludo ES/EN editables en cualquier momento.
- **Listo para Fase 2 (Booking.com iCal automático)**: cada cabaña ya expone su feed estándar RFC 5545 (`/api/ical/cabin/:id.ics`) y campo para URL iCal de importación.

### 3. Protocolos de Seguridad Implementados
- **Cabeceras HTTP seguras (`Helmet`)**: Content-Security-Policy (CSP), `X-Content-Type-Options: nosniff`, `X-Frame-Options`, `Referrer-Policy`.
- **Autenticación segura**: Contraseñas cifradas con `bcryptjs` (12 rounds), JWT firmado en cookies `HttpOnly` + `SameSite=Lax` (+ `Secure` en producción).
- **Protección contra fuerza bruta**: `express-rate-limit` por IP y bloqueo temporal de cuenta tras 5 intentos fallidos.
- **Protección CSRF**: Validación de `Origin` + cabecera personalizada `X-Requested-With`.
- **Validación y sanitización estricta**: Esquemas `Zod`, consultas SQL 100% parametrizadas (anti-SQLi) y sanitización anti-XSS.
- **Subida de imágenes segura**: Validación de MIME + verificación de *magic bytes* reales del archivo (JPG/PNG/WebP), tamaño máximo 8 MB y nombres aleatorios criptográficos.
- **Cálculo de precios 100% en servidor** (nunca se confía en totales enviados por el navegador) y **Registro de Auditoría** en el Panel Admin.

## Ejecución Local

```bash
# 1. Instalar dependencias (si aún no están instaladas)
npm run install:all

# 2. Iniciar Backend (puerto 4000) y Frontend (puerto 5173) en paralelo
npm run dev
```

- **Sitio público:** `http://localhost:5173`
- **Panel Administrador:** `http://localhost:5173/admin`

## Credenciales Iniciales de Administrador
> ⚠️ **Importante:** Cambia la contraseña desde **Panel Admin → WhatsApp y Seguridad** antes de publicar en producción y actualiza `JWT_SECRET` en `server/.env`.

- **Correo:** `admin@lafontecolodge.com`
- **Contraseña inicial:** `LaFont2026!Secure`
