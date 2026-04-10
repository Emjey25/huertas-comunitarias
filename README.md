# 🌱 Guía Completa — Huertas Comunitarias (Full Stack)

> **Objetivo**: Replicar paso a paso el proyecto completo — Backend (Node.js + Express + MongoDB) + Frontend (Angular 21 + Tailwind v4 + SSR).

---

## 📋 Tabla de Contenidos

1. [Requisitos Previos](#1-requisitos-previos)
2. [Arquitectura General del Proyecto](#2-arquitectura-general-del-proyecto)
3. [PARTE 1 — Backend](#3-parte-1--backend)
4. [PARTE 2 — Frontend](#4-parte-2--frontend)
5. [Conexión de Datos Frontend ↔ Backend](#5-conexión-de-datos-frontend--backend)
6. [JSON de Prueba para cada Ruta](#6-json-de-prueba-para-cada-ruta)
7. [Antes y Después de los Cambios](#7-antes-y-después-de-los-cambios)

---

## 1. Requisitos Previos

Antes de empezar, asegúrate de tener instalado:

| Herramienta | Versión mínima | Verificar con |
|---|---|---|
| **Node.js** | v20+ | `node --version` |
| **npm** | v10+ | `npm --version` |
| **Angular CLI** | v21+ | `npx ng version` |
| **MongoDB Atlas** | Cuenta gratuita | [mongodb.com/atlas](https://www.mongodb.com/atlas) |
| **Postman o Thunder Client** | Cualquiera | Para probar la API |
| **Git** | v2+ | `git --version` |

---

## 2. Arquitectura General del Proyecto

```
Huerta-comunitaria/
├── Backend-Huerta/          ← API REST con Node.js + Express + MongoDB
│   ├── server.js            ← Punto de entrada
│   ├── src/
│   │   ├── app.js           ← Configuración de Express
│   │   ├── db/              ← Conexión a MongoDB
│   │   ├── constants/       ← Códigos HTTP reutilizables
│   │   ├── models/          ← Esquemas de Mongoose (5 modelos)
│   │   ├── controllers/     ← Lógica de negocio (5 controladores)
│   │   ├── routes/          ← Rutas de la API (5 archivos)
│   │   └── middlewares/     ← Auth + Logger
│   └── data/                ← JSON de datos ejemplo
│
└── Frontend-Huertas/        ← Angular 21 + Tailwind v4 + SSR
    ├── src/
    │   ├── app/
    │   │   ├── app.ts               ← Componente raíz
    │   │   ├── app.html             ← Template raíz (<router-outlet />)
    │   │   ├── app.config.ts        ← Providers globales
    │   │   ├── app.routes.ts        ← Rutas de la SPA
    │   │   ├── core/                ← Servicios, guards, modelos
    │   │   │   ├── services/auth.service.ts
    │   │   │   ├── guards/auth.guard.ts
    │   │   │   └── models/user.model.ts
    │   │   └── modules/             ← Feature modules
    │   │       ├── auth/pages/login/
    │   │       └── dashboard/pages/dashboard/
    │   └── styles.scss              ← Tailwind v4 + tema global
    └── angular.json
```

### Diagrama de Flujo de Datos

```mermaid
sequenceDiagram
    participant U as 🧑 Usuario
    participant F as 🅰️ Angular (Frontend)
    participant LS as 💾 localStorage
    participant B as 🟢 Express (Backend)
    participant DB as 🍃 MongoDB Atlas

    U->>F: Ingresa email + password
    F->>B: POST /api/auth/login { email, password }
    B->>DB: User.findOne({ email })
    DB-->>B: Documento del usuario
    B->>B: Compara password con bcrypt
    B->>B: Genera JWT con jsonwebtoken
    B-->>F: { _id, nombre, email, rol, token }
    F->>LS: Guarda token + user en localStorage
    F->>F: Actualiza señal currentUser
    F->>F: Navega a /dashboard
    
    Note over F,B: Peticiones protegidas llevan el token
    
    F->>B: GET /api/huertas (Header: Bearer TOKEN)
    B->>B: Middleware verificarToken()
    B->>DB: Huerta.find()
    DB-->>B: Array de huertas
    B-->>F: { ok: true, data: [...] }
```

---

## 3. PARTE 1 — Backend

### Paso 1: Crear la carpeta del proyecto

```bash
mkdir Huerta-comunitaria
cd Huerta-comunitaria
mkdir Backend-Huerta
cd Backend-Huerta
```

### Paso 2: Inicializar el proyecto Node.js

```bash
npm init -y
```

Esto crea el `package.json`. Ahora **editamos** el `package.json` para agregar ES Modules y scripts:

```json
{
  "name": "huerta-comunitaria",
  "version": "1.0.0",
  "description": "",
  "license": "ISC",
  "author": "",
  "type": "module",
  "main": "index.js",
  "scripts": {
    "start": "node server.js",
    "dev": "node --watch server.js",
    "test": "echo \"Error: no test specified\" && exit 1"
  }
}
```

> [!IMPORTANT]
> `"type": "module"` es **obligatorio** para poder usar `import/export` en lugar de `require()`.
> El script `"dev"` usa `node --watch` (Node 20+) que reinicia automáticamente cuando cambias un archivo.

### Paso 3: Instalar dependencias

```bash
npm install express mongoose dotenv cors bcrypt jsonwebtoken morgan helmet
```

| Paquete | ¿Para qué sirve? |
|---|---|
| `express` | Framework web para crear la API REST |
| `mongoose` | ODM para conectarse a MongoDB y definir esquemas |
| `dotenv` | Carga variables de entorno desde `.env` |
| `cors` | Permite conexiones desde Angular (otro puerto) |
| `bcrypt` | Encripta contraseñas antes de guardarlas |
| `jsonwebtoken` | Genera y verifica tokens JWT para autenticación |
| `morgan` | Logger de peticiones HTTP (opcional, no se usa actualmente) |
| `helmet` | Headers de seguridad HTTP (opcional, no se usa actualmente) |

### Paso 4: Crear el archivo `.env`

```bash
touch .env
```

Contenido del `.env`:

```env
PORT=3000
MONGO_URI=mongodb+srv://TU_USUARIO:TU_PASSWORD@tu-cluster.mongodb.net/huertas?retryWrites=true&w=majority
JWT_SECRET=tu_clave_secreta_aqui
JWT_EXPIRES_IN=7d
```

> [!WARNING]
> **NUNCA subas el `.env` a Git.** Asegúrate de que `.gitignore` lo incluya.

### Paso 5: Crear la estructura de carpetas

```bash
mkdir -p src/{db,constants,models,controllers,routes,middlewares}
mkdir -p data
```

Resultado:

```
Backend-Huerta/
├── .env
├── package.json
├── server.js          (lo crearemos)
├── data/
└── src/
    ├── app.js         (lo crearemos)
    ├── db/
    ├── constants/
    ├── models/
    ├── controllers/
    ├── routes/
    └── middlewares/
```

### Paso 6: Conexión a MongoDB

Crear `src/db/connection.js`:

```js
import mongoose from "mongoose";

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB connected successfully');
    } catch (error) {
        console.error('Error connecting to MongoDB:', error);
        throw error
    }
};

export default connectDB;
```

> [!NOTE]
> **¿Cómo obtener la `MONGO_URI`?**
> 1. Ve a [MongoDB Atlas](https://www.mongodb.com/atlas)
> 2. Crea un cluster gratuito (M0)
> 3. Crea un usuario de base de datos
> 4. En "Connect" → "Drivers" → Copia la URI
> 5. Reemplaza `<password>` con tu contraseña real

### Paso 7: Constantes HTTP

Crear `src/constants/http-status.js`:

```js
export const HTTP_STATUS = {
    // Éxito
    OK: 200,
    CREATED: 201,

    // Errores del cliente
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    UNPROCESSABLE_ENTITY: 422,
    TOO_MANY_REQUESTS: 429,

    // Errores del servidor
    INTERNAL_SERVER_ERROR: 500,
    SERVICE_UNAVAILABLE: 503,
};

export const ERROR_TYPES = {
    VALIDATION_ERROR: "ERROR_DE_VALIDACION",
    AUTHENTICATION_ERROR: "ERROR_DE_AUTENTICACION",
    AUTHORIZATION_ERROR: "ERROR_DE_AUTORIZACION",
    DUPLICATE_RESOURCE: "RECURSO_DUPLICADO",
    RESOURCE_NOT_FOUND: "RECURSO_NO_ENCONTRADO",
    DATABASE_ERROR: "ERROR_DE_BASE_DE_DATOS",
    INTERNAL_ERROR: "ERROR_INTERNO",
};

export const ERROR_MESSAGES = {
    INVALID_CREDENTIALS: "Correo electrónico o contraseña inválidos",
    EMAIL_ALREADY_EXISTS: "El correo electrónico ya está en uso",
    USER_NOT_FOUND: "Usuario no encontrado",
    TOKEN_REQUIRED: "Se requiere un token de acceso",
    INVALID_TOKEN: "Token inválido o expirado",
    INSUFFICIENT_PERMISSIONS: "Permisos insuficientes",
    RATE_LIMIT_EXCEEDED: "Límite de solicitudes excedido",
    FORBIDDEN: "Acceso prohibido",
    VALIDATION_FAILED: "La validación ha fallado",
    INTERNAL_SERVER_ERROR: "Error interno del servidor",
    SERVICE_UNAVAILABLE: "Servicio temporalmente no disponible",
};
```

### Paso 8: Modelos (Mongoose Schemas)

#### 8.1 — Modelo de Usuario `src/models/user.models.js`

```js
import mongoose from "mongoose";
import bcrypt from "bcrypt";

const userSchema = new mongoose.Schema({
    nombre: { type: String, required: [true, 'el nombre es obligatorio'], trim: true },
    apellido: { type: String, trim: true },
    email: {
        type: String,
        required: [true, 'el email es obligatorio'],
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Por favor ingresa un email válido']
    },
    password: {
        type: String,
        required: [true, 'la contraseña es obligatoria'],
        minlength: [6, 'la contraseña debe tener al menos 6 caracteres']
    },
    rol: {
        type: String,
        enum: ['admin', 'secretario', 'coordinador', 'voluntario'],
        default: 'voluntario'
    },
    activo: {
        type: Boolean,
        default: true
    },
}, { Timestamp: true, versionKey: false });

// Middleware: antes de guardar, encripta la contraseña
userSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 10);
});

// Método: compara la contraseña ingresada con la encriptada
userSchema.methods.comparePassword = async function (password) {
    return await bcrypt.compare(password, this.password);
};

const User = mongoose.model('User', userSchema);

export default User
```

> [!TIP]
> El middleware `pre('save')` se ejecuta automáticamente cada vez que se guarda un usuario. **Nunca guardamos la contraseña en texto plano.**

#### 8.2 — Modelo de Huerta `src/models/huerta.models.js`

```js
import mongoose from "mongoose";

const huertaSchema = new mongoose.Schema({
    nombre: { type: String, required: [true, 'el nombre es obligatorio'], trim: true },
    descripcion: { type: String, required: [true, 'la descripcion es obligatoria'], trim: true },
    ubicacion: {
        direccion: { type: String, require: true },
        ciudad: { type: String, require: true },
        provincia: { type: String, require: true },
        coordenadas: {
            latitud: { type: Number, require: true },
            longitud: { type: Number, require: true }
        }
    },
    Encargado: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    volutarios: [{
        type: mongoose.Schema.Types.ObjectId, ref: 'User'
    }],
    estado: {
        type: String,
        enum: ['activo', 'inactivo'],
        default: 'activo'
    }
}, {
    timestamps: true,
    versionKey: false,
    toJSON: { virtuals: true }
});

huertaSchema.virtual('voluntariosCount').get(function () {
    return this.voluntarios?.length ?? 0;
})

const Huerta = mongoose.model('Huerta', huertaSchema);

export default Huerta;
```

#### 8.3 — Modelo de Cultivo `src/models/cultivos.models.js`

```js
import mongoose from "mongoose";

const cultivosSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: [true, 'el nombre es obligatorio'],
        trim: true
    },
    tipo: {
        type: String,
        enum: ['hortaliza', 'fruta', 'legumbre', 'cereales', 'hierbas', 'flores', 'otros'],
        default: 'hortaliza'
    },
    huerta: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Huerta',
        required: true
    },
    estado: {
        type: String,
        enum: ['semillas', 'germinacion', 'crecimiento', 'floracion', 'fructificacion', 'cosecha', 'maduracion', 'enfermedad', 'plaga', 'muerte'],
        default: 'semillas'
    },
    fecha_siembra: {
        type: Date,
        default: Date.now
    },
    fecha_cosecha: {
        type: Date,
        default: Date.now
    },
    unidad: {
        type: String,
        enum: ['kg', 'unidad', 'litros', 'metros', 'gramos', 'onzas', 'libras', 'toneladas', 'paquetes', 'cajas', 'botellas', 'latas', 'otros'],
        default: 'kg'
    },
    cantidad: {
        type: Number,
        required: true
    },
    precio: {
        type: Number,
        required: true
    },
}, {
    timestamps: true
})

export default mongoose.model('Cultivo', cultivosSchema);
```

#### 8.4 — Modelo de Tarea `src/models/tarea.models.js`

```js
import mongoose from "mongoose";

const tareaSchema = new mongoose.Schema({
    titulo: {
        type: String,
        required: [true, 'el titulo es obligatorio'],
        trim: true
    },
    descripcion: {
        type: String,
    },
    huerta: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Huerta',
        required: true
    },
    asignadoA: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'voluntario',
        required: true
    },
    cultivo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Cultivo',
        required: true
    },
    tipo_tarea: {
        type: String,
        enum: ['riego', 'fertilizacion', 'poda', 'siembra', 'cosecha', 'limpieza', 'otros'],
        default: 'siembra'
    },
    estado: {
        type: String,
        enum: ['pendiente', 'en progreso', 'completada'],
        default: 'pendiente'
    },
    prioridad: {
        type: String,
        enum: ['baja', 'media', 'alta'],
        default: 'media'
    },
    fecha_inicio: {
        type: Date,
        default: Date.now
    },
    fecha_fin: {
        type: Date,
        default: Date.now
    },
}, { timestamps: true });

export default mongoose.model('Tarea', tareaSchema);
```

#### 8.5 — Modelo de Donación `src/models/donaciones.models.js`

```js
import mongoose from "mongoose";

const donacionesSchema = new mongoose.Schema({
    donante: {
        nombre: {
            type: String,
            required: true,
        },
        tipo: {
            type: String,
            enum: ['persona', 'empresa', 'organizacion'],
            default: 'empresa'
        },
        contacto: {
            type: String,
            required: true,
        },
    },
    huerta: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Huerta',
    },
    tipo_donacion: {
        type: String,
        enum: ['dinero', 'insumos', 'herramientas', 'semillas', 'planta', 'otros'],
        default: 'semillas',
    },
    descripcion: {
        type: String,
        required: true,
    },
    cantidad: {
        type: Number,
    },
    unidad: {
        type: String,
        enum: ['kg', 'unidad', 'litros', 'metros', 'gramos', 'onzas', 'libras', 'toneladas', 'paquetes', 'cajas', 'botellas', 'latas', 'otros'],
        default: 'unidad',
    },
    valor_estimado: {
        type: Number,
        required: true,
    },
    estado: {
        type: String,
        enum: ['pendiente', 'aceptada', 'rechazada'],
        default: 'pendiente',
    },
    fecha_donacion: {
        type: Date,
        default: Date.now,
    },
}, {
    timestamps: true
});

export default mongoose.model('Donacion', donacionesSchema);
```

### Paso 9: Middlewares

#### 9.1 — Logger `src/middlewares/loggers.js`

```js
const loggersMiddleware = (req, res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`${timestamp} - ${req.method} ${req.url}`);

    const start = Date.now();
    res.on('finish', () => {
        const duration = Date.now() - start;
        console.log(`${timestamp} - ${req.method} ${req.url} ${res.statusCode} ${duration}ms`);
    });
    next();
}

export default loggersMiddleware;
```

#### 9.2 — Auth Middleware `src/middlewares/auth.middleware.js`

```js
import jwt from 'jsonwebtoken';
import User from '../models/user.models.js';
import { HTTP_STATUS } from '../constants/http-status.js';

export const verificarToken = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            req.usuario = await User.findById(decoded.id).select('-password');

            if (!req.usuario) {
                return res.status(HTTP_STATUS.NOT_FOUND).json({ msg: 'Usuario no encontrado con este token' });
            }

            return next();
        } catch (error) {
            console.error(error);
            return res.status(HTTP_STATUS.UNAUTHORIZED).json({ msg: 'Token no válido o expirado' });
        }
    }

    if (!token) {
        return res.status(HTTP_STATUS.UNAUTHORIZED).json({ msg: 'No hay token, autorización denegada' });
    }
};

export const verificarAdmin = (req, res, next) => {
    if (req.usuario && req.usuario.rol === 'admin') {
        next();
    } else {
        return res.status(HTTP_STATUS.FORBIDDEN).json({ msg: 'No autorizado como administrador' });
    }
};
```

> [!NOTE]
> **¿Cómo funciona el middleware `verificarToken`?**
> 1. Lee el header `Authorization: Bearer <TOKEN>`
> 2. Extrae el token con `.split(' ')[1]`
> 3. Lo verifica con `jwt.verify()` usando la clave secreta
> 4. Busca el usuario en la BD y lo adjunta a `req.usuario`
> 5. Si todo está bien, llama `next()` para continuar

### Paso 10: Controladores

#### 10.1 — Auth Controller `src/controllers/auth.controllers.js`

```js
import jwt from 'jsonwebtoken';
import User from '../models/user.models.js';
import { HTTP_STATUS } from '../constants/http-status.js';

const generarJWT = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    })
}

// REGISTRO DE USUARIOS - POST /api/auth/registro
export const registro = async (req, res) => {
    try {
        const { nombre, email, password, rol } = req.body;

        const usuarioExistente = await User.findOne({ email });

        if (usuarioExistente) {
            return res.status(400).json({ msg: 'El usuario ya existe' });
        }

        const user = await User.create({ nombre, email, password, rol });

        const token = generarJWT(user._id);

        res.status(HTTP_STATUS.CREATED).json({
            ok: true,
            msg: 'Usuario registrado correctamente',
            _id: user._id,
            nombre: user.nombre,
            email: user.email,
            rol: user.rol,
            token
        });

    } catch (error) {
        res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
            ok: false,
            error: error.message
        });
    }
}

// LOGIN - POST /api/auth/login
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({ msg: 'El email y la contraseña son obligatorios' });
        }

        const usuario = await User.findOne({ email }).select('+password');

        if (!usuario || !usuario.comparePassword(password)) {
            return res.status(HTTP_STATUS.NOT_FOUND).json({ msg: 'Usuario no encontrado' });
        }

        if (!usuario.activo) {
            return res.status(HTTP_STATUS.FORBIDDEN).json({ msg: 'Usuario inactivo' });
        }

        const token = generarJWT(usuario._id);

        res.status(HTTP_STATUS.OK).json({
            ok: true,
            msg: 'Usuario logueado correctamente',
            _id: usuario._id,
            nombre: usuario.nombre,
            email: usuario.email,
            rol: usuario.rol,
            token
        });

    } catch (error) {
        res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
            ok: false,
            error: error.message
        });
    }
}
```

#### 10.2 — Huerta Controller `src/controllers/huerta.controllers.js`

```js
import Huerta from '../models/huerta.models.js';
import { HTTP_STATUS } from '../constants/http-status.js';

export const getHuertas = async (req, res) => {
    try {
        const huertas = await Huerta.find().populate('Encargado', 'nombre email').populate('voluntarios', 'nombre');
        res.status(HTTP_STATUS.OK).json({ ok: true, data: huertas });
    } catch (error) {
        res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ ok: false, error: error.message });
    }
};

export const getHuertaId = async (req, res) => {
    try {
        const huerta = await Huerta.findById(req.params.id).populate('Encargado', 'nombre email');
        if (!huerta) return res.status(HTTP_STATUS.NOT_FOUND).json({ ok: false, msg: 'Huerta no encontrada' });
        res.status(HTTP_STATUS.OK).json({ ok: true, data: huerta });
    } catch (error) {
        res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ ok: false, error: error.message });
    }
};

export const createHuerta = async (req, res) => {
    try {
        const huerta = new Huerta({
            ...req.body,
            Encargado: req.usuario._id // Se asigna automáticamente el encargado con el user q hace req
        });
        const huertaGuardada = await huerta.save();
        res.status(HTTP_STATUS.CREATED).json({ ok: true, data: huertaGuardada });
    } catch (error) {
        res.status(HTTP_STATUS.BAD_REQUEST).json({ ok: false, error: error.message });
    }
};

export const updateHuerta = async (req, res) => {
    try {
        const huerta = await Huerta.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
        if (!huerta) return res.status(HTTP_STATUS.NOT_FOUND).json({ ok: false, msg: 'Huerta no encontrada' });
        res.status(HTTP_STATUS.OK).json({ ok: true, data: huerta });
    } catch (error) {
        res.status(HTTP_STATUS.BAD_REQUEST).json({ ok: false, error: error.message });
    }
};

export const deleteHuerta = async (req, res) => {
    try {
        const huerta = await Huerta.findByIdAndDelete(req.params.id);
        if (!huerta) return res.status(HTTP_STATUS.NOT_FOUND).json({ ok: false, msg: 'Huerta no encontrada' });
        res.status(HTTP_STATUS.OK).json({ ok: true, msg: 'Huerta eliminada con éxito' });
    } catch (error) {
        res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ ok: false, error: error.message });
    }
};
```

#### 10.3 — Cultivo Controller `src/controllers/cultivo.controllers.js`

```js
import Cultivo from '../models/cultivos.models.js';
import { HTTP_STATUS } from '../constants/http-status.js';

export const getCultivos = async (req, res) => {
    try {
        const cultivos = await Cultivo.find().populate('huerta', 'nombre');
        res.status(HTTP_STATUS.OK).json({ ok: true, data: cultivos });
    } catch (error) {
        res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ ok: false, error: error.message });
    }
};

export const getCultivoId = async (req, res) => {
    try {
        const cultivo = await Cultivo.findById(req.params.id).populate('huerta', 'nombre');
        if (!cultivo) return res.status(HTTP_STATUS.NOT_FOUND).json({ ok: false, msg: 'Cultivo no encontrado' });
        res.status(HTTP_STATUS.OK).json({ ok: true, data: cultivo });
    } catch (error) {
        res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ ok: false, error: error.message });
    }
};

export const createCultivo = async (req, res) => {
    try {
        const cultivo = new Cultivo(req.body);
        const cultivoGuardado = await cultivo.save();
        res.status(HTTP_STATUS.CREATED).json({ ok: true, data: cultivoGuardado });
    } catch (error) {
        res.status(HTTP_STATUS.BAD_REQUEST).json({ ok: false, error: error.message });
    }
};

export const updateCultivo = async (req, res) => {
    try {
        const cultivo = await Cultivo.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
        if (!cultivo) return res.status(HTTP_STATUS.NOT_FOUND).json({ ok: false, msg: 'Cultivo no encontrado' });
        res.status(HTTP_STATUS.OK).json({ ok: true, data: cultivo });
    } catch (error) {
        res.status(HTTP_STATUS.BAD_REQUEST).json({ ok: false, error: error.message });
    }
};

export const deleteCultivo = async (req, res) => {
    try {
        const cultivo = await Cultivo.findByIdAndDelete(req.params.id);
        if (!cultivo) return res.status(HTTP_STATUS.NOT_FOUND).json({ ok: false, msg: 'Cultivo no encontrado' });
        res.status(HTTP_STATUS.OK).json({ ok: true, msg: 'Cultivo eliminado con éxito' });
    } catch (error) {
        res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ ok: false, error: error.message });
    }
};
```

#### 10.4 — Tarea Controller `src/controllers/tarea.controllers.js`

```js
import Tarea from '../models/tarea.models.js';
import { HTTP_STATUS } from '../constants/http-status.js';

export const getTareas = async (req, res) => {
    try {
        const tareas = await Tarea.find()
            .populate('huerta', 'nombre')
            .populate('asignadoA', 'nombre email')
            .populate('cultivo', 'nombre tipo');
        res.status(HTTP_STATUS.OK).json({ ok: true, data: tareas });
    } catch (error) {
        res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ ok: false, error: error.message });
    }
};

export const getTareaId = async (req, res) => {
    try {
        const tarea = await Tarea.findById(req.params.id)
            .populate('huerta', 'nombre')
            .populate('asignadoA', 'nombre email')
            .populate('cultivo', 'nombre tipo');
        if (!tarea) return res.status(HTTP_STATUS.NOT_FOUND).json({ ok: false, msg: 'Tarea no encontrada' });
        res.status(HTTP_STATUS.OK).json({ ok: true, data: tarea });
    } catch (error) {
        res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ ok: false, error: error.message });
    }
};

export const createTarea = async (req, res) => {
    try {
        const tarea = new Tarea(req.body);
        const tareaGuardada = await tarea.save();
        res.status(HTTP_STATUS.CREATED).json({ ok: true, data: tareaGuardada });
    } catch (error) {
        res.status(HTTP_STATUS.BAD_REQUEST).json({ ok: false, error: error.message });
    }
};

export const updateTarea = async (req, res) => {
    try {
        const tarea = await Tarea.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
        if (!tarea) return res.status(HTTP_STATUS.NOT_FOUND).json({ ok: false, msg: 'Tarea no encontrada' });
        res.status(HTTP_STATUS.OK).json({ ok: true, data: tarea });
    } catch (error) {
        res.status(HTTP_STATUS.BAD_REQUEST).json({ ok: false, error: error.message });
    }
};

export const deleteTarea = async (req, res) => {
    try {
        const tarea = await Tarea.findByIdAndDelete(req.params.id);
        if (!tarea) return res.status(HTTP_STATUS.NOT_FOUND).json({ ok: false, msg: 'Tarea no encontrada' });
        res.status(HTTP_STATUS.OK).json({ ok: true, msg: 'Tarea eliminada con éxito' });
    } catch (error) {
        res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ ok: false, error: error.message });
    }
};
```

#### 10.5 — Donaciones Controller `src/controllers/donaciones.controllers.js`

```js
import Donacion from '../models/donaciones.models.js';
import { HTTP_STATUS } from '../constants/http-status.js';

export const getDonaciones = async (req, res) => {
    try {
        const donaciones = await Donacion.find().populate('huerta', 'nombre');
        res.status(HTTP_STATUS.OK).json({ ok: true, data: donaciones });
    } catch (error) {
        res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ ok: false, error: error.message });
    }
};

export const getDonacionId = async (req, res) => {
    try {
        const donacion = await Donacion.findById(req.params.id).populate('huerta', 'nombre');
        if (!donacion) return res.status(HTTP_STATUS.NOT_FOUND).json({ ok: false, msg: 'Donación no encontrada' });
        res.status(HTTP_STATUS.OK).json({ ok: true, data: donacion });
    } catch (error) {
        res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ ok: false, error: error.message });
    }
};

export const createDonacion = async (req, res) => {
    try {
        const donacion = new Donacion(req.body);
        const donacionGuardada = await donacion.save();
        res.status(HTTP_STATUS.CREATED).json({ ok: true, data: donacionGuardada });
    } catch (error) {
        res.status(HTTP_STATUS.BAD_REQUEST).json({ ok: false, error: error.message });
    }
};

export const updateDonacion = async (req, res) => {
    try {
        const donacion = await Donacion.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
        if (!donacion) return res.status(HTTP_STATUS.NOT_FOUND).json({ ok: false, msg: 'Donación no encontrada' });
        res.status(HTTP_STATUS.OK).json({ ok: true, data: donacion });
    } catch (error) {
        res.status(HTTP_STATUS.BAD_REQUEST).json({ ok: false, error: error.message });
    }
};

export const deleteDonacion = async (req, res) => {
    try {
        const donacion = await Donacion.findByIdAndDelete(req.params.id);
        if (!donacion) return res.status(HTTP_STATUS.NOT_FOUND).json({ ok: false, msg: 'Donación no encontrada' });
        res.status(HTTP_STATUS.OK).json({ ok: true, msg: 'Donación eliminada con éxito' });
    } catch (error) {
        res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({ ok: false, error: error.message });
    }
};
```

### Paso 11: Rutas

#### 11.1 — `src/routes/auth.routes.js`

```js
import express from 'express';
import { registro, login } from '../controllers/auth.controllers.js';

const router = express.Router();

router.post('/registro', registro);
router.post('/login', login);

export default router;
```

#### 11.2 — `src/routes/huerta.routes.js`

```js
import express from 'express';
import { verificarToken } from '../middlewares/auth.middleware.js';
import { getHuertas, getHuertaId, createHuerta, updateHuerta, deleteHuerta } from '../controllers/huerta.controllers.js';

const router = express.Router();

router.route('/')
    .get(getHuertas)
    .post(verificarToken, createHuerta);

router.route('/:id')
    .get(getHuertaId)
    .put(verificarToken, updateHuerta)
    .delete(verificarToken, deleteHuerta);

export default router;
```

#### 11.3 — `src/routes/cultivos.routes.js`

```js
import express from 'express';
import { verificarToken } from '../middlewares/auth.middleware.js';
import { getCultivos, getCultivoId, createCultivo, updateCultivo, deleteCultivo } from '../controllers/cultivo.controllers.js';

const router = express.Router();

router.route('/')
    .get(getCultivos)
    .post(verificarToken, createCultivo);

router.route('/:id')
    .get(getCultivoId)
    .put(verificarToken, updateCultivo)
    .delete(verificarToken, deleteCultivo);

export default router;
```

#### 11.4 — `src/routes/tareas.routes.js`

```js
import express from 'express';
import { verificarToken } from '../middlewares/auth.middleware.js';
import { getTareas, getTareaId, createTarea, updateTarea, deleteTarea } from '../controllers/tarea.controllers.js';

const router = express.Router();

router.route('/')
    .get(getTareas)
    .post(verificarToken, createTarea);

router.route('/:id')
    .get(getTareaId)
    .put(verificarToken, updateTarea)
    .delete(verificarToken, deleteTarea);

export default router;
```

#### 11.5 — `src/routes/donaciones.routes.js`

```js
import express from 'express';
import { verificarToken } from '../middlewares/auth.middleware.js';
import { getDonaciones, getDonacionId, createDonacion, updateDonacion, deleteDonacion } from '../controllers/donaciones.controllers.js';

const router = express.Router();

router.route('/')
    .get(getDonaciones)
    .post(verificarToken, createDonacion);

router.route('/:id')
    .get(getDonacionId)
    .put(verificarToken, updateDonacion)
    .delete(verificarToken, deleteDonacion);

export default router;
```

### Paso 12: Configuración de Express `src/app.js`

```js
import express from 'express'
import dotenv from 'dotenv'
import cors from 'cors';
import loggersMiddleware from './middlewares/loggers.js';
import authRoutes from './routes/auth.routes.js';
import huertasRoutes from './routes/huerta.routes.js';
import cultivosRoutes from './routes/cultivos.routes.js';
import tareasRoutes from './routes/tareas.routes.js';
import donacionesRoutes from './routes/donaciones.routes.js';

const config = dotenv.config();
const app = express();

//middlewares
app.use(cors()); // Permitir conexiones desde Angular y otros orígenes
app.use(express.json());
app.use(loggersMiddleware);

//rutas publicas
app.use('/api/auth', authRoutes);

//rutas privadas
app.use('/api/huertas', huertasRoutes);
app.use('/api/cultivos', cultivosRoutes);
app.use('/api/tareas', tareasRoutes);
app.use('/api/donaciones', donacionesRoutes);

// ruta raíz para verificar que la API funciona
app.get('/', (req, res) => {
    res.json({ message: 'API Huertas comunitarias funcionando correctamente' })
});

export default app;
```

### Paso 13: Punto de entrada `server.js`

```js
import app from "./src/app.js";
import dotenv from 'dotenv';
import connectDB from "./src/db/connection.js";

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    try {
        await connectDB();
        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    } catch (error) {
        console.log(`Error al iniciar el servidor: ${error.message}`);
        process.exit(1);
    }
};

startServer();
```

### Paso 14: Probar el Backend

```bash
npm run dev
```

Deberías ver:

```
MongoDB connected successfully
Server running on http://localhost:3000
```

Haz una prueba rápida abriendo el navegador en `http://localhost:3000`:

```json
{ "message": "API Huertas comunitarias funcionando correctamente" }
```

---

## 4. PARTE 2 — Frontend

### Paso 15: Crear el proyecto Angular

Desde la carpeta raíz `Huerta-comunitaria/`:

```bash
npx -y @angular/cli@latest new Frontend-Huertas --style=scss --ssr --skip-tests
cd Frontend-Huertas
```

### Paso 16: Instalar Tailwind CSS v4

```bash
npm install tailwindcss @tailwindcss/postcss postcss
```

Crear `.postcssrc.json` en la raíz del frontend:

```json
{
  "plugins": {
    "@tailwindcss/postcss": {}
  }
}
```

### Paso 17: Configurar estilos globales `src/styles.scss`

```scss
/* You can add global styles to this file, and also import other style files */
@import "tailwindcss";

/* 1. Importa tus fuentes personalizadas */
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Work+Sans:wght@300;400;500;600&display=swap');

/* 2. Personaliza Tailwind usando la directiva @theme (Exclusivo de Tailwind v4) */
@theme{
  --font-jakarta: "Plus Jakarta Sans", sans-serif;
  --font-work: "Work Sans", sans-serif;
  --font-sans: "Work Sans", sans-serif;
  --font-heading: "Plus Jakarta Sans", sans-serif;

  --color-primary: #386641;
  --color-secondary: #F48C06;
  --color-tertiary: #A7C957;
  --color-surface: #F2E8CF;

  --spacing-100: 25rem;
  --radius-xl: 1.5rem;
}
```

### Paso 18: Crear la estructura de carpetas del frontend

```bash
mkdir -p src/app/core/{services,guards,models}
mkdir -p src/app/modules/auth/pages/login
mkdir -p src/app/modules/dashboard/pages/dashboard
```

Resultado:

```
src/app/
├── core/
│   ├── services/     ← AuthService
│   ├── guards/       ← AuthGuard
│   └── models/       ← Interfaces TypeScript
└── modules/
    ├── auth/pages/login/         ← LoginComponent
    └── dashboard/pages/dashboard/ ← DashboardComponent
```

### Paso 19: Modelo de Usuario `src/app/core/models/user.model.ts`

```ts
export interface User {
  id: number;
  nombre: string;
  email: string;
  rol: 'admin' | 'secretario' | 'voluntario' | 'coordinador';
}

export interface LoginRequest {
  email: string;
  password: string;
}
```

### Paso 20: AuthService `src/app/core/services/auth.service.ts`

```ts
import { Injectable, signal, computed, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { User, LoginRequest } from '../models/user.model';
import { tap, catchError } from 'rxjs/operators';
import { Observable, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly TOKEN_KEY = 'auth_token';
  private readonly USER_KEY = 'user';
  private readonly API_URL = 'http://localhost:3000/api/auth';

  /** Señal interna para el usuario actual */
  private readonly currentUserSignal = signal<User | null>(null);

  /** Señal pública de solo lectura — usar en templates con currentUser() */
  readonly currentUser = this.currentUserSignal.asReadonly();

  /** Señal computada: true si el usuario está autenticado */
  readonly isAuthenticated = computed(() => !!this.currentUserSignal() || this.hasToken());

  constructor() {
    this.checkStorageToken();
  }

  private get isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  private hasToken(): boolean {
    return this.isBrowser && !!localStorage.getItem(this.TOKEN_KEY);
  }

  login(credentials: LoginRequest): Observable<any> {
    return this.http.post<any>(`${this.API_URL}/login`, credentials).pipe(
      tap((res) => {
        const user: User = {
          id: res._id,
          nombre: res.nombre,
          email: res.email,
          rol: res.rol,
        };

        if (this.isBrowser) {
          localStorage.setItem(this.TOKEN_KEY, res.token);
          localStorage.setItem(this.USER_KEY, JSON.stringify(user));
        }

        this.currentUserSignal.set(user);
      }),
      catchError((error) => {
        const errorMsg = error.error?.msg || 'Error al iniciar sesión';
        return throwError(() => ({ message: errorMsg }));
      }),
    );
  }

  logout(): void {
    if (this.isBrowser) {
      localStorage.removeItem(this.TOKEN_KEY);
      localStorage.removeItem(this.USER_KEY);
    }
    this.currentUserSignal.set(null);
    this.router.navigate(['/auth/login']);
  }

  getToken(): string | null {
    return this.isBrowser ? localStorage.getItem(this.TOKEN_KEY) : null;
  }

  private checkStorageToken(): void {
    if (!this.isBrowser) return;

    const token = localStorage.getItem(this.TOKEN_KEY);
    const userStr = localStorage.getItem(this.USER_KEY);

    if (token && userStr) {
      try {
        this.currentUserSignal.set(JSON.parse(userStr));
      } catch {
        this.logout();
      }
    }
  }
}
```

> [!IMPORTANT]
> **¿Por qué usamos `isPlatformBrowser`?** Porque Angular tiene SSR (Server-Side Rendering). En el servidor NO existe `localStorage`. Sin esta verificación, el servidor crashea al intentar acceder a `localStorage`.

### Paso 21: Auth Guard `src/app/core/guards/auth.guard.ts`

```ts
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree(['/auth/login']);
};
```

### Paso 22: Componente raíz `src/app/app.ts` y `src/app/app.html`

**`app.ts`:**

```ts
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}
```

**`app.html`:**

```html
<router-outlet />
```

### Paso 23: Configuración de providers `src/app/app.config.ts`

```ts
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

import { routes } from './app.routes';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideClientHydration(withEventReplay()),
    provideHttpClient()
  ]
};
```

> [!NOTE]
> `provideHttpClient()` es el reemplazo moderno de `HttpClientModule`. Nunca importes `HttpClientModule` en un componente standalone.

### Paso 24: Rutas `src/app/app.routes.ts`

```ts
import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        loadComponent: () => import('./modules/auth/pages/login/login.component').then(m => m.LoginComponent)
      }
    ]
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./modules/dashboard/pages/dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [authGuard]
  },
  {
    path: '',
    redirectTo: '/dashboard',
    pathMatch: 'full'
  },
  {
    path: '**',
    redirectTo: '/dashboard'
  }
];
```

### Paso 25: SSR Server Routes `src/app/app.routes.server.ts`

```ts
import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: '**',
    renderMode: RenderMode.Client,
  },
];
```

> [!IMPORTANT]
> Usamos `RenderMode.Client` porque la app depende de `localStorage` para autenticación. `Prerender` intentaría renderizar en el servidor donde `localStorage` no existe y fallaría.

### Paso 26: Login Component

**`src/app/modules/auth/pages/login/login.component.ts`:**

```ts
import { Component, OnInit, signal, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  loginForm!: FormGroup;
  isLoading = signal(false);
  errorMensagge = signal('');

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
    }

    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  get f() {
    return this.loginForm.controls;
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      return;
    }

    this.isLoading.set(true);
    this.errorMensagge.set('');

    this.authService.login(this.loginForm.value).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (error) => {
        this.isLoading.set(false);
        this.errorMensagge.set(error.message);
      },
    });
  }
}
```

**`src/app/modules/auth/pages/login/login.component.html`:** (el template del login con el diseño split-screen)

> [!TIP]
> El template completo está en el archivo del proyecto. Incluye un panel izquierdo con imagen + quote del SDG 2 y un panel derecho con el formulario de login usando Reactive Forms.

### Paso 27: Dashboard Component

**`src/app/modules/dashboard/pages/dashboard/dashboard.component.ts`:**

```ts
import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  private readonly authService = inject(AuthService);

  /** Señal pública del usuario — se lee en el template con currentUser() */
  readonly currentUser = this.authService.currentUser;

  sidebarOpen = signal(false);

  toggleSidebar(): void {
    this.sidebarOpen.update((v) => !v);
  }

  logout(): void {
    this.authService.logout();
  }
}
```

### Paso 28: Correr el Frontend

```bash
npm start
```

Abre `http://localhost:4200` — verás la pantalla de login.

---

## 5. Conexión de Datos Frontend ↔ Backend

### 5.1 — Diagrama de Conexión

```mermaid
graph TB
    subgraph "🅰️ Frontend (Angular) — Puerto 4200"
        A[LoginComponent] -->|"this.authService.login(credentials)"| B[AuthService]
        B -->|"this.http.post()"| C["HttpClient<br>(provideHttpClient)"]
        C -->|"POST http://localhost:3000/api/auth/login"| D((Internet))
        
        E[DashboardComponent] -->|"this.authService.currentUser()"| B
        B -->|"localStorage.getItem('auth_token')"| F["💾 localStorage"]
    end
    
    subgraph "🟢 Backend (Express) — Puerto 3000"
        D -->|Request| G["app.use(cors())"]
        G --> H["app.use(express.json())"]
        H --> I["Router: /api/auth"]
        I --> J["auth.controllers.js"]
        J -->|"User.findOne()"| K["Mongoose"]
        K -->|"mongoose.connect(MONGO_URI)"| L["🍃 MongoDB Atlas"]
    end
    
    style A fill:#386641,color:#fff
    style E fill:#386641,color:#fff
    style J fill:#F48C06,color:#fff
    style L fill:#4DB33D,color:#fff
```

### 5.2 — ¿Cómo se Conecta el Frontend al Backend?

| Paso | Frontend | Backend |
|---|---|---|
| **1. Login** | `AuthService.login()` hace `POST` a `http://localhost:3000/api/auth/login` | Express recibe el JSON con `express.json()` |
| **2. CORS** | Angular corre en `localhost:4200` | `app.use(cors())` permite peticiones desde cualquier origen |
| **3. Procesamiento** | — | El controlador busca al usuario en MongoDB, compara la contraseña con bcrypt, genera un JWT |
| **4. Respuesta** | Recibe `{ _id, nombre, email, rol, token }` | Envía el JSON con `res.json()` |
| **5. Almacenamiento** | Guarda `token` y `user` en `localStorage` | — |
| **6. Señal** | Actualiza `currentUserSignal` → toda la UI se reactualiza automáticamente | — |
| **7. Navegación** | `router.navigate(['/dashboard'])` | — |

### 5.3 — ¿Dónde se configura la URL del Backend?

En el frontend, la URL del backend está en `auth.service.ts`:

```ts
private readonly API_URL = 'http://localhost:3000/api/auth';
```

> [!TIP]
> Para producción, deberías usar un archivo `environment.ts` o una variable de entorno para cambiar esta URL.

### 5.4 — ¿Cómo se envía el Token en peticiones protegidas?

Las rutas como `/api/huertas` (POST, PUT, DELETE) requieren el middleware `verificarToken`. El frontend debe enviar el token en el header:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Actualmente el servicio tiene `getToken()` disponible. Para hacer peticiones autenticadas a otros endpoints, necesitarías un **interceptor HTTP** que añada automáticamente el header.

---

## 6. JSON de Prueba para cada Ruta

> [!IMPORTANT]
> **Orden de prueba**: Debes seguir este orden porque las entidades tienen dependencias entre sí (una huerta necesita un usuario, un cultivo necesita una huerta, etc.)

### 🔓 Rutas Públicas (No requieren token)

---

#### 6.1 — Registrar Usuario

```
POST http://localhost:3000/api/auth/registro
Content-Type: application/json
```

```json
{
  "nombre": "Carlos",
  "email": "carlos@gmail.com",
  "password": "segura123",
  "rol": "admin"
}
```

**Respuesta esperada (201):**

```json
{
  "ok": true,
  "msg": "Usuario registrado correctamente",
  "_id": "69be08ba87012f949eef7b27",
  "nombre": "Carlos",
  "email": "carlos@gmail.com",
  "rol": "admin",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

> **⚡ Guarda el `token` — lo necesitarás para las rutas protegidas.**

---

#### 6.2 — Registrar un segundo usuario (voluntario)

```
POST http://localhost:3000/api/auth/registro
Content-Type: application/json
```

```json
{
  "nombre": "María López",
  "email": "maria@gmail.com",
  "password": "maria456",
  "rol": "voluntario"
}
```

> **⚡ Guarda el `_id` de María — lo necesitarás para asignar tareas.**

---

#### 6.3 — Login

```
POST http://localhost:3000/api/auth/login
Content-Type: application/json
```

```json
{
  "email": "carlos@gmail.com",
  "password": "segura123"
}
```

**Respuesta esperada (200):**

```json
{
  "ok": true,
  "msg": "Usuario logueado correctamente",
  "_id": "69be08ba87012f949eef7b27",
  "nombre": "Carlos",
  "email": "carlos@gmail.com",
  "rol": "admin",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

---

### 🔒 Rutas Protegidas (Requieren token)

> Para todas las siguientes peticiones, agrega este header:
>
> ```
> Authorization: Bearer TU_TOKEN_AQUI
> ```

---

#### 6.4 — Crear Huerta

```
POST http://localhost:3000/api/huertas
Content-Type: application/json
Authorization: Bearer TU_TOKEN_AQUI
```

```json
{
  "nombre": "Huerta Comunitaria Los Pinos",
  "descripcion": "Un espacio verde para toda la comunidad.",
  "ubicacion": {
    "direccion": "Calle Los Pinos 123",
    "ciudad": "Bogotá",
    "provincia": "Distrito Capital",
    "coordenadas": {
      "latitud": 4.6097,
      "longitud": -74.0817
    }
  }
}
```

> **⚡ Guarda el `_id` de la huerta — lo necesitarás para cultivos, tareas y donaciones.**
> El `Encargado` se asigna automáticamente (el usuario que hace la petición).

---

#### 6.5 — Listar todas las Huertas

```
GET http://localhost:3000/api/huertas
```

> [!NOTE]
> GET en huertas es **público** (no requiere token).

---

#### 6.6 — Obtener Huerta por ID

```
GET http://localhost:3000/api/huertas/ID_DE_LA_HUERTA
```

---

#### 6.7 — Actualizar Huerta

```
PUT http://localhost:3000/api/huertas/ID_DE_LA_HUERTA
Content-Type: application/json
Authorization: Bearer TU_TOKEN_AQUI
```

```json
{
  "nombre": "Huerta Comunitaria Los Pinos - Actualizada",
  "descripcion": "Espacio verde renovado con nuevos cultivos."
}
```

---

#### 6.8 — Crear Cultivo

```
POST http://localhost:3000/api/cultivos
Content-Type: application/json
Authorization: Bearer TU_TOKEN_AQUI
```

```json
{
  "nombre": "Tomates Cherry",
  "tipo": "hortaliza",
  "huerta": "ID_DE_LA_HUERTA",
  "estado": "germinacion",
  "fecha_siembra": "2026-04-01",
  "fecha_cosecha": "2026-07-01",
  "unidad": "kg",
  "cantidad": 50,
  "precio": 1500
}
```

> **⚡ Guarda el `_id` del cultivo — lo necesitarás para las tareas.**

---

#### 6.9 — Listar todos los Cultivos

```
GET http://localhost:3000/api/cultivos
```

---

#### 6.10 — Actualizar Cultivo

```
PUT http://localhost:3000/api/cultivos/ID_DEL_CULTIVO
Content-Type: application/json
Authorization: Bearer TU_TOKEN_AQUI
```

```json
{
  "estado": "crecimiento",
  "cantidad": 75
}
```

---

#### 6.11 — Crear Tarea

```
POST http://localhost:3000/api/tareas
Content-Type: application/json
Authorization: Bearer TU_TOKEN_AQUI
```

```json
{
  "titulo": "Regar Tomates Cherry",
  "descripcion": "Regar los tomates cherry del sector A cada mañana",
  "huerta": "ID_DE_LA_HUERTA",
  "asignadoA": "ID_DEL_VOLUNTARIO_MARIA",
  "cultivo": "ID_DEL_CULTIVO",
  "tipo_tarea": "riego",
  "estado": "pendiente",
  "prioridad": "alta",
  "fecha_inicio": "2026-04-10",
  "fecha_fin": "2026-04-17"
}
```

---

#### 6.12 — Listar todas las Tareas

```
GET http://localhost:3000/api/tareas
```

---

#### 6.13 — Actualizar Tarea (marcar como completada)

```
PUT http://localhost:3000/api/tareas/ID_DE_LA_TAREA
Content-Type: application/json
Authorization: Bearer TU_TOKEN_AQUI
```

```json
{
  "estado": "completada"
}
```

---

#### 6.14 — Crear Donación

```
POST http://localhost:3000/api/donaciones
Content-Type: application/json
Authorization: Bearer TU_TOKEN_AQUI
```

```json
{
  "donante": {
    "nombre": "AgroEmpresa S.A.",
    "tipo": "empresa",
    "contacto": "info@agroempresa.com"
  },
  "huerta": "ID_DE_LA_HUERTA",
  "tipo_donacion": "semillas",
  "descripcion": "100 paquetes de semillas de tomate y lechuga orgánica",
  "cantidad": 100,
  "unidad": "paquetes",
  "valor_estimado": 50000,
  "estado": "pendiente"
}
```

---

#### 6.15 — Listar todas las Donaciones

```
GET http://localhost:3000/api/donaciones
```

---

#### 6.16 — Actualizar Donación (aceptar)

```
PUT http://localhost:3000/api/donaciones/ID_DE_LA_DONACION
Content-Type: application/json
Authorization: Bearer TU_TOKEN_AQUI
```

```json
{
  "estado": "aceptada"
}
```

---

#### 6.17 — Eliminar un recurso (ejemplo: tarea)

```
DELETE http://localhost:3000/api/tareas/ID_DE_LA_TAREA
Authorization: Bearer TU_TOKEN_AQUI
```

**Respuesta esperada:**

```json
{
  "ok": true,
  "msg": "Tarea eliminada con éxito"
}
```

---

### Resumen de todas las Rutas

| Método | Endpoint | Auth | Descripción |
|---|---|---|---|
| `POST` | `/api/auth/registro` | ❌ | Registrar nuevo usuario |
| `POST` | `/api/auth/login` | ❌ | Iniciar sesión |
| `GET` | `/api/huertas` | ❌ | Listar huertas |
| `GET` | `/api/huertas/:id` | ❌ | Huerta por ID |
| `POST` | `/api/huertas` | ✅ | Crear huerta |
| `PUT` | `/api/huertas/:id` | ✅ | Actualizar huerta |
| `DELETE` | `/api/huertas/:id` | ✅ | Eliminar huerta |
| `GET` | `/api/cultivos` | ❌ | Listar cultivos |
| `GET` | `/api/cultivos/:id` | ❌ | Cultivo por ID |
| `POST` | `/api/cultivos` | ✅ | Crear cultivo |
| `PUT` | `/api/cultivos/:id` | ✅ | Actualizar cultivo |
| `DELETE` | `/api/cultivos/:id` | ✅ | Eliminar cultivo |
| `GET` | `/api/tareas` | ❌ | Listar tareas |
| `GET` | `/api/tareas/:id` | ❌ | Tarea por ID |
| `POST` | `/api/tareas` | ✅ | Crear tarea |
| `PUT` | `/api/tareas/:id` | ✅ | Actualizar tarea |
| `DELETE` | `/api/tareas/:id` | ✅ | Eliminar tarea |
| `GET` | `/api/donaciones` | ❌ | Listar donaciones |
| `GET` | `/api/donaciones/:id` | ❌ | Donación por ID |
| `POST` | `/api/donaciones` | ✅ | Crear donación |
| `PUT` | `/api/donaciones/:id` | ✅ | Actualizar donación |
| `DELETE` | `/api/donaciones/:id` | ✅ | Eliminar donación |

---

## 7. Antes y Después de los Cambios

### 7.1 — `app.html` (CRÍTICO)

````carousel
**❌ ANTES:**
```html
<app-login />
```
El componente de login estaba hardcodeado. **El routing no funcionaba** — siempre se mostraba el login sin importar la URL.
<!-- slide -->
**✅ DESPUÉS:**
```html
<router-outlet />
```
Ahora Angular renderiza el componente correcto según la URL (`/auth/login`, `/dashboard`, etc.)
````

---

### 7.2 — `app.ts`

````carousel
**❌ ANTES:**
```ts
import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HttpClientModule } from '@angular/common/http';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HttpClientModule],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('huertas-comunitarias');
}
```
**Problemas:**
- `HttpClientModule` está **deprecado** en Angular 21 standalone
- `title` signal no se usa en ningún template
<!-- slide -->
**✅ DESPUÉS:**
```ts
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}
```
**Mejoras:**
- Removido `HttpClientModule` (ya está en `provideHttpClient()` en `app.config.ts`)
- Removido `signal` y `title` sin uso
````

---

### 7.3 — `auth.service.ts`

````carousel
**❌ ANTES:**
```ts
export class AuthService {
    private currentUserSubject = signal<User | null>(null);
    private currentUser = this.currentUserSubject.asReadonly();
    private isAuthenticated = computed(() => !!this.currentUserSubject());
    // ...
    constructor(private router: Router, private http: HttpClient) {
        this.checkStorageToken();
    }
    // Métodos privados expuestos como funciones:
    getCurrentUser() {
        return this.currentUserSubject();
    }
    is_authenticated(): boolean {
        return !!localStorage.getItem(this.TOKEN_KEY);
    }
}
```
**Problemas:**
- `currentUser` y `isAuthenticated` son **privados** — no se pueden usar en el template
- `getCurrentUser()` devuelve un valor plano, no una señal reactiva
- `is_authenticated()` no es reactivo
- Constructor DI en lugar de `inject()`
<!-- slide -->
**✅ DESPUÉS:**
```ts
export class AuthService {
    private readonly currentUserSignal = signal<User | null>(null);
    
    /** Público y reactivo — usar en templates */
    readonly currentUser = this.currentUserSignal.asReadonly();
    readonly isAuthenticated = computed(() => 
        !!this.currentUserSignal() || this.hasToken()
    );
    
    private readonly http = inject(HttpClient);
    private readonly router = inject(Router);
    // ...
}
```
**Mejoras:**
- `currentUser` es **público readonly** — se pasa directo al template
- `isAuthenticated` es **público** — el guard y el login lo usan como señal
- Patrón `inject()` consistente
- Removidos métodos innecesarios
````

---

### 7.4 — `dashboard.component.ts`

````carousel
**❌ ANTES:**
```ts
export class DashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private router = inject(Router);
  sidebarOpen = signal(false);
  currentUser = computed(() => this.authService.getCurrentUser());

  ngOnInit(): void {
    if (!this.authService.is_authenticated()) {
      this.router.navigate(['/auth/login']);
    }
  }
}
```
**Problemas:**
- `getCurrentUser()` no es una señal → `computed()` la llama pero NO es reactiva
- `currentUser()` en el template intenta llamar al resultado como función → **ERROR TS2349**
- `ngOnInit` con redirect manual — redundante con el guard
<!-- slide -->
**✅ DESPUÉS:**
```ts
export class DashboardComponent {
  private readonly authService = inject(AuthService);
  readonly currentUser = this.authService.currentUser;
  sidebarOpen = signal(false);
  // Sin OnInit — el guard protege esta ruta
}
```
**Mejoras:**
- `currentUser` es la señal directa del servicio
- `currentUser()` en el template invoca correctamente la señal → **0 errores**
- Sin redirect manual (el `authGuard` ya lo hace)
````

---

### 7.5 — `login.component.ts`

````carousel
**❌ ANTES:**
```ts
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.ts.html',    // ← ¡ARCHIVO NO EXISTE!
  styleUrl: './login.ts.scss',       // ← ¡ARCHIVO NO EXISTE!
})
export class LoginTs implements OnInit {
  constructor(private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) { }
}
```
**Problemas:**
- `templateUrl` apunta a `login.ts.html` — ese archivo no existe
- Clase se llama `LoginTs` en vez de `LoginComponent`
- Constructor DI mezclado con `inject()` en otros archivos
<!-- slide -->
**✅ DESPUÉS:**
```ts
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
}
```
**Mejoras:**
- Paths correctos a los archivos reales
- Nombre consistente `LoginComponent`
- Patrón `inject()` uniforme
````

---

### 7.6 — `dashboard.component.html` (template)

````carousel
**❌ ANTES (usaba directivas legacy):**
```html
<div *ngIf="currentUser() as user">
  <p>{{ user.nombre }}</p>
</div>
```
<!-- slide -->
**✅ DESPUÉS (control flow moderno de Angular 21):**
```html
@if (currentUser(); as user) {
  <div>
    <p>{{ user.nombre }}</p>
  </div>
}
```
El nuevo control flow de Angular es más legible y tiene mejor rendimiento.
````

---

### 7.7 — `app.routes.server.ts`

````carousel
**❌ ANTES:**
```ts
export const serverRoutes: ServerRoute[] = [
  { path: '**', renderMode: RenderMode.Prerender }
];
```
**Problema:** `Prerender` intenta renderizar TODAS las rutas en el servidor. Como la app usa `localStorage`, esto falla.
<!-- slide -->
**✅ DESPUÉS:**
```ts
export const serverRoutes: ServerRoute[] = [
  { path: '**', renderMode: RenderMode.Client }
];
```
`Client` le dice al servidor que no pre-renderice — todo se renderiza en el navegador.
````

---

### 7.8 — Directorios eliminados

```diff
 src/app/
   core/
     guards/
-    interceptors/          ← ELIMINADO (vacío)
     models/
     services/
   modules/
     auth/
     dashboard/
-      components/
-        header/            ← ELIMINADO (vacío)
-        sidebar/           ← ELIMINADO (vacío)
-        stats-card/        ← ELIMINADO (vacío)
-  shared/
-    components/            ← ELIMINADO (vacío)
```

Se eliminaron **7 directorios vacíos** que solo agregaban ruido al proyecto.

---

> [!TIP]
> **Para correr el proyecto completo:**
> 1. Terminal 1: `cd Backend-Huerta && npm run dev` (inicia la API en puerto 3000)
> 2. Terminal 2: `cd Frontend-Huertas && npm start` (inicia Angular en puerto 4200)
> 3. Abre `http://localhost:4200` en el navegador
> 4. Registra un usuario con Postman, luego inicia sesión desde el frontend
