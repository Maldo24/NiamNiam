# Ñam Ñam

Aplicación de pedidos por encargo para negocios de repostería, cafeterías, panaderías y más.

El cliente explora negocios, arma su pedido eligiendo fecha y hora de retiro (o delivery), y el
vendedor lo confirma desde su panel. **No se procesan pagos dentro de la app**: el pago y la
coordinación se hacen por WhatsApp.

El proyecto es un monorepo con dos paquetes:

| Paquete   | Stack                                        | Puerto |
| --------- | -------------------------------------------- | ------ |
| `client/` | React 18 + TypeScript + Vite + React Router  | 5173   |
| `server/` | Express + TypeScript + Mongoose + MongoDB    | 4000   |

---

## Requisitos

- Node.js 20 o superior
- npm 10 o superior
- Una base de datos MongoDB. Puede ser **MongoDB Atlas** (recomendado) o un `mongod` local.

---

## Puesta en marcha

### 1. Clonar e instalar dependencias

Clona el repositorio y entra a la carpeta raíz (aquí se asume `NiamNiam/`; ajusta el nombre si la
clonaste con otro):

```bash
git clone <url-del-repositorio> NiamNiam
cd NiamNiam
npm install
```

### 2. Configurar la base de datos

Copia el archivo de ejemplo y edítalo:

```bash
# bash / Git Bash / macOS / Linux
cp server/.env.example server/.env
```

```powershell
# Windows PowerShell
Copy-Item server/.env.example server/.env
```

Abre `server/.env` y pega tu cadena de conexión de MongoDB Atlas:

```env
MONGODB_URI=mongodb+srv://USUARIO:PASSWORD@cluster0.xxxxx.mongodb.net/namnam?retryWrites=true&w=majority
PORT=4000
JWT_SECRET=cambia-esta-clave-por-una-larga-y-secreta
JWT_EXPIRES=30d
CLIENT_ORIGIN=http://localhost:5173
```

Cómo obtenerla:

1. Crea un clúster gratuito en <https://cloud.mongodb.com>.
2. En **Database Access**, crea un usuario con contraseña.
3. En **Network Access**, agrega tu IP (o `0.0.0.0/0` para pruebas).
4. En **Connect → Drivers**, copia la cadena y reemplaza `<password>` y el nombre de la base
   (por ejemplo `namnam`).

> Si tienes `mongod` instalado y prefieres no usar Atlas, en `server/.env` usa:
>
> ```env
> MONGODB_URI=mongodb://127.0.0.1:27017/namnam
> ```

### 3. Cargar datos de demostración

```bash
npm run seed
```

Esto crea 7 negocios, 22 productos y 16 pedidos de ejemplo, además de las cuentas demo.
**El seed borra y vuelve a crear los datos de la base configurada**, así que úsalo solo en
desarrollo o en una base de prueba.

### 4. Levantar la aplicación

```bash
npm run dev
```

- Cliente: <http://localhost:5173>
- API: <http://localhost:4000/api>
- Health check: <http://localhost:4000/api/health>

El servidor de Vite hace proxy de `/api` hacia `http://localhost:4000`, por lo que no hace
falta configurar CORS ni una URL extra en desarrollo.

---

## Cuentas de demostración

| Rol      | Correo                | Contraseña  | Negocio                |
| -------- | --------------------- | ----------- | ---------------------- |
| Cliente  | `mayra@correo.com`    | `namnam123` | —                      |
| Vendedor | `vendedor@namnam.com` | `namnam123` | Pastelería Dulce Hogar |

El vendedor demo es dueño de **Pastelería Dulce Hogar** (slug `dulce-hogar`), que incluye
productos, dos sucursales y pedidos en distintos estados.

También puedes crear cuentas nuevas desde `/registro` como cliente o vendedor.

---

## Scripts

Ejecutados desde la raíz (`NiamNiam/`):

| Script              | Qué hace                                                        |
| ------------------- | --------------------------------------------------------------- |
| `npm run dev`       | Levanta API y cliente a la vez con recarga en caliente.          |
| `npm run seed`      | Reinicia la base con los datos de demostración.                  |
| `npm run typecheck` | Verifica tipos de servidor y cliente.                            |
| `npm run build`     | Compila el cliente para producción (`client/dist`).              |
| `npm start`         | Inicia solo el servidor (sin modo watch).                        |
| `npm run preview`   | Sirve la compilación del cliente localmente.                     |

Scripts por paquete:

```bash
npm run dev -w server        # API con tsx watch
npm run start -w server      # API sin watch
npm run seed -w server       # seed
npm run typecheck -w server

npm run dev -w client        # Vite
npm run build -w client      # tsc + vite build
npm run typecheck -w client
npm run preview -w client
```

---

## Estructura del proyecto

```
NiamNiam/
├── client/
│   ├── index.html
│   ├── vite.config.ts
│   └── src/
│       ├── App.tsx              # Rutas y guardas por rol
│       ├── main.tsx
│       ├── styles.css           # Estilos del prototipo + ajustes
│       ├── components/          # Art, Chrome, UI, Calendar, MapPicker, etc.
│       ├── context/             # Auth, Cart, Toast
│       ├── lib/                 # api, format, art, constants, useFetch
│       ├── pages/               # Pantallas del cliente
│       │   └── seller/          # Pantallas del vendedor
│       └── types.ts
├── server/
│   └── src/
│       ├── app.ts               # Express app y middlewares
│       ├── index.ts             # Conexión a Mongo y arranque
│       ├── config.ts            # Variables de entorno y catálogos
│       ├── middleware/auth.ts   # JWT y control de roles
│       ├── models/              # User, Business, Product, Order, Counter
│       ├── routes/              # auth, businesses, products, orders
│       ├── services/            # Reglas de fechas, stock y utilidades
│       └── seed/                # Datos demo (raw.json + index.ts)
├── package.json                 # Workspaces y scripts raíz
└── server/.env.example
```

---

## Reglas del negocio

Estas reglas viven en `server/src/services/rules.ts` y `dates.ts`, y el cliente las refleja para
mostrar disponibilidad:

- **Horario de atención**: semanal (`week`) más excepciones por fecha (`exceptions`). Una
  excepción puede cerrar el día o definir un horario especial.
- **Listo vs. por encargo**:
  - Producto `ready` con stock: se puede pedir para el mismo día mientras haya unidades.
  - Producto solo por encargo (`ready: false`): requiere `leadDays` días de anticipación.
  - Producto `ready` y también por encargo: usa stock si la fecha está dentro del plazo de
    anticipación; si no, se prepara a pedido.
- **Stock diario**: `dailyStock` menos lo reservado por pedidos activos
  (`pendiente`, `aceptado`, `listo`) para esa fecha.
- **Preparación mínima**: los horarios de retiro empiezan 30 minutos después de la hora actual
  cuando el pedido es para hoy.
- **Expiración**: una solicitud `pendiente` que el vendedor no responde en **24 horas** pasa a
  `vencido`. No hay una tarea en segundo plano: el cambio se aplica al consultar pedidos (al
  listar o abrir pedidos del cliente o del vendedor), así que en la base puede seguir figurando
  como `pendiente` hasta la siguiente consulta.
- **Estados del pedido**:

  `pendiente → aceptado → listo → entregado`

  Además: `rechazado` (el vendedor no puede atenderlo), `cancelado` (el cliente lo cancela) y
  `vencido` (no se respondió a tiempo).

- **Pago**: fuera de la app. El cliente y el vendedor coordinan por WhatsApp; los enlaces
  `wa.me` se generan con el teléfono del negocio.

---

## API

Todas las rutas cuelgan de `/api`. Las rutas protegidas esperan:

```http
Authorization: Bearer <token>
```

El token se obtiene en `POST /api/auth/login` o `POST /api/auth/register`.

### Autenticación — `/api/auth`

| Método   | Ruta                       | Descripción                                 |
| -------- | -------------------------- | ------------------------------------------- |
| `POST`   | `/register`                | Registro de cliente o vendedor.             |
| `POST`   | `/login`                   | Inicio de sesión; devuelve token y usuario. |
| `GET`    | `/me`                      | Usuario autenticado.                        |
| `PATCH`  | `/me`                      | Actualiza nombre, teléfono, etc.            |
| `PUT`    | `/me/allergies`            | Reemplaza alergias del cliente.             |
| `POST`   | `/me/addresses`            | Agrega dirección.                           |
| `PATCH`  | `/me/addresses/:addressId` | Edita dirección.                            |
| `DELETE` | `/me/addresses/:addressId` | Elimina dirección.                          |
| `GET`    | `/demo-accounts`           | Credenciales demo (público, sin token).     |
| `GET`    | `/slug-suggestion/:name`   | Sugiere slug de negocio disponible.         |

### Negocios — `/api/businesses`

| Método   | Ruta                    | Descripción                                         |
| -------- | ----------------------- | --------------------------------------------------- |
| `GET`    | `/`                     | Lista/busca negocios (`?q=`).                       |
| `GET`    | `/mine`                 | Negocio, productos y pedidos del vendedor.          |
| `GET`    | `/:id`                  | Detalle de negocio por id o slug, con catálogo.     |
| `POST`   | `/:id/availability`     | Calendario y horarios disponibles para un carrito.  |
| `PATCH`  | `/:id`                  | Edita datos, arte, horario, excepciones o sucursales. |
| `GET`    | `/:id/next-date`        | Próxima fecha disponible para un producto.          |

### Productos — `/api/products`

| Método   | Ruta        | Descripción                                   |
| -------- | ----------- | --------------------------------------------- |
| `GET`    | `/search`   | Búsqueda de productos (`?q=`).                |
| `GET`    | `/:id`      | Detalle de producto.                          |
| `POST`   | `/`         | Crea producto (vendedor).                     |
| `PATCH`  | `/:id`      | Edita producto (vendedor).                    |
| `DELETE` | `/:id`      | Desactiva producto (soft delete, vendedor).   |

### Pedidos — `/api/orders`

| Método   | Ruta              | Descripción                                         |
| -------- | ----------------- | --------------------------------------------------- |
| `POST`   | `/`               | Crea solicitud de pedido (cliente).                 |
| `GET`    | `/mine`           | Pedidos del cliente autenticado.                    |
| `GET`    | `/incoming`       | Pedidos recibidos por el vendedor.                  |
| `GET`    | `/:id`            | Detalle de un pedido (cliente dueño o vendedor).    |
| `POST`   | `/:id/seen`       | Marca el pedido como visto.                         |
| `POST`   | `/:id/accept`     | Vendedor acepta.                                    |
| `POST`   | `/:id/reject`     | Vendedor rechaza con motivo.                        |
| `POST`   | `/:id/ready`      | Vendedor marca listo para retiro/entrega.           |
| `POST`   | `/:id/delivered`  | Vendedor marca entregado.                           |
| `POST`   | `/:id/cancel`     | Cliente cancela un pedido pendiente/aceptado.       |

### Utilidades

| Método | Ruta             | Descripción                                      |
| ------ | ---------------- | ------------------------------------------------ |
| `GET`  | `/api/health`    | Estado del servidor y de la base.                |
| `GET`  | `/api/config`    | Catálogos: rubros, zonas, categorías, alérgenos. |

### Ejemplo rápido con `curl`

Requiere bash (Git Bash, WSL, macOS o Linux) y [`jq`](https://jqlang.github.io/jq/). En Windows
PowerShell puedes usar `Invoke-RestMethod`:

```powershell
$login = Invoke-RestMethod -Method Post http://localhost:4000/api/auth/login `
  -ContentType 'application/json' `
  -Body '{"email":"mayra@correo.com","password":"namnam123"}'
(Invoke-RestMethod http://localhost:4000/api/businesses).businesses.name
(Invoke-RestMethod http://localhost:4000/api/orders/mine `
  -Headers @{ Authorization = "Bearer $($login.token)" }).orders.number
```

```bash
# Login
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"mayra@correo.com","password":"namnam123"}' | jq -r .token)

# Negocios
curl -s http://localhost:4000/api/businesses | jq '.businesses[].name'

# Mis pedidos
curl -s http://localhost:4000/api/orders/mine \
  -H "Authorization: Bearer $TOKEN" | jq '.orders[].number'
```

---

## Rutas del cliente

| Ruta                        | Pantalla                                  |
| --------------------------- | ----------------------------------------- |
| `/login`, `/registro`       | Acceso y registro                         |
| `/`                         | Inicio con negocios y recomendados        |
| `/buscar`                   | Búsqueda de negocios y productos          |
| `/negocio/:id`              | Catálogo del negocio                      |
| `/producto/:id`             | Detalle de producto                       |
| `/carrito`, `/revisar`      | Carrito y confirmación                    |
| `/pedido-enviado/:id`       | Confirmación de solicitud enviada         |
| `/pedidos`, `/pedidos/:id`  | Mis pedidos y detalle                     |
| `/notificaciones`           | Notificaciones compartidas                |
| `/perfil`                   | Perfil del cliente                        |
| `/direcciones/:id?`         | Alta/edición de dirección                 |
| `/vendedor`                 | Pedidos entrantes del vendedor            |
| `/vendedor/pedidos/:id`     | Detalle de pedido del vendedor            |
| `/vendedor/calendario`      | Calendario de pedidos                     |
| `/vendedor/catalogo`        | Catálogo del negocio                      |
| `/vendedor/catalogo/nuevo`  | Agregar producto                          |
| `/vendedor/catalogo/:id`    | Editar producto                           |
| `/vendedor/sucursal/:id?`   | Alta/edición de sucursal                  |
| `/vendedor/horario`         | Horario y días especiales                 |
| `/vendedor/perfil`          | Perfil del negocio                        |

Las rutas de cliente y vendedor están protegidas por rol: si un usuario intenta entrar a la
sección del otro, se le redirige a su pantalla correspondiente.

---

## Notas de desarrollo

- **TypeScript**: cliente y servidor usan `strict: false` para facilitar la migración desde el
  prototipo; el servidor usa `NodeNext` y extensiones `.js` en los imports. El servidor no se
  compila: se ejecuta directamente con `tsx` (también en `npm start`).
- **Variables del cliente**: por defecto usa rutas relativas `/api` (proxy de Vite). Para apuntar
  a otro backend, define `VITE_API_URL` al compilar/levantar el cliente.
- **CORS**: el servidor permite `CLIENT_ORIGIN` y cualquier `http://localhost:<puerto>`.
- **JWT**: cambia `JWT_SECRET` en producción por una clave larga y privada.
- **Imágenes**: el prototipo usa ilustraciones SVG propias (`client/src/lib/art.ts`); no hay
  subida de archivos.
- **Pagos**: no existe integración de pagos. Todo se coordina por WhatsApp.

### Problemas comunes

**El servidor no conecta a MongoDB**

- Verifica que `MONGODB_URI` esté bien escrita en `server/.env`.
- En Atlas, revisa **Network Access** (tu IP debe estar habilitada).
- Si usas `mongod` local, confirma que está corriendo en `127.0.0.1:27017`.

**El cliente no encuentra la API**

- En desarrollo usa `npm run dev` desde la raíz para levantar ambos paquetes.
- Confirma que el servidor esté en el puerto `4000`.

**Quiero reiniciar los datos**

- Vuelve a ejecutar `npm run seed`. Esto borra el contenido de la base configurada.

---

## Estado del proyecto

Funcional de punta a punta: registro/login, exploración, carrito, disponibilidad por fecha y
hora, creación de pedidos, panel del vendedor (aceptar, rechazar, listo, entregado), catálogo,
stock, sucursales, horarios y notificaciones.

Pendiente para producción:

- Pegar la cadena real de MongoDB Atlas en `server/.env`.
- Definir un `JWT_SECRET` seguro.
- Desactivar `GET /api/auth/demo-accounts` (expone las credenciales demo sin autenticación) y no
  ejecutar el seed sobre la base de producción.
- Configurar un servicio de despliegue para cliente y servidor. Express no sirve `client/dist`,
  así que el cliente se despliega por separado (definiendo `VITE_API_URL` y `CLIENT_ORIGIN`).
