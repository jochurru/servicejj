const nodemailer = require('nodemailer');

const DEFAULT_TO = 'servicejjok@gmail.com';

function getMailConfig() {
    // Soporte de credenciales duales (SMTP_USER/PASS o EMAIL_USER/PASSWORD)
    const user = (process.env.SMTP_USER || process.env.EMAIL_USER)?.trim();
    const pass = (process.env.SMTP_PASS || process.env.EMAIL_PASSWORD)?.trim();
    const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
    const port = Number(process.env.SMTP_PORT || 587);
    const secure =
        process.env.SMTP_SECURE === 'true' ||
        String(process.env.SMTP_SECURE || '').toLowerCase() === '1';

    return {
        user,
        pass,
        host,
        port,
        secure,
        to: process.env.CONTACT_TO_EMAIL?.trim() || DEFAULT_TO,
        from: process.env.SMTP_FROM?.trim() || user || DEFAULT_TO,
    };
}

function isConfigured() {
    const { user, pass } = getMailConfig();
    return Boolean(user && pass);
}

function escapeHtml(s) {
    return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/\r?\n/g, '<br/>');
}

/**
 * Crea el transporter reutilizable
 */
function createTransporter(cfg) {
    return nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure,
        auth: { user: cfg.user, pass: cfg.pass },
    });
}

/**
 * Envía correo de consulta desde el formulario de contacto web
 */
async function sendConsultaEmail(payload) {
    const cfg = getMailConfig();
    if (!cfg.user || !cfg.pass) {
        const err = new Error('El servidor no tiene configurado el envío de correo (EMAIL_USER / EMAIL_PASSWORD).');
        err.code = 'MAIL_NOT_CONFIGURED';
        throw err;
    }

    const transporter = createTransporter(cfg);
    const subject = `[Service JJ] Consulta web — ${payload.nombre}`;
    const text = `Nueva consulta desde el sitio web\n\nNombre: ${payload.nombre}\nEmail: ${payload.email}\n\nMensaje:\n${payload.mensaje}`;
    
    const html = `
      <div style="font-family: sans-serif; color: #1f2937; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 16px; padding: 24px;">
        <h2 style="color: #2563eb; border-bottom: 2px solid #f3f4f6; padding-bottom: 12px; margin-top: 0;">Nueva Consulta Web</h2>
        <p><strong>Nombre:</strong> ${escapeHtml(payload.nombre)}</p>
        <p><strong>Email:</strong> <a href="mailto:${payload.email}" style="color: #2563eb;">${escapeHtml(payload.email)}</a></p>
        <p style="margin-bottom: 8px;"><strong>Mensaje:</strong></p>
        <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; padding: 16px; border-radius: 12px; font-style: italic;">
          ${escapeHtml(payload.mensaje)}
        </div>
      </div>
    `;

    await transporter.sendMail({
        from: `"Service JJ Web" <${cfg.from}>`,
        to: cfg.to,
        replyTo: payload.email,
        subject,
        text,
        html,
    });
}

/**
 * Notificación al cliente por cambio de estado en la reparación
 */
async function sendEstadoUpdateEmail({ to, nombre, equipo, idCorto, nuevoEstado, nota }) {
    const cfg = getMailConfig();
    if (!cfg.user || !cfg.pass || !to || to.toLowerCase() === 'no provisto') return;

    const transporter = createTransporter(cfg);
    const subject = `[Service JJ] Actualización de Estado — Orden ${idCorto}`;
    const cleanEstado = String(nuevoEstado || 'Pendiente').toUpperCase();
    
    const text = `Hola ${nombre},\n\nQueremos informarte que tu equipo "${equipo}" bajo la orden de servicio ${idCorto} ha cambiado de estado.\n\nNuevo Estado: ${cleanEstado}${nota ? `\n\nDetalle adicional:\n"${nota}"` : ''}\n\nPodés consultar el estado de tu garantía o reparación en tiempo real ingresando a nuestro portal web.`;

    const html = `
      <div style="font-family: sans-serif; color: #1f2937; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 24px; padding: 32px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="color: #000000; font-size: 24px; font-weight: 900; margin: 0; text-transform: uppercase; letter-spacing: 1px;">SERVICE JJ</h1>
          <p style="color: #6b7280; font-size: 11px; font-weight: 700; text-transform: uppercase; margin-top: 4px; letter-spacing: 2px;">Servicio Técnico Integral</p>
        </div>
        
        <h2 style="color: #2563eb; font-size: 18px; font-weight: 800; text-transform: uppercase; margin-top: 0; text-align: center;">¡Novedades en tu reparación!</h2>
        <p>Hola <strong>${escapeHtml(nombre)}</strong>,</p>
        <p>Te informamos que tu equipo <strong>"${escapeHtml(equipo)}"</strong> (Orden <strong>${idCorto}</strong>) tiene una actualización:</p>
        
        <div style="background-color: #eff6ff; border: 2px solid #2563eb; padding: 20px; border-radius: 16px; text-align: center; margin: 24px 0;">
          <span style="display: block; font-size: 10px; font-weight: 850; text-transform: uppercase; color: #3b82f6; letter-spacing: 1px; margin-bottom: 4px;">Nuevo Estado de Orden</span>
          <span style="font-size: 20px; font-weight: 900; color: #1e3a8a; letter-spacing: 0.5px;">${cleanEstado}</span>
        </div>

        ${nota ? `
        <div style="margin-bottom: 24px;">
          <p style="font-size: 11px; font-weight: 800; color: #9ca3af; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px;">Detalle del Técnico</p>
          <div style="background-color: #f9fafb; border-left: 4px solid #2563eb; padding: 16px; border-radius: 4px 12px 12px 4px; font-style: italic;">
            "${escapeHtml(nota)}"
          </div>
        </div>
        ` : ''}

        <div style="text-align: center; margin-top: 32px;">
          <a href="https://servicejj.com.ar/mis-pedidos" target="_blank" style="background-color: #000000; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 11px; text-transform: uppercase; tracking: 1px; padding: 16px 32px; border-radius: 12px; display: inline-block;">
            Consultar en el Portal Online
          </a>
        </div>
        
        <div style="border-t: 1px solid #e5e7eb; margin-top: 32px; pt-16; text-align: center; font-size: 11px; color: #9ca3af;">
          <p>Av. Ángel Gallardo 1049, CABA · WhatsApp: +54 9 11 5176-5077</p>
          <p style="margin-top: 4px;">Este es un correo automático, por favor no lo respondas de forma directa.</p>
        </div>
      </div>
    `;

    await transporter.sendMail({
        from: `"Service JJ Taller" <${cfg.from}>`,
        to,
        subject,
        text,
        html,
    });
}

/**
 * Notificación al cliente por nuevo mensaje técnico
 */
async function sendNuevaNotaEmail({ to, nombre, equipo, idCorto, nota }) {
    const cfg = getMailConfig();
    if (!cfg.user || !cfg.pass || !to || to.toLowerCase() === 'no provisto') return;

    const transporter = createTransporter(cfg);
    const subject = `[Service JJ] Nuevo Mensaje del Técnico — Orden ${idCorto}`;
    
    const text = `Hola ${nombre},\n\nTu técnico ha dejado una nueva actualización o mensaje sobre tu equipo "${equipo}" (Orden ${idCorto}):\n\n"${nota}"\n\nPodés responder o consultar los detalles en nuestro portal web.`;

    const html = `
      <div style="font-family: sans-serif; color: #1f2937; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 24px; padding: 32px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="color: #000000; font-size: 24px; font-weight: 900; margin: 0; text-transform: uppercase; letter-spacing: 1px;">SERVICE JJ</h1>
          <p style="color: #6b7280; font-size: 11px; font-weight: 700; text-transform: uppercase; margin-top: 4px; letter-spacing: 2px;">Servicio Técnico Integral</p>
        </div>
        
        <h2 style="color: #2563eb; font-size: 18px; font-weight: 800; text-transform: uppercase; margin-top: 0; text-align: center;">¡Nuevo mensaje técnico!</h2>
        <p>Hola <strong>${escapeHtml(nombre)}</strong>,</p>
        <p>El técnico responsable de tu equipo <strong>"${escapeHtml(equipo)}"</strong> (Orden <strong>${idCorto}</strong>) ha agregado un comentario:</p>
        
        <div style="background-color: #f9fafb; border-left: 4px solid #2563eb; padding: 20px; border-radius: 4px 16px 16px 4px; font-style: italic; font-size: 14px; margin: 24px 0; color: #374151; line-height: 1.6;">
          "${escapeHtml(nota)}"
        </div>

        <div style="text-align: center; margin-top: 32px;">
          <a href="https://servicejj.com.ar/mis-pedidos" target="_blank" style="background-color: #000000; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 11px; text-transform: uppercase; tracking: 1px; padding: 16px 32px; border-radius: 12px; display: inline-block;">
            Ver e interactuar en el Portal
          </a>
        </div>
        
        <div style="border-t: 1px solid #e5e7eb; margin-top: 32px; pt-16; text-align: center; font-size: 11px; color: #9ca3af;">
          <p>Av. Ángel Gallardo 1049, CABA · WhatsApp: +54 9 11 5176-5077</p>
        </div>
      </div>
    `;

    await transporter.sendMail({
        from: `"Service JJ Taller" <${cfg.from}>`,
        to,
        subject,
        text,
        html,
    });
}

/**
 * Notificación al taller por nueva solicitud digital creada en Técnico Online
 */
async function sendNuevaReparacionTallerEmail({ nombre, telefono, email, equipo, modelo, falla, idCorto }) {
    const cfg = getMailConfig();
    if (!cfg.user || !cfg.pass) return;

    const transporter = createTransporter(cfg);
    const subject = `[🔔 Nuevo Pedido Web] Ingreso Técnico Online — Ticket ${idCorto}`;
    
    const text = `🔔 Nuevo Pedido Web Ingresado\n\nTicket: ${idCorto}\nCliente: ${nombre}\nWhatsApp: ${telefono}\nEmail: ${email}\n\nEquipo: ${equipo}\nModelo: ${modelo}\n\nFalla:\n"${falla}"\n\nIngresá al panel administrativo para realizar el diagnóstico.`;

    const html = `
      <div style="font-family: sans-serif; color: #1f2937; max-width: 600px; margin: 0 auto; border: 2px solid #000000; border-radius: 24px; padding: 32px; background-color: #ffffff; box-shadow: 4px 4px 0px 0px rgba(0,0,0,1);">
        <div style="text-align: center; margin-bottom: 24px; border-bottom: 2px dashed #e5e7eb; padding-bottom: 16px;">
          <span style="font-size: 24px;">🔔</span>
          <h2 style="color: #d97706; font-size: 18px; font-weight: 900; text-transform: uppercase; margin: 8px 0 0 0; letter-spacing: 1px;">Nuevo Pedido Web</h2>
          <p style="color: #6b7280; font-size: 12px; font-weight: 700; margin: 4px 0 0 0; text-transform: uppercase; letter-spacing: 1.5px;">Técnico Online - Service JJ</p>
        </div>
        
        <p style="font-size: 13px; color: #4b5563; text-align: center; margin-bottom: 24px;">
          Un cliente ha cargado un nuevo presupuesto digital. Los detalles técnicos figuran a continuación:
        </p>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 13px;">
          <tbody>
            <tr style="border-bottom: 1px solid #f3f4f6;">
              <td style="padding: 10px 0; font-weight: 800; color: #9ca3af; text-transform: uppercase; width: 35%;">N° de Ticket:</td>
              <td style="padding: 10px 0; font-weight: 950; color: #000000; font-size: 15px;">${idCorto}</td>
            </tr>
            <tr style="border-bottom: 1px solid #f3f4f6;">
              <td style="padding: 10px 0; font-weight: 800; color: #9ca3af; text-transform: uppercase;">Cliente:</td>
              <td style="padding: 10px 0; font-weight: 700; color: #000000;">${escapeHtml(nombre)}</td>
            </tr>
            <tr style="border-bottom: 1px solid #f3f4f6;">
              <td style="padding: 10px 0; font-weight: 800; color: #9ca3af; text-transform: uppercase;">WhatsApp:</td>
              <td style="padding: 10px 0; font-weight: 700; color: #2563eb;"><a href="https://wa.me/${telefono.replace(/[^0-9]/g, '')}" target="_blank" style="color: #2563eb; text-decoration: none;">${escapeHtml(telefono)} 💬</a></td>
            </tr>
            <tr style="border-bottom: 1px solid #f3f4f6;">
              <td style="padding: 10px 0; font-weight: 800; color: #9ca3af; text-transform: uppercase;">Email:</td>
              <td style="padding: 10px 0; color: #374151;">${escapeHtml(email)}</td>
            </tr>
            <tr style="border-bottom: 1px solid #f3f4f6;">
              <td style="padding: 10px 0; font-weight: 800; color: #9ca3af; text-transform: uppercase;">Aparato / Equipo:</td>
              <td style="padding: 10px 0; font-weight: 700; color: #000000; text-transform: uppercase;">${escapeHtml(equipo)}</td>
            </tr>
            <tr style="border-bottom: 1px solid #f3f4f6;">
              <td style="padding: 10px 0; font-weight: 800; color: #9ca3af; text-transform: uppercase;">Modelo:</td>
              <td style="padding: 10px 0; font-weight: 700; color: #000000; text-transform: uppercase;">${escapeHtml(modelo || 'No provisto')}</td>
            </tr>
          </tbody>
        </table>

        <div style="margin-bottom: 28px;">
          <span style="display: block; font-size: 10px; font-weight: 800; color: #9ca3af; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 6px;">Falla Reportada</span>
          <div style="background-color: #fffbeb; border: 1px dashed #d97706; padding: 16px; border-radius: 12px; font-style: italic; color: #78350f; font-size: 13.5px; line-height: 1.5;">
            "${escapeHtml(falla)}"
          </div>
        </div>

        <div style="text-align: center; margin-top: 10px;">
          <a href="https://servicejj.com.ar/admin" target="_blank" style="background-color: #000000; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 11px; text-transform: uppercase; tracking: 1.5px; padding: 16px 32px; border-radius: 12px; display: inline-block;">
            Ingresar al Panel de Gestión
          </a>
        </div>
      </div>
    `;

    await transporter.sendMail({
        from: `"Service JJ Web Alerts" <${cfg.from}>`,
        to: cfg.to, // Envía al email oficial del taller
        subject,
        text,
        html,
    });
}

async function sendGarantiaExpiradaEmail({ to, nombre, equipo, idCorto }) {
    const cfg = getMailConfig();
    if (!cfg.user || !cfg.pass || !to || to.toLowerCase() === 'no provisto') return;

    const transporter = createTransporter(cfg);
    const subject = `[Service JJ] Tu garantía ha finalizado — Orden ${idCorto}`;
    
    const text = `Hola ${nombre},\n\nTe informamos que el periodo de garantía técnica de tu equipo "${equipo}" (Orden ${idCorto}) ha finalizado.\n\nQueremos agradecerte una vez más por confiar en Service JJ para tus reparaciones. Quedamos a tu entera disposición para cualquier futura consulta o necesidad técnica.\n\n¡Que tengas un excelente día!`;

    const html = `
      <div style="font-family: sans-serif; color: #1f2937; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 24px; padding: 32px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h1 style="color: #000000; font-size: 24px; font-weight: 900; margin: 0; text-transform: uppercase; letter-spacing: 1px;">SERVICE JJ</h1>
          <p style="color: #6b7280; font-size: 11px; font-weight: 700; text-transform: uppercase; margin-top: 4px; letter-spacing: 2px;">Servicio Técnico Integral</p>
        </div>
        
        <h2 style="color: #6b7280; font-size: 18px; font-weight: 800; text-transform: uppercase; margin-top: 0; text-align: center;">Vencimiento de Cobertura</h2>
        <p>Hola <strong>${escapeHtml(nombre)}</strong>,</p>
        <p>Te informamos que el periodo de cobertura de garantía técnica para tu equipo <strong>"${escapeHtml(equipo)}"</strong> (Orden de servicio <strong>${idCorto}</strong>) ha finalizado.</p>
        
        <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; padding: 20px; border-radius: 16px; text-align: center; margin: 24px 0;">
          <span style="display: block; font-size: 10px; font-weight: 800; text-transform: uppercase; color: #ef4444; letter-spacing: 1px; margin-bottom: 4px;">Estado de Garantía</span>
          <span style="font-size: 18px; font-weight: 900; color: #ef4444; letter-spacing: 0.5px;">🔴 COBERTURA FINALIZADA</span>
        </div>

        <p style="line-height: 1.6; color: #4b5563;">
          Queremos aprovechar esta oportunidad para agradecerte nuevamente por haber elegido a <strong>Service JJ</strong>. Para nosotros fue un placer brindarte asistencia técnica.
        </p>
        <p style="line-height: 1.6; color: #4b5563;">
          Recordá que nuestro equipo de profesionales y el canal de WhatsApp siguen a tu completa disposición para responder consultas o recibir nuevos dispositivos que requieran asistencia.
        </p>

        <div style="text-align: center; margin-top: 32px;">
          <a href="https://wa.me/5491151765077" target="_blank" style="background-color: #25d366; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 11px; text-transform: uppercase; tracking: 1px; padding: 16px 32px; border-radius: 12px; display: inline-block;">
            Contactar por WhatsApp
          </a>
        </div>
        
        <div style="border-top: 1px solid #e5e7eb; margin-top: 32px; padding-top: 16px; text-align: center; font-size: 11px; color: #9ca3af;">
          <p>Av. Ángel Gallardo 1049, CABA · WhatsApp: +54 9 11 5176-5077</p>
          <p style="margin-top: 4px;">Este es un correo automático de cierre de servicio.</p>
        </div>
      </div>
    `;

    await transporter.sendMail({
        from: `"Service JJ Soporte" <${cfg.from}>`,
        to,
        subject,
        text,
        html,
    });
}

module.exports = {
    sendConsultaEmail,
    sendEstadoUpdateEmail,
    sendNuevaNotaEmail,
    sendNuevaReparacionTallerEmail,
    sendGarantiaExpiradaEmail,
};
