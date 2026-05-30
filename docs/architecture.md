# 🏛️ Arquitectura del Sistema — Service JJ

Este documento detalla el diseño arquitectónico, el flujo de datos, la estructura de la base de datos y las directrices de seguridad de **Service JJ**. Este sistema está estructurado bajo un enfoque desacoplado y seguro, diseñado para mitigar la fricción operativa y garantizar una escalabilidad óptima.

---

## 🗺️ Diseño Arquitectónico General

Service JJ utiliza una arquitectura de **Cliente-Servidor Desacoplada** con un flujo de datos unidireccional y control centralizado en la API.

```mermaid
graph TD
    %% Frontend Client
    subgraph Frontend SPA [Cliente React / Vite]
        UI[Vista / Componentes React]
        Store[Contexto & Auth Client]
        ApiCli[Llamador API / services/api.js]
    end

    %% Backend Server
    subgraph Backend API [Servidor Express / Node.js]
        Routes[Enrutadores / Routes]
        Middlewares[Middlewares / Auth / Rate Limit]
        Controllers[Controladores / Controllers]
        Services[Servicios de Negocio / Services]
        Repo[Repositorios / Repositories]
    end

    %% Third-party Integrations
    subgraph Cloud [Servicios & Infraestructura Externos]
        Firestore[(Google Cloud Firestore)]
        Auth[Firebase Authentication]
        Cloudinary[Almacenamiento Cloudinary]
        SMTP[Servidor SMTP / Correo]
    end

    %% Connections
    UI --> Store
    UI --> ApiCli
    ApiCli -->|Llamadas HTTP con API Key / Bearer Token| Routes
    Routes --> Middlewares
    Middlewares --> Controllers
    Controllers --> Services
    Services --> Repo
    Services -->|Nodemailer| SMTP
    Services -->|Cloudinary SDK| Cloudinary
    Repo -->|Firebase Admin SDK| Firestore
    Store -->|Client SDK Login| Auth
```

### Decisión de Diseño Clave: Desacoplamiento de Base de Datos
A diferencia de los desarrollos serverless tradicionales donde el frontend interactúa directamente con Firestore usando reglas declarativas complejas, **Service JJ delega la totalidad de la escritura y modificación a la API Backend**. 

El frontend solo utiliza el SDK del cliente Firebase para la autenticación social (Google / Microsoft). Una vez logueado, las peticiones hacia la API son protegidas por middlewares que validan la sesión en el servidor. Esto aporta:
1. **Seguridad Robusta:** No hay vulnerabilidades de "reglas de Firestore permisivas" en el lado del cliente. Las mutaciones están validadas por código imperativo en Node.js (DTOs y validadores estrictos).
2. **Abstracción Total:** Si en el futuro se desea migrar de Firestore a PostgreSQL u otra base de datos, el frontend no sufre ningún cambio, ya que solo consume una API REST común.

---

## 🔄 Flujos de Datos Principales

### 1. Registro de Nueva Orden (Ingreso)
1. El técnico completa el formulario en el panel `/admin/nuevo-pedido`, adjuntando hasta 5 fotografías físicas del equipo.
2. La SPA envía una petición `POST` multipart/form-data a `/api/pedidos`.
3. El middleware `upload` procesa los archivos en memoria y el servicio `storage` los sube a **Cloudinary**, obteniendo URLs seguras.
4. El servicio `qr` genera una imagen QR con la URL de seguimiento público del ticket (ej: `https://tudominio.com/seguimiento/SJ-A1B2`) y la aloja en Cloudinary.
5. El servicio de pedidos construye el payload inicial atómico y persiste el registro en dos colecciones en paralelo: `pedidos` (administración) y `seguimiento` (público).
6. Si el pedido proviene del portal técnico público (`origen: online`), se envía automáticamente un correo formal al taller informando del nuevo equipo presupuestado.

### 2. Cierre y Entrega de Equipo (Egreso)
1. El técnico inicia el cierre desde el wizard o la planilla y determina el importe a cobrar y si aplica garantía.
2. Si es una **garantía de reingreso**, el input de importe se bloquea automáticamente en `$0`, protegiendo el cobro original en la base de datos.
3. El backend calcula la fecha de vencimiento (`fechaEntrega + garantiaDias`).
4. Se registra una transacción atómica actualizando el estado a `entregado`, se anexa una nota técnica formal e intransferible a la bitácora y se copia el pedido completo a la colección histórica `pedidos_historicos` (Big Data / Auditoría).
5. Se envía un correo HTML elegante al cliente confirmando el retiro, detallando los días y la fecha exacta de expiración de su garantía.

### 3. Reingreso por Garantía (Ciclo de Vida)
1. Un cliente regresa por una falla en un equipo que aún tiene cobertura activa.
2. El técnico busca el ticket e inicia el reingreso.
3. El sistema realiza un autoincremento atómico del sufijo identificador (ej: de `SJ-4B43` pasa a `SJ-4B43-G1`, si vuelve a fallar pasa a `SJ-4B43-G2`).
4. El estado del equipo vuelve a `en reparación`, la bandera `reingresoGarantia` se activa, y se guarda la nueva falla reclamada y los accesorios entregados sin alterar el importe cobrado original.
5. Se despacha una alerta por correo confirmando que el taller ha recibido el equipo bajo garantía, garantizando transparencia.

### 4. Mantenimiento y Purga Automatizada (Cron)
1. Un planificador (Cron Job) ejecuta un llamado seguro al endpoint `POST /api/pedidos/cron/cleanup-expired`.
2. El repositorio localiza todos los pedidos entregados cuya fecha de vencimiento de garantía ha expirado (`garantiaVence < ahora`).
3. Para cada registro:
    *   Verifica que esté debidamente respaldado en la base de datos de auditoría (`pedidos_historicos`).
    *   Envía al email del cliente el correo de **Expiración de Garantía** (`sendGarantiaExpiradaEmail`), agradeciendo su confianza y ofreciendo un canal de contacto.
    *   Invoca la API de Cloudinary para **destruir físicamente todas las imágenes** del equipo y su código QR, optimizando costos de almacenamiento de manera definitiva.
    *   Remueve de forma atómica el registro de las colecciones activas `pedidos` y `seguimiento`.

---

## 🗄️ Esquema de Base de Datos (Firestore)

El sistema utiliza tres colecciones principales en **Cloud Firestore**:

```
servicejj-db/
├── pedidos/                # Colección Activa (Documentos en proceso o con garantía activa)
│   ├── [id_pedido] ->
│   │   ├── idCorto: "SJ-A1B2" (String, índice único corto de cara al cliente)
│   │   ├── nombre: "Nombre del Cliente" (String)
│   │   ├── telefono: "+54..." (String)
│   │   ├── email: "cliente@gmail.com" (String)
│   │   ├── equipo: "TELEVISOR - SAMSUNG" (String)
│   │   ├── modelo: "UN40F5000" (String)
│   │   ├── falla: "No enciende..." (String)
│   │   ├── estado: "pendiente" | "en reparación" | "listo" | "entregado" (String)
│   │   ├── importeCobrado: 45000 (Number)
│   │   ├── fotos: ["url_cloudinary1", ...] (Array de Strings)
│   │   ├── qrUrl: "url_cloudinary_qr" (String)
│   │   ├── garantiaActiva: true (Boolean)
│   │   ├── garantiaDias: 60 (Number)
│   │   ├── garantiaVence: Timestamp (Date)
│   │   ├── reingresoGarantia: false (Boolean)
│   │   ├── reingresoContador: 0 (Number)
│   │   ├── fechaCreacion: Timestamp (Date)
│   │   └── notasTecnico: [ (Array de Objetos)
│   │       ├── { fecha: "30/05/2026 12:28 hs", texto: "Reporte inicial...", estado: "pendiente" }
│   │       ]
│
├── seguimiento/            # Colección de Consulta Pública (Espejo optimizado y restringido)
│   ├── [id_pedido] ->
│   │   ├── idCorto: "SJ-A1B2" (String)
│   │   ├── equipo: "TELEVISOR - SAMSUNG" (String)
│   │   ├── estado: "pendiente" (String)
│   │   ├── qrUrl: "url_cloudinary_qr" (String)
│   │   └── historial: [ (Array de Objetos de consulta pública, sin datos privados de contacto)
│   │       ├── { fecha: "30/05/2026 12:28 hs", detalle: "Ingreso al taller..." }
│   │       ]
│
└── pedidos_historicos/     # Repositorio Histórico Administrativo (Big Data - Nunca se purga)
    ├── [id_pedido] ->
    │   └── [Copia espejo íntegra del documento en 'pedidos' al momento de su entrega]
```

---

## 🔒 Modelo de Seguridad y Autorización

1.  **Protección de Rutas (Middleware):**
    *   `validarApiKey`: Valida que las peticiones administrativas contengan una cabecera `x-api-key` correcta, protegiendo peticiones de integración externas.
    *   `verifyAdmin`: Intercepta la cabecera `Authorization` Bearer Token de Firebase. Valida la sesión activa en el servidor a través de `admin.auth().verifyIdToken()`. Únicamente permite continuar si el usuario posee el rol `admin` o privilegios administrativos validados.
2.  **Límites de Peticiones (Rate Limiting):**
    *   Implementado en rutas sensibles de consulta pública (`/api/pedidos/reclamar` y `/reclamar-manual`) para evitar ataques de fuerza bruta al intentar adivinar tickets o teléfonos de clientes.
3.  **Sanitización estricta (DTOs):**
    *   Ninguna petición de red impacta directamente en la base de datos sin pasar antes por validadores de tipo que parsean y limpian datos, protegiendo contra inyección de parámetros.
