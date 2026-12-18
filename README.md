# Plataforma de Eventos Culturales

API REST desarrollada con Node.js, Express y MongoDB para una plataforma de eventos culturales, como recitales, talleres y exposiciones.

Proyecto desarrollado para el curso de Programación Backend II de Coderhouse.

## Objetivo

Construir progresivamente una API para gestionar usuarios, eventos culturales e inscripciones.

La preentrega 4 centraliza la autenticación con Passport.js y mantiene las rutas, las cookies y las respuestas de la preentrega 3.

## Tecnologías

- Node.js
- JavaScript con módulos ESM
- Express
- MongoDB Atlas
- Mongoose
- bcrypt
- dotenv
- jsonwebtoken y cookie-parser
- Passport.js, passport-custom y passport-jwt

## Instalación

Para ejecutar solo las pruebas, completá los pasos 1 a 3 y ejecutá `npm test`. El archivo `.env` y Atlas se usan para iniciar la aplicación.

1. Clonar el repositorio:

   ```bash
   git clone https://github.com/patriciodalessandro/plataforma-eventos.git
   ```

2. Ingresar al proyecto:

   ```bash
   cd plataforma-eventos
   ```

3. Instalar las dependencias:

   ```bash
   npm ci
   ```

4. Crear un archivo `.env` a partir de `.env.example` y configurar las variables necesarias:

   ```dotenv
   PORT=8080
   NODE_ENV=development
   MONGO_URL=mongodb+srv://USUARIO:CONTRASEÑA@CLUSTER.mongodb.net/plataforma_eventos
   JWT_SECRET=
   JWT_EXPIRES_IN=1h
   ```

   Es necesario contar con un usuario de MongoDB Atlas y autorizar la IP de conexión.
   Generar una clave privada con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` y copiar el resultado en `JWT_SECRET` del archivo local.

5. Iniciar el servidor:

   ```bash
   npm start
   ```

   O, para desarrollo:

   ```bash
   npm run dev
   ```

## Variables de entorno

| Variable | Descripción |
|---|---|
| `PORT` | Puerto del servidor. Por defecto, 8080. |
| `NODE_ENV` | Entorno de ejecución. |
| `MONGO_URL` | Cadena de conexión a MongoDB Atlas. |
| `JWT_SECRET` | Clave privada obligatoria para firmar y verificar el JWT. |
| `JWT_EXPIRES_IN` | Vigencia del token con unidad, por defecto `1h`. |

El archivo `.env` está excluido del repositorio mediante `.gitignore`.

## Arquitectura

El proyecto utiliza la siguiente estructura por capas:

**Rutas → Controladores → Servicios → Repositorios → DAO → Modelos**

- **Rutas:** definen los endpoints.
- **Controladores:** reciben las solicitudes y generan respuestas HTTP.
- **Servicios:** contienen las validaciones y la lógica de negocio.
- **Repositorios:** conectan los servicios con la capa de acceso a datos.
- **DAO:** realiza las operaciones de consulta y persistencia mediante Mongoose.
- **Modelos:** definen los esquemas de MongoDB.

## Autenticación con Passport.js

Express inicializa Passport después de leer el cuerpo JSON y las cookies. Las estrategias se registran en `src/config/passport.config.js`. El middleware de `src/middlewares/auth.middleware.js` llama a `passport.authenticate` con `session: false`, conserva las respuestas JSON y deja el usuario en `req.user`.

| Estrategia | Funcionamiento |
|---|---|
| `register` | Usa passport-custom con el cuerpo JSON. El servicio valida los campos, normaliza el email, comprueba duplicados y genera el hash bcrypt. El modelo asigna el rol user aunque el cliente envíe otro. |
| `login` | Usa passport-custom para validar email y contraseña mediante el servicio y bcrypt. Tras el éxito, el controlador firma el JWT con `src/utils/jwt.js` y establece la cookie `currentUser`. |
| `current` | Usa passport-jwt para leer la cookie, verificar la firma HS256 y comprobar el vencimiento. Solo expone id, email y role. |

El cierre de sesión elimina la cookie directamente. Para incorporar proveedores externos como Google o GitHub se pueden registrar nuevas estrategias en el mismo archivo de configuración y agregar sus rutas y credenciales sin modificar `app.js`.

## Rutas y ejemplos

Base local `http://localhost:8080`. Para enviar JSON usar `Content-Type: application/json`. Los identificadores de ejemplo están abreviados.

| Método | Ruta | Función | Solicitud de ejemplo | Respuesta de ejemplo |
|---|---|---|---|---|
| GET | /api/health | Comprobar el servidor | Sin cuerpo | 200 `{"status":"ok","message":"Servidor activo"}` |
| GET | /api/events | Listar eventos | Sin cuerpo | 200 `{"status":"success","payload":[]}` |
| GET | /api/sessions | Consultar el módulo | Sin cuerpo | 200 `{"status":"success","message":"Módulo de sesiones activo"}` |
| POST | /api/sessions/register | Registrar usuario | `{"first_name":"Ana","last_name":"Perez","email":"ana@example.com","password":"Secreta123"}` | 201 `{"status":"success","payload":{"id":"abc","first_name":"Ana","last_name":"Perez","email":"ana@example.com","role":"user"}}` |
| POST | /api/sessions/login | Iniciar sesión y recibir la cookie | `{"email":"ana@example.com","password":"Secreta123"}` | 200 `{"status":"success","message":"Login correcto"}` |
| GET | /api/sessions/current | Consultar el usuario autenticado | Cabecera `Cookie: currentUser=<JWT>` | 200 `{"status":"success","payload":{"id":"abc","email":"ana@example.com","role":"user"}}` |
| POST | /api/sessions/logout | Borrar la cookie | Sin cuerpo, con la cookie de sesión | 200 `{"status":"success","message":"Sesión cerrada"}` |

El registro normaliza el email, asigna el rol `user` y guarda un hash bcrypt. La contraseña requiere al menos 8 caracteres y admite hasta 72 bytes. Los campos inválidos devuelven 400 y los emails duplicados devuelven 409.

El login devuelve 400 si faltan datos. Tanto un email inexistente como una contraseña incorrecta devuelven 401 con `{"status":"error","message":"Credenciales inválidas"}`.

La cookie `currentUser` dura una hora, usa HttpOnly y SameSite=Lax, y requiere HTTPS en producción (Secure). El JWT contiene id, email, role y las marcas de emisión y vencimiento. Sin cookie o con un token inválido o vencido, current devuelve 401 con `{"status":"error","message":"No autenticado"}`. El logout borra la cookie del cliente. Una copia del token sigue siendo válida hasta su vencimiento.

## Cómo verificar la entrega

En Postman o Thunder Client, usar siempre el mismo host y mantener habilitado el almacenamiento de cookies.

1. Registrar a Ana con el ejemplo de la tabla y verificar el 201.
2. Iniciar sesión y revisar la cabecera Set-Cookie de la respuesta 200.
3. Consultar current y verificar los tres campos públicos.
4. Ejecutar logout y repetir current. Debe devolver 401.
5. Al compartir capturas, ocultar el valor del token.

### Pruebas automáticas

Con Node.js 22 o 24, desde la raíz del proyecto, ejecutar

```bash
npm ci
npm test
```

La primera ejecución descarga el ejecutable de MongoDB 7.0.14 desde `fastdl.mongodb.org` y lo guarda en caché. Se necesita conexión a Internet para esa descarga y permiso para iniciar procesos locales. La suite arranca un MongoDB temporal en un puerto libre mediante `mongodb-memory-server-core`, genera una clave JWT de prueba y levanta el servidor HTTP. Al terminar elimina la base de prueba y detiene los procesos que inició.

**Alternativa con MongoDB ya activo**

Si la red impide la descarga, se puede usar una instancia de desarrollo en 127.0.0.1. Para levantarla con Docker, ejecutar en otra terminal

```bash
docker run --rm -p 127.0.0.1:27017:27017 mongo:7.0.14
```

Con MongoDB listo, indicar el puerto al ejecutar la suite. Si el servicio ya estaba activo, omitir el paso de Docker.

- PowerShell en Windows, ejecutar `$env:TEST_MONGO_PORT="27017"` y luego `npm test`. Para volver al modo automático, ejecutar `Remove-Item Env:TEST_MONGO_PORT`.
- Linux o macOS, ejecutar `TEST_MONGO_PORT=27017 npm test`.

En ambos modos se crea una base con nombre aleatorio. La suite nunca usa `MONGO_URL`. Si aparece ECONNREFUSED, verificar el puerto indicado en `TEST_MONGO_PORT` o quitar esa variable para volver al modo automático.

Las pruebas cubren salud del servidor, eventos, registro, duplicados, validaciones, credenciales incorrectas, atributos de la cookie, consulta de sesión, cierre y tokens alterados o vencidos.
