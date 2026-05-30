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
        telefonoFijo,
        tipoEquipo,
        marca,
        nroSerie,
        accesorios,
        tareaRealizar,
        fechaPrometida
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
        telefonoFijo: telefonoFijo ?? '',
        tipoEquipo: tipoEquipo ?? '',
        marca: marca ?? '',
        nroSerie: nroSerie ?? '',
        accesorios: accesorios ?? '',
        tareaRealizar: tareaRealizar ?? '',
        fechaPrometida: fechaPrometida ?? ''
    };
}

module.exports = { parseCreatePedido };
