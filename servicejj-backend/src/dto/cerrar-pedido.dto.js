const { ValidationError } = require('../domain/errors');

function parseCerrarPedido(body) {
    const { importeCobrado, garantiaActiva, garantiaDias, modoGarantia } = body;

    const importe = Number(importeCobrado);
    if (importeCobrado === undefined || Number.isNaN(importe) || importe < 0) {
        throw new ValidationError('El importe cobrado es obligatorio y debe ser mayor o igual a cero.');
    }

    const activa = garantiaActiva === true || String(garantiaActiva) === 'true';
    
    let dias = 0;
    if (activa && modoGarantia !== 'mantener') {
        dias = Number(garantiaDias);
        if (!garantiaDias || Number.isNaN(dias) || dias <= 0) {
            throw new ValidationError('Los días de garantía son obligatorios si la garantía está activa.');
        }
    }

    return {
        importeCobrado: importe,
        garantiaActiva: activa,
        garantiaDias: dias,
        modoGarantia: modoGarantia || 'reiniciar'
    };
}

module.exports = { parseCerrarPedido };
