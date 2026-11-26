## 1. Datos de la sesión

| Campo    | Registro                                                                                   |
| -------- | ------------------------------------------------------------------------------------------ |
| Tema     | React: efectos, APIs y CRUD con datos persistentes (Supabase)                              |
| Objetivo | Conectar la cartelera con Supabase y completar un CRUD que conserve los cambios al recargar |
| Proyecto | MyEvent Tech                                                                               |
| Inicio   | 2026-11-25 __:__                                                                           |
| Cierre   | 2026-11-25 __:__                                                                           |

## 2. Participación y responsabilidades

| Integrante            | Asistió | Rol de la clase | Responsabilidad asumida                                                                                       | Aporte verificable |
| --------------------- | :-----: | --------------- | ------------------------------------------------------------------------------------------------------------- | ------------------ |
| Alejandro Ballesteros |   Sí    | Dev             | Lectura con `useEffect` + limpieza, filtro remoto, CRUD contra Supabase con sesión y políticas RLS             | En GitHub          |

## 3. Reto aplicado al proyecto

### Funcionalidad trabajada

Se reemplazaron los registros en memoria por **datos persistentes en Supabase**:

- **Consulta (Read)** de la tabla `events` desde React con los cuatro resultados: **carga, error (con reintento), respuesta vacía y resultados**.
- **Búsqueda y filtro remotos**: el texto y la categoría se envían a la API; se espera una pausa breve al escribir (debounce) y se **cancela la lectura anterior** con `AbortController`.
- **Crear, editar y eliminar** mediante la API, siempre desde eventos explícitos (submit / clic), con validación previa, bloqueo de envíos repetidos y confirmación de lo que devolvió el servicio.
- **Sesión con Supabase Auth** (registro / inicio / cierre) y lectura del **perfil** (`profiles.role`). Se respetan las **políticas RLS ya existentes** del proyecto: solo cuentas `organizer` crean eventos y solo el organizador dueño (`organizer_id`) los edita o elimina.
- **Adaptación al esquema real** de la tabla `events` (`organizer_id`, `slug`, `description` como `text[]`, `spots_total` / `spots_left`, `status`).
- **Separación de responsabilidades**: servicio de datos → Hook de sincronización → componentes de vista.

### Criterios de aceptación

#### Criterio 1 — Consulta con carga, error, vacío y resultados

- **Servicio:** `listEvents({ search, category, signal })` en `src/services/eventsService.js` construye la consulta y convierte cada fila (`snake_case`) al modelo de la UI con `toEvent()` (por ejemplo, `description` llega como arreglo de párrafos y se une con saltos de línea).
- **Qué filas llegan:** las políticas `events_select_published` y `events_select_own` hacen que cualquiera vea los eventos publicados y que el organizador vea además los suyos (con una etiqueta si no están publicados).
- **Hook:** `useEvents` en `src/hooks/useEvents.js` coordina la lectura con `useEffect`.
- **Estados:** `EventGrid` muestra *skeletons* mientras carga, un mensaje con botón **Reintentar** si falla, "Sin resultados" si la consulta terminó sin filas, y las tarjetas si hay datos.
- **Sin mensajes cruzados:** cada resultado se guarda con la *clave* de la solicitud que lo produjo (`search|category|reloadKey`). Si no coincide con los criterios actuales, el estado es `loading`; nunca se muestra "Sin resultados" mientras se espera ni el error de una búsqueda anterior.

#### Criterio 2 — Dependencias y limpieza del efecto

- **Dependencias:** `[search, category, reloadKey]` — exactamente los valores reactivos que lee el efecto. `reloadKey` cambia con `refetch()` (botón Reintentar o tras crear).
- **Limpieza:** al cambiar los criterios o desmontar, se ejecuta:

      return () => {
        clearTimeout(timer);   // cancela el debounce pendiente
        controller.abort();    // cancela la petición en vuelo
      };

- **Respuesta desactualizada:** la consulta recibe `.abortSignal(signal)`; si una búsqueda vieja responde tarde, ya fue abortada y su resultado se descarta. La cancelación **no** se muestra como error.
- **StrictMode:** el ciclo extra de preparación → limpieza → preparación en desarrollo no rompe nada, porque la primera petición se aborta limpiamente.

#### Criterio 3 — Filtro remoto

- La categoría se envía con `.eq('category', category)` y el texto con `.or('title.ilike.%q%,location.ilike.%q%')`. `description` no entra en la búsqueda porque es `text[]` y `ilike` no aplica sobre arreglos.
- El texto se sanea (`sanitizeSearch`) para quitar caracteres que rompen la sintaxis del filtro de PostgREST (`, ( ) % *`).
- Se eliminó el `useMemo` de filtrado local: ahora la base selecciona los resultados, así la búsqueda cubre toda la tabla y no solo lo descargado.

#### Criterio 4 — CRUD con identidad y confirmación

- **Create:** `createEvent(values, user.id)` hace `insert(...).select().single()` enviando `organizer_id` = cuenta en sesión (la política `events_insert_organizer` lo exige), un `slug` único generado del título (`cata-de-cafe-x7k2q9`) y `spots_left = spots_total`. Después se vuelve a consultar (`refetch`) para respetar el orden y los filtros del servidor.
- **Update:** `updateEvent(previous, values)` hace `.update(...).eq('id', previous.id).select()`. La fila se identifica por su `id` (uuid estable), no por la posición en la lista; la vista se reemplaza con la fila **devuelta por el servidor**. Si cambian los cupos totales, `spots_left` se recalcula conservando los ya reservados (`spots_total − reservados`).
- **Delete:** `deleteEvent(id)` hace `.delete().eq('id', id).select('id')`, con `window.confirm` antes. La tarjeta se retira **solo después** de que el servidor confirma.
- **Confirmación real:** si RLS bloquea un `update`/`delete`, Supabase no devuelve error sino 0 filas; el servicio lo detecta y lanza "No tienes permiso…".
- **Validación antes de enviar:** `validationRules` en `EventForm.jsx`: título ≥ 3, categoría, fecha, lugar (columnas `NOT NULL`), precio entero ≥ 0 y cupos totales ≥ 1. Al editar, el total no puede ser menor que los cupos ya reservados.
- **Acciones repetidas:** el botón muestra "Guardando…" / "Eliminando…" y queda `disabled` mientras espera.

#### Criterio 5 — Sesión y políticas

- `useAuth` tiene **dos efectos separados** porque son dos sincronizaciones distintas:
  1. Suscripción a `onAuthStateChange`, limpiada con `subscription.unsubscribe()` (dependencias `[]`).
  2. Lectura del perfil en `profiles` cuando cambia la cuenta (dependencia `[userId]`), con una bandera `active` que descarta la respuesta si la cuenta cambió antes de que llegara.
- Políticas RLS existentes en `events`: `events_select_published`, `events_select_own`, `events_insert_organizer` (`organizer_id = auth.uid()` **y** `profiles.role = 'organizer'`), `events_update_own` y `events_delete_own` (`auth.uid() = organizer_id`).
- El botón "Crear evento" solo aparece para cuentas `organizer`; una cuenta `attendee` ve un aviso. Editar/Eliminar solo aparecen si `event.ownerId === user.id`. Aun así, **la seguridad real la aplica la base**: ocultar el botón no es la protección.
- La URL y la clave pública se leen de `.env.local` (ignorado por git). La clave `anon` no reemplaza a la sesión ni a las políticas.

### Archivos o componentes modificados

- Repositorio: https://github.com/n0ctra/myevent-react
- Nuevos archivos:
  - `src/lib/supabase.js` — cliente de Supabase desde variables de entorno.
  - `src/services/eventsService.js` — `listEvents`, `createEvent`, `updateEvent`, `deleteEvent`, mapeo y mensajes de error.
  - `src/hooks/useEvents.js` — lectura con `useEffect`, debounce, `AbortController` y estados.
  - `src/hooks/useAuth.js` — sesión de Supabase Auth + perfil y rol.
  - `src/components/AuthPanel.jsx` — inicio de sesión / registro (con nombre).
- Archivos modificados:
  - `src/App.jsx` — usa `useEvents` y `useAuth`; manejadores `handleCreate`, `handleUpdate`, `handleDelete`; avisos de éxito/error.
  - `src/components/EventForm.jsx` — modo crear/editar, 7 campos, `validationRules`, envío asíncrono con bloqueo y error del servidor.
  - `src/components/EventCard.jsx` — botones Editar/Eliminar para el organizador dueño y etiqueta de estado si no está publicado.
  - `src/components/EventGrid.jsx` — estados de carga, error con reintento, vacío y resultados.
  - `src/components/Header.jsx` — sesión real (nombre del perfil, cerrar sesión, crear evento solo para organizadores).
  - `src/components/FilterBar.jsx` — texto "Consultando eventos…" durante la carga.
  - `README.md` — instrucciones de configuración sin publicar secretos.
  - `package.json` — dependencia `@supabase/supabase-js`.

## 4. Decisiones técnicas

| Decisión | Razón | Alternativa descartada |
| --- | --- | --- |
| Servicio → Hook → componente | El servicio sabe *cómo* hablar con la API, el Hook *cuándo* sincronizar y el componente *qué* mostrar | Llamar a `supabase.from(...)` dentro de cada componente |
| Filtro remoto en lugar de `useMemo` local | Busca en toda la tabla, no solo en los registros descargados | Descargar todo y filtrar en memoria |
| `AbortController` + `.abortSignal()` en la limpieza | Una respuesta lenta de una búsqueda vieja no puede reemplazar a la actual | Una bandera `ignore` sin cancelar (la petición sigue gastando red) |
| Guardar el resultado con la clave de la solicitud y derivar `loading` en el render | Evita `setState` síncrono dentro del efecto y garantiza que el mensaje corresponde a los criterios vigentes | `setStatus('loading')` al inicio del efecto (advertencia `set-state-in-effect`) |
| Debounce de 350 ms solo cuando hay texto | No se envía una petición por tecla; cambiar de categoría responde de inmediato | Consultar en cada `onChange` |
| Escrituras en los manejadores de eventos, no en efectos | Crear/editar/eliminar son acciones explícitas de la persona | Un efecto que "guarda" cuando cambia el formulario |
| Retirar/reemplazar en la vista solo tras confirmar el servidor | La vista no es la base: si la escritura falla, la tarjeta no desaparece | Actualización optimista sin reversión |
| Comprobar filas devueltas en `update`/`delete` | RLS bloquea en silencio (0 filas, sin error) | Asumir éxito si no hay `error` |
| Usar el esquema y las políticas existentes del proyecto | La base ya tenía `events`, `profiles` y `reservations` con RLS; la clase pide trabajar con la entidad del equipo | Crear una tabla nueva solo para la práctica |
| `organizer_id` = id de la sesión, verificado por RLS | La política `events_insert_organizer` rechaza cualquier otro valor; el cliente no puede crear a nombre de otro | Confiar en un campo oculto del formulario |
| `slug` = título normalizado + 6 caracteres de un UUID | La columna es obligatoria y debe ser única y legible | Usar solo el título (choca con eventos homónimos) |
| Editar `spots_total` y recalcular `spots_left` | Mantener los cupos ya reservados al cambiar el total | Editar `spots_left` directamente (se perderían reservas) |
| Dos efectos separados en `useAuth` | Sesión y perfil son sincronizaciones distintas con dependencias distintas | Un solo efecto que hace todo |
| `validationRules` alineadas con las columnas `NOT NULL` | Las mismas reglas en el cliente (UX) y en la base (seguridad) | Validar solo en el cliente |

## 5. Problemas y soluciones

| Problema encontrado | Causa identificada | Solución aplicada | ¿Cómo se verificó? |
| --- | --- | --- | --- |
| El linter advertía `set-state-in-effect` en `useEvents` | Se llamaba `setStatus('loading')` de forma síncrona al iniciar el efecto | Cada resultado se guarda con la clave de su solicitud y `loading` se **deriva** en el render | `npx oxlint` sin advertencias |
| Con error de conexión, el encabezado decía "Consultando eventos…" | El contador usaba `null` para todo estado distinto de éxito | `resultCount` es `null` solo durante `loading` | Navegador: en error muestra "0 eventos disponibles" |
| Editar/eliminar un evento ajeno no daba error, pero tampoco hacía nada | Con RLS, Supabase devuelve 0 filas en lugar de un error | `.select()` tras `update`/`delete` y error explícito si no hay filas | Revisión del código del servicio (prueba con dos cuentas pendiente, ver §6) |
| Iniciar sesión sin `.env.local` rompía con `TypeError` | El cliente es `null` si faltan las variables | Guardas `ensureClient()` y aviso visible "Falta configurar Supabase" | Navegador sin `.env.local`: aviso + estado de error con Reintentar |
| El primer código asumía columnas `user_id`, `starts_at` y `description` de texto | Se escribió antes de revisar el esquema real del proyecto | Se consultó `information_schema.columns` y `pg_policies`, y se adaptó el servicio (`organizer_id`, `date`, `text[]`, `slug`, `spots_total`) | Lint y build sin errores; pruebas CRUD en §6 |
| Error "change in the order of Hooks" en la consola | La recarga en caliente (HMR) cambió la cantidad de Hooks de `useAuth` sin remontar | Recarga completa de la página; el orden de Hooks es fijo en el código | Tras recargar, la consola queda sin errores |
| Riesgo de romper el filtro `or` con comas o paréntesis en la búsqueda | PostgREST usa esos caracteres como sintaxis | `sanitizeSearch()` los reemplaza antes de armar el filtro | Revisión del código |

## 6. Evidencias

| Tipo | Descripción | Enlace o ruta |
| --- | --- | --- |
| Commit | Conexión con Supabase, filtro remoto y CRUD con RLS | https://github.com/n0ctra/myevent-react/commits/main |
| Código | Servicio de datos: lectura remota, CRUD y perfil | `src/services/eventsService.js` líneas 97–190 |
| Código | Generación del `slug` | `src/services/eventsService.js` líneas 56–66 |
| Código | Efecto con dependencias, debounce y limpieza (`AbortController`) | `src/hooks/useEvents.js` líneas 25–47 |
| Código | Efectos de sesión y perfil con limpieza | `src/hooks/useAuth.js` líneas 15–51 |
| Código | Reglas de validación y envío asíncrono | `src/components/EventForm.jsx` líneas 41–126 |
| Código | Manejadores de crear, editar y eliminar | `src/App.jsx` líneas 66–94 |
| Prueba | Sin `.env.local`: aviso de configuración + estado de error con Reintentar | Captura de pantalla |

### Registro de pruebas (completar con capturas)

| # | Prueba | Resultado esperado | Resultado obtenido |
| - | --- | --- | --- |
| 1 | Cuenta A (`organizer`) crea un evento y recarga la página | El evento sigue en la cartelera | |
| 1b | Cuenta `attendee` intenta crear | Aviso "Tu cuenta no tiene rol de organizador" | |
| 2 | Buscar por texto y filtrar por categoría | La consulta llega a Supabase con los criterios; vacío muestra "Sin resultados" | |
| 3 | Escribir rápido en el buscador | Solo cuenta la última búsqueda (Network: peticiones anteriores *canceled*) | |
| 4 | Cuenta A edita su evento y recarga | Los cambios persisten | |
| 5 | Cuenta A elimina su evento y recarga | Ya no aparece | |
| 6 | Cuenta B (otro organizador) ve el evento de A | No aparecen Editar/Eliminar; un `update`/`delete` forzado devuelve 0 filas | |
| 7 | Enviar el formulario vacío / precio negativo / cupos menores que los reservados | Errores bajo cada campo, no se envía nada | |
| 8 | Sin internet → Reintentar | Estado de error con mensaje claro; al volver la red, carga | |

## 7. Uso de inteligencia artificial

> [!important] Registrar la IA no reemplaza la explicación técnica. El equipo debe verificar, adaptar y comprender cualquier resultado utilizado.

| Herramienta | Objetivo o pregunta | Qué se utilizó | Cómo se verificó | Qué se modificó |
| --- | --- | --- | --- | --- |
| Claude (Claude Code) | Integrar los contenidos de la clase C3-04 (efectos, APIs y CRUD) en MyEvent Tech con Supabase | Estructura servicio/Hook/vista, `useEffect` con `AbortController`, adaptación al esquema y políticas RLS existentes, formulario crear/editar | `oxlint` y `vite build` sin errores; prueba en navegador de los estados sin configuración; pruebas CRUD con dos cuentas (§6) | Se adaptó al esquema y diseño existentes del proyecto |

## 8. Defensa técnica y retroalimentación

| Campo | Registro |
| --- | --- |
| Integrante que defendió | Alejandro Ballesteros |
| Pregunta recibida | |
| Respuesta resumida | |
| Retroalimentación docente | |
| Mejora acordada | |

## 9. Aprendizajes

- **Concepto comprendido:** renderizar, responder a un evento y sincronizar con un efecto son tres responsabilidades distintas. La lectura de la cartelera es un efecto porque mantiene la vista sincronizada con un sistema externo según `search` y `category`; las escrituras pertenecen a los manejadores de eventos. También que la limpieza es lo que hace segura la búsqueda: abortar la petición anterior impide que una respuesta tardía reemplace la actual.
- **Algo que aún genera duda:** cómo pasar a paginación (`range()`) sin perder la regla de volver a la primera página cuando cambia un criterio, y cuándo conviene usar suscripciones en tiempo real de Supabase en lugar de volver a consultar.
- **Qué haríamos diferente:** revisar el esquema real (`information_schema`, `pg_policies`) antes de escribir el servicio, y probar desde el inicio con dos cuentas para descubrir temprano que RLS bloquea en silencio (0 filas) en lugar de devolver un error.

## 10. Revisión antes de entregar

- [ ] Todos los integrantes registraron un aporte verificable.
- [ ] Los enlaces y rutas de evidencia funcionan.
- [ ] Los criterios de aceptación están actualizados.
- [ ] El uso de IA fue declarado y verificado.
- [ ] El equipo puede explicar las decisiones registradas.
