# MyEvent Tech

Cartelera y reservas de eventos del Quindío (catas de café, música y tecnología).
Los asistentes buscan eventos y reservan cupos; los organizadores publican y
administran los suyos. Versión React del proyecto del semestre (tercer corte).

📘 **Documentación principal:** [docs/bitacora.md](docs/bitacora.md)

## Identificación

| | |
| --- | --- |
| Integrantes | Alejandro Ballesteros |
| Aplicación en producción | https://________.vercel.app |
| Commit de entrega | https://github.com/n0ctra/myevent-react/commits/main (completar con el hash del commit final) |
| Repositorio anterior (2.º corte) | https://github.com/n0ctra/MyEvent |
| Tecnologías | React 19 · Vite · React Router 7 · Supabase (Auth + Postgres + RLS) · Tailwind · Headless UI |

## Ejecución local

**Requisitos:** Node.js 20 o superior y npm; un proyecto de Supabase con las
tablas `events`, `profiles` y `reservations`.

1. Instala las dependencias (respeta `package-lock.json`):

   ```bash
   npm install
   ```

2. Crea `.env.local` a partir de `.env.example` y completa los valores de
   Supabase → Project Settings → API:

   ```bash
   cp .env.example .env.local
   ```

   ```env
   VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-clave-anon-o-publishable
   ```

   Guarda el archivo en UTF-8 **sin BOM**. Solo van claves públicas: nunca la
   `service_role` ni secretos. `.env.local` está en `.gitignore`.

3. En Supabase:
   - **SQL Editor:** ejecuta [`supabase/reservas.sql`](supabase/reservas.sql) (funciones `reservar_evento` y `cancelar_reserva`).
   - **Authentication → Sign In / Providers → Email:** desactiva *Confirm email* para que una cuenta nueva entre de inmediato.
   - **Authentication → URL Configuration → Redirect URLs:** agrega `http://localhost:5173/acceso`.

4. Arranca:

   ```bash
   npm run dev
   ```

| Comando | Uso |
| --- | --- |
| `npm run dev` | Servidor de desarrollo (http://localhost:5173) |
| `npm run build` | Compilación de producción en `dist/` |
| `npm run preview` | Revisar localmente la compilación |
| `npm test` | Pruebas unitarias con `node --test` |
| `npm run lint` | Revisión con oxlint |

## Recorrido

### Entidad y permisos

La entidad principal es **`events`**; además se usan `profiles` (nombre y rol) y
`reservations`. Los permisos los aplica Supabase con RLS:

| Quién | Puede |
| --- | --- |
| Cualquiera (sin sesión) | Ver la cartelera y el detalle de eventos publicados |
| Asistente (`attendee`) | Reservar, ver y cancelar **sus** reservas |
| Organizador (`organizer`) | Crear eventos; editar y eliminar **solo los suyos**; ver las reservas de sus eventos |

### Rutas

| Ruta | Vista | Acceso |
| --- | --- | --- |
| `/` | Cartelera (`?q=` búsqueda, `?cat=` categoría) | Pública |
| `/eventos/:id` | Detalle y reserva | Pública |
| `/acceso` | Iniciar sesión / registrarse (`?modo=registro`) | Pública |
| `/mis-eventos` | Panel del organizador | Privada |
| `/mis-eventos/nuevo` | Crear evento | Privada |
| `/mis-eventos/:id/editar` | Editar evento | Privada |
| `/mis-reservas` | Mis reservas | Privada |
| `/mis-reservas/:id` | Detalle de una reserva | Privada |
| `*` | Página no encontrada | Pública |

### Cómo obtener acceso de prueba (sin credenciales publicadas)

No se publican cuentas ni contraseñas. Cada evaluador crea las suyas en
**Registrarse** con datos ficticios (por ejemplo `organizador.prueba@example.com`)
y elige el rol: **Organizar eventos** o **Asistir a eventos**. Con *Confirm email*
desactivado, la cuenta entra de inmediato.

### Flujo con datos ficticios

1. En una ventana privada abre `/mis-eventos` → redirige a `/acceso`.
2. Regístrate como **organizador A** → llegas a *Mis eventos*.
3. **Crear:** *Nuevo evento* → completa el formulario → se abre `/eventos/<id>`. Recarga: sigue ahí.
4. **Consultar:** en la cartelera busca por texto o filtra por categoría (la API aplica el filtro).
5. **Editar:** *Editar* → cambia el título o los cupos → recarga para confirmar.
6. Cierra sesión desde `/mis-eventos` → vuelves a `/acceso`.
7. Regístrate como **asistente B** → abre el evento de A → **Reservar** → aparece en *Mis reservas* y los cupos bajan en 1.
8. Abre el detalle de la reserva (`/mis-reservas/<id>`) y copia la URL. Inicia sesión como A y ábrela: "Reserva no disponible" (RLS).
9. Con B, **cancela** la reserva → los cupos vuelven.
10. Con A, **elimina** el evento desde la tarjeta o el detalle (diálogo de confirmación).

## Estructura

```
src/
├── pages/        Vistas por ruta (Inicio, DetalleEvento, Acceso, MisEventos, EditorEvento, MisReservas, DetalleReserva, NoEncontrada)
├── components/   Piezas de interfaz (EventCard, EventGrid, EventForm, ReservaForm, ConfirmDialog, Ubicacion, Header + Header.module.css…)
├── context/      AuthProvider y useAuth (sesión compartida)
├── hooks/        useEvents, useEvento, useReserva, useVistaCompacta, useFavoritos, useToggle
├── services/     eventsService (Supabase), idRegistro, cercania (+ pruebas *.test.js)
├── lib/          supabase.js (único cliente)
├── data/         Catálogo de categorías y formatos
├── App.jsx       Mapa de rutas
└── main.jsx      BrowserRouter + AuthProvider
supabase/         reservas.sql
docs/             bitacora.md (principal) y bitácoras por clase
```

## Pruebas

```bash
npm test
```

Ejecuta `src/services/idRegistro.test.js` (formato del id de la URL) y
`src/services/cercania.test.js` (distancia, reconocimiento del municipio y orden
por cercanía) con el ejecutor integrado de Node. No usan navegador ni base de datos.

## Despliegue (Vercel Hobby)

1. `npm run build` y `npm run preview` para comprobar la compilación.
2. En Vercel: **Add New → Project** → importa este repositorio desde GitHub → framework **Vite**, comando `npm run build`, salida `dist`.
3. **Environment Variables:** `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (Production). Si las cambias después, redespliega.
4. `vercel.json` reescribe cualquier ruta a `index.html`, así recargar `/eventos/<id>` funciona.
5. En Supabase → Authentication → URL Configuration: **Site URL** = URL de producción y en **Redirect URLs** agrega `https://<tu-dominio>.vercel.app/acceso` (conserva la local).
6. Si el proyecto de Supabase está en plan gratuito, revisa que no esté pausado antes de sustentar.
