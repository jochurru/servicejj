const { normalizeTicket } = require('../domain/id-generator');
const { NotFoundError, ValidationError } = require('../domain/errors');
const { buildPedidoPayload } = require('../domain/pedido.entity');
const { buildSeguimientoPayload } = require('../domain/seguimiento.entity');
const pedidosRepository = require('../repositories/pedidos.repository');
const seguimientoRepository = require('../repositories/seguimiento.repository');
const { createBatch, commitBatch } = require('../repositories/batch.helper');
const qrService = require('./qr.service');
const mailerService = require('./mailer.service');

async function ensureQrUrl(pedido) {
    if (!pedido || pedido.qrUrl) {
        return pedido;
    }

    const ticket = normalizeTicket(pedido.idCorto || pedido.id);
    const { qrUrl, qrContenido } = await qrService.generateAndUpload(ticket);

    await pedidosRepository.updateQrUrl(pedido.id, qrUrl, qrContenido);
    await seguimientoRepository.updateQrUrl(pedido.id, qrUrl, qrContenido).catch(() => {});

    return { ...pedido, qrUrl, qrContenido, idCorto: ticket };
}

async function listAll() {
    const pedidos = await pedidosRepository.findAllOrdered();
    const result = [];
    const batchSize = 2;
    for (let i = 0; i < pedidos.length; i += batchSize) {
        const slice = pedidos.slice(i, i + batchSize);
        const done = await Promise.all(slice.map((p) => ensureQrUrl(p)));
        result.push(...done);
    }
    return result;
}

async function findByTicket(idCorto) {
    const ticket = normalizeTicket(idCorto);
    const pedido = await pedidosRepository.findByIdCorto(ticket);

    if (!pedido) {
        throw new NotFoundError('Pedido no encontrado');
    }

    return ensureQrUrl(pedido);
}

/**
 * Persiste pedido + seguimiento en Firestore. Llamar solo después de que el QR esté en Cloudinary.
 */
async function persistNewPedido({
    pedidoId,
    idCorto,
    dto,
    fotosUrls,
    fechaCreacion,
    qrUrl,
    qrContenido,
}) {
    const pedido = buildPedidoPayload({
        pedidoId,
        idCorto,
        dto,
        fotosUrls,
        fechaCreacion,
        qrUrl,
        qrContenido,
    });
    const seguimiento = buildSeguimientoPayload({
        idCorto,
        dto,
        fecha: fechaCreacion,
        qrUrl,
        qrContenido,
    });

    const batch = createBatch();
    pedidosRepository.setInBatch(batch, pedidoId, pedido);
    seguimientoRepository.setInBatch(batch, pedidoId, seguimiento);
    await commitBatch(batch);

    // Disparar alerta de correo al taller si el pedido proviene de Técnico Online (público)
    if (dto.origen === 'online') {
        mailerService.sendNuevaReparacionTallerEmail({
            nombre: dto.nombre,
            telefono: dto.telefono,
            email: dto.email || 'No provisto',
            equipo: dto.equipo,
            modelo: dto.modelo || 'No provisto',
            falla: dto.falla,
            idCorto
        }).catch(err => console.error('Error enviando notificación de nuevo pedido web al taller:', err.message));
    }

    return {
        id: pedidoId,
        idCorto,
        qrUrl,
        qrContenido,
        mensaje: 'Pedido registrado y sincronizado con éxito.',
    };
}

async function update(id, dto) {
    const originalPedido = await pedidosRepository.findById(id);
    if (!originalPedido) {
        throw new NotFoundError('Pedido no encontrado');
    }

    const batch = createBatch();
    let hasWrites = false;

    // Check transition from 'pendiente' to 'ingresado'
    const isUpgrading = originalPedido.estado === 'pendiente' && dto.estado === 'ingresado';

    const extraFields = {};
    if (dto.estado === 'listo' && originalPedido.estado !== 'listo') {
        extraFields.fechaListo = new Date();
    }

    if (dto.rest) {
        for (const [key, val] of Object.entries(dto.rest)) {
            if (val !== undefined && val !== null) {
                extraFields[key] = val;
            }
        }
    }

    if (isUpgrading) {
        const nextNum = await pedidosRepository.reservarSiguienteNumero();
        const nextNumStr = String(nextNum);
        const { qrUrl, qrContenido } = await qrService.generateAndUpload(nextNumStr);

        extraFields.idCorto = nextNumStr;
        extraFields.idTemporal = originalPedido.idCorto;
        extraFields.qrUrl = qrUrl;
        extraFields.qrContenido = qrContenido;
    }

    const hasExtras = Object.keys(extraFields).length > 0;

    if (dto.nuevaNota) {
        const updatePayload = {
            ...pedidosRepository.buildUpdateWithNota(dto.nuevaNota, dto.estado),
            ...extraFields
        };
        pedidosRepository.updateInBatch(
            batch,
            id,
            updatePayload
        );
        hasWrites = true;
    } else if (dto.estado || hasExtras || isUpgrading) {
        const updatePayload = {
            ...(dto.estado ? { estado: dto.estado } : {}),
            ...extraFields
        };
        pedidosRepository.updateInBatch(batch, id, updatePayload);
        hasWrites = true;
    }

    const actualizado = new Date();
    if (isUpgrading) {
        const admin = require('firebase-admin');
        const { buildNotaTecnico } = require('../domain/pedido.entity');

        const seguimientoPayload = {
            estado: dto.estado,
            actualizado,
            idCorto: extraFields.idCorto,
            idTemporal: extraFields.idTemporal,
            qrUrl: extraFields.qrUrl,
            qrContenido: extraFields.qrContenido
        };

        if (dto.nuevaNota) {
            seguimientoPayload.notasTecnico = admin.firestore.FieldValue.arrayUnion(
                buildNotaTecnico(dto.nuevaNota, dto.estado)
            );
        }

        seguimientoRepository.updateInBatch(batch, id, seguimientoPayload);
        hasWrites = true;
    } else {
        if (dto.nuevaNota) {
            seguimientoRepository.updateWithNotaInBatch(
                batch,
                id,
                dto.nuevaNota,
                dto.estado,
                actualizado
            );
            hasWrites = true;
        } else if (dto.estado) {
            seguimientoRepository.updateEstadoInBatch(batch, id, dto.estado, actualizado);
            hasWrites = true;
        }
    }

    if (!hasWrites) {
        throw new ValidationError('No hay cambios para guardar.');
    }

    await commitBatch(batch);

    // Disparar las alertas de correo al cliente en segundo plano
    if (originalPedido && originalPedido.email && originalPedido.email.toLowerCase() !== 'no provisto') {
        const ticket = extraFields.idCorto || originalPedido.idCorto || id;
        const cambioEstado = dto.estado && dto.estado !== originalPedido.estado;
        const tieneNota = !!dto.nuevaNota;

        if (cambioEstado && tieneNota) {
            // 1. Cambia de estado Y tiene nota -> Enviar Estado con Detalle de Técnico incluido
            mailerService.sendEstadoUpdateEmail({
                to: originalPedido.email,
                nombre: originalPedido.nombre,
                equipo: originalPedido.equipo,
                idCorto: ticket,
                nuevoEstado: dto.estado,
                nota: dto.nuevaNota
            }).catch(err => console.error('Error enviando correo de cambio de estado y nota:', err.message));
        } else if (cambioEstado) {
            // 2. Solo cambia de estado
            mailerService.sendEstadoUpdateEmail({
                to: originalPedido.email,
                nombre: originalPedido.nombre,
                equipo: originalPedido.equipo,
                idCorto: ticket,
                nuevoEstado: dto.estado,
                nota: null
            }).catch(err => console.error('Error enviando correo de cambio de estado:', err.message));
        } else if (tieneNota) {
            // 3. Solo tiene nota
            mailerService.sendNuevaNotaEmail({
                to: originalPedido.email,
                nombre: originalPedido.nombre,
                equipo: originalPedido.equipo,
                idCorto: ticket,
                nota: dto.nuevaNota
            }).catch(err => console.error('Error enviando correo de nuevo mensaje técnico:', err.message));
        }
    }

    return { mensaje: 'Pedido y seguimiento actualizados.' };
}

async function remove(id) {
    const batch = createBatch();
    const noteText = "Solicitud cancelada/desestimada por el administrador.";
    const estado = 'cancelado';
    const actualizado = new Date();

    pedidosRepository.updateInBatch(
        batch,
        id,
        pedidosRepository.buildUpdateWithNota(noteText, estado)
    );

    seguimientoRepository.updateWithNotaInBatch(
        batch,
        id,
        noteText,
        estado,
        actualizado
    );

    await commitBatch(batch);

    // Disparar alerta automática de correo al desestimar/archivar
    const originalPedido = await pedidosRepository.findById(id);
    if (originalPedido && originalPedido.email && originalPedido.email.toLowerCase() !== 'no provisto') {
        const ticket = originalPedido.idCorto || id;
        mailerService.sendEstadoUpdateEmail({
            to: originalPedido.email,
            nombre: originalPedido.nombre,
            equipo: originalPedido.equipo,
            idCorto: ticket,
            nuevoEstado: estado,
            nota: noteText
        }).catch(err => console.error('Error enviando correo de archivado/cierre:', err.message));
    }

    return { mensaje: 'Pedido cancelado y archivado para análisis de BigQuery.' };
}

async function reclamar(dto) {
    const docs = await pedidosRepository.findByEmail(dto.email);

    if (docs.length === 0) {
        return { success: false, mensaje: 'No hay pedidos con ese mail.' };
    }

    const count = await pedidosRepository.linkClienteIdToDocs(docs, dto.clienteId);

    return {
        success: true,
        message: `Se vincularon ${count} pedidos.`,
    };
}

async function reclamarManual(dto) {
    const ticket = normalizeTicket(dto.idCorto);
    const pedido = await pedidosRepository.findByIdCorto(ticket);

    if (!pedido) {
        throw new NotFoundError('Pedido no encontrado. Verifique el código del ticket.');
    }

    // Normalizamos el verificador de entrada y el del pedido para comparar teléfonos/emails sin fricciones
    const inputLimpio = dto.verificador.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    
    const emailPedido = (pedido.email || '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    const telPedido = (pedido.telefono || '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();

    const coincideEmail = emailPedido && inputLimpio === emailPedido;
    const coincideTel = telPedido && inputLimpio === telPedido;

    if (!coincideEmail && !coincideTel) {
        throw new ValidationError('El correo o teléfono no coinciden con los registrados en este ticket.');
    }

    const batch = createBatch();
    pedidosRepository.updateInBatch(batch, pedido.id, { clienteId: dto.clienteId });
    await commitBatch(batch);

    return {
        success: true,
        mensaje: '¡Excelente! El pedido ha sido vinculado a tu cuenta con éxito.',
    };
}

async function cerrarOperacion(id, dto) {
    const admin = require('firebase-admin');
    const { buildNotaTecnico } = require('../domain/pedido.entity');

    const pedido = await pedidosRepository.findById(id);
    if (!pedido) {
        throw new NotFoundError('Pedido no encontrado');
    }

    const fechaEntrega = new Date();
    
    let garantiaActiva;
    let garantiaDias;
    let garantiaVence;

    if (dto.modoGarantia === 'mantener') {
        // Keep existing warranty info
        garantiaVence = pedido.garantiaVence 
            ? (pedido.garantiaVence.toDate ? pedido.garantiaVence.toDate() : new Date(pedido.garantiaVence)) 
            : new Date();
        garantiaDias = pedido.garantiaDias || 0;
        garantiaActiva = pedido.garantiaActiva !== undefined ? pedido.garantiaActiva : true;
    } else {
        // Reset or new warranty period
        garantiaActiva = dto.garantiaActiva;
        garantiaDias = dto.garantiaActiva ? dto.garantiaDias : 0;
        garantiaVence = dto.garantiaActiva
            ? new Date(fechaEntrega.getTime() + dto.garantiaDias * 24 * 60 * 60 * 1000)
            : null;
    }

    const updatePayload = {
        estado: 'entregado',
        importeCobrado: dto.importeCobrado,
        garantiaActiva,
        garantiaDias,
        garantiaVence,
        fechaEntrega,
        trabajoRealizado: dto.trabajoRealizado || '',
        reingresoGarantia: false // Reset flag on redelivery
    };

    const esReingreso = pedido.reingresoGarantia === true;
    const formattedVenceStr = garantiaVence ? garantiaVence.toLocaleDateString('es-AR') : '—';
    
    let notaTexto = `Trabajo realizado: ${dto.trabajoRealizado || 'No especificado'}. `;
    if (dto.modoGarantia === 'mantener') {
        notaTexto += `Operación cerrada. Equipo entregado de reingreso por garantía. Se MANTIENE la garantía original que vence el ${formattedVenceStr}.`;
        if (!esReingreso) {
            notaTexto += ` Importe cobrado: $${dto.importeCobrado}.`;
        }
    } else {
        const leyendaVence = esReingreso
            ? `(REINICIADA, vence el ${formattedVenceStr})`
            : `(vence el ${formattedVenceStr})`;
            
        notaTexto += `Operación cerrada. Equipo entregado al cliente con ${garantiaActiva ? garantiaDias + ' días de garantía ' + leyendaVence + '.' : 'sin garantía.'}`;
        if (!esReingreso) {
            notaTexto += ` Importe cobrado: $${dto.importeCobrado}.`;
        }
    }
    const nota = buildNotaTecnico(notaTexto, 'entregado');

    const batch = createBatch();
    
    // Actualizar Pedido
    pedidosRepository.updateInBatch(batch, id, {
        ...updatePayload,
        notasTecnico: admin.firestore.FieldValue.arrayUnion(nota)
    });

    // Actualizar Seguimiento Público
    seguimientoRepository.updateWithNotaInBatch(batch, id, notaTexto, 'entregado', fechaEntrega);

    await commitBatch(batch);

    // Archivar en colección de Big Data histórica
    const pedidoCompletoActualizado = {
        ...pedido,
        ...updatePayload,
        notasTecnico: [...(pedido.notasTecnico || []), nota]
    };
    await pedidosRepository.saveToBigDataCollection(id, pedidoCompletoActualizado);

    // Disparar correo de cierre y garantía al cliente
    if (pedido.email && pedido.email.toLowerCase() !== 'no provisto') {
        mailerService.sendEstadoUpdateEmail({
            to: pedido.email,
            nombre: pedido.nombre,
            equipo: pedido.equipo,
            idCorto: pedido.idCorto || id,
            nuevoEstado: 'entregado',
            nota: notaTexto
        }).catch(err => console.error('Error enviando correo de cierre de operación:', err.message));
    }

    return { mensaje: 'Operación cerrada y registrada con éxito.' };
}

async function reingresarGarantia(id, dto) {
    const admin = require('firebase-admin');
    const { buildNotaTecnico } = require('../domain/pedido.entity');

    const pedido = await pedidosRepository.findById(id);
    if (!pedido) {
        throw new NotFoundError('Pedido no encontrado');
    }

    const fechaReingreso = new Date();
    const nuevoContador = (pedido.reingresoContador || 0) + 1;
    
    const updatePayload = {
        estado: 'en reparación',
        reingresoGarantia: true,
        fechaReingreso,
        reingresoContador: nuevoContador,
        falla: dto.nota || pedido.falla
    };

    if (dto.accesorios !== undefined) {
        updatePayload.accesorios = dto.accesorios;
    }

    const notaTexto = `Equipo reingresado bajo cobertura de garantía (Reingreso #${nuevoContador}). Falla declarada: "${dto.nota}". Accesorios al reingresar: "${dto.accesorios || pedido.accesorios || 'NINGUNO'}".`;
    const nota = buildNotaTecnico(notaTexto, 'en reparación');

    const batch = createBatch();
    
    // Update Pedido
    pedidosRepository.updateInBatch(batch, id, {
        ...updatePayload,
        notasTecnico: admin.firestore.FieldValue.arrayUnion(nota)
    });

    // Update Seguimiento
    seguimientoRepository.updateWithNotaInBatch(batch, id, notaTexto, 'en reparación', fechaReingreso);

    await commitBatch(batch);

    // Disparar correo de reingreso al cliente
    if (pedido.email && pedido.email.toLowerCase() !== 'no provisto') {
        const ticketFormatted = `${pedido.idCorto || id}-G${nuevoContador}`;
        mailerService.sendEstadoUpdateEmail({
            to: pedido.email,
            nombre: pedido.nombre,
            equipo: pedido.equipo,
            idCorto: ticketFormatted,
            nuevoEstado: 'en reparación',
            nota: notaTexto
        }).catch(err => console.error('Error enviando correo de reingreso por garantía:', err.message));
    }

    return { mensaje: 'Equipo reingresado por garantía con éxito.' };
}

async function ejecutarLimpiezaGarantiasExpiradas() {
    const storage = require('../storage');
    const expirados = await pedidosRepository.findExpiredWarranties();
    if (expirados.length === 0) {
        return { success: true, count: 0, mensaje: 'No hay garantías vencidas para limpiar.' };
    }

    let purgadosCount = 0;

    for (const p of expirados) {
        try {
            // 1. Asegurar Big Data (archivar por seguridad si por alguna razón no se archivó al cerrar)
            await pedidosRepository.saveToBigDataCollection(p.id, p);

            // 1.5 Disparar correo de aviso de expiración de garantía al cliente
            if (p.email && p.email.toLowerCase() !== 'no provisto') {
                await mailerService.sendGarantiaExpiradaEmail({
                    to: p.email,
                    nombre: p.nombre,
                    equipo: p.equipo,
                    idCorto: p.idCorto || p.id
                }).catch(err => console.error(`[Cron Cleanup] Error enviando correo de expiración a ${p.email}:`, err.message));
            }

            // 2. Destruir imágenes en Cloudinary
            const imagesToDestroy = [];
            
            // Fotos del equipo
            if (Array.isArray(p.fotos) && p.fotos.length > 0) {
                imagesToDestroy.push(...p.fotos);
            }
            
            // Código QR del ticket
            if (p.qrUrl) {
                imagesToDestroy.push(p.qrUrl);
            }

            // Destruir todas las imágenes detectadas
            for (const imageUrl of imagesToDestroy) {
                await storage.destroyBySecureUrl(imageUrl);
            }

            // 3. Purga física en base de datos activa
            const batch = createBatch();
            pedidosRepository.deleteInBatch(batch, p.id);
            seguimientoRepository.deleteInBatch(batch, p.id);
            await commitBatch(batch);

            console.log(`[Cron Cleanup] Purga exitosa del pedido vencido: ${p.idCorto || p.id} y sus imágenes.`);
            purgadosCount++;
        } catch (err) {
            console.error(`[Cron Cleanup] Error purgando pedido vencido ${p.idCorto || p.id}:`, err.message);
        }
    }

    return {
        success: true,
        count: purgadosCount,
        mensaje: `Limpieza finalizada. Se purgaron ${purgadosCount} reparaciones con garantías expiradas y sus archivos adjuntos de Cloudinary.`
    };
}

async function reservarSiguienteNumero() {
    return pedidosRepository.reservarSiguienteNumero();
}

async function cancelar(id, dto) {
    const admin = require('firebase-admin');
    const { buildNotaTecnico } = require('../domain/pedido.entity');

    const pedido = await pedidosRepository.findById(id);
    if (!pedido) {
        throw new NotFoundError('Pedido no encontrado');
    }

    const fechaCancelacion = new Date();
    const updatePayload = {
        estado: 'cancelado',
        motivoCancelacion: dto.motivoCancelacion,
        motivoCancelacionDetalle: dto.motivoCancelacionDetalle || '',
        fechaCancelacion
    };

    let notaTexto = `Pedido cancelado por el taller. Motivo: "${dto.motivoCancelacion}".`;
    if (dto.motivoCancelacionDetalle) {
        notaTexto += ` Detalle: "${dto.motivoCancelacionDetalle}".`;
    }
    const nota = buildNotaTecnico(notaTexto, 'cancelado');

    const batch = createBatch();
    
    // Actualizar Pedido
    pedidosRepository.updateInBatch(batch, id, {
        ...updatePayload,
        notasTecnico: admin.firestore.FieldValue.arrayUnion(nota)
    });

    // Actualizar Seguimiento Público
    seguimientoRepository.updateWithNotaInBatch(batch, id, notaTexto, 'cancelado', fechaCancelacion);

    await commitBatch(batch);

    // Archivar en colección de Big Data histórica
    const pedidoCompletoActualizado = {
        ...pedido,
        ...updatePayload,
        notasTecnico: [...(pedido.notasTecnico || []), nota]
    };
    await pedidosRepository.saveToBigDataCollection(id, pedidoCompletoActualizado);

    // Disparar correo de aviso de cancelación al cliente si tiene email
    if (pedido.email && pedido.email.toLowerCase() !== 'no provisto') {
        mailerService.sendEstadoUpdateEmail({
            to: pedido.email,
            nombre: pedido.nombre,
            equipo: pedido.equipo,
            idCorto: pedido.idCorto || id,
            nuevoEstado: 'cancelado',
            nota: notaTexto
        }).catch(err => console.error('Error enviando correo de cancelación de pedido:', err.message));
    }

    return { mensaje: 'Pedido cancelado y registrado en el historial de Big Data con éxito.' };
}

module.exports = {
    listAll,
    findByTicket,
    persistNewPedido,
    update,
    remove,
    reclamar,
    reclamarManual,
    ensureQrUrl,
    cerrarOperacion,
    reingresarGarantia,
    ejecutarLimpiezaGarantiasExpiradas,
    reservarSiguienteNumero,
    cancelar,
};

