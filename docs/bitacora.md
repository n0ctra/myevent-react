# MyEvent Tech · Bitácora principal

Documentación principal del proyecto en su versión React (tercer corte). Reúne lo
migrado, los aportes, las decisiones, los problemas resueltos y lo pendiente, y
enlaza las bitácoras de cada clase con sus evidencias.

## 1. Identificación

| Campo | Registro |
| --- | --- |
| Proyecto | MyEvent Tech — cartelera y reservas de eventos del Quindío |
| Integrantes | Alejandro Ballesteros |
| Repositorio React (este) | https://github.com/n0ctra/myevent-react |
| Commit de entrega | https://github.com/n0ctra/myevent-react/commits/main (completar con el hash del commit final) |
| Aplicación publicada | https://________.vercel.app |
| Repositorio anterior (2.º corte) | https://github.com/n0ctra/MyEvent |
| Periodo | 2026-II · Tercer corte |

## 2. Producto

**Problema.** Quien organiza catas de café, conciertos íntimos o encuentros de
tecnología en el Quindío publica en redes y lleva las reservas a mano: no sabe
cuántos cupos quedan y la gente no tiene un lugar único para ver qué hay.

**Para quién.**
- **Asistentes:** buscan eventos por texto, categoría o cercanía, los guardan y reservan.
- **Organizadores:** publican, editan y eliminan sus eventos y ven cuántos cupos quedan.

**Qué hace la versión React.**
- Cartelera pública con búsqueda y filtro aplicados en la API, orden por cercanía y vista compacta.
- Detalle público por id con reserva para cuentas con sesión.
- Panel privado del organizador con CRUD completo de la tabla `events`.
- Reservas privadas (`reservations`): listado, detalle por id y cancelación.
- Registro eligiendo rol (asistir u organizar), sesión real con Supabase Auth y permisos con RLS.

## 3. Migración desde el segundo corte

| Antes (repositorio anterior) | Ahora (React) |
| --- | --- |
| Páginas HTML separadas y JavaScript que modificaba el DOM | SPA con Vite + JSX, componentes y React Router |
| Configuración de Supabase en un módulo JS con la URL y la clave escritas en el código | `src/lib/supabase.js` lee `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` desde `.env.local` |
| Datos de ejemplo en arreglos | Tablas propias de Supabase (`events`, `profiles`, `reservations`) con sus políticas RLS |
| Botones de maqueta (`href="#"`) en "Mis reservas" y "Crear evento" | Rutas reales y privadas |
| Se conserva | Diseño (Tailwind, colores, tipografías), tarjetas de evento, catálogo de categorías y formatos de precio/fecha |

## 4. Bitácoras por clase

| Clase | Tema | Bitácora |
| --- | --- | --- |
| C3-01 a C3-03 | Componentes, props, estado, formularios controlados, Hooks | Repositorio anterior / bitácoras de esas sesiones |
| C3-04 | Efectos, APIs y CRUD con Supabase | [bitacora-C3-04-APIs-CRUD.md](bitacora-C3-04-APIs-CRUD.md) |
| C3-05 | Navegación, Context e integración final | [bitacora-C3-05-Integracion.md](bitacora-C3-05-Integracion.md) |
| Entrega | Reservas, detalle privado, registro con rol y documentación | Esta bitácora (secciones 6–8) |

## 5. Aportes de los integrantes

| Integrante | Aportes verificables |
| --- | --- |
| Alejandro Ballesteros | Migración a React y organización en componentes; capa de datos con Supabase (servicio, Hooks `useEvents`/`useEvento`/`useReserva`); CRUD de eventos; sesión con Context y rutas protegidas; registro con rol; reservas con función de base de datos; CSS Module, Headless UI, preferencia en localStorage, geolocalización; pruebas unitarias; documentación |

## 6. Cumplimiento de la guía de entrega

### Interfaz y organización con React

- Vite + JSX. Estructura: `pages/` (vistas por ruta), `components/` (piezas y estilos), `context/` (sesión), `hooks/` (lógica reutilizable), `services/` (consultas y reglas), `lib/supabase.js`.
- **Componente reutilizado con datos distintos:** `EventCard` aparece en la cartelera pública (con favoritos y vista compacta) y en *Mis eventos* (con Editar/Eliminar). `ConfirmDialog` se usa para eliminar un evento (tarjeta y detalle) y para cancelar una reserva (lista y detalle), con textos distintos por props.
- **Por qué se separaron:** cada página decide *qué* datos pide; los componentes solo presentan lo que reciben; los servicios saben *cómo* hablar con Supabase; los Hooks deciden *cuándo* sincronizar.
- Móvil y escritorio: la grilla pasa de 3 a 1 columna, el menú baja a su propia fila con desplazamiento horizontal y los formularios ocupan el ancho disponible.

### Estado, eventos y formularios

- Formularios controlados con `<label htmlFor>` + `useId` y validación al enviar con mensajes por campo: `EventForm` (crear/editar), `AuthPanel` (acceso/registro con rol) y `ReservaForm` (entradas, nombre, correo).
- Vistas según estado: carga, error con reintento, vacío y resultados; botones bloqueados mientras se envía.
- Hooks propios: `useEvents`, `useEvento`, `useReserva`, `useVistaCompacta`, `useFavoritos`, `useToggle`.
- **Cuándo se usa un efecto:** solo para sincronizar con algo externo a React. Son la lectura de la API según los criterios de búsqueda (con limpieza por `AbortController`), la suscripción a `onAuthStateChange` y la lectura del perfil cuando cambia la cuenta. Las escrituras (crear, editar, eliminar, reservar, cancelar) ocurren en manejadores de eventos.

### Datos reales y CRUD

| Operación | Dónde | Cómo |
| --- | --- | --- |
| Consultar (lista) | `/` y `/mis-eventos` | `listEvents` con `.eq('category')`, `.or(title/location ilike)` y `.eq('organizer_id')` **en la API** |
| Consultar (detalle) | `/eventos/:id` | `getEvent(id)` con `.maybeSingle()` |
| Crear | `/mis-eventos/nuevo` | `insert` con `organizer_id = auth.uid()` y `slug` generado |
| Editar | `/mis-eventos/:id/editar` | `update().eq('id', id)`; recalcula `spots_left` conservando reservas |
| Eliminar | Tarjeta o detalle | `delete().eq('id', id)` tras el diálogo de confirmación |
| Reservar / cancelar | Detalle del evento / Mis reservas | Funciones `reservar_evento` y `cancelar_reserva` en la base (`supabase/reservas.sql`) |

Todas las operaciones usan el **id real** (UUID) y verifican la fila devuelta por el servidor; los cambios se comprueban recargando.

### Navegación, sesión y permisos

| Ruta | Vista | Acceso |
| --- | --- | --- |
| `/` | Cartelera | Pública |
| `/eventos/:id` | Detalle del evento | Pública (RLS: publicados + propios) |
| `/acceso` | Ingreso / registro | Pública |
| `/mis-eventos` | Listado del organizador | Privada |
| `/mis-eventos/nuevo`, `/mis-eventos/:id/editar` | Crear / editar | Privadas |
| `/mis-reservas` | Listado de reservas | Privada |
| `/mis-reservas/:id` | Detalle de una reserva | Privada (RLS: dueño u organizador del evento) |
| `*` | Página no encontrada | Pública |

- Menú con `NavLink` (`aria-current="page"`) y CSS Module.
- `AuthProvider` comparte la sesión; mientras `sesion === undefined` se muestra "Comprobando sesión…" y no se monta contenido privado.
- **Dos controles distintos:** `RutaPrivada` (React Router) decide qué pantalla se muestra; las políticas RLS deciden qué filas se leen o cambian. Una reserva ajena abierta por URL responde "Reserva no disponible" porque la base no la entrega, no porque se oculte un botón.

### Complementos

- **CSS Module:** `src/components/Header.module.css`.
- **Librería visual:** Headless UI (`ConfirmDialog`). Se descartó React Bootstrap porque su CSS con `!important` choca con las utilidades de Tailwind.
- **localStorage:** preferencia no sensible `myevent:vista-compacta:v1`; favoritos con clave por cuenta, eliminados al cerrar sesión.
- **Localización:** geolocalización con alternativa manual por municipio para ordenar por cercanía; las coordenadas no se envían ni se guardan.
- **Pruebas unitarias:** `npm test` (9 pruebas: formato del id y reglas de cercanía).

## 7. Decisiones principales

| Decisión | Razón |
| --- | --- |
| Usar el esquema y las políticas existentes en Supabase | Es la entidad del equipo; la guía pide no recrear la base |
| Cartelera y detalle públicos, gestión y reservas privadas | Así funciona el producto: cualquiera consulta y solo con cuenta se gestiona o reserva |
| Filtros en la URL (`?q=`, `?cat=`) | Se comparten, sobreviven a la recarga y no duplican estado |
| Reservas mediante funciones de base de datos | Un asistente no puede modificar `events` (RLS); la función bloquea el evento para no vender dos veces el último cupo |
| No descontar cupos en las funciones | El proyecto ya tenía un trigger en `reservations` que descuenta y devuelve cupos |
| Rol elegido al registrarse | Lo pidió el producto; se guarda en `profiles` con la política `profiles_update_own` |

## 8. Problemas resueltos durante la entrega

| Problema | Causa | Solución | Verificación |
| --- | --- | --- | --- |
| La app decía "Supabase no está configurado" con `.env.local` presente | El archivo se guardó con BOM y Vite leía `﻿VITE_SUPABASE_URL` | Línea de comentario al inicio y guardar en UTF-8 | Vite expone ambas variables |
| Error "String contains non ISO-8859-1 code point" | La clave se copió desde una vista enmascarada (`••••`) | Pegar la clave real `anon` | La cartelera carga los eventos |
| No se podía iniciar sesión tras registrarse | Confirmación de correo activa en Supabase | Desactivar *Confirm email* y confirmar cuentas pendientes por SQL | Registro con sesión inmediata |
| 1 entrada descontaba 2 cupos (30 → 28) | Trigger existente + descuento en la función nueva | Quitar el `UPDATE` de cupos de las funciones | 30 → 29 al reservar y 29 → 30 al cancelar |
| El nombre del formulario de reserva a veces salía vacío | El estado inicial se tomaba antes de que llegara el perfil | Remontar el formulario cuando el perfil termina de cargar (`key`) | Nombre relleno tras recargar |
| Faltaba un detalle privado por identificador | Las vistas por id eran públicas | Nueva ruta `/mis-reservas/:id` protegida y filtrada por RLS | Se abre desde la lista, recarga y muestra "no disponible" para ids ajenos |

## 9. Evidencias

| Tipo | Descripción | Enlace o ruta |
| --- | --- | --- |
| Commit | Entrega final | (enlace del commit) |
| Producción | Aplicación en Vercel | (URL de producción) |
| Prueba | `npm test` → 9/9 | Captura de la terminal |
| Prueba | Reserva MET-K53JWDHV: cupos 30 → 29 y, al cancelar, 29 → 30 | Verificado en navegador (local) |
| Prueba | `/mis-reservas/<id ajeno>` → "Reserva no disponible" | Verificado en navegador (local) |
| Prueba | `/mis-eventos` sin sesión → `/acceso` | Verificado en navegador (local) |
| Código | Funciones de reservas | `supabase/reservas.sql` |

### Recorrido de sustentación (completar en producción)

| # | Paso | Esperado | Obtenido |
| - | --- | --- | --- |
| 1 | Abrir `/mis-eventos` en ventana privada | Redirige a `/acceso` | |
| 2 | Registrarse como organizador (datos ficticios) | Entra a *Mis eventos* | |
| 3 | Crear, editar y eliminar un evento ficticio | Cada cambio persiste al recargar | |
| 4 | Abrir `/eventos/<id>` y recargar | El detalle vuelve a cargar | |
| 5 | Cerrar sesión desde `/mis-eventos` | Vuelve a `/acceso` | |
| 6 | Entrar como asistente B y reservar | Cupos bajan en 1 y aparece en *Mis reservas* | |
| 7 | Con la cuenta A, abrir `/mis-reservas/<id de B>` | "Reserva no disponible" | |
| 8 | Ver la app en móvil y escritorio | Menú y grilla se adaptan | |

## 10. Pendientes

- Publicar en Vercel y registrar la URL de producción y el commit final.
- Autorizar `https://<dominio>/acceso` en Supabase → Authentication → URL Configuration.
- Agregar `with check (auth.uid() = organizer_id)` a `events_update_own` para impedir que un dueño cambie el `organizer_id`.
- Restringir quién puede volverse organizador (hoy lo elige cada cuenta; `profiles_update_own` permite cambiar el rol propio).
- Mostrar al organizador la lista de asistentes de su evento (RLS ya lo permite).

## 11. Uso de inteligencia artificial

| Herramienta | Objetivo | Cómo se verificó |
| --- | --- | --- |
| Claude (Claude Code) | Migración, integración con Supabase, rutas, reservas y documentación | `npm test`, `oxlint` y `vite build` sin errores; pruebas en navegador con la base real (reserva, cancelación, rutas privadas, detalle por id) |
