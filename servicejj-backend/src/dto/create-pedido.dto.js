function parseCreatePedido(body) {
    const {
        nombre,
        equipo,
        modelo,
        falla,
        telefono,
        email,
        clienteId,
        origen,
        domicilio,
        barrio,
        telefonoFijo,
        tipoEquipo,
        marca,
        nroSerie,
        accesorios,
        tareaRealizar,
        fechaPrometida,
        accion
    } = body;

    return {
        nombre: nombre ?? '',
        equipo: equipo ?? '',
        modelo: modelo ?? null,
        falla: falla ?? '',
        telefono: telefono ?? '',
        email: email ? String(email).trim().toLowerCase() : null,
        clienteId: clienteId ?? null,
        origen: origen ?? 'online',
        domicilio: domicilio ?? '',
        barrio: barrio ?? '',
        telefonoFijo: telefonoFijo ?? '',
        tipoEquipo: tipoEquipo ?? '',
        marca: marca ?? '',
        nroSerie: nroSerie ?? '',
        accesorios: accesorios ?? '',
        tareaRealizar: tareaRealizar ?? '',
        fechaPrometida: fechaPrometida ?? '',
        accion: accion ?? ''
    };
}

module.exports = { parseCreatePedido };
