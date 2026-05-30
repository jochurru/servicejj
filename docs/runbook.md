# 📓 Runbook del Operador (Manual de Mantenimiento) — Service JJ

Este documento describe los procedimientos operativos estándar para la administración, monitoreo, mantenimiento periódico y gestión de infraestructura de **Service JJ**.

---

## ⚡ Operaciones Diarias y Levantamiento del Sistema

### 1. Iniciar Entornos de Desarrollo
Para arrancar el sistema en tu máquina local de desarrollo, abre dos pestañas de terminal y ejecuta:

*   **Pestaña 1 (Servidor de API Backend):**
    ```bash
    cd servicejj-backend
    npm run dev
    ```
*   **Pestaña 2 (Cliente Web Frontend):**
    ```bash
    cd servicejj-frontend
    npm run dev
    ```

### 2. Verificar Estado de los Servicios
*   Acceso al Panel Administrativo del Taller: `http://localhost:5173/admin`
*   Acceso a los endpoints de la API: `http://localhost:8080/api/pedidos`
*   Consola de Cloudinary para activos multimedia: [https://cloudinary.com/console](https://cloudinary.com/console)
*   Consola de Google Firebase para base de datos y autenticación: [https://console.firebase.google.com/](https://console.firebase.google.com/)

---

## 🧹 Rutina de Mantenimiento y Purga de Garantías (Cron Job)

El sistema cuenta con un proceso de mantenimiento programado para limpiar datos antiguos, purgar imágenes de Cloudinary y enviar notificaciones de finalización de cobertura al cliente de forma automatizada.

### 1. Comportamiento del Proceso de Purga
1. Localiza reparaciones entregadas con garantía vencida (`garantiaVence < ahora`).
2. Respalda el registro en la colección `pedidos_historicos` de Firestore para auditorías administrativas.
3. Envía automáticamente un elegante correo HTML de aviso de finalización de garantía al email del cliente (`sendGarantiaExpiradaEmail`).
4. Invoca las APIs de Cloudinary para eliminar permanentemente las fotos del equipo y su código QR correspondiente.
5. Remueve los documentos de las colecciones activas `pedidos` y `seguimiento`.

### 2. Disparar el Mantenimiento de Forma Manual
Si deseas forzar este proceso de limpieza de forma manual sin esperar al cron automático:

*   **Opción A: Desde la Interfaz Web (Recomendado)**
    1. Ve al Panel de Administración principal: `http://localhost:5173/admin`.
    2. Haz clic en el botón negro de **🛠️ Mantenimiento** ubicado en la esquina superior derecha (al lado del botón Actualizar).
    3. El sistema procesará la purga y te mostrará una alerta de éxito detallando cuántos registros fueron depurados del taller.

*   **Opción B: Vía terminal con cURL**
    Si necesitas ejecutar la rutina de forma remota o automatizarla en tu servidor VPS, puedes hacer una llamada HTTP segura:
    ```bash
    curl -X POST http://localhost:8080/api/pedidos/cron/cleanup-expired \
      -H "Authorization: Bearer <ADMIN_ID_TOKEN>"
    ```

---

## 👥 Gestión de Roles y Permisos de Usuarios

Cuando un técnico nuevo inicia sesión por primera vez a través de Google o Microsoft, el sistema crea automáticamente su ficha de perfil con el rol restrictivo por defecto de `'cliente'`. Para elevar sus privilegios a administrador:

### Procedimiento de Elevación Administrativa:
1. Accede a tu [Consola de Google Firebase](https://console.firebase.google.com/).
2. Selecciona tu proyecto e ingresa al menú **Firestore Database** en la barra lateral izquierda.
3. Localiza la colección **`usuarios`**.
4. Busca el documento correspondiente al correo del nuevo técnico (el ID del documento es el ID de usuario de Firebase).
5. Edita el atributo **`rol`** (o añade el campo tipo String si no existe) y asígnale el valor **`admin`** de manera exacta:
   *   `rol: "admin"`
   *   `role: "admin"` (para compatibilidad de traducciones)
6. Guarda los cambios. El técnico deberá cerrar sesión y volver a ingresar en el portal web para que sus privilegios administrativos se sincronicen en el frontend.

---

## 📈 Monitoreo de Almacenamiento y Límites de Cuotas

### 1. Almacenamiento en la Nube (Cloudinary)
Las imágenes de equipos y códigos QR se suben de forma segura a Cloudinary. Para evitar cargos adicionales o bloqueos del servicio por exceder la cuota gratuita:
*   Ingresa periódicamente a tu consola de Cloudinary y comprueba los medidores de **Storage** y **Bandwidth**.
*   *Recomendación:* Mantén activa la rutina de limpieza cron automática. Esta purga imágenes asociadas a reparaciones con garantías ya vencidas, manteniendo tu cuota de almacenamiento en Cloudinary siempre optimizada a costo cero.

### 2. Consultas y Escrituras de Base de Datos (Firestore)
*   Firestore cobra por volumen de lectura/escritura diaria. Para evitar picos innecesarios, el frontend utiliza estados locales persistentes y el buscador de taller solo realiza búsquedas indexadas y limitadas por el identificador corto (`idCorto`).
*   No dejes pestañas del navegador en bucle de refresco continuo si estás inspeccionando bases de datos de gran escala.
