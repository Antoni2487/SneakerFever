# Frontend Angular para el APF3 — Diseño

**Fecha:** 15-nov-2026 · **Entrega:** miércoles 18-nov-2026 (APF3, semana 15) · **Rama:** `feature/frontend-angular`

## 1. Intención y porqué

El curso (Desarrollo Web Integrado) pide en el APF3 un front-end **Angular + TypeScript + SASS**
integrado con la API REST de Spring Boot. El proyecto ya tiene un frontend React completo, pero
se reutiliza de un ciclo anterior y en el APF2 la demo mostró cosas que el docente no había
pedido ("yo no he pedido eso"). Por eso la regla de esta entrega es:

> **Cada criterio de la rúbrica tiene una evidencia concreta y visible en Angular, y no se
> presenta nada que no se haya pedido.**

El éxito se mide con la rúbrica (ver §3), no con la cantidad de pantallas.

## 2. Objetivos, no-objetivos y anti-objetivos

**Objetivos (alcance del APF3):**

| Pantalla / pieza | Qué demuestra |
|---|---|
| Login | Formulario reactivo con validación, JWT, manejo de errores (401, red) |
| Layout (shell + sidebar + topbar) | Rutas hijas, menú según permisos del perfil, logout |
| Categorías (CRUD) | CRUD completo, persistencia, validaciones, confirmación al eliminar |
| Productos (CRUD paginado) | Paginación en el servidor, selects de categoría/marca, validaciones numéricas, filtro de búsqueda |
| Ventas (listar + nueva venta contado + anular + ver detalle) | Flujo completo interfaz → API → BD: crea venta, descuenta stock, genera comprobante |
| 403 / 404 | Restricción de acceso visible |

**No-objetivos (quedan en "Limitaciones y pendientes" del informe, para la semana 18):**
Clientes, Marcas, Usuarios, Perfiles, Inventario, Dashboard, Personalización, ventas a crédito
y cobranza, subida de imágenes por archivo (solo URL), sitio público (landing, catálogo,
carrito). Cambios de backend (salvo bugs que bloqueen el frontend).

**Anti-objetivos (fracaso aunque funcione):**
- Que React aparezca en la entrega o en la demo.
- Que se vea Tailwind en lugar de SASS.
- Que la demo se pierda en funcionalidades extra en lugar de mostrar cada criterio.
- No llegar al miércoles con algo ejecutable: el núcleo (login + layout + Categorías) se termina primero.

## 3. Mapa rúbrica → evidencia

| Criterio (peso) | Evidencia en el código |
|---|---|
| Arquitectura (10%) | Diagrama Angular → proxy/nginx → API REST → Spring Boot → MySQL (se arma con el informe) |
| Estructura y componentes (15%) | `core/`, `shared/`, `features/`; componentes standalone reutilizables (tabla paginada, modal, confirmación, campo con error) |
| SASS (5%) | `src/styles/` con `_variables`, `_mixins`, `_base`, `_components`; `.scss` por componente usando variables/mixins; nesting |
| Rutas (10%) | `app.routes.ts` con rutas hijas, lazy loading por feature, `authGuard`, `permisoGuard`, ruta 404 |
| Formularios (10%) | Reactive Forms con `Validators` que reflejan las reglas del backend + errores de campo devueltos por el servidor (`errors`) |
| Comunicación entre componentes (parte de 15%/10%) | `input()`/`output()` (tabla → página, modal → página, confirmación), servicio compartido con signals (`AuthService`, `ToastService`) |
| Servicios y API REST (20%) | Un servicio por dominio (`CategoriaService`, `ProductoService`, `VentaService`, ...) con `HttpClient`; GET/POST/PUT/DELETE reales |
| Integración y persistencia (15%) | Crear venta → stock del producto baja → venta aparece en listado tras recargar |
| Auth + errores (10%) | Login JWT, refresh por cookie, interceptor `Bearer`, guards, 401→login, 403 visible, errores de red/servidor/validación con mensajes |
| Pruebas (5%) | Tests unitarios (servicios, interceptor, guard, validaciones) + checklist de evidencias manuales contra el backend real |

## 4. Restricciones

- Backend Spring Boot **sin cambios** (ya es API REST; JWT + `@PreAuthorize` por permiso).
- Formato de respuesta del backend: `{ success, message?, errors?: {campo: msg}, data?, ... }`.
  Ventas usa **snake_case** (`tipo_comprobante`, `forma_pago`, `detalles`, ...); Categoría/Producto, camelCase.
- Plazo: miércoles 18-nov. Hay que poder detenerse en cualquier fase con algo presentable.
- El backend de pruebas corre en Docker (MySQL + `acceso.sql`), ver memoria `docker-local-dev`.

## 5. Enfoques considerados

- **A. Núcleo bien demostrado (elegido por el usuario).** Login, layout, Categorías, Productos,
  Ventas. Cubre los 9 criterios con margen y deja pendientes legítimos para la semana 18.
- **B. Migrar las 16 pantallas de React.** Descartado: no llega con calidad al miércoles y repite
  el problema del APF2 (mostrar más de lo pedido).

Decisiones de "cómo" (tomadas por Claude, el usuario delegó):
- **Angular reemplaza `frontend/`** en lugar de convivir con React. Durante el trabajo se crea en
  `frontend-angular/` para poder consultar el React como referencia; al terminar, se borra
  `frontend/` (React) y se renombra `frontend-angular/` → `frontend/`. React queda solo en el historial de git.
- **Solo SASS**, sin Tailwind ni librerías de UI (Angular Material/Bootstrap) — así el criterio de
  SASS se evidencia con estilos propios. Íconos: Bootstrap Icons por CDN/npm (solo íconos).
- **Mismo modelo de auth que React**: access token en memoria, refresh con cookie httpOnly.

## 6. Diseño

**Versión y configuración:** Angular CLI 22 (estable actual), componentes standalone, signals,
`--style=scss`, sin SSR, control flow (`@if`, `@for`). Proxy de desarrollo `proxy.conf.json`
que proxea **solo** `/api` y las subrutas `/<dominio>/api` (`/categorias/api`, `/productos/api`,
`/marcas/api`, `/ventas/api`, `/clientes/api`, `/uploads`) — nunca la ruta base de un dominio,
porque un F5 en `/categorias` caería en el backend (bug ya visto dos veces con Vite).

**Estructura:**
```
frontend-angular/src/
  styles/ _variables.scss _mixins.scss _base.scss _components.scss  (styles.scss los importa con @use)
  app/
    core/
      auth/ auth.service.ts  auth.interceptor.ts  auth.guard.ts  permiso.guard.ts
      http/ api-error.ts  error.interceptor.ts  api.types.ts (ApiEnvelope)
      layout/ shell, sidebar, topbar
    shared/
      components/ modal, confirm-dialog, data-table/paginator, field-error, toast
      models/ categoria.ts producto.ts venta.ts usuario.ts
    features/
      auth/login
      categorias/ (lista + formulario)        categoria.service.ts
      productos/  (lista paginada + formulario) producto.service.ts
      ventas/     (lista + nueva venta + detalle) venta.service.ts
      errors/     not-found, forbidden
    app.routes.ts  app.config.ts
```

**Autenticación:**
- `AuthService` guarda `usuario` y `accessToken` en signals (memoria, nunca localStorage).
- Al arrancar (`provideAppInitializer`): `POST /api/auth/refresh` (cookie httpOnly) → si hay token,
  `GET /api/auth/me`. Login: `POST /api/auth/login` `{usuario, clave}`. Logout: `POST /api/auth/logout`.
- `authInterceptor` agrega `Authorization: Bearer` y `withCredentials` a `/api/auth/*`; ante un 401
  intenta **un** refresh (compartido entre peticiones simultáneas) y reintenta; si falla, limpia sesión y va a `/login`.
- Referencia exacta del comportamiento: `frontend/src/lib/apiClient.ts` y `frontend/src/context/AuthContext.tsx`.

**Autorización:**
- Menú: `usuario.perfil.opciones` (cada `Opcion` tiene `nombre`, `ruta`, `icono`, `permiso`); solo
  se muestran las de las rutas implementadas.
- `permisoGuard` usa `data: { permiso: 'CODIGO' }` en la ruta y lo compara con los `permiso` de las
  opciones; sin permiso → `/403`. El backend sigue siendo quien decide (403 real).
- Códigos y rutas reales (`seguridad/Permisos.java`, tabla `opciones` de `acceso.sql`):
  `CATEGORIAS` → `/categorias`, `PRODUCTOS` → `/productos`, `VENTAS` → `/ventas`.
- Permisos cruzados ya resueltos en el backend: con `PRODUCTOS` se puede leer
  `/categorias/api/activas` y `/marcas/api/activas`; con `VENTAS` se puede leer
  `/productos/api/listarDisponibles` (selector de productos de la venta),
  `/clientes/api/documento/{doc}` y `/clientes/api/consultar-documento/{doc}`.

**Manejo de errores:** `errorInterceptor` convierte toda falla en `ApiError {status, message, errors}`:
status 0 → "No se pudo conectar con el servidor"; mensaje del backend si viene; si no, mensaje por
código (401/403/404/405/5xx), igual que `mensajePorEstado` de React. Los formularios pintan
`errors[campo]` bajo cada control; el resto se muestra con `ToastService`.

**Pantallas:**
- *Categorías:* listado (`GET /categorias/api/listar`), búsqueda en cliente, crear
  (`POST /api/crear`), editar (`PUT /api/actualizar/{id}`), activar/desactivar
  (`PUT /api/cambiar-estado/{id}`), eliminar (`DELETE /api/eliminar/{id}`) con confirmación.
  Validación: nombre requerido 2–100, descripción ≤500.
- *Productos:* listado paginado (`GET /productos/api/pagina?page&size&q`), formulario con
  categorías y marcas activas (`/categorias/api/activas`, `/marcas/api/activas`), mismas operaciones
  CRUD. Validación: nombre 2–200, precio > 0, descuento 0–100, stock y stock mínimo ≥ 0, género,
  categoría y marca obligatorios, imagen como URL ≤500.
- *Ventas:* listado paginado (`/ventas/api/pagina`), detalle (`/ventas/api/{id}`), anular
  (`PUT /ventas/api/anular/{id}`) con confirmación, nueva venta **al contado**: documento del
  cliente (buscar `/clientes/api/documento/{doc}`, si no existe `/clientes/api/consultar-documento/{doc}`),
  tipo de comprobante + serie activa (`/ventas/api/series/activas?tipo_comprobante=`), regla SUNAT
  (Factura solo con RUC de 11 dígitos), selector de productos (`/productos/api/listarDisponibles`), cantidades ≤ stock, total en vivo,
  `POST /ventas/api/crear`. Referencia del payload: `frontend/src/components/ventas/NuevaVentaModal.tsx`.
- Ruta inicial tras login: la primera opción permitida del menú.

**Pruebas:** tests unitarios con el runner por defecto del CLI para `AuthService`,
`authInterceptor` (agrega Bearer, refresca ante 401), `permisoGuard`, `errorInterceptor`
(status 0, 4xx con/ sin mensaje) y los validadores de los formularios. Además, una checklist
manual en `docs/apf3-evidencias.md` con los flujos a capturar para el informe.

**Infraestructura (al final, al renombrar):** `frontend/Dockerfile` (build Angular + nginx con
`try_files` para el SPA y proxy de las mismas rutas `/api`), servicio `frontend` de
`docker-compose.yml`, job `frontend` de `.github/workflows/ci.yml` (`npm ci`, `ng build`, `ng test`
en modo headless). README: cómo levantar backend y frontend.

## 7. Orden de trabajo (cada fase deja algo demostrable)

1. Proyecto Angular + SASS base + proxy + auth completa + layout + 403/404.
2. Categorías.
3. Productos.
4. Ventas.
5. Tests, reemplazo de `frontend/`, Docker, CI, README, checklist de evidencias.

## 8. Queda a criterio del implementador

Diseño visual (paleta tomada del React actual), nombres internos, tamaño de página por defecto,
cómo mostrar la confirmación (componente propio — preferido para evidenciar `output()`).
