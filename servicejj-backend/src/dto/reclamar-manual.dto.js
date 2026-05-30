function parseReclamarManual(body) {
    if (!body.idCorto) {
        throw new Error('El ID del ticket es obligatorio.');
    }
    if (!body.verificador) {
        throw new Error('El email o teléfono registrado es obligatorio.');
    }
    if (!body.clienteId) {
        throw new Error('El ID del cliente es obligatorio.');
    }

    return {
        idCorto: String(body.idCorto).trim(),
        verificador: String(body.verificador).trim().toLowerCase(),
        clienteId: String(body.clienteId).trim(),
    };
}

module.exports = { parseReclamarManual };
