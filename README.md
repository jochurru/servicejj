# 🛠️ Service JJ — Sistema Integrado de Gestión de Taller y Garantías

¡Bienvenido al repositorio central de **Service JJ**! Este es un ecosistema de software modular diseñado a medida para gestionar de manera integral el ciclo de vida de las reparaciones técnicas, el control administrativo de facturación, la trazabilidad atómica de garantías y la comunicación automatizada con clientes vía correo electrónico y códigos QR.

El proyecto está estructurado como una arquitectura desacoplada moderna compuesta por un cliente web SPA (Single Page Application) y un servidor de API RESTful robusto y seguro.

---

## 📂 Estructura del Espacio de Trabajo

El repositorio está dividido en dos grandes bloques modulares independientes:

```bash
serviceJJ/
├── servicejj-backend/      # API RESTful en Node.js, Express y Firebase Admin SDK
│   ├── src/
│   │   ├── controllers/    # Controladores de solicitudes HTTP
│   │   ├── domain/         # Entidades de dominio, lógica pura y generadores
│   │   ├── dto/            # Objetos de Transferencia de Datos y validadores
│   │   ├── middleware/     # Autenticación, límites de peticiones y subida de archivos
│   │   ├── repositories/   # Abstracción e interacción directa con Firestore
│   │   ├── routes/         # Definición de endpoints HTTP
│   │   └── services/       # Lógica de negocio (Mailer, QR, Gestión de Pedidos)
│   ├── Dockerfile          # Configuración del contenedor de producción
│   └── package.json
│
├── servicejj-frontend/     # Cliente web SPA construido con React, Vite y TailwindCSS
│   ├── src/
│   │   ├── components/     # Componentes visuales organizados por módulos (admin, common, ui)
│   │   ├── context/        # Estado global de autenticación y privilegios
│   │   ├── hooks/          # Hooks personalizados de React (useAuth, useAdmin)
│   │   ├── pages/          # Páginas y vistas principales (AdminWizard, Dashboard, MisPedidos)
│   │   ├── services/       # Cliente HTTP de llamadas a la API
│   │   └── utils/          # Formateadores, normalizadores y lógicas comunes
│   └── package.json
│
├── docs/                   # Documentación técnica avanzada
│   ├── architecture.md     # Detalle profundo del diseño y flujo de datos
│   ├── troubleshooting.md  # Guía de resolución de fallas y errores comunes
│   ├── runbook.md          # Manual de operaciones diarias y mantenimiento cron
│   └── gemini_deployment_guide.md # Instrucciones paso a paso para el despliegue asistido por IA
│
└── firestore.rules         # Reglas de seguridad declarativas de base de datos
```

---

## ⚡ Tecnologías Principales

*   **Frontend SPA:** [React 18](https://react.dev/), [Vite](https://vite.dev/), [TailwindCSS](https://tailwindcss.com/) (diseño premium, animaciones fluidas con Framer Motion, e íconos con Lucide React).
*   **Backend API:** [Node.js](https://nodejs.org/), [Express](https://expressjs.com/), [Firebase Admin SDK](https://firebase.google.com/docs/admin/setup).
*   **Base de Datos y Autenticación:** [Google Cloud Firestore](https://firebase.google.com/docs/firestore) y [Firebase Auth](https://firebase.google.com/docs/auth) (Login con Google y Microsoft).
*   **Almacenamiento Multimedia:** [Cloudinary SDK](https://cloudinary.com/) (subida segura y optimizada de fotografías de equipos y códigos QR).
*   **Notificaciones:** [Nodemailer](https://nodemailer.com/) vía SMTP (plantillas HTML con diseño premium y adaptabilidad móvil).
*   **Contenedores:** [Docker](https://www.docker.com/) (imagen base ultra-liviana `node:20-alpine`).

---

## 🚀 Inicio Rápido (Desarrollo Local)

Sigue estos sencillos pasos para levantar los servidores de desarrollo de manera local:

### 1. Clonar el repositorio y configurar variables de entorno
Asegúrate de configurar los archivos `.env` tanto en el frontend como en el backend guiándote por los archivos `.env.example` o la documentación de la guía de despliegue.

### 2. Iniciar el Servidor Backend
```bash
cd servicejj-backend
npm install
npm run dev
```
El backend iniciará en: `http://localhost:8080`

### 3. Iniciar el Cliente Frontend
```bash
cd ../servicejj-frontend
npm install
npm run dev
```
El frontend iniciará en: `http://localhost:5173`

---

## 🛡️ Características Destacadas

*   **Trazabilidad QR de Equipos:** Al ingresar una reparación, se genera automáticamente un código QR único enlazado a la ficha de seguimiento del cliente.
*   **Control Descendente de Garantías:** El Panel Admin calcula en tiempo real y muestra exactamente cuántos días de cobertura le quedan al cliente (ej. *Quedan 54 días* / *Expiró*).
*   **Garantías de Reingreso Secuenciales (`G1`, `G2`...):** Si un cliente reingresa un equipo por garantía, el sistema autoincrementa atómicamente el sufijo identificador (ej. `SJ-4B43-G1`), bloquea el importe a $0 y permite al técnico editar fallas o accesorios sin perder el historial anterior.
*   **Correos Transaccionales Premium:** Notificaciones HTML elegantes al cliente cuando cambia el estado de su equipo, cuando el técnico añade notas, y al expirar el tiempo de garantía.
*   **Limpieza Inteligente Automatizada (Cron):** Tareas de mantenimiento para archivar en Big Data histórica, notificar expiraciones y purgar activos multimedia obsoletos para un almacenamiento óptimo.

---

## 📖 Documentación Relacionada
Para comprender a fondo el sistema o realizar cambios avanzados, consulta:
*   [**Arquitectura del Sistema**](file:///c:/Users/Jonatan%20Churruarin/Desktop/serviceJJ/docs/architecture.md)
*   [**Resolución de Problemas (Troubleshooting)**](file:///c:/Users/Jonatan%20Churruarin/Desktop/serviceJJ/docs/troubleshooting.md)
*   [**Runbook del Operador (Manual del Administrador)**](file:///c:/Users/Jonatan%20Churruarin/Desktop/serviceJJ/docs/runbook.md)
*   [**Guía de Despliegue con Gemini**](file:///c:/Users/Jonatan%20Churruarin/Desktop/serviceJJ/docs/gemini_deployment_guide.md)
