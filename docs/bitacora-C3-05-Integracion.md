## 1. Datos de la sesión

| Campo    | Registro                                                                                                   |
| -------- | ---------------------------------------------------------------------------------------------------------- |
| Tema     | React: navegación con React Router, sesión compartida con Context e integración final                      |
| Objetivo | Organizar MyEvent Tech en rutas públicas y privadas, compartir la sesión real y preparar la entrega pública |
| Proyecto | MyEvent Tech                                                                                               |
| Inicio   | 2026-11-25 __:__                                                                                           |
| Cierre   | 2026-11-25 __:__                                                                                           |

## 2. Participación y responsabilidades

| Integrante            | Asistió | Rol de la clase | Responsabilidad asumida                                                                                                   | Aporte verificable |
| --------------------- | :-----: | --------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Alejandro Ballesteros |   Sí    | Dev             | Rutas y guardián, Context de sesión, detalle por id, CSS Module, preferencia persistente, diálogo, geolocalización, pruebas | En GitHub          |

## 3. Reto aplicado al proyecto

### Funcionalidad trabajada

Se organizó el CRUD de la clase anterior en **páginas con dirección propia**, sin reescribirlo:

- **React Router 7** (`BrowserRouter`, modo declarativo) con rutas públicas, privadas, una ruta dinámica por id y una página para direcciones desconocidas.
- **Sesión compartida con Context** (`AuthProvider`): una sola fuente para el encabezado, el acceso y las rutas privadas, con tres estados (comprobando / sin sesión / con sesión).
- **Rutas protegidas** con `RutaPrivada` + `Outlet`; los permisos de datos siguen en las políticas RLS de Supabase.
- **Detalle por identificador** (`/eventos/:id`) que consulta la API al cambiar de id y descarta respuestas anteriores.
- **Menú activo** con `NavLink` y un **CSS Module**; preferencia **"Vista compacta"** en `localStorage`; **favoritos por cuenta** que se descartan al cerrar sesión.
- **Librería visual** (Headless UI) para el diálogo de eliminar, **geolocalización** para ordenar por cercanía, **pruebas unitarias** con `node --test` y configuración de **despliegue en Vercel**.

### Mapa de rutas

| Dirección | Vista | Acceso | Depende de un id |
| --- | --- | --- | :-: |
| `/` | Cartelera (`?q=` búsqueda, `?cat=` categoría) | Pública | |
| `/eventos/:id` | Detalle del evento | Pública (RLS decide la fila visible) | ✔ |
| `/acceso` | Ingreso / registro (`?modo=registro`) | Pública | |
| `/mis-eventos` | Panel CRUD del organizador | Privada | |
| `/mis-eventos/nuevo` | Crear evento | Privada | |
| `/mis-eventos/:id/editar` | Editar evento | Privada | ✔ |
| `/mis-reservas` | Reservas de la cuenta | Privada | |
| `*` | Página no encontrada | Pública | |

### Criterios de aceptación

#### Criterio 1 — Rutas, enlaces y navegación

- `main.jsx` monta `StrictMode` → `BrowserRouter` → `AuthProvider` → `App`.
- `App.jsx` declara las rutas dentro de un `Layout` compartido (encabezado y pie permanecen montados; `children` recibe la vista).
- Cada tarjeta enlaza a `/eventos/${encodeURIComponent(event.id)}`: la URL lleva el **id real**, no la posición en el arreglo, así el enlace sigue siendo correcto con filtros u orden por cercanía.
- **Navegar desde una acción** solo después del éxito: al guardar, `EditorEvento` espera la respuesta del servicio y luego hace `navigate('/eventos/<id>', { state: { aviso } })`; al eliminar desde el detalle, navega a `/mis-eventos` solo cuando el servidor confirma.
- Los filtros de la cartelera viajan como **parámetros de búsqueda** (`useSearchParams`) con `replace: true`, sin copiarlos a otro estado: una búsqueda se puede compartir y sobrevive a la recarga.
- `/no-existe` muestra "Página no encontrada"; `/eventos/abc` muestra "Identificador inválido"; un UUID sin fila visible muestra "Evento no disponible". Son tres mensajes distintos.

#### Criterio 2 — Sesión con Context y rutas protegidas

- `src/context/useAuth.js` crea `AuthContext` (valor inicial `null`) y `useAuth()` lanza un error si se usa fuera del proveedor.
- `src/context/AuthProvider.jsx`:
  - `sesion`: `undefined` (comprobando), `null` (sin sesión) u objeto `{ user }`. Solo sale la identidad visible; los tokens quedan en el SDK.
  - **Efecto 1:** suscripción a `onAuthStateChange` (incluye la sesión inicial) con limpieza `subscription.unsubscribe()`. El callback solo llama `setSesion`.
  - **Efecto 2:** lee el perfil (`profiles.role`) cuando cambia `userId`; el perfil se deriva como `undefined` mientras corresponde a otra cuenta.
  - Acciones `iniciarSesion`, `registrarse`, `cerrarSesion` (`signOut({ scope: 'local' })`). Pulsar "Entrar" no marca la sesión: llega por la suscripción.
- `RutaPrivada` muestra "Comprobando sesión…" mientras `sesion === undefined` (no redirige antes de tiempo), envía a `/acceso` con `<Navigate replace />` si no hay sesión y, si la hay, renderiza `<Outlet />`.
- `/acceso` es pública (sin redirección circular); con sesión activa redirige a `/mis-eventos` (organizador) o `/` (resto). No reutiliza un destino recibido por la URL.
- Las páginas privadas se montan con `key={user.id}`: si cambia la cuenta, su estado empieza de cero.

#### Criterio 3 — Detalle por identificador

- `idValido(id)` (`src/services/idRegistro.js`) acepta solo UUID, el formato de la tabla `events`. El id llega como texto y no se convierte.
- `useEvento(id)` vuelve a consultar si cambia el **id, la cuenta o el intento** (`[id, usuario, revision, valido]`), cancela con `AbortController` y guarda el resultado con esos criterios. Si no coinciden con los actuales, el estado es "cargando": no se ve brevemente el evento anterior al pasar de un detalle a otro.
- Estados: inválido, cargando, error (con **Reintentar**), no disponible y listo.
- `getEvent` usa `.maybeSingle()`: `null` significa que no existe **o** que RLS no la deja ver; ambos casos reciben el mismo mensaje. El id de la URL señala una fila, **no autoriza** acceso a ella.

#### Criterio 4 — Menú activo, CSS Module y accesibilidad

- `Header.jsx` usa `NavLink` con `end` en Cartelera; React Router añade `aria-current="page"` a la sección actual (verificado en el navegador).
- `Header.module.css`: `.enlace`, `.activo` (color **más subrayado**, no solo color), `.enlace:focus-visible` (foco distinto del estado activo) y una regla para pantallas pequeñas (el menú pasa a su propia fila con desplazamiento horizontal). Vite transforma los nombres (`_enlace_lbvx1_2`).
- Tailwind y `index.css` siguen como estilo global: el módulo no reemplaza el diseño, solo encapsula el menú.
- Mientras se comprueba la sesión, el encabezado muestra "Comprobando sesión…" en lugar de ofrecer "Iniciar sesión" y "Cerrar sesión" a la vez.

#### Criterio 5 — Preferencia persistente y limpieza al salir

- **Preferencia del dispositivo:** `useVistaCompacta` guarda `myevent:vista-compacta:v1` (`'1'`/`'0'`), se lee al inicializar el estado y se escribe al pulsar el botón (`aria-pressed`). Con `try/catch`, si no hay almacenamiento, sigue en memoria. Permanece al cerrar sesión porque no identifica a nadie.
- **Datos de la cuenta:** `useFavoritos(userId)` usa una clave por cuenta (`myevent:favoritos:<userId>`). Al cerrar sesión, `Header` guarda el id **antes** de pedir el cierre y, **solo si el cierre se confirma**, llama `borrarFavoritos(id)` (`removeItem` de esa clave, nunca `localStorage.clear()`).
- Si el cierre falla, se informa "No se pudo cerrar la sesión" y no se anuncia que terminó.

#### Criterio 6 — Avances complementarios

- **Librería visual:** `@headlessui/react` 2.2.10 — `ConfirmDialog` reemplaza el `window.confirm` de eliminar. Aporta foco atrapado, cierre con Escape, `role="dialog"` y título/descr. enlazados; el aspecto sigue siendo del proyecto. Muestra el error del servidor dentro del diálogo y bloquea los botones mientras elimina.
- **Localización (geolocalización):** `Ubicacion.jsx` explica el propósito, pide la ubicación **solo al pulsar** "Usar mi ubicación", maneja permiso denegado / tiempo agotado / no disponible y ofrece la **alternativa manual** (elegir municipio). `cercania.js` reconoce el municipio en `location` y ordena con haversine. Las coordenadas no se envían ni se guardan. El orden es local sobre los resultados ya filtrados por la API.
- **Pruebas unitarias:** `npm test` → `node --test "src/**/*.test.js"`; 9 pruebas sobre `idValido` y `cercania` (distancia, simetría, reconocimiento del municipio sin tildes, no confundir subcadenas, orden con desconocidos al final y no mutar la entrada).
- **Despliegue:** `vercel.json` reescribe toda ruta a `index.html` para que una recarga de `/eventos/:id` la resuelva React Router; el README documenta variables públicas y la redirección `/acceso` en Supabase.

### Archivos o componentes modificados

- Repositorio: https://github.com/n0ctra/myevent-react
- Nuevos archivos:
  - `src/context/useAuth.js`, `src/context/AuthProvider.jsx` — sesión compartida.
  - `src/components/Layout.jsx`, `RutaPrivada.jsx`, `Cargando.jsx`, `SoloOrganizadores.jsx`.
  - `src/components/Header.module.css` — CSS Module del menú.
  - `src/components/ConfirmDialog.jsx` — Headless UI.
  - `src/components/Ubicacion.jsx` — geolocalización con alternativa manual.
  - `src/pages/Inicio.jsx`, `DetalleEvento.jsx`, `Acceso.jsx`, `MisEventos.jsx`, `EditorEvento.jsx`, `MisReservas.jsx`, `NoEncontrada.jsx`.
  - `src/hooks/useEvento.js`, `useVistaCompacta.js`, `useFavoritos.js`.
  - `src/services/idRegistro.js`, `cercania.js` y sus pruebas `*.test.js`.
  - `vercel.json`.
- Archivos modificados:
  - `src/main.jsx` — `BrowserRouter` + `AuthProvider`.
  - `src/App.jsx` — de pantalla única a mapa de rutas.
  - `src/components/Header.jsx` — `NavLink`, sesión desde Context, cierre con limpieza.
  - `src/components/EventCard.jsx` / `EventGrid.jsx` — enlace al detalle por id, favoritos por cuenta, vista compacta, diálogo de eliminar (con `useToggle`).
  - `src/components/AuthPanel.jsx`, `Hero.jsx` — uso como página y enlaces internos.
  - `src/services/eventsService.js` — `getEvent`, `listMyReservations`, filtro `organizerId`.
  - `src/hooks/useEvents.js` — dependencia `organizerId`.
  - `package.json` — `react-router` 7.18.6, `@headlessui/react` 2.2.10, script `test`.
  - `README.md` — rutas, pruebas, despliegue y recorrido.
- Eliminado: `src/hooks/useAuth.js` (reemplazado por el Context).

## 4. Decisiones técnicas

| Decisión | Razón | Alternativa descartada |
| --- | --- | --- |
| Cartelera y detalle **públicos**; panel, editor y reservas **privados** | En el producto cualquiera consulta la cartelera; RLS ya limita la lectura a eventos publicados + propios | Proteger también el listado y el detalle (como el ejemplo genérico) |
| Filtros en `?q=` y `?cat=` | Ya pertenecen a la URL: se comparten y sobreviven a la recarga sin sincronizar dos copias | Guardarlos en `useState` |
| Headless UI en lugar de React Bootstrap | Bootstrap trae utilidades con `!important` (`p-4`, `mb-4`, `gap-3`, `shadow-sm`) con los mismos nombres que Tailwind y rompería el diseño; Headless UI no trae estilos | `react-bootstrap` + `bootstrap.min.css` |
| Correo y contraseña en lugar de Google | Es el acceso real del proyecto desde la clase 4; la guía permite mantener otro método real | Reconfigurar OAuth de Google |
| Perfil y sesión en el mismo proveedor, en **dos efectos** | Ambos interesan a varias vistas; son sincronizaciones distintas con dependencias distintas | Un efecto que llame a `getProfile` dentro del callback de Auth |
| `key={user.id}` en las páginas privadas y la cartelera | Al cambiar de cuenta, el estado (favoritos, avisos, consultas) empieza de cero | Limpiar a mano cada estado |
| Favoritos con clave por cuenta y `removeItem` tras confirmar el cierre | La cuenta B no ve los de A; `clear()` borraría también la preferencia del dispositivo | Una sola clave compartida / `localStorage.clear()` |
| Geolocalización con municipio de referencia | Los eventos no tienen coordenadas; el texto de `location` ya nombra el municipio | Agregar columnas lat/lon a la tabla |
| Probar `idRegistro.js` y `cercania.js` | Son módulos puros (sin Supabase ni navegador); `node --test` los ejecuta sin configuración | Probar componentes con un framework adicional |

## 5. Problemas y soluciones

| Problema encontrado | Causa identificada | Solución aplicada | ¿Cómo se verificó? |
| --- | --- | --- | --- |
| En móvil el menú no aparecía | El `nav` tenía `hidden md:flex` y el encabezado era `fixed` con altura fija `h-16` | Encabezado `sticky` de altura automática; en pantallas pequeñas el menú baja a su propia fila (regla del CSS Module) | Navegador a 375 px: el menú se ve y marca la sección activa |
| "Mis reservas" y "Explorar salas" apuntaban a `href="#"` | Enlaces de maqueta sin vista | "Mis reservas" es ahora una ruta privada; "Explorar salas" se quitó | Navegación desde el menú |
| Consola con "useAuth requiere AuthProvider" y "change in the order of Hooks" durante el desarrollo | La recarga en caliente (HMR) aplicó archivos a medias mientras se reemplazaba `hooks/useAuth.js` por el Context | Recarga completa del navegador | Tras recargar, `/`, `/acceso`, `/eventos/abc` y `/no-existe` se muestran sin errores |
| React Bootstrap habría alterado márgenes y sombras | Choque de nombres de utilidades con `!important` | Se eligió Headless UI (ver §4) | Revisión de la hoja de Bootstrap antes de instalarla |
| Las pruebas no podían importar el servicio de Supabase | Node no resuelve las importaciones sin extensión que usa Vite (`'../lib/supabase'`) | Se probaron reglas en módulos puros con importaciones `.js` explícitas | `npm test`: 9/9 pruebas |

## 6. Evidencias

| Tipo | Descripción | Enlace o ruta |
| --- | --- | --- |
| Commit | Navegación, Context de sesión e integración final | https://github.com/n0ctra/myevent-react/commits/main |
| Enlace público | Aplicación desplegada en Vercel | https://________.vercel.app |
| Código | Mapa de rutas y guardián | `src/App.jsx` líneas 24–46 · `src/components/RutaPrivada.jsx` líneas 1–16 |
| Código | Proveedor de sesión (dos efectos con limpieza) | `src/context/AuthProvider.jsx` líneas 19–47 |
| Código | Detalle por id con cancelación y estados | `src/hooks/useEvento.js` líneas 20–55 · `src/pages/DetalleEvento.jsx` |
| Código | Menú con `NavLink` y CSS Module | `src/components/Header.jsx` · `src/components/Header.module.css` |
| Código | Preferencia y favoritos por cuenta | `src/hooks/useVistaCompacta.js` · `src/hooks/useFavoritos.js` línea 45 |
| Código | Diálogo con Headless UI | `src/components/ConfirmDialog.jsx` |
| Código | Geolocalización y cercanía | `src/components/Ubicacion.jsx` · `src/services/cercania.js` |
| Prueba | `npm test` → 9 pruebas, 9 aprobadas, 0 fallidas | Captura de la terminal |
| Prueba | `/mis-eventos` sin sesión redirige a `/acceso` | Verificado en navegador (local) |
| Prueba | `aria-current="page"` en Cartelera y clase de módulo `_activo_…` | Verificado en navegador (local) |
| Prueba | "Vista compacta" activa tras recargar (`myevent:vista-compacta:v1 = "1"`) | Verificado en navegador (local) |
| Prueba | Elegir "Salento" muestra "Ordenado por cercanía a Salento" | Verificado en navegador (local) |

### Recorrido de integración (completar con la cuenta de prueba)

| # | Paso | Resultado esperado | Resultado obtenido |
| - | --- | --- | --- |
| 1 | Abrir un enlace de detalle sin sesión | Se ve el detalle si está publicado (ruta pública) | |
| 2 | Abrir `/mis-eventos` sin sesión | Redirige a `/acceso` | ✔ local |
| 3 | Iniciar sesión con organizador A | Llega a `/mis-eventos` | |
| 4 | Crear un evento ficticio | Navega a `/eventos/<id>` con aviso; recargar mantiene el detalle | |
| 5 | Editar y eliminar (diálogo) | Cambios persisten tras recargar; al eliminar vuelve a `/mis-eventos` | |
| 6 | Cerrar sesión desde `/mis-eventos` | La vista privada desaparece y va a `/acceso`; se borran los favoritos de A | |
| 7 | Entrar con cuenta B | No ve Editar/Eliminar en eventos de A ni sus favoritos; la vista compacta se mantiene | |
| 8 | Versión publicada: abrir y recargar `/eventos/<id>` | Carga sin 404 (rewrite de Vercel) | |
| 9 | Versión publicada: iniciar sesión | Vuelve a `https://<dominio>/acceso` y redirige | |

## 7. Uso de inteligencia artificial

> [!important] Registrar la IA no reemplaza la explicación técnica. El equipo debe verificar, adaptar y comprender cualquier resultado utilizado.

| Herramienta | Objetivo o pregunta | Qué se utilizó | Cómo se verificó | Qué se modificó |
| --- | --- | --- | --- | --- |
| Claude (Claude Code) | Integrar la guía C3-05 (React Router, Context, CSS Modules, preferencias, librería visual, geolocalización, pruebas, despliegue) en MyEvent Tech | Estructura de rutas y páginas, proveedor de sesión, `useEvento`, CSS Module, diálogo con Headless UI, módulo de cercanía y pruebas | `npm test` (9/9), `oxlint` y `vite build` sin errores; recorrido en navegador de rutas, redirección, menú activo, preferencia y cercanía | Se adaptó al esquema real (UUID, roles `organizer`, cartelera pública) y se cambió React Bootstrap por Headless UI por compatibilidad con Tailwind |

## 8. Defensa técnica y retroalimentación

| Campo | Registro |
| --- | --- |
| Integrante que defendió | Alejandro Ballesteros |
| Pregunta recibida | |
| Respuesta resumida | |
| Retroalimentación docente | |
| Mejora acordada | |

### Preparación para la sustentación

- **¿Por qué una ruta depende de un id?** `/eventos/:id` es una sola vista para muchos registros; `useParams` entrega el id como texto, `idValido` lo comprueba y `useEvento` consulta esa fila. El id señala una fila; no da permiso sobre ella.
- **¿Cómo se restaura la sesión?** Al cargar, el SDK de Supabase recupera la sesión guardada y `onAuthStateChange` emite `INITIAL_SESSION`; mientras tanto `sesion` es `undefined` y el guardián muestra "Comprobando sesión…".
- **¿Qué protege la interfaz?** `RutaPrivada` decide si se monta una vista y los botones se ocultan a quien no es dueño. Eso es experiencia de uso.
- **¿Qué autorizan las políticas?** RLS en Supabase: solo organizadores crean, solo el dueño edita/elimina, cada cuenta lee sus reservas. Aunque alguien llame a la API sin la interfaz, la base lo bloquea.
- **Localización elegida:** geolocalización con alternativa manual por municipio, para ordenar eventos cercanos en el Quindío.

## 9. Aprendizajes

- **Concepto comprendido:** la URL es estado de la aplicación. La ruta elige la vista, los parámetros de búsqueda guardan filtros y el id del detalle selecciona una fila; no hace falta duplicar esa información en `useState`. También que Context comparte la sesión pero no la crea ni la persiste: la fuente sigue siendo Supabase Auth.
- **Algo que aún genera duda:** cómo mostrar una página de carga general mientras React Router resuelve rutas con carga diferida (`lazy`) si la app crece, y si conviene pasar a *data routers* (`loader`) para el detalle.
- **Qué haríamos diferente:** diseñar el mapa de rutas desde el inicio del proyecto; los enlaces `href="#"` de la maqueta ocultaron que faltaban vistas reales hasta esta clase.

## 10. Revisión antes de entregar

- [ ] Todos los integrantes registraron un aporte verificable.
- [ ] Los enlaces y rutas de evidencia funcionan.
- [ ] Los criterios de aceptación están actualizados.
- [ ] El uso de IA fue declarado y verificado.
- [ ] El equipo puede explicar las decisiones registradas.
- [ ] El enlace público abre, recarga un detalle y permite iniciar sesión.
- [ ] `npm test` pasa y se adjunta la captura.
