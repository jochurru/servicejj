const { ValidationError } = require('../domain/errors');

function parseCancelarPedido(body) {
    const { motivoCancelacion, motivoCancelacionDetalle } = body;

    const motivosValidos = ['Presupuesto no aceptado', 'Cliente arrepentido', 'Otros'];
    if (!motivoCancelacion || !motivosValidos.includes(motivoCancelacion)) {
        throw new ValidationError('El motivo de cancelación es obligatorio y debe ser uno de los siguientes: Presupuesto no aceptado, Cliente arrepentido, Otros.');
    }

    const detalle = motivoCancelacionDetalle ? String(motivoCancelacionDetalle).trim() : '';
    if (motivoCancelacion === 'Otros' && !detalle) {
        throw new ValidationError('El detalle del motivo es obligatorio cuando el motivo es "Otros".');
    }

    return {
        motivoCancelacion,
        motivoCancelacionDetalle: detalle
    };
}

module.exports = { parseCancelarPedido };
