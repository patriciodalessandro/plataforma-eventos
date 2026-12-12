# Plataforma de Eventos Culturales

API REST desarrollada con Node.js, Express y MongoDB para una plataforma de eventos culturales, como recitales, talleres y exposiciones.

Proyecto desarrollado para el curso de Programación Backend II de Coderhouse.

## Objetivo

Construir progresivamente una API para gestionar usuarios, eventos culturales e inscripciones.

La preentrega 3 incorpora autenticación con JWT y cookies a la consulta de eventos y el registro de usuarios.

## Tecnologías

- Node.js
- JavaScript con módulos ESM
- Express
- MongoDB Atlas
- Mongoose
- bcrypt
- dotenv
- jsonwebtoken y cookie-parser

## Instalación

1. Clonar el repositorio:

   ```bash
   git clone --branch preentrega-3 https://github.com/patriciodalessandro/plataforma-eventos.git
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

El middleware `src/middlewares/auth.middleware.js` valida la cookie y carga el usuario en `req.user`. La firma y verificación se encuentran en `src/utils/jwt.js` y las funciones de bcrypt en `src/utils/hash.js`.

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

Con Node.js 22 o 24 y MongoDB local en el puerto 27017, ejecutar `npm test`. Si MongoDB escucha en otro puerto, definir `TEST_MONGO_PORT`. La suite inicia su propio servidor HTTP, genera una clave temporal y crea una base local de nombre aleatorio que elimina al finalizar. No utiliza la conexión de Atlas.

Las pruebas cubren salud del servidor, eventos, registro, duplicados, validaciones, credenciales incorrectas, atributos de la cookie, consulta de sesión, cierre y tokens alterados o vencidos.
