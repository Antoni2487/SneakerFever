# Frontend Angular APF3 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Frontend Angular (TS + SASS) para Login, layout con permisos, Categorías, Productos y Ventas al contado, consumiendo la API REST existente de Spring Boot, que reemplaza al React de `frontend/`.

**Architecture:** Angular 22 standalone + signals, lazy routes por feature, `HttpClient` con dos interceptores (auth/refresh y errores), servicios por dominio, SASS propio. Se construye en `frontend-angular/` y en la última tarea reemplaza a `frontend/`.

**Tech Stack:** Angular CLI 22, TypeScript, SCSS, Reactive Forms, Vitest (runner por defecto de `ng test`), Bootstrap Icons (solo íconos), nginx para Docker.

**Spec:** `docs/superpowers/specs/2026-11-15-frontend-angular-apf3-design.md`

## Global Constraints

- Sin Tailwind, Angular Material ni Bootstrap CSS. Solo SASS propio + `bootstrap-icons`.
- Backend sin cambios. Envoltura de respuesta: `{ success, message?, errors?: Record<string,string>, data?, ... }`.
- Ventas usa snake_case en request y response; Categoría/Producto camelCase.
- Access token solo en memoria (signal). Nunca `localStorage`/`sessionStorage`.
- `/api/auth/refresh` y `/api/auth/logout` con `withCredentials: true` (cookie httpOnly, path restringido).
- Proxy de desarrollo: solo `/api`, `/<dominio>/api` y `/uploads`; nunca la ruta base de un dominio.
- Permisos: `CATEGORIAS`→`/categorias`, `PRODUCTOS`→`/productos`, `VENTAS`→`/ventas`.
- Paginación del backend: `?page=0&size=10&q=` → `{ success, data, page, size, totalElements, totalPages }`; tamaño por defecto 10, máximo 100.
- Textos de UI en español.
- Comandos desde `frontend-angular/`: `npx ng test --watch=false`, `npx ng build`.

## Review Focus

1. Varias peticiones reciben 401 a la vez (access token de 30 min vencido): debe dispararse **un solo** refresh y todas reintentan → test en Task 3.
2. Backend caído (status 0 / 502 del proxy): mensaje "No se pudo conectar con el servidor..." / "El backend no responde (502)...", nunca un error crudo → test en Task 2.
3. Error de validación del servidor (p. ej. nombre de categoría duplicado, 400 con `errors.nombre`): debe aparecer bajo el campo, no solo como toast → test en Task 5 (`applyServerErrors`).
4. F5 en `/productos` o `/ventas` en desarrollo: debe cargar el SPA, no el backend → verificación manual en Task 1 y en Task 10 (nginx `try_files`).
5. Doble clic en "Guardar"/"Registrar venta": no debe crear dos registros → el botón se deshabilita mientras `saving()`; test en Task 6 y Task 9.

---

### Task 1: Proyecto Angular, SASS base y proxy

**Files:**
- Create: `frontend-angular/` (vía CLI), `frontend-angular/proxy.conf.json`, `frontend-angular/src/styles/{_variables,_mixins,_base,_components}.scss`
- Modify: `frontend-angular/src/styles.scss`, `frontend-angular/angular.json` (proxyConfig en `serve`, `stylePreprocessorOptions.includePaths: ["src/styles"]`), `frontend-angular/src/index.html` (título "SneakerFever"), copiar `frontend/public/images/` → `frontend-angular/public/images/`

**Interfaces:**
- Produces: variables SASS `$color-primary`, `$color-danger`, `$color-success`, `$color-warning`, `$color-text`, `$color-muted`, `$color-bg`, `$color-surface`, `$radius`, `$shadow`, `$sidebar-width`; mixins `card`, `button-variant($bg, $fg)`, `respond-to($bp)`; clases globales `.btn`, `.btn-primary`, `.btn-danger`, `.btn-ghost`, `.input`, `.badge`, `.card`, `.table`. Componentes importan con `@use 'variables' as *;`.

- [ ] **Step 1:** `npx -y @angular/cli@22 new frontend-angular --style=scss --routing --ssr=false --skip-git --defaults` en la raíz del repo.
- [ ] **Step 2:** `npm i bootstrap-icons`; agregarlo en `angular.json` → `styles`.
- [ ] **Step 3:** Crear parciales SASS con los valores de la paleta del React (`frontend/src/index.css`), `styles.scss` solo con `@use`.
- [ ] **Step 4:** `proxy.conf.json` hacia `http://localhost:8082` para: `/api`, `/categorias/api`, `/productos/api`, `/marcas/api`, `/ventas/api`, `/clientes/api`, `/uploads`.
- [ ] **Step 5:** Verificar: `npx ng build` OK y `npx ng test --watch=false` OK (test por defecto).
- [ ] **Step 6:** Commit `feat(angular): proyecto base con SASS y proxy`.

### Task 2: Errores HTTP (`ApiError` + `errorInterceptor`)

**Files:**
- Create: `src/app/core/http/api.types.ts`, `src/app/core/http/api-error.ts`, `src/app/core/http/error.interceptor.ts`
- Test: `src/app/core/http/error.interceptor.spec.ts`

**Interfaces:**
- Produces: `interface ApiEnvelope<T> { success: boolean; message?: string; errors?: Record<string,string>; data?: T; [k: string]: unknown }`; `interface Pagina<T> { data: T[]; page: number; size: number; totalElements: number; totalPages: number }`; `class ApiError extends Error { status: number; errors?: Record<string,string> }`; `function mensajePorEstado(status: number): string`; `errorInterceptor: HttpInterceptorFn` (toda `HttpErrorResponse` → `throwError(() => ApiError)`; también una respuesta 200 con `success === false`).

- [ ] **Step 1: Tests** (`HttpTestingController` + `provideHttpClient(withInterceptors([errorInterceptor]))`):
  - status 0 → `message === 'No se pudo conectar con el servidor. Verifica que el backend esté levantado.'`
  - 400 con body `{success:false, message:'Datos inválidos', errors:{nombre:'Ya existe'}}` → `status 400`, `message 'Datos inválidos'`, `errors.nombre 'Ya existe'`
  - 502 sin body JSON → `'El backend no responde (502). ¿Está levantado?'`
  - 403 sin message → `'No tienes permiso para realizar esta acción'`
  - 500 con `message: 'No message available'` → `'Error interno del servidor (500)'`
  - 200 con `{success:false, message:'X'}` → ApiError `message 'X'`
- [ ] **Step 2:** Correr, ver fallar.
- [ ] **Step 3:** Implementar; `mensajePorEstado` copia textos exactos de `frontend/src/lib/apiClient.ts:46-54`.
- [ ] **Step 4:** Correr, ver pasar. **Step 5:** Commit `feat(angular): manejo centralizado de errores HTTP`.

### Task 3: Autenticación (`AuthService`, `authInterceptor`, guards)

**Files:**
- Create: `src/app/core/auth/auth.service.ts`, `auth.interceptor.ts`, `auth.guard.ts`, `permiso.guard.ts`, `src/app/shared/models/usuario.ts`
- Modify: `src/app/app.config.ts` (`provideHttpClient(withInterceptors([authInterceptor, errorInterceptor]))`, `provideAppInitializer(() => inject(AuthService).bootstrap())`)
- Test: `auth.service.spec.ts`, `auth.interceptor.spec.ts`, `permiso.guard.spec.ts`

**Interfaces:**
- Consumes: `ApiEnvelope`, `ApiError` (Task 2).
- Produces:
  - Modelos: `Opcion { id; nombre; ruta; icono: string|null; permiso: string|null }`, `Perfil { id; nombre; descripcion; estado; opciones: Opcion[] }`, `Usuario { id; nombre; usuario; correo; estado; perfil: Perfil|null }`.
  - `AuthService`: signals `usuario: Signal<Usuario|null>`, `accessToken: Signal<string|null>`; `bootstrap(): Promise<void>`; `login(usuario: string, clave: string): Observable<Usuario>`; `logout(): Observable<void>`; `refresh(): Observable<string|null>` (comparte una sola petición en vuelo vía `shareReplay` hasta completar); `tienePermiso(codigo: string): boolean`; `opcionesMenu(): Opcion[]` (solo rutas `/categorias`, `/productos`, `/ventas`); `rutaInicial(): string` (primera de `opcionesMenu()`, o `/403`); `limpiarSesion(): void`.
  - `authInterceptor: HttpInterceptorFn`: agrega `Authorization: Bearer <token>` si hay token; `withCredentials` para `/api/auth/*`; ante 401 en una URL que no sea `/api/auth/*`, llama `refresh()` y reintenta una vez; si el refresh devuelve `null`, `limpiarSesion()` + `router.navigate(['/login'])`.
  - `authGuard: CanActivateFn` (sin usuario → `/login?redirect=<url>`), `permisoGuard: CanActivateFn` (lee `route.data['permiso']`; sin permiso → `/403`).

- [ ] **Step 1: Tests:**
  - `login` hace POST `/api/auth/login` `{usuario, clave}` con `withCredentials`, guarda `accessToken` y `usuario` de la respuesta.
  - `bootstrap` con refresh 200 `{accessToken:'t'}` → GET `/api/auth/me` → `usuario()` poblado; con refresh 401 → `usuario()` null, sin GET `/me`.
  - interceptor agrega `Bearer t`; dos peticiones con 401 simultáneo → **una** sola petición a `/api/auth/refresh`, ambas se reintentan con el token nuevo.
  - refresh fallido → `usuario()` null y navegación a `/login`.
  - `permisoGuard` con `data.permiso='VENTAS'` y usuario sin esa opción → `UrlTree('/403')`; con ella → `true`.
  - `logout` hace POST `/api/auth/logout` con `Bearer` y deja `usuario()` en null aunque el POST falle.
- [ ] **Step 2:** Correr, ver fallar. **Step 3:** Implementar. **Step 4:** Correr, ver pasar.
- [ ] **Step 5:** Commit `feat(angular): autenticacion JWT con refresh y guards por permiso`.

### Task 4: Componentes compartidos (toast, modal, confirmación, error de campo, paginador)

**Files:**
- Create: `src/app/shared/components/{toast,modal,confirm-dialog,field-error,paginator}/*.ts|.html|.scss`, `src/app/core/ui/toast.service.ts`, `src/app/shared/forms/server-errors.ts`
- Test: `paginator.component.spec.ts`, `confirm-dialog.component.spec.ts`, `server-errors.spec.ts`

**Interfaces:**
- Produces:
  - `ToastService`: `toasts: Signal<Toast[]>`, `success(msg)`, `error(msg)`, `dismiss(id)`; `Toast { id: number; tipo: 'success'|'error'; mensaje: string }` (auto-cierre 4 s). `<app-toast-host>` en el `App` raíz.
  - `<app-modal [open] [title] (closed)>` con `<ng-content>` y `<ng-content select="[footer]">`.
  - `<app-confirm-dialog [open] [title] [message] [confirmText]="'Confirmar'" [danger]="false" (confirmed) (cancelled)>`.
  - `<app-field-error [control]>`: muestra el primer error: `required`→"Este campo es obligatorio", `minlength`→"Mínimo N caracteres", `maxlength`→"Máximo N caracteres", `min`→"Debe ser mayor o igual a N", `max`→"Debe ser menor o igual a N", `server`→texto del servidor; solo si `touched || dirty`.
  - `<app-paginator [page] [totalPages] [totalElements] (pageChange)>`: emite el índice 0-based; deshabilita "Anterior" en 0 y "Siguiente" en `totalPages-1`.
  - `applyServerErrors(form: FormGroup, errors?: Record<string,string>): void`: por cada clave que exista como control, `setErrors({server: msg})` + `markAsTouched()`.

- [ ] **Step 1: Tests:** paginador emite `1` al click en "Siguiente" desde página 0 y tiene "Anterior" deshabilitado; confirm emite `confirmed` / `cancelled`; `applyServerErrors` pone `{server:'Ya existe'}` en `nombre` e ignora claves inexistentes.
- [ ] **Step 2–4:** fallar → implementar → pasar. **Step 5:** Commit `feat(angular): componentes compartidos`.

### Task 5: Login, layout, rutas y páginas de error

**Files:**
- Create: `src/app/features/auth/login/*`, `src/app/core/layout/{shell,sidebar,topbar}/*`, `src/app/features/errors/{not-found,forbidden}/*`
- Modify: `src/app/app.routes.ts`, `src/app/app.ts|html` (`<router-outlet>` + `<app-toast-host>`)
- Test: `login.component.spec.ts`

**Interfaces:**
- Consumes: `AuthService`, guards (Task 3), `FieldError`, `ToastService` (Task 4).
- Produces: rutas
  ```
  /login                      LoginComponent (público)
  ''  (Shell, canActivate: authGuard) children:
      ''          redirect → auth.rutaInicial() (vía guard/resolver)
      categorias  loadChildren features/categorias  data.permiso CATEGORIAS  canActivate permisoGuard
      productos   loadChildren features/productos   data.permiso PRODUCTOS
      ventas      loadChildren features/ventas      data.permiso VENTAS
      403         ForbiddenComponent
  **                          NotFoundComponent
  ```
  `Sidebar` recibe `[opciones]` (input) desde `Shell`; `Topbar` emite `(logout)` (output) que `Shell` maneja.

- [ ] **Step 1: Test login:** formulario inválido no llama `login`; `usuario` y `clave` requeridos muestran "Este campo es obligatorio"; error 401 del servicio muestra su `message` en la alerta del formulario; éxito navega a `redirect` de la query o a `rutaInicial()`.
- [ ] **Step 2–4:** fallar → implementar → pasar.
- [ ] **Step 5: Verificación manual** con backend en Docker (`docker compose up -d` + backend en 8082) y `npx ng serve`: login admin, menú con 3 ítems, logout, F5 en `/categorias` sigue en el SPA, `/xyz` → 404.
- [ ] **Step 6:** Commit `feat(angular): login, layout y rutas protegidas`.

### Task 6: Categorías

**Files:**
- Create: `src/app/features/categorias/{categorias.routes.ts, categoria.service.ts, categorias-page/*, categoria-form/*}`, `src/app/shared/models/categoria.ts`
- Test: `categoria.service.spec.ts`, `categoria-form.component.spec.ts`

**Interfaces:**
- Produces: `Categoria { id; nombre; descripcion: string|null; estado: number }`; `CategoriaService`: `listar(): Observable<Categoria[]>` (GET `/categorias/api/listar`), `activas()` (GET `/categorias/api/activas`), `crear(req)` (POST `/categorias/api/crear`), `actualizar(id, req)` (PUT `/categorias/api/actualizar/{id}`), `cambiarEstado(id)` (PUT `/categorias/api/cambiar-estado/{id}`), `eliminar(id)` (DELETE `/categorias/api/eliminar/{id}`); `CategoriaRequest { nombre; descripcion }`.
  `<app-categoria-form [categoria] [open] (saved) (closed)>`.

- [ ] **Step 1: Tests:** service usa URL y método exactos de cada operación y devuelve `data`; form: nombre requerido, min 2, max 100, descripción max 500; con 400 `errors.nombre` muestra el error bajo el campo; botón Guardar deshabilitado mientras `saving()` (un solo POST con doble click).
- [ ] **Step 2–4:** fallar → implementar → pasar. Página: tabla, búsqueda por nombre en cliente, badge de estado, switch de estado, editar, eliminar con `app-confirm-dialog`, toasts de éxito.
- [ ] **Step 5:** Manual contra backend: crear, editar, desactivar, eliminar; recargar y ver persistencia.
- [ ] **Step 6:** Commit `feat(angular): CRUD de categorias`.

### Task 7: Productos

**Files:**
- Create: `src/app/features/productos/{productos.routes.ts, producto.service.ts, productos-page/*, producto-form/*}`, `src/app/shared/models/{producto,marca}.ts`
- Test: `producto.service.spec.ts`, `producto-form.component.spec.ts`

**Interfaces:**
- Consumes: `Pagina<T>` (Task 2), `Paginator` (Task 4), `CategoriaService.activas()` (Task 6).
- Produces: `Producto { id; nombre; descripcion; imagen; imagenes: string[]; precio: number; descuento: number|null; destacado: boolean; stock: number; stockMinimo: number; genero: 'HOMBRE'|'MUJER'|'UNISEX'; category: Categoria|null; brand: Marca|null; estado: number }` (verificar valores de `Genero` en `producto/Genero.java`); `Marca { id; nombre; imagen: string|null }`; `ProductoRequest { nombre; descripcion; imagen; precio; descuento; destacado; stock; stockMinimo; genero; categoryId; brandId }`.
  `ProductoService`: `pagina(page, size, q): Observable<Pagina<Producto>>` (GET `/productos/api/pagina`), `crear` (POST `/productos/api/crear`), `actualizar` (PUT `/productos/api/actualizar/{id}`), `cambiarEstado` (PUT `/productos/api/cambiar-estado/{id}`), `eliminar` (DELETE `/productos/api/eliminar/{id}`), `marcasActivas()` (GET `/marcas/api/activas`), `disponibles()` (GET `/productos/api/listarDisponibles`).

- [ ] **Step 1: Tests:** `pagina(1, 10, 'nike')` → GET `/productos/api/pagina?page=1&size=10&q=nike`; form: nombre 2–200, precio > 0 (0 inválido), descuento 0–100, stock ≥ 0, stockMinimo ≥ 0, genero/categoryId/brandId requeridos, imagen max 500.
- [ ] **Step 2–4:** fallar → implementar → pasar. Página: búsqueda con debounce 300 ms que vuelve a página 0, precio tachado + precio final con descuento, miniatura de `imagen`, paginador.
- [ ] **Step 5:** Manual contra backend. **Step 6:** Commit `feat(angular): productos con paginacion en el servidor`.

### Task 8: Ventas — listado, detalle y anulación

**Files:**
- Create: `src/app/features/ventas/{ventas.routes.ts, venta.service.ts, ventas-page/*, venta-detalle/*}`, `src/app/shared/models/venta.ts`
- Test: `venta.service.spec.ts`

**Interfaces:**
- Produces: `Venta` en snake_case con los campos reales de `venta/VentaResponse.java` (al menos `id, numero_comprobante, tipo_comprobante, cliente_nombre, cliente_documento, fecha_venta, total, estado: 'PENDIENTE'|'PAGADA'|'ANULADA', forma_pago, detalles: DetalleVenta[]`) — tipar contra un JSON real del backend, no suponer.
  `VentaService`: `pagina(page, size, q)` (GET `/ventas/api/pagina`), `obtener(id)` (GET `/ventas/api/{id}`), `anular(id)` (PUT `/ventas/api/anular/{id}`), `serieActiva(tipo)` (GET `/ventas/api/series/activas?tipo_comprobante=`), `crear(req: CrearVentaRequest)` (POST `/ventas/api/crear`), `buscarCliente(doc)` (GET `/clientes/api/documento/{doc}`), `consultarDocumento(doc)` (GET `/clientes/api/consultar-documento/{doc}`).
  `<app-venta-detalle [ventaId] (closed)>`.

- [ ] **Step 1: Tests:** URLs/métodos exactos; `anular` usa PUT.
- [ ] **Step 2–4:** fallar → implementar → pasar. Página: tabla paginada, badge por estado, ver detalle (modal), anular con confirmación (oculto si `ANULADA`).
- [ ] **Step 5:** Commit `feat(angular): listado, detalle y anulacion de ventas`.

### Task 9: Nueva venta al contado

**Files:**
- Create: `src/app/features/ventas/{nueva-venta/*, producto-picker/*, venta-carrito.ts}`
- Test: `venta-carrito.spec.ts`, `nueva-venta.component.spec.ts`

**Interfaces:**
- Consumes: `VentaService` (Task 8), `ProductoService.disponibles()` (Task 7).
- Produces: funciones puras en `venta-carrito.ts`: `agregar(items: ItemVenta[], p: Producto): ItemVenta[]` (si existe suma 1 sin pasar `stock`), `cambiarCantidad(items, productoId, cantidad): ItemVenta[]` (limita a `1..stock`), `total(items): number` (precio con descuento × cantidad, 2 decimales), `puedeEmitirFactura(documento: string): boolean` (11 dígitos); `ItemVenta { producto: Producto; cantidad: number }`.
  `<app-producto-picker [open] (selected: Producto) (closed)>`.
  Payload exacto: copiar la forma de `frontend/src/components/ventas/NuevaVentaModal.tsx` (`documento`, `tipo_documento`, `cliente_id`, `tipo_comprobante`, `serie`, `forma_pago: 'CONTADO'`, `detalles: [{producto_id, cantidad, precio_unitario, descuento}]`) verificando nombres en `venta/DetalleVentaRequest.java`.

- [ ] **Step 1: Tests:** `agregar` no supera stock; `cambiarCantidad` a 0 → 1 y a stock+5 → stock; `total` con descuento 10% de 100×2 = 180.00; `puedeEmitirFactura('12345678') === false`, `('20123456789') === true`; componente: con DNI se deshabilita la opción FACTURA; "Registrar venta" deshabilitado sin cliente o sin items o mientras `saving()`.
- [ ] **Step 2–4:** fallar → implementar → pasar. Flujo: documento → `buscarCliente`; 404 → `consultarDocumento` (autocompleta nombre; el backend crea el cliente al registrar); cambio de tipo → `serieActiva`; éxito → toast con comprobante + cerrar + recargar listado; error 400 (stock insuficiente) → toast con el mensaje del servidor.
- [ ] **Step 5:** Manual contra backend: registrar venta, ver stock del producto disminuido en Productos, anularla y ver stock restituido.
- [ ] **Step 6:** Commit `feat(angular): registro de venta al contado`.

### Task 10: Reemplazo de React, Docker, CI, README y evidencias

**Files:**
- Delete: `frontend/` (React). Move: `frontend-angular/` → `frontend/`.
- Create: `frontend/Dockerfile` (node 22 build → `nginx:alpine` no-root, `dist/frontend-angular/browser`), `frontend/nginx.conf` (proxy de las mismas rutas que `proxy.conf.json` a `backend:8082`, `try_files $uri $uri/ /index.html`), `docs/apf3-evidencias.md`
- Modify: `.github/workflows/ci.yml` (job `frontend`: `npm ci`, `npx ng build`, `npx ng test --watch=false`; quitar `npm run lint`), `docker-compose.yml` (si cambia puerto/ruta), `README.md` (sección frontend Angular: requisitos, `npm ci`, `npx ng serve`, `npx ng test`)

- [ ] **Step 1:** Leer `frontend/Dockerfile`, `frontend/nginx.conf` (si existe) y el job CI actuales para conservar puertos y nombres.
- [ ] **Step 2:** Mover/borrar y adaptar archivos. **Step 3:** `npx ng build && npx ng test --watch=false` en `frontend/`; `docker compose --profile app up -d --build` y F5 en `/ventas` sirve el SPA.
- [ ] **Step 4:** `docs/apf3-evidencias.md`: checklist de capturas por criterio de la rúbrica (spec §3) con el paso a reproducir.
- [ ] **Step 5:** Commit `refactor: el frontend Angular reemplaza al React`; merge `--no-ff` a `develop` y push (CI verde).
