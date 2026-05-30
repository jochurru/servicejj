# 🔍 Guía de Resolución de Problemas (Troubleshooting) — Service JJ

Esta guía contiene los errores y advertencias más comunes que pueden ocurrir durante el desarrollo, despliegue o la ejecución diaria de **Service JJ**, detallando sus causas raíces y los pasos exactos para solucionarlos.

---

## 🛠️ Tabla de Errores Comunes y Soluciones Rápidas

| Área / Componente | Error / Síntoma | Causa Raíz | Solución Inmediata |
| :--- | :--- | :--- | :--- |
| **Desarrollo (Navegador)** | `Uncaught (in promise) Error: A listener indicated an asynchronous response by returning true, but the message channel closed...` | Conflicto interno de extensiones de Chrome (comúnmente React DevTools, MetaMask o traductores) al interceptar mensajes asíncronos. | Es un error inofensivo del navegador. Puedes ignorarlo o probar abriendo la consola en modo Incógnito sin extensiones activas. |
| **API / Red** | `Failed to load resource: the server responded with a status of 404 (Not Found)` en endpoints como `/api/pedidos/.../reingresar-garantia` | Orden incorrecto en las rutas de Express. Las rutas con parámetros comodines (ej. `/:id`) interceptan peticiones antes que subrutas específicas si están arriba. | Asegúrate de colocar las rutas estáticas y subrutas específicas (como `/:id/reingresar-garantia`) **antes** de la ruta general comodín `/:id` en `pedidos.routes.js`. |
| **Autenticación** | El administrador inicia sesión pero el Panel Admin muestra un error de permisos o la base de datos devuelve `Permission Denied` | Desajuste en el rol asignado en Firestore o inconsistencia lingüística de atributos (ej. guardar `rol: 'cliente'` pero buscar `role: 'client'`). | Abre tu consola de Firebase Firestore, localiza el documento del usuario en la colección `usuarios` y asegúrate de que el campo `rol` tenga el valor `'admin'`. |
| **Frontend / HMR** | `ReferenceError: motion is not defined` al abrir el modal de cierre. | Falta importar la biblioteca `motion` de `framer-motion` en el archivo, a pesar de estar usando etiquetas `<motion.div>`. | Agrega `import { motion } from 'framer-motion';` en la cabecera de imports del componente (ej. `AdminWizard.jsx`). |
| **Correo / Correo** | Error al enviar emails transaccionales, fallas en la cola de Nodemailer o correos rechazados. | Credenciales SMTP inválidas, expiración de contraseñas de aplicación (App Passwords) o bloqueo de puerto del proveedor (ej. puerto 25 bloqueado). | Cambia a un puerto seguro (ej: `465` para SSL, `587` para TLS), regenera la Contraseña de Aplicación en tu cuenta emisora y actualiza las variables de entorno del backend. |
| **Cloudinary** | Las imágenes de equipos no se suben al registrar la orden o la carga de fotos falla con error 400/403. | Claves de API incorrectas, falta definir el subdirectorio (folder) en Cloudinary o se excedió el límite de almacenamiento gratuito. | Verifica que tus variables `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET` coincidan exactamente con tu panel de Cloudinary. |
| **Base de Datos** | Al buscar un ticket con reingreso (ej. `SJ-4B43-G1`) la consola devuelve error `404 Not Found` en el buscador del taller. | El buscador intenta ubicar un documento con el ID exacto `SJ-4B43-G1`, pero en Firestore el ID único es el del ticket raíz (`SJ-4B43`). | Asegúrate de que la función `normalizeTicket` limpie de forma preventiva el sufijo del contador de garantía (`-G\d+`) antes de realizar la consulta en la base de datos. |

---

## 🛑 Diagnósticos Detallados y Procedimientos

### 1. Error de Conexión de Red o Servidor Offline (Vite HMR)
**Mensaje en Consola:**
```
@firebase/firestore: Firestore: Could not reach Cloud Firestore backend. Connection failed 1 times.
```
*   **Causa:** Tu máquina de desarrollo ha perdido conexión a Internet o los puertos de salida hacia los servidores de Firebase están restringidos por un Firewall corporativo.
*   **Diagnóstico:** Ejecuta un `ping google.com`. Si hay respuesta, el problema es puramente del SDK de Firebase intentando alcanzar los servidores gRPC/WebSockets.
*   **Procedimiento de solución:**
    1. Reinicia tu adaptador de red.
    2. Detén los servidores locales (`Ctrl + C` en ambas terminales).
    3. Inicia primero el backend: `npm run dev` en `servicejj-backend`.
    4. Inicia el frontend: `npm run dev` en `servicejj-frontend`.
    5. Recarga la pestaña del navegador limpiando la caché (`Ctrl + F5`).

### 2. Error de Cargas de Archivos en Cloudinary (Tamaño Excedido)
*   **Causa:** Los técnicos están intentando subir fotografías de alta resolución directamente tomadas con dispositivos móviles modernos que superan el límite máximo configurado en Express o Cloudinary (ej: fotos de más de 10MB cada una).
*   **Solución administrativa:**
    *   Configura una compresión previa en el frontend antes de despachar el formulario.
    *   En `servicejj-backend/src/middleware/upload.middleware.js`, revisa el parámetro `limits: { fileSize: ... }` para adecuar el tamaño límite aceptado (se recomienda máximo 5MB por archivo).

### 3. Las Reglas de Seguridad de Firestore bloquean las lecturas
**Mensaje de error:**
```
FirebaseError: [code=permission-denied]: Missing or insufficient permissions.
```
*   **Diagnóstico:** Revisa el archivo [firestore.rules](file:///c:/Users/Jonatan%20Churruarin/Desktop/serviceJJ/firestore.rules). Si tienes activada la validación de administradores, Firestore exige comprobar que el usuario autenticado posea el rol de administrador en su documento correspondiente de la colección `usuarios`:
    ```javascript
    match /pedidos/{pedidoId} {
      allow read, write: if request.auth != null && 
        get(/databases/$(database)/documents/usuarios/$(request.auth.uid)).data.rol == 'admin';
    }
    ```
*   **Solución:** Si un nuevo técnico no puede acceder, ingresa a la consola web de Firebase, navega a Firestore Database, ve a la colección `usuarios`, localiza el UID del técnico y valida que exista el campo `rol` establecido como `admin` de forma exacta.
