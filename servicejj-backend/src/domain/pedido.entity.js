const ESTADOS = ['pendiente', 'ingresado', 'presupuesto aceptado', 'en reparación', 'listo', 'entregado', 'cancelado'];

function buildPedidoPayload({ pedidoId, idCorto, dto, fotosUrls, fechaCreacion, qrUrl, qrContenido }) {
    const tipoEquipoVal = dto.tipoEquipo ? dto.tipoEquipo.trim().toUpperCase() : '';
    const marcaVal = dto.marca ? dto.marca.trim().toUpperCase() : '';
    const modeloVal = dto.modelo ? dto.modelo.trim().toUpperCase() : '';

    return {
        pedidoId,
        idCorto,
        qrUrl: qrUrl || null,
        qrContenido: qrContenido || null,
        nombre: dto.nombre.trim(),
        equipo: (tipoEquipoVal && marcaVal)
            ? `${tipoEquipoVal} - ${marcaVal} (${modeloVal})`
            : (dto.equipo ? dto.equipo.trim().toUpperCase() : 'No provisto'),
        modelo: modeloVal || 'No provisto',
        falla: dto.falla.trim(),
        telefono: dto.telefono.trim(),
        email: dto.email || 'No provisto',
        clienteId: dto.clienteId && dto.clienteId !== 'null' ? dto.clienteId : null,
        fotos: fotosUrls,
        estado: dto.origen === 'admin' ? 'ingresado' : 'pendiente',
        fechaCreacion,
        notasTecnico: [],
        
        // New physical work order fields
        domicilio: dto.domicilio ? dto.domicilio.trim() : 'No provisto',
        telefonoFijo: dto.telefonoFijo ? dto.telefonoFijo.trim() : 'No provisto',
        tipoEquipo: tipoEquipoVal || 'No provisto',
        marca: marcaVal || 'No provisto',
        nroSerie: dto.nroSerie ? dto.nroSerie.trim().toUpperCase() : 'SIN NÚMERO',
        accesorios: dto.accesorios ? dto.accesorios.trim().toUpperCase() : 'NINGUNO',
        tareaRealizar: dto.accion 
            ? (dto.accion === 'Reparar directamente' ? 'Reparar de inmediato' : 'Presupuestar primero')
            : (dto.tareaRealizar ? dto.tareaRealizar.trim() : 'Presupuestar primero'),
        fechaPrometida: dto.fechaPrometida ? dto.fechaPrometida.trim() : 'Llamar a partir del día'
    };
}

function buildNotaTecnico(texto, estado = null) {
    const nota = {
        fecha: new Date().toLocaleString('es-AR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        }) + ' hs',
        texto,
    };
    if (estado) {
        nota.estado = estado;
    }
    return nota;
}

module.exports = { ESTADOS, buildPedidoPayload, buildNotaTecnico };
